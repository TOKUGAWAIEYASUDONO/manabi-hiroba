/* ぼうけんたいの 効果音（Lumina SFX から 作った mp3。vendor/audio/bouken/<名前>-1〜3.mp3）。
   - 音の 名前 → ファイルと 大きさ は NAMES。1つの 音に 少し ちがう 3しゅるいが あり、順に 鳴らす（同じ 音の くり返しに しない）。
   - できごと（engine の ev の t）→ 音 は EV。ui.js の その できごとで まだ 鳴らして いない 物だけ ここに 書く。
   - ふだを 出した 時の 音は CARD_ID（ふだ ごと）→ こうげきの 札は 演出（fx.js の BK_FX.kindOf → FX_SND）→ CARD_ART（絵 ごと）→ CARD_TYPE（しゅるい ごと）の 順。
     新しい ふだの 効果や 演出を 足したら、ここに 1行 足す。新しい 音は tools/bouken-oto.sh で 作る（README）。
   - 学習の 結果（正解・ごほうび）には 下がる 音を 使わない。下がる 音は ゲームの 演出（まけ など）だけ。
   - 音の 入・切は ui.js の sfx()（本体の「おと」と 同じ キー）。読めない 時は ui.js が 前の 電子音で 鳴らす。 */
(function (root) {
  "use strict";
  const NAMES = {
    tap: .45, card: .6, deal: .5, ok: .55, ng: .5, hit: .75, hurt: .75, block: .6, heavy: .85,
    buff: .55, curse: .55, gone: .65, kakera: .5, coin: .5, potion: .6, takara: .65, turn: .5,
    win: .65, lose: .55, swish: .5, charge: .5,
    /* 演出用（12/9 足した）：つき・みだれぎり・ばくはつ・かみなり・つよくなる・まほう */
    slash: .55, swing: .6, boom: .75, spark: .6, thunder: .7, power: .55, magic: .55
  };
  const EV = {
    heal: "buff", eheal: "buff", maxHp: "buff", draw: "deal", reshuffle: "deal", make: "card",
    kakera: "kakera", potion: "coin", relic: "coin", steal: "curse", miss: "ng", strip: "hit"
  };
  /* じぶんに ついて こまる しるし（それ 以外は じぶんに ついたら buff、てきに ついたら curse） */
  const BAD = new Set(["weak", "vuln", "poison", "frail", "strDown", "choke", "flyDown"]);
  const CARD_TYPE = { atk: "swish", pow: "buff" };
  const CARD_ART = { moya: "curse", cards: "deal", sword: "slash", bigsword: "swing", burst: "boom", spark: "spark" };
  const CARD_ID = {};

  let ctx = null, base = "", nth = {};
  const buf = {}, loading = {};
  function init(path) { base = path; }
  function load(k, i) {
    const key = k + "-" + i;
    if (buf[key] || loading[key]) return loading[key] || Promise.resolve(buf[key]);
    return loading[key] = fetch(base + "audio/bouken/" + key + ".mp3").then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(a => new Promise((ok, ng) => ctx.decodeAudioData(a, ok, ng))).then(b => (buf[key] = b));
  }
  /* 鳴らせたら true。まだ 読みこみ中・読めない 時は false（ui.js が 電子音で かわりに 鳴らす） */
  function play(k) {
    if (!(k in NAMES)) return false;
    try {
      if (!ctx) { const A = root.AudioContext || root.webkitAudioContext; if (!A) return false; ctx = new A(); for (const n in NAMES) for (let i = 1; i <= 3; i++) load(n, i).catch(() => {}); }
      if (ctx.state === "suspended") ctx.resume();
      const i = (nth[k] = (nth[k] || 0) % 3 + 1), b = buf[k + "-" + i];
      if (!b) { load(k, i).catch(() => {}); return false; }
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; s.playbackRate.value = 1 + (Math.random() - .5) * .06; g.gain.value = NAMES[k];
      s.connect(g); g.connect(ctx.destination); s.start();
      return true;
    } catch (e) { return false; }
  }
  function forEv(x) {
    if (x.t === "status") return x.k === "poison" ? "potion" : x.who === "p" && !BAD.has(x.k) ? "power" : "curse";
    if (x.t === "energy") return x.n > 0 ? "kakera" : null;
    return EV[x.t] || null;
  }
  /* こうげきの 札は、演出（fx.js の BK_FX.kindOf）と 同じ 音に そろえる。表を 二重に 持たない */
  const FX_SND = { slash: "slash", multi: "swing", heavy: "heavy", boom: "boom", magic: "magic", thunder: "thunder" };
  function forCard(d) {
    if (!d) return null;
    if (CARD_ID[d.id]) return CARD_ID[d.id];
    if (d.type === "atk" && root.BK_FX) { const k = root.BK_FX.kindOf(d); if (FX_SND[k]) return FX_SND[k]; }
    return CARD_ART[d.art] || CARD_TYPE[d.type] || null;
  }
  root.BK_OTO = { init, play, forEv, forCard, NAMES, EV, CARD_ID, CARD_ART, CARD_TYPE };
})(typeof window !== "undefined" ? window : globalThis);
