# DESIGN（ひらめっと）

見た目の 決まりの 入口。本文は `docs/design/` に ある。

- 世界観・絵柄・色・文字・絵の 作り方：`docs/design/ART-STYLE-GUIDE.md`
- 部品・手ごたえ・学校の 端末の 制約・検出器との つきあい方：`docs/design/UI-GUIDELINES.md`
- 採点と 出す 前の 確認：`docs/design/QUALITY-CHECKLIST.md`
- 色の 変数：`index.html` の `<style id="game-theme">` の `:root`（`--board:#0f5266` 黒板、`--field:#dcf3fa` 空、`--edge:#5a3306` こげ茶の ふち、`--cream1/2` 紙、`--gold1/2` 金、`--wood:#f0b429`）。教科の 色は `--math` `--jp` `--soc` `--rika` `--eng`。
- 文字：見出し・数字・ボタンは Mochiy Pop One（`--gf`）、本文・問題文は BIZ UDPGothic。どちらも `vendor/fonts/` に 同梱。
- ボタン・パネル：こげ茶の 太い ふち＋下の 厚み（かたい ずらし影）。**これは わざと**。おすと しずむ。
- 使わない：ガラス風、うすい 影の 重ね、理由の ない 紫・青の グラデーション、絵文字の アイコン、入れ子の カード。
