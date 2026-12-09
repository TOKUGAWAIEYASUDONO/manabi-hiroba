# ぼうけんたい（ためし版）

たんけんの 新しい あそび「ほしふる とうの ぼうけんたい」の ためし版（1そうめ・ほしの けんし）。
**まだ 本体からは つないで いない**（じゅんびちゅう。ユーザーの「公開して」まで つながない）。

- ひらく：`apps/bouken/index.html`（本体と 同じ `data/` の 問題の 作り方と `vendor/` の 文字・GSAP を 読む）
- しくみ：ふだ（わざカード）で デッキを 組みながら 10かいの 塔を のぼる。1まい 出す ごとに 1問。
  せいかい＝書いて ある とおり、まちがい＝半分＋「もやカード」（同じ 問題が また 出る。せいかいで きえる）。
- 記録：この ページ だけの キー `mh_bouken_try`（つづきから 用）。本体の `mh_best`（★）・`mh_ui`（学年）・`mh_sound` は 読むだけ（おとの 入・切は 本体と 同じ キー）。
- 名前・絵・数字は ぜんぶ オリジナル。ほかの ゲームからは しくみの 型だけを 参考に して いる。

| ファイル | 中身 |
|---|---|
| `cards.js` | ふだ（ほしの けんし 107しゅるい＋きょうつう 60しゅるい＋基本・とくべつ・もやふだ・おもりふだ）。一覧表（スレスパ準拠の こうかを 名前・文を オリジナルに 置きかえた もの）から 作った データ |
| `data.js` | てき 11しゅるい・おまもり 62こ・ほしの びん 30しゅるい・できごと（データだけ） |
| `engine.js` | しくみ（画面を 知らない 計算。たねから 同じ 塔を 作る） |
| `art.js` | ふだ・しるし・地図の 小さな 絵（SVG。あとで image2 の 絵に 入れかえる） |
| `ui.js` `bouken.css` | 画面（1366×768 の ぶたいを 画面に 合わせる） |
| `oto.js` | 効果音（`vendor/audio/bouken/` の mp3）。できごと → 音（`EV`）、ふだ → 音（`CARD_ID` → `CARD_ART` → `CARD_TYPE`）の 表 |
| `fx.js` | ふだの 演出（Kenney Particle Pack の 光 `vendor/img/fx/kenney/` ＋ mo.js `vendor/mo-1.3.0.umd.js`）。ふだ → 演出（`FX_ID` → こうげきの 形 → `FX_ART` → `FX_NAME`）、できごと → 演出（`forEv`）。演出を 足したら oto.js にも 同じ 名前の 音を |

## 効果音を 足す

音は Lumina SFX（ゲームでの 商用利用 可・クレジット 不要、元の 録音は CC0）から 作る。素材集そのものは 再配布 禁止なので、この リポジトリの 外に 置く。

```sh
git clone --depth 1 https://github.com/LuminaBench/lumina-sfx.git ../lumina-sfx
node ../lumina-sfx/scripts/search.mjs --intent "magic fire whoosh" --limit 8    # さがす
sh tools/bouken-oto.sh ../lumina-sfx fire <見つけた id>                          # vendor/audio/bouken/fire-1〜3.mp3
```

そのあと `oto.js` の `NAMES` に 大きさ、`CARD_ID`（ふだ ごと）か `CARD_ART`（絵 ごと）か `EV`（できごと）に 1行、
`vendor/THIRD-PARTY-LICENSES.txt` に 1行 足して `node tools/check-vendor-hashes.js --write`。
正解・ごほうびには 下がる 音を 使わない（まけ など ゲームの 演出だけ）。

## たしかめ方

```sh
node tools/test-bouken.js          # きまり（ふだが 2つの 山に ない・同じ たねで 同じ 塔・地図・まぜ方）
node tools/test-bouken.js --sim    # ロボットに 遊ばせて、せいかいの 割合ごとの クリアの 割合を 見る
node tools/ui-shot.js --out <フォルダ> --vp pc,tab "battle=apps/bouken/index.html#battle" "map=apps/bouken/index.html#map"
```

撮る 時の 入口：`#battle` `#boss` `#elite` `#q` `#wrong` `#map` `#reward` `#shop` `#rest` `#event` `#treasure` `#deck` `#win` `#lose`、
空の 見本は `&sky=yuu`（ゆうがた）`&sky=yoru`（よる）、学年は `&g=1`。`?fast=1` で 動きを はぶく。

## まだ の こと

- 絵：まなびっこ・もや・ふだの 絵を 背景の ぬり方に 合わせて かき直す（PC の image2）。もやは 今は 色ちがい。
- 先生の おすすめの 単元を 先に えらぶ・★の ある 単元だけに する（本体に つなぐ 時）。
- どんぐりの したく・レベル・タイプ 3つ・2そうめ から 上・1日 3回。
