#!/usr/bin/env python3
"""読み上げ用の文（say.easy）を、やさしい日本語の振りがなからつくる。

なぜ要るか：音声合成は漢字の読みを自分で選ぶので、「月の はじめ」を「がつの はじめ」、
「119番」を「ひゃくじゅうきゅうばん」と読むことがある。振りがなで決めた読みを、
そのまま声に渡すため、次の語はかなにして渡す。
  1. 漢字1字の語（月・家・園・市・町・入る・来る など。読みが分かれやすい）
  2. WATCH に載せた語（2字以上でも読みが分かれる語）
  3. 2字以上の熟語で、辞書の読み（pykakasi）と振りがなが違うもの（合成も辞書の読みを選びやすい）
  4. 数字は、助数詞ごとの決まった読みのかなにする（kazu.py。朝 9時 → あさ くじ、4月 → しがつ、
     119番・電話番号 → 1字ずつ）。声に渡す日本語の文に、数字は1つも残さない
2字以上の熟語は、抑揚が自然になるよう漢字のまま渡す。分かち書きの空白は残す。
"sayLock": true の項目は、手で書いた say.easy を残す（数字のかな化だけは行う）。

使い方：python3 -I .github/onsei/yomi.py [--write | --check]
  なし     ：点検の一覧を出すだけ（変わる行に * を付ける）
  --write  ：各 json の items[].say.easy を書き直す
  --check  ：声をつくる前・PR の前の点検。数字の読みの試験（kazu.py）、say.easy が
             いまの決まりどおりか、数字が残っていないか。1つでも外れたら 1 で終わる
"""
import json, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kazu
try:
    import pykakasi  # 辞書の読み。振りがなと違う熟語を見つける（pip install pykakasi）
    _KKS = pykakasi.kakasi()
except ImportError:
    _KKS = None


def dict_yomi(w):
    return ''.join(x['hira'] for x in _KKS.convert(w)) if _KKS else None


ODD = set()  # 辞書の読みと振りがなが違った熟語（点検の一覧に出す）

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ['sample/shiori.json', 'ennoshiori/shiori.json', 'kurashi/shiori.json',
         'kaigo/mihon/kazoku.json', 'kaigo/mihon/shokuin.json',
         'kaigo/shokuba/shokuin.json', 'kaigo/shokuba/nakama.json']
# "sayHand": true の json（ふつうの日本語で振りがなを持たない文）は、say.easy を手で書く。--write でも上書きしない
# 2字以上でも読みが分かれる語（見つけたら足す）
WATCH = {'毎月', '臥床', '傾眠', '頓服', '不穏', '水分量', '食事量', '安全靴', '作業場', '上履', '今日', '明日', '昨日', '一日', '十分', '人気', '大人気', '上手', '下手', '市場', '生物', '見物'}
DIGIT = dict(zip('0123456789', ['ぜろ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']))
TOKEN = re.compile(r'\{([^|}]+)\|([^}]+)\}')
KANJI = re.compile(r'^[一-鿿々]$')


def speech(easy):
    def rep(m):
        base, read = m.group(1), m.group(2)
        if KANJI.match(base) or base in WATCH:
            return read
        y = dict_yomi(base)
        if y is not None and y != read:  # 辞書（＝合成が選びやすい読み）と振りがなが違う → かなで渡す
            ODD.add(f'{base}（振りがな {read}／辞書 {y}）')
            return read
        return base
    s = TOKEN.sub(rep, easy)
    return kazu.kana(s)  # 分かち書きの空白は残す（かなの続きの切れ目を声に伝える。間は空かない）


def plain(easy):
    return TOKEN.sub(r'\1', easy).replace(' ', '')


def expected(d, it):
    """その項目の、声に渡す日本語の文（決まりどおりの形）。"""
    hand = d.get('sayHand') or it.get('sayLock')
    if hand and it.get('say', {}).get('easy'):
        return kazu.kana(it['say']['easy'])
    return speech(it['easy'])


def main():
    write, check = '--write' in sys.argv, '--check' in sys.argv
    bad = 0
    if check:
        for a, b in kazu.TEST:
            if kazu.kana(a) != b:
                bad += 1
                print('NG 数字の読みの試験：', a, '→', kazu.kana(a), '（正：', b, '）')
    for p in PAGES:
        f = ROOT / p
        d = json.loads(f.read_text(encoding='utf-8'))
        if not check:
            print('==', p)
        for c in d['chapters']:
            for i, it in enumerate(c['items']):
                s = expected(d, it)
                if check:
                    now = it.get('say', {}).get('easy')
                    if re.search(r'[0-9０-９]', s):
                        bad += 1
                        print(f'NG {p} {c["id"]}-{i+1} 数字が残っている：{s}')
                    elif now != s:
                        bad += 1
                        print(f'NG {p} {c["id"]}-{i+1} say.easy が決まりと違う（--write で直す）：{now} → {s}')
                    continue
                mark = '*' if s.replace(' ', '') != plain(it['easy']) else ' '
                print(f' {mark} {c["id"]}-{i+1}  {s}')
                if write:
                    it.setdefault('say', {})['easy'] = s
        if write:
            f.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')
    if ODD:
        print('辞書の読みと振りがなが違い、かなで渡す熟語：', '、'.join(sorted(ODD)))
    if check and _KKS is None:
        bad += 1
        print('NG pykakasi が入っていない（pip install pykakasi）。熟語の読みを点検できない')
    if check:
        print('yomi.py --check：', '外れ ' + str(bad) + ' 件' if bad else 'すべて決まりどおり')
        raise SystemExit(1 if bad else 0)


if __name__ == '__main__':
    main()
