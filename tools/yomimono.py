#!/usr/bin/env python3
"""てこ 読みものの転記：note に公開した記事を、サイトの読みものとして載せる。

使い方（サイトのリポジトリの一番上で）：
  python3 -I tools/yomimono.py 記事.json

記事.json の形（UTF-8）：
  {"title": "題", "slug": "seikatsu-orientation", "desc": "要約（120字まで）",
   "lead": "導入の1〜3文", "body": "本文（下の書き方）", "date": "YYYY-MM-DD",
   "noteUrl": "https://note.com/teko_works/n/...", "news": true}

本文の書き方：「## 見出し」／空行で段落／行頭「- 」で箇条書き／[文字](https://…) でリンク／
「出典：」で始まる段落は小さく表示。

すること：yomimono/<slug>/index.html をひな形からつくる（あれば置きかえ）、
読みものの一覧（<!--yomi:start--> の下）に入れる（あれば置きかえ）、sitemap.xml に足す、
初めてのときは assets/news.json にお知らせを足す（news が false なら足さない）。
"""
import html, json, re, sys

def esc(s): return html.escape(str(s or ""), quote=True)

def inline(t):
    t = esc(t)
    return re.sub(r"\[([^\]]+)\]\(((?:https://|/)[^)\s]+)\)", lambda m: '<a href="%s">%s</a>' % (m.group(2), m.group(1)), t)

def md2html(src):
    out = []
    for b in re.split(r"\n{2,}", str(src or "").replace("\r", "")):
        L = [l for l in b.split("\n") if l.strip()]
        while L and re.match(r"^##\s+", L[0]):
            out.append("    <h2>%s</h2>" % inline(re.sub(r"^##\s+", "", L[0]))); L = L[1:]
        if not L: continue
        if all(re.match(r"^-\s+", l) for l in L):
            out.append("    <ul>\n" + "\n".join("      <li>%s</li>" % inline(re.sub(r"^-\s+", "", l)) for l in L) + "\n    </ul>")
        else:
            cls = ' class="src"' if re.match(r"^(出典|もとにした資料)", L[0]) else ""
            out.append("    <p%s>%s</p>" % (cls, "".join(inline(l) for l in L)))
    return "\n\n".join(out)

def ym(d): return "%d年%d月" % (int(d[:4]), int(d[5:7]))

def main(path):
    a = json.load(open(path, encoding="utf-8"))
    for k in ("title", "slug", "desc", "lead", "body", "date"):
        if not a.get(k): sys.exit("記事.json に %s がありません" % k)
    if not re.fullmatch(r"[a-z0-9-]{3,60}", a["slug"]): sys.exit("slug は半角英小文字・数字・- で3〜60文字")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a["date"]): sys.exit("date は YYYY-MM-DD")
    url = "/yomimono/%s/" % a["slug"]
    body = md2html(a["body"])
    if a.get("noteUrl"):
        body += '\n\n    <p class="src">この読みものは <a href="%s">note</a> にも載せています。</p>' % esc(a["noteUrl"])
    t = open("assets/yomimono-template.html", encoding="utf-8").read()
    page = t.replace("{{TITLE}}", esc(a["title"])).replace("{{DESC}}", esc(a["desc"])).replace("{{SLUG}}", a["slug"]).replace("{{LEAD}}", inline(a["lead"])).replace("{{BODY}}", body)
    import os
    os.makedirs("yomimono/" + a["slug"], exist_ok=True)
    first = not os.path.exists("yomimono/%s/index.html" % a["slug"])
    open("yomimono/%s/index.html" % a["slug"], "w", encoding="utf-8").write(page)

    li = '      <li><a href="%s"><span class="t">%s</span><span class="d">%s</span><span class="m">%s</span></a></li>' % (url, esc(a["title"]), esc(a["desc"]), ym(a["date"]))
    y = open("yomimono/index.html", encoding="utf-8").read()
    pat = re.compile(r'[ \t]*<li><a href="%s">.*?</li>\n?' % re.escape(url))
    if pat.search(y): y = pat.sub(li + "\n", y, count=1)
    elif "<!--yomi:start-->\n" in y: y = y.replace("<!--yomi:start-->\n", "<!--yomi:start-->\n" + li + "\n", 1)
    else: sys.exit("読みものの一覧に目印 <!--yomi:start--> がありません")
    open("yomimono/index.html", "w", encoding="utf-8").write(y)

    loc = "https://teko-works.jp" + url
    sm = open("sitemap.xml", encoding="utf-8").read()
    if "<loc>%s</loc>" % loc in sm:
        sm = re.sub(r"(<loc>%s</loc><lastmod>)[^<]*" % re.escape(loc), r"\g<1>" + a["date"], sm)
    else:
        sm = sm.replace("</urlset>", "  <url><loc>%s</loc><lastmod>%s</lastmod></url>\n</urlset>" % (loc, a["date"]))
    open("sitemap.xml", "w", encoding="utf-8").write(sm)

    if first and a.get("news", True):
        news = json.load(open("assets/news.json", encoding="utf-8"))
        if not any(n.get("url") == url for n in news):
            news.append({"date": a["date"], "text": "読みもの「%s」を載せました" % a["title"], "url": url})
            open("assets/news.json", "w", encoding="utf-8").write(json.dumps(news, ensure_ascii=False, indent=1) + "\n")
    print(("新しく載せました：" if first else "置きかえました：") + loc)

if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
