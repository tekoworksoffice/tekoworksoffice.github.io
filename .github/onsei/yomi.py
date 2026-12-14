#!/usr/bin/env python3
"""読み上げ用の文（say.easy）を、やさしい日本語の振りがなからつくる。

なぜ要るか：音声合成は漢字の読みを自分で選ぶので、「月の はじめ」を「がつの はじめ」、
「119番」を「ひゃくじゅうきゅうばん」と読むことがある。振りがなで決めた読みを、
そのまま声に渡すため、次の語はかなにして渡す。
  1. 漢字1字の語（月・家・園・市・町・入る・来る など。読みが分かれやすい）
  2. WATCH に載せた語（2字以上でも読みが分かれる語）
  3. 「番」の前の数字は、1字ずつ読む（119番 → いちいちきゅうばん）
2字以上の熟語は、抑揚が自然になるよう漢字のまま渡す。分かち書きの空白は残す。

使い方：python3 -I .github/onsei/yomi.py [--write]
  --write なし：点検の一覧を出すだけ（変わる行に * を付ける）
  --write あり：各 shiori.json の items[].say.easy を書き直す
"""
import json, re, sys, pathlib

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
        return base
    s = easy
    # 「番」の前の数字は1字ずつ
    s = re.sub(r'(\d+)\{番\|ばん\}', lambda m: ''.join(DIGIT[d] for d in m.group(1)) + 'ばん', s)
    s = TOKEN.sub(rep, s)
    return s  # 分かち書きの空白は残す（かなの続きの切れ目を声に伝える。間は空かない）


def plain(easy):
    return TOKEN.sub(r'\1', easy).replace(' ', '')


def main():
    write = '--write' in sys.argv
    for p in PAGES:
        f = ROOT / p
        d = json.loads(f.read_text(encoding='utf-8'))
        print('==', p)
        for c in d['chapters']:
            for i, it in enumerate(c['items']):
                s = it['say']['easy'] if d.get('sayHand') and it.get('say', {}).get('easy') else speech(it['easy'])
                mark = '*' if s.replace(' ', '') != plain(it['easy']) else ' '
                print(f' {mark} {c["id"]}-{i+1}  {s}')
                if write and not d.get('sayHand'):
                    it.setdefault('say', {})['easy'] = s
        if write:
            f.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
