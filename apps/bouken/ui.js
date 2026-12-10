/* ぼうけんたい（ためし版）の 画面。しくみは engine.js、中身は data.js、小さな 絵は art.js。
   ・記録は この ページ だけの キー（mh_bouken_try）。本体の ★・どんぐりは 読むだけで、書きかえない。
   ・問題は 本体と 同じ 作り方（unitPick）で、「もっていく 単元」から 出す。 */
(function () {
  "use strict";
  const BK = window.BK, D = window.BK_DATA, ART = window.BK_ART.get, stage = document.getElementById("stage");
  const PATH = window.BK_PATH || { img: "img/", vendor: "../../vendor/" };
  const SAVE = "mh_bouken_try", IMG = PATH.img;
  const $ = (s, r) => (r || stage).querySelector(s), $$ = (s, r) => [...(r || stage).querySelectorAll(s)];
  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const ic = (k, cls) => `<span class="ic ${cls || ""}">${ART(k)}</span>`;
  const sleep = ms => new Promise(r => setTimeout(r, G.fast ? Math.min(ms, 60) : ms));
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BK_D = window.BK_DATA;
  /* できて いる 画面の 絵（pics.js）。ない 絵は 今の 絵や しるしで 代わり */
  const PICS = Object.assign({ teki: [], scene: [], hero: { kenshi: "hero-riku", mahou: "hero-luna" }, kakera: false }, window.BK_PICS || {});
  const hasScene = k => PICS.scene.includes(k);
  const tekiPic = (key, boss) => PICS.teki.includes(key) ? "teki/" + key : boss ? "boss" : "moya";
  const tekiHue = (key, d) => PICS.teki.includes(key) || !d.hue ? "" : `filter:hue-rotate(${d.hue}deg)`;
  /* かけら（お金）の しるし：★（コスト・ほしの ちから）と 分ける */
  const kk = () => PICS.kakera ? `<span class="ic kk"><img src="${IMG}kakera.webp" alt=""></span>` : ic("kakera", "kk");
  /* どんぐりで ひらいた もの（ためし版は ためし用の どんぐり）。ひらいた ものは まけても きえない */
  const META = "bk_meta", TYPE_PRICE = { mamorite: 30, mahou: 40, tanken: 40, tsurugi: 50, otomo: 50, yumi: 50 }, BOX_PRICE = 5;
  const M = Object.assign({ don: 60, types: ["kenshi"], own: [], bring: {}, sou: 0, pity: null, toshi: 0, shiren: {}, top: {} }, lsGet(META, {}));
  const saveM = () => lsSet(META, M);
  const isRel = id => !!BK.RELIC[id];
  /* ボックスで ひらく とっておき：タイプごとに 6まいまで（数を そろえる）。のこりの とっておきは はじめから 出る */
  const LOCKN = {}, LOCKABLE = BK_D.CARDS.filter(c => c.rar === 3 && (LOCKN[c.cls] = (LOCKN[c.cls] || 0) + 1) <= 6).map(c => c.id).concat(BK_D.RELICS.filter(r => r.rar === 3).map(r => r.id));
  /* ためし版：タイプも とっておきも はじめから ぜんぶ ひらいて おく（本体に つなぐ 時は false） */
  const TRY_OPEN = true;
  if (TRY_OPEN) { M.types = BK_D.CLASSES.map(k => k.id); M.own = LOCKABLE.slice(); M.sou = BK.SOU_MAX; if (!M.shAuto) { M.top = {}; M.shiren = {}; M.shAuto = 1; } /* 前の ためし版は しれんを ぜんぶ ひらいて いた：自動に したので 1回だけ 0から */ }
  /* ほしの しれんの だん：5そうめから 出る 時だけ。その タイプで クリアした だんの つぎ（10まで） */
  const shNow = cls => (G.sou === BK.SOU_MAX && M.top[cls]) ? Math.min(10, (M.shiren[cls] || 0) + 1) : 0;
  const boxAll = () => LOCKABLE.filter(id => isRel(id) ? (!BK.RELIC[id].cls || M.types.includes(BK.RELIC[id].cls)) : (BK.CARD[id].cls === "common" || M.types.includes(BK.CARD[id].cls)));
  const lockNow = () => LOCKABLE.filter(id => !M.own.includes(id));
  const bringOf = cls => { const b = M.bring[cls] || (M.bring[cls] = { cards: [], relic: null }); b.cards = b.cards.filter(id => M.own.includes(id)); if (!M.own.includes(b.relic)) b.relic = null; return b; };
  const G = { cls: "kenshi", run: null, b: null, V: null, grade: 3, sou: 1, shiren: 0, units: [], sky: "hiru", snd: lsGet("mh_sound", false) === true, pool: {}, cardQ: {}, bag: [], busy: false, pick: null, fast: reduce || !!M.fast || /[?&]fast=1/.test(location.search), lay: [] };
  window.BK_UI = G;      // しらべる 時に 外から 見る

  /* ---------- 大きさ合わせ ---------- */
  function fit() { const s = Math.min(innerWidth / 1366, innerHeight / 768); G.small = s < .72; document.documentElement.classList.toggle("small", G.small); stage.style.transform = `translate(${-683 * s}px,${-384 * s}px) scale(${s})`; }
  addEventListener("resize", fit); fit();

  /* ---------- 音（本体の「おと」の 設定に 合わせる。はじめは 切） ---------- */
  const SFX = { tap: [.5, 0, 420, 0, .02, .04, 0, 1.4], card: [.6, 0, 300, .01, .03, .09, 1, 1.6, 9], ok: [.7, 0, 660, .01, .06, .18, 0, 1.2, 0, 0, 280, .05], ng: [.5, 0, 220, .02, .06, .16, 0, 1.1, -2], hit: [.8, 0, 190, 0, .02, .1, 4, 2.2, -6], hurt: [.7, 0, 130, 0, .04, .16, 4, 1.6, -3], block: [.5, 0, 520, 0, .02, .1, 1, .6], swish: [.4, 0, 700, .01, .02, .07, 4, 1.8, -24], charge: [.4, 0, 160, .12, .2, .1, 2, 1.4, 9], heavy: [.9, 0, 85, 0, .05, .28, 4, 2.6, -2], buff: [.5, 0, 280, .03, .1, .2, 0, 1.3, 7], curse: [.45, 0, 420, .04, .14, .24, 2, 1.2, -7], win: [.7, 0, 523, .02, .2, .4, 0, 1.3, 0, 0, 262, .08, .08], lose: [.5, 0, 330, .05, .25, .5, 0, 1.2, -1.5], gone: [.6, 0, 880, .01, .1, .3, 0, 1, 0, 0, 440, .06], turn: [.4, 0, 500, .01, .03, .08, 0, 1.5] };
  let zzLoad = null;
  if (window.BK_OTO) BK_OTO.init(PATH.vendor);
  if (window.BK_FX) BK_FX.init(PATH.vendor); /* ふだの 演出（fx.js。どの 演出かは その 表） */
  function sfx(k) {
    if (!G.snd || !k) return;
    if (window.BK_OTO && BK_OTO.play(k)) return; /* oto.js の 音。まだ 読めて いない 時は 下の 電子音 */
    if (!SFX[k]) return;
    if (typeof zzfx !== "function") { if (!zzLoad) zzLoad = new Promise(ok => { const s = document.createElement("script"); s.src = PATH.vendor + "zzfx-1.4.0.micro.min.js"; s.onload = ok; document.head.appendChild(s); }).then(() => { try { zzfxV = .16; } catch (e) {} }); zzLoad.then(() => sfx(k)); return; }
    try { if (zzfxX.state === "suspended") zzfxX.resume(); zzfx(...SFX[k]); } catch (e) {}
  }

  /* ---------- 文字（ふりがな・分数） ---------- */
  const U = () => window.MH_UNITS, plain = s => U().plain(String(s == null ? "" : s));
  function rich(s) {
    const f = document.createDocumentFragment(), parts = window.MH_QUIZ.rubyParts(String(s == null ? "" : s));
    for (const p of parts) {
      if (p.b != null) { const r = document.createElement("ruby"); r.append(p.b); const rt = document.createElement("rt"); rt.textContent = p.r; r.append(rt); f.append(r); }
      else String(p.t).split("\n").forEach((line, i) => { if (i) f.append(document.createElement("br")); f.append(window.MH_MATHVIEW.fracNodes(line, document)); });
    }
    return f;
  }
  const SJ = { sansu: "さんすう", kokugo: "こくご", rika: "りか", shakai: "しゃかい", eigo: "えいご" };
  const unitOf = id => U().byId[id];
  const unitName = (id, n) => { const t = plain(unitOf(id) ? unitOf(id).title : ""); return n && t.length > n ? t.slice(0, n - 1) + "…" : t; };
  function stars(id) { const b = lsGet("mh_best", {}), e = b["u:" + id]; return e ? Math.max(0, Math.min(3, e.medal | 0)) : 0; }
  function unitsOfGrade(g) { return window.UNITS.filter(u => u.g === g && u.gen && SJ[u.subj]); }
  /* 出す 単元：今の 学年で、どうじょうの とっくん 3つ ぜんぶ ★3の 単元だけ（ためし版：きろくが ない 時は 学年の 全部）。
     たたかいの 前に、同じ くらいの 重さの 2つから 1つ えらぶ。重さ＝教科の 中の ならび順（後ろほど 重い）、上の かい・そうほど 重い。
     もって いる 単元の 数で むずかしさは かえない。さいきん まちがえた 単元が あれば 2つの うち 1つは それ。 */
  const done3 = (id, b) => { const e = b["u:" + id] || {}; return e.medal >= 3 && e.ta >= 3 && e.sd >= 3; };
  function eligUnits(g) { const all = unitsOfGrade(g), b = lsGet("mh_best", {}), ok = all.filter(u => done3(u.id, b)); return ok.length ? ok : all; }
  function weightOf(u) { const l = unitsOfGrade(u.g).filter(x => x.subj === u.subj); return l.length > 1 ? l.indexOf(u) / (l.length - 1) : .5; }
  function unitPair(r, n) {
    const R = BK.rng(r.seed + "|u|" + n.id), t = ((souN(r) - 1) / 4 + (n.f - 1) / 9) / 2;
    const ng = lsGet("mh_nigate", []), cnt = {}; if (Array.isArray(ng)) ng.forEach(x => { if (x && x.unit) cnt[x.unit] = (cnt[x.unit] || 0) + 1; });
    let pool = eligUnits(G.grade).map(u => ({ id: u.id, w: weightOf(u), m: ((M.miss || {})[u.id] || 0) + (cnt[u.id] || 0), j: R() * .12 }));
    if (pool.length > 2) pool = pool.filter(x => x.id !== r.lastUnit);
    const near = (c, l, k) => l.slice().sort((a, b) => Math.abs(a.w - c) + a.j - (k ? Math.min(a.m, 5) * .04 : 0) - Math.abs(b.w - c) - b.j + (k ? Math.min(b.m, 5) * .04 : 0));
    const a = near(t, pool.filter(x => x.m > 0), true)[0]; let out;
    if (a) { const rest = pool.filter(x => x !== a), clean = rest.filter(x => !x.m); out = [a, near(a.w, clean.length ? clean : rest)[0]]; }
    else out = near(t, pool).slice(0, 2);
    return R.shuffle(out.filter(Boolean).map(x => x.id));
  }
  /* 塔の 中の まちがい：まちがえると +1、正解で -1（さいきんの 分だけ のこる） */
  function missNote(id, ok) { if (!id || !unitOf(id)) return; M.miss = M.miss || {}; const v = Math.max(0, Math.min(9, (M.miss[id] || 0) + (ok ? -1 : 1))); if (v) M.miss[id] = v; else delete M.miss[id]; saveM(); }
  function unitGate(n) {
    const r = G.run, take = id => { r.units = [id]; r.unitFor = n.id; r.lastUnit = id; if (JS) JS.onUnit(r, id, !!((M.miss || {})[id]), unitOf(id).subj); delete r.unitPair; G.bag = []; save(); battle(n); };
    if (!r.unitPair || r.unitPair.node !== n.id || !r.unitPair.ids.every(unitOf)) { r.unitPair = { node: n.id, ids: unitPair(r, n) }; save(); }
    const ids = r.unitPair.ids; if (ids.length < 2) return take(ids[0]);
    base(n.type === "boss" ? "bg-boss-fukurou" : "bg-sougen"); topBar(floorLabel());
    stage.append(el(`<div class="screen sscr ugate"><h1 class="shead">どっちで たたかう？</h1><div class="tcards">${ids.map(id => `<button class="tcard paper ucard" data-u="${id}"><span class="sj ${unitOf(id).subj}">${SJ[unitOf(id).subj]}</span><b></b>${ic("n_" + n.type)}</button>`).join("")}</div></div>`));
    $$(".ucard b").forEach((x, i) => { x.textContent = unitName(ids[i]); });
    $(".screen").addEventListener("click", e => { const b = e.target.closest(".ucard"); if (!b) return; sfx("tap"); take(b.dataset.u); });
  }
  /* 問題：単元ごとに まとめて 作って おき、1問ずつ 使う */
  function nextQ(unit) {
    let p = G.pool[unit];
    if (!p || !p.length) { p = G.pool[unit] = window.unitPick([unit], 10, G.run.seed + "|q|" + unit + "|" + (G.pool["#" + unit] = (G.pool["#" + unit] || 0) + 1)); }
    const it = p.pop(); return it && it.choices && it.choices.includes(it.a) ? it : null;
  }
  function assignQ(uid) {
    for (let t = 0; t < 12; t++) {
      if (!G.bag.length) G.bag = BK.rng(Math.random()).shuffle(G.run.units.slice());
      const q = nextQ(G.bag.pop()); if (q) { G.cardQ[uid] = q; return q; }
    }
    return (G.cardQ[uid] = { unit: G.run.units[0], q: "1 + 1", a: "2", choices: ["1", "2", "3", "4"] });
  }

  /* ふだに 出て くる ことば。おすと 意味が 出る（ふだの 上でも、問題の 紙の よこでも） */
  const KW = { "きらめき": "ふだを 出すのに つかう 光。番が おわっても のこる", "みがく": "ひかりの つるぎの ダメージが その 数だけ ふえる", "ポコ": "おとも。たてを こえた ダメージを かわりに うける。げんきが 0で ねむる", "そだてる": "ポコの げんきと げんきの さいだいが その 数だけ ふえる", "かぞえ": "てきの 番の おわりに、かぞえが げんき いじょうなら その てきは いなくなる", "ねらい": "この 番 矢の ダメージが その 数だけ ふえる", "ひきしぼり": "つぎの 矢の ダメージが その 数だけ ふえる", "ふし": "ポン・ドン・ピの ふだを 出すと たまる", "矢を うって": "矢を 1本 つかう。あたった てきに ささる。番の はじめに 1本も なければ 1本 もどる", "矢が ささった": "うった 矢は、ぬくまで てきに ささった まま", "すけすけ": "うける ダメージが 1に なる。数字は つづく 番の 数", "ぐらぐら": "ふだで はる たてが へる（8なら 6に）", "よろい": "番の おわりに その 数の たて", "とげ": "たたいて きた てきに その 数の ダメージ", "ためぢから": "つぎの こうげきの ダメージが その 数だけ ふえる", "しょんぼりふだ": "出せない ふだ", "にこにこふだ": "コスト 0・たて 4・1回きりの ふだ", "きたえる": "ふだが 少し つよく なる", "きたえた": "少し つよく なった ふだ", "ずっと きく ふだ": "出すと、たたかいが おわるまで きく ふだ", "デッキ": "もって いる ふだ ぜんぶ", "よわらせる": "へなへな・すきだらけ などを てきに つける こと", "とっておく": "番が おわっても 手ふだに のこす", "もやふだ": "じゃまな ふだ。出せない ものが 多い", "おもりふだ": "じゃまな ふだ。出せない ものが 多い", "すきだらけ": "うける ダメージが ふえる（6なら 9に）。数字は つづく 番の 数", "へなへな": "あたえる ダメージが へる（8なら 6に）。数字は つづく 番の 数", "じわじわ": "番の はじめに その 数の ダメージ。まい番 1ずつ へる", "たて": "うける ダメージを その 数だけ ふせぐ。じぶんの 番が 来ると 0に もどる", "1回きり": "つかうと、この たたかいの あいだは もどって こない", "ほしの ちから": "ふだを 出すのに つかう。まい番 もとに もどる",
    "もえる かまえ": "あたえる ダメージが 2ばい。でも うける ダメージも 2ばいに なる", "しずかな かまえ": "この かまえを やめる 時、ほしの ちから +2", "かまえを ぬける": "もえる かまえ・しずかな かまえを やめる",
    "こがたな": "コスト 0・4 ダメージ・1回きりの 小さな ふだ", "とっておける": "番が おわっても 手ふだに のこる", "のこすと きえる": "番の おわりに 手ふだに あると、この たたかいの あいだ きえる",
    "さいしょから 手ふだに": "たたかいの はじめに かならず 引く", "ふせぎ": "よわらせる こうかを その 数だけ ふせぐ", "ぼんやり": "出せない ふだ。番の おわりに きえる", "すてる": "手ふだから すて山へ おくる",
    "X": "のこりの ほしの ちからを ぜんぶ つかう。X は その 数", "こうげき力": "こうげきの ダメージが その 数だけ ふえる。「この 番だけ」と 書いて なければ、たたかいが おわるまで つづく", "ぜんいん": "いま いる てき みんな", "だれか": "てきの 中から くじで きまる", "よこく": "てきの 頭の 上に 出て いる、つぎに する こと",
    "まもり力": "ふだで はる たてが その 数だけ ふえる。「この 番だけ」と 書いて なければ、たたかいが おわるまで つづく", "ほしだま": "まわりに うかぶ たま。番ごとに はたらき、はなつと 大きく はたらく。わくは 3つ", "かみなりだま": "番の おわりに 3 ダメージ。はなつと 8 ダメージ", "こおりだま": "番の おわりに たて 2。はなつと たて 5", "よるだま": "番の おわりに 6 そだつ。はなつと その 数の ダメージ", "ひかりだま": "番の はじめに ほしの ちから +1。はなつと +2", "はなつ": "いちばん 古い ほしだまを つかって なくす", "まりょく": "ほしだまの 数字が その 数だけ ふえる", "まと": "ほしだまの ダメージが ふえる（8なら 12）", "いのり": "10 たまると ほしの かまえ（ダメージ 3ばい・ほしの ちから +3）", "しるし": "たまった 数だけ げんきが へる", "しずかな かまえ": "ぬける 時に ほしの ちから +2", "きず": "出せない ふだ", "やりかえす": "たたいて きた てきに その 数の ダメージ", "かたい まもり": "コスト 1・たて 12・とっておける・1回きりの ふだ", "けす": "この たたかいの あいだ もどって こない", "見る": "山ふだの 上の ふだを 見て、いらなければ すてられる", "かけら": "ほしの かけら。みせで つかう", "つぼみ": "コスト 2。はなを 山ふだに 入れる ふだ", "ひとすじの ひらめき": "コスト 0・2まい 引く・とっておける ふだ" };
  /* 札が 作る 札の 名前も ことばに する（押すと その 札が 見える）。その 札を 作る 札の 文の 中だけ */
  const MADE = {}; BK_D.CARDS.forEach(c => [c.ops || [], (c.up || {}).ops || []].flat().forEach(o => { const d = o && o.op === "make" && o.id !== "self" && BK.CARD[o.id]; if (!d) return; MADE[d.name] = d.id; if (!KW[d.name]) KW[d.name] = (d.cost == null ? "" : "コスト " + d.cost + "・") + d.text.replace(/。/g, "・"); }));
  const KWRE = new RegExp("(" + Object.keys(KW).sort((a, b) => b.length - a.length).map(k => k.replace(/[+]/g, "\\$&")).join("|") + ")", "g");
  const makes = (c, id) => { const d = BK.def(c); return JSON.stringify([d.ops || [], (d.up || {}).ops || []]).includes('"' + id + '"'); };
  const kwMark = c => BK.cardText(c).replace(KWRE, m => (MADE[m] && !makes(c, MADE[m]) ? m : "\u0001" + m + "\u0002"));
  const kwOf = c => [...new Set((kwMark(c).match(/\u0001[^\u0002]*\u0002/g) || []).map(x => x.slice(1, -1)))];
  stage.addEventListener("click", e => { const k = e.target.closest(".kw"); if (k) { e.stopPropagation(); sfx("tap"); const w = k.getAttribute("aria-label") || k.textContent; toast(`${w}：${KW[w]}`, 4200); peek(w); } }, true);
  /* ことばが ふだの 名前の 時（こがたな・きず・つぼみ など）は、その ふだも 見せる。どこかを おすと きえる */
  function peek(w) {
    $$(".peek").forEach(x => x.remove()); const d = Object.values(BK.CARD).find(c => c.name === w); if (!d) return;
    const bx = el(`<div class="peek"></div>`); bx.append(cardEl({ id: d.id, uid: 0 }, { static: true, noUnit: true })); stage.append(bx);
    if (window.gsap && !G.fast) gsap.from(bx, { scale: .5, y: -30, opacity: 0, duration: .22, ease: "back.out(2)" });
    const off = () => { bx.remove(); document.removeEventListener("pointerdown", off, true); }; setTimeout(() => document.addEventListener("pointerdown", off, true), 60); setTimeout(off, 6000);
  }

  /* ---------- 共通の 部品 ---------- */
  /* たたかいの 中の ふだは、いまの ダメージで 数字を 出す（ふえて いれば みどり、へって いれば 青）。
     live: てきの 番号。"auto" なら、生きて いる てきが みんな 同じ 数に なる 時だけ てきの ぶん（すきだらけ）を 入れる */
  function liveDmg(c, live) {
    const b = G.b; if (!b || live == null || b.over) return null;
    const al = BK.alive(b); if (!al.length) return null;
    if (live !== "auto") return BK.previewDmg(G.run, b, c, b.enemies[live]);
    const ps = al.map(e => BK.previewDmg(G.run, b, c, e)); if (!ps[0]) return null;
    if (ps.every(p => p.val === ps[0].val)) return ps[0];
    /* すきだらけの てきと そうで ない てきが いっしょに いる 時：ふつうの 数を 出して、下に「すきだらけには 9」と そえる */
    const p0 = BK.previewDmg(G.run, b, c, null), hi = Math.max(...ps.map(p => p.val));
    if (hi > p0.val) p0.alt = hi;
    return p0;
  }
  function cardTx(c, live) {
    const p = liveDmg(c, live); let done = false;
    return kwMark(c).replace(/(\d+)(?![^\u0001]*\u0002)/g, (m, n, off, str) => {
      if (!done && p && p.n != null && +n === p.n && /^ ?ダメージ/.test(str.slice(off + m.length))) { done = true; return p.val > p.n ? `<b class="upv">${p.val}</b>` : p.val < p.n ? `<b class="dnv">${p.val}</b>` : `<b>${n}</b>`; }
      return `<b>${n}</b>`;
    }).replace(/\u0001/g, '<span class="kw">').replace(/\u0002/g, "</span>").replace(/<span class="kw">ほしの ちから<\/span> ?/g, `<span class="kw en" aria-label="ほしの ちから">${ART("i_cost")}</span>`).split("。").filter(Boolean).map(x => `<span class="sn">${x}</span>`).join(" ") + (p && p.alt && p.n != null ? `<div class="altv">すきだらけには <b>${p.alt}</b></div>` : "");
  }
  /* ふだの 左上：いまの コスト（たたかいの 中は へったり ふえたり する）。ぜんぶ＝のこりの ほしの ちから ぜんぶ */
  function costTx(c) {
    const d = BK.def(c), b = G.b, k = b && c.uid && !b.over ? BK.costOf(b, c) : d.cost;
    return k === "X" ? '<small class="all">ぜんぶ</small>' : k == null ? "－" : k < d.cost ? `<i class="dn">${k}</i>` : k > d.cost ? `<i class="upc">${k}</i>` : k;
  }
  /* ふだの 絵の 場所。ためし版は ファイルの 数に 上限が あるので、絵を まとめた window.BK_CIMG（名前 → data URL）が あれば そちらを 使う */
  const cardSrc = k => (window.BK_CIMG && window.BK_CIMG[k]) || IMG + "cards/" + k + ".webp";
  /* とっておきの ふだの うち、たて長の 絵（img/cards/full/）が ある ものは、絵が ふだ いっぱいに 広がる */
  const FULL = new Set(["c002", "c005", "c008", "c010", "c017", "c020", "c022", "c027", "c028", "c030", "c039", "c040", "c045", "c046", "c048", "c055", "c075", "c078", "c079", "c080", "c088", "c089", "c096", "c104", "c107", "c109", "c117", "c118", "c122", "c125", "c128", "c140", "c146", "c147", "c149", "c151", "c152", "c157", "c160", "c171", "c172", "c179", "c180", "c183", "c192", "c195", "c197", "c198", "c200", "c201", "c209", "c222", "c225", "c229", "c233", "c240", "c241", "c242", "c247", "c259", "c261", "c263", "c267", "c273", "c279", "c282", "c290", "c297", "s002", "s005", "s006", "s010", "s016", "s021", "s024", "s027", "s029", "s031", "s034", "s040", "s042", "s051", "s054", "s056", "s072", "s073", "s074", "s083", "s086", "s088", "s090", "s093", "s101", "s114", "s115", "s120", "s122", "s131", "s138", "s139", "s141", "s143", "s152", "s154", "s157", "s160", "s163", "s168", "s171", "s173", "s175", "s176", "s177", "s178", "s185", "s189", "s192", "s194", "s199", "s206", "s207", "s208", "s213", "s220", "s225", "s229", "s230", "s231", "s234", "s236", "s239", "s243", "s248", "s250", "s264", "s268", "s272"]);
  function cardEl(c, o) {
    o = o || {}; const d = BK.def(c), q = G.cardQ[c.uid], ty = { atk: "こうげき", skl: "まもり・くふう", pow: "ずっと きく", moya: "もういちど", sts: "もやふだ", crs: "おもり" }[d.type];
    const tx = cardTx(c, o.live);
    const e = el(`<div class="card ${d.type} k-${d.cls || "common"} r${d.rar === 2 || d.rar === 3 ? d.rar : 1} ${FULL.has(d.id) ? "full" : ""} ${c.up ? "up" : ""} ${o.static ? "static" : ""} ${q && !o.noUnit ? "" : "nounit"}" data-uid="${c.uid || 0}" role="button" tabindex="0" aria-label="${d.name}">
      <div class="cost">${ART("i_cost")}<span>${costTx(c)}</span></div><div class="art ${d.pic ? "pic" : ""}"><div class="ai">${d.pic ? `<img src="${cardSrc(FULL.has(d.id) ? "full/" + d.id : d.pic === 1 ? d.id : d.pic)}" alt="" draggable="false">` : ART(d.art)}</div></div>
      <div class="nm ${d.name.length > 9 ? "long" : ""}"><span>${d.name}</span></div><div class="ty">${ty}</div>
      <div class="tx ${plainLen(tx) > 50 ? "l3 l4" : plainLen(tx) > 38 ? "l3" : plainLen(tx) > 24 ? "l2" : plainLen(tx) > 16 ? "long" : ""}">${tx}</div>${q && !o.noUnit ? `<div class="un">${unitName(q.unit, 12)}</div>` : ""}</div>`);
    return e;
  }
  const plainLen = h => h.replace(/<[^>]+>/g, "").length;
  function toast(text, ms, y) {
    $$(".toast").forEach(x => x.remove());
    const t = el(`<div class="toast paper" style="position:absolute;left:50%;top:${y || 76}px;transform:translateX(-50%);z-index:60;padding:10px 20px;border-radius:10px;font-size:19px;font-weight:700;white-space:nowrap;box-shadow:0 5px 0 rgba(43,29,18,.5)">${text}</div>`);
    stage.append(t); setTimeout(() => t.remove(), ms || 2200);
  }
  /* 文が わくから はみ出す 時は、入るまで 字を 小さく する（.fit を つけた ところ） */
  function fitAll() { $$(".fit:not([data-fit])").forEach(e => { e.dataset.fit = 1; let f = parseFloat(getComputedStyle(e).fontSize); while (e.scrollHeight > e.clientHeight + 1 && f > 9) e.style.fontSize = (f -= 1) + "px"; }); }
  new MutationObserver(() => requestAnimationFrame(fitAll)).observe(stage, { childList: true, subtree: true });
  /* ひっ算の 形（本体の renderHissan と 同じ ならべ方）。小数点を そろえて たてに ならべる */
  function hissanEl(d) {
    const op = String(d.op || "+"), x = String(d.a), y = String(d.b), e = document.createElement("span"); e.className = "hissan"; e.setAttribute("role", "img"); e.setAttribute("aria-label", `${x} ${op} ${y}`);
    const add = (cls, t) => { const n = document.createElement("span"); n.className = cls; n.textContent = t; e.append(n); };
    if (op === "÷" || op === "/") { add("hs-quotient", " "); add("hs-divisor", y); add("hs-dividend", x); }
    else { const pl = Math.max((x.split(".")[1] || "").length, (y.split(".")[1] || "").length), al = v => pl ? v + (v.includes(".") ? "" : " ") + " ".repeat(pl - (v.split(".")[1] || "").length) : v; add("hs-num", al(x)); add("hs-op", op); add("hs-num", al(y)); add("hs-rule", " "); }
    return e;
  }
  /* ひっ算の 答えを マスに 入れる 形。こたえの 行を 足し、今の マス・入れる・けす・よむ・正しい 答えを 見せる を 返す */
  function hsInput(q) {
    const d = q.hissan, op = String(d.op || "+"), x = String(d.a), y = String(d.b), div = op === "÷" || op === "/", num = /^\d+(\.\d+)?$/;
    const want = String(q.val != null ? q.val : q.a).split("|");
    if (!/^(num|dec|amari)$/.test(q.ans) || !num.test(x) || !num.test(y) || !want.every(w => num.test(w))) return null;
    const e = hissanEl(d); e.classList.add("in"); e.removeAttribute("role");
    const row = (n, cls) => { const r = document.createElement("span"); r.className = cls; for (let i = 0; i < n; i++) { const c = document.createElement("button"); c.type = "button"; c.className = "hc"; r.append(c); } return r; };
    const wide = Math.max(...$$(".hs-num", e).map(n => n.textContent.length), 0);
    const main = row(Math.max(want[0].length, div ? x.length : op === "×" ? x.length + y.length : wide + (op === "+" ? 1 : 0)), "hs-ans"), rows = [main];
    if (div) { const qt = $(".hs-quotient", e); qt.textContent = ""; qt.append(main); } else e.append(main);
    if (want[1] != null) { const am = document.createElement("span"); am.className = "hs-amari"; const lb = document.createElement("i"); lb.textContent = "あまり"; const r2 = row(Math.max(want[1].length, y.length), "hs-ans"); am.append(lb, r2); e.append(am); rows.push(r2); }
    const all = $$(".hc", e), step = c => (div ? c.nextElementSibling : c.previousElementSibling);
    let sel = null; const pick = c => { all.forEach(k => k.classList.toggle("on", k === c)); sel = c; };
    pick(div ? main.firstChild : main.lastChild);
    const text = r => [...r.children].map(c => c.textContent || " ").join("").trim();
    return {
      el: e, pick, has: () => !!text(main),
      put(ch) { sel.textContent = ch; const n = step(sel); if (n) pick(n); },
      back() { if (sel.textContent) return void (sel.textContent = ""); const b = div ? sel.previousElementSibling : sel.nextElementSibling; if (b) { b.textContent = ""; pick(b); } },
      move(k) { const n = k < 0 ? sel.previousElementSibling : sel.nextElementSibling; if (n) pick(n); },
      ok() { return rows.every((r, i) => { const t = text(r) || (i ? "0" : ""); return num.test(t) && +t === +want[i]; }); },
      show(ok) { all.forEach(c => { c.disabled = true; c.classList.remove("on"); }); e.classList.add(ok ? "ok" : "ng"); if (!ok) rows.forEach((r, i) => { const cs = [...r.children], w = want[i]; cs.forEach((c, j) => { c.textContent = w[j - (cs.length - w.length)] || ""; }); }); }
    };
  }
  function pop(text, x, y, cls) {
    const p = el(`<div class="pop ${cls || ""}" style="left:${x}px;top:${y}px">${text}</div>`); stage.append(p);
    if (window.gsap && !G.fast) gsap.fromTo(p, { y: 10, scale: .6, xPercent: -50 }, { y: -46, scale: 1, duration: .5, ease: "back.out(2.4)", onComplete: () => gsap.to(p, { opacity: 0, y: -70, duration: .3, delay: .25, onComplete: () => p.remove() }) });
    else { p.style.transform = "translate(-50%,-40px)"; setTimeout(() => p.remove(), G.fast ? 120 : 800); }
  }
  function banner(text, ms) { const b = el(`<div class="banner">${text}</div>`); stage.append(b); if (window.gsap && !G.fast) gsap.fromTo(b, { scale: .4, opacity: 0 }, { scale: 1, opacity: 1, duration: .28, ease: "back.out(2)" }); return sleep(ms || 800).then(() => b.remove()); }
  const tw = (t, v) => (window.gsap && !G.fast ? new Promise(r => gsap.to(t, Object.assign({ onComplete: r }, v))) : Promise.resolve());
  function base(bg) {
    stopCoach(); clearInterval(G.howT);
    if (G.run) G.sky = SOU[souN(G.run)].sky;
    stage.innerHTML = `<div class="bg" style="background-image:url(${IMG}${bg || "bg-sougen"}.webp)"></div><div class="sky ${G.sky === "hiru" ? "" : G.sky}"></div>
      <svg class="stars ${G.sky === "yoru" ? "on" : ""}" viewBox="0 0 1366 200" aria-hidden="true">${[[90, 40, 5], [260, 110, 3], [420, 50, 4], [610, 90, 3], [760, 36, 5], [930, 120, 3], [1080, 60, 4], [1250, 100, 5], [1320, 30, 3], [520, 150, 3]].map(s => `<circle cx="${s[0]}" cy="${s[1]}" r="${s[2]}" fill="#fff7c9"/>`).join("")}</svg>`;
  }
  function topBar(label) {
    const r = G.run, t = el(`<div class="top wood"><button class="sq" data-a="back" aria-label="もどる">${ART("i_back")}</button>
      <div class="stat" data-a="hp">${ic("i_heart")}<span class="num" id="t-hp">${r.hp}/${r.maxHp}</span></div>
      <div class="stat">${kk()}<span class="num" id="t-kk">${r.kakera}</span></div>
      <div class="relics">${r.relics.map(id => `<button class="relic" data-relic="${id}" aria-label="${BK.RELIC[id].name}">${ART(BK.RELIC[id].art)}</button>`).join("")}</div>
      <div class="bins" id="t-bins">${binsHtml()}</div>
      <div class="sp floor">${label || ""}</div>
      <button class="tb" data-a="deck">${ic("i_deck")}手もち <span class="num">${r.deck.length}</span></button>
      <button class="sq" data-a="set" aria-label="せってい">${ART("i_gear")}</button></div>`);
    t.addEventListener("click", e => {
      const b = e.target.closest("[data-a],[data-relic],[data-bin]"); if (!b) return;
      if (b.dataset.bin != null) { sfx("tap"); return binSheet(+b.dataset.bin); }
      if (b.dataset.relic) { const x = BK.RELIC[b.dataset.relic]; return toast(`${x.name}：${x.text}`, 3000); }
      const a = b.dataset.a; sfx("tap");
      if (a === "back") { if (G.busy) return; save(); title(); }
      if (a === "deck") deckView("手もちの ふだ");
      if (a === "set") settings();
    });
    stage.append(t, el(`<div class="try">ためし版</div>`));
  }
  /* ほしの びん（上の 板に 3つまで ならぶ）。押すと 中身が 出て、たたかいの 中なら つかえる */
  const binIc = id => `<span class="binic" style="--bin:${BK.POTION[id].col}">${ART("bin")}</span>`;
  function binsHtml() { const ps = BK.potionsOf(G.run); return [0, 1, 2].map(i => ps[i] ? `<button class="bin" data-bin="${i}" aria-label="${BK.POTION[ps[i]].name}">${binIc(ps[i])}</button>` : `<span class="bin none"></span>`).join(""); }
  function binSheet(i) {
    const r = G.run, id = BK.potionsOf(r)[i], d = BK.POTION[id]; if (!d || $(".sheet.binsh")) return;
    const b = G.b, can = b && !b.over && !b.pend && !G.busy && !$(".sheet.q"), al = can ? BK.alive(b) : [];
    const v = el(`<div class="veil" style="z-index:50"></div>`), s = el(`<div class="sheet paper binsh" style="z-index:51"><div class="binbig">${binIc(id)}</div><h2>${d.name}</h2><div class="sub">${d.text}</div>
      <div class="acts">${can ? (d.target === "one" && al.length > 1 ? al.map(e => `<button class="btn green" data-use="${b.enemies.indexOf(e)}">${e.name}に つかう</button>`).join("") : `<button class="btn green" data-use="0">つかう</button>`) : `<p class="dnote">たたかいの 中で つかえるよ</p>`}
      <button class="btn sm wd" data-a="drop">すてる</button><button class="btn sm wd" data-a="x">とじる</button></div></div>`);
    const close = () => { v.remove(); s.remove(); };
    s.addEventListener("click", async e => {
      const u2 = e.target.closest("[data-use]"), a = e.target.closest("[data-a]");
      if (a && a.dataset.a === "x") return close();
      if (a && a.dataset.a === "drop") { BK.dropPotion(r, i); sfx("tap"); close(); syncBins(); return save(); }
      if (!u2 || G.busy) return;
      close(); G.busy = true; clearPick(); sfx("ok");
      await settle(BK.usePotion(r, G.b, i, +u2.dataset.use)); syncBins();
      syncBattle(); G.busy = false; afterAct();
    });
    stage.append(v, s);
  }
  function syncBins() { const t = $("#t-bins"); if (t) t.innerHTML = binsHtml(); }
  function syncTop() { syncBins(); const r = G.run, V = G.V; const h = $("#t-hp"), k = $("#t-kk"); if (h) h.textContent = (V ? V.php : r.hp) + "/" + r.maxHp; if (k) k.textContent = r.kakera; }
  function save() {
    if (G.run && !G.run.over) {
      const b = G.b, qn = {}; for (const k in G.pool) if (k[0] === "#") qn[k] = G.pool[k];
      /* たたかいの とちゅうも しまう（手ふだ・山ふだの 順・てき・出て いる 問題）。開き直すと 同じ 場面から */
      const bt = b && !b.over && !b.pend && !b.q.length ? { node: b.node, b: BK.saveBattle(b), cardQ: G.cardQ } : null;
      lsSet(SAVE, { run: G.run, sky: G.sky, grade: G.grade, qn, bt });
    } else { try { localStorage.removeItem(SAVE); } catch (e) {} } }
  /* そう：10かいで 1そう。上の そうほど 夕方 → 夜 */
  const SOU = [null, { name: "ほしくずの はら", sky: "hiru" }, { name: "ゆうやけの おか", sky: "yuu" }, { name: "たそがれの もり", sky: "yuu" }, { name: "つきあかりの みね", sky: "yoru" }, { name: "ほしぞらの てっぺん", sky: "yoru" }];
  const souN = r => (r && r.sou) || 1, kai = r => (souN(r) - 1) * 10 + (r.floor || 1);
  const floorLabel = () => `${SOU[souN(G.run)].name}　<span class="num">${kai(G.run)}</span>かい`;
  const pityOf = n => M.pity && M.pity.sou === n ? Math.min(3, M.pity.n) : 0;

  /* ---------- はじまり（したく） ---------- */
  /* はじまりは 3つの 画面：タイトル → タイプ → もちふだ → しゅっぱつ（単元は たたかいの 前に 2つから えらぶ） */
  const STEPS = ["タイプ", "もちふだ"];
  const stepBar = i => `<button class="btn sm wd back" data-a="back" aria-label="もどる">${ic("i_back")}</button><ol class="steps">${STEPS.map((s, j) => `<li class="${j === i ? "on" : j < i ? "done" : ""}"><i>${j < i ? ART("i_check") : j + 1}</i>${s}</li>`).join("")}</ol>`;
  const donHtml = () => `<div class="don"><span id="don">${ic("acorn")}<b>${M.don}</b></span><button data-a="don">ためし用 +50</button></div>`;
  const donClick = b => { if (b.dataset.a !== "don") return false; M.don += 50; saveM(); $("#don b").textContent = M.don; return true; };
  /* 実績「ほしの きろく」（jisseki.js）。ない 時は 何も しない */
  const JS = window.BK_JS || null; if (JS) JS.init({ M, saveM, el, ART, sfx, stage: () => stage });
  function title() {
    G.b = null; G.V = null; G.busy = false; G.run = null; G.sky = "hiru";
    /* 前の ためし版の つづき（今は ない ふだが 入って いる）は つかわない */
    const sv0 = lsGet(SAVE, null), sv = sv0 && sv0.run && sv0.run.deck && sv0.run.deck.every(c => BK.CARD[c.id]) ? sv0 : null, ui = lsGet("mh_ui", {});
    if (!G.gset) { G.gset = 1; G.grade = (sv && sv.grade) || (ui.grade >= 1 && ui.grade <= 6 ? ui.grade : 3); }
    base("bg-title");
    stage.append(el(`<div class="screen tscr">
      <h1 class="logo"><img src="${IMG}logo.webp" alt="ほしふる とうの ぼうけんたい"></h1>
      <div class="herobig"><div class="shadow"></div><img src="${IMG}${heroImg()}.webp" alt="ほしの けんし"></div>
      <div class="tmenu">
        <button class="btn go" data-a="new">${sv && sv.run ? "はじめから" : "ぼうけんに 出る"}</button>
        ${sv && sv.run ? `<button class="btn go teal" data-a="cont">つづきから（${kai(sv.run)}かい）</button>` : ""}
        <div class="trow"><button class="btn wd zukan" data-a="mochi">${ic("gift")}もちふだ</button><button class="btn wd zukan" data-a="zukan">${ic("i_book")}ずかん</button><button class="btn wd zukan" data-a="kiroku">${ic("i_map")}きろく</button></div>${JS ? `<button class="btn wd zukan jsbtn" data-a="hoshi">${ic("i_star")}ほしの きろく<i class="num">${JS.count()}／${JS.total}</i></button>` : ""}
      </div>
      ${donHtml()}<div class="try">ためし版</div><div class="tryg"><span>ためし用 がくねん</span>${[1, 2, 3, 4, 5, 6].map(g => `<button data-g="${g}" class="${g === G.grade ? "on" : ""}">${g}</button>`).join("")}</div></div>`));
    $(".screen").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; sfx("tap"); if (donClick(b)) return;
      if (b.dataset.a === "mochi") return mochiView();
      if (b.dataset.a === "zukan") return zukanView();
      if (b.dataset.a === "kiroku") return kirokuView();
      if (b.dataset.a === "hoshi") return JS.open();
      if (b.dataset.g) { G.grade = +b.dataset.g; $$(".tryg button").forEach(x => x.classList.toggle("on", x === b)); return; }
      if (b.dataset.a === "new") { G.sou = TRY_OPEN ? 1 : Math.min(BK.SOU_MAX, (M.sou || 0) + 1); return M.sou ? souScr() : typeScr(); }
      if (b.dataset.a === "cont") { G.run = sv.run; G.run.lock = lockNow(); /* とちゅうで ボックスから ひらいた とっておきも、つづきから 出る */ G.sky = sv.sky || G.sky; G.grade = sv.grade || G.grade; G.pool = Object.assign({}, sv.qn); G.cardQ = {}; resume(sv.bt); }
    });
  }
  /* 0. そうえらび（1そうめを クリアして から 出る）。クリアした そうの つぎまで えらべる。ひかる 星＝おたすけの ほし */
  function souScr() {
    base("bg-tou");
    stage.append(el(`<div class="screen sscr"><button class="btn sm wd back" data-a="back" aria-label="もどる">${ic("i_back")}</button><h1 class="shead">どの そうから のぼる？</h1>
      <div class="tcards sous">${SOU.slice(1).map((x, i) => { const n = i + 1, open = n <= (M.sou || 0) + 1, done = n <= (M.sou || 0), pt = pityOf(n);
        return `<button class="tcard paper sou ${n === G.sou ? "on" : ""} ${open ? "" : "lock"}" data-sou="${n}" ${open ? "" : "disabled"}><span class="tart ${x.sky}" style="background-image:url(${IMG}bg-sougen.webp)"><i>${n}</i></span><b>${x.name}</b><span class="tinfo">${n * 10 - 9}〜${n * 10}かい</span>${pt ? `<span class="pity">${ic("i_star").repeat(pt)}</span>` : ""}${n === 1 && M.toshi > 10 ? `<span class="rec">${ic("feather")}${M.toshi}かい</span>` : ""}${done ? `<span class="pk done">${ART("i_check")}</span>` : ""}</button>`; }).join("")}</div>
      <button class="btn go next" data-a="next">つぎへ</button></div>`));
    $(".screen").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; sfx("tap");
      if (b.dataset.a === "back") return title();
      if (b.dataset.a === "next") return typeScr();
      if (b.dataset.sou) { G.sou = +b.dataset.sou; $$(".tcard").forEach(x => x.classList.toggle("on", x === b)); }
    });
  }
  /* 1. タイプえらび：えらんだ タイプの 子を 左に 大きく。下の まるで 切りかえる（スレスパの キャラえらびの 型） */
  /* タイプごとの 戦い方：この じゅんに 出すと 強い、の 見本（代表の 札と みじかい ことば） */
  const HOW = {
    kenshi: [["c033", "ためる"], ["dosshiri", "すきを つくる"], ["c037", "おしきる"]],
    mamorite: [["c143", "たてを はる"], ["c106", "かさねる"], ["c009", "はねかえす"]],
    mahou: [["c154", "たまを よぶ"], ["c170", "ふやす"], ["c155", "はなつ"]],
    tanken: [["c069", "けす"], ["c018", "けすと 引く"], ["c030", "ばくはつ"]],
    tsurugi: [["s033", "きらめき＋"], ["s043", "ためる"], ["s003", "いっきに"]],
    yumi: [["s235", "ねらう"], ["s214", "うつ"], ["s226", "また つがえる"]],
    otomo: [["s095", "ポコを よぶ"], ["s148", "そだてる"], ["s125", "ポコが こうげき"]],
  };
  /* 1→2→3 の じゅんに 札を 光らせて、出す じゅんばんを 見せる */
  function howLoop() {
    clearInterval(G.howT); let i = 0;
    const step = () => { const cs = $$(".tdeck.how .tdc"), ar = $$(".tdeck.how .harr"); if (!cs.length) return clearInterval(G.howT); cs.forEach((c, j) => c.classList.toggle("now", j === i)); ar.forEach((a, j) => a.classList.toggle("now", j === i - 1)); i = (i + 1) % (cs.length + 1); };
    step(); if (!reduce) G.howT = setInterval(step, 900);
  }
  function typeScr() {
    if (!M.types.includes(G.cls)) G.cls = "kenshi";
    base("bg-tou");
    stage.append(el(`<div class="screen sscr typesc">${stepBar(0)}
      <div class="tstage"><div class="tglow"></div><div class="thero"></div></div>
      <div class="tinfo3 paper"><h2 class="tname"></h2><p class="ttext"></p><div class="tdeck"></div><div class="tcount"></div></div>
      <div class="tpick">${BK_D.CLASSES.map(k => { const open = M.types.includes(k.id); return `<button class="tp ${k.id === G.cls ? "on" : ""} ${open ? "" : "lock"}" data-cls="${k.id}" aria-label="${k.name}"><span class="tpi">${PICS.hero[k.id] ? `<img src="${IMG}${PICS.hero[k.id]}.webp" alt="" onload="if(this.naturalHeight>this.naturalWidth*1.5)this.classList.add('tall')">` : ART(k.art)}</span>${open ? "" : `<em>${ic("acorn")}${TYPE_PRICE[k.id]}</em>`}</button>`; }).join("")}</div>
      <div class="shiren paper hide" id="shiren"></div>
      <button class="btn go next" data-a="next">つぎへ</button>${donHtml()}</div>`));
    const show = anim => {
      const k = BK_D.CLASSES.find(x => x.id === G.cls), pic = PICS.hero[k.id], n = BK_D.CARDS.filter(c => c.cls === k.id && c.rar >= 1 && c.rar <= 3).length;
      $(".thero").innerHTML = pic ? `<img src="${IMG}${pic}.webp" alt="${k.name}">` : `<div class="tsil"><img src="${IMG}hero.webp" alt=""><span class="tsi">${ART(k.art)}</span></div>`;
      $(".tname").textContent = k.name; $(".ttext").textContent = k.text; $(".tcount").innerHTML = `${ic("i_deck")}${n}しゅるいの ふだ`;
      const how = (HOW[k.id] || []).filter(x => BK.CARD[x[0]]), dk = $(".tdeck"); dk.innerHTML = ""; dk.classList.add("how");
      how.forEach(([id, w], i) => { if (i) dk.append(el(`<span class="harr" aria-hidden="true"></span>`)); const c = el(`<div class="tdc"><b class="hstep"><i>${i + 1}</i>${w}</b></div>`); c.prepend(cardEl({ id, uid: 0 }, { static: true, noUnit: true })); dk.append(c); });
      howLoop();
      $$(".tp").forEach(x => x.classList.toggle("on", x.dataset.cls === G.cls));
      if (anim && window.gsap && !G.fast) { gsap.from(".thero > *", { x: -60, opacity: 0, duration: .28, ease: "power2.out" }); gsap.from(".tdc", { y: 30, opacity: 0, duration: .22, stagger: .05 }); }
    };
    show(false);
    /* ほしの しれん：5そうめを クリアした タイプは、5そうめが 1だんずつ 手ごわく なる。えらばせず、ゲームが きめる（星の 数だけ 見せる） */
    const shDraw = () => { const bx = $("#shiren"), n = shNow(G.cls); if (!n) return bx.classList.add("hide"); bx.classList.remove("hide");
      bx.innerHTML = `<span class="shs">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? "on" : ""}">${ART("i_star")}</i>`).join("")}</span><span class="shx">${ic(BK.SHIREN[n].art)}${BK.SHIREN[n].text}</span>`; };
    shDraw();
    $(".screen").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; sfx("tap"); if (donClick(b)) return;
      if (b.dataset.a === "back") return M.sou ? souScr() : title();
      if (b.dataset.a === "next") return mochiScr();
      if (b.dataset.cls && !M.types.includes(b.dataset.cls)) return buyType(b.dataset.cls);
      if (b.dataset.cls && b.dataset.cls !== G.cls) { G.cls = b.dataset.cls; show(true); shDraw(); }
    });
  }
  /* 2. もちふだ（もって いく ものを えらぶ）→ しゅっぱつ */
  function mochiScr() {
    base("bg-tou");
    stage.append(el(`<div class="screen sscr">${stepBar(1)}</div>`));
    $(".screen").addEventListener("click", e => { const b = e.target.closest("button"); if (b && b.dataset.a === "back") { sfx("tap"); typeScr(); } });
    mochiView(() => { G.run = BK.newRun(Date.now().toString(36), { units: [], easy: G.grade <= 2, cls: G.cls, lock: lockNow(), bring: bringOf(G.cls), sou: G.sou, pity: pityOf(G.sou), shiren: shNow(G.cls) }); G.pool = {}; G.cardQ = {}; save(); gift(); });
  }
  function resume(bt) {
    const r = G.run, n = r.at && BK.nodeOf(r, r.at);
    if (r.gift && !r.at) return gift();
    if (r.souPick && !r.at) return souPick();
    if (r.souEnd) return souEnd();
    if (n && !r.cleared.includes(n.id)) { if (bt && bt.node === n.id && bt.b) { try { return battle(n, bt); } catch (e) { const o = $("#bt"); if (o) o.parentNode.removeChild(o); } } openNode(n); } else map();
  }
  /* はじまりの おくりもの（3つから 1つ） */
  function gift() {
    const r = G.run; if (!r.gift) return souPick();
    base("bg-tou"); topBar(floorLabel());
    const s = sheet("panel", "はじまりの おくりもの", "gold", `<div class="big2 big3">${r.gift.map((k, i) => { const g = BK.GIFTS[k]; return `<button class="btn opt ${["", "teal", "green"][i]}" data-i="${i}">${ic(g.art)}${g.name}<small>${g.text}</small></button>`; }).join("")}</div>`);
    s.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (!b) return; const out = BK.takeGift(r, +b.dataset.i); sfx("ok"); save(); gotGift(out); });
  }
  /* そうの おくりもの：とばした そうの 数だけ、ふだを 1まいずつ えらぶ（おまもり・きたえる・げんきは もう 入って いる） */
  function souPick() {
    const r = G.run; if (!r.souPick) return map();
    base("bg-tou"); topBar(floorLabel());
    const s = sheet("panel", "そうの おくりもの", "gold", `<div>${(r.got || []).map(id => `<span class="got">${ic(BK.RELIC[id].art)}${BK.RELIC[id].name}</span>`).join("")}</div><div class="sub">ふだを 1まい えらぼう（あと ${r.souPick}回）</div><div class="row"></div><button class="btn sm wd" data-a="skip">えらばない</button>`);
    BK.souPickCards(r).forEach(id => { const w = el(`<div class="pickc" data-id="${id}"></div>`); w.append(cardEl({ id, uid: 0 }, { static: true })); $(".row", s).append(w); });
    s.addEventListener("click", e => { const p = e.target.closest(".pickc"), k = e.target.closest("[data-a=skip]"); if (!p && !k) return; BK.takeSouPick(r, p ? p.dataset.id : null); sfx(p ? "ok" : "tap"); save(); souPick(); });
  }
  /* ばんにんを たおした あと：めずらしい ふだ 1まい →「つづける／きょうは ここまで」 */
  function souEnd() {
    const r = G.run, n = souN(r); base("bg-tou"); topBar(floorLabel()); syncTop();
    if (r.souCards && r.souCards.length) {
      const s = sheet("panel", `${n}そうめ クリア！`, "gold", `<div><span class="got">${ic("i_heart")}${r.hp}/${r.maxHp}</span></div><div class="sub">ふだを 1まい えらぼう</div><div class="row"></div><button class="btn sm wd" data-a="skip">えらばない</button>`);
      r.souCards.forEach(id => { const w = el(`<div class="pickc" data-id="${id}"></div>`); w.append(cardEl({ id, uid: 0 }, { static: true })); $(".row", s).append(w); });
      if (window.confetti && !G.fast) try { window.confetti({ particleCount: 120, spread: 90, origin: { y: .3 } }); } catch (e) {}
      s.addEventListener("click", e => { const p = e.target.closest(".pickc"), k = e.target.closest("[data-a=skip]"); if (!p && !k) return; BK.takeSouCard(r, p ? p.dataset.id : null); sfx(p ? "ok" : "tap"); save(); souEnd(); });
      return;
    }
    const nx = SOU[n + 1], s = sheet("panel", `${n}そうめ クリア！`, "gold", `<div class="big2"><button class="btn opt" data-a="go"><span class="tart ${nx.sky}" style="background-image:url(${IMG}bg-sougen.webp)"><i>${n + 1}</i></span>つづける<small>${nx.name}</small></button><button class="btn opt teal" data-a="stop">${ic("i_sleep")}きょうは ここまで</button></div>`);
    s.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b) return; sfx("tap"); if (b.dataset.a === "go") { BK.nextSou(r); save(); map(); } else { BK.stopSou(r); result(true); } });
  }
  /* タイプを どんぐりで ひらく */
  function buyType(id) {
    const k = BK_D.CLASSES.find(x => x.id === id), p = TYPE_PRICE[id], ok = M.don >= p;
    const s = sheet("binsh", "タイプを ひらく", "teal", `<div class="binbig">${ic(k.art, "binic")}</div><h2>${k.name}</h2><div class="sub">${k.text}</div><div class="acts"><button class="btn green" data-a="buy" ${ok ? "" : "disabled"}>${ic("acorn")}${p}　ひらく</button><button class="btn sm wd" data-a="x">やめる</button></div>`), v = s.previousSibling;
    s.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; if (b.dataset.a === "buy") { M.don -= p; M.types.push(id); G.cls = id; saveM(); sfx("ok"); return typeScr(); } sfx("tap"); v.remove(); s.remove(); });
  }
  /* もちふだ：ひらいた ふだ・おまもりの ずかん＋もって いく ものを えらぶ＋どんぐりの ボックス */
  function mochiView(go) {
    const v = el(`<div class="veil" style="z-index:${go ? 5 : 50};${go ? "background:none" : ""}"></div>`), s = el(`<div class="sheet paper deck mochiv ${go ? "step" : ""}" style="z-index:${go ? 6 : 51}"><h2>${go ? "もって いく ものを えらぼう" : "もちふだ"}</h2>${go ? `<button class="btn green x gogo" data-a="go">しゅっぱつ</button>` : `<button class="btn sm wd x" data-a="x">とじる</button>`}
      <div class="box"><div class="boxic">${ic("gift")}</div><div class="left"></div><button class="btn green pull" data-a="pull">${ic("acorn")}${BOX_PRICE}　ひく</button><div class="mydon">${ic("acorn")}<b></b></div></div><div class="pickbar"></div><div class="mtypes"></div><div class="mtabs"></div><div class="grid"></div></div>`);
    let tab = "cls";
    const draw = () => {
      const all = boxAll(), own = all.filter(id => M.own.includes(id)), rest = all.length - own.length, b = bringOf(G.cls);
      const mine = id => isRel(id) ? (!BK.RELIC[id].cls || BK.RELIC[id].cls === G.cls) : ["common", G.cls].includes(BK.CARD[id].cls);
      $(".left", s).innerHTML = `のこり <b>${rest}</b>／${all.length}`; $(".mydon b", s).textContent = M.don;
      const kp = JS ? JS.kippu() : 0; $(".pull", s).disabled = !rest || (!kp && M.don < BOX_PRICE); $(".pull", s).innerHTML = kp ? `${ic("gift")}きっぷ ${kp}　ひく` : `${ic("acorn")}${BOX_PRICE}　ひく`;
      $(".pickbar", s).innerHTML = `もって いく　${ic("i_deck")}<b>${b.cards.filter(mine).length}／3</b>　${ic("gift")}<b>${b.relic ? 1 : 0}／1</b>`;
      const kind = id => isRel(id) ? "rel" : BK.CARD[id].cls === "common" ? "common" : "cls";
      const K = BK_D.CLASSES.find(k => k.id === G.cls), cnt = t => own.filter(mine).filter(id => kind(id) === t).length;
      /* タイトルから 開いた 時：どの タイプの もちふだを 見るか（しゅっぱつの 前は、もう えらんだ タイプだけ） */
      $(".mtypes", s).innerHTML = go ? "" : BK_D.CLASSES.filter(k => M.types.includes(k.id)).map(k => `<button class="mty ${k.id === G.cls ? "on" : ""}" data-ty="${k.id}" aria-label="${k.name}">${ic(k.art)}</button>`).join("");
      s.classList.toggle("hasty", !go);
      $(".mtabs", s).innerHTML = [["cls", K.name, K.art], ["common", "きょうつう", "i_deck"], ["rel", "おまもり", "gift"]].map(t => `<button class="mtab k-${t[0] === "cls" ? G.cls : t[0]} ${tab === t[0] ? "on" : ""}" data-tab="${t[0]}">${ic(t[2])}<span>${t[1]}</span><i>${cnt(t[0])}</i></button>`).join("");
      const g = $(".grid", s); g.innerHTML = ""; g.classList.toggle("rels", tab === "rel");
      own.filter(mine).filter(id => kind(id) === tab).forEach(id => {
        const on = isRel(id) ? b.relic === id : b.cards.includes(id), w = el(`<div class="pickc ${on ? "on" : ""}" data-id="${id}">${on ? `<span class="pk">${ART("i_check")}</span>` : ""}</div>`);
        if (isRel(id)) { const R = BK.RELIC[id]; w.append(el(`<div class="mrel"><span class="rb">${ART(R.art)}</span><b>${R.name}</b><small class="fit">${R.text}</small></div>`)); }
        else w.append(cardEl({ id, uid: 0 }, { static: true, noUnit: true }));
        g.append(w);
      });
      if (tab !== "rel") for (let i = 0; i < rest; i++) g.append(el(`<div class="qback"><span>？</span></div>`));
    };
    s.addEventListener("click", e => {
      const a = e.target.closest("[data-a]"), p = e.target.closest(".pickc"), tb = e.target.closest("[data-tab]"), ty = e.target.closest("[data-ty]");
      if (tb) { sfx("tap"); tab = tb.dataset.tab; draw(); $(".grid", s).scrollTop = 0; return; }
      if (ty) { sfx("tap"); G.cls = ty.dataset.ty; tab = "cls"; draw(); $(".grid", s).scrollTop = 0; return; }
      if (a && a.dataset.a === "x") { v.remove(); s.remove(); const d = $("#don b"); if (d) d.textContent = M.don; return; }
      if (a && a.dataset.a === "go") { sfx("ok"); return go(); }
      if (a && a.dataset.a === "pull") {
        if (a.disabled) return; const left = boxAll().filter(id => !M.own.includes(id)), id = left[Math.floor(Math.random() * left.length)];
        if (!(JS && JS.useKippu())) M.don -= BOX_PRICE; M.own.push(id); saveM(); sfx("ok"); draw(); return gotView(id);
      }
      if (!p) return; const id = p.dataset.id, b = bringOf(G.cls); sfx("tap");
      if (isRel(id)) b.relic = b.relic === id ? null : id;
      else if (b.cards.includes(id)) b.cards = b.cards.filter(x => x !== id);
      else if (b.cards.length < 3) b.cards.push(id); else return;
      saveM(); draw();
    });
    draw(); stage.append(v, s);
  }
  /* はじまりの おくりもので もらった ものを 絵で 見せる（ふだ・おまもり・びん・かけら・げんき） */
  function gotGift(out) {
    if (!out) return souPick();
    base("bg-tou"); topBar(floorLabel());
    const s = sheet("panel gotg", "もらった！", "gold", `<div class="gotrow"></div><div><button class="btn green" data-a="ok">つぎへ</button></div>`), row = $(".gotrow", s);
    const big = (art, t) => row.append(el(`<div class="gbig"><span class="gi">${ART(art)}</span><b>${t}</b></div>`));
    if (out.k === "kakera") big("kakera", "+100"); if (out.k === "maxhp") big("heart", "+8");
    if (out.relic) { const R = BK.RELIC[out.relic]; row.append(el(`<div class="mrel"><span class="rb">${ART(R.art)}</span><b>${R.name}</b><small class="fit">${R.text}</small></div>`)); }
    if (out.card) row.append(cardEl({ id: out.card, uid: 0 }, { static: true, noUnit: true }));
    (out.ups || []).forEach(id => { const w = el(`<div class="gup"><span class="gi">${ART("i_up")}</span></div>`); w.prepend(cardEl({ id, uid: 0, up: true }, { static: true, noUnit: true })); row.append(w); });
    (out.bins || []).forEach(id => row.append(el(`<div class="mrel"><span class="rb gbin" style="border:0;background:none;padding:0">${binIc(id)}</span><b>${BK.POTION[id].name}</b><small class="fit">${BK.POTION[id].text}</small></div>`)));
    if (window.gsap && !G.fast) gsap.from(row.children, { scale: .3, y: 40, rotation: -10, opacity: 0, duration: .35, stagger: .12, ease: "back.out(2)" });
    s.addEventListener("click", e => { if (e.target.closest("[data-a=ok]")) { sfx("tap"); souPick(); } });
  }
  function gotView(id) {
    const v = el(`<div class="veil" style="z-index:60"></div>`), s = el(`<div class="sheet paper binsh gotv" style="z-index:61"><div class="ribbon gold">ひらいた！</div><div class="gotc"></div><div class="sub">これから ずっと つかえる</div><div class="acts"><button class="btn green" data-a="x">やったー</button></div></div>`);
    if (isRel(id)) { const R = BK.RELIC[id]; $(".gotc", s).append(el(`<div class="mrel"><span class="rb">${ART(R.art)}</span><b>${R.name}</b><small class="fit">${R.text}</small></div>`)); }
    else $(".gotc", s).append(cardEl({ id, uid: 0 }, { static: true, noUnit: true }));
    s.addEventListener("click", e => { if (e.target.closest("[data-a=x]")) { v.remove(); s.remove(); } });
    stage.append(v, s);
    if (window.gsap && !G.fast) gsap.from($(".gotc", s), { scale: .3, rotation: -12, duration: .35, ease: "back.out(2)" });
    if (window.confetti && !G.fast) confetti({ particleCount: 70, spread: 80, origin: { y: .5 }, zIndex: 99 });
  }

  /* ---------- 地図 ---------- */
  const NODE_NAME = { battle: "もや", elite: "大きな もや", rest: "ひとやすみ", event: "ふしぎ", shop: "みせ", treasure: "たからばこ", boss: "ばんにん" };
  /* 地図：塔を 下から 上へ のぼる たての 地図。今 いる かいが 見える ように スクロール */
  function map() {
    const r = G.run; G.b = null; G.V = null; G.busy = false; save();
    base("bg-tou"); topBar(floorLabel());
    const W = 720, H = 1180, px = n => 150 + n.x * ((W - 300) / 3) + ((n.f * 37 + n.x * 23) % 5 - 2) * 9, py = n => n.type === "boss" ? 110 : H - 100 - (n.f - 1) * ((H - 300) / 8);
    const go = BK.choices(r), wrap = el(`<div class="mapwrap"><div class="mapsheet paper vmap" style="height:${H}px"><svg class="lines" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg></div></div>`), sheet = $(".mapsheet", wrap);
    let lines = "";
    for (const n of r.map) for (const id of n.next) { const m = BK.nodeOf(r, id), on = r.cleared.includes(n.id) && (r.cleared.includes(m.id) || r.at === m.id); lines += `<path d="M${px(n)} ${py(n)} L${px(m)} ${py(m)}" stroke="${on ? "#e2574c" : "#b89a66"}" stroke-width="${on ? 9 : 6}" stroke-dasharray="${on ? "" : "2 16"}" stroke-linecap="round" fill="none"/>`; }
    $(".lines", sheet).innerHTML = lines;
    for (let f = 1; f <= 9; f++) sheet.append(el(`<div class="fl" style="top:${py({ f })}px">${(souN(r) - 1) * 10 + f}</div>`));
    for (const n of r.map) {
      const cls = go.includes(n.id) ? "go" : r.cleared.includes(n.id) ? "done" : "far";
      sheet.append(el(`<button class="node ${n.type} ${cls}" style="left:${px(n)}px;top:${py(n)}px" data-id="${n.id}" aria-label="${n.f}かい ${NODE_NAME[n.type]}">${ART("n_" + n.type)}</button>`));
    }
    const cur = r.at ? BK.nodeOf(r, r.at) : null;
    sheet.append(el(`<div class="me" style="left:${cur ? px(cur) : W / 2}px;top:${cur ? py(cur) : H - 10}px"><img src="${IMG}${heroImg()}.webp" alt=""></div>`));
    stage.append(wrap, el(`<div class="legend vleg paper">${["battle", "elite", "event", "shop", "rest", "treasure", "boss"].map(t => `<span>${ic("n_" + t)}${NODE_NAME[t]}</span>`).join("")}</div>`));
    const y0 = cur ? py(cur) : H; wrap.scrollTop = Math.max(0, y0 - 470);
    if (go.length && window.gsap && !G.fast) { const t = Math.max(0, Math.min(...go.map(id => py(BK.nodeOf(r, id)))) - 300); gsap.to(wrap, { scrollTop: t, duration: .7, delay: .25, ease: "power2.inOut" }); }
    if (M.tut === 1 && go.length) setTimeout(() => coach("map"), G.fast ? 50 : 1000);
    sheet.addEventListener("click", e => {
      const b = e.target.closest(".node"); if (!b) return;
      if (!b.classList.contains("go")) { const n = BK.nodeOf(r, b.dataset.id); return toast(NODE_NAME[n.type]); }
      sfx("tap"); const n = BK.enter(r, b.dataset.id); if (n) { save(); openNode(n); }
    });
  }
  function openNode(n) {
    if (n.type === "battle" || n.type === "elite" || n.type === "boss") return G.run.unitFor === n.id && G.run.units.length ? battle(n) : unitGate(n);
    if (n.type === "rest") return rest(n); if (n.type === "shop") return shop(n); if (n.type === "event") return eventScr(n); if (n.type === "treasure") return treasure(n);
  }
  function doneNode(n) { if (!G.run.cleared.includes(n.id)) G.run.cleared.push(n.id); save(); map(); }

  /* ---------- たたかい ---------- */
  const HERO = { cx: 300, feet: 384, w: 262 };
  /* 主人公の 絵：新しい 絵が ある タイプは その 子、まだの タイプは 仮の 絵 */
  function heroImg(cls) { return PICS.hero[cls || (G.run && G.run.cls) || G.cls] || "hero"; }
  function battle(node, bt) {
    const r = G.run, { b, ev } = bt ? { b: BK.loadBattle(r, bt.b), ev: [] } : BK.startBattle(r, node); G.b = b; G.cardQ = bt ? bt.cardQ || {} : {}; G.pick = null; if (JS) JS.onBattleStart(r, b, !!bt);
    base(node.type === "boss" ? "bg-boss-fukurou" : "bg-sougen"); topBar(floorLabel());
    const n = b.enemies.length, xs = n === 1 ? [960] : n === 2 ? [820, 1090] : [740, 940, 1140];
    G.lay = b.enemies.map((e, i) => { let d = D.ENEMIES[e.key], boss = d.img === "boss", pc = PICS.teki.includes(e.key), w = boss ? 300 : Math.round((pc ? 206 : 176) * Math.min(d.size * (d.elite ? 1.18 : 1), n === 3 ? (pc ? 0.9 : 0.95) : d.elite ? 1.7 : 1.3)); if (pc && !boss) w = Math.min(w, 236); const h = boss ? 330 : Math.round(w * (pc ? 1.04 : 1.22)); return { cx: xs[i], feet: boss ? 388 : 380, w, h, boss }; });
    const sc = el(`<div class="screen" id="bt">
      <div class="unit hero" style="left:${HERO.cx - HERO.w / 2}px;top:${HERO.feet - 282}px;width:${HERO.w}px;height:282px"><div class="shadow"></div><img src="${IMG}${heroImg()}.webp" alt="ほしの けんし"></div>
      <div class="bar" id="p-bar" style="left:${HERO.cx - 120}px;top:${HERO.feet + 14}px;width:240px"><i></i><b></b></div>
      <div class="shieldn hide" id="p-blk" style="left:${HERO.cx - 158}px;top:${HERO.feet + 2}px">${ART("i_shield")}<span></span></div>
      <div class="hdama" id="p-orbs" style="left:${HERO.cx - 150}px;top:${HERO.feet - 292}px"></div>
      <button class="poko" id="p-poko" style="left:${HERO.cx + 96}px;top:${HERO.feet - 96}px" hidden></button>
      <div class="tags" id="p-tags" style="left:${HERO.cx - 120}px;top:${HERO.feet + 50}px;width:330px"></div>
      ${b.enemies.map((e, i) => { const L = G.lay[i], d = D.ENEMIES[e.key]; return `
        <div class="unit enemy ${d.elite ? "elite" : ""} ${L.boss ? "bossu" : ""}" data-e="${i}" style="left:${L.cx - L.w / 2}px;top:${L.feet - L.h}px;width:${L.w}px;height:${L.h}px"><div class="shadow"></div>${d.elite || L.boss ? `<div class="aura"></div>` : ""}<img src="${IMG}${tekiPic(e.key, L.boss)}.webp" alt="${e.name}" style="${tekiHue(e.key, d)}"></div>
        <button class="intent" data-i="${i}" style="left:${L.cx}px;top:${Math.max(70, L.feet - L.h - 66)}px"></button>
        <div class="bar en" data-b="${i}" style="left:${L.cx - 85}px;top:${L.feet + 14}px;width:170px"><i></i><b></b></div>
        <div class="shieldn hide" data-s="${i}" style="left:${L.cx - 122}px;top:${L.feet + 2}px">${ART("i_shield")}<span></span></div>
        <div class="tags" data-t="${i}" style="left:${L.cx - 110}px;top:${L.feet + 50}px;width:230px;justify-content:center"></div>`; }).join("")}
      <div class="combo hide" id="combo"></div>
      ${r.units.length ? `<div class="uplate"><span class="sj ${(unitOf(r.units[0]) || {}).subj || ""}">${SJ[(unitOf(r.units[0]) || {}).subj] || ""}</span><b>${unitName(r.units[0], 18)}</b></div>` : ""}
      <div class="orb" id="orb">${ART("i_orb")}<div class="n"></div></div>
      <div class="pile draw" id="pdraw">山ふだ<b></b></div><div class="pile disc" id="pdisc">すて山<b></b></div>
      <button class="btn teal endturn" id="end">番を おわる</button>
      <div class="hand" id="hand"></div></div>`);
    stage.append(sc);
    sc.addEventListener("click", e => {
      const en = e.target.closest(".unit.enemy"), it = e.target.closest(".intent"), tg = e.target.closest(".tag[data-tip], .hd[data-tip]"), cd = e.target.closest(".card");
      if (cd && cd.parentNode.id === "hand") { if (cd._drag && Date.now() - cd._drag < 400) return; return onCard(+cd.dataset.uid); }
      if (en && G.pick != null && en.classList.contains("pick")) { const uid = G.pick; clearPick(); return ask(uid, +en.dataset.e); }
      if (G.pick != null && !e.target.closest(".toast")) clearPick();
      if (it) { return toast(intentTip(BK.intent(r, b, b.enemies[+it.dataset.i]))); }
      if (tg) return toast(tg.dataset.tip, 3000);
      if (e.target.closest("#end")) return endTurn();
      if (e.target.closest("#pdraw")) { sfx("tap"); return deckView(`山ふだ　${b.draw.length}まい`, null, null, b.draw, "これから 引く ふだ（引く 順は ひみつ）"); }
      if (e.target.closest("#pdisc")) { sfx("tap"); return deckView(`すて山　${b.disc.length}まい`, null, null, b.disc, "つかった ふだ。山ふだが なくなると まざって もどるよ"); }
      if (e.target.closest("#orb")) return toast("ほしの ちから：ふだの 左上の 数だけ つかうよ", 3200);
      clearPick();
    });
    sc.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("card")) { e.preventDefault(); onCard(+e.target.dataset.uid); } });
    G.V = { php: r.hp, pblk: b.block, e: b.enemies.map(x => ({ hp: x.hp, blk: x.block })) };
    b.enemies.forEach((x, i) => { if (x.dead) $(`.unit.enemy[data-e="${i}"]`).classList.add("dead", "hide"); });
    G.busy = true;
    (async () => { syncBattle(true); if (!bt) await entrance(node.type); idle(); if (!bt) await banner(node.type === "boss" ? "ばんにん " + b.enemies[0].name : node.type === "elite" ? "大きな もやだ！" : "もやが あらわれた！", 900); if (bt) { syncBattle(); G.busy = false; return; } await runEvents(ev); syncBattle(); G.busy = false; save(); if (!M.tut) coach("battle"); })();
  }
  /* てきの 登場：ふつうは ぽんと 出る。大きな もや・ばんにんは 画面が くらく なって、上から ずしんと おりて くる */
  function entrance(kind) {
    if (!window.gsap || G.fast) return Promise.resolve();
    const es = $$(".unit.enemy img"), big = kind === "elite" || kind === "boss";
    if (!big) { gsap.from(es, { scale: .3, opacity: 0, y: 30, duration: .32, stagger: .08, ease: "back.out(2.2)", transformOrigin: "50% 100%" }); return sleep(260); }
    const dk = el(`<div class="fxdark"></div>`); stage.append(dk);
    return new Promise(res => {
      const tl = gsap.timeline({ onComplete: () => { dk.remove(); res(); } });
      tl.fromTo(dk, { opacity: 0 }, { opacity: 1, duration: .25 })
        .from(es, { y: -420, scaleY: 1.25, scaleX: .85, duration: .34, stagger: .1, ease: "power3.in", transformOrigin: "50% 100%" })
        .add(() => { shake(26); sfx("heavy"); $$(".unit.enemy .aura").forEach(a => a.classList.add("on")); })
        .to(es, { scaleY: .82, scaleX: 1.16, duration: .08, transformOrigin: "50% 100%" })
        .to(es, { scaleY: 1, scaleX: 1, duration: .4, ease: "elastic.out(1,.4)" })
        .to(dk, { opacity: 0, duration: .35 }, "-=.25");
    });
  }
  function idle() { if (!window.gsap || G.fast) return; $$(".unit img").forEach((im, i) => gsap.to(im, { y: i ? -9 : -6, duration: 1.1 + i * .17, yoyo: true, repeat: -1, ease: "sine.inOut", delay: i * .2 })); }
  const TIP = { str: "こうげきが 強く なって いる", weak: "へなへな：あたえる ダメージが へる（8なら 6に）", vuln: "すきだらけ：うける ダメージが ふえる（6なら 9に）", poison: "じわじわ：番の はじめに へる", thorns: "たたくと やりかえされる", renkama: "せいかいが つづく ほど こうげきが 強く なる", metal: "番の おわりに たてが ふえる", drawPlus: "まい番 1まい 多く 引く", moyabarai: "もやカードを けすと たてが ふえる", count: "ふだを 3まい 出すと たてを はる" };
  const TAGIC = { str: "i_str", weak: "i_weak", vuln: "i_vuln", poison: "i_poison", thorns: "i_thorns", renkama: "chain", metal: "moon", drawPlus: "gift", moyabarai: "broom", count: "i_count" };
  Object.assign(TIP, { demon: "番の はじめに こうげきが ふえる", doubleTap: "つぎの こうげきを 2回 おこなう", vigor: "つぎの こうげき 1回だけ ダメージが ふえる", accuracy: "こがたなの ダメージが ふえる", rupture: "ふだで じぶんの げんきが へると こうげきが ふえる", thousand: "ふだを 出すたび ぜんぶの てきに ダメージ", infBlades: "番の はじめに こがたなを 1まい もらう", rushdown: "もえる かまえに なると 2まい 引く", dex: "ふだで はる たてが ふえる", envenom: "こうげきが 通ると じわじわを あたえる", fumes: "番の はじめに ぜんぶの てきに じわじわ", hymn: "番の はじめに ひかりの いちげきを もらう", establishment: "とっておいた ふだの コストが へる", masterReality: "作られる ふだが きたえた 形に なる", study: "番の おわりに ひとすじの ひらめきを 山ふだに 入れる", magnetism: "番の はじめに きょうつうの ふだを もらう", panache: "ふだを 5まい 出すたび ぜんぶの てきに ダメージ", sadistic: "てきを よわらせるたび ダメージ", omega: "番の おわりに ぜんぶの てきに ダメージ", barricade: "たてが 番の はじめに 0に もどらない", feelNoPain: "ふだが きえるたび たてを はる", juggernaut: "たてを はるたび てきに ダメージ", afterImage: "ふだを 出すたび たて 1", buffer: "つぎに うける ダメージを ふせぐ", fortress: "かまえを かえるたび たてを はる", repair: "たたかいの あと げんきが もどる", rage: "この 番 こうげきを 出すたび たてを はる", bomb: "あと 何番かで ぜんぶの てきに ダメージ", noBlock: "ふだで たてを はれない", artifact: "ふせぎ：よわらせる こうかを ふせぐ", wrath: "もえる かまえ：あたえる ダメージも うける ダメージも 2ばい", calm: "しずかな かまえ：やめる 時に ほしの ちから +2", dbl: "この 番、こうげきの ダメージが 2ばい", choke: "ふだを 出すたび この てきの げんきが へる（この 番だけ）", mark: "この てきを こうげきするたび たてを はる" });
  Object.assign(TAGIC, { barricade: "wall", feelNoPain: "i_shield", juggernaut: "shieldbash", afterImage: "i_shield", buffer: "bigshield", fortress: "wall", repair: "heart", rage: "fire", dex: "i_shield", envenom: "i_poison", fumes: "i_poison", hymn: "spark", establishment: "moon", masterReality: "i_up", study: "gift", magnetism: "gift", panache: "burst", sadistic: "i_weak", omega: "burst", bomb: "i_count", noBlock: "i_weak", demon: "i_up", doubleTap: "twin", vigor: "fire", accuracy: "spark", rupture: "i_str", thousand: "burst", infBlades: "spark", rushdown: "cards", artifact: "i_shield", wrath: "fire", calm: "moon", dbl: "twin", choke: "i_weak", mark: "i_shield" });
  Object.assign(TIP, { focus: "ほしだまの 数字が その 数だけ ふえる", mantra: "10 たまると ほしの かまえ（ダメージ 3ばい・ほしの ちから +3）", divine: "この 番 ダメージ 3ばい", mato: "ほしだまの ダメージが ふえる（8なら 12）", shirushi: "しるしの うちで この 数だけ げんきが へる",
    energyPlus: "番の はじめに ほしの ちから +1", brutality: "番の はじめに げんき −1、1まい 引く", tools: "番の はじめに 1まい 引いて 1まい すてる", biased: "番の はじめに まりょく −1", creative: "番の はじめに ずっと きく ふだを もらう", echo: "番の さいしょの ふだが 2回 はたらく", electro: "かみなりだまが てき ぜんいんに あたる", heatsinks: "ずっと きく ふだを 出すたび 引く", hello: "番の はじめに ふつうの ふだを もらう", loop: "番の はじめに さいしょの ほしだまが はたらく", static: "ダメージを うけたら かみなりだま", storm: "ずっと きく ふだを 出すたび かみなりだま", deva: "番の はじめの ほしの ちからが ふえて いく", devotion: "番の はじめに いのり +", foresight: "番の はじめに 山ふだの 上を 見る", likeWater: "番の おわりに しずかな かまえなら たて", nirvana: "山を のぞくたび たて",
    orbL: "かみなりだま：番の おわりに だれかに 3 ダメージ。はなつと 8 ダメージ", orbF: "こおりだま：番の おわりに たて 2。はなつと たて 5", orbD: "よるだま：番の おわりに 6 そだつ。はなつと げんきの 少ない てきに その 数の ダメージ", orbP: "ひかりだま：番の はじめに ほしの ちから +1。はなつと +2" });
  Object.assign(TAGIC, { focus: "stars", mantra: "i_star", divine: "i_star", mato: "eye", shirushi: "crack", energyPlus: "i_orb", brutality: "heart", tools: "cards", biased: "stars", creative: "gift", echo: "voice", electro: "orbL", heatsinks: "cards", hello: "gift", loop: "wind", static: "orbL", storm: "orbL", deva: "i_orb", devotion: "i_star", foresight: "eye", likeWater: "drop", nirvana: "i_shield" });
  Object.assign(TIP, { combust: "番の おわりに げんき −1、てき ぜんいんに ダメージ", corruption: "まもり・くふうが コスト 0。出すと きえる", darkEmbrace: "ふだが きえるたび 1まい 引く", evolve: "もやふだを 引くたび 引く", fireBreath: "もやふだ・おもりふだを 引くたび てき ぜんいんに ダメージ" });
  Object.assign(TAGIC, { combust: "fire", corruption: "moon", darkEmbrace: "cards", evolve: "moya", fireBreath: "flame" });
  Object.assign(TIP, { intang: "すけすけ：うける ダメージが 1に なる", frail: "ぐらぐら：ふだで はる たてが へる（8なら 6に）", corpse: "たおれると ほかの てきに ダメージ", wellLaid: "番の おわりに ふだを とっておける", wraith: "番の おわりに まもりが 1 へる" });
  Object.assign(TAGIC, { intang: "moon", frail: "i_weak", corpse: "burst", wellLaid: "bookmark", wraith: "moon" });
  Object.assign(TIP, { regen: "いやし：番の おわりに げんきが もどる（1ずつ へる）" }); Object.assign(TAGIC, { regen: "heart" });
  Object.assign(TIP, { kira: "きらめき：ふだを 出すのに つかう。番が おわっても のこる", forge: "ひかりの つるぎの ダメージが ふえて いる", genesis: "ふだを 作るたび こうげき力 +1", kiraBoom: "きらめきが うごくたび てき ぜんいんに ダメージ", kiraShield: "きらめきを つかうたび たて", autoForge: "番の はじめに つるぎを みがく", kiraTurn: "番の はじめに きらめきが ふえる", gaze: "こうげきした てきの こうげきが この 番だけ へる", spin: "ほしの ちからを 4 つかうたび +1", dot: "5まい 出すと つぎの 番に 多く 引く", parry: "ひかりの つるぎを 出すと たても はる", makeBlock: "ふだを 作るたび たて", bonusKakera: "たたかいの あと ほしの かけらが ふえる", bladeAll: "ひかりの つるぎが てき ぜんいんに あたる", bladeTwice: "ひかりの つるぎが 2回 あたる", royal: "番の はじめに 1まい 引いて 1まい けす", voidForm: "まい番 はじめの 2まいが コスト 0", reflect: "この 番 ふせいだ ダメージを かえす" });
  Object.assign(TAGIC, { kira: "stars", forge: "bigsword", genesis: "i_str", kiraBoom: "burst", kiraShield: "shield", autoForge: "bigsword", kiraTurn: "stars", gaze: "eye", spin: "stars", dot: "cards", parry: "shieldcard", makeBlock: "shield", bonusKakera: "purse", bladeAll: "bigsword", bladeTwice: "bigsword", royal: "cards", voidForm: "moon", reflect: "thorn" });
  Object.assign(TIP, { poko: "ポコ：たてを こえた ダメージを かわりに うける。げんきが 0で ねむる", doom: "かぞえ：てきの 番の おわりに、げんき いじょうなら いなくなる", pokoStr: "ポコの こうげきが 強く なって いる", stray: "番の はじめに 山ふだの 上の 1まいが 手ふだに（のこすと きえる）", doomTurn: "番の はじめに 前の てきに かぞえ", dance: "コスト 2いじょうを 出すたび たて", seedPoko: "ひかりの たねを 出すたび ポコが そだつ", seedWatch: "ひかりの たねを 出すたび 前の てきの げんきが へる", aim1: "番の さいしょの こうげきが 強く なる", bond: "ポコの げんきが へると てき ぜんいんの げんきも へる", ache: "番の はじめに げんき −1", ethDraw: "「のこすと きえる」を 引くたび 1まい 引く", veil: "かぞえを のせるたび たて", ethBlock: "「のこすと きえる」を 出すたび たて", doomForm: "こうげきの ダメージと 同じ 数の かぞえを のせる", amp: "すきだらけと へなへなが 2ばい きく", doomPlay: "この 番 ふだを 出すたび かぞえ", costUp: "この 番 ふだの コスト +1" });
  Object.assign(TAGIC, { doom: "i_count", pokoStr: "poko", stray: "cards", doomTurn: "i_count", dance: "shield", seedPoko: "poko", seedWatch: "stars", aim1: "eye", bond: "chain", ache: "heart", ethDraw: "cards", veil: "shield", ethBlock: "shield", doomForm: "i_count", amp: "i_vuln", doomPlay: "i_count", costUp: "i_weak" });
  Object.assign(TIP, { arrows: "矢：うつと てきに ささる。番の はじめに 1本も なければ 1本 もどる", stuck: "ささり：矢が ささって いる", aim: "ねらい：この 番 矢の ダメージが ふえる", stretch: "ひきしぼり：つぎの 矢の ダメージが ふえる", mel: "ふし：ポン・ドン・ピの ふだを 出すと たまる", sadWall: "しょんぼりふだが できるたび たて", aimTurn: "番の はじめに ねらい", sadJoy: "番の はじめに しょんぼりふだ 1まいが にこにこふだに", sadTurn: "番の はじめに しょんぼりふだが 1まい 入る", arrowBoom: "矢が ささるたび てき ぜんいんに ダメージ", stretchTurn: "番の はじめに ひきしぼり", arrowDbl: "矢の ダメージ 2ばい", flute: "ふしが たまるたび 山ふだの 上の ふだを 出す", lull: "ふしが 3つ そろって いると たて", hum: "ふしが たまるたび 1まい 引く", jagged: "ささって いる てきへの こうげきが 強く なる", ponPath: "ポンの ふしが たまるたび たて", tune: "ピの ふしが たまるたび ふだを きたえる", donHowl: "ドンの ふしが たまるたび てき ぜんいんに ダメージ", pullEnergy: "番で はじめて 矢を ぬくと ほしの ちから +1", nextArrow: "つぎの 矢の ダメージが ふえる" });
  Object.assign(TAGIC, { arrows: "arrow", stuck: "arrow", aim: "eye", stretch: "wind", sadWall: "shield", aimTurn: "eye", sadJoy: "heart", sadTurn: "moya", arrowBoom: "burst", stretchTurn: "wind", arrowDbl: "arrow", flute: "voice", lull: "moon", hum: "voice", jagged: "thorn", ponPath: "shield", tune: "i_up", donHowl: "voice", pullEnergy: "stars", nextArrow: "arrow" });
  const POWNAME2 = { stuck: "ささった！", pull: "矢を ぬいた", aim: "ねらい", stretch: "ひきしぼり", quiver: "矢が ふえた", sadWall: "なぐさめの かべ", aimTurn: "まいあさの れんしゅう", sadJoy: "よろこびの めざめ", sadTurn: "ぼんやりの 日々", arrowBoom: "ばくはつの 矢", stretchTurn: "土の下の ねっこ", arrowDbl: "やじり みがき", flute: "わすれられた ふえ", lull: "ねむりの 子もりうた", hum: "くちずさみ", jagged: "ぎざぎざの 矢", ponPath: "ポンの 道すじ", tune: "ちょうりつ", donHowl: "あらあらしい わおん", pullEnergy: "かけごえ", doom: "かぞえ", pokoStr: "ポコの ちから みがき", stray: "まよいこむ ふだ", doomTurn: "かぞえの めざまし", dance: "おどる たて", seedPoko: "たねの めぐみ", seedWatch: "ひかりの みはり", aim1: "ねらいすまし", bond: "むすぶ きずな", ache: "ひらめき ぜんかい", ethDraw: "ひきこみの かぜ", veil: "ベールの たて", ethBlock: "きえる ひかりの まもり", doomForm: "かぞえの すがた", forge: "つるぎを みがいた", genesis: "つくる ほど つよく", kiraBoom: "きらめき ばくはつ", kiraShield: "ほしの こ", autoForge: "じどう みがき", kiraTurn: "はじまりの ひかり", gaze: "おうの まなざし", spin: "ぐるぐる めぐる", dot: "ちいさな あおい てん", parry: "うけながし", makeBlock: "つくる たて", bonusKakera: "おまけの かけら", bladeAll: "さがす ひかり", bladeTwice: "つるぎの けんじゃ", royal: "ぜいたくな 王", voidForm: "からっぽの かたち", reflect: "はねかえしの たて", regen: "いやし", wellLaid: "よういの いい ひと", wraith: "すきとおる からだ", intang: "すけすけ", frail: "ぐらぐら", corpse: "ばくはつの しるし", combust: "じばくの ほのお", corruption: "むりょうの くふう", darkEmbrace: "手ばなしの めぐみ", evolve: "もやの かて", fireBreath: "もやの ほのお", focus: "まりょく", mantra: "いのり", divine: "ほしの かまえ", mato: "まと", shirushi: "しるし", energyPlus: "ひっしの かまえ", brutality: "ちからの めざめ", tools: "したくの たしなみ", biased: "かたよる ひらめき", creative: "ひらめきの たね", echo: "こだまの すがた", electro: "ひろがる いなずま", heatsinks: "ねつ にがし", hello: "ごあいさつ ふだ", loop: "ぐるぐる めぐり", static: "せいでんき", storm: "あらしの まえぶれ", deva: "ほしあかりの すがた", devotion: "まいにちの いのり", foresight: "さきを よむ め", likeWater: "みずの ごとく", nirvana: "さとりの ひとみ" };
  const POWNAME = { demon: "ぐんぐん つよく", doubleTap: "にどうち", vigor: "ためぢから", accuracy: "するどい こがたな", rupture: "きずの ちから", thousand: "ちりぢりの かぜ", infBlades: "こがたなの たば", rushdown: "いきおいの かまえ", artifact: "ふせぎ", dex: "まもり力 +", envenom: "どくの はもの", fumes: "どくの けむり", hymn: "せんいの うた", establishment: "まちぼうけの わざ", masterReality: "つくる ほどの ちから", study: "まなびの ひ", magnetism: "ひきよせの ふえ", panache: "はなやかな ひとさし", sadistic: "いじわるの こころ", omega: "はな", bomb: "じかん ばくだん", barricade: "たての とりで", feelNoPain: "手ばなしの たて", juggernaut: "たての とつげき", afterImage: "のこりかげ", buffer: "みがわりの まく", bufferUse: "ふせいだ！", fortress: "こころの とりで", repair: "ねむりの なおし", rage: "いかりの たて", strDown: "こうげき力 −", maxEnergy: "ほしの ちから −", next_energy: "つぎの 番 ちから +", next_draw: "つぎの 番 多く 引く", next_dbl: "つぎの 番 2ばい", next_wrath: "つぎの 番 もえる かまえ" };
  function syncTags() {
    const b = G.b; if (!b) return;
    let t = ""; if (b.stance !== "none") t += tag(b.stance, ""); if (b.st.str) t += tag("str", (b.st.str > 0 ? "+" : "") + b.st.str); if (b.st.weak) t += tag("weak", b.st.weak); if (b.st.vuln) t += tag("vuln", b.st.vuln); if (b.dbl) t += tag("dbl", ""); if (b.st.dex) t += tag("dex", "+" + b.st.dex); if (b.rage) t += tag("rage", b.rage); if (b.noBlock > 0) t += tag("noBlock", b.noBlock); for (const bm of b.bombs) t += tag("bomb", bm.t);
    for (const k of ["thorns", "renkama", "metal", "drawPlus", "moyabarai", "demon", "doubleTap", "vigor", "accuracy", "rupture", "thousand", "infBlades", "rushdown", "artifact", "envenom", "fumes", "hymn", "establishment", "masterReality", "study", "magnetism", "panache", "sadistic", "omega", "barricade", "feelNoPain", "juggernaut", "afterImage", "buffer", "fortress", "repair"]) if (b.pow[k]) t += tag(k, k === "renkama" || k === "drawPlus" ? "" : b.pow[k]);
    if (b.focus) t += tag("focus", (b.focus > 0 ? "+" : "") + b.focus); if (b.mantra) t += tag("mantra", b.mantra + "/10");
    for (const k of ["energyPlus", "brutality", "tools", "biased", "creative", "echo", "electro", "heatsinks", "hello", "loop", "static", "storm", "deva", "devotion", "foresight", "likeWater", "nirvana", "combust", "corruption", "darkEmbrace", "evolve", "fireBreath", "wellLaid", "wraith", "regen"]) if (b.pow[k]) t += tag(k, ["electro", "echo", "creative", "hello", "tools", "corruption", "darkEmbrace"].includes(k) ? "" : b.pow[k]);
    if (b.st.intang) t += tag("intang", b.st.intang); if (b.st.frail) t += tag("frail", b.st.frail);
    if (b.cls === "tsurugi" || b.kira) t = `<button class="tag kira" data-tip="${TIP.kira}">${ic("stars")}${b.kira}</button>` + t; if (b.forge) t += tag("forge", "+" + b.forge);
    for (const k of ["genesis", "kiraBoom", "kiraShield", "autoForge", "kiraTurn", "gaze", "spin", "dot", "parry", "makeBlock", "bonusKakera", "bladeAll", "bladeTwice", "royal", "voidForm"]) if (b.pow[k]) t += tag(k, ["bladeAll", "bladeTwice", "royal", "voidForm"].includes(k) ? "" : b.pow[k]);
    if (b.reflect) t += tag("reflect", "");
    for (const k of ["pokoStr", "stray", "doomTurn", "dance", "seedPoko", "seedWatch", "aim1", "bond", "ache", "ethDraw", "veil", "ethBlock", "doomForm"]) if (b.pow[k]) t += tag(k, ["stray", "bond", "ethDraw", "doomForm", "aim1"].includes(k) ? "" : b.pow[k]);
    if (b.cls === "yumi" || b.quiver) t = `<button class="tag kira" data-tip="${TIP.arrows}">${ic("arrow")}${b.arrows}</button>` + t;
    if (b.aim) t += tag("aim", "+" + b.aim); if (b.stretch) t += tag("stretch", "+" + b.stretch); if (b.nextArrowMul > 1) t += tag("nextArrow", "×" + b.nextArrowMul);
    if (b.mel) for (const [k, nm] of [["pon", "ポン"], ["don", "ドン"], ["pi", "ピ"]]) if (b.mel[k]) t += `<button class="tag mel ${k}" data-tip="${TIP.mel}">${nm}</button>`;
    for (const k of ["sadWall", "aimTurn", "sadJoy", "sadTurn", "arrowBoom", "stretchTurn", "arrowDbl", "flute", "lull", "hum", "jagged", "ponPath", "tune", "donHowl", "pullEnergy"]) if (b.pow[k]) t += tag(k, ["sadJoy", "sadTurn", "arrowDbl", "flute", "hum", "jagged", "tune", "pullEnergy"].includes(k) ? "" : b.pow[k]);
    if (b.amp > 0) t += tag("amp", b.amp); if (b.doomPlay) t += tag("doomPlay", b.doomPlay); if (b.costUp) t += tag("costUp", "");
    const ob = $("#p-orbs"); if (ob) ob.innerHTML = b.cls === "mahou" || b.orbs.length ? Array.from({ length: Math.max(b.slots, b.orbs.length) }, (_, i) => { const o = b.orbs[i]; return o ? `<button class="hd" data-tip="${TIP["orb" + o.k]}">${ART("orb" + o.k)}${o.k === "D" ? `<b>${o.v}</b>` : ""}</button>` : `<i class="hd none"></i>`; }).join("") : "";
    const pk = $("#p-poko"); if (pk) { pk.hidden = !(b.pokoHp > 0); pk.dataset.tip = TIP.poko; pk.innerHTML = ART("poko") + `<b>${ic("i_heart")}${b.pokoHp}/${b.pokoMax}</b>`; }
    $("#p-tags").innerHTML = t; const hero = $(".unit.hero"); if (hero) hero.dataset.stance = b.stance;
  }
  const FOE_PW = ["fly", "curl", "mal", "plated", "barricade", "slow", "intang", "link", "spore", "ritual", "angry", "enrage", "curious", "regen", "fade", "shift", "rebirth", "minion"];
  Object.assign(TIP, { f_fly: "とんで いる：うける ダメージが 半分。この 回数 たたくと おちて、1回 休む", f_curl: "はじめて げんきが へった 時、たてを はる", f_mal: "げんきが へる たびに たてを はる（その 番の あいだ だんだん ふえる）", f_plated: "番の おわりに この 数の たてを はる。げんきを へらすと 1ずつ へる", f_barricade: "たてが 番の はじめに きえない", f_slow: "のろのろ：ふだを 1まい 出すたび、うける ダメージが 1ずつ ふえる（その 番だけ）", f_intang: "すりぬけ：この 番は どんな こうげきも 1ダメージ", f_link: "なかまが のこって いると、たおしても よみがえる", f_spore: "たおすと こちらが すきだらけに なる", f_ritual: "番ごとに こうげきが 強く なる", f_angry: "たたかれる たびに こうげきが 強く なる", f_enrage: "「まもり・くふう」の ふだを 出すと こうげきが 強く なる", f_curious: "「ずっと きく」の ふだを 出すと こうげきが 強く なる", f_regen: "番ごとに げんきが もどる", f_fade: "この 番数が すぎると いなく なる", f_shift: "あと この 数の ダメージで まるく なって、たてと とげを はる", f_rebirth: "たおしても 1回だけ めざめて、げんきが ぜんぶ もどる", f_minion: "おやぶんを たおすと いっしょに いなく なる" });
  Object.assign(TAGIC, { f_fly: "feather", f_curl: "i_shield", f_mal: "wall", f_plated: "shield", f_barricade: "wall", f_slow: "i_count", f_intang: "moon", f_link: "chain", f_spore: "powder", f_ritual: "i_up", f_angry: "fire", f_enrage: "fire", f_curious: "eye", f_regen: "heart", f_fade: "i_count", f_shift: "shieldbash", f_rebirth: "stars", f_minion: "chain" });
  const tag = (k, n) => `<button class="tag" data-tip="${TIP[k]}">${ic(TAGIC[k])}${n}</button>`;
  function intentTip(o) { return o.k === "atk" || o.k === "steal" ? `つぎに ${o.n}${o.times > 1 ? " を " + o.times + "かい" : ""} こうげきして くる` + (o.k === "steal" ? "（かけらも とる）" : "") : o.k === "block" ? "つぎに たてを はる" : o.k === "str" ? "つぎに ちからを ためる" : o.k === "sleep" ? "ねむって いる" : o.k === "heal" ? "つぎに なかまの げんきを もどす" : o.k === "call" ? "つぎに なかまを よぶ" : o.k === "escape" ? "つぎに にげる（とった かけらは もどらない）" : o.k === "charge" ? "じゅんびを して いる" : o.k === "stun" ? "ふらふら して いて、何も できない" : "つぎに こちらを よわらせる"; }
  function syncBattle(first) {
    const r = G.run, b = G.b, V = G.V; if (!b) return;
    V.php = r.hp; V.pblk = b.block; b.enemies.forEach((e, i) => { V.e[i].hp = e.hp; V.e[i].blk = e.block; });
    bars(); syncTop();
    syncTags();
    b.enemies.forEach((e, i) => {
      const d = D.ENEMIES[e.key], it = $(`.intent[data-i="${i}"]`), tg = $(`.tags[data-t="${i}"]`);
      if (e.dead) { it.classList.add("hide"); tg.innerHTML = ""; return; }
      const o = BK.intent(r, b, e);
      it.className = "intent " + (o.k === "atk" || o.k === "steal" ? "atk" : "");
      it.innerHTML = o.k === "atk" || o.k === "steal" ? `${ic(o.boom ? "burst" : "n_battle")}${o.n}${o.times > 1 ? `<small>×${o.times}</small>` : ""}` : o.k === "heal" ? `${ic("heart")}<small>かいふく</small>` : o.k === "call" ? `${ic("voice")}<small>よぶ</small>` : o.k === "escape" ? `${ic("wind")}<small>にげる</small>` : o.k === "charge" ? `${ic("i_count")}<small>${o.label && o.label.length <= 2 ? o.label : "じゅんび"}</small>` : o.k === "stun" ? `${ic("i_sleep")}<small>ふらふら</small>` : o.k === "block" ? `${ic("i_shield")}<small>たて</small>` : o.k === "str" ? `${ic("i_up")}<small>ためる</small>` : o.k === "sleep" ? `${ic("i_sleep")}<small>ぐう…</small>` : `${ic("i_weak")}<small>よわらせる</small>`;
      it.setAttribute("aria-label", intentTip(o));
      let s = `<span class="tag name ${d.elite ? "elite" : d.img === "boss" ? "boss" : ""}">${d.elite || d.img === "boss" ? ic("crown") : ""}${e.name}</span>`; if (d.count) s += tag("count", `${Math.min(e.cnt, d.count)}/${d.count}`);
      const pw = e.pw || {}; for (const k of FOE_PW) { if (!pw[k]) continue; if (k === "thorns" || (k === "intang" && !e.intangNow) || (k === "slow" && !e.slowN && false)) continue; s += tag("f_" + k, k === "fly" || k === "fade" || k === "plated" || k === "curl" ? pw[k] : k === "slow" ? "+" + (e.slowN || 0) : k === "shift" ? pw.shift - (e.shiftN || 0) : ""); }
      if (e.st.str) s += tag("str", "+" + e.st.str); if (e.st.weak) s += tag("weak", e.st.weak); if (e.st.vuln) s += tag("vuln", e.st.vuln); if (e.st.poison) s += tag("poison", e.st.poison); if (e.st.thorns) s += tag("thorns", e.st.thorns); if (e.st.choke) s += tag("choke", e.st.choke); if (e.st.mark) s += tag("mark", e.st.mark); if (e.st.mato) s += tag("mato", e.st.mato); if (e.st.shirushi) s += tag("shirushi", e.st.shirushi); if (e.st.corpse) s += tag("corpse", ""); if (e.st.stuck) s += tag("stuck", e.st.stuck > 1 ? e.st.stuck : ""); if (e.st.doom) s += `<button class="tag doom" data-tip="${TIP.doom}">${ic("i_count")}${e.st.doom}</button>`;
      tg.innerHTML = s;
    });
    $("#orb .n").innerHTML = `${b.energy}<small>/${b.maxEnergy}</small>`; $("#orb").classList.toggle("zero", b.energy === 0);
    $("#pdraw b").textContent = b.draw.length; $("#pdisc b").textContent = b.disc.length;
    const cb = $("#combo"); cb.classList.toggle("hide", b.combo < 2); cb.innerHTML = `<b>${b.combo}</b> れんぞく せいかい`;
    syncHand(first);
    $("#end").classList.toggle("glow", !b.over && !b.hand.some(c => BK.canPlay(b, c.uid)));
  }
  function bars() {
    const r = G.run, b = G.b, V = G.V;
    const set = (bar, sh, hp, max, blk) => { $("i", bar).style.width = Math.max(0, hp / max * 100) + "%"; $("b", bar).textContent = hp + "/" + max; sh.classList.toggle("hide", !(blk > 0)); $("span", sh).textContent = blk; };
    set($("#p-bar"), $("#p-blk"), V.php, r.maxHp, V.pblk);
    b.enemies.forEach((e, i) => { const bar = $(`.bar[data-b="${i}"]`), sh = $(`.shieldn[data-s="${i}"]`); if (e.dead && V.e[i].hp <= 0) { bar.classList.add("hide"); sh.classList.add("hide"); } else if (V.e[i].hp <= 0) { bar.classList.add("hide"); sh.classList.add("hide"); } else { bar.classList.remove("hide"); set(bar, sh, V.e[i].hp, e.max, V.e[i].blk); } });
    syncTop();
  }
  function fan(i, n) { const sp = Math.min(160, 820 / Math.max(1, n - 1)), mid = (n - 1) / 2, x = 500 - 88 + (i - mid) * sp, a = (i - mid) * (n > 6 ? 1.8 : 3), y = 6 + Math.abs(i - mid) ** 2 * (n > 6 ? 1.6 : 4); return { x, y, a }; }
  function syncHand(first) {
    const b = G.b, hand = $("#hand"), have = {}; $$(".card", hand).forEach(c => { have[c.dataset.uid] = c; });
    const n = b.hand.length;
    b.hand.forEach((c, i) => {
      if (!G.cardQ[c.uid]) assignQ(c.uid);
      let e = have[c.uid]; const p = fan(i, n), isNew = !e;
      if (isNew) { e = cardEl(c, { live: "auto", noUnit: true }); hand.append(e); e.addEventListener("mouseenter", () => { if (!G.busy && window.gsap) gsap.to(e, { y: -34, rotation: 0, scale: 1.08, duration: .12, overwrite: "auto" }); e.style.zIndex = 50; }); e.addEventListener("mouseleave", () => { if (e.classList.contains("sel")) return; const q = e._p; if (q && window.gsap) gsap.to(e, { y: q.y, rotation: q.a, scale: 1, duration: .14, overwrite: "auto" }); e.style.zIndex = q ? q.z : 1; }); bindDrag(e, c.uid); }
      delete have[c.uid]; e._p = { x: p.x, y: p.y, a: p.a, z: i + 1 }; e.style.zIndex = i + 1;
      e.classList.toggle("off", !BK.canPlay(b, c.uid)); e.classList.remove("sel");
      if (!isNew) { $(".tx", e).innerHTML = cardTx(c, "auto"); $(".cost span", e).innerHTML = costTx(c); }
      if (window.gsap && !G.fast) { if (isNew) gsap.fromTo(e, { x: -110, y: 150, rotation: -30, scale: .4, opacity: 0 }, { x: p.x, y: p.y, rotation: p.a, scale: 1, opacity: 1, duration: .32, delay: first ? .08 * i : .05 * i, ease: "power2.out" }); else gsap.to(e, { x: p.x, y: p.y, rotation: p.a, scale: 1, duration: .2, overwrite: "auto" }); }
      else e.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.a}deg)`;
    });
    for (const k in have) have[k].remove();
  }
  /* 上へ 引っぱって 出す：ふだを つかんで 手ふだの 列より 上で はなすと 出る。ねらう てきが 2ひき 以上の 時は、その てきの 上で はなす */
  function bindDrag(e, uid) {
    let st = null;
    const sc = () => stage.getBoundingClientRect().width / (stage.offsetWidth || 1);
    const back = () => { const q = e._p, up = e.classList.contains("sel"); if (!q) return; if (!up) e.style.zIndex = q.z; if (window.gsap && !G.fast) gsap.to(e, up ? { x: q.x, y: G.small ? -150 : -46, rotation: 0, scale: G.small ? 1.75 : 1.1, duration: .16, overwrite: "auto" } : { x: q.x, y: q.y, rotation: q.a, scale: 1, duration: .16, overwrite: "auto" }); else e.style.transform = up ? `translate(${q.x}px,-46px) scale(1.1)` : `translate(${q.x}px,${q.y}px) rotate(${q.a}deg)`; };
    e.addEventListener("pointerdown", ev => { if (G.busy || !G.b || G.b.over || ev.target.closest(".kw") || (ev.button != null && ev.button > 0)) return; st = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, on: false }; });
    e.addEventListener("pointermove", ev => {
      if (!st || ev.pointerId !== st.id) return; const k = sc(), dx = (ev.clientX - st.x) / k, dy = (ev.clientY - st.y) / k;
      if (!st.on) {
        if (Math.hypot(dx, dy) < 14) return;
        if (G.busy || !BK.canPlay(G.b, uid)) { st = null; return; }
        st.on = true; try { e.setPointerCapture(st.id); } catch (x) {}
        if (G.pick !== uid) onCard(uid);
        $$(".ctip").forEach(x => x.remove()); e.classList.add("drag"); st.by = e.classList.contains("sel") ? -46 : e._p.y;
      }
      const x = e._p.x + dx, y = st.by + dy; e.classList.toggle("go", dy < -90);
      if (window.gsap) gsap.set(e, { x, y, rotation: 0, scale: 1.1 }); else e.style.transform = `translate(${x}px,${y}px) scale(1.1)`;
    });
    const end = ev => {
      if (!st || ev.pointerId !== st.id) return; const o = st; st = null; if (!o.on) return;
      e._drag = Date.now(); e.classList.remove("drag", "go");
      const b = G.b, c = b && b.hand.find(x => x.uid === uid), dy = (ev.clientY - o.y) / sc();
      if (!c || ev.type === "pointercancel" || dy > -90 || G.busy) { clearPick(); return back(); }
      const d = BK.def(c), al = BK.alive(b);
      if (d.target === "one" && al.length > 1) {
        e.style.pointerEvents = "none"; const hit = document.elementFromPoint(ev.clientX, ev.clientY), en = hit && hit.closest(".unit.enemy.pick"); e.style.pointerEvents = "";
        if (!en) { cardTip(c, e); return back(); }
        clearPick(); return ask(uid, +en.dataset.e);
      }
      clearPick(); ask(uid, b.enemies.indexOf(al[0]));
    };
    e.addEventListener("pointerup", end); e.addEventListener("pointercancel", end);
  }
  /* えらんだ ふだの よこに 出る 説明：ことば 1つに 1まいの 小さな 紙。ふだを 作る ことばは、その ふだも 見せる */
  function cardTip(c, e) {
    $$(".ctip").forEach(x => x.remove()); const ws = kwOf(c).filter(w => KW[w]); if (!ws.length || !e || !e._p) return;
    const t = el(`<div class="ctip"></div>`), right = e._p.x < 480;
    ws.slice(0, 4).forEach(w => { const r = el(`<div class="ct paper"><b>${w === "ほしの ちから" ? ART("i_cost") : ""}${w}</b><span>${KW[w]}</span></div>`), d = MADE[w] && BK.CARD[MADE[w]];
      if (d) { r.classList.add("mk"); r.innerHTML = ""; r.classList.remove("paper"); r.append(cardEl({ id: d.id, uid: 0 }, { static: true, noUnit: true })); } t.append(r); });
    t.style.left = (right ? e._p.x + e.offsetWidth * 1.1 + 4 : e._p.x - 262 - e.offsetWidth * .05 - 12) + "px"; $("#hand").append(t);
    if (window.gsap && !G.fast) gsap.from(t.children, { x: right ? -20 : 20, opacity: 0, duration: .16, stagger: .04 });
  }
  function clearPick() { G.pick = null; $$(".ctip").forEach(x => x.remove()); $$(".pv").forEach(x => x.remove()); $$(".unit.enemy").forEach(x => x.classList.remove("pick")); $$("#hand .card.sel").forEach(x => { x.classList.remove("sel"); const q = x._p; if (!q) return; x.style.zIndex = q.z; if (window.gsap && !G.fast) gsap.to(x, { y: q.y, rotation: q.a, scale: 1, duration: .14, overwrite: "auto" }); else x.style.transform = `translate(${q.x}px,${q.y}px) rotate(${q.a}deg)`; }); }
  function onCard(uid) {
    const b = G.b; if (G.busy || !b || b.over) return;
    const c = b.hand.find(x => x.uid === uid); if (!c) return;
    const e = $(`#hand .card[data-uid="${uid}"]`);
    if (!BK.canPlay(b, uid)) { sfx("ng"); toast(BK.whyNot(b, uid)); if (window.gsap && e && !G.fast) gsap.fromTo(e, { x: e._p.x - 8 }, { x: e._p.x, duration: .3, ease: "elastic.out(1,.3)" }); return; }
    sfx("card");
    const d = BK.def(c), al = BK.alive(b);
    const many = d.target === "one" && al.length > 1;
    /* 2回め：同じ ふだを もう一度 押すと 出す（ねらう てきが 2ひき 以上なら やめる。てきを 押して 出す） */
    if (G.pick === uid) { clearPick(); return many ? undefined : ask(uid, b.enemies.indexOf(al[0])); }
    /* 1回め：えらぶだけ。ふだが もち上がる。ことばを 押そうと して ずれても、ふだは 出ない */
    clearPick(); G.pick = uid; e.classList.add("sel"); e.style.zIndex = 50;
    const sy = G.small ? -150 : -46, sk = G.small ? 1.75 : 1.1; /* よこ向きの スマホでは 大きく 見せて 字を 読める ように */
    if (window.gsap && !G.fast) gsap.to(e, { y: sy, rotation: 0, scale: sk, duration: .12, overwrite: "auto" }); else e.style.transform = `translate(${e._p.x}px,${sy}px) scale(${sk})`;
    if (d.target === "one") b.enemies.forEach((x, i) => { if (x.dead) return; $(`.unit.enemy[data-e="${i}"]`).classList.add("pick");
      const p = BK.previewDmg(G.run, b, c, x), L = G.lay[i]; if (p) $("#bt").append(el(`<div class="pv ${p.vuln ? "up" : ""}" style="left:${L.cx}px;top:${L.feet - L.h * .5}px">${p.val}${p.times > 1 ? `<small>×${p.times}</small>` : ""}<small>ダメージ</small>${p.vuln ? "<i>すきだらけ！</i>" : ""}</div>`)); });
    if (many) toast("どの もやに つかう？");
    cardTip(c, e);
  }
  /* 問題の 紙。答えると ふだが はつどう（せいかい＝そのまま、まちがい＝半分） */
  function ask(uid, target) {
    const b = G.b, c = b.hand.find(x => x.uid === uid), d = BK.def(c), q = G.cardQ[uid] || assignQ(uid); G.busy = true; $$(".toast").forEach(x => x.remove());
    const L = plain(q.q).length, v = el(`<div class="veil"></div>`);
    const s = el(`<div class="sheet paper q"><div class="ribbon ${d.type === "skl" ? "teal" : d.type === "pow" ? "gold" : d.type === "moya" ? "moya" : ""}">${d.type === "moya" ? "もういちど ちょうせん" : "せいかいで はつどう"}</div>
      <div class="qcard"></div><div class="unitname">${unitName(q.unit)}</div><div class="stem"></div><div class="text ${L > 44 ? "s" : L > 14 ? "m" : ""}"></div>
      <div class="choices"></div><div class="after"><button class="btn sm wd" data-a="cancel">${ic("i_back")}もどる</button></div></div>`);
    $(".qcard", s).append(cardEl(c, { static: true, noUnit: true, live: d.target === "one" ? target : "auto" }));
    const kws = kwOf(c); if (kws.length) $(".qcard", s).append(el(`<div class="kwnote paper">${kws.map(k => `<div><b>${k}</b>${KW[k]}</div>`).join("")}</div>`));
    if (q.stem) $(".stem", s).append(rich(q.stem));
    const tx = $(".text", s);
    if (q.picture) { const pic = window.MH_MATHVIEW.pictureSVG(q.picture, document); if (pic) { const w = el(`<div style="width:340px;padding:10px 12px 4px;border-radius:10px;background:#5b4636;margin-bottom:10px"></div>`); w.append(pic); tx.append(w); } }
    const ck = window.MH_MATHVIEW.parseClockQ(q.q); if (ck) { const cs = window.MH_MATHVIEW.clockSVG(ck.h, ck.m, { size: 150 }); if (cs) { cs.style.width = "150px"; cs.style.height = "150px"; cs.style.flex = "none"; tx.append(cs); } }
    const qd = document.createElement("div"); const hin = q.hissan && q.hs !== 0 ? hsInput(q) : null, hs = hin ? hin.el : q.hissan && q.hs !== 0 ? hissanEl(q.hissan) : null; if (hs) tx.classList.remove("m", "s"); qd.append(hs || rich(q.q)); tx.append(qd);
    if (hin) { s.classList.add("hsq"); const pd = $(".choices", s); pd.classList.add("pad"); pd.innerHTML = "1234567890".split("").map(k => `<button class="btn wd key" data-k="${k}">${k}</button>`).join("") + (q.ans === "dec" ? `<button class="btn wd key dot" data-k=".">.</button>` : "") + `<button class="btn wd key del ${q.ans === "dec" ? "" : "tall"}" data-k="del">${ic("i_back")}</button><button class="btn green key go" data-k="go">${ic("i_check")}</button>`; }
    else q.choices.forEach((ch, i) => { const bt = el(`<button class="btn wd ch ${plain(ch).length > 9 ? "long" : ""}" data-c="${i}"></button>`); const sp = document.createElement("span"); sp.append(rich(ch)); bt.append(sp); $(".choices", s).append(bt); });
    let done = false;
    s.addEventListener("click", async e => {
      const bt = e.target.closest("button"); if (!bt) return;
      if (bt.dataset.a === "cancel" && !done) { sfx("tap"); v.remove(); s.remove(); if (aimE) aimE.classList.remove("aim"); G.busy = false; return; }
      if (bt.dataset.a === "next") { v.remove(); s.remove(); return resolve(false); }
      if (hin && !done) {
        if (bt.classList.contains("hc")) return void hin.pick(bt);
        const k = bt.dataset.k; if (k == null) return;
        if (k !== "go") { sfx("tap"); return void (k === "del" ? hin.back() : hin.put(k)); }
        if (!hin.has()) return;
      } else if (bt.dataset.c == null || done) return;
      done = true;
      const ok = hin ? hin.ok() : q.choices[+bt.dataset.c] === q.a; $(".after", s).innerHTML = ""; missNote(q.unit, ok);
      if (hin) { hin.show(ok); $$(".key", s).forEach(x => { x.disabled = true; }); $(".pad", s).classList.add("done"); }
      $$(".ch", s).forEach((x, i) => { if (q.choices[i] === q.a) x.classList.add("ok"); else if (x === bt) x.classList.add("ng"); else x.classList.add("dim"); x.disabled = true; x.style.filter = "none"; });
      if (ok) { sfx("ok"); if (window.gsap && !G.fast) gsap.fromTo(bt, { scale: 1 }, { scale: 1.08, duration: .12, yoyo: true, repeat: 1 }); await sleep(420); await flyCard(s, d, target); v.remove(); s.remove(); resolve(true, true); }
      else {
        sfx("ng"); if (window.gsap && !G.fast) gsap.fromTo(bt, { x: -8 }, { x: 0, duration: .35, ease: "elastic.out(1,.3)" });
        if (d.type !== "moya") { const note = el(`<div class="moyanote"></div>`); note.append(cardEl({ id: "moya", uid: 0 }, { static: true, noUnit: true }), el(`<div style="margin-top:8px">もやカードが<br>1まい ふえた</div>`)); s.append(note); if (window.gsap && !G.fast) gsap.from(note, { scale: .3, opacity: 0, duration: .3, ease: "back.out(2)" }); }
        $(".ribbon", s).textContent = d.type === "moya" ? "また こんど" : "こうかは 半分";
        $(".after", s).innerHTML = `<button class="btn sm green" data-a="next">${ic("i_check")}わかった</button>`;
      }
    });
    /* 絵・時計・ひっ算・長い 文の ない 問題は 下半分だけの 小さな 紙に して、てきと じぶんが 見えた ままに する */
    if (!hin && !hs && !q.picture && !ck && L <= 44) { s.classList.add("lite"); v.classList.add("lite"); }
    const aimE = d.target === "one" && target != null ? $(`.unit.enemy[data-e="${target}"]`) : null; if (aimE) aimE.classList.add("aim");
    stage.append(v, s);
    if (hin) { const onKey = e => { if (!s.isConnected) return document.removeEventListener("keydown", onKey); if (done) return; const k = e.key; if (/^[0-9]$/.test(k) || (k === "." && q.ans === "dec")) hin.put(k); else if (k === "Backspace" || k === "Delete") hin.back(); else if (k === "ArrowLeft") hin.move(-1); else if (k === "ArrowRight") hin.move(1); else if (k === "Enter") $(".key.go", s).click(); else return; e.preventDefault(); }; document.addEventListener("keydown", onKey); }
    if (window.gsap && !G.fast) gsap.from(s, { y: 40, opacity: 0, duration: .18 });
    async function resolve(ok, flown) {
      if (aimE) aimE.classList.remove("aim");
      const ce = $(`#hand .card[data-uid="${uid}"]`);
      if (ce && flown) ce.remove();
      else if (ce) { if (window.gsap && !G.fast) await tw(ce, { x: 412, y: -250, rotation: 0, scale: 1.1, duration: .18 }); if (window.gsap && !G.fast) gsap.to(ce, { opacity: 0, scale: .6, duration: .2, onComplete: () => ce.remove() }); else ce.remove(); }
      const ev = BK.play(G.run, b, uid, target, ok); if (JS) JS.onPlay(G.run, b, d, ok, ev);
      if (ok && window.BK_OTO) sfx(BK_OTO.forCard(d)); /* ふだごとの 音は oto.js の CARD_* */
      for (const x of ev) if (x.t === "moyaAdd") G.cardQ[x.uid] = q;
      if (d.type !== "moya" || ok) delete G.cardQ[uid];
      G.pfx = ok && window.BK_FX ? { kind: BK_FX.kindOf(d), n: 0, done: {} } : null;
      await settle(ev); G.pfx = null; syncBattle(); G.busy = false; afterAct();
    }
  }
  /* せいかいした 時：問題の 紙の ふだが、ねらった てき（または じぶん）へ とんで いく */
  function flyCard(s, d, target) {
    const src = $(".qcard .card", s); if (!src || !window.gsap || G.fast) return Promise.resolve();
    const sr = stage.getBoundingClientRect(), k = sr.width / 1366, cr = src.getBoundingClientRect();
    const x0 = (cr.left - sr.left) / k, y0 = (cr.top - sr.top) / k, c = src.cloneNode(true); c.classList.add("flyc"); c.style.left = x0 + "px"; c.style.top = y0 + "px"; stage.append(c); src.style.visibility = "hidden";
    const self = d.type !== "atk", L = !self && G.lay[target != null ? target : (G.b.enemies.findIndex(e => !e.dead))] || null;
    const tx = (L ? L.cx : HERO.cx) - 88, ty = (L ? L.feet - L.h * .55 : HERO.feet - 170) - 124;
    gsap.to(s, { opacity: .0, duration: .22 }); $$(".veil.lite, .veil").forEach(x => gsap.to(x, { opacity: 0, duration: .22 }));
    return new Promise(res => gsap.timeline({ onComplete: () => { c.remove(); res(); } })
      .to(c, { y: -30, rotation: 0, scale: 1.12, duration: .14, ease: "power2.out" })
      .to(c, { left: tx, top: ty, rotation: self ? 0 : 18, scale: .45, duration: .26, ease: "power2.in" })
      .to(c, { opacity: 0, scale: .2, duration: .1 }));
  }
  /* できごとを 見せる。とちゅうで「どの ふだを すてる？」などが あれば、えらんで もらって つづける */
  async function settle(ev) {
    await runEvents(ev);
    while (G.b && G.b.pend) {
      const p = G.b.pend; syncBattle();
      const title = { discard: "どの ふだを すてる？", top: "どの ふだを 山ふだの 上に おく？", exhaust: "どの ふだを けす？", toHand: "どの ふだを 手ふだに 入れる？", bottomFree: "どの ふだを あとに まわす？", scry: "山ふだの 上の ふだ。いらない ふだを すてる？", gain: "どの ふだを もらう？", nightmare: "どの ふだを ふやす？", recycle: "どの ふだを けす？", topFree: "どの ふだを 山ふだの 上に おく？", toHandRetain: "どの ふだを とっておく？", keep: "どの ふだを とっておく？", twice: "どの ふだを 2回 つかう？", thrice: "どの ふだを 3回 つかう？", once: "どの ふだを 出す？", topPick: "どの ふだを 手ふだに 入れる？", eth: "どの ふだを「のこすと きえる」に する？", keepAlways: "どの ふだを「とっておける」に する？", replay: "どの ふだに「もう 1回」を つける？", exhaustDraw: "どの ふだを けす？", morph: "どの ふだを かえる？", wish: "どの ねがいに する？", upOne: "どの ふだを きたえる？", copy: "どの ふだを ふやす？" }[p.act];
      const uid = await new Promise(res => deckView(title, p.opt ? "skip" : "must", res, p.cards || (p.from === "hand" ? G.b.hand : G.b.disc)));
      sfx("card"); await runEvents(BK.choose(G.run, G.b, uid ? [uid] : []));
    }
  }
  /* ---------- てきの わざの 演出 ----------
     わざごとに 動きを かえる。enemyAct で かまえ・とびこみ、つづく hurt 1回ごとに あたる 絵を 出す。fast の 時は 何も しない。 */
  const FXL = { "つつく": "peck", "はばたき": "feather", "はねの あめ": "feather", "ながれぼし": "starfall", "にらむ": "glare", "ほしの まなざし": "glare", "ねむたい うた": "song", "かぞえうた": "chant", "はねを さかだてる": "block" };
  const fxKind = x => FXL[x.label] || (x.k === "atk" ? (x.times > 1 ? "multi" : x.n >= 10 ? "heavy" : "tackle") : x.k === "weak" ? "droop" : x.k === "vuln" ? "glare" : ({ buff: "str", heal: "str", charge: "str", call: "chant", guard: "block", junk: "droop", frail: "droop", drain: "droop", stun: "sleep" })[x.k] || x.k);
  const HP = () => ({ x: HERO.cx + 10, y: HERO.feet - 130 });
  function fxp(icon, x, y, size, cls, hue) { const p = el(`<div class="fxp ${cls || ""}" style="left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px${hue ? `;filter:hue-rotate(${hue}deg)` : ""}">${ART(icon)}</div>`); stage.append(p); return p; }
  const fxGo = (p, v) => new Promise(r => gsap.to(p, Object.assign({ onComplete: () => { p.remove(); r(); } }, v)));
  function shake(n) { const s = $("#bt"); if (s) gsap.fromTo(s, { x: -n, y: n * .4 }, { x: 0, y: 0, duration: .34, ease: "elastic.out(1,.25)", clearProps: "transform" }); }
  function heroFlash() { const h = $(".unit.hero"); if (!h) return; h.classList.remove("hitfl"); void h.offsetWidth; h.classList.add("hitfl"); setTimeout(() => h.classList.remove("hitfl"), 320); }
  function impact(big, icon) {
    const h = HP(), p = fxp(icon || "burst", h.x + (Math.random() * 40 - 20), h.y + (Math.random() * 40 - 20), big ? 250 : 130, "imp");
    gsap.fromTo(p, { scale: .3, rotation: Math.random() * 60 - 30, opacity: 1 }, { scale: 1, duration: .13, ease: "back.out(3)", onComplete: () => gsap.to(p, { scale: 1.25, opacity: 0, duration: .2, onComplete: () => p.remove() }) });
    if (big) { const w = el(`<div class="fxwhite"></div>`); stage.append(w); gsap.to(w, { opacity: 0, duration: .3, onComplete: () => w.remove() }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, s = fxp("spark", h.x, h.y, 54); fxGo(s, { x: Math.cos(a) * 170, y: Math.sin(a) * 120, rotation: 200, opacity: 0, duration: .45, ease: "power2.out" }); } }
    heroFlash(); shake(big ? 22 : 9);
  }
  /* てきの 番の はじめ：かまえて、あたる ところまで 動く */
  async function enemyFx(x, en) {
    const L = G.lay[x.who], k = fxKind(x), img = $("img", en), hue = (D.ENEMIES[G.b.enemies[x.who].key] || {}).hue || 0, reach = -(L.cx - HERO.cx - (L.boss ? 250 : 170)), c = ePos(x.who);
    G.efx = { k, who: x.who, i: 0, hue };
    const home = d => gsap.to(en, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, duration: d || .3, delay: .2, ease: "back.out(1.6)", overwrite: "auto" });
    if (k === "tackle") { sfx("swish"); await tw(en, { x: 26, scaleX: .86, scaleY: 1.1, duration: .14, ease: "power2.out" }); await tw(en, { x: reach, scaleX: 1.12, scaleY: .92, duration: .13, ease: "power3.in" }); home(); }
    else if (k === "heavy") { sfx("charge"); gsap.fromTo(img, { x: -5 }, { x: 5, duration: .05, repeat: 8, yoyo: true, clearProps: "x" }); for (let i = 0; i < 4; i++) { const p = fxp("spark", c.x + (i - 1.5) * 60, L.feet - 10, 46); fxGo(p, { y: -L.h * .9, opacity: 0, duration: .45, delay: i * .05 }); } await tw(en, { x: 40, y: -70, scaleX: 1.22, scaleY: 1.22, duration: .46, ease: "power2.out" }); sfx("swish"); await tw(en, { x: reach, y: 0, scaleX: 1.3, scaleY: .84, duration: .12, ease: "power4.in" }); home(.45); }
    else if (k === "peck") { sfx("swish"); await tw(en, { x: reach * .45, y: -130, rotation: -10, duration: .24, ease: "power2.out" }); await tw(en, { x: reach, y: 10, rotation: -24, duration: .11, ease: "power4.in" }); home(.45); }
    else if (k === "steal") { sfx("swish"); await tw(en, { x: 22, scaleX: .88, duration: .12 }); await tw(en, { x: reach - 60, duration: .14, ease: "power3.in" }); const h = HP(); for (let i = 0; i < 5; i++) { const p = fxp("i_star", h.x, h.y - 20, 44); fxGo(p, { x: (L.cx - h.x) + i * 14 - 28, y: -40 - i * 16, rotation: 360, scale: .5, duration: .5, delay: i * .05, ease: "power1.inOut" }); } home(.4); }
    else if (k === "multi" || k === "feather" || k === "starfall") { await tw(en, k === "feather" ? { y: -34, scaleX: 1.08, duration: .16 } : { x: 14, scaleX: .92, duration: .1 }); }
    else if (k === "block") { sfx("block"); for (const j of (x.all ? G.b.enemies.map((e, i) => e.dead ? -1 : i).filter(i => i >= 0) : [x.who])) { const q = ePos(j), p = fxp("bigshield", q.x - G.lay[j].w * .45, q.y + 10, 150); gsap.fromTo(p, { scale: .2, y: 40, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: .22, ease: "back.out(2.6)", onComplete: () => gsap.to(p, { opacity: 0, scale: 1.15, duration: .3, delay: .25, onComplete: () => p.remove() }) }); }
      if (x.thorns) for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 3.4 - 1.57, p = fxp("thorn", c.x, c.y, 62); gsap.set(p, { rotation: a * 57.3 + 90 }); fxGo(p, { x: Math.cos(a) * L.w * .7, y: Math.sin(a) * L.h * .6, duration: .22, ease: "back.out(3)", delay: .12 }).then(() => 0); }
      gsap.fromTo(en, { scaleX: .9, scaleY: 1.12 }, { scaleX: 1, scaleY: 1, duration: .4, ease: "elastic.out(1,.4)" }); await sleep(380); }
    else if (k === "str" || k === "chant") { sfx("buff"); const glow = el(`<div class="fxglow" style="left:${c.x - L.w * .7}px;top:${L.feet - L.h * 1.15}px;width:${L.w * 1.4}px;height:${L.h * 1.25}px"></div>`); stage.insertBefore(glow, stage.querySelector("#bt").nextSibling); gsap.fromTo(glow, { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .25, yoyo: true, repeat: 1, repeatDelay: .2, onComplete: () => glow.remove() });
      for (let i = 0; i < 5; i++) { const p = fxp(k === "chant" ? "voice" : "i_up", c.x + (i - 2) * L.w * .28, L.feet - 30 - (i % 2) * 40, k === "chant" ? 56 : 50); gsap.fromTo(p, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .12, delay: i * .06 }); fxGo(p, { y: -L.h * .85, opacity: 0, duration: .6, delay: .12 + i * .06, ease: "power1.out" }); }
      gsap.fromTo(en, { scaleX: 1, scaleY: 1 }, { scaleX: 1.2, scaleY: 1.2, duration: .22, yoyo: true, repeat: 1, ease: "power2.out" }); await sleep(560); }
    else if (k === "droop" || k === "song") { sfx("curse"); const h = HP(); gsap.fromTo(en, { scaleY: 1 }, { scaleY: 1.14, scaleX: .93, duration: .18, yoyo: true, repeat: 1 });
      for (let i = 0; i < 4; i++) { const p = fxp(k === "song" ? "voice" : "wind", c.x - 40, c.y, 76, "curse", k === "song" ? 0 : hue); gsap.to(p, { y: i % 2 ? 46 : -46, duration: .14, yoyo: true, repeat: 3, ease: "sine.inOut", delay: i * .09 }); fxGo(p, { x: h.x - c.x + 40, rotation: -200, scale: .7, duration: .5, delay: i * .09, ease: "power1.in" }); }
      await sleep(600); const he = $(".unit.hero"); if (he) gsap.fromTo(he, { scaleY: .86, rotation: -5, transformOrigin: "50% 100%" }, { scaleY: 1, rotation: 0, duration: .6, ease: "elastic.out(1,.35)", clearProps: "transform" }); }
    else if (k === "glare") { sfx("curse"); const h = HP(), e1 = fxp("eye", c.x, c.y - L.h * .2, 170, "imp"); gsap.fromTo(e1, { scaleY: 0, scaleX: 1.2 }, { scaleY: 1, scaleX: 1, duration: .16, ease: "back.out(3)" }); gsap.fromTo(img, { filter: "brightness(.45)" }, { filter: "brightness(1)", duration: .5 }); await sleep(260);
      const bm = el(`<div class="fxbeam" style="left:${h.x}px;top:${c.y - L.h * .2}px;width:${c.x - h.x}px"></div>`); stage.append(bm); gsap.fromTo(bm, { scaleX: 0, transformOrigin: "100% 50%", opacity: 1 }, { scaleX: 1, duration: .12, onComplete: () => gsap.to(bm, { opacity: 0, duration: .25, onComplete: () => bm.remove() }) });
      fxGo(e1, { opacity: 0, scale: 1.3, duration: .3, delay: .1 }); const t = fxp("i_vuln", h.x, h.y, 150, "imp"); gsap.fromTo(t, { scale: 2.6, opacity: 0, rotation: 90 }, { scale: 1, opacity: 1, rotation: 0, duration: .26, delay: .1, ease: "power2.in", onComplete: () => { heroFlash(); gsap.to(t, { opacity: 0, duration: .3, delay: .15, onComplete: () => t.remove() }); } }); await sleep(520); }
    else if (k === "sleep") { for (let i = 0; i < 3; i++) { const p = fxp("i_sleep", c.x + 30 + i * 26, c.y - L.h * .3, 40 + i * 14); gsap.fromTo(p, { opacity: 0, y: 20 }, { opacity: 1, y: -10 - i * 34, duration: .3, delay: i * .14 }); fxGo(p, { opacity: 0, y: -70 - i * 34, duration: .35, delay: .5 + i * .14 }); } gsap.fromTo(en, { scaleY: 1 }, { scaleY: .93, scaleX: 1.05, duration: .4, yoyo: true, repeat: 1, ease: "sine.inOut" }); await sleep(620); }
    else await sleep(160);
  }
  /* あたる 1回ごと（hurt の 前） */
  async function hitFx() {
    const f = G.efx, en = f && $(`.unit.enemy[data-e="${f.who}"]`); if (!f || !en) return;
    const c = ePos(f.who), h = HP(), i = f.i++;
    if (f.k === "multi") { sfx("swish"); gsap.fromTo(en, { x: 14 }, { x: -46, duration: .07, yoyo: true, repeat: 1, ease: "power2.out" }); const p = fxp("moya", c.x - 50, c.y + (i % 2 ? 30 : -30), 116, "", f.hue); gsap.set(p, { scale: .6 }); await fxGo(p, { x: h.x - c.x + 50, y: (i % 2 ? -30 : 30) + (i % 3) * 12, scale: 1, rotation: -160, duration: .17, ease: "power1.in" }); return impact(false, "spark"); }
    if (f.k === "feather") { sfx("swish"); gsap.fromTo(en, { scaleX: 1.12, scaleY: .94 }, { scaleX: .9, scaleY: 1.06, duration: .08, yoyo: true, repeat: 1 }); const ps = [-1, 0, 1].map(j => { const p = fxp("feather", c.x - 90, c.y - 40 + j * 70, 78); gsap.set(p, { rotation: 200 + j * 14 }); return fxGo(p, { x: h.x - c.x + 90 + j * 18, y: 40 - j * 60 + (i % 2) * 20, rotation: 250, duration: .18 + (j + 1) * .03, ease: "power1.in" }); }); await ps[0]; return impact(false, "spark"); }
    if (f.k === "starfall") { sfx("swish"); const p = fxp("comet", h.x + 360 + i * 30, h.y - 420, 150); gsap.set(p, { rotation: -40 }); await fxGo(p, { x: -360 - i * 30, y: 420, duration: .2, ease: "power2.in" }); return impact(i % 2 === 1, "stars"); }
    if (f.k === "heavy") { sfx("heavy"); return impact(true); }
    if (f.k === "peck") { sfx("heavy"); return impact(i === 0 && G.lay[f.who].boss, "crack"); }
    impact(false);
  }
  const ePos = i => { const L = G.lay[i]; return { x: L.cx, y: L.feet - L.h * .62 }; };
  async function runEvents(ev) {
    const b = G.b, V = G.V, hero = $(".unit.hero"); let lunged = false, drew = false;
    for (const x of ev) {
      if (window.BK_OTO) sfx(BK_OTO.forEv(x)); /* ここで 鳴らす できごとは oto.js の EV */
      if (G.pfx && !G.fast) { /* ふだの 演出：まもり・かいふく・つよく・よわらせる・どく など（1まいで 同じ 物は 1回） */
        const fk = BK_FX.forEv(x);
        if (fk && !G.pfx.done[fk]) { G.pfx.done[fk] = 1; const me = { x: HERO.cx, y: HERO.feet - 190 }, ai = b.enemies.findIndex(e => !e.dead);
          const at = /^(block|heal|buff)$/.test(fk) ? me : typeof x.who === "number" ? ePos(x.who) : ai >= 0 ? ePos(ai) : null;
          if (at) await BK_FX.play(fk, { stage, at, from: me }); }
      }
      const en = typeof x.who === "number" ? $(`.unit.enemy[data-e="${x.who}"]`) : null;
      if (x.t === "hit") {
        if (!lunged && hero && window.gsap && !G.fast) { lunged = true; gsap.fromTo(hero, { x: 0 }, { x: 70, duration: .1, yoyo: true, repeat: 1, ease: "power2.out" }); await sleep(90); }
        if (G.pfx && G.pfx.kind && !G.fast) { /* こうげきの 演出：当たる 瞬間まで まって から 数字を 出す。ぜんたいの ばくはつは 1回めだけ まつ */
          const n = G.pfx.n++, k = G.pfx.kind, pr = BK_FX.play(k, { stage, at: ePos(x.who), from: { x: HERO.cx, y: HERO.feet - 190 }, ang: [-30, 25, -70][n % 3] });
          if (n === 0 || k !== "boom") await pr;
          if (k === "heavy" || (k === "boom" && n === 0)) shake(k === "heavy" ? 16 : 12);
        }
        V.e[x.who].hp = Math.max(0, V.e[x.who].hp - x.n); V.e[x.who].blk = Math.max(0, V.e[x.who].blk - x.blocked); bars(); sfx(x.n ? "hit" : "block");
        const p = ePos(x.who); pop(x.n ? x.n : "ガード", p.x, p.y, x.n ? (x.vuln ? "vul" : "") : "blk"); if (x.vuln && x.n) pop("すきだらけ！", p.x, p.y - 44, "sm vul");
        if (en && window.gsap && !G.fast) { gsap.fromTo(en, { x: 16 }, { x: 0, duration: .32, ease: "elastic.out(1,.35)" }); gsap.fromTo($("img", en), { filter: "brightness(2.2)" }, { filter: en.querySelector("img").style.filter && en.querySelector("img").style.filter.includes("hue") ? en.querySelector("img").style.filter.replace(/brightness\([^)]*\)/, "") : "brightness(1)", duration: .25, clearProps: "" }); }
        await sleep(230);
      } else if (x.t === "die") {
        const img = $("img", en); en.classList.add("dead"); sfx("gone"); V.e[x.who].hp = 0; V.e[x.who].blk = 0; bars();
        if (!G.lay[x.who].boss) { img.src = IMG + "moya-sukkiri.webp"; img.style.filter = "none"; }
        await sleep(260); await tw(en, { y: -90, opacity: 0, duration: .5, ease: "power1.in" }); en.classList.add("hide");
      } else if (x.t === "hurt") {
        if (!x.self && G.efx && window.gsap && !G.fast) await hitFx();
        V.php = Math.max(0, V.php - x.n); V.pblk = Math.max(0, V.pblk - x.blocked); bars(); sfx(x.n ? "hurt" : "block");
        pop(x.n ? "-" + x.n : "ガード", HERO.cx, HERO.feet - 190, x.n ? "hurt" : "blk");
        if (hero && x.n && window.gsap && !G.fast) gsap.fromTo(hero, { x: G.efx && G.efx.k === "heavy" ? -46 : -18 }, { x: 0, duration: .36, ease: "elastic.out(1,.3)" });
        await sleep(G.efx && /multi|feather|starfall/.test(G.efx.k) ? 150 : 300);
      } else if (x.t === "block") {
        if (x.who === "p") { V.pblk += x.n; pop("たて +" + x.n, HERO.cx, HERO.feet - 150, "blk"); } else { V.e[x.who].blk += x.n; const p = ePos(x.who); pop((x.count ? "かぞえた！ " : "") + "たて +" + x.n, p.x, p.y, "blk"); }
        bars(); sfx("block"); await sleep(240);
      } else if (x.t === "heal") { V.php = Math.min(G.run.maxHp, V.php + x.n); bars(); pop("+" + x.n, HERO.cx, HERO.feet - 190, "good"); await sleep(220); }
      else if (x.t === "status") { const nm = { str: "こうげき アップ", weak: "へなへな", vuln: "すきだらけ", poison: "じわじわ", thorns: "とげ", renkama: "かまえた", metal: "まい番 たて", drawPlus: "多く 引く", moyabarai: "もやばらい", choke: "のどもとの おどし", mark: "やさしい てのひら", artifactUse: "ふせいだ！", flyDown: "おちた！", strDown: "こうげき ダウン", frail: "ぐらぐら" }[x.k] || POWNAME[x.k] || POWNAME2[x.k] || "じゅんび"; syncTags(); const p = x.who === "p" ? { x: HERO.cx, y: HERO.feet - 230 } : ePos(x.who); pop(nm, p.x, p.y - 40, "sm"); await sleep(260); }
      else if (x.t === "enemyAct") { if (G.efx && G.efx.who !== x.who) await sleep(220); G.efx = null; if (en && window.gsap && !G.fast) await enemyFx(x, en); else await sleep(160); }
      else if (x.t === "turn" && (G.efx = null)) {}
      else if (x.t === "stance") { const nm = { wrath: "もえる かまえ！", calm: "しずかな かまえ", divine: "ほしの かまえ！", none: "かまえを やめた" }[x.s]; sfx(x.s === "wrath" ? "turn" : "block"); pop(nm, HERO.cx, HERO.feet - 250, x.s === "wrath" ? "hurt" : "good"); if (hero) hero.dataset.stance = x.s; syncTags(); await sleep(320); }
      else if (x.t === "make" || x.t === "discard" || x.t === "exhaust" || x.t === "toTop") { syncHandView(); if (x.t === "make" && x.to !== "hand") { pop(BK.CARD[x.id].name + (x.to === "disc" ? " → すて山" : " → 山ふだ"), 683, 330, "sm"); await sleep(260); } else await sleep(90); }
      else if (x.t === "maxHp") { bars(); pop("げんきの さいだい +" + x.n, HERO.cx, HERO.feet - 220, "good"); await sleep(320); }
      else if (x.t === "upDeck") { pop(BK.CARD[x.id].name + " を きたえた！", 683, 300, "good"); sfx("ok"); await sleep(420); }
      else if (x.t === "strip") { V.e[x.who].blk = 0; bars(); const p = ePos(x.who); pop("たてが きえた", p.x, p.y, "sm"); await sleep(220); }
      else if (x.t === "miss") { const p = ePos(x.who); pop("まだ げんきが 多い", p.x, p.y, "sm"); await sleep(320); }
      else if (x.t === "draw" || x.t === "discardHand") { if (!drew || x.t === "discardHand") { drew = x.t === "draw"; syncHandView(); await sleep(x.t === "draw" ? 120 : 200); } }
      else if (x.t === "moyaAdd") { const m = cardEl({ id: "moya", uid: 0 }, { noUnit: true }); m.style.left = "595px"; m.style.top = "210px"; m.style.zIndex = 16; stage.append(m); if (window.gsap && !G.fast) { await tw(m, { scale: 1.05, duration: .35, ease: "back.out(2)" }); await tw(m, { x: 650, y: 400, scale: .2, rotation: 40, opacity: .4, duration: .4, ease: "power2.in" }); } m.remove(); }
      else if (x.t === "moyaGone") { pop("もやが はれた！", 683, 330, "good"); sfx("gone"); await sleep(380); }
      else if (x.t === "potionUse") { sfx("potion"); pop(BK.POTION[x.id].name, HERO.cx, HERO.feet - 250, "good sm"); syncBins(); await sleep(260); }
      else if (x.t === "potion") { pop(BK.POTION[x.id].name + "を もらった", 683, 300, "good"); syncBins(); await sleep(300); }
      else if (x.t === "noBlock") { pop("たてを はれない", HERO.cx, HERO.feet - 230, "sm"); await sleep(200); }
      else if (x.t === "orb") { if (x.k) sfx(x.fire ? "hit" : "block"); syncTags(); await sleep(x.k ? 180 : 0); }
      else if (x.t === "mel") { syncTags(); pop({ pon: "ポン", don: "ドン", pi: "ピ" }[x.k] + "♪", HERO.cx + 40, HERO.feet - 250, "good sm"); await sleep(160); }
      else if (x.t === "poko") { syncTags(); pop("ポコ " + (x.n > 0 ? "+" : "") + x.n, HERO.cx + 140, HERO.feet - 120, x.n > 0 ? "good sm" : "sm"); await sleep(160); }
      else if (x.t === "pokoSleep") { syncTags(); pop("ポコは ねむった", HERO.cx + 140, HERO.feet - 120, "sm"); await sleep(260); }
      else if (x.t === "doomed") { const p = ePos(x.who); pop("かぞえ おわり！", p.x, p.y - 60, "good"); await sleep(320); }
      else if (x.t === "kira") { pop("きらめき " + (x.n > 0 ? "+" : "") + x.n, 78, 440, x.n > 0 ? "good sm" : "sm"); syncTags(); await sleep(140); }
      else if (x.t === "energy") { pop("ちから " + (x.n > 0 ? "+" : "") + x.n, 78, 500, x.n > 0 ? "good sm" : "sm"); await sleep(160); }
      else if (x.t === "turn") { if (x.n > 1) { sfx("turn"); await banner("じぶんの 番", 520); } }
      else if (x.t === "phase2") { const d = D.ENEMIES[b.enemies[x.who].key] || {}; await banner(d.phase2Text || (d.name || "フクロウ") + "が ほんきを 出した！", 1000); syncTags(); }
      else if (x.t === "revive") { const L = G.lay[x.who], d = D.ENEMIES[b.enemies[x.who].key], img = $("img", en); V.e[x.who].hp = x.n; V.e[x.who].blk = 0; en.classList.remove("dead", "hide"); img.src = IMG + tekiPic(b.enemies[x.who].key, L.boss) + ".webp"; img.style.filter = PICS.teki.includes(b.enemies[x.who].key) || !d.hue ? "" : `hue-rotate(${d.hue}deg)`; const it = $(`.intent[data-i="${x.who}"]`); if (it) it.classList.remove("hide"); bars(); sfx("buff");
        if (window.gsap && !G.fast) { gsap.set(en, { x: 0, y: 0, opacity: 1 }); await tw(en, { scaleX: 1, scaleY: 1, duration: .01 }); gsap.fromTo(en, { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: "back.out(2)" }); } else { en.style.opacity = 1; en.style.transform = ""; }
        const p = ePos(x.who); pop("もどって きた！", p.x, p.y - 40, "sm hurt"); await sleep(420); }
      else if (x.t === "flee") { V.e[x.who].hp = 0; V.e[x.who].blk = 0; bars(); sfx("swish"); const p = ePos(x.who); pop("にげた！", p.x, p.y - 40, "sm"); en.classList.add("dead"); if (window.gsap && !G.fast) await tw(en, { x: 420, opacity: 0, duration: .45, ease: "power2.in" }); en.classList.add("hide"); }
      else if (x.t === "eheal") { V.e[x.who].hp = Math.min(b.enemies[x.who].max, V.e[x.who].hp + x.n); bars(); const p = ePos(x.who); pop("+" + x.n, p.x, p.y, "good"); await sleep(220); }
      else if (x.t === "steal") { if (x.n) { const p = ePos(x.who); pop("かけら -" + x.n, p.x, p.y - 30, "sm hurt"); await sleep(260); } }
      else if (x.t === "kakera") { pop("かけら +" + x.n, 683, 300, "good"); await sleep(300); }
      else if (x.t === "relic") { const R = BK.RELIC[x.id]; pop(R.name, HERO.cx, HERO.feet - 260, "sm good"); await sleep(200); }
    }
  }
  /* とちゅうの 手ふだ（できごとを 見せて いる あいだ） */
  function syncHandView() { const b = G.b; $("#pdraw b").textContent = b.draw.length; $("#pdisc b").textContent = b.disc.length; syncHand(); }
  async function endTurn() {
    const b = G.b; if (G.busy || !b || b.over) return; clearPick(); G.busy = true; sfx("tap"); $("#end").classList.remove("glow");
    const ev = BK.endTurn(G.run, b); if (JS) JS.onTurnEnd(); await settle(ev); syncBattle(); G.busy = false; afterAct();
  }
  async function afterAct() {
    const b = G.b; if (!b) return; if (!b.over) return save(); G.busy = true;
    if (b.over === "win") { sfx("win"); await banner(b.kind === "boss" ? "ばんにんに かった！" : "もやが はれた！", 1100); reward(); }
    else { sfx("lose"); const n = souN(G.run); if (G.run.from === 1) M.toshi = Math.max(M.toshi || 0, kai(G.run) - 1); M.pity = { sou: n, n: Math.min(3, pityOf(n) + 1) }; saveM(); await sleep(500); result(false); }
  }

  /* ---------- せってい（おと・はやさ・ぼうけんを やめる） ---------- */
  /* チュートリアル：光の わくと 矢じるしで 1つずつ しめす。押すのは 本物の ボタン（わくは 押せる まま）。
     M.tut：なし＝まだ、1＝たたかいは おわり（地図が まだ）、2＝ぜんぶ おわり */
  function coach(kind) {
    stopCoach(); if (M.tut >= 2) return;
    const b = () => G.b, hand = () => (b() ? b().hand : []), cardOf = c => c && $(`#hand .card[data-uid="${c.uid}"]`);
    const atk = () => hand().find(c => BK.def(c).type === "atk" && BK.canPlay(b(), c.uid)), def = () => hand().find(c => BK.def(c).type !== "atk" && (BK.def(c).ops || []).some(o => o.op === "block") && BK.canPlay(b(), c.uid));
    const sig = () => hand().find(c => c.id !== "tsuki" && c.id !== "mamori" && (BK_D.STARTERS[(G.run && G.run.cls) || "kenshi"] || []).includes(c.id));
    let t0 = 0;
    const S = kind === "map" ? [
      { sel: () => $(".node.go"), say: "つぎの 場所を えらぼう", done: () => !$(".node.go") },
    ] : [
      { sel: () => cardOf(atk()), say: "ふだを タップ", done: () => G.pick != null || $(".sheet.q") },
      { sel: () => { const al = b() && BK.alive(b()); return al && al.length > 1 ? $(".unit.enemy.pick") : $("#hand .card.sel"); }, say: () => b() && BK.alive(b()).length > 1 ? "もやを タップ" : "もう いちど タップで 出す", done: () => $(".sheet.q"), back: () => G.pick == null && !$(".sheet.q") ? 0 : -1 },
      { sel: () => $(".sheet.q .ribbon"), say: "答えが あうと ふだが はつどう", dim: false, inQ: true, done: () => !$(".sheet.q") && !G.busy },
      { sel: () => $(".intent"), say: "もやの つぎの こうどう", time: 2600 },
      { sel: () => $("#orb"), say: "ほしの ちから。ふだを 出すと へる", time: 2600 },
      { sel: () => G.pick != null ? $("#hand .card.sel") : cardOf(def()), say: () => G.pick != null ? "もう いちど タップで 出す" : "たてで こうげきを ふせぐ", done: () => b() && (b().block > 0 || b().turn >= 2), skipIf: () => !def() && G.pick == null && !$(".sheet.q") },
      { sel: () => cardOf(sig()), say: () => "とくい ふだ：" + ((BK_D.CLASSES.find(k => k.id === (G.run && G.run.cls)) || {}).text || ""), time: 3200, skipIf: () => !sig() || b().turn >= 2 },
      { sel: () => $("#end"), say: "番を おわる", done: () => !b() || b().turn >= 2 || b().over },
    ];
    let i = 0;
    const lay = el(`<div class="coach" aria-live="polite"><div class="cring"></div><div class="carrow"></div><div class="csay"></div><button class="cskip">とばす</button></div>`);
    stage.append(lay);
    $(".cskip", lay).addEventListener("click", e => { e.stopPropagation(); M.tut = 2; saveM(); stopCoach(); });
    const finish = () => { M.tut = kind === "map" ? 2 : 1; saveM(); stopCoach(); };
    const tick = () => {
      if (!document.body.contains(lay)) return stopCoach();
      if (kind === "battle" && (!b() || !$("#bt"))) { if (i >= 3) M.tut = Math.max(M.tut || 0, 1), saveM(); return stopCoach(); }
      let st = S[i]; if (!st) return finish();
      if (st.skipIf && st.skipIf()) { i++; t0 = 0; return; }
      if (st.back && st.back() === 0 && i > 0) { i--; return; }
      if (st.done && st.done()) { i++; t0 = 0; return; }
      const e = st.sel(), busy = G.busy && !$(".sheet.q") || ($(".sheet.q") && !st.inQ);
      lay.classList.toggle("off", !e || busy); if (!e || busy) return;
      if (st.time) { if (!t0) t0 = Date.now(); else if (Date.now() - t0 > st.time) { i++; t0 = 0; return; } }
      lay.classList.toggle("nodim", st.dim === false);
      const sr = stage.getBoundingClientRect(), k = sr.width / 1366, r = e.getBoundingClientRect(), x = (r.left - sr.left) / k, y = (r.top - sr.top) / k, w = r.width / k, h = r.height / k, pad = 10;
      Object.assign($(".cring", lay).style, { left: x - pad + "px", top: y - pad + "px", width: w + pad * 2 + "px", height: h + pad * 2 + "px" });
      const say = typeof st.say === "function" ? st.say() : st.say, sy = $(".csay", lay); if (sy.textContent !== say) { sy.textContent = say; if (window.gsap && !G.fast) gsap.fromTo(sy, { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .2, ease: "back.out(2)" }); }
      const up = y < 200, hw = sy.offsetWidth / 2 + 12, cx = Math.max(hw, Math.min(1366 - hw, x + w / 2));
      Object.assign(sy.style, { left: cx + "px", top: (up ? y + h + pad + 64 : y - pad - 120) + "px" });
      const ar = $(".carrow", lay); ar.classList.toggle("up", up); Object.assign(ar.style, { left: x + w / 2 + "px", top: (up ? y + h + pad + 8 : y - pad - 56) + "px" });
    };
    G.coachT = setInterval(tick, 120); tick();
  }
  function stopCoach() { clearInterval(G.coachT); $$(".coach").forEach(x => x.remove()); }
  function settings() {
    if ($(".sheet.setsh")) return; clearPick();
    const v = el(`<div class="veil" style="z-index:50"></div>`), s = el(`<div class="sheet paper setsh" style="z-index:51"><div class="ribbon teal">せってい</div>
      <div class="setrow"><span class="sl">${ic(G.snd ? "i_sound" : "i_mute")}おと</span><div class="seg"><button data-snd="1" class="${G.snd ? "on" : ""}">あり</button><button data-snd="0" class="${G.snd ? "" : "on"}">なし</button></div></div>
      <div class="setrow"><span class="sl">${ic("wind")}うごき</span><div class="seg"><button data-fast="0" class="${M.fast ? "" : "on"}">ふつう</button><button data-fast="1" class="${M.fast ? "on" : ""}">はやい</button></div></div>
      <div class="setrow"><span class="sl">${ic("i_book")}れんしゅう</span><div class="seg"><button data-a="retut" class="${M.tut >= 2 ? "" : "on"}">もう いちど</button></div></div>
      <div class="acts"><button class="btn sm wd" data-a="title">${ic("i_back")}タイトルへ</button>${G.run && !G.run.over ? `<button class="btn sm red" data-a="quit">ぼうけんを やめる</button>` : ""}<button class="btn green" data-a="x">とじる</button></div></div>`);
    const close = () => { v.remove(); s.remove(); };
    v.addEventListener("click", close);
    s.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; sfx("tap");
      if (b.dataset.snd) { G.snd = b.dataset.snd === "1"; lsSet("mh_sound", G.snd); $$("[data-snd]", s).forEach(x => x.classList.toggle("on", x === b)); $(".sl .ic", s).innerHTML = ART(G.snd ? "i_sound" : "i_mute"); sfx("ok"); return; }
      if (b.dataset.fast) { M.fast = b.dataset.fast === "1"; saveM(); G.fast = reduce || M.fast || /[?&]fast=1/.test(location.search); $$("[data-fast]", s).forEach(x => x.classList.toggle("on", x === b)); return; }
      if (b.dataset.a === "x") return close();
      if (b.dataset.a === "retut") { M.tut = 0; saveM(); b.classList.add("on"); sfx("ok"); if (G.b && $("#bt") && !G.busy) { close(); coach("battle"); } return; }
      if (b.dataset.a === "title") { if (G.busy && G.b) return; close(); save(); return title(); }
      if (b.dataset.a === "quit") { if (b.dataset.sure) { close(); G.b = null; G.busy = false; return result(false); } b.dataset.sure = 1; b.textContent = "ほんとうに やめる"; }
    });
    stage.append(v, s);
  }

  /* ---------- ごほうび ---------- */
  function sheet(cls, ribbon, rcls, inner) { $$(".toast").forEach(x => x.remove()); const v = el(`<div class="veil"></div>`), s = el(`<div class="sheet paper ${cls}"><div class="ribbon ${rcls || ""}">${ribbon}</div>${inner}</div>`); stage.append(v, s); if (window.gsap && !G.fast) gsap.from(s, { y: 40, opacity: 0, duration: .2 }); return s; }
  function reward() {
    const r = G.run, b = G.b, rw = BK.rewards(r, b); G.b = null; G.V = null; G.busy = false; save(); syncTop();
    if (r.from === 1) M.toshi = Math.max(M.toshi || 0, souN(r) * 10);
    if (r.over === "win") { M.top[r.cls] = true; if (r.shiren) M.shiren[r.cls] = Math.max(M.shiren[r.cls] || 0, r.shiren); }
    if (JS) JS.onBattleWin(r, b);
    if (r.over === "win" || r.souEnd) { M.sou = Math.max(M.sou || 0, souN(r)); if (JS) { const nx = JS.onSouClear(r, souN(r)); if (nx && !TRY_OPEN) setTimeout(() => toast(BK_D.CLASSES.find(k => k.id === nx).name + "が ひらいた！", 3000, 150), 900); } if (M.pity && M.pity.sou === souN(r)) M.pity = null; saveM(); }
    if (r.over === "win") return result(true);
    if (r.souEnd) return souEnd();
    /* もらう ものを 1つずつ 受けとる。かけらは 受けとった 時に 上の 数が ふえる */
    let kkShow = r.kakera - rw.kakera; const kt = $("#t-kk"); if (kt) kt.textContent = kkShow;
    const rows = [`<button class="rwrow" data-k="kk">${kk()}<b>かけら <span class="num">${rw.kakera}</span></b></button>`];
    if (rw.heal) rows.push(`<button class="rwrow" data-k="heal">${ic("heart")}<b>げんき <span class="num">+${rw.heal}</span></b></button>`);
    if (rw.relic) { const R = BK.RELIC[rw.relic]; rows.push(`<button class="rwrow rel" data-k="rel"><span class="rb">${ART(R.art)}</span><b>${R.name}<small>${R.text}</small></b></button>`); }
    if (rw.potion) rows.push(`<button class="rwrow" data-k="bin">${binIc(rw.potion)}<b>${BK.POTION[rw.potion].name}<small>${BK.POTION[rw.potion].text}</small></b></button>`);
    if (rw.cards.length) rows.push(`<button class="rwrow cards" data-k="cards">${ic("cards")}<b>ふだを 1まい えらぶ</b></button>`);
    const s = sheet("panel rwd", "ごほうび", "gold", `<div class="rwlist">${rows.join("")}</div><button class="btn go rwnext" data-a="next">つぎへ</button>`);
    if (window.gsap && !G.fast) gsap.from($$(".rwrow", s), { x: -60, opacity: 0, duration: .25, stagger: .08, delay: .15, ease: "power2.out" });
    const take = row => { if (row.dataset.k === "kk" && kt) { const to = r.kakera; if (window.gsap && !G.fast) { const o = { v: kkShow }; gsap.to(o, { v: to, duration: .5, onUpdate: () => { kt.textContent = Math.round(o.v); } }); } else kt.textContent = to; kkShow = to; }
      sfx("ok"); if (window.gsap && !G.fast) gsap.to(row, { y: -30, opacity: 0, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0, duration: .3, onComplete: () => row.remove() }); else row.remove(); };
    s.addEventListener("click", e => {
      const row = e.target.closest(".rwrow"), nx = e.target.closest("[data-a=next]");
      if (nx) { sfx("tap"); if (kt) kt.textContent = r.kakera; return map(); }
      if (!row || row.dataset.gone) return;
      if (row.dataset.k !== "cards") { row.dataset.gone = 1; return take(row); }
      sfx("tap");
      const s2 = sheet("panel cpick", "ふだを 1まい えらぼう", "gold", `<div class="row"></div><button class="btn sm wd" data-a="skip">えらばない</button>`), v2 = s2.previousSibling;
      s2.style.zIndex = 41; v2.style.zIndex = 40;
      rw.cards.forEach(id => { const w = el(`<div class="pickc" data-id="${id}"></div>`); w.append(cardEl({ id, uid: 0 }, { static: true, noUnit: true })); $(".row", s2).append(w); });
      s2.addEventListener("click", e2 => { const p = e2.target.closest(".pickc"), k = e2.target.closest("[data-a=skip]"); if (!p && !k) return; v2.remove(); s2.remove(); if (p) { BK.addCard(r, p.dataset.id); save(); row.dataset.gone = 1; take(row); } else sfx("tap"); });
    });
  }
  /* cards を わたすと、その ふだ（山ふだ・すて山）を ならべる。ならびは しゅるいの 順（引く 順は 見せない） */
  function deckView(titleText, mode, cb, cards, note) {
    $$(".toast").forEach(x => x.remove()); const r = G.run, v = el(`<div class="veil" style="z-index:50"></div>`), s = el(`<div class="sheet paper deck" style="z-index:51"><h2>${titleText}</h2>${mode === "must" ? "" : mode === "skip" ? '<button class="btn sm wd x" data-a="skip">えらばない</button>' : '<button class="btn sm wd x" data-a="x">とじる</button>'}<div class="grid"></div></div>`);
    const list = (cards || r.deck).slice().sort((a, b) => a.id < b.id ? -1 : 1);
    if (note) $("h2", s).after(el(`<p class="dnote">${note}</p>`));
    if (!list.length) $(".grid", s).append(el(`<p class="dnone">いまは 0まい</p>`));
    list.forEach(c => { const w = el(`<div class="pickc" data-uid="${c.uid}"></div>`); const ok = !mode || (mode === "up" ? !c.up : true); const ce = cardEl(mode === "up" ? { id: c.id, uid: c.uid, up: true } : c, { static: true, noUnit: true }); if (!ok) ce.classList.add("off"); w.append(ce); $(".grid", s).append(w); });
    s.addEventListener("click", e => { if (e.target.closest("[data-a=x]")) { v.remove(); s.remove(); return; } if (e.target.closest("[data-a=skip]")) { v.remove(); s.remove(); return cb(0); } const p = e.target.closest(".pickc"); if (!p || !mode) return; const uid = +p.dataset.uid; if ($(".card", p).classList.contains("off")) return; v.remove(); s.remove(); cb(uid); });
    stage.append(v, s);
  }
  /* ふだの ずかん：左の 見出しで タイプ（＋きょうつう）、上の ふだで しゅるいを えらぶ。ふだを 押すと 大きく 見えて、きたえた 形も 見られる */
  function zukanView(cls0) {
    const v = el(`<div class="veil" style="z-index:50"></div>`), s = el(`<div class="sheet paper deck zukanv" style="z-index:51"><button class="btn sm wd x" data-a="x">とじる</button><div class="ztypes"></div><div class="zkinds"></div><div class="grid"></div></div>`);
    const TY = BK_D.CLASSES.map(k => ({ id: k.id, name: k.name.replace(/^ほしの /, ""), art: k.art })).concat([{ id: "common", name: "きょうつう", art: "i_deck" }, { id: "@rel", name: "おまもり", art: "gift" }, { id: "@bin", name: "ほしの びん", art: "bin" }, { id: "@teki", name: "てき", art: "moya" }]);
    const XL = { "@rel": () => BK_D.RELICS.slice().sort((a, b) => (a.rar || 1) - (b.rar || 1)), "@bin": () => BK_D.POTIONS.slice().sort((a, b) => a.rar - b.rar), "@teki": () => Object.entries(D.ENEMIES).map(([key, e]) => Object.assign({ key }, e)) };
    const KD = [["all", "ぜんぶ"], ["atk", "こうげき"], ["skl", "まもり・くふう"], ["pow", "ずっと きく"]];
    const RO = { 0: 0, 1: 1, 2: 2, 3: 3, 9: 4 }, CO = c => c.cost === "X" ? 9 : c.cost == null ? 10 : c.cost;
    const of = cls => XL[cls] ? XL[cls]() : BK_D.CARDS.filter(c => c.cls === cls && ["atk", "skl", "pow"].includes(c.type)).sort((a, b) => (RO[a.rar] ?? 1) - (RO[b.rar] ?? 1) || CO(a) - CO(b) || (a.id < b.id ? -1 : 1));
    let cls = cls0 || G.cls || "kenshi", kind = "all";
    const SOUOF = {}; Object.entries(D.ENC_SOU || {}).forEach(([n, E]) => Object.values(E).flat(2).forEach(k => { if (!SOUOF[k]) SOUOF[k] = +n; })); Object.values(D.ENCOUNTERS || {}).flat(2).forEach(k => { if (!SOUOF[k]) SOUOF[k] = 1; });
    const drawX = () => {
      $(".ztypes", s).innerHTML = TY.map(t => `<button class="zty k-${t.id.replace("@", "x-")} ${t.id === cls ? "on" : ""}" data-ty="${t.id}">${ic(t.art)}<span>${t.name}</span><i>${of(t.id).length}</i></button>`).join("");
      $(".zkinds", s).innerHTML = ""; const g = $(".grid", s); g.innerHTML = ""; g.scrollTop = 0; g.classList.add("xg");
      if (cls === "@rel") of(cls).forEach(R => g.append(el(`<div class="mrel zx r${R.rar || 1}"><span class="rb">${ART(R.art)}</span><b>${R.name}</b><small class="fit">${R.text}</small></div>`)));
      if (cls === "@bin") of(cls).forEach(P => g.append(el(`<div class="mrel zx r${P.rar}"><span class="rb gbin" style="border:0;background:none;padding:0">${binIc(P.id)}</span><b>${P.name}</b><small class="fit">${P.text}</small></div>`)));
      if (cls === "@teki") { let last = 0; of(cls).sort((a, b) => (SOUOF[a.key] || 9) - (SOUOF[b.key] || 9) || (a.img === "boss") - (b.img === "boss") || !!a.elite - !!b.elite).forEach(E => { const n = SOUOF[E.key] || 0; if (n !== last) { last = n; g.append(el(`<div class="zhead"><span>${n ? `${n}そうめ　${SOU[n] ? SOU[n].name : ""}` : "そのほか"}</span></div>`)); }
        g.append(el(`<div class="ztk ${E.elite ? "elite" : ""} ${E.img === "boss" ? "boss" : ""}"><span class="tim"><img src="${IMG}${tekiPic(E.key, E.img === "boss")}.webp" alt="" style="${tekiHue(E.key, E)}"></span><b>${E.elite || E.img === "boss" ? ic("crown") : ""}${E.name}</b><small>${ic("i_heart")}${E.hp[0]}${E.hp[1] !== E.hp[0] ? "〜" + E.hp[1] : ""}</small></div>`)); }); }
    };
    const draw = () => {
      if (XL[cls]) return drawX(); $(".grid", s).classList.remove("xg");
      const all = of(cls), list = all.filter(c => kind === "all" || c.type === kind);
      $(".ztypes", s).innerHTML = TY.map(t => `<button class="zty k-${t.id.replace("@", "x-")} ${t.id === cls ? "on" : ""}" data-ty="${t.id}">${ic(t.art)}<span>${t.name}</span><i>${of(t.id).length}</i></button>`).join("");
      $(".zkinds", s).innerHTML = KD.map(k => `<button class="zkd ${k[0]} ${k[0] === kind ? "on" : ""}" data-kd="${k[0]}"><span>${k[1]}</span><i>${k[0] === "all" ? all.length : all.filter(c => c.type === k[0]).length}</i></button>`).join("");
      const g = $(".grid", s); g.innerHTML = ""; g.scrollTop = 0; let last = -1;
      list.forEach(c => { const ro = RO[c.rar] ?? 1; if (ro !== last) { last = ro; g.append(el(`<div class="zhead r${ro}"><span>${["はじめの ふだ", "ふつう", "めずらしい", "とっておき", "たたかいの 中で 生まれる ふだ"][ro]}</span></div>`)); }
        const w = el(`<div class="pickc ${JS && !TRY_OPEN && ro >= 1 && ro <= 3 && !JS.seen("c", c.id) ? "unseen" : ""}" data-id="${c.id}"></div>`); w.append(cardEl({ id: c.id, uid: 0 }, { static: true, noUnit: true })); g.append(w); });
    };
    const big = id => {
      let up = false; const d = BK.CARD[id], bv = el(`<div class="veil" style="z-index:60"></div>`), bx = el(`<div class="zbig" style="z-index:61"><div class="zc"></div>${d.up ? `<button class="btn teal zup" data-a="up"><u>きたえると</u></button>` : ""}</div>`);
      const put = () => { const h = $(".zc", bx); h.innerHTML = ""; h.append(cardEl({ id, uid: 0, up }, { static: true, noUnit: true })); const u = $(".zup", bx); if (u) { u.classList.toggle("on", up); $("u", u).textContent = up ? "もとの 形" : "きたえると"; } };
      const off = () => { bv.remove(); bx.remove(); };
      bx.addEventListener("click", e => { if (e.target.closest(".kw")) return; if (e.target.closest("[data-a=up]")) { sfx("tap"); up = !up; return put(); } off(); }); bv.addEventListener("click", off);
      put(); stage.append(bv, bx); if (window.gsap && !G.fast) gsap.from($(".zc", bx), { scale: .7, opacity: 0, duration: .18, ease: "back.out(2)" });
    };
    s.addEventListener("click", e => {
      if (e.target.closest("[data-a=x]")) { v.remove(); s.remove(); return; }
      const ty = e.target.closest("[data-ty]"), kd = e.target.closest("[data-kd]"), p = e.target.closest(".pickc");
      if (ty) { sfx("tap"); cls = ty.dataset.ty; kind = "all"; return draw(); }
      if (kd) { sfx("tap"); kind = kd.dataset.kd; return draw(); }
      if (p && !e.target.closest(".kw")) { sfx("card"); big(p.dataset.id); }
    });
    draw(); stage.append(v, s);
  }
  /* ---------- 場面（ひとやすみ・たからばこ・ふしぎ・みせ・おわり） ----------
     箱と ボタンだけに しない。その 場所の 1まいの 絵（img/scene/、ない 時は しるし）に、主人公が 立って いる */
  function sceneBase(bg, noHero) {
    base(bg || "bg-sougen"); topBar(floorLabel());
    const sc = el(`<div class="screen scene">${noHero ? "" : `<div class="shero"><div class="shadow"></div><img src="${IMG}${heroImg()}.webp" alt=""></div>`}</div>`); stage.append(sc);
    if (!noHero && window.gsap && !G.fast) gsap.from($(".shero img", sc), { x: -180, opacity: 0, duration: .4, ease: "power2.out" });
    return sc;
  }
  const scenePic = (k, fb, cls) => hasScene(k) ? `<img class="spic ${cls || ""}" src="${IMG}scene/${k}.webp" alt="">` : `<span class="spic fb ${cls || ""}">${ART(fb)}</span>`;
  /* これまでの きろく：タイプごとの いちばん 上の かいと、さいきんの ぼうけん */
  function kirokuView() {
    const H = (M.hist || []).slice().reverse(), K = BK_D.CLASSES, best = {}; (M.hist || []).forEach(h => { const b = best[h.cls] || (best[h.cls] = { kai: 0, n: 0, win: 0 }); b.kai = Math.max(b.kai, h.kai); b.n++; if (h.win) b.win++; });
    const v = el(`<div class="veil" style="z-index:50"></div>`), s = el(`<div class="sheet paper kirokuv" style="z-index:51"><div class="ribbon teal">ぼうけんの きろく</div><button class="btn sm wd x" data-a="x">とじる</button>
      <div class="kbest">${K.map(k => { const b = best[k.id]; return `<div class="kb ${b ? "" : "none"}"><span class="kbi">${PICS.hero[k.id] ? `<img src="${IMG}${PICS.hero[k.id]}.webp" alt="" onload="if(this.naturalHeight>this.naturalWidth*1.5)this.classList.add('tall')">` : ART(k.art)}</span><b class="num">${b ? b.kai : "－"}</b><small>かい</small>${b ? `<i>${b.n}回</i>` : ""}</div>`; }).join("")}</div>
      <h3>さいきんの ぼうけん</h3><div class="khist">${H.length ? H.slice(0, 8).map(h => { const k = K.find(x => x.id === h.cls) || K[0], t = h.ok + h.ng; return `<div class="kh ${h.win ? "win" : ""}"><span class="khi">${ic(k.art)}</span><b class="num">${h.kai}かい</b><span>${h.win ? ic("crown") : ic("moya")}</span><span class="kp">${t ? Math.round(h.ok / t * 100) : 0}%</span></div>`; }).join("") : `<p class="dnone">まだ ないよ</p>`}</div></div>`);
    s.addEventListener("click", e => { if (e.target.closest("[data-a=x]")) { v.remove(); s.remove(); } }); v.addEventListener("click", () => { v.remove(); s.remove(); });
    stage.append(v, s);
  }
  function rest(n) {
    const r = G.run, sc = sceneBase("bg-sougen"), heal = Math.min(r.maxHp - r.hp, Math.round(r.maxHp * .3)); sc.classList.add("restsc"); if (hasScene("takibi")) { sc.classList.add("night"); const bg = $(".bg"); if (bg) { bg.style.backgroundImage = `url(${IMG}scene/takibi.webp)`; bg.classList.add("takibi"); } }
    sc.append(el(`<h1 class="shead">ひとやすみ</h1>`), el(hasScene("takibi") ? `<div class="fire inbg"><div class="glow"></div></div>` : `<div class="fire"><div class="glow"></div>${scenePic("takibi", "campfire")}</div>`),
      el(`<div class="medals"><button class="medal heal" data-a="heal"><span class="mi">${ART("heart")}</span><b>やすむ</b><small>げんき +${heal}</small></button><button class="medal up" data-a="up"><span class="mi">${ART("bigsword")}</span><b>きたえる</b><small>ふだを 1まい 強く</small></button></div>`));
    if (window.gsap && !G.fast) gsap.from($$(".medal", sc), { scale: .4, opacity: 0, duration: .3, stagger: .1, delay: .2, ease: "back.out(2)" });
    sc.addEventListener("click", async e => {
      const b = e.target.closest("[data-a]"); if (!b || sc.dataset.done) return;
      if (b.dataset.a === "heal") { sc.dataset.done = 1; BK.restHeal(r); sfx("ok"); syncTop(); const h = $(".shero", sc); if (h) pop(`+${heal}`, 300, 330, "heal"); await sleep(700); doneNode(n); }
      else { sfx("tap"); deckView("どの ふだを きたえる？", "up", uid => { BK.upgradeCard(r, uid); sfx("ok"); doneNode(n); }); }
    });
  }
  function treasure(n) {
    const r = G.run, sc = sceneBase("bg-sougen"); sc.classList.add("takarasc");
    const box = el(`<button class="chestb" aria-label="たからばこを あける">${scenePic("takara-shime", "chest")}</button>`);
    sc.append(el(`<h1 class="shead">たからばこ</h1>`), box);
    if (window.gsap && !G.fast) gsap.fromTo(box, { rotation: -2 }, { rotation: 2, duration: .09, yoyo: true, repeat: 5, repeatDelay: 0, onRepeat() {}, onComplete() { gsap.to(box, { rotation: 0, duration: .1 }); } });
    const open = () => {
      if (box.dataset.open) return; box.dataset.open = 1; if (window.gsap) gsap.killTweensOf(box);
      const id = BK.rollRelic(r, n.id); if (id) BK.gainRelic(r, id); else BK.gainKakera(r, 40); save(); syncTop(); sfx("takara");
      box.innerHTML = `<span class="rays"></span>${scenePic("takara-ake", "chestOpen")}`; box.classList.add("open");
      const R = id ? BK.RELIC[id] : null, it = el(`<div class="tgot"><span class="relicbig">${ART(R ? R.art : "kakera")}</span></div>`), inf = el(`<div class="tinfo2 paper"><h2>${R ? R.name : "かけら +40"}</h2>${R ? `<div class="sub fit">${R.text}</div>` : ""}<button class="btn green" data-a="ok">つぎへ</button></div>`);
      sc.append(it, inf);
      if (window.gsap && !G.fast) { gsap.from(it, { y: 140, scale: .2, duration: .55, ease: "back.out(1.6)" }); gsap.from(inf, { y: 40, opacity: 0, duration: .3, delay: .35 }); }
      if (window.confetti && !G.fast) try { window.confetti({ particleCount: 60, spread: 70, origin: { x: .5, y: .55 } }); } catch (e) {}
    };
    sc.addEventListener("click", e => { if (e.target.closest("[data-a=ok]")) return doneNode(n); if (e.target.closest(".chestb")) open(); });
  }
  const EVART = { izumi: "drop", otoshimono: "bag", ishi: "stars" };
  function eventScr(n) {
    const r = G.run, ev = BK.eventOf(r, n.id), sc = sceneBase("bg-sougen", true); sc.classList.add("evsc");
    sc.append(el(`<div class="evbox paper"><div class="evpic ${hasScene("ev-" + ev.id) ? "" : "fb"}">${hasScene("ev-" + ev.id) ? `<img src="${IMG}scene/ev-${ev.id}.webp" alt="">` : ART(EVART[ev.id] || "n_event")}</div>
      <div class="evside"><h2>${ev.name}</h2>${ev.story ? `<p>${ev.story}</p>` : ""}<div class="evopts">${["a", "b"].map(k => `<button class="evopt ${k}" data-k="${k}"><b>${ev[k].label}</b><small>${ev[k].text}</small></button>`).join("")}</div></div></div>`));
    if (window.gsap && !G.fast) gsap.from($(".evbox", sc), { y: 30, opacity: 0, duration: .25 });
    sc.addEventListener("click", e => {
      const b = e.target.closest("[data-k]"); if (!b) return; const fx = ev[b.dataset.k].fx; sfx("ok");
      if (fx.heal) BK.heal(r, fx.heal); if (fx.kakera) BK.gainKakera(r, fx.kakera); if (fx.maxhp) { r.maxHp += fx.maxhp; r.hp += fx.maxhp; } if (fx.hurt) r.hp = Math.max(1, r.hp - fx.hurt);
      if (fx.relic) { const id = BK.rollRelic(r, n.id); if (id) { BK.gainRelic(r, id); toast(`${BK.RELIC[id].name} を 手に 入れた`, 3000); } }
      if (fx.upgrade) return deckView("どの ふだを きたえる？", "up", uid => { BK.upgradeCard(r, uid); doneNode(n); });
      if (fx.remove) return deckView("どの ふだを あずける？", "rm", uid => { BK.removeCard(r, uid); doneNode(n); });
      doneNode(n);
    });
  }
  /* みせ：左に 店の 人、右の 台に タイプの ふだ 5・きょうつう 2、下の だんに おまもり・びん・ふだを へらす */
  function shop(n) {
    const r = G.run, st = BK.shopStock(r, n.id), sold = new Set(); base("bg-sougen"); topBar(floorLabel());
    const sc = el(`<div class="screen shopsc"><div class="keeper${hasScene("mise-hito") ? " pic" : ""}">${hasScene("mise-hito") ? `<img src="${IMG}scene/mise-hito.webp" alt="">` : `<span class="kfb">${ART("bag")}</span>`}<div class="say">いらっしゃい！</div></div>
      <div class="counter"><div class="sign">ほしの みせ</div><div class="crow cards"></div><div class="crow goods"></div></div>
      <button class="btn go green out" data-a="out">出る</button></div>`);
    stage.append(sc);
    const price = (p, key) => `<div class="price ${r.kakera < p ? "no" : ""}" data-p="${key}">${kk()}${p}</div>`;
    const draw = () => {
      const cr = $(".crow.cards", sc), gr = $(".crow.goods", sc); cr.innerHTML = ""; gr.innerHTML = "";
      st.cards.forEach((c, i) => { const w = el(`<div class="pickc sc ${sold.has("c" + i) ? "sold" : ""} ${BK.CARD[c.id].cls === "common" ? "com" : ""}" data-buy="c${i}">${price(c.price, "c" + i)}</div>`); w.prepend(cardEl({ id: c.id, uid: 0 }, { static: true, noUnit: true })); cr.append(w); });
      [["r", st.relic], ["r2", st.relic2]].forEach(([k, x]) => { if (!x) return; const R = BK.RELIC[x.id]; gr.append(el(`<button class="good ${sold.has(k) ? "sold" : ""}" data-buy="${k}" aria-label="${R.name}"><span class="rb">${ART(R.art)}</span><b>${R.name}</b>${price(x.price, k)}</button>`)); });
      (st.bins || []).forEach((x, i) => { const P = BK.POTION[x.id]; gr.append(el(`<button class="good bin ${sold.has("b" + i) ? "sold" : ""}" data-buy="b${i}" aria-label="${P.name}">${binIc(x.id)}<b>${P.name}</b>${price(x.price, "b" + i)}</button>`)); });
      gr.append(el(`<button class="good rm ${sold.has("rm") ? "sold" : ""}" data-a="rm"><span class="rb">${ART("eraser")}</span><b>ふだを へらす</b>${price(st.remove, "rm")}</button>`));
      syncTop();
    };
    draw();
    if (window.gsap && !G.fast) gsap.from($$(".crow > *", sc), { y: 30, opacity: 0, duration: .22, stagger: .03 });
    const info = k => { if (k === "r" || k === "r2") { const R = BK.RELIC[(k === "r" ? st.relic : st.relic2).id]; return `${R.name}：${R.text}`; } if (k[0] === "b") { const P = BK.POTION[st.bins[+k.slice(1)].id]; return `${P.name}：${P.text}`; } return ""; };
    sc.addEventListener("click", e => {
      const b = e.target.closest("[data-buy],[data-a]"); if (!b) return;
      if (b.dataset.a === "out") { sfx("tap"); return doneNode(n); }
      if (b.dataset.a === "rm") { if (sold.has("rm")) return toast("1回だけ だよ"); if (r.kakera < st.remove) { sfx("ng"); return toast("かけらが たりないよ"); } return deckView("どの ふだを へらす？", "rm", uid => { if (BK.removeCard(r, uid)) { r.kakera -= st.remove; sold.add("rm"); sfx("ok"); save(); draw(); } }); }
      const k = b.dataset.buy; if (sold.has(k)) return;
      const it = k === "r" ? st.relic : k === "r2" ? st.relic2 : k[0] === "b" ? st.bins[+k.slice(1)] : st.cards[+k.slice(1)];
      if (r.kakera < it.price) { sfx("ng"); return toast(info(k) || "かけらが たりないよ", 2600); }
      if (k[0] === "b" && !BK.gainPotion(r, it.id)) { sfx("ng"); return toast("びんが いっぱい だよ"); }
      r.kakera -= it.price; sold.add(k); if (k === "r" || k === "r2") BK.gainRelic(r, it.id); else if (k[0] === "c") BK.addCard(r, it.id);
      sfx("ok"); save(); draw(); const t = $("#t-bins"); if (t) t.innerHTML = binsHtml(); const rl = $(".top .relics"); if (rl) rl.innerHTML = r.relics.map(id => `<button class="relic" data-relic="${id}" aria-label="${BK.RELIC[id].name}">${ART(BK.RELIC[id].art)}</button>`).join("");
    });
  }
  /* おわり：主人公と、のぼった 塔の 道のり（どこで つつまれたか）と、せいかいの 数 */
  function result(win) {
    const r = G.run, st = r.stats, tot = st.ok + st.ng; if (!win && JS) JS.onLose(r, souN(r)); try { localStorage.removeItem(SAVE); } catch (e) {}
    M.hist = (M.hist || []).concat([{ cls: r.cls || "kenshi", kai: win ? souN(r) * 10 : kai(r), win: !!win, ok: st.ok, ng: st.ng, t: Date.now() }]).slice(-30); saveM();
    base("bg-sougen");
    const path = []; for (let f = 1; f <= 10; f++) { const nd = r.map.filter(x => x.f === f && r.cleared.includes(x.id))[0] || (r.at && BK.nodeOf(r, r.at).f === f ? BK.nodeOf(r, r.at) : null); path.push({ f, n: nd, fell: !win && r.floor === f }); }
    const sc = el(`<div class="screen scene ressc ${win ? "win" : "lose"}"><div class="shero"><div class="shadow"></div><img src="${IMG}${heroImg()}.webp" alt=""></div>
      <div class="resbox paper"><div class="ribbon ${win ? "gold" : "moya"}">${win ? (r.over === "win" ? "とうの てっぺんに ついた！" : `${souN(r)}そうめ クリア！`) : "もやに つつまれた…"}</div>
        <div class="kaibig"><span class="num">${win ? souN(r) * 10 : kai(r)}</span>かい</div>
        <div class="tower">${path.map(p => `<span class="tf ${p.n ? "on " + p.n.type : ""} ${p.fell ? "fell" : ""}">${p.n ? ART("n_" + p.n.type) : ""}${p.fell ? `<i>${ART("moya")}</i>` : ""}</span>`).join("")}</div>
        <div class="stats"><div><b>${st.ok}</b>せいかい</div><div><b>${tot ? Math.round(st.ok / tot * 100) : 0}%</b>せいかいの わりあい</div><div><b>${st.best}</b>れんぞく せいかい</div><div><b>${r.deck.length}</b>ふだ</div></div>
        ${r.relics.length ? `<div class="rrel">${r.relics.slice(0, 12).map(id => `<span class="rb" title="${BK.RELIC[id].name}">${ART(BK.RELIC[id].art)}</span>`).join("")}</div>` : ""}
        <button class="btn go green" data-a="again">もう いちど</button></div></div>`);
    stage.append(sc);
    if (window.gsap && !G.fast) { gsap.from($(".resbox", sc), { y: 40, opacity: 0, duration: .3 }); gsap.from($$(".tower .tf.on", sc), { scale: 0, duration: .2, stagger: .06, delay: .3, ease: "back.out(3)" }); }
    if (win && window.confetti && !G.fast) try { window.confetti({ particleCount: 120, spread: 90, origin: { y: .3 } }); } catch (e) {}
    sc.addEventListener("click", e => { if (e.target.closest("[data-a=again]")) { G.run = null; title(); } });
  }

  /* しらべる・撮る ための 入口（#battle・#boss・#map・#reward・#shop・#rest・#event・#q・#lose・#win・#sky=yuu|yoru） */
  function debug() {
    const h = location.hash.replace(/^#/, ""); if (!h) return false;
    const P = Object.fromEntries(h.split("&").map(s => s.split("="))); if (P.sky) G.sky = P.sky; if (P.g) { G.grade = +P.g; }
    const key = Object.keys(P)[0];
    G.run = BK.newRun(P.seed || "mihon", { units: [], easy: G.grade <= 2, cls: P.cls, sou: +P.sou || 1 }); const r = G.run; r.units = unitPair(r, { id: "mihon", f: 1 }).slice(0, 1); if (P.u && unitOf(P.u)) r.units = [P.u];
    if (key === "ugate") { if (P.miss) M.miss = { [eligUnits(G.grade)[+P.miss].id]: 3 }; const n = r.map.find(x => x.f === (+P.f || 1) && x.type === "battle") || r.map.find(x => x.type === "battle"); r.at = n.id; r.floor = n.f; return unitGate(n), true; }
    if (key === "shiren") { M.sou = 5; M.top = { kenshi: true }; M.shiren = { kenshi: (+P.n || 3) - 1 }; G.sou = 5; G.run = null; return typeScr(), true; }
    if (key === "hoshi") { title(); if (P.demo && JS) { "sou1 sou2 sou3 again usui ichigeki rensa k_kenshi k_mahou ren20 ren50 zenmon fuda100".split(" ").forEach(id => { M.js.got[id] = 1; }); M.js.kippu = 3; } if (JS) JS.open(P.sel); return true; }
    if (key === "sous") { M.toshi = +P.toshi || 0; M.sou = +P.msou || 2; M.pity = P.pity ? { sou: M.sou + 1, n: +P.pity } : null; G.sou = M.sou + 1; G.run = null; return souScr(), true; }
    if (key === "soupick") { delete r.gift; return souPick(), true; }
    if (key === "souend") { r.floor = 10; r.souEnd = true; if (P.pick) r.souCards = ["c014", "c042", "c100"]; return souEnd(), true; }
    const find = t => r.map.find(n => n.type === t), walk = n => { r.at = n.id; r.floor = n.f; return n; };
    if (key === "map") { const a = r.map.find(n => n.f === 1); r.cleared.push(a.id); r.at = a.id; const b2 = BK.nodeOf(r, a.next[0]); r.cleared.push(b2.id); r.at = b2.id; r.floor = 2; r.kakera = 31; BK.gainRelic(r, "shizuku"); return map(), true; }
    if (key === "wrong") setTimeout(() => { const q = Object.values(G.cardQ)[0], s = $(".sheet.q"); if (!s) return; if ($(".key.go", s)) { $(".key[data-k=\"1\"]", s).click(); $(".key.go", s).click(); } else $$(".ch", s)[q.choices.findIndex(c => c !== (G.cardQ[+$(".qcard .card", s).dataset.uid] || q).a)].click(); }, 2000);
    if (key === "vuln" || key === "pick") setTimeout(() => { G.b.enemies[0].st.vuln = 2; syncBattle(); if (key === "pick") { const c = G.b.hand.find(x => BK.def(x).target === "one" && BK.canPlay(G.b, x.uid)); G.busy = false; onCard(c.uid); } }, 1900);
    if (key === "efx") { const n = walk(r.map.find(x => x.f === 1)); r.lastEnc = ""; r.maxHp = r.hp = 200; D.ENCOUNTERS.easy = [P.efx.split(",")]; battle(n); setTimeout(() => { G.b.enemies.forEach(e => { e.mi = +P.mi || 0; if (P.p2) e.phase2 = true; }); syncBattle(); }, 1500); return true; }
    if (key === "pick") { const n = walk(r.map.find(x => x.f === 1)); r.lastEnc = "moyacchi"; D.ENCOUNTERS.easy = [["moyacchi", "chibi"]]; battle(n); return true; }
    if (key === "battle" || key === "q" || key === "vuln" || key === "wrong" || key === "yama" || key === "sute") {
      const n = walk(r.map.find(x => x.f === 4 && x.type === "battle") || r.map.find(x => x.f >= 4 && x.type === "battle")); r.kakera = 46; BK.gainRelic(r, "shizuku"); BK.gainRelic(r, "enpitsu"); BK.addCard(r, "c014"); BK.addCard(r, "c133"); r.hp = 38;
      battle(n); if (key === "yama" || key === "sute") setTimeout(() => { if (key === "sute") { G.b.disc.push(...G.b.draw.splice(0, 4)); syncBattle(); } $(key === "yama" ? "#pdraw" : "#pdisc").click(); }, 1800);
      setTimeout(() => { if (key === "q" || key === "wrong") { const c = G.b.hand.find(x => BK.canPlay(G.b, x.uid)); G.busy = false; ask(c.uid, 0); } }, 1500); return true;
    }
    if (key === "boss") { r.kakera = 120; ["shizuku", "donguri", "suzu"].forEach(x => BK.gainRelic(r, x)); ["c014", "c042", "c100", "c070"].forEach(x => BK.addCard(r, x)); return battle(walk(find("boss"))), true; }
    if (key === "elite") return battle(walk(find("elite"))), true;
    if (key === "reward") { const n = walk(find("elite")); const { b } = BK.startBattle(r, n); G.b = b; base("bg-sougen"); topBar(floorLabel()); return reward(), true; }
    if (key === "shop" && P.rel) { const o = BK.shopStock; BK.shopStock = (...a) => { const x = o(...a); x.relic = { id: P.rel, price: 99 }; return x; }; }
    if (key === "shop") { r.kakera = 95; return shop(walk(find("shop"))), true; }
    if (key === "rest") { r.hp = 31; return rest(walk(find("rest"))), true; }
    if (key === "event") return eventScr(walk(find("event"))), true;
    if (key === "treasure") return treasure(walk(find("treasure"))), true;
    if (key === "deck") { (P.ids || "c006,c022,c049,c081,c111,c140,c182,c233,c257,c277,c286,c292").split(",").forEach(x => BK.addCard(r, x)); map(); return deckView("手もちの ふだ"), true; }
    if (key === "hand") { const n = walk(r.map.find(x => x.f === 1)); battle(n); setTimeout(() => { const ids = (P.ids || "c246,c085,c099,c073,c235").split(","); G.b.hand = ids.map((id, i) => ({ id, uid: 8000 + i, up: P.up === "1" })); G.b.energy = 3; $("#hand").innerHTML = ""; if (P.bins) P.bins.split(",").forEach(x => BK.gainPotion(G.run, x)); if (P.orbs) P.orbs.split("").forEach(k => G.b.orbs.push({ k, v: 12 })); syncBattle(); syncBins(); G.busy = false; }, 1700); return true; }
    if (key === "zukan") { title(); zukanView(P.cls); if (P.big) $(`.zukanv .pickc[data-id="${P.big}"]`).click(); return true; }
    if (key === "mochi" || key === "gift" || key === "title") { if (P.own) { M.own = P.own === "all" ? LOCKABLE.slice() : LOCKABLE.slice(0, +P.own); M.types = ["kenshi", "mamorite"]; M.bring = { kenshi: { cards: M.own.filter(id => !isRel(id)).slice(0, 2), relic: M.own.find(isRel) || null } }; }
      if (key === "gift" && P.take) { r.gift = [P.take]; return gotGift(BK.takeGift(r, 0)), true; }
      if (key === "gift") return gift(), true; G.run = null; if (key === "mochi") mochiView(); else ({ type: typeScr, bring: mochiScr }[P.title] || title)(); if (key === "mochi") { title(); mochiView(); } return true; }
    if (key === "win" || key === "lose") { r.floor = key === "win" ? 10 : 7; r.stats = { ok: 41, ng: 6, battles: 6, turns: 30, best: 9 }; return result(key === "win"), true; }
    G.run = null; return false;
  }
  if (!debug()) title();
})();
