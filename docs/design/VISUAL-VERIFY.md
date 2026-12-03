# 画面を 目で 確認する 手順（Playwright）

コードを 読むだけで 品質を 決めない。かならず 本物の ブラウザで 開いて、撮った 絵を 自分で 見る。

## 1. 撮る（いつも これ）

```sh
node tools/ui-shot.js --out <フォルダ> --vp pc,tab,sp home=#home kiroku=#record "dojo=#subj?s=sansu" tanken=#tanken kisekae=#kisekae
```

- 画面の 大きさ：`pc` 1366×768（Chromebook）、`tab` 1024×768、`sp` 390×844。
- 出る 数字：コンソール エラー、よこ はみ出し、40px より 小さい ボタン、12px より 小さい 文字、絵文字の 数。`report.json` にも 残る。
- `--ls 保存データ.json`：localStorage に 入れて「遊んだ あと」の 画面を 撮る（例 `{"mh_ui":{"grade":3,"subj":"all"}}`。★の 記録は `mh_best`）。
- `--do "<JS>"`：開いた あとに ボタンを おす（例 `--do "document.querySelector('#ugo').click()"`）。おした 直後の 反応は `--wait 200` で。
- `--motion reduce`：動きを へらす 設定での 見え方。`--full`：ページ全体。`--scale 2`：人に 見せる 絵。
- `127.0.0.1` で 開くと ひろばが 公開ずみの 見た目に なる。公開前の 見た目は README と プロジェクトの メモ（kensa-to-satsuei）を 見る。
- 行き先の 例：`#home` `#subj?s=sansu` `#u=m3-amari&n=1`（単元の れんしゅう）`#ude` `#tanken` `#hiroba` `#kisekae` `#record` `#teacher`。

## 2. 「AI っぽさ」を 数える

```sh
sh tools/ui-slop.sh '#home' '#record'      # 表示された 画面（PC と スマホ）
sh tools/ui-slop.sh --file index.html      # 書き方だけ
```

読み方は `UI-GUIDELINES.md` 5章。

## 3. 動きと 速さ

- 動き：`--do` で おして `--wait` を 変えて コマを 撮る。長い 演出は Playwright の `recordVideo` で 動画に（プロジェクトの 共有フォルダに 置いて ユーザーに 見せる）。
- 速さ：`node .claude/skills/game-detail-bar/scripts/phone_perf.mjs "<URL>"`（CPU を 4倍 おそく した スマホ相当で コマの 時間を はかる）。最初の 読みこみは `node tools/measure-load.js`。

## 4. Playwright MCP

`.mcp.json` に 入れて ある（`tools/playwright-mcp.js`、版 0.0.86 固定）。Claude Code を この フォルダで 開くと `browser_navigate` `browser_click` `browser_take_screenshot` `browser_console_messages` などが 使える。
クラウドの スレッドでは MCP が 読みこまれない ことが ある（作業の 始まる 場所が リポジトリの 1つ 上の ため）。その 時は 上の `tools/ui-shot.js` か、Playwright の スクリプトを 書いて 使う（Playwright と Chromium は 入って いる。`npx playwright install` は しない）。

## 5. くり返し

1回目：こわれて いないか（エラー・はみ出し・読めるか）。2回目：主役が 立って いるか・世界が つながって いるか。3回目：すみの 作りこみ・動き・スマホ。
各回の 絵を 残し、`QUALITY-CHECKLIST.md` で 採点する。
