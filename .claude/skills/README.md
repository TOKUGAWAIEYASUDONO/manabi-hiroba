# 外部スキルの 出どころ（2026-12-03 に 入れた）

この フォルダの スキルは、公式リポジトリの 中身を 読んで から 入れた 写し。ライセンスの 全文は `_licenses/`。
入口は 自作の `hirametto-game-ui`（使い分け・手順・優先順位）。

| フォルダ | 出どころ | 版（コミット） | ライセンス | 入れた 物・けずった 物 |
|---|---|---|---|---|
| `game-feel` `game-ui-ux` `audio-design` `level-design` `performance-optimization` `create-game-assets` `save-systems` `card-game` `roguelike` `rpg` `puzzle` `pixijs-rendering` | gamedev-skills/awesome-gamedev-agent-skills | 93d39af1870675611f2542b4aa417cd42b2314a0 | Apache-2.0 | 79こ の うち 12こ。ゲームエンジン別（Godot・Unity・Unreal・Roblox ほか）、3D、Steam/itch の 公開、router は 入れて いない（使い分けは `hirametto-game-ui` が 決める）。`create-game-assets/agents` を けずった。中身は 変えて いない |
| `game-detail-bar` `game-asset-pipeline` | Xyloforge/claude-game-skills | 31aa45e5a1761fc133cccabf22c7c935346292db | MIT | 2こ とも そのまま。`scripts/` は 使う 時に 中を 読む（`free_sfx.mjs` は 外の 無料素材サイトへ 取りに 行く。`ref_*.py` は 大きな 追加の 部品が いるので 使わない） |
| `impeccable` | pbakaus/impeccable | 85c3eeb74b44bf31aa9a3e88f29d92eb166b41c1（スキル 4.13.1、エンジン 0.1.35） | Apache-2.0 | `.claude/skills/impeccable` を そのまま。検出エンジン（約27MB）は 入れて いない：はじめて 使う 時に GitHub の 公式リリースから 取りこみ、`scripts/engine-checksums.txt` の SHA-256 と 合わない 物は 動かさない。**利用データの 送信は 切って ある**（`.claude/settings.json` と `tools/ui-slop.sh` の `IMPECCABLE_NO_TELEMETRY=1`）。編集の たびに 走る 自動フックは 入れて いない（`tools/ui-slop.sh` で 手で 走らせる） |
| `design-taste-frontend` | Leonxlnx/taste-skill | 952435f63acece7d2fcb4b4d3c1786c1c43603e0（tasteskill 2.5.1） | MIT | `SKILL.md`・`references/`・`library/` だけ。**変えた 所**：frontmatter の Stop フックを 外し、説明に「この リポジトリでは ゲーム以外の ページだけ」を 足した。`assets/`（写真など 約38MB）と `scripts/` は 入れて いない → 使う 時に `sh tools/get-taste-kit.sh`（コミットしない） |
| `ui-ux-pro-max` | nextlevelbuilder/ui-ux-pro-max-skill | 9ef93c0d87e466c23a5352ca0bc59f10c5fcca9f | MIT | `.claude/skills/ui-ux-pro-max` だけ（`scripts/tests` を けずった）。同じ リポジトリの `banner-design` `brand` `design` `design-system` `slides` `ui-styling` は 入れて いない（React/Tailwind/スライド向けで この サイトに 合わない） |

Playwright MCP（microsoft/playwright-mcp、Apache-2.0）は スキルでは なく `.mcp.json` ＋ `tools/playwright-mcp.js`（`@playwright/mcp@0.0.86` 固定）。

## 新しい 版に する 時

1. 公式リポジトリを 空の フォルダに 取りこみ、変わった 所（とくに `scripts/` と フック）を 読む。
2. 上の「けずった 物・変えた 所」を 同じ ように して 入れかえる。
3. この 表の 版を 直し、`sh tools/ui-slop.sh '#home'` と `node tools/ui-shot.js` が 動く ことを 見る。
