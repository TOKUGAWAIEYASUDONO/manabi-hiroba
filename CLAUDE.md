# ひらめっと（manabi-hiroba）

日本の 小学生 向けの 学習ゲームの サイト（https://hirametto.com/）。学校の Chromebook・タブレットで、すきま時間に 遊ぶ。
素の HTML/CSS/JS（`index.html` 1まい＋`data/`）。ビルドなし。`main` が そのまま 公開される。くわしい つくりは `README.md`。

## 見た目・ゲームに さわる 時（必ず）

**目標は 一般的な Web アプリでは なく、商用ゲームの UI 品質**（2026-12-03 ユーザーの 方針）。
画面・演出・絵・音・ゲームバランスに さわる 前に、スキル **`hirametto-game-ui`**（`.claude/skills/hirametto-game-ui/SKILL.md`）を 読む。
そこに、外部スキルの 使い分け・作る 手順・使わない 表現・確認の しかたが ある。要点：

1. 分析 → デザイン → 実装 → **ブラウザで 撮って 自分の 目で 見る** → 直す、を くり返す（主な 作り直しは 3回 以上）。
   `node tools/ui-shot.js --out <フォルダ> 名前=#行き先 …` と `sh tools/ui-slop.sh '#行き先' …`
2. 絵文字・CSS の 図形・角丸カードの 格子・ピル・無地の グラデーションで すませない。世界の 物（木・紙・地図・まなびっこ）で 作る。
3. 決まりは `docs/design/`（`ART-STYLE-GUIDE.md`・`UI-GUIDELINES.md`・`QUALITY-CHECKLIST.md`・`VISUAL-VERIFY.md`・`REFERENCE-GAMES.md`）。今の 問題と 直す 順番は `docs/design/AUDIT-2026-12-03.md`。
4. 大きな 作り直しは、見本の 絵（PC の 大きさ）を ユーザーに 見せて OK を もらって から 本体に 入れる。
5. 絵は ユーザーの PC の image2 で 作る。自前で 全部 作らず、無料・商用可の 部品や 素材も 使う（ライセンスを 守る）。

## リポジトリの 決まり

- 外部（CDN）から 読みこまない。部品は `vendor/` に 入れ、ライセンスを `vendor/THIRD-PARTY-LICENSES.txt`、ハッシュを `node tools/check-vendor-hashes.js --write`。
- 公開の 前に `node tools/prepublish.js`（数分。出力を ファイルに 残して 本物の 終了コードを 見る。走って いる 間に ファイルを 変えない）。
- 公開は ユーザーの OK が いる。まだ 見せない 機能は スイッチ（`*_PUBLIC`）で かくす。
- 子どもの 記録（localStorage の `mh_*`）を こわさない。すでに 遊んだ 子が 損を しない。
- 子どもの 個人の 情報を 集めない・送らない。
- この フォルダは 丸ごと 公開される（`.claude/`・`docs/`・この ファイルも）。ひみつを 書かない。

## 外部スキル

`.claude/skills/` に 入れて ある（出どころ・版・ライセンス・けずった 所は `.claude/skills/README.md`）。新しい 版に する 時は 中身を 読んで から 入れかえ、README の 版を 直す。
