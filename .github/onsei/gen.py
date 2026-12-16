#!/usr/bin/env python3
"""見本ページの声（mp3）を、shiori.json から つくり直す。

声に渡す文：items[].say[言語] があればそれ、なければ本文（やさしい日本語は振りがなを外した文）。
文と声の名前の控え（manifest.json の src）と比べ、変わった項目だけをつくり直す。
つくり直したら manifest.json の version を新しくする（ブラウザの古い控えを使わせない）。

先に yomi.py で say.easy を整え、一覧を目で点検してから使う（手順は claude/onsei-yomi.md）。
はじめに yomi.py --check を自分で走らせ、外れがあれば声をつくらずに止まる。

使い方：
  python3 -I .github/onsei/gen.py            変わった項目だけつくる
  python3 -I .github/onsei/gen.py --dry      つくる項目を出すだけ
  python3 -I .github/onsei/gen.py --seed     いまの文を控えに記すだけ（初回用。声はつくらない）
要るもの：pip install edge-tts（speech.platform.bing.com に つながること）
"""
import asyncio, hashlib, json, os, pathlib, re, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[2]
# 文の置き場（json）→ 声の置き場（各ページの index.html が読む場所）
PAGES = {
    'sample/shiori.json': 'teko-audio/audio',
    'ennoshiori/shiori.json': 'ennoshiori/ennoshiori-audio/audio',
    'kurashi/shiori.json': 'kurashi/kurashi-audio/audio',
    'kaigo/mihon/kazoku.json': 'kaigo/mihon/audio-kazoku',
    'kaigo/mihon/shokuin.json': 'kaigo/mihon/audio-shokuin',
    'kaigo/shokuba/shokuin.json': 'kaigo/shokuba/audio-shokuin',
    'kaigo/shokuba/nakama.json': 'kaigo/shokuba/audio-nakama',
}
TOKEN = re.compile(r'\{([^|}]+)\|([^}]+)\}')


def text_for(it, lang):
    say = it.get('say') or {}
    if say.get(lang):
        return say[lang]
    if lang == 'easy':
        return TOKEN.sub(r'\1', it['easy']).replace(' ', '')
    return it[lang]


def key(voice, text):
    return hashlib.sha1((voice + '\n' + text).encode('utf-8')).hexdigest()[:12]


async def synth(text, voice, out):
    import edge_tts
    proxy = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    await edge_tts.Communicate(text, voice, proxy=proxy).save(str(out))


def main():
    dry, seed = '--dry' in sys.argv, '--seed' in sys.argv
    # 読みの点検を通らないうちは、声をつくらない（数字・助数詞・熟語の読み。yomi.py --check）
    import subprocess
    r = subprocess.run([sys.executable, '-I', str(pathlib.Path(__file__).with_name('yomi.py')), '--check'], capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stdout[-3000:])
        print('読みの点検で外れがあるので、声をつくりません。yomi.py --write で直し、一覧を目で読んでから、もう一度。')
        raise SystemExit(1)
    for page, adir in PAGES.items():
        d = json.loads((ROOT / page).read_text(encoding='utf-8'))
        mf = ROOT / adir / 'manifest.json'
        if not mf.exists():  # 新しい見本：言語は json の langs すべて
            mf.parent.mkdir(parents=True, exist_ok=True)
            mf.write_text(json.dumps({'langs': list(d['langs']), 'version': '0', 'src': {}}, ensure_ascii=False), encoding='utf-8')
        m = json.loads(mf.read_text(encoding='utf-8'))
        src = m.setdefault('src', {})
        made = 0
        for lang in m['langs']:
            voice = d['langs'][lang]['voice']
            for c in d['chapters']:
                for i, it in enumerate(c['items']):
                    name = f'{lang}/{c["id"]}-{i+1}'
                    text = text_for(it, lang)
                    k = key(voice, text)
                    out = ROOT / adir / (name + '.mp3')
                    out.parent.mkdir(parents=True, exist_ok=True)
                    if seed:
                        src[name] = k
                        continue
                    if src.get(name) == k and out.exists():
                        continue
                    print(f'{page} {name}: {text}')
                    if dry:
                        continue
                    for n in range(4):
                        try:
                            asyncio.run(synth(text, voice, out))
                            if out.stat().st_size > 1000:
                                break
                        except Exception as e:
                            print('  retry', e)
                            time.sleep(2 ** n)
                    else:
                        sys.exit(f'failed: {page} {name}')
                    src[name] = k
                    made += 1
        if made:
            m['version'] = str(int(time.time() * 1000))
        if (made or seed) and not dry:
            mf.write_text(json.dumps(m, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
            print(f'== {page}: {made} 件つくり直した' if made else f'== {page}: 控えを記した')


if __name__ == '__main__':
    main()
