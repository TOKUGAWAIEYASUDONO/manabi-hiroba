/* ぼうけんたい：実績「ほしの きろく」（12/9）。
   6つの 星座に 40この 星。1つ たっせいすると 星が 1つ 光る。ごほうびは どんぐりでは なく
   「ほしの きっぷ」（ボックスを 1回 ひける）・しょうごう・きせかえ（本体に つなぐ 時）。
   速さを きそう もの・毎日 あそばせる もの・わざと まちがえる ものは 入れない。
   記録は bk_meta の js（got・kippu・clr・seen・streak・nig・lost）。ui.js からは BK_JS.on〜 を よぶだけ。 */
(function (root) {
  "use strict";
  /* r：ごほうび（k＝ほしの きっぷ、d＝塔の 中の かざり） */
  const SEIZA = [
    { id: "noboru", name: "のぼる", gift: "しょうごう と きせかえ", pts: [[50, 190], [90, 150], [70, 100], [125, 80], [165, 40], [215, 75], [255, 45], [295, 105], [330, 180]], list: [
      { id: "sou1", name: "はじめの いっぽ", text: "1そうめの ばんにんを たおす", r: "k" },
      { id: "sou2", name: "ゆうやけを こえて", text: "2そうめを クリア", r: "k" },
      { id: "sou3", name: "もりを ぬけて", text: "3そうめを クリア", r: "k" },
      { id: "sou4", name: "みねを こえて", text: "4そうめを クリア", r: "k" },
      { id: "sou5", name: "ほしふる とうの てっぺん", text: "5そうめを クリア", r: "k" },
      { id: "all1", name: "ななつの ほし", text: "7タイプ ぜんぶで 1そうめを クリア", r: "k" },
      { id: "top3", name: "みっつの てっぺん", text: "3タイプで 5そうめを クリア", r: "k" },
      { id: "top7", name: "ぜんいん てっぺん", text: "7タイプ ぜんぶで 5そうめを クリア", r: "k" },
      { id: "again", name: "なんどでも", text: "まけた そうに もう いちど 出て クリア", r: "k" }] },
    { id: "kufuu", name: "くふう", gift: "しょうごう と きせかえ", pts: [[70, 80], [130, 60], [190, 90], [250, 70], [300, 130], [240, 190], [170, 170], [100, 185]], list: [
      { id: "usui", name: "うすい たば", text: "ふだ 12まい いかで そうを クリア", r: "k" },
      { id: "buatsui", name: "ぶあつい たば", text: "ふだ 30まい いじょうで そうを クリア", r: "k" },
      { id: "ichigeki", name: "いちげき", text: "1回の こうげきで 50 ダメージ", r: "k" },
      { id: "tate", name: "てっぺきの たて", text: "たてを 50 ためる", r: "k" },
      { id: "rensa", name: "れんさ", text: "1つの 番に ふだを 10まい 出す", r: "k" },
      { id: "mukizu", name: "むきずの ばんにん", text: "げんきを へらさずに ばんにんを たおす", r: "k" },
      { id: "futsuu", name: "ふつうの ちから", text: "とっておきの ふだ なしで 3そうめ いじょうを クリア", r: "k" },
      { id: "omamori", name: "おまもり だらけ", text: "おまもりを 10こ もって クリア", r: "k" }] },
    { id: "kiwami", name: "タイプの きわみ", gift: "しょうごう と きせかえ", pts: [[60, 150], [110, 90], [170, 130], [220, 70], [270, 120], [310, 180], [200, 190]], list: [
      { id: "k_kenshi", cls: "kenshi", name: "けんしの きわみ", text: "こうげき力 + を 10に する", r: "d" },
      { id: "k_mamorite", cls: "mamorite", name: "まもりての きわみ", text: "たてを 60 ためる", r: "d" },
      { id: "k_mahou", cls: "mahou", name: "まほうつかいの きわみ", text: "1たたかいで ほしだまを 20こ はなつ", r: "d" },
      { id: "k_tanken", cls: "tanken", name: "たんけんかの きわみ", text: "1たたかいで ふだを 10まい けす", r: "d" },
      { id: "k_tsurugi", cls: "tsurugi", name: "かじやの きわみ", text: "つるぎを 20 みがく", r: "d" },
      { id: "k_yumi", cls: "yumi", name: "ゆみつかいの きわみ", text: "矢を 12本 ためる", r: "d" },
      { id: "k_otomo", cls: "otomo", name: "おともつかいの きわみ", text: "ポコと いっしょに ばんにんを たおす", r: "d" }] },
    { id: "manabi", name: "まなび", gift: "しょうごう と きせかえ", pts: [[80, 185], [120, 110], [180, 60], [240, 110], [280, 185], [180, 150]], list: [
      { id: "ren20", name: "れんぞく せいかい 20", text: "20もん つづけて せいかい", r: "k" },
      { id: "ren50", name: "れんぞく せいかい 50", text: "50もん つづけて せいかい", r: "k" },
      { id: "ren100", name: "れんぞく せいかい 100", text: "100もん つづけて せいかい", r: "k" },
      { id: "zenmon", name: "ぜんもん せいかい", text: "1つの そうを ぜんもん せいかいで クリア", r: "k" },
      { id: "nigate", name: "にがてに かつ", text: "さいきん まちがえた たんげんで 10回 かつ", r: "k" },
      { id: "kyouka", name: "いろいろな きょうか", text: "1回の ぼうけんで 3つの きょうかで かつ", r: "k" }] },
    { id: "atsume", name: "あつめる", gift: "しょうごう と きせかえ", pts: [[80, 110], [150, 70], [230, 100], [270, 180], [150, 190]], list: [
      { id: "fuda100", name: "ふだ あつめ 100", text: "100しゅるいの ふだを つかう", r: "d" },
      { id: "fuda300", name: "ふだ あつめ 300", text: "300しゅるいの ふだを つかう", r: "d" },
      { id: "omahalf", name: "おまもり あつめ", text: "おまもりの はんぶんを 手に 入れる", r: "d" },
      { id: "teki", name: "もや はかせ", text: "ぜんぶの てきに 出会う", r: "d" },
      { id: "zukan", name: "ずかん かんせい", text: "ふだ・おまもり・てきを ぜんぶ うめる", r: "d" }] },
    { id: "yarikomi", name: "やりこみ", gift: "まぼろしの きせかえ", pts: [[70, 190], [130, 110], [190, 60], [250, 110], [310, 190]], list: [
      { id: "sh1", name: "しれんの ほし 1", text: "ほしの しれん 1を クリア", r: "d" },
      { id: "sh5", name: "しれんの ほし 5", text: "ほしの しれん 5を クリア", r: "d" },
      { id: "sh10", name: "しれんの ほし 10", text: "ほしの しれん 10を クリア", r: "d" },
      { id: "toshi30", name: "とおしのぼり 30", text: "1そうめから つづけて 30かい", r: "d" },
      { id: "toshi50", name: "とおしのぼり 50", text: "1そうめから つづけて 50かい", r: "d" }] }];
  const ALL = {}; SEIZA.forEach(s => s.list.forEach(a => { ALL[a.id] = a; a.seiza = s.id; }));
  let C = null, S = null, cur = null;
  const st = () => (S = C.M.js = Object.assign({ got: {}, kippu: 0, clr: {}, seen: { c: {}, r: {}, t: {} }, streak: 0, nig: 0, lost: {} }, C.M.js || {}));
  const D = () => root.BK_DATA, clsIds = () => D().CLASSES.map(k => k.id);
  const has = id => !!S.got[id];
  const queue = [];
  function award(id) {
    if (!ALL[id] || has(id)) return; S.got[id] = Date.now(); if (ALL[id].r === "k") S.kippu++;
    C.saveM(); queue.push(id); if (queue.length === 1) setTimeout(showNext, 400);
  }
  function showNext() {
    const id = queue[0]; if (!id) return; const a = ALL[id];
    const t = C.el(`<div class="jspop"><span class="jsst on">${C.ART("i_star")}</span><b>${a.name}</b>${a.r === "k" ? `<span class="jskp">${C.ART("gift")}</span>` : ""}</div>`);
    C.stage().append(t); C.sfx("ok");
    setTimeout(() => { t.classList.add("out"); setTimeout(() => { t.remove(); queue.shift(); showNext(); }, 260); }, 2000);
  }
  const cnt = o => Object.keys(o).length;
  function collect() {
    const d = D(), nc = cnt(S.seen.c), nr = cnt(S.seen.r), nt = cnt(S.seen.t), tc = d.CARDS.filter(c => ["atk", "skl", "pow"].includes(c.type)).length, tr = d.RELICS.length, tt = Object.keys(d.ENEMIES).length;
    if (nc >= 100) award("fuda100"); if (nc >= 300) award("fuda300"); if (nr >= tr / 2) award("omahalf"); if (nt >= tt) award("teki");
    if (nc >= tc && nr >= tr && nt >= tt) award("zukan");
  }
  const J = {
    SEIZA, ALL,
    init(ctx) { C = ctx; st(); if (!document.getElementById("jscss")) { const e = document.createElement("style"); e.id = "jscss"; e.textContent = CSS; document.head.append(e); } },
    count() { return cnt(S.got); }, total: Object.keys(ALL).length, kippu() { return S.kippu; },
    useKippu() { if (S.kippu > 0) { S.kippu--; C.saveM(); return true; } return false; },
    seen(kind, id) { return !!S.seen[kind][id]; },
    onBattleStart(run, b, resumed) {
      cur = { node: b.node, plays: 0, evoked: 0, hp0: run.hp, full: !resumed };
      b.enemies.forEach(e => { S.seen.t[e.key] = 1; }); run.relics.forEach(id => { S.seen.r[id] = 1; }); C.saveM(); collect();
    },
    onUnit(run, unit, isMiss, subj) { run.jsMiss = !!isMiss; run.jsSubj = subj; },
    onPlay(run, b, d, ok, ev) {
      if (!cur || cur.node !== b.node) cur = { node: b.node, plays: 0, evoked: 0, hp0: run.hp, full: false };
      if (ok) { S.streak++; if (["atk", "skl", "pow"].includes(d.type)) S.seen.c[d.id] = 1; cur.plays++; } else S.streak = 0;
      if (S.streak >= 20) award("ren20"); if (S.streak >= 50) award("ren50"); if (S.streak >= 100) award("ren100");
      for (const x of ev) { if (x.t === "hit" && x.n >= 50) award("ichigeki"); if (x.t === "orb" && x.fire) cur.evoked++; }
      if (b.block >= 50) award("tate"); if (cur.plays >= 10) award("rensa");
      const k = b.cls;
      if (k === "kenshi" && b.st.str >= 10) award("k_kenshi"); if (k === "mamorite" && b.block >= 60) award("k_mamorite");
      if (k === "mahou" && cur.evoked >= 20) award("k_mahou"); if (k === "tanken" && b.exh.length >= 10) award("k_tanken");
      if (k === "tsurugi" && b.forge >= 20) award("k_tsurugi"); if (k === "yumi" && b.arrows >= 12) award("k_yumi");
      C.saveM(); collect();
    },
    onTurnEnd() { if (cur) cur.plays = 0; },
    onBattleWin(run, b) {
      const boss = b.kind === "boss";
      if (boss && cur && cur.full && cur.node === b.node && run.hp >= cur.hp0) award("mukizu");
      if (boss && b.cls === "otomo" && b.pokoHp > 0) award("k_otomo");
      if (run.jsMiss) { S.nig++; if (S.nig >= 10) award("nigate"); run.jsMiss = false; }
      if (run.jsSubj) { run.jsSubjs = run.jsSubjs || []; if (!run.jsSubjs.includes(run.jsSubj)) run.jsSubjs.push(run.jsSubj); if (run.jsSubjs.length >= 3) award("kyouka"); }
      run.relics.forEach(id => { S.seen.r[id] = 1; }); C.saveM(); collect();
    },
    /* そうを クリアした 時。sou＝その そうの 番号 */
    onSouClear(run, sou) {
      const k = run.cls || "kenshi", M = C.M; S.clr[k] = Math.max(S.clr[k] || 0, sou);
      for (let i = 1; i <= sou && i <= 5; i++) if ((run.from || 1) <= i) award("sou" + i);
      const ids = clsIds(), n1 = ids.filter(c => (S.clr[c] || 0) >= 1).length, n5 = ids.filter(c => (S.clr[c] || 0) >= 5).length;
      if (n1 >= ids.length) award("all1"); if (n5 >= 3) award("top3"); if (n5 >= ids.length) award("top7");
      if (S.lost[sou]) { award("again"); delete S.lost[sou]; }
      if (run.deck.length <= 12) award("usui"); if (run.deck.length >= 30) award("buatsui");
      if (sou >= 3 && !run.deck.some(c => root.BK.CARD[c.id].rar === 3)) award("futsuu");
      if (run.relics.length >= 10) award("omamori");
      if (run.stats.ng === 0 && run.stats.ok > 0 && (run.from || 1) === sou) award("zenmon");
      if (sou === 5 && run.shiren >= 1) award("sh1"); if (sou === 5 && run.shiren >= 5) award("sh5"); if (sou === 5 && run.shiren >= 10) award("sh10");
      if ((M.toshi || 0) >= 30) award("toshi30"); if ((M.toshi || 0) >= 50) award("toshi50");
      /* つぎの タイプが ひらく：前の タイプで 1そうめを クリア（どんぐりでも ひらける） */
      const i = ids.indexOf(k), nx = ids[i + 1]; let opened = null;
      if (nx && !M.types.includes(nx)) { M.types.push(nx); opened = nx; }
      C.saveM(); return opened;
    },
    onLose(run, sou) { S.lost[sou] = 1; C.saveM(); },
    /* ---- 星座の 画面 ---- */
    open(seiza0) {
      const el = C.el, v = el(`<div class="veil" style="z-index:50"></div>`), s = el(`<div class="jsv" style="z-index:51"><div class="jshead"><b>ほしの きろく</b><span class="jsn"><i>${C.ART("i_star")}</i><em>${J.count()}</em>／${J.total}</span><span class="jsk">${C.ART("gift")}<em>${S.kippu}</em></span><button class="btn sm wd x" data-a="x">とじる</button></div><div class="jsgrid"></div><div class="jsinfo"></div></div>`);
      let sel = null;
      const draw = () => {
        s.querySelector(".jsgrid").innerHTML = SEIZA.map(z => {
          const n = z.list.filter(a => has(a.id)).length, done = n === z.list.length;
          const line = z.pts.slice(0, z.list.length).map(p => p.join(",")).join(" ");
          return `<div class="jsz ${done ? "done" : ""}"><svg viewBox="0 0 380 250" aria-hidden="true"><polyline points="${line}" /></svg>${z.list.map((a, i) => `<button class="jsst ${has(a.id) ? "on" : ""} ${sel === a.id ? "sel" : ""}" data-id="${a.id}" style="left:${z.pts[i][0]}px;top:${z.pts[i][1]}px" aria-label="${a.name}">${C.ART("i_star")}</button>`).join("")}<div class="jszn"><b>${z.name}</b><span>${n}／${z.list.length}</span></div></div>`;
        }).join("");
        const a = sel && ALL[sel], z = a && SEIZA.find(x => x.id === a.seiza);
        s.querySelector(".jsinfo").innerHTML = a ? `<span class="jsst ${has(a.id) ? "on" : ""}">${C.ART("i_star")}</span><b>${a.name}</b><span class="jst">${a.text}</span><span class="jsr">${C.ART(a.r === "k" ? "gift" : "i_up")}${a.r === "k" ? "ほしの きっぷ" : "かざり"}</span><span class="jsg">${z.name}が そろうと：${z.gift}</span>` : `<span class="jst">星を おして みよう</span>`;
      };
      const close = () => { v.remove(); s.remove(); };
      v.addEventListener("click", close);
      s.addEventListener("click", e => { const x = e.target.closest("[data-a=x]"), b = e.target.closest(".jsst[data-id]"); if (x) { C.sfx("tap"); return close(); } if (b) { C.sfx("tap"); sel = b.dataset.id; draw(); } });
      if (seiza0) sel = (SEIZA.find(z => z.id === seiza0) || SEIZA[0]).list[0].id;
      draw(); C.stage().append(v, s);
    },
  };
  const CSS = `
.jsv { position: absolute; left: 43px; top: 34px; width: 1280px; height: 700px; border: 5px solid var(--ink); border-radius: 22px; background: radial-gradient(120% 90% at 50% 0%, #4b3f9a 0%, #2c2466 55%, #1b1746 100%); box-shadow: 0 8px 0 rgba(43,29,18,.55); color: #fff8e4; overflow: hidden; }
.jsv::before { content: ""; position: absolute; inset: 0; background-image: radial-gradient(#fff 1px, transparent 1.6px), radial-gradient(#cfd6ff 1px, transparent 1.4px); background-size: 140px 120px, 90px 150px; background-position: 20px 30px, 70px 80px; opacity: .35; pointer-events: none; }
.jshead { position: absolute; left: 28px; right: 24px; top: 16px; height: 56px; display: flex; align-items: center; gap: 22px; }
.jshead > b { font-family: var(--head); font-weight: 400; font-size: 32px; letter-spacing: .04em; }
.jshead .jsn, .jshead .jsk { display: flex; align-items: center; gap: 6px; font-family: var(--head); font-size: 22px; padding: 4px 14px; border-radius: 10px; background: rgba(0,0,0,.28); }
.jshead .jsn i, .jshead .jsk svg, .jshead .jsk img { width: 30px; height: 30px; display: block; } .jshead em { font-style: normal; font-size: 28px; color: #ffd866; }
.jshead .x { margin-left: auto; position: static; }
.jsgrid { position: absolute; left: 28px; right: 28px; top: 84px; display: grid; grid-template-columns: repeat(3, 380px); grid-auto-rows: 250px; gap: 12px 42px; }
.jsz { position: relative; width: 380px; height: 250px; border-radius: 16px; background: rgba(255,255,255,.05); }
.jsz.done { background: rgba(255,216,102,.14); box-shadow: inset 0 0 0 3px rgba(255,216,102,.6); }
.jsz svg { position: absolute; inset: 0; width: 100%; height: 100%; } .jsz polyline { fill: none; stroke: rgba(255,255,255,.28); stroke-width: 2.5; stroke-dasharray: 5 7; stroke-linecap: round; }
.jsz.done polyline { stroke: rgba(255,216,102,.8); stroke-dasharray: none; }
.jsst { display: inline-block; width: 48px; height: 48px; padding: 0; border: 0; background: none; filter: grayscale(1) brightness(.75); opacity: .55; }
.jsz .jsst { position: absolute; margin: -24px 0 0 -24px; cursor: pointer; }
.jsst svg, .jsst img { width: 100%; height: 100%; display: block; }
.jsst.on { filter: drop-shadow(0 0 8px #ffe27a) drop-shadow(0 0 2px #fff); opacity: 1; }
.jsz .jsst.sel { outline: 3px solid #fff; outline-offset: 2px; border-radius: 50%; }
.jszn { position: absolute; left: 14px; bottom: 8px; display: flex; align-items: baseline; gap: 10px; } .jszn b { font-family: var(--head); font-weight: 400; font-size: 22px; } .jszn span { font-family: var(--head); font-size: 18px; color: #ffd866; }
.jsinfo { position: absolute; left: 28px; right: 28px; bottom: 16px; height: 62px; display: flex; align-items: center; gap: 16px; padding: 0 20px; border-radius: 14px; background: rgba(0,0,0,.34); font-size: 20px; font-weight: 700; white-space: nowrap; }
.jsinfo > b { font-family: var(--head); font-weight: 400; font-size: 24px; color: #ffd866; } .jsinfo .jsst { width: 40px; height: 40px; flex: none; }
.jsinfo .jsr { display: flex; align-items: center; gap: 6px; padding: 3px 12px; border-radius: 10px; background: rgba(255,255,255,.14); } .jsinfo .jsr svg, .jsinfo .jsr img { width: 28px; height: 28px; }
.jsinfo .jsg { margin-left: auto; font-size: 17px; opacity: .85; }
.jspop { position: absolute; left: 50%; top: 84px; transform: translateX(-50%); z-index: 70; display: flex; align-items: center; gap: 12px; padding: 8px 26px 8px 14px; border: 4px solid var(--ink); border-radius: 16px; background: linear-gradient(#4b3f9a, #2c2466); color: #fff8e4; box-shadow: 0 6px 0 rgba(43,29,18,.5); animation: jsin .32s cubic-bezier(.2,1.4,.4,1); white-space: nowrap; }
.jspop b { font-family: var(--head); font-weight: 400; font-size: 24px; } .jspop .jsst { width: 46px; height: 46px; } .jspop .jskp svg, .jspop .jskp img { width: 34px; height: 34px; display: block; }
.jspop.out { opacity: 0; transition: opacity .25s; }
.pickc.unseen .card { filter: brightness(0) opacity(.3); }
.btn.jsbtn { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; margin-top: 12px; } .btn.jsbtn i { font-style: normal; padding: 0 10px; border-radius: 10px; background: rgba(43,29,18,.16); }
@keyframes jsin { from { transform: translateX(-50%) translateY(-30px) scale(.8); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .jspop { animation: none; } }
`;
  root.BK_JS = J;
})(window);
