#!/usr/bin/env python3
"""ゲームらしい 見出し用フォント（Mochiy Pop One・OFL-1.1）を、使う文字だけにして作る。
  使い方：python3 tools/build-game-font.py MochiyPopOne-Regular.ttf
  ・元のフォントは google/fonts の ofl/mochiypopone から取る。リポジトリには入れない。
  ・必要：pip install fonttools brotli
  ・入れる文字：ひらがな・カタカナ・英数字・記号（kana）と、小学校で ならう 漢字 1026字（kanji。data/kanji-grade.js）。
  ・書き出し：vendor/fonts/files/game-mochiy-kana.woff2・game-mochiy-kanji.woff2 と vendor/fonts/mochiy-pop-one.css。
  ・作り直したら：node tools/check-vendor-hashes.js --write。"""
import re, sys, os
from fontTools import subset
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
kg = open(os.path.join(root, "data", "kanji-grade.js"), encoding="utf8").read()
kg = re.sub(r"/\*.*?\*/", "", kg, flags=re.S)
kanji = sorted(set(c for c in kg if "一" <= c <= "鿿"))
kana = [chr(c) for c in range(0x20, 0x7f)] + [chr(c) for c in range(0x3041, 0x3097)] + [chr(c) for c in range(0x30a1, 0x30fd)] \
     + list("　、。・ー〜！？（）「」『』…：％＋－×÷＝★☆♪▶◀▼▲①②③④⑤⑥⑦⑧⑨々〇") + [chr(c) for c in range(0xff10, 0xff1a)]
out = os.path.join(root, "vendor", "fonts")
def rng(chars):
    cps = sorted(set(ord(c) for c in chars)); res = []; a = b = cps[0]
    for c in cps[1:]:
        if c == b + 1: b = c
        else: res.append((a, b)); a = b = c
    res.append((a, b))
    return ",".join(f"U+{x:x}" if x == y else f"U+{x:x}-{y:x}" for x, y in res)
css = ["/* Mochiy Pop One (OFL-1.1) google/fonts ofl/mochiypopone - 使う文字だけ（tools/build-game-font.py で作る） */"]
for name, chars in (("kana", kana), ("kanji", kanji)):
    opt = subset.Options(); opt.flavor = "woff2"; opt.layout_features = ["*"]; opt.notdef_outline = True
    font = subset.load_font(sys.argv[1], opt)
    have = set(chr(c) for t in font["cmap"].tables for c in t.cmap)
    use = [c for c in chars if c in have]
    sub = subset.Subsetter(opt); sub.populate(text="".join(use)); sub.subset(font)
    fn = f"game-mochiy-{name}.woff2"
    subset.save_font(font, os.path.join(out, "files", fn), opt)
    print(fn, os.path.getsize(os.path.join(out, "files", fn)), "bytes", len(use), "文字", "（フォントに ない：%s）" % "".join(c for c in chars if c not in have))
    css.append("@font-face {\n  font-family: 'Mochiy Pop One';\n  font-style: normal;\n  font-display: swap;\n  font-weight: 400;\n  src: url(files/%s) format('woff2');\n  unicode-range: %s;\n}" % (fn, rng(use)))
open(os.path.join(out, "mochiy-pop-one.css"), "w", encoding="utf8").write("\n".join(css) + "\n")
