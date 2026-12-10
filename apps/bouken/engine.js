/* ぼうけんたい（ためし版）の しくみ。こうかは 1つずつ ならべて（b.q）じゅんに うごかす。えらぶ ものが あると 止まって まつ（b.pend）。
   画面を 知らない 計算だけ（node でも 動く：tools/test-bouken.js）。
   ・ふだは 1まいずつ uid を もち、いつも 山ふだ・手ふだ・すて山・きえた 山の どれか 1つに ある。
   ・らんすうは 1つの たね（run.seed）から、地図・てき・ごほうび・まぜ方 べつに 分けて 作る（同じ たねなら 同じ 塔）。
   ・1まい 出す ごとに 1問。せいかい＝書いて ある とおり。まちがい＝半分＋もやカードが 1まい ふえる。 */
(function (root) {
  "use strict";
  const D = root.BK_DATA, CARD = {}, RELIC = {};
  D.CARDS.forEach(c => { CARD[c.id] = c; }); D.RELICS.forEach(r => { RELIC[r.id] = r; });
  const MOYA = { id: "moya", name: "もやカード", type: "moya", cost: 0, target: "self", art: "moya", rar: 9, ops: [], text: "せいかいで きえる。たて 5。1まい 引く" };

  function hash(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0; }
  function rng(seed) {
    let a = hash(String(seed));
    const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.get = () => a; f.set = v => { a = v | 0; };
    f.int = n => Math.floor(f() * n);
    f.pick = arr => arr[f.int(arr.length)];
    f.shuffle = arr => { arr = arr.slice(); for (let i = arr.length - 1; i > 0; i--) { const j = f.int(i + 1); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
    f.weighted = pairs => { let s = 0; for (const p of pairs) s += p[1]; let x = f() * s; for (const p of pairs) { x -= p[1]; if (x < 0) return p[0]; } return pairs[pairs.length - 1][0]; };
    return f;
  }

  /* きたえた（＋）ふだの 中身 */
  function def(c) {
    if (c.id === "moya") return MOYA;
    const d = CARD[c.id]; if (!d) return null;
    return c.up && d.up ? Object.assign({}, d, d.up, { name: d.name + "＋" }) : d;
  }
  /* ふだの 文。きりばらいは つかった ほしの ちからの 数（x）を 文に 入れる */
  function cardText(c) { const d = def(c); return c.x != null && c.id === "kiribarai" ? `9 ダメージを ${c.x}回。1回きり` : d.text; }
  /* ごほうび・みせに 出る ふだ（ほしの けんしの ふだ＋きょうつうの ふだ） */
  const POOLS = {}, poolFor = cls => POOLS[cls] || (POOLS[cls] = D.CARDS.filter(c => (c.cls === cls || c.cls === "common") && c.rar >= 1 && c.rar <= 3));
  const POOL = poolFor("kenshi");
  /* たたかいの 中で 作られる ふだの えらび先。common＝きょうつう、atk・skl＝その しゅるい、any＝ぜんぶ */
  const poolOf = (k, cls) => { const P = poolFor(cls || "kenshi"), q = k === "common" ? P.filter(c => c.cls === "common") : k === "atk" || k === "skl" || k === "pow" ? P.filter(c => c.type === k) : k === "rar1" ? P.filter(c => c.rar === 1) : P; return q.length ? q : P; };

  /* ---------- 地図：10かい。よこに 4つの 道すじ。5かい＝たからばこ、9かい＝ひとやすみ、10かい＝ばんにん ---------- */
  const FLOORS = 10, LANES = 4;
  function genMap(seed) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const r = rng(seed + "|map|" + attempt), nodes = {}, edge = new Set();
      const node = (f, x) => nodes[f + "-" + x] || (nodes[f + "-" + x] = { id: f + "-" + x, f, x, type: "battle", next: [] });
      for (let p = 0; p < 4; p++) {
        let x = p === 0 ? 0 : p === 1 ? LANES - 1 : r.int(LANES);
        for (let f = 1; f < FLOORS - 1; f++) {
          let nx = Math.max(0, Math.min(LANES - 1, x + r.pick([-1, 0, 0, 1])));
          if (nx !== x && edge.has(f + ":" + nx + ">" + x)) nx = x;      // 道が ばつ印に 交わらない ように
          edge.add(f + ":" + x + ">" + nx);
          const a = node(f, x), b = node(f + 1, nx); if (!a.next.includes(b.id)) a.next.push(b.id);
          x = nx;
        }
      }
      const boss = { id: FLOORS + "-b", f: FLOORS, x: (LANES - 1) / 2, type: "boss", next: [] }; nodes[boss.id] = boss;
      const list = Object.values(nodes).sort((a, b) => a.f - b.f || a.x - b.x);
      for (const n of list) {
        n.next.sort();
        if (n.f === FLOORS - 1) n.next = [boss.id];
        if (n.f === 1) n.type = "battle"; else if (n.f === 5) n.type = "treasure"; else if (n.f === FLOORS - 1) n.type = "rest"; else if (n.f < FLOORS) {
          const w = [["battle", 50], ["event", 20]];
          if (n.f >= 4) w.push(["elite", n.f >= 6 ? 20 : 8]);
          if (n.f >= 3) w.push(["shop", 11]);
          if (n.f >= 3 && n.f <= 7) w.push(["rest", 10]);
          n.type = r.weighted(w);
        }
      }
      // 同じ しゅるいの とくべつな マスが つづかない ように
      for (const n of list) for (const id of n.next) { const m = nodes[id]; if (m.type === n.type && ["elite", "shop", "rest"].includes(m.type) && m.f !== FLOORS - 1) m.type = "battle"; }
      const cnt = t => list.filter(n => n.type === t).length;
      const reach = new Set(list.filter(n => n.f === 1).map(n => n.id)); for (const n of list) if (reach.has(n.id)) n.next.forEach(i => reach.add(i));
      if (cnt("elite") >= 1 && cnt("elite") <= 4 && cnt("shop") >= 1 && cnt("shop") <= 3 && cnt("event") >= 2 && reach.size === list.length) return list;
    }
    throw new Error("地図を 作れなかった");
  }

  /* ---------- ぼうけん（1そう ぶん） ---------- */
  /* そう：10かいで 1そう、ぜんぶで 5そう。上の そうほど てきの げんき・こうげきが ふえる（SOU_MUL。全問 せいかいでも ふだを 考えて 組まないと こえにくい） */
  const SOU_MAX = 5, souOf = run => run.sou || 1;
  /* そうごとの てきの 強さ（げんき・こうげきの ばいりつ）。しらべる 道具（tools/test-bouken.js）が 書きかえて ためす */
  const SOU_MUL = { hp: [1, 1.5, 1.9, 2.2, 2.4], atk: [1, 1.25, 1.55, 1.7, 1.9] };
  function setSou(run, n) {
    run.seed0 = run.seed0 || run.seed; run.sou = n; if (n > 1) run.seed = run.seed0 + "|a" + (n - 1);
    run.map = genMap(run.seed); run.at = null; run.floor = 0; run.cleared = []; run.lastEnc = ""; delete run.souEnd; delete run.souCards;
  }
  const nextSou = run => { if (souOf(run) < SOU_MAX) setSou(run, souOf(run) + 1); };
  const stopSou = run => { run.over = "rest"; };
  /* そうの おくりもの／おたすけの ほし：おまもり 1つ・ふだ 1まいを きたえる・げんきの 上限 +5 */
  function souBonus(run, tag, up) {
    const id = rollRelic(run, tag), r = rng(run.seed + "|sb|" + tag); if (id) gainRelic(run, id);
    if (up) { /* そうの おくりもの：ふだ 3まいを きたえる・はじめの ふだ 1まいを へらす・げんき +8 */
      for (let i = 0; i < 3; i++) { const l = run.deck.filter(x => !x.up && CARD[x.id].up); if (l.length) r.pick(l).up = true; }
      const k = run.deck.find(x => x.id === "tsuki" && !x.up) || run.deck.find(x => x.id === "mamori" && !x.up); if (k && run.deck.length > 8) run.deck.splice(run.deck.indexOf(k), 1);
      run.maxHp += 3; run.hp += 3;
    }
    run.maxHp += 5; run.hp += 5; return id;
  }
  const souPickCards = run => rollCards(run, "souPick" + run.souPick, "elite", 3);
  function takeSouPick(run, id) { if (id) addCard(run, id); run.souPick = Math.max(0, (run.souPick || 0) - 1); }
  function takeSouCard(run, id) { if (id && (run.souCards || []).includes(id)) addCard(run, id); delete run.souCards; }
  /* ほしの しれん 1〜10（5そうめを クリアした タイプで ひらく）。数が 上がるほど きまりが 1つずつ ふえる */
  const SHIREN = [null,
    { art: "sword", text: "てきの こうげきが ふえる" }, { art: "i_heart", text: "てきの げんきが ふえる" }, { art: "heart", text: "はじめの げんき −5" },
    { art: "i_star", text: "かけらが へる" }, { art: "moon", text: "ひとやすみの かいふくが へる" }, { art: "moya", text: "おもりふだを 1まい もって 出る" },
    { art: "bigsword", text: "てきの こうげきが もっと ふえる" }, { art: "wall", text: "てきの げんきが もっと ふえる" }, { art: "n_boss", text: "ばんにんが 強く なる" }, { art: "burst", text: "はじめの げんき さらに −5" }];
  const shOf = run => run.shiren || 0;
  function newRun(seed, opt) {
    opt = opt || {}; seed = String(seed);
    const cls = D.STARTERS[opt.cls] ? opt.cls : "kenshi", st = D.STARTERS[cls];
    const run = { v: 1, lock: (opt.lock || []).slice(), seed, cls, easy: !!opt.easy, units: (opt.units || []).slice(), hp: 50, maxHp: 50, kakera: 0, nextUid: st.length + 1,
      deck: st.map((id, i) => ({ id, uid: i + 1, up: false })), relics: [], map: genMap(seed), at: null, floor: 0, cleared: [],
      stats: { ok: 0, ng: 0, battles: 0, turns: 0, best: 0 }, lastEnc: "", over: null };
    /* もちふだ：どんぐりで ひらいた ふだ 3まいまで と おまもり 1つを はじめから もって 入る */
    const bring = opt.bring || {};
    (bring.cards || []).slice(0, 3).forEach(id => { const d = CARD[id]; if (d && (d.cls === cls || d.cls === "common")) run.deck.push({ id, uid: run.nextUid++, up: false }); });
    if (bring.relic) gainRelic(run, bring.relic);
    /* はじまりの おくりもの：3つから 1つ（どんぐりは いらない） */
    const gr = rng(seed + "|gift"), keys = Object.keys(GIFTS); run.gift = [];
    for (let g = 0; run.gift.length < 3 && g < 99; g++) { const k = gr.pick(keys); if (!run.gift.includes(k)) run.gift.push(k); }
    /* とちゅうの そうから 出発：とばした そうの 数だけ「そうの おくりもの」 */
    const sou = Math.max(1, Math.min(SOU_MAX, opt.sou | 0 || 1)); run.sou = 1; run.got = [];
    if (sou > 1) { for (let i = 1; i < sou; i++) run.got.push(souBonus(run, "sou" + i, true)); run.souPick = (sou - 1) * 3; setSou(run, sou); }
    /* おたすけの ほし：同じ そうで まけた 数（3つまで） */
    run.pity = Math.max(0, Math.min(3, opt.pity | 0)); for (let i = 0; i < run.pity; i++) run.got.push(souBonus(run, "pity" + i, false));
    run.got = run.got.filter(Boolean);
    run.from = sou; run.shiren = Math.max(0, Math.min(10, opt.shiren | 0));
    if (run.shiren >= 3) { run.maxHp -= 5; run.hp -= 5; } if (run.shiren >= 10) { run.maxHp -= 5; run.hp -= 5; }
    if (run.shiren >= 6) run.deck.push({ id: "c361", uid: run.nextUid++, up: false });
    return run;
  }
  const GIFTS = {
    kakera: { name: "ほしの かけら", text: "+100", art: "i_star" }, maxhp: { name: "げんき", text: "さいだい +8", art: "heart" },
    relic: { name: "おまもり", text: "1つ もらう", art: "gift" }, up: { name: "きたえる", text: "ふだ 2まいが 強く なる", art: "i_up" },
    bin: { name: "ほしの びん", text: "2つ もらう", art: "bin" }, card: { name: "めずらしい ふだ", text: "1まい もらう", art: "cards" },
  };
  function takeGift(run, i) {
    const k = (run.gift || [])[i]; if (!k) return null; run.gift = null; const r = rng(run.seed + "|giftget"), out = { k };
    if (k === "kakera") run.kakera += 100;
    else if (k === "maxhp") { run.maxHp += 8; run.hp += 8; }
    else if (k === "relic") { out.relic = rollRelic(run, "gift"); if (out.relic) gainRelic(run, out.relic); }
    else if (k === "up") { out.ups = []; for (let j = 0; j < 2; j++) { const p = run.deck.filter(c => !c.up && CARD[c.id].up); if (p.length) { const c = r.pick(p); c.up = true; out.ups.push(c.id); } } }
    else if (k === "bin") { out.bins = []; for (let j = 0; j < 2; j++) { const id = rollPotion(r, run.cls); if (gainPotion(run, id) !== false) out.bins.push(id); } }
    else if (k === "card") { const p = poolFor(run.cls).filter(x => x.rar === 2 && !locked(run, x.id)); out.card = r.pick(p).id; addCard(run, out.card); }
    return out;
  }
  const locked = (run, id) => !!(run.lock && run.lock.includes(id));
  const nodeOf = (run, id) => run.map.find(n => n.id === id);
  function choices(run) { return run.at ? nodeOf(run, run.at).next.slice() : run.map.filter(n => n.f === 1).map(n => n.id); }
  function enter(run, id) { if (!choices(run).includes(id)) return null; const n = nodeOf(run, id); run.at = id; run.floor = n.f; if (has(run, "r087")) run.kakera += 12; if (has(run, "r088") && n.type === "shop") heal(run, 15); if (has(run, "r156") && n.type === "event") run.kakera += 50; return n; }
  const has = (run, id) => run.relics.includes(id);
  function heal(run, n) { const b = run.hp; run.hp = Math.min(run.maxHp, run.hp + n); return run.hp - b; }
  function addCard(run, id) {
    const d = CARD[id], egg = d && d.up && ((d.type === "atk" && has(run, "r095")) || (d.type === "skl" && has(run, "r176")) || (d.type === "pow" && has(run, "r054")));
    const c = { id, uid: run.nextUid++, up: !!egg }; run.deck.push(c);
    if (has(run, "r027")) run.kakera += 9;
    return c;
  }
  function removeCard(run, uid) { const i = run.deck.findIndex(c => c.uid === uid); if (i < 0 || run.deck.length <= 5) return false; run.deck.splice(i, 1); return true; }
  function upgradeCard(run, uid) { const c = run.deck.find(x => x.uid === uid); if (!c || c.up || !CARD[c.id].up) return false; c.up = true; return true; }
  function gainRelic(run, id) { if (!RELIC[id] || has(run, id)) return false; run.relics.push(id); if (id === "ryukku") { run.maxHp += 8; run.hp += 8; } if (id === "r079") { run.maxHp += 7; run.hp = run.maxHp; }
    if (id === "r025") for (let i = 0; i < 3; i++) gainPotion(run, rollPotion(rng(run.seed + "|nabe|" + i), run.cls));
    if (id === "r172") { const r = rng(run.seed + "|ouchi"); gainPotion(run, rollPotion(r, run.cls)); run.kakera += 50; run.maxHp += 5; run.hp += 5; addCard(run, r.pick(poolFor(run.cls || "kenshi").filter(x => x.rar === 2)).id); const up = run.deck.filter(c => !c.up && CARD[c.id] && CARD[c.id].up); if (up.length) r.pick(up).up = true; }
    const g = RELIC[id].gain || {};
    if (g.maxHp) { run.maxHp += g.maxHp; run.hp += g.maxHp; }
    if (g.kakera) run.kakera += g.kakera;
    if (g.up) { const r = rng(run.seed + "|relicup|" + id); for (let i = 0; i < g.n; i++) { const pool = run.deck.filter(c => !c.up && CARD[c.id] && CARD[c.id].up && CARD[c.id].type === g.up); if (pool.length) r.pick(pool).up = true; } }
    return true; }
  function gainKakera(run, n) { n = has(run, "saifu") ? Math.round(n * 1.25) : n; if (shOf(run) >= 4) n = Math.round(n * 3 / 4); if (has(run, "r046")) n = Math.floor(n / 2); run.kakera += n; return n; }
  function rollRelic(run, tag) {
    const pool = D.RELICS.filter(r => !has(run, r.id) && !locked(run, r.id) && (!r.cls || r.cls === (run.cls || "kenshi"))); if (!pool.length) return null;
    const r = rng(run.seed + "|relic|" + tag);
    for (let g = 0; g < 20; g++) { const rar = r.weighted([[1, 50], [2, 33], [3, 17]]), p = pool.filter(x => (x.rar || 1) === rar); if (p.length) return r.pick(p).id; }
    return r.pick(pool).id;
  }
  function rollCards(run, tag, kind, n) {
    const r = rng(run.seed + "|cards|" + tag), w = kind === "elite" ? [[1, 45], [2, 40], [3, 15]] : kind === "shop" ? [[1, 50], [2, 37], [3, 13]] : [[1, 62], [2, 32], [3, 6]], out = [];
    for (let g = 0; out.length < (n || 3) && g < 200; g++) { const rar = r.weighted(w), p = (has(run, "r128") ? D.CARDS.filter(c => c.rar >= 1 && c.rar <= 3) : poolFor(run.cls || "kenshi")).filter(x => x.rar === rar && !locked(run, x.id)); if (!p.length) continue; const c = r.pick(p); if (!out.includes(c.id)) out.push(c.id); }
    return out;
  }
  const PRICE = { 1: 35, 2: 55, 3: 85 };
  function shopStock(run, tag) {
    /* みせ：タイプの ふだ 5・きょうつう 2・おまもり 2・ほしの びん 3・ふだを へらす（12/9 品数を ふやした） */
    const rc = rng(run.seed + "|shopc|" + tag), com = rc.shuffle(D.CARDS.filter(c => c.cls === "common" && c.rar >= 1 && c.rar <= 3 && !locked(run, c.id))).slice(0, 2).map(c => c.id);
    const r1 = rollRelic(run, "shop" + tag); let r2 = rollRelic(run, "shopb" + tag); if (r2 === r1) r2 = rollRelic(run, "shopc" + tag); if (r2 === r1) r2 = null;
    const BP = { 1: 50, 2: 70, 3: 95 }, bins = []; for (let i = 0; i < 6 && bins.length < 3; i++) { const id = rollPotion(rng(run.seed + "|shopbin|" + tag + "|" + i), run.cls); if (!bins.some(x => x.id === id)) bins.push({ id, price: BP[POTION[id].rar] || 60 }); }
    const st = { cards: rollCards(run, "shop" + tag, "shop", 5).concat(com).map(id => ({ id, price: PRICE[CARD[id].rar] + (CARD[id].cls === "common" ? 10 : 0) })), relic: r1 ? { id: r1, price: 110 } : null, relic2: r2 ? { id: r2, price: 130 } : null, bins, remove: 50 };
    if (has(run, "r092")) { st.cards.concat(st.bins).forEach(c => { c.price = Math.floor(c.price / 2); }); [st.relic, st.relic2].forEach(x => { if (x) x.price = Math.floor(x.price / 2); }); st.remove = 25; }
    if (has(run, "r166")) { st.cards.concat(st.bins).forEach(c => { c.price = Math.round(c.price * 0.8); }); [st.relic, st.relic2].forEach(x => { if (x) x.price = Math.round(x.price * 0.8); }); }
    return st;
  }
  function restHeal(run) { if (has(run, "r004")) run.tea = true; return heal(run, Math.round((has(run, "r034") ? 0.5 : 1) * run.maxHp * (shOf(run) >= 5 ? 0.2 : 0.3)) + (has(run, "r134") ? 15 : 0) + (has(run, "r050") ? 3 * Math.floor(run.deck.length / 5) : 0)); }
  function eventOf(run, id) { return rng(run.seed + "|event|" + id).pick(D.EVENTS); }

  /* ---------- たたかい ---------- */
  function encounter(run, node) {
    const E = (D.ENC_SOU && D.ENC_SOU[souOf(run)]) || D.ENCOUNTERS, pool = node.type === "boss" ? E.boss : node.type === "elite" ? E.elite : node.f <= 3 ? E.easy : E.hard;
    const r = rng(run.seed + "|enc|" + node.id); let e = r.pick(pool);
    for (let g = 0; g < 8 && pool.length > 1 && e.join() === run.lastEnc; g++) e = r.pick(pool);
    run.lastEnc = e.join(); return e;
  }
  function moveOf(e) {
    const d = D.ENEMIES[e.key], first = e.phase2 ? [] : (d.first || []), ms = e.phase2 ? d.moves2 : d.moves;
    return e.mi < first.length ? first[e.mi] : ms[(e.mi - first.length) % ms.length];
  }
  function startBattle(run, node) {
    const keys = encounter(run, node), r = rng(run.seed + "|battle|" + node.id), sh = shOf(run), dm = SOU_MUL.atk[souOf(run) - 1] * (1 + (sh >= 1 ? 0.1 : 0) + (sh >= 7 ? 0.1 : 0)), hm = SOU_MUL.hp[souOf(run) - 1] * (1 + (sh >= 2 ? 0.1 : 0) + (sh >= 8 ? 0.1 : 0)) * (sh >= 9 && node.type === "boss" ? 1.2 : 1), sc = (run.easy ? 0.7 : 1) * dm;
    const b = { cls: run.cls || "kenshi", node: node.id, kind: node.type, r, sc, turn: 0, energy: 0, maxEnergy: run.easy ? 2 : 3, handSize: run.easy ? 4 : 5, block: 0,
      st: { str: has(run, "enpitsu") ? 1 : 0, weak: 0, vuln: 0, dex: 0, frail: 0, intang: 0 }, pow: {}, free: {}, cap1: {}, noBlock: 0, bombs: [], played: 0, atkPlayed: 0, discarded: 0, hpLost: 0, combo: 0, grow: {}, gGrow: {}, costD: {}, nextUid: 9000,
      stance: "none", tempStr: 0, tempDex: 0, tempThorns: 0, rage: 0, keepBlock: 0, retainAll: false, freeAtk: false, powPlayed: 0, next: { energy: 0, draw: 0, dbl: 0, wrath: 0, block: 0, kira: 0, fetch: 0, summon: 0 }, dbl: false, last: null, rebound: 0, q: [], pend: null,
      kira: 0, kiraGot: 0, forge: 0, made: 0, spent: 0, arrows: 0, quiver: 0, aim: 0, stretch: 0, stretchUsed: 0, mel: { pon: 0, don: 0, pi: 0 }, sadMade: 0, backNext: [], smug: [], nextArrowMul: 1, melDup: 0, playCap: null, pulled: 0, pokoHp: 0, pokoMax: 0, pokoAtk: 0, ethPlayed: 0, seedPlayed: 0, drawnTurn: 0, doomedTurn: false, eth: {}, keepAlways: {}, replay: {}, costUp: 0, ethFree: 0, doomPlay: 0, amp: 0, orbs: [], slots: 3, focus: 0, orbN: { L: 0, F: 0 }, mantra: 0, mantraAll: 0, noDraw: false, wave: 0, burst: 0, amplify: 0, extraTurn: false, nightmare: [], devaN: 0, collect: 0, keepOnce: {},
      draw: r.shuffle(run.deck.map(c => c.g ? { id: c.id, uid: c.uid, up: c.up, g: c.g } : { id: c.id, uid: c.uid, up: c.up })), hand: [], disc: [], exh: [], used: [], over: null,
      enemies: keys.map((key, i) => {
        const d = D.ENEMIES[key], hp = Math.max(1, Math.round((d.hp[0] + r.int(d.hp[1] - d.hp[0] + 1)) * sc / dm * hm * (d.elite && has(run, "r127") ? 0.75 : 1)));
        return { key, name: d.name, hp, max: hp, block: 0, st: { str: 0, weak: 0, vuln: has(run, "rupe") ? 1 : 0, poison: 0, thorns: 0, choke: 0, chokeNew: 0, mark: 0, mato: 0, shirushi: 0, doom: 0, stuck: 0 }, mi: d.first ? 0 : i % d.moves.length, stolen: 0, phase2: false, cnt: 0, dead: false, pw: Object.assign({}, d.pow || {}), uses: {}, malN: 0, slowN: 0, block0: d.block0 ? Math.round(d.block0 * sc) : 0 };
      }) };
    for (const e of b.enemies) { e.block = e.block0 || 0; e.st.thorns = e.pw.thorns || 0; }
    /* 「さいしょから 手ふだに」の ふだは 山ふだの いちばん 上へ */
    b.draw.sort((x, y) => (def(x).innate ? 1 : 0) - (def(y).innate ? 1 : 0));
    run.stats.battles++;
    const ev = [];
    if (has(run, "donguri")) { b.block += 8; ev.push({ t: "block", who: "p", n: 8, relic: "donguri" }); }
    Object.defineProperty(b, "run", { value: run, enumerable: false });
    b.rel = {}; run.relics.forEach(id => { b.rel[id] = true; }); b.sklPlayed = 0; b.total = 0; b.shuf = 0; b.left = 0;
    if (b.rel.r001) b.pow.vigor = 8;
    if (b.rel.r012) { const n = heal(run, 2); if (n) ev.push({ t: "heal", n, relic: "r012" }); }
    if (b.rel.r116 && node.type === "boss") { const n = heal(run, 25); if (n) ev.push({ t: "heal", n, relic: "r116" }); }
    if (b.rel.r007) for (const e of b.enemies) e.st.vuln += 1;
    if (b.rel.r163) b.stance = "calm";
    if (b.rel.r069) for (let i = 0; i < 3; i++) makeCard(b, "c331", "hand", false, ev);
    if (b.rel.r084) for (let i = 0; i < 2; i++) b.draw.splice(b.r.int(b.draw.length + 1), 0, { id: "moya", uid: b.nextUid++, up: false });
    if (b.rel.r122) for (const e of b.enemies) e.st.str += 1;
    if (b.rel.r002) gainBlock(b, 10, ev); if (b.rel.r019) b.pow.thorns = (b.pow.thorns || 0) + 3; if (b.rel.r033) b.pow.artifact = (b.pow.artifact || 0) + 1;
    if (b.rel.r040) b.focus += 1; if (b.rel.r108) b.st.dex += 1; if (b.rel.r168) b.pow.metal = (b.pow.metal || 0) + 4; if (b.rel.r183) b.st.str += 1; if (b.rel.r149 && node.type === "elite") b.st.str += 2;
    if (b.rel.r097) { b.st.str += 3; b.tempStr += 3; } if (b.rel.r132) for (const e of b.enemies) e.st.weak += 1; if (b.rel.r180) for (const e of b.enemies) e.st.poison += 4;
    if (b.rel.r008) b.next.draw += 2; if (b.rel.r136) b.next.draw += 2; if (b.rel.r078) b.next.energy += 1;
    if (b.rel.r105) channel(run, b, "P", ev); if (b.rel.r162) channel(run, b, "D", ev);
    startTurn(run, b, ev);
    if (b.cls === "mahou") channel(run, b, "L", ev);
    if (b.cls === "yumi") { b.arrows = 1; b.quiver = 1; }
    if (b.cls === "tsurugi") { const k = { id: "blade", uid: b.nextUid++, up: false, temp: true }; b.hand.push(k); ev.push({ t: "draw", uid: k.uid }); }
    if (b.rel.r104) for (let i = 0; i < 3; i++) makeCard(b, "shiv", "hand", false, ev);
    if (b.rel.r129) makeCard(b, "c331", "hand", false, ev);
    return { b, ev };
  }
  function toHand(b, c, ev) { if (b.hand.length >= 10) { b.disc.push(c); return false; } b.hand.push(c); ev.push({ t: "draw", uid: c.uid }); return true; }
  function makeCard(b, id, to, up, ev, x) {
    const c = { id, uid: b.nextUid++, up: (!!up || !!b.pow.masterReality) && !!(CARD[id] && CARD[id].up), temp: true }; if (x != null) c.x = x;
    if (to === "hand") toHand(b, c, ev); else if (to === "disc") b.disc.push(c); else if (to === "drawTop") b.draw.push(c); else b.draw.splice(b.r.int(b.draw.length + 1), 0, c);
    ev.push({ t: "make", uid: c.uid, id, to }); if (b.turn > 0) onMake(b, ev); if (id === "shonbo") onSad(b, ev);
    return c;
  }
  function drawCards(b, n, ev) {
    if (b.noDraw) return;
    for (let i = 0; i < n; i++) {
      if (!b.draw.length) { if (!b.disc.length) return; b.draw = b.r.shuffle(b.disc); b.disc = []; ev.push({ t: "reshuffle" }); if (b.rel && b.rel.r161 && ++b.shuf % 3 === 0) { b.energy += 2; ev.push({ t: "energy", n: 2 }); } if (b.rel && b.rel.r164) gainBlock(b, 6, ev); }
      const c = b.draw.pop();
      if (b.hand.length >= 10) { b.disc.push(c); continue; }
      b.hand.push(c); ev.push({ t: "draw", uid: c.uid }); b.drawnTurn = (b.drawnTurn || 0) + 1;
      if (b.pow.ethDraw && isEth(b, c)) drawCards(b, b.pow.ethDraw, ev);
      if (def(c).onDraw === "copy") makeCard(b, c.id, "hand", c.up, ev);
      const ty = def(c).type; if ((ty === "sts" || ty === "moya") && b.pow.evolve) drawCards(b, b.pow.evolve, ev);
      if ((ty === "sts" || ty === "moya" || ty === "crs") && b.pow.fireBreath && b.run) for (const t of alive(b)) hitEnemy(b.run, b, t, b.pow.fireBreath, ev);
      for (const z of [b.hand, b.draw, b.disc]) for (const k of z) { const f = def(k).onAnyDraw; if (f) { if (f.cost) b.costD[k.uid] = (b.costD[k.uid] || 0) + f.cost; if (f.grow) b.grow[k.uid] = (b.grow[k.uid] || 0) + f.grow; } }
      if (def(c).onDraw === "miracle") { b.hand.splice(b.hand.indexOf(c), 1); b.exh.push(c); ev.push({ t: "exhaust", uid: c.uid }); for (let k = 0; k < def(c).onDrawN; k++) makeCard(b, "c331", "hand", false, ev); }
      if (def(c).onDraw === "energyMinus" && b.energy > 0) { b.energy--; ev.push({ t: "energy", n: -1 }); }
    }
  }
  /* ---------- ほしだま（まほうつかい）：L かみなり / F こおり / D よる / P ひかり。わくは 3つ。いっぱいの 時に よぶと、いちばん 古い たまを はなつ ---------- */
  function orbHit(run, b, n, ev, how) {
    const al = alive(b); if (!al.length) return;
    const ts = how === "all" ? al : [how === "low" ? al.slice().sort((p, q) => p.hp - q.hp)[0] : b.r.pick(al)];
    for (const t of ts) hitEnemy(run, b, t, t.st.mato > 0 ? Math.floor(n * 1.5) : n, ev);
  }
  function orbFire(run, b, o, ev) {
    const f = b.focus;
    if (o.k === "L") orbHit(run, b, Math.max(0, 8 + f), ev, b.pow.electro ? "all" : "rand");
    else if (o.k === "F") gainBlock(b, Math.max(0, 5 + f), ev);
    else if (o.k === "D") orbHit(run, b, o.v, ev, "low");
    else { b.energy += 2; ev.push({ t: "energy", n: 2 }); }
  }
  function orbPassive(run, b, o, ev) {
    const f = b.focus;
    if (o.k === "L") orbHit(run, b, Math.max(0, 3 + f), ev, b.pow.electro ? "all" : "rand");
    else if (o.k === "F") gainBlock(b, Math.max(0, 2 + f), ev);
    else if (o.k === "D") o.v += Math.max(0, 6 + f);
    else { b.energy++; ev.push({ t: "energy", n: 1 }); }
  }
  function evoke(run, b, ev, times) { const o = b.orbs.shift(); if (!o) return null; ev.push({ t: "orb", k: o.k, fire: true }); for (let i = 0; i < (times || 1); i++) orbFire(run, b, o, ev); return o; }
  function channel(run, b, k, ev) {
    if (b.slots <= 0) return;
    if (b.orbs.length >= b.slots) evoke(run, b, ev, 1);
    b.orbs.push({ k, v: 6 }); if (b.orbN[k] != null) b.orbN[k]++; ev.push({ t: "orb", k });
  }
  function addMantra(run, b, n, ev) {
    b.mantra += n; b.mantraAll += n; ev.push({ t: "status", who: "p", k: "mantra", n });
    if (b.mantra >= 10) { b.mantra -= 10; setStance(run, b, "divine", ev); b.energy += 3; ev.push({ t: "energy", n: 3 }); }
  }
  const TURNX = { c: { uid: 0, id: "_" }, d: { target: "self" }, ok: true };
  function setStance(run, b, s, ev) {
    if (b.stance === s) return;
    const old = b.stance; b.stance = s; ev.push({ t: "stance", s });
    if (b.pow.fortress) gainBlock(b, b.pow.fortress, ev);
    if (old === "calm") { b.energy += 2; ev.push({ t: "energy", n: 2 }); }
    if (s === "wrath" && b.pow.rushdown) drawCards(b, b.pow.rushdown, ev);
    for (const c of b.disc.filter(c => def(c).onStance === "return")) { if (b.hand.length >= 10) break; b.disc.splice(b.disc.indexOf(c), 1); toHand(b, c, ev); }
  }
  function startTurn(run, b, ev) {
    b.turn++; run.stats.turns++; b.energy = b.maxEnergy + b.next.energy + (b.turn === 1 && has(run, "hane") ? 1 : 0) + (b.turn === 1 && run.tea ? 2 : 0) + (b.rel && b.rel.r067 && b.turn % 3 === 0 ? 1 : 0) + (b.rel && b.rel.r072 ? b.left || 0 : 0); if (b.turn === 1) run.tea = false; b.played = 0; b.atkPlayed = 0; b.discarded = 0;
    if (b.rel) { if (b.rel.r024 && b.turn === 3) gainBlock(b, 18, ev); if (b.rel.r070 && b.turn === 2) gainBlock(b, 14, ev); if (b.rel.r073 && b.turn % 6 === 0) b.st.intang = (b.st.intang || 0) + 1 + (b.turn > 1 ? 1 : 0); if (b.rel.r135) b.next.draw += 1; if (b.rel.r038) addMantra(run, b, 1, ev); }
    b.energy += (b.rel && b.rel.r021 ? 1 : 0) + (b.rel && b.rel.r034 ? 1 : 0) + (b.rel && b.rel.r046 ? 1 : 0) + (b.rel && b.rel.r084 ? 1 : 0) + (b.rel && b.rel.r122 ? 1 : 0) + (b.rel && b.rel.r153 ? 1 : 0) + (b.rel && b.rel.r184 ? 1 : 0) + (b.rel && b.rel.r148 && (b.kind === "elite" || b.kind === "boss") ? 1 : 0); b.typesTurn = {};
    if (b.rel && b.rel.r018) { b.st.str += 1; ev.push({ t: "status", who: "p", k: "str", n: 1 }); }
    b.dbl = b.next.dbl > 0; b.noDraw = false; b.reflect = false; b.kiraGot = 0; if (b.turn > 1 && b.st.intang > 0) b.st.intang--;
    if (b.stance === "divine") setStance(run, b, "none", ev);
    if (b.pow.energyPlus) b.energy += b.pow.energyPlus;
    if (b.pow.deva) { b.devaN += b.pow.deva; b.energy += b.devaN; }
    for (const o of b.orbs) if (o.k === "P") b.energy++;
    b.enemies.forEach(e => { e.cnt = 0; e.feed = 0; e.arrowVuln = 0; }); b.pulled = 0; b.lullDone = false; b.fluteN = 0;
    /* ゆみつかい：番の はじめに 矢が 1本も なければ、ささった 矢が 1本 もどる */
    if (b.quiver > 0 && b.arrows <= 0) { const e = alive(b).find(y => y.st.stuck > 0); if (e) { e.st.stuck--; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "pull", n: 1 }); } b.arrows = 1; }
    ev.push({ t: "turn", n: b.turn });
    if (b.pow.demon) { b.st.str += b.pow.demon; ev.push({ t: "status", who: "p", k: "str", n: b.pow.demon }); }
    if (b.next.wrath) setStance(run, b, "wrath", ev);
    drawCards(b, b.handSize + (b.pow.drawPlus || 0) + b.next.draw + b.next.wrath + (b.turn === 1 && has(run, "shiori") ? 2 : 0), ev);
    for (let i = 0; i < (b.pow.infBlades || 0); i++) makeCard(b, "shiv", "hand", false, ev);
    for (let i = 0; i < (b.pow.hymn || 0); i++) makeCard(b, "smite", "hand", false, ev);
    for (let i = 0; i < (b.pow.magnetism || 0); i++) makeCard(b, b.r.pick(poolOf("common", b.cls)).id, "hand", false, ev);
    if (b.rel && b.rel.r093) for (const e of alive(b)) hitEnemy(run, b, e, 3, ev, true);
    if (b.pow.fumes) for (const e of alive(b)) { e.st.poison += b.pow.fumes; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "poison", n: b.pow.fumes }); }
    if (b.next.block) gainBlock(b, b.next.block, ev);
    if (b.next.kira) gainKira(run, b, b.next.kira, ev); const nFetch = b.next.fetch || 0;
    if (b.cls === "otomo" && b.turn === 1) summon(run, b, 4, ev); /* おともつかい：たたかいの はじめに ポコが 4で 出て くる */
    if (b.pow.aimTurn) { b.aim = (b.aim || 0) + b.pow.aimTurn; ev.push({ t: "status", who: "p", k: "aim", n: b.pow.aimTurn }); } if (b.pow.stretchTurn) { b.stretch = (b.stretch || 0) + b.pow.stretchTurn; ev.push({ t: "status", who: "p", k: "stretch", n: b.pow.stretchTurn }); }
    for (let i = 0; i < (b.pow.sadTurn || 0); i++) makeCard(b, "shonbo", "hand", false, ev);
    for (let i = 0; i < (b.pow.sadJoy || 0); i++) { const k = b.hand.find(y => y.id === "shonbo"); if (k) { k.id = "niko"; k.up = false; ev.push({ t: "make", uid: k.uid, id: "niko", to: "hand" }); } }
    for (const k of (b.backNext || [])) toHand(b, k, ev); b.backNext = [];
    if (b.rel && b.rel.r188) { const k = b.hand.find(y => !y.up && CARD[y.id] && CARD[y.id].up); if (k) { k.up = true; ev.push({ t: "upAll" }); } }
    if (b.next.summon) summon(run, b, b.next.summon, ev); if (b.pow.doomTurn) addDoom(run, b, alive(b)[0], b.pow.doomTurn, ev); if (b.pow.ache) loseHp(run, b, b.pow.ache, ev);
    for (let i = 0; i < (b.pow.stray || 0); i++) { const k = b.draw.pop(); if (k) { if (toHand(b, k, ev)) b.eth[k.uid] = true; } }
    b.drawnTurn = 0;
    if (b.pow.kiraTurn) gainKira(run, b, b.pow.kiraTurn, ev); if (b.pow.autoForge) { b.forge += b.pow.autoForge; ev.push({ t: "status", who: "p", k: "forge", n: b.pow.autoForge }); }
    b.next = { energy: 0, draw: 0, dbl: 0, wrath: 0, block: 0, kira: 0, fetch: 0, summon: 0 };
    if (b.pow.brutality) { loseHp(run, b, b.pow.brutality, ev); drawCards(b, b.pow.brutality, ev); }
    if (b.pow.biased) { b.focus -= b.pow.biased; ev.push({ t: "status", who: "p", k: "focus", n: -b.pow.biased }); }
    if (b.pow.loop && b.orbs.length) for (let i = 0; i < b.pow.loop; i++) orbPassive(run, b, b.orbs[0], ev);
    if (b.pow.devotion) addMantra(run, b, b.pow.devotion, ev);
    if (b.collect > 0) { b.collect--; makeCard(b, "c331", "hand", true, ev); }
    for (const nm of b.nightmare) makeCard(b, nm.id, "hand", nm.up, ev); b.nightmare = [];
    /* こうげきの ふだが 1まいも のこって いない 時は、つきを 1まい わたす（たたかいが 終わらなく ならない ように） */
    if (!b.hand.concat(b.draw, b.disc).some(c => def(c).type === "atk")) makeCard(b, "tsuki", "hand", false, ev);
    /* 番の はじめに えらぶ もの（のぞく・引いて すてる・えらんで もらう） */
    const tops = [];
    if (b.pow.foresight) tops.push({ op: "scry", n: b.pow.foresight });
    if (nFetch) tops.push({ op: "choose", from: "draw", act: "toHand", n: nFetch });
    if (b.pow.royal) tops.push({ op: "draw", n: 1 }, { op: "choose", from: "hand", act: "exhaust", n: 1 });
    if (b.pow.tools) for (let i = 0; i < b.pow.tools; i++) tops.push({ op: "draw", n: 1 }, { op: "choose", from: "hand", act: "discard", n: 1 });
    if (b.pow.creative) tops.push({ op: "discover", pool: "pow" });
    if (b.pow.hello) tops.push({ op: "discover", pool: "rar1" });
    if (tops.length && b.turn > 1) { for (const o of tops) b.q.push({ o, x: TURNX, always: true }); runQ(run, b, ev); }
  }
  const alive = b => b.enemies.filter(e => !e.dead);
  const half = (n, ok, min) => ok ? n : Math.max(min, Math.floor(n / 2));
  /* ふだの いまの コスト（"X"＝のこり ぜんぶ、null＝出せない） */
  function costOf(b, c) {
    const d = def(c); if (d.cost == null || d.cost === "X") return d.cost;
    let v = d.cost + (b.costD[c.uid] || 0);
    if (b.pow.voidForm && b.played < b.pow.voidForm) return 0;
    if (d.type === "atk" && b.freeAtk) return 0;
    if (d.type === "skl" && b.pow.corruption) return 0;
    if (d.costFn === "powMinus") v -= b.powPlayed;
    if (d.costFn === "melDP" && b.mel && (b.mel.don || b.mel.pi)) v -= 2; if (d.costFn === "melMinus") v -= melK(b);
    if (d.costFn === "ethMinus") v -= b.ethPlayed || 0; if (d.costFn === "pokoAtkFree" && b.pokoAtk > 0) return 0; if (b.ethFree > 0 && isEth(b, c)) return 0; v += b.costUp || 0;
    if (d.costFn === "hpLossMinus") v -= b.hpLost; else if (d.costFn === "hpLossPlus") v += b.hpLost; else if (d.costFn === "discMinus") v -= b.discarded;
    if (b.free[c.uid]) return 0;
    if (b.cap1[c.uid] && v > 1) v = 1;
    return Math.max(0, v);
  }
  /* きらめき（ほしの かじや）：ためて つかう 2つめの ちから。番が おわっても のこる */
  function gainKira(run, b, n, ev) { if (!(n > 0)) return; b.kira += n; b.kiraGot += n; ev.push({ t: "kira", n }); if (b.pow.kiraBoom) for (const e of alive(b)) hitEnemy(run, b, e, b.pow.kiraBoom, ev, true); }
  function useKira(run, b, n, ev) { if (!(n > 0)) return; b.kira -= n; ev.push({ t: "kira", n: -n }); if (b.pow.kiraShield) gainBlock(b, b.pow.kiraShield * n, ev); if (b.pow.kiraBoom) for (const e of alive(b)) hitEnemy(run, b, e, b.pow.kiraBoom, ev, true); }
  /* ポコ（ほしの おともつかい）：おとも。じぶんの げんきを もち、たてを こえた ダメージを かわりに うける */
  const pokoOn = b => b.pokoHp > 0, isEth = (b, c) => !!(def(c).ethereal || (b.eth && b.eth[c.uid]));
  function summon(run, b, n, ev) { if (!(n > 0)) return; if (!pokoOn(b)) { b.pokoHp = 0; b.pokoMax = 0; } b.pokoHp += n; b.pokoMax += n; ev.push({ t: "poko", n }); }
  function onFall(b) { for (const z of [b.hand, b.draw, b.disc]) for (const k of z) if (def(k).lessOnFall) b.costD[k.uid] = (b.costD[k.uid] || 0) - 1; }
  function pokoHurt(run, b, n, ev) {
    n = Math.min(n, b.pokoHp); if (!(n > 0)) return; b.pokoHp -= n; ev.push({ t: "poko", n: -n });
    if (b.pokoHp <= 0) { b.pokoMax = 0; ev.push({ t: "pokoSleep" }); onFall(b); }
    if (b.pow.bond) for (const e of alive(b)) hitEnemy(run, b, e, n, ev, true);
  }
  /* かぞえ：てきの 番の おわりに、かぞえが げんき いじょうなら いなくなる */
  function addDoom(run, b, e, n, ev) {
    if (!(n > 0) || !e || e.dead) return; e.st.doom = (e.st.doom || 0) + n; b.doomedTurn = true; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "doom", n });
    if (b.pow.veil) gainBlock(b, b.pow.veil, ev); if (b.pow.sadistic) hitEnemy(run, b, e, b.pow.sadistic, ev);
  }
  function doomCheck(run, b, e, ev) { if (!e.dead && e.st.doom > 0 && e.st.doom >= e.hp) { ev.push({ t: "doomed", who: b.enemies.indexOf(e) }); hitEnemy(run, b, e, e.hp, ev, true); } }
  /* 矢・ふし・しょんぼりふだ（ほしの ゆみつかい） */
  const melK = b => b.mel ? (b.mel.pon > 0) + (b.mel.don > 0) + (b.mel.pi > 0) : 0;
  function gainMel(run, b, m, ev) {
    if (!b.mel) return; b.mel[m]++; ev.push({ t: "mel", k: m });
    if (b.pow.hum) drawCards(b, b.pow.hum, ev);
    if (m === "pon" && b.pow.ponPath) gainBlock(b, b.pow.ponPath, ev);
    if (m === "don" && b.pow.donHowl) for (const e of alive(b)) hitEnemy(run, b, e, b.pow.donHowl, ev);
    if (b.pow.lull && melK(b) === 3 && !b.lullDone) { b.lullDone = true; gainBlock(b, b.pow.lull, ev); }
    if (m === "pi" && b.pow.tune) b.q.unshift({ o: { op: "choose", from: "hand", act: "upOne", n: b.pow.tune }, x: TURNX, always: true });
    if (b.pow.flute && (b.fluteN || 0) < 3) { b.fluteN = (b.fluteN || 0) + 1; b.q.unshift({ o: { op: "havoc", keep: true }, x: TURNX, always: true }); }
  }
  function onSad(b, ev) { b.sadMade = (b.sadMade || 0) + 1; if (b.pow.sadWall) gainBlock(b, b.pow.sadWall, ev); }
  function pullArrows(run, b, es, ev) {
    let n = 0; for (const e of es) if (e && !e.dead && e.st.stuck > 0) { n += e.st.stuck; e.st.stuck = 0; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "pull", n: 1 }); }
    if (!n) return 0; b.arrows += n; if (!b.pulled && b.pow.pullEnergy) { b.energy += b.pow.pullEnergy; ev.push({ t: "energy", n: b.pow.pullEnergy }); } b.pulled = (b.pulled || 0) + 1; return n;
  }
  /* ふだを 作った（かえた）時に きく もの */
  function onMake(b, ev) { b.made = (b.made || 0) + 1; if (b.pow.genesis) { b.st.str += b.pow.genesis; ev.push({ t: "status", who: "p", k: "str", n: b.pow.genesis }); } if (b.pow.makeBlock) gainBlock(b, b.pow.makeBlock, ev); }
  function reqOk(b, c) {
    const d = def(c), others = b.hand.filter(x => x.uid !== c.uid);
    if (d.kira && b.kira < d.kira) return false;
    if (d.req === "poko") return pokoOn(b);
    if (d.req === "arrow") return b.arrows > 0;
    if (d.req === "allAtk") return others.every(x => def(x).type === "atk");
    if (d.req === "onlyAtk") return !others.some(x => def(x).type === "atk");
    if (d.req === "drawEmpty") return b.draw.length === 0;
    return true;
  }
  function canPlay(b, uid) {
    const c = b.hand.find(x => x.uid === uid); if (!c || b.over || b.pend) return false;
    const k = costOf(b, c); if (b.played >= 3 && b.hand.some(y => def(y).limit3)) return false; if (b.playCap != null && b.played >= b.playCap) return false; if (b.rel && b.rel.r184 && b.played >= 6) return false; return k != null && (k === "X" || k <= b.energy) && reqOk(b, c);
  }
  /* 出せない わけ（画面で 言う） */
  function whyNot(b, uid) {
    const c = b.hand.find(x => x.uid === uid); if (!c) return "";
    const k = costOf(b, c), d = def(c);
    if (k == null) return "この ふだは 出せないよ";
    if (b.played >= 3 && b.hand.some(y => def(y).limit3)) return "この 番は 3まいまで";
    if ((b.playCap != null && b.played >= b.playCap) || (b.rel && b.rel.r184 && b.played >= 6)) return "この 番は もう 出せないよ";
    if (d.kira && b.kira < d.kira) return "きらめきが たりないよ";
    if (!reqOk(b, c)) return d.req === "arrow" ? "矢が ないよ（ささった 矢を ぬこう）" : d.req === "poko" ? "ポコが いる 時だけ 出せるよ" : d.req === "drawEmpty" ? "山ふだが 0まいの 時だけ 出せるよ" : d.req === "allAtk" ? "手ふだが ぜんぶ こうげきの 時だけ 出せるよ" : "ほかに こうげきの ふだが ない 時だけ 出せるよ";
    return "ほしの ちからが たりないよ";
  }
  const timesOf = (b, c, o, x) => o.times === "X" ? (x != null ? x : b.energy) : o.times === "cardX" ? (c.x || 0) : o.times === "atkPlayed" ? b.atkPlayed : o.times === "sklHand" ? b.hand.filter(h => h.uid !== c.uid && def(h).type === "skl").length : o.times === "enemies" ? alive(b).length : o.times === "orbs" ? b.orbs.length : o.times === "sklPlayed" ? b.sklPlayed : o.times === "kiraGot" ? b.kiraGot : o.times === "pokoAtk1" ? 1 + (b.pokoAtk || 0) : o.times === "mel1" ? 1 + melK(b) : o.times === "melPP" ? (b.mel && (b.mel.pon || b.mel.pi) ? 2 : 1) : o.times === "X2" ? (x != null ? x : b.energy) * ((x != null ? x : b.energy) >= 4 ? 2 : 1) : (o.times || 1);
  function hitBase(run, b, c, o) {
    return Math.max(0, (o.nFn === "draw" ? b.draw.length : o.nFn === "block" ? b.block : o.nFn === "frost" ? b.orbN.F * o.n : o.nFn === "lightning" ? b.orbN.L * o.n : o.nFn === "mantra" ? o.n + b.mantraAll : o.n) + (b.grow[c.uid] || 0) + (o.gid ? b.gGrow[o.gid] || 0 : 0) + (o.perAtkDeck ? o.perAtkDeck * run.deck.filter(x => CARD[x.id] && CARD[x.id].type === "atk").length : 0) + (o.perCostDeck ? o.perCostDeck * run.deck.filter(x => CARD[x.id] && CARD[x.id].cost > 0).length : 0) + (o.perMade ? o.perMade * (b.made || 0) : 0) + (o.arrow ? (b.aim || 0) * (o.aimMul || 1) + (b.stretch || 0) : 0) + (o.perSad ? o.perSad * (b.sadMade || 0) : 0) + (o.perNamePP ? o.perNamePP * b.hand.concat(b.draw, b.disc).filter(k => (def(k).mel || []).some(m => m !== "don")).length : 0) + (o.poko ? b.pow.pokoStr || 0 : 0) + (o.addPokoMax ? b.pokoMax : 0) + (o.addPokoHp ? b.pokoHp : 0) + (o.perPokoHand ? o.perPokoHand * b.hand.filter(k => k.uid !== c.uid && (def(k).ops || []).some(p => p.poko)).length : 0) + (o.perDrawn ? o.perDrawn * (b.drawnTurn || 0) : 0) + (o.perEth ? o.perEth * (b.ethPlayed || 0) : 0) + (o.perSeed ? o.perSeed * (b.seedPlayed || 0) : 0) + (c.id === "shiv" ? b.pow.accuracy || 0 : 0) + (b.rel && b.rel.r160 && c.id === "tsuki" ? 3 : 0) + (b.rel && b.rel.r192 && def(c).type === "atk" && def(c).cost === 0 ? 4 : 0));
  }
  function atkValue(run, b, base, e, o) {
    let v = base + b.st.str * (o && o.strMul || 1) + (b.pow.vigor || 0) + (b.pow.renkama ? Math.min(5, b.combo) : 0) + (b.rel && b.rel.r133 && run.hp * 2 <= run.maxHp ? 3 : 0);
    if (b.rel && b.rel.r121 && (run.nib || 0) % 10 === 9) v *= 2;
    if (b.st.weak > 0) v = Math.floor(v * 0.75);
    if (b.stance === "wrath") v *= 2;
    if (b.stance === "divine") v *= 3;
    if (b.dbl) v *= 2;
    if (e && e.st.vuln > 0) v = b.amp > 0 || (b.rel && b.rel.r118) ? v * 2 : Math.floor(v * 1.5);
    if (e && e.st.stuck > 0 && b.pow.jagged) v = b.pow.jagged >= 2 ? v * 2 : Math.floor(v * 1.5);
    return Math.max(0, v);
  }
  function gainBlock(b, n, ev) {
    if (!(n > 0)) return; b.block += n; ev.push({ t: "block", who: "p", n });
    if (b.wave) for (const t of alive(b)) { t.st.weak += b.wave; ev.push({ t: "status", who: b.enemies.indexOf(t), k: "weak", n: b.wave }); }
    if (b.pow.juggernaut && b.run) { const e = b.r.pick(alive(b)); if (e) hitEnemy(b.run, b, e, b.pow.juggernaut, ev); }
  }
  /* てきの しかけで ダメージが かわる：とんで いる（半分）・のろのろ（ふだ 1まいごとに +1）・すりぬけ（1に なる） */
  function foeAdj(e, v) { const p = e.pw; if (!p) return v; if (p.fly > 0) v = Math.floor(v / 2); if (p.slow) v += e.slowN || 0; if (e.intangNow && v > 1) v = 1; return v; }
  function pDebuff(b, k, n, ev) { if (k === "weak" && b.rel.r058) return; if (k === "frail" && b.rel.r179) return; if (b.pow.artifact > 0) { b.pow.artifact--; ev.push({ t: "status", who: "p", k: "artifactUse", n: 1 }); return; } b.st[k] += n; ev.push({ t: "status", who: "p", k, n }); }
  function onFoeHit(run, b, e, n, ev) {
    const i = b.enemies.indexOf(e), p = e.pw, d = D.ENEMIES[e.key];
    if (p.fly > 0 && --p.fly === 0) { e.stun = true; ev.push({ t: "status", who: i, k: "flyDown", n: 1 }); }
    if (n > 0 && p.curl) { e.block += p.curl; ev.push({ t: "block", who: i, n: p.curl }); p.curl = 0; }
    if (n > 0 && p.mal) { const v = p.mal + e.malN++; e.block += v; ev.push({ t: "block", who: i, n: v }); }
    if (n > 0 && p.plated > 0) p.plated--;
    if (p.angry) { e.st.str += p.angry; ev.push({ t: "status", who: i, k: "str", n: p.angry }); }
    if (n > 0 && p.shift && !e.phase2) { e.shiftN = (e.shiftN || 0) + n; if (e.shiftN >= p.shift) { e.phase2 = true; e.mi = 0; e.shiftN = 0; p.shift += 10; const v = Math.round((d.shiftBlock || 20) * b.sc); e.block += v; ev.push({ t: "phase2", who: i, shift: true }); ev.push({ t: "block", who: i, n: v }); } }
  }
  function onFoeDie(run, b, e, ev) {
    const p = e.pw || {};
    if (p.spore) pDebuff(b, "vuln", p.spore, ev);
    if (p.link && alive(b).some(y => y.pw && y.pw.link)) e.reviveIn = 2;
    if (!p.minion && alive(b).length && alive(b).every(y => y.pw && y.pw.minion)) for (const y of alive(b)) { y.hp = 0; y.dead = true; y.block = 0; ev.push({ t: "die", who: b.enemies.indexOf(y) }); }
  }
  function hitEnemy(run, b, e, dmg, ev, raw) {
    if (e.dead) return 0;
    if (!raw) dmg = foeAdj(e, dmg);
    const blocked = raw ? 0 : Math.min(e.block, dmg), dealt = Math.min(e.hp, dmg - blocked); e.block -= blocked; e.hp -= dmg - blocked;
    ev.push({ t: "hit", who: b.enemies.indexOf(e), n: dmg - blocked, blocked, vuln: !raw && e.st.vuln > 0 });
    if (blocked > 0 && e.block === 0 && e.hp > 0 && b.rel && b.rel.r066) { e.st.vuln += 2; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "vuln", n: 2 }); }
    if (!raw && e.st.thorns > 0) hurtPlayer(run, b, e.st.thorns, ev, true);
    if (!raw && e.st.mark > 0) gainBlock(b, e.st.mark, ev);
    if (!raw && e.pw && e.hp > 0) onFoeHit(run, b, e, dmg - blocked, ev);
    if (e.hp <= 0 && e.pw && e.pw.rebirth) { e.pw.rebirth = 0; e.pw.curious = 0; e.hp = e.max; e.phase2 = true; e.mi = 0; Object.assign(e.st, { weak: 0, vuln: 0, poison: 0, doom: 0 }); ev.push({ t: "phase2", who: b.enemies.indexOf(e) }); ev.push({ t: "eheal", who: b.enemies.indexOf(e), n: e.max }); return dealt; }
    if (e.hp <= 0) { e.hp = 0; e.dead = true; e.block = 0; ev.push({ t: "die", who: b.enemies.indexOf(e) }); onFall(b); onFoeDie(run, b, e, ev); if (e.st.poison > 0 && b.rel && b.rel.r167) { const y = alive(b).sort((p, q) => q.hp - p.hp)[0]; if (y) { y.st.poison += e.st.poison; ev.push({ t: "status", who: b.enemies.indexOf(y), k: "poison", n: e.st.poison }); } } if (e.st.stuck > 0) { b.arrows += e.st.stuck; e.st.stuck = 0; } for (const s of (b.smug || [])) { const k = run.deck.find(y => y.uid === s.uid); if (k) k.g = (k.g || 0) + s.n; } if (e.st.corpse) { e.st.corpse = 0; for (const y of alive(b)) hitEnemy(run, b, y, Math.floor(e.max / 2), ev, true); } if (b.rel && b.rel.r063 && alive(b).length) { b.energy++; ev.push({ t: "energy", n: 1 }); drawCards(b, 1, ev); } if (e.stolen) { run.kakera += e.stolen; ev.push({ t: "kakera", n: e.stolen }); e.stolen = 0; } }
    else { const d = D.ENEMIES[e.key]; if (d.moves2 && !e.phase2 && !(d.pow && d.pow.shift) && e.hp <= e.max / 2) { e.phase2 = true; e.mi = 0; ev.push({ t: "phase2", who: b.enemies.indexOf(e) }); } }
    return dealt;
  }
  function hurtPlayer(run, b, dmg, ev, raw) {
    const blocked = raw ? 0 : Math.min(b.block, dmg); b.block -= blocked; let n = dmg - blocked;
    if (!raw && n > 0 && pokoOn(b)) { const a = Math.min(n, b.pokoHp); pokoHurt(run, b, a, ev); n -= a; }
    if (n > 0 && b.rel && b.rel.r178) n--;
    if (n > 1 && b.st.intang > 0) n = 1;
    if (n > 1 && n <= 5 && b.rel && b.rel.r174) n = 1;
    if (n > 0 && b.pow.buffer > 0) { b.pow.buffer--; n = 0; ev.push({ t: "status", who: "p", k: "bufferUse", n: 1 }); }
    if (n > 0 && b.rel && b.rel.r052 && !b.helix) { b.helix = true; n = 0; ev.push({ t: "relic", id: "r052" }); }
    run.hp = Math.max(0, run.hp - n);
    if (n > 0) { b.hpLost++; if (b.rel && run.hp > 0) { if (b.rel.r138) drawCards(b, 1, ev); if (b.rel.r143) b.next.block += 3; if (b.rel.r026 && !b.puzzle) { b.puzzle = true; drawCards(b, 3, ev); } } }
    ev.push({ t: "hurt", n, blocked });
    if (n > 0 && b.pow.static && run.hp > 0) for (let i = 0; i < b.pow.static; i++) channel(run, b, "L", ev);
  }
  /* ふだの こうかで じぶんの げんきが へる */
  function loseHp(run, b, n, ev) {
    if (b.rel && b.rel.r178) n = Math.max(0, n - 1);
    if (n > 1 && b.st.intang > 0) n = 1;
    run.hp = Math.max(0, run.hp - n); b.hpLost++; ev.push({ t: "hurt", n, blocked: 0, self: true });
    if (b.pow.rupture) { b.st.str += b.pow.rupture; ev.push({ t: "status", who: "p", k: "str", n: b.pow.rupture }); }
  }
  function discardCard(b, c, ev) { const i = b.hand.indexOf(c); if (i < 0) return; b.hand.splice(i, 1); b.disc.push(c); b.discarded++; ev.push({ t: "discard", uid: c.uid }); if (b.discarded === 1 && b.turn > 0 && b.rel && b.rel.r071) { b.energy++; ev.push({ t: "energy", n: 1 }); } if (b.rel && b.run && b.turn > 0) { if (b.rel.r175) gainBlock(b, 3, ev); if (b.rel.r170 && alive(b).length) hitEnemy(b.run, b, b.r.pick(alive(b)), 3, ev, true); }
    const dd = def(c).onDisc; if (dd) { if (dd.draw) drawCards(b, dd.draw, ev); if (dd.energy) { b.energy += dd.energy; ev.push({ t: "energy", n: dd.energy }); } } }
  /* この ふだを、この てき（e。いなければ てきの ぶんを 入れない）に 出した 時の 1かいの ダメージ。ふだに 書く 数（n）と くらべて 見せる */
  function previewDmg(run, b, c, e) {
    const d = def(c), o = d.ops.find(x => x.op === "dmg"); if (!o) return null;
    return { n: o.n, val: e ? foeAdj(e, atkValue(run, b, hitBase(run, b, c, o), e, o)) : atkValue(run, b, hitBase(run, b, c, o), e, o), times: timesOf(b, c, o), vuln: !!(e && e.st.vuln > 0) };
  }
  const COND = {
    vuln: (b, x) => { const e = b.enemies[x.target]; return !!e && e.st.vuln > 0; },
    weak: (b, x) => { const e = b.enemies[x.target]; return !!e && e.st.weak > 0; },
    intentAtk: (b, x) => { const e = b.enemies[x.target]; return !!e && !e.dead && ["atk", "steal"].includes(moveOf(e).k); },
    lastSkl: (b, x) => x.last === "skl", lastAtk: (b, x) => x.last === "atk",
    poison: (b, x) => { const e = b.enemies[x.target]; return !!e && e.st.poison > 0; },
    noAtkHand: b => !b.hand.some(k => def(k).type === "atk"),
    stuck: (b, x) => { const e = b.enemies[x.target]; return !!e && e.st.stuck > 0; }, hasArrow: b => b.arrows > 0,
    discarded: b => b.discarded > 0, wrath: b => b.stance === "wrath", calm: b => b.stance === "calm", noBlock: b => b.block === 0, playedLt: (b, x, o) => b.played < o.n,
  };
  /* こうかを 1つ うごかす。えらぶ ものが ある 時は "wait" を 返して、えらぶのを まつ */
  function run1(run, b, x, o, ev) {
    const c = x.c, d = x.d, ok = x.ok, h = (n, min) => half(n, ok, min == null ? 1 : min);
    const tgt = to => { to = to || d.target; return to === "all" ? alive(b) : to === "rand" ? [b.r.pick(alive(b))].filter(Boolean) : to === "one" ? [b.enemies[x.target]].filter(e => e && !e.dead) : []; };
    const front = ops => { b.q.unshift(...ops.map(p => ({ o: p, x, always: true }))); };
    if (o.op === "dmg") {
      if (o.poko && !pokoOn(b)) return;
      if (o.arrow && !(b.arrows > 0)) return;
      let total = 0, killed = false; const times = timesOf(b, c, o, x.x), base = h(hitBase(run, b, c, o)), dbl0 = o.dbl ? hitBase(run, b, c, o) : 0, aMul = o.arrow ? (b.pow.arrowDbl ? 2 : 1) * (b.nextArrowMul || 1) : 1, aTgt = o.arrow ? tgt(o.to)[0] : null;
      if (o.arrow) { b.stretchUsed = (b.stretchUsed || 0) + (b.stretch || 0); b.stretch = 0; b.nextArrowMul = 1; }
      for (let k = 0; k < times; k++) for (const e of tgt(o.to)) {
        let val = o.nFn === "doom" ? atkValue(run, b, h(e.st.doom || 0), e, o) : o.fixed ? base : atkValue(run, b, base, e, o);
        if (b.pow.aim1 && d.type === "atk" && b.atkPlayed === 0) val += Math.floor(val / 2) + (b.pow.aim1 >= 2 ? Math.floor(val / 4) : 0);
        if (o.arrow) { val *= aMul; if (e.arrowVuln) val = e.arrowVuln >= 2 ? val * 2 : Math.floor(val * 1.5); }
        if (o.stuckMul && e.st.stuck > 0) val *= o.stuckMul;
        const dealt = hitEnemy(run, b, e, val * (o.mul || 1), ev); total += dealt; if (e.dead) killed = true;
        if (o.stretchDealt && dealt > 0) { b.stretch = (b.stretch || 0) + dealt; ev.push({ t: "status", who: "p", k: "stretch", n: dealt }); }
        if (o.splash && dealt > 0) for (const y of alive(b)) if (y !== e) hitEnemy(run, b, y, dealt, ev);
        if (dealt > 0 && (o.doomDealt || (b.pow.doomForm && d.type === "atk"))) addDoom(run, b, e, dealt, ev);
        if (o.poko && e.feed) summon(run, b, e.feed, ev);
        if (b.pow.gaze && !e.dead && d.type === "atk") { e.st.str -= b.pow.gaze; e.tmpStr = (e.tmpStr || 0) + b.pow.gaze; }
        else if (dealt > 0 && b.pow.envenom) { e.st.poison += b.pow.envenom; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "poison", n: b.pow.envenom }); }
      }
      if (o.healUnblocked && total > 0) { const n = heal(run, total); if (n) ev.push({ t: "heal", n }); }
      if (o.blockUnblocked) gainBlock(b, total, ev);
      if (o.grow) b.grow[c.uid] = (b.grow[c.uid] || 0) + o.grow;
      if (o.dbl) b.grow[c.uid] = (b.grow[c.uid] || 0) + dbl0; if (o.poko) b.pokoAtk = (b.pokoAtk || 0) + 1;
      if (o.arrow && times > 0) {
        b.arrows--;
        if (aTgt && !aTgt.dead) { aTgt.st.stuck = (aTgt.st.stuck || 0) + 1; ev.push({ t: "status", who: b.enemies.indexOf(aTgt), k: "stuck", n: 1 }); if (b.pow.arrowBoom) for (const y of alive(b)) hitEnemy(run, b, y, b.pow.arrowBoom, ev); }
        else b.arrows++;
        for (const y of b.disc.filter(y => def(y).backOnArrow)) { if (b.hand.length >= 10) break; b.disc.splice(b.disc.indexOf(y), 1); toHand(b, y, ev); }
      }
      if (o.ggrow) b.gGrow[o.gid] = (b.gGrow[o.gid] || 0) + o.ggrow;
      if (killed && o.onKill) front(o.onKill);
    }
    else if (o.op === "block") {
      if (b.noBlock > 0) ev.push({ t: "noBlock" });
      else {
        const base = (o.nFn === "disc" ? b.disc.length + (o.add || 0) : o.n) + (o.useGrow ? b.grow[c.uid] || 0 : 0) + (o.perm ? c.g || 0 : 0);
        const times = o.times === "X" ? (x.x || 0) : o.times === "hand" ? b.hand.length : o.times === "mel1" ? 1 + melK(b) : 1;
        for (let k = 0; k < times; k++) { const v = Math.max(0, h(base) + b.st.dex); gainBlock(b, b.st.frail > 0 ? Math.floor(v * 3 / 4) : v, ev); }
        if (o.grow) b.grow[c.uid] = (b.grow[c.uid] || 0) + o.grow;
        if (o.perm) { c.g = (c.g || 0) + o.perm; const k = run.deck.find(y => y.uid === c.uid); if (k) k.g = c.g; }
      }
    }
    else if (o.op === "dblBlock") gainBlock(b, b.block, ev);
    else if (o.op === "keepBlock") b.keepBlock = Math.max(b.keepBlock, 1);
    else if (o.op === "tempThorns") { b.pow.thorns = (b.pow.thorns || 0) + h(o.n); b.tempThorns += h(o.n); ev.push({ t: "status", who: "p", k: "thorns", n: h(o.n) }); }
    else if (o.op === "rage") { b.rage += h(o.n); ev.push({ t: "status", who: "p", k: "rage", n: h(o.n) }); }
    else if (o.op === "retainAll") b.retainAll = true;
    else if (o.op === "kira") gainKira(run, b, h(o.n), ev);
    else if (o.op === "aim") { const n = (h(o.n) + (o.useG ? c.g || 0 : 0)) * (o.timesX ? (x.x || 0) : 1); if (n > 0) { b.aim = (b.aim || 0) + n; ev.push({ t: "status", who: "p", k: "aim", n }); } }
    else if (o.op === "smug") { b.smug = b.smug || []; b.smug.push({ uid: c.uid, n: o.n }); }
    else if (o.op === "stretch") { const n = h(o.n); b.stretch = (b.stretch || 0) + n; ev.push({ t: "status", who: "p", k: "stretch", n }); }
    else if (o.op === "stretchBack") { const n = b.stretchUsed || 0; b.stretchUsed = 0; if (n) { b.stretch = (b.stretch || 0) + n; ev.push({ t: "status", who: "p", k: "stretch", n }); } }
    else if (o.op === "pull") { if (pullArrows(run, b, d.target === "one" ? [b.enemies[x.target]] : alive(b), ev) && o.then && o.then.length) front(o.then); }
    else if (o.op === "arrowVuln") { for (const e of tgt(o.to)) e.arrowVuln = Math.max(e.arrowVuln || 0, o.n); }
    else if (o.op === "nextArrow") b.nextArrowMul = Math.max(b.nextArrowMul || 1, o.n);
    else if (o.op === "quiver") { b.quiver = (b.quiver || 0) + 1; b.arrows = (b.arrows || 0) + 1; ev.push({ t: "status", who: "p", k: "quiver", n: 1 }); }
    else if (o.op === "sadTo") { for (let i = 0; i < o.n; i++) { const k = b.hand.find(y => y.id === "shonbo"); if (!k) break; k.id = o.id === "self" ? c.id : o.id; k.up = o.id === "self" ? !!c.up : false; k.temp = true; ev.push({ t: "make", uid: k.uid, id: k.id, to: "hand" }); } }
    else if (o.op === "sadPurge") { const list = b.hand.filter(k => k.id === "shonbo"); for (const k of list) { b.hand.splice(b.hand.indexOf(k), 1); b.exh.push(k); ev.push({ t: "exhaust", uid: k.uid }); onExhaust(run, b, ev, k); } drawCards(b, list.length, ev); }
    else if (o.op === "ifMel") { if (b.mel && o.k.some(m => b.mel[m] > 0)) front(o.then); }
    else if (o.op === "drawMel") drawCards(b, melK(b), ev);
    else if (o.op === "melDup") b.melDup = (b.melDup || 0) + o.n;
    else if (o.op === "playCap") b.playCap = b.played + 2;
    else if (o.op === "topPick") {
      if (b.draw.length < o.n && b.disc.length) { b.draw = b.r.shuffle(b.disc).concat(b.draw); b.disc = []; ev.push({ t: "reshuffle" }); }
      const cards = b.draw.slice(-o.n).reverse(); if (!cards.length) return;
      b.pend = { from: "new", act: "topPick", n: 1, opts: cards.map(k => k.uid), cards, rep: 1 }; ev.push({ t: "choose" }); return "wait";
    }
    else if (o.op === "summon") summon(run, b, h(o.n) * (o.timesX ? (x.x || 0) : 1), ev);
    else if (o.op === "pokoHeal") { if (pokoOn(b)) { const n = Math.min(o.n, b.pokoMax - b.pokoHp); if (n > 0) { b.pokoHp += n; ev.push({ t: "poko", n }); } } }
    else if (o.op === "pokoBig") { if (pokoOn(b)) front([{ op: "dmg", n: o.n, to: "all" }, { op: "block", n: o.n }, { op: "pokoSleep" }]); }
    else if (o.op === "pokoSleep") pokoHurt(run, b, b.pokoHp, ev);
    else if (o.op === "pokoGuard") { if (pokoOn(b)) { const v = b.pokoMax * o.mul; pokoHurt(run, b, b.pokoHp, ev); gainBlock(b, v, ev); } }
    else if (o.op === "doom") { for (const e of tgt(o.to)) addDoom(run, b, e, h(o.n) + (o.per10 ? o.per10 * Math.floor((e.st.doom || 0) / 10) : 0), ev); }
    else if (o.op === "doomCheck") { for (const e of alive(b)) doomCheck(run, b, e, ev); }
    else if (o.op === "doomBlock") front(Array.from({ length: b.doomedTurn ? 3 : 1 }, () => ({ op: "block", n: o.n })));
    else if (o.op === "doomPlay") b.doomPlay = (b.doomPlay || 0) + o.n;
    else if (o.op === "eLose") { for (const e of tgt(o.to)) hitEnemy(run, b, e, o.n, ev, true); }
    else if (o.op === "feed") { for (const e of tgt(o.to)) e.feed = (e.feed || 0) + o.n; }
    else if (o.op === "amp") b.amp = Math.max(b.amp || 0, o.n + 1);
    else if (o.op === "costUp") b.costUp = (b.costUp || 0) + o.n;
    else if (o.op === "ethFree") b.ethFree = (b.ethFree || 0) + 1;
    else if (o.op === "selfStr") { b.st.str += o.n; ev.push({ t: "status", who: "p", k: "str", n: o.n }); }
    else if (o.op === "spread") { const s = b.enemies[x.target]; if (s) for (const e of alive(b)) if (e !== s) { for (const k of ["weak", "vuln", "poison"]) if (s.st[k] > 0) { e.st[k] += s.st[k]; ev.push({ t: "status", who: b.enemies.indexOf(e), k, n: s.st[k] }); } if (s.st.doom > 0) addDoom(run, b, e, s.st.doom, ev); } }
    else if (o.op === "kiraAll") { x.x = b.kira; useKira(run, b, b.kira, ev); }
    else if (o.op === "forge") { const n = o.n * (o.perAtk ? 1 + b.atkPlayed : 1); b.forge += n; ev.push({ t: "status", who: "p", k: "forge", n }); }
    else if (o.op === "blade") { const p = { op: "dmg", n: o.n + b.forge, mul: b.bladeDbl ? 2 : 1 }; if (b.pow.bladeAll) p.to = "all"; front(b.pow.bladeTwice ? [p, p] : [p]); if (b.pow.parry) gainBlock(b, b.pow.parry, ev); }
    else if (o.op === "flag") b[o.k] = true;
    else if (o.op === "eStr") { for (const e of tgt(o.to)) { e.st.str -= o.n; if (o.temp) e.tmpStr = (e.tmpStr || 0) + o.n; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "strDown", n: o.n }); } }
    else if (o.op === "fillHand") { while (b.hand.length < 10) makeCard(b, o.id, "hand", false, ev); }
    else if (o.op === "fetchBlade") { for (const z of ["draw", "disc", "exh"]) { const i = b[z].findIndex(k => k.id === "blade"); if (i >= 0) { toHand(b, b[z].splice(i, 1)[0], ev); break; } } }
    else if (o.op === "freeAtk") b.freeAtk = true;
    else if (o.op === "exhaustNonAtk") { const list = b.hand.filter(k => def(k).type !== "atk"); for (const k of list) { b.hand.splice(b.hand.indexOf(k), 1); b.exh.push(k); ev.push({ t: "exhaust", uid: k.uid }); onExhaust(run, b, ev, k); if (!o.plain) gainBlock(b, h(o.n) + b.st.dex, ev); } }
    else if (o.op === "exhaustRand") { const list = b.hand.filter(k => k.uid !== c.uid); if (list.length) { const k = b.r.pick(list); b.hand.splice(b.hand.indexOf(k), 1); b.exh.push(k); ev.push({ t: "exhaust", uid: k.uid }); onExhaust(run, b, ev, k); } }
    else if (o.op === "fiend") { const list = b.hand.filter(k => k.uid !== c.uid); for (const k of list) { b.hand.splice(b.hand.indexOf(k), 1); b.exh.push(k); ev.push({ t: "exhaust", uid: k.uid }); onExhaust(run, b, ev, k); } front([{ op: "dmg", n: o.n, times: list.length }].filter(() => list.length)); }
    else if (o.op === "havoc") {
      if (!b.draw.length && b.disc.length) { b.draw = b.r.shuffle(b.disc); b.disc = []; ev.push({ t: "reshuffle" }); }
      const k = b.draw.pop(); if (k) { const d2 = def(k), al = alive(b), x2 = { c: k, d: d2, target: b.enemies.indexOf(b.r.pick(al)), ok: x.ok, x: 0, last: b.last };
        ev.push({ t: "make", uid: k.uid, id: k.id, to: "play" }); if (o.keep && !d2.exhaust && d2.type !== "pow") b.disc.push(k); else b.exh.push(k); if (d2.cost != null) b.q.unshift(...(d2.ops || []).map(p => ({ o: p, x: x2, always: true }))); if (!(o.keep && !d2.exhaust && d2.type !== "pow")) onExhaust(run, b, ev, k); } }
    else if (o.op === "draw") drawCards(b, h(o.n, 0), ev);
    else if (o.op === "energy") { const n = h(o.n, 0); if (n) { b.energy += n; ev.push({ t: "energy", n }); } }
    else if (o.op === "heal") { const n = heal(run, o.frac ? Math.floor(run.maxHp / o.frac) : h(o.n)); ev.push({ t: "heal", n }); }
    else if (o.op === "tempDex") { b.st.dex += o.n; b.tempDex += o.n; ev.push({ t: "status", who: "p", k: "dex", n: o.n }); }
    else if (o.op === "upHand") { for (const y of b.hand) if (CARD[y.id] && CARD[y.id].up) y.up = true; ev.push({ t: "upAll" }); }
    else if (o.op === "gainPotion") { const id = gainPotion(run, rollPotion(b.r, b.cls)); if (id) ev.push({ t: "potion", id }); }
    else if (o.op === "loseHp") loseHp(run, b, o.n, ev);
    else if (o.op === "maxHp") { run.maxHp += o.n; run.hp += o.n; ev.push({ t: "maxHp", n: o.n }); }
    else if (o.op === "str") { const n = h(o.n); b.st.str += n; ev.push({ t: "status", who: "p", k: "str", n }); }
    else if (o.op === "tempStr") { const n = h(o.n); b.st.str += n; b.tempStr += n; ev.push({ t: "status", who: "p", k: "str", n }); }
    else if (o.op === "limit") { if (b.st.str > 0) { ev.push({ t: "status", who: "p", k: "str", n: b.st.str }); b.st.str *= 2; } }
    else if (o.op === "st") {
      const n = (o.n === "X" ? (x.x || 0) + (o.add || 0) : h(o.n)) + (o.k === "poison" && b.rel && b.rel.r152 ? 1 : 0);
      if (n > 0) for (const e of tgt(o.to)) {
        if (o.k === "strDown") e.st.str -= n; else e.st[o.k === "choke" ? "chokeNew" : o.k] += n;
        if (o.k === "vuln" && b.rel && b.rel.r028) e.st.weak += 1;
        ev.push({ t: "status", who: b.enemies.indexOf(e), k: o.k, n });
        if (b.pow.sadistic) hitEnemy(run, b, e, b.pow.sadistic, ev);
      }
    }
    /* てきの こうげきを この 番だけ へらす */
    else if (o.op === "eTempStr") { const n = h(o.n); for (const e of tgt(o.to)) { e.st.str -= n; e.tmpStr = (e.tmpStr || 0) + n; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "strDown", n }); } }
    else if (o.op === "mulSt") { for (const e of tgt(o.to)) if (e.st[o.k] > 0) { const add = e.st[o.k] * (o.m - 1); e.st[o.k] += add; ev.push({ t: "status", who: b.enemies.indexOf(e), k: o.k, n: add }); } }
    else if (o.op === "dex") { const n = h(o.n); b.st.dex += n; ev.push({ t: "status", who: "p", k: "dex", n }); }
    else if (o.op === "maxEnergy") { b.maxEnergy = Math.max(0, b.maxEnergy + o.n); ev.push({ t: "status", who: "p", k: "maxEnergy", n: o.n }); }
    else if (o.op === "kakera") { const n = gainKakera(run, o.n); ev.push({ t: "kakera", n }); }
    else if (o.op === "upAll") { for (const z of ["draw", "hand", "disc"]) for (const y of b[z]) if (CARD[y.id] && CARD[y.id].up) y.up = true; ev.push({ t: "upAll" }); }
    else if (o.op === "shuffleBack") { if (b.disc.length) { b.draw = b.r.shuffle(b.draw.concat(b.disc)); b.disc = []; ev.push({ t: "reshuffle" }); } }
    else if (o.op === "freeRand") { const pool = b.hand.filter(k => costOf(b, k) > 0); if (pool.length) { const k = b.r.pick(pool); b.free[k.uid] = "battle"; ev.push({ t: "free", uid: k.uid }); } }
    else if (o.op === "cap1") { for (const k of b.hand) if (b.cap1[k.uid] !== "battle") b.cap1[k.uid] = o.scope; ev.push({ t: "free" }); }
    else if (o.op === "noBlock") b.noBlock = o.n;
    else if (o.op === "bomb") { b.bombs.push({ t: 3, n: h(o.n) }); ev.push({ t: "status", who: "p", k: "bomb", n: 3 }); }
    else if (o.op === "makeRand") {
      const n = o.n === "X" ? (x.x || 0) : h(o.n), pool = poolOf(o.pool, b.cls);
      for (let i = 0; i < n && pool.length; i++) { const k = makeCard(b, b.r.pick(pool).id, o.to, !!o.up, ev); if (o.free) b.free[k.uid] = o.free; }
    }
    /* 山ふだの 上から、その しゅるいの ふだを n まい 手ふだへ */
    else if (o.op === "fetch") { let n = h(o.n); for (let i = b.draw.length - 1; i >= 0 && n > 0; i--) if (def(b.draw[i]).type === o.type) { toHand(b, b.draw.splice(i, 1)[0], ev); n--; } }
    /* 3まいから 1まい えらんで 手ふだへ */
    else if (o.op === "discover") {
      const pool = poolOf(o.pool, b.cls), ids = []; for (let g = 0; ids.length < 3 && g < 200; g++) { const id = b.r.pick(pool).id; if (!ids.includes(id)) ids.push(id); }
      const cards = ids.map(id => ({ id, uid: b.nextUid++, up: !!b.pow.masterReality && !!CARD[id].up, temp: true }));
      b.pend = { from: "new", act: "gain", n: 1, opts: cards.map(k => k.uid), cards, free: o.free || null, rep: 1 }; ev.push({ t: "choose" }); return "wait";
    }
    else if (o.op === "wish") { const cards = o.ids.map(id => ({ id, uid: b.nextUid++, up: !!c.up, temp: true })); b.pend = { from: "new", act: "wish", n: 1, opts: cards.map(k => k.uid), cards, rep: 1 }; ev.push({ t: "choose" }); return "wait"; }
    else if (o.op === "intang") { b.st.intang = (b.st.intang || 0) + o.n; ev.push({ t: "status", who: "p", k: "intang", n: o.n }); }
    else if (o.op === "corpse") { for (const e of tgt(o.to)) { e.st.corpse = 1; ev.push({ t: "status", who: b.enemies.indexOf(e), k: "corpse", n: 1 }); } }
    /* 山ふだの 上を n まい のぞいて、いらない ふだを すてる */
    else if (o.op === "scry") {
      for (const k of b.disc.filter(k => def(k).onScry === "return")) { if (b.hand.length >= 10) break; b.disc.splice(b.disc.indexOf(k), 1); toHand(b, k, ev); }
      if (b.pow.nirvana) gainBlock(b, b.pow.nirvana, ev);
      const cards = b.draw.slice(-(h(o.n) + (b.rel && b.rel.r061 ? 2 : 0))).reverse(); if (!cards.length) return;
      b.pend = { from: "draw", act: "scry", n: 1, opts: cards.map(k => k.uid), cards, opt: true, rep: cards.length }; ev.push({ t: "choose" }); return "wait";
    }
    else if (o.op === "pow") { const n = h(o.n); b.pow[o.k] = (b.pow[o.k] || 0) + n; ev.push({ t: "status", who: "p", k: o.k, n }); }
    else if (o.op === "next") { b.next[o.k] += o.k === "dbl" ? 1 : h(o.n); ev.push({ t: "status", who: "p", k: "next_" + o.k, n: o.n }); }
    else if (o.op === "make") { for (let i = 0; i < (o.n === "X" ? (x.x || 0) : h(o.n)); i++) makeCard(b, o.id === "self" ? c.id : o.id, o.to, o.id === "self" ? c.up : !!o.up, ev, o.x ? (x.x || 0) + (o.xAdd || 0) : undefined); }
    else if (o.op === "stance") setStance(run, b, o.s, ev);
    else if (o.op === "orb") { const n = o.n === "X" ? (x.x || 0) + (o.add || 0) : o.n === "enemies" ? alive(b).length : o.n === "slots" ? b.slots : (o.n || 1); for (let i = 0; i < n; i++) channel(run, b, o.k === "R" ? b.r.pick(["L", "F", "D", "P"]) : o.k, ev); }
    else if (o.op === "evoke") {
      if (o.all) { const n = b.orbs.length; if (o.fire) while (b.orbs.length) evoke(run, b, ev, 1); else { b.orbs = []; ev.push({ t: "orb" }); } if (n) { b.energy += n; ev.push({ t: "energy", n }); drawCards(b, n, ev); } }
      else { const n = o.n === "X" ? (x.x || 0) + (o.add || 0) : (o.n || 1), got = evoke(run, b, ev, n); if (got && o.re) channel(run, b, got.k, ev); }
    }
    else if (o.op === "orbPassive") { for (const y of b.orbs) if (y.k === o.k) orbPassive(run, b, y, ev); ev.push({ t: "orb" }); }
    else if (o.op === "focus") { b.focus += o.n; ev.push({ t: "status", who: "p", k: "focus", n: o.n }); }
    else if (o.op === "slots") { b.slots = Math.max(0, b.slots + o.n); while (b.orbs.length > b.slots) b.orbs.pop(); ev.push({ t: "orb" }); }
    else if (o.op === "noDraw") b.noDraw = true;
    else if (o.op === "freeHand") { for (const k of b.hand) b.free[k.uid] = "turn"; }
    else if (o.op === "gamble") { const list = b.hand.slice(); list.forEach(k => discardCard(b, k, ev)); drawCards(b, list.length, ev); }
    else if (o.op === "drawIf") { const n0 = b.hand.length; drawCards(b, 1, ev); const k = b.hand[b.hand.length - 1]; if (b.hand.length > n0 && k && def(k).type === o.type) front([{ op: "block", n: o.n }]); }
    else if (o.op === "drawTo") { if (b.hand.length < o.n) drawCards(b, o.n - b.hand.length, ev); }
    else if (o.op === "energyPer") { const n = Math.floor(b.draw.length / o.div); if (n) { b.energy += n; ev.push({ t: "energy", n }); } }
    else if (o.op === "fetch0") { for (const k of b.disc.filter(k => def(k).cost === 0)) { if (b.hand.length >= 10) break; b.disc.splice(b.disc.indexOf(k), 1); toHand(b, k, ev); } }
    else if (o.op === "drawOrbTypes") drawCards(b, new Set(b.orbs.map(y => y.k)).size, ev);
    else if (o.op === "dblEnergy") { const n = b.energy; b.energy += n; ev.push({ t: "energy", n }); }
    else if (o.op === "reboot") { const all = b.hand.filter(k => k.uid !== c.uid).concat(b.disc); b.hand = b.hand.filter(k => k.uid === c.uid); b.disc = []; b.draw = b.r.shuffle(b.draw.concat(all)); ev.push({ t: "discardHand" }, { t: "reshuffle" }); drawCards(b, o.n, ev); }
    else if (o.op === "scrape") { const n0 = b.hand.length; drawCards(b, o.n, ev); for (const k of b.hand.slice(n0)) if (def(k).cost !== 0) discardCard(b, k, ev); }
    else if (o.op === "selfSt") { b.st[o.k] += o.n; ev.push({ t: "status", who: "p", k: o.k, n: o.n }); }
    else if (o.op === "mantra") addMantra(run, b, h(o.n), ev);
    else if (o.op === "pressure") { for (const t of tgt("one")) { t.st.shirushi += h(o.n); ev.push({ t: "status", who: b.enemies.indexOf(t), k: "shirushi", n: h(o.n) }); } for (const t of alive(b)) if (t.st.shirushi > 0) hitEnemy(run, b, t, t.st.shirushi, ev, true); }
    else if (o.op === "extraTurn") b.extraTurn = true;
    else if (o.op === "wave") b.wave += o.n;
    else if (o.op === "nextX") { b.next[o.k] += (x.x || 0) + (o.add || 0); }
    else if (o.op === "burst") b.burst += o.n;
    else if (o.op === "dupNext") b.dupNext = (b.dupNext || 0) + o.n;
    else if (o.op === "amplify") b.amplify += o.n;
    else if (o.op === "collect") b.collect += (x.x || 0) + (o.add || 0);
    else if (o.op === "strip") { for (const e of tgt(o.to)) if (e.block) { e.block = 0; ev.push({ t: "strip", who: b.enemies.indexOf(e) }); } }
    else if (o.op === "killIf") { for (const e of tgt(o.to)) { if (e.hp <= h(o.n)) hitEnemy(run, b, e, e.hp, ev, true); else ev.push({ t: "miss", who: b.enemies.indexOf(e) }); } }
    else if (o.op === "if") front(COND[o.c](b, x, o) ? o.then : (o.else || []));
    else if (o.op === "upDeck") { const pool = run.deck.filter(k => !k.up && CARD[k.id] && CARD[k.id].up); if (pool.length) { const k = b.r.pick(pool); k.up = true; for (const z of ["draw", "hand", "disc", "exh", "used"]) for (const y of b[z]) if (y.uid === k.uid) y.up = true; ev.push({ t: "upDeck", uid: k.uid, id: k.id }); } }
    else if (o.op === "costSelf") b.costD[c.uid] = (b.costD[c.uid] || 0) + o.n;
    else if (o.op === "rebound") x.setRebound = true;
    else if (o.op === "endTurn") x.endTurn = true;
    else if (o.op === "discardAll") {
      const list = b.hand.filter(k => !(o.keep && def(k).type === o.keep)); list.forEach(k => discardCard(b, k, ev));
      if (o.makePer) for (let i = 0; i < list.length; i++) makeCard(b, o.makePer, "hand", !!o.upPer, ev);
    }
    else if (o.op === "choose") {
      const cards = (o.from === "hand" ? b.hand : o.from === "draw" ? b.draw : o.from === "exh" ? b.exh.filter(k => def(k).type !== "moya") : b.disc).filter(k => (!o.type || def(k).type === o.type) && (!o.types || o.types.includes(def(k).type)) && (!o.cls || def(k).cls === o.cls) && (!o.has || def(k)[o.has]) && (!o.mels || (def(k).mel || []).some(m => o.mels.includes(m))) && !(o.from === "hand" && k.uid === c.uid)), opts = cards.map(k => k.uid);
      if (!opts.length) return;
      if (!o.opt && opts.length <= o.n) return applyChoice(run, b, { from: o.from, act: o.act, copies: o.copies || 1, id: o.id, up: !!o.up }, opts, ev);
      b.pend = { id: o.id, up: !!o.up, copies: o.copies || 1, from: o.from, act: o.act, n: o.n, opts, cards: cards.slice(), opt: !!o.opt, rep: o.rep || 1, free: o.free || null }; ev.push({ t: "choose" }); return "wait";
    }
  }
  function applyChoice(run, b, p, uids, ev) {
    for (const uid of uids) {
      if (p.act === "discard") { const c = b.hand.find(k => k.uid === uid); if (c) discardCard(b, c, ev); }
      else if (p.act === "discardDraw") { const c = b.hand.find(k => k.uid === uid); if (c) { discardCard(b, c, ev); drawCards(b, 1, ev); } }
      else if (p.act === "top") { const z = p.from === "hand" ? b.hand : b.disc, i = z.findIndex(k => k.uid === uid); if (i >= 0) { b.draw.push(z.splice(i, 1)[0]); ev.push({ t: "toTop", uid }); } }
      else if (p.act === "exhaust") { const i = b.hand.findIndex(k => k.uid === uid); if (i >= 0) { const k = b.hand.splice(i, 1)[0]; b.exh.push(k); ev.push({ t: "exhaust", uid }); onExhaust(run, b, ev, k); } }
      else if (p.act === "topPick") { for (const k of p.cards) { const i = b.draw.indexOf(k); if (i < 0) continue; b.draw.splice(i, 1); if (k.uid === uid) toHand(b, k, ev); else { b.disc.push(k); ev.push({ t: "discard", uid: k.uid }); } } }
      else if (p.act === "once") { const i = b.hand.findIndex(k => k.uid === uid); if (i >= 0) { const k = b.hand.splice(i, 1)[0], d2 = def(k), x2 = { c: k, d: d2, target: b.enemies.indexOf(alive(b)[0]), ok: true, x: b.energy, last: b.last };
        ev.push({ t: "make", uid: k.uid, id: k.id, to: "play" }); if (d2.type === "pow") b.used.push(k); else if (d2.exhaust) { b.exh.push(k); onExhaust(run, b, ev, k); } else b.disc.push(k); b.q.unshift(...(d2.ops || []).map(o2 => ({ o: o2, x: x2, always: true }))); for (const m of (d2.mel || [])) gainMel(run, b, m, ev); } }
      else if (p.act === "eth") b.eth[uid] = true;
      else if (p.act === "keepAlways") b.keepAlways[uid] = true;
      else if (p.act === "replay") { b.replay[uid] = true; b.costD[uid] = (b.costD[uid] || 0) + 1; }
      else if (p.act === "exhaustDraw") { const i = b.draw.findIndex(k => k.uid === uid); if (i >= 0) { const k = b.draw.splice(i, 1)[0]; b.exh.push(k); ev.push({ t: "exhaust", uid }); onExhaust(run, b, ev, k); } }
      else if (p.act === "upOne") { const k = (p.from === "disc" ? b.disc : b.hand).find(y => y.uid === uid); if (k && CARD[k.id] && CARD[k.id].up) { k.up = true; ev.push({ t: "upAll" }); } }
      else if (p.act === "copy") { const k = b.hand.find(y => y.uid === uid); if (k) for (let i = 0; i < (p.copies || 1); i++) makeCard(b, k.id, "hand", k.up, ev); }
      else if (p.act === "toHand") { const z = p.from === "draw" ? b.draw : p.from === "exh" ? b.exh : b.disc, i = z.findIndex(k => k.uid === uid); if (i >= 0) { toHand(b, z.splice(i, 1)[0], ev); if (p.free) b.free[uid] = p.free; } }
      else if (p.act === "bottomFree") { const i = b.hand.findIndex(k => k.uid === uid); if (i >= 0) { b.draw.unshift(b.hand.splice(i, 1)[0]); b.free[uid] = "once"; ev.push({ t: "toTop", uid }); } }
      else if (p.act === "nightmare") { const k = b.hand.find(y => y.uid === uid); if (k) for (let i = 0; i < 3; i++) b.nightmare.push({ id: k.id, up: k.up }); }
      else if (p.act === "recycle") { const i = b.hand.findIndex(k => k.uid === uid); if (i >= 0) { const k = b.hand[i], n = costOf(b, k); b.hand.splice(i, 1); b.exh.push(k); ev.push({ t: "exhaust", uid }); onExhaust(run, b, ev, k); const g = n === "X" ? b.energy : (n || 0); if (g) { b.energy += g; ev.push({ t: "energy", n: g }); } } }
      else if (p.act === "topFree") { const i = b.hand.findIndex(k => k.uid === uid); if (i >= 0) { b.draw.push(b.hand.splice(i, 1)[0]); b.free[uid] = "once"; ev.push({ t: "toTop", uid }); } }
      else if (p.act === "toHandRetain") { const i = b.disc.findIndex(k => k.uid === uid); if (i >= 0) { toHand(b, b.disc.splice(i, 1)[0], ev); b.keepOnce[uid] = true; } }
      else if (p.act === "keep") b.keepOnce[uid] = true;
      else if (p.act === "morph") { const k = (p.from === "draw" ? b.draw : b.hand).find(y => y.uid === uid); if (k) { k.id = p.id; k.up = !!p.up; k.temp = true; delete b.costD[uid]; delete b.grow[uid]; ev.push({ t: "make", uid, id: p.id, to: p.from }); onMake(b, ev); } }
      else if (p.act === "thrice") { const i = b.hand.findIndex(k => k.uid === uid); if (i >= 0) { const k = b.hand.splice(i, 1)[0], d2 = def(k), x2 = { c: k, d: d2, target: b.enemies.indexOf(alive(b)[0]), ok: true, x: b.energy, last: b.last };
        ev.push({ t: "make", uid: k.uid, id: k.id, to: "play" }); if (d2.exhaust) { b.exh.push(k); onExhaust(run, b, ev, k); } else b.disc.push(k); const ops = d2.ops || []; b.q.unshift(...ops.concat(ops, ops).map(o2 => ({ o: o2, x: x2, always: true }))); } }
      else if (p.act === "twice") { const i = b.draw.findIndex(k => k.uid === uid); if (i >= 0) { const k = b.draw.splice(i, 1)[0], d2 = def(k), al = alive(b), x2 = { c: k, d: d2, target: b.enemies.indexOf(al[0]), ok: true, x: b.energy, last: b.last };
        ev.push({ t: "make", uid: k.uid, id: k.id, to: "play" }); b.exh.push(k); if (d2.cost != null) b.q.unshift(...(d2.ops || []).concat(d2.ops || []).map(o2 => ({ o: o2, x: x2, always: true }))); onExhaust(run, b, ev, k); } }
      else if (p.act === "wish") { const k = p.cards.find(y => y.uid === uid); if (k) b.q.unshift(...def(k).ops.map(o2 => ({ o: o2, x: { c: k, d: def(k), target: 0, ok: true, x: 0, last: b.last }, always: true }))); }
      else if (p.act === "scry") { const i = b.draw.findIndex(k => k.uid === uid); if (i >= 0) { b.disc.push(b.draw.splice(i, 1)[0]); ev.push({ t: "discard", uid }); } }
      else if (p.act === "gain") { const k = p.cards.find(y => y.uid === uid); if (k) { toHand(b, k, ev); ev.push({ t: "make", uid, id: k.id, to: "hand" }); if (p.free) b.free[uid] = p.free; } }
    }
  }
  function runQ(run, b, ev) {
    while (b.q.length) {
      const it = b.q.shift();
      if (it.end) { endPlay(run, b, it.x, ev); continue; }
      if (it.fin) { finish(run, b, ev, false); continue; }
      if (!alive(b).length || run.hp <= 0) continue;
      if (run1(run, b, it.x, it.o, ev) === "wait") return ev;
    }
    return ev;
  }
  /* えらぶ 画面で えらんだ ふだを わたして、つづきを うごかす */
  function choose(run, b, uids) {
    const ev = [], p = b.pend; if (!p) return ev;
    uids = uids.filter(u => p.opts.includes(u)).slice(0, p.n); if (!p.opt && uids.length < Math.min(p.n, p.opts.length)) uids = p.opts.slice(0, p.n);
    b.pend = null; applyChoice(run, b, p, uids, ev);
    if (p.endTurn) { b.keepAsked = true; return ev.concat(endTurn(run, b)); }
    /* 「何まいでも」「3まいまで」：えらんだ 時は のこりから もう 1回 えらべる（えらばなければ おわり） */
    const rest = p.opts.filter(u => !uids.includes(u));
    if (uids.length && p.rep > 1 && rest.length) { b.pend = Object.assign({}, p, { opts: rest, cards: p.cards.filter(k => rest.includes(k.uid)), rep: p.rep - 1 }); ev.push({ t: "choose" }); return ev; }
    return runQ(run, b, ev);
  }

  /* ふだを 出す。ok＝問題に せいかいしたか。target＝てきの 番号（one の時）。返すのは 画面で じゅんに 見せる できごとの ならび。
     とちゅうで えらぶ ものが ある 時は b.pend が 入る → 画面で えらんで choose() を よぶ */
  function play(run, b, uid, target, ok) {
    const i = b.hand.findIndex(x => x.uid === uid), ev = [];
    if (i < 0 || !canPlay(b, uid)) return ev;
    const c = b.hand[i], d = def(c), k = costOf(b, c), xv = k === "X" ? b.energy + (b.rel && b.rel.r030 ? 2 : 0) : c.x;
    if (d.target === "one" && !(b.enemies[target] && !b.enemies[target].dead)) { const a = alive(b)[0]; target = b.enemies.indexOf(a); }
    b.hand.splice(i, 1); b.energy -= k === "X" ? b.energy : k;
    if (d.kira) useKira(run, b, d.kira, ev);
    if (isEth(b, c)) { if (b.ethFree > 0) b.ethFree--; b.ethPlayed = (b.ethPlayed || 0) + 1; if (b.pow.ethBlock) gainBlock(b, b.pow.ethBlock, ev); }
    if (typeof k === "number" && k >= 2) { if (b.pow.dance) gainBlock(b, b.pow.dance, ev); for (const y of b.disc.filter(y => def(y).backOnBig)) { if (b.hand.length >= 10) break; b.disc.splice(b.disc.indexOf(y), 1); toHand(b, y, ev); } }
    if (b.doomPlay > 0 && d.type !== "moya") addDoom(run, b, d.target === "one" ? b.enemies[target] : alive(b)[0], b.doomPlay, ev);
    if (c.id === "tane") { b.seedPlayed = (b.seedPlayed || 0) + 1; if (b.pow.seedPoko) summon(run, b, b.pow.seedPoko, ev); if (b.pow.seedWatch && alive(b)[0]) hitEnemy(run, b, alive(b)[0], b.pow.seedWatch, ev, true); }
    if (b.free[uid] === "once") delete b.free[uid];
    if (typeof k === "number" && k > 0 && b.pow.spin) { b.spent += k; while (b.spent >= 4) { b.spent -= 4; b.energy += b.pow.spin; } }
    if (ok) { b.combo++; run.stats.ok++; run.stats.best = Math.max(run.stats.best, b.combo); } else { b.combo = 0; run.stats.ng++; }
    ev.push({ t: "play", uid, ok, combo: b.combo });
    if (d.type === "moya") {
      if (ok) {
        b.exh.push(c); ev.push({ t: "moyaGone", uid });
        if (b.pow.moyabarai) gainBlock(b, b.pow.moyabarai, ev);
        if (has(run, "keshigomu")) { const hl = heal(run, 2); if (hl) ev.push({ t: "heal", n: hl, relic: "keshigomu" }); }
        gainBlock(b, 5, ev); drawCards(b, 1, ev);
      } else b.disc.push(c);
      return finish(run, b, ev, ok);
    }
    const x = { c, d, target, ok, x: xv, last: b.last };
    let reps = 1; if (d.type === "atk" && b.pow.doubleTap > 0) { reps = 2; b.pow.doubleTap--; }
    if (d.type === "skl" && b.burst > 0) { reps = 2; b.burst--; }
    if (reps === 1 && b.dupNext > 0) { reps = 2; b.dupNext--; }
    if (d.type === "pow" && b.amplify > 0) { reps = 2; b.amplify--; }
    if (b.pow.echo && b.played < b.pow.echo) reps = Math.max(reps, 2);
    if (b.replay && b.replay[uid]) reps = Math.max(reps, 2);
    if (d.mel && b.melDup > 0 && d.mel.some(m => m !== "pi")) { reps = Math.max(reps, 2); b.melDup--; }
    for (const m of (d.mel || [])) gainMel(run, b, m, ev);
    for (let r = 0; r < reps; r++) for (const o of d.ops) b.q.push({ o, x });
    b.q.push({ end: true, x });
    return runQ(run, b, ev);
  }
  /* ---------- ほしの びん：3つまで 持てる。たたかいの 中で、問題なしで すぐ つかえる（1回で なくなる） ---------- */
  const POTION = {}; D.POTIONS.forEach(p => { POTION[p.id] = p; });
  const potionsOf = run => run.potions || (run.potions = []);
  function rollPotion(r, cls) { const rar = r.weighted([[1, 65], [2, 25], [3, 10]]); return r.pick(D.POTIONS.filter(p => p.rar === rar && (!p.cls || p.cls === (cls || "kenshi")))).id; }
  function gainPotion(run, id) { const ps = potionsOf(run); if (!POTION[id] || ps.length >= (has(run, "r153") ? 2 : 3)) return null; ps.push(id); return id; }
  function dropPotion(run, i) { potionsOf(run).splice(i, 1); }
  function usePotion(run, b, i, target) {
    const ps = potionsOf(run), d = POTION[ps[i]], ev = []; if (!d || !b || b.over || b.pend || b.q.length) return ev;
    if (d.target === "one" && !(b.enemies[target] && !b.enemies[target].dead)) target = b.enemies.indexOf(alive(b)[0]);
    ps.splice(i, 1); ev.push({ t: "potionUse", id: d.id });
    if (has(run, "r177")) { const n = heal(run, 5); if (n) ev.push({ t: "heal", n, relic: "r177" }); }
    const x = { c: { id: "_bin", uid: -1 }, d: { target: d.target, ops: d.ops, type: "bin" }, target, ok: true, last: b.last };
    for (let i = 0; i < (has(run, "r141") ? 2 : 1); i++) for (const o of d.ops) b.q.push({ o, x }); b.q.push({ fin: true });
    return runQ(run, b, ev);
  }

  /* ふだが きえた 時に きく おまもり */
  function onExhaust(run, b, ev, c) {
    if (b.over) return;
    if (b.pow.feelNoPain) gainBlock(b, b.pow.feelNoPain, ev);
    if (b.pow.darkEmbrace) drawCards(b, b.pow.darkEmbrace, ev);
    if (c && def(c) && def(c).onExh) { b.energy += def(c).onExh; ev.push({ t: "energy", n: def(c).onExh }); }
    if (!b.rel) return;
    if (b.rel.r029) for (const e of alive(b)) hitEnemy(run, b, e, 3, ev, true);
    if (b.rel.r041) makeCard(b, b.r.pick(poolFor(b.cls)).id, "hand", false, ev);
  }
  /* ふだを 出し おわった あと：ふだの 行き先・もやカード・出すたびに きく もの */
  function endPlay(run, b, x, ev) {
    const c = x.c, d = x.d, uid = c.uid;
    if (d.type === "pow") b.used.push(c);
    else if (d.becomes && b.hand.length < 10) { c.id = d.becomes; c.up = false; c.temp = true; b.hand.push(c); ev.push({ t: "make", uid, id: c.id, to: "hand" }); if (c.id === "shonbo") onSad(b, ev); }
    else if (d.returnNext) { (b.backNext = b.backNext || []).push(c); }
    else if (d.exhaust || (d.type === "skl" && b.pow.corruption)) { b.exh.push(c); ev.push({ t: "exhaust", uid }); onExhaust(run, b, ev, c); }
    else if (b.rebound > 0) { b.rebound--; b.draw.push(c); ev.push({ t: "toTop", uid }); }
    else if (d.dest === "draw") b.draw.splice(b.r.int(b.draw.length + 1), 0, c);
    else if (d.dest === "top") { b.draw.push(c); ev.push({ t: "toTop", uid }); }
    else if (d.backHand && b.hand.length < 10) { b.hand.push(c); ev.push({ t: "draw", uid }); }
    else b.disc.push(c);
    if (x.setRebound) b.rebound++;
    if (!x.ok) { const m = { id: "moya", uid: b.nextUid++, up: false, from: uid }; b.disc.push(m); ev.push({ t: "moyaAdd", uid: m.uid, from: uid }); }
    b.played++; b.last = d.type;
    if (b.rel) {
      if (b.rel.r185 && b.played === 3) { b.energy++; ev.push({ t: "energy", n: 1 }); }
      if (b.rel.r096 && d.type === "pow") { const k = b.hand.filter(y => typeof costOf(b, y) === "number" && costOf(b, y) > 0).sort((p, q) => costOf(b, q) - costOf(b, p))[0]; if (k) b.free[k.uid] = "turn"; }
      if (b.rel.r111 && ["atk", "skl", "pow"].includes(d.type)) { b.typesTurn = b.typesTurn || {}; b.typesTurn[d.type] = 1; if (Object.keys(b.typesTurn).length === 3 && (b.st.weak || b.st.vuln || b.st.frail)) { b.st.weak = 0; b.st.vuln = 0; b.st.frail = 0; ev.push({ t: "relic", id: "r111" }); } }
    }
    if (b.soliloquy) { b.st.str++; b.tempStr++; }
    if (d.type === "skl" && (b.sklPlayed + 1) % 3 === 0) for (const k of b.disc.filter(y => def(y).back3skl)) { if (b.hand.length >= 10) break; b.disc.splice(b.disc.indexOf(k), 1); toHand(b, k, ev); }
    if (b.pow.panache && b.played % 5 === 0) for (const e of alive(b)) hitEnemy(run, b, e, b.pow.panache, ev);
    for (const k of b.hand) if (def(k).onOther === "loseHp") loseHp(run, b, 1, ev);
    b.total++;
    if (b.pow.afterImage) gainBlock(b, b.pow.afterImage, ev);
    if (d.type === "pow") { b.powPlayed++; if (b.pow.heatsinks) drawCards(b, b.pow.heatsinks, ev); for (let i = 0; i < (b.pow.storm || 0); i++) channel(run, b, "L", ev); }
    if (d.type === "atk" && b.rage) gainBlock(b, b.rage, ev);
    if (d.type === "atk" && b.freeAtk && !x.setFreeAtk) b.freeAtk = false;
    if (d.type === "atk") {
      b.atkPlayed++; b.pow.vigor = 0; run.nib = (run.nib || 0) + 1;
      if (b.rel.r045) { b.st.dex++; b.tempDex++; }
      if (b.atkPlayed % 3 === 0) {
        if (b.rel.r077) { b.st.dex++; ev.push({ t: "status", who: "p", k: "dex", n: 1 }); }
        if (b.rel.r146) { b.st.str++; ev.push({ t: "status", who: "p", k: "str", n: 1 }); }
        if (b.rel.r113) gainBlock(b, 4, ev);
      }
      if (b.rel.r106 && (run.nun = (run.nun || 0) + 1) % 10 === 0) { b.energy++; ev.push({ t: "energy", n: 1 }); }
    }
    if (d.type === "skl" && ++b.sklPlayed % 3 === 0 && b.rel.r080) for (const e of alive(b)) hitEnemy(run, b, e, 5, ev, true);
    if (d.type === "pow" && b.rel.r009) { const n = heal(run, 2); if (n) ev.push({ t: "heal", n, relic: "r009" }); }
    if (b.rel.r074 && b.total % 10 === 0) drawCards(b, 1, ev);
    if (b.rel.r182 && !b.hand.length && alive(b).length) drawCards(b, 1, ev);
    for (const e of alive(b)) {
      if (b.pow.thousand) hitEnemy(run, b, e, b.pow.thousand, ev);
      if (e.st.choke > 0 && !e.dead) hitEnemy(run, b, e, e.st.choke, ev, true);
      e.st.choke += e.st.chokeNew; e.st.chokeNew = 0;
      if (!e.dead && e.pw) { const i = b.enemies.indexOf(e); if (e.pw.slow) e.slowN++; const up = (e.pw.enrage && d.type === "skl" ? e.pw.enrage : 0) + (e.pw.curious && d.type === "pow" ? e.pw.curious : 0); if (up) { e.st.str += up; ev.push({ t: "status", who: i, k: "str", n: up }); } }
      const ed = D.ENEMIES[e.key]; if (!e.dead && ed.count && ++e.cnt === ed.count) { const n = Math.round(ed.countBlock * b.sc); e.block += n; ev.push({ t: "block", who: b.enemies.indexOf(e), n, count: true }); }
    }
    finish(run, b, ev, x.ok);
    if (x.endTurn && !b.over) ev.push(...endTurn(run, b));
  }
  function finish(run, b, ev, ok) {
    if (b.over) return ev;
    if (ok && b.combo > 0 && b.combo % 3 === 0 && has(run, "suzu") && alive(b).length) { ev.push({ t: "relic", id: "suzu" }); drawCards(b, 1, ev); }
    if (run.hp <= 0 && potionsOf(run).includes("b19")) { potionsOf(run).splice(potionsOf(run).indexOf("b19"), 1); run.hp = Math.floor(run.maxHp / 3); ev.push({ t: "potionUse", id: "b19" }); ev.push({ t: "heal", n: run.hp }); }
    if (run.hp <= 0 && has(run, "r081") && !run.tail) { run.tail = true; run.hp = Math.floor(run.maxHp / 2); ev.push({ t: "relic", id: "r081" }); ev.push({ t: "heal", n: run.hp }); }
    if (run.hp <= 0) { b.over = "lose"; run.over = "lose"; b.q = []; b.pend = null; ev.push({ t: "lose" }); }
    else if (!alive(b).length) { b.over = "win"; b.q = []; b.pend = null; ev.push({ t: "win" }); }
    return ev;
  }
  function endTurn(run, b) {
    const ev = []; if (b.over || b.pend) return ev;
    if (b.pow.wellLaid && !b.keepAsked) { const cards = b.hand.filter(k => !def(k).retain && !def(k).ethereal && !b.keepOnce[k.uid]); if (cards.length) { b.pend = { from: "hand", act: "keep", n: b.pow.wellLaid, opts: cards.map(k => k.uid), cards, opt: true, rep: 1, endTurn: true }; ev.push({ t: "choose" }); return ev; } }
    b.keepAsked = false;
    if (b.pow.metal) gainBlock(b, b.pow.metal, ev);
    if (b.rel.r032 && b.hand.length) gainBlock(b, b.hand.length, ev); if (b.rel.r112 && b.block === 0) gainBlock(b, 6, ev);
    if (b.pow.combust) { loseHp(run, b, 1, ev); for (const t of alive(b)) hitEnemy(run, b, t, b.pow.combust, ev); }
    if (b.pow.likeWater && b.stance === "calm") gainBlock(b, b.pow.likeWater, ev);
    for (const o of b.orbs.slice()) if (o.k !== "P") orbPassive(run, b, o, ev);
    if (!alive(b).length) { b.over = "win"; ev.push({ t: "win" }); return ev; }
    b.wave = 0; b.burst = 0; b.amplify = 0; b.dupNext = 0; b.soliloquy = false; b.bladeDbl = false; b.costUp = 0; b.doomPlay = 0; b.aim = 0; b.playCap = null; b.melDup = 0; b.smug = []; b.nextArrowMul = 1;
    if (b.pow.dot && b.played >= 5) b.next.draw += b.pow.dot;
    if (b.pow.regen > 0) { const n = heal(run, b.pow.regen); if (n) ev.push({ t: "heal", n }); b.pow.regen--; } const skip = b.extraTurn; b.extraTurn = false;
    b.left = b.energy; b.sklPlayed = 0;
    if (b.rel.r005 && b.atkPlayed === 0) b.next.energy += 1;
    if (b.rel.r123 && b.played <= 3) b.next.draw += 3;
    if (b.rel.r157 && b.turn === 7) for (const e of alive(b)) hitEnemy(run, b, e, 52, ev, true);
    /* 手ふだ：「その番だけ」は きえる、「とっておける」は のこる、ほかは すて山へ */
    const keep = [], endFx = [], handN = b.hand.length;
    for (const c of b.hand) {
      const d = def(c);
      if (d.onEnd) endFx.push(d.onEnd);
      if (d.onEnd && d.onEnd.copyTop) b.draw.push({ id: c.id, uid: b.nextUid++, up: false, temp: true });
      if (isEth(b, c)) { b.exh.push(c); ev.push({ t: "exhaust", uid: c.uid }); onExhaust(run, b, ev, c); }
      else if (d.retain || b.retainAll || b.rel.r140 || b.keepOnce[c.uid] || (b.keepAlways && b.keepAlways[c.uid])) { keep.push(c); delete b.keepOnce[c.uid]; if (d.onRetain) { if (d.onRetain.cost) b.costD[c.uid] = (b.costD[c.uid] || 0) + d.onRetain.cost; if (d.onRetain.grow) b.grow[c.uid] = (b.grow[c.uid] || 0) + d.onRetain.grow; } if (b.pow.establishment) b.costD[c.uid] = (b.costD[c.uid] || 0) - b.pow.establishment; }
      else b.disc.push(c);
    }
    b.hand = keep; ev.push({ t: "discardHand" });
    if (b.tempStr) { b.st.str -= b.tempStr; b.tempStr = 0; }
    if (b.tempDex) { b.st.dex -= b.tempDex; b.tempDex = 0; }
    b.rage = 0; b.retainAll = false;
    b.dbl = false; b.rebound = 0;
    if (b.st.weak > 0) b.st.weak--; if (b.st.vuln > 0) b.st.vuln--; if (b.st.frail > 0) b.st.frail--;
    if (b.pow.wraith) { b.st.dex -= b.pow.wraith; ev.push({ t: "status", who: "p", k: "dex", n: -b.pow.wraith }); }
    for (const u in b.free) if (b.free[u] === "turn") delete b.free[u];
    for (const u in b.cap1) if (b.cap1[u] === "turn") delete b.cap1[u];
    if (b.noBlock > 0) b.noBlock--;
    for (let i = 0; i < (b.pow.study || 0); i++) makeCard(b, "c321", "draw", false, ev);
    for (const f of endFx) { const n = f.loseHp || (f.loseHpHand ? handN : 0); if (n) { run.hp = Math.max(0, run.hp - n); ev.push({ t: "hurt", n, blocked: 0, self: true }); } }
    if (b.pow.omega) for (const e of alive(b)) hitEnemy(run, b, e, b.pow.omega, ev);
    for (const bm of b.bombs) if (--bm.t === 0) for (const e of alive(b)) hitEnemy(run, b, e, bm.n, ev);
    b.bombs = b.bombs.filter(bm => bm.t > 0);
    const debuff = (k, n) => { if (k === "weak" && b.rel.r058) return; if (k === "frail" && b.rel.r179) return; if (b.pow.artifact > 0) { b.pow.artifact--; ev.push({ t: "status", who: "p", k: "artifactUse", n: 1 }); return; } b.st[k] += n; ev.push({ t: "status", who: "p", k, n }); };
    for (const f of endFx) { if (f.weak) debuff("weak", f.weak); if (f.frail) debuff("frail", f.frail); }
    for (const e of b.enemies) {
      if (e.dead && e.reviveIn && run.hp > 0 && !skip && alive(b).length) { if (--e.reviveIn === 0) { e.dead = false; e.hp = Math.ceil(e.max / 2); e.block = 0; e.mi = 0; ev.push({ t: "revive", who: b.enemies.indexOf(e), n: e.hp }); } continue; }
      if (e.dead || run.hp <= 0 || skip) continue;
      const idx = b.enemies.indexOf(e), ed0 = D.ENEMIES[e.key], pw = e.pw || {}; if (!pw.barricade) e.block = 0; e.st.thorns = pw.thorns || 0; e.st.choke = 0; e.st.chokeNew = 0; e.malN = 0; e.slowN = 0;
      if (pw.shift && e.phase2 && e.mi >= ed0.moves2.length) { e.phase2 = false; e.mi = 0; }
      if (e.st.poison > 0) { hitEnemy(run, b, e, e.st.poison, ev, true); e.st.poison--; if (e.dead) continue; }
      e.uses = e.uses || {};
      const stunned = !!e.stun, m = stunned ? { k: "stun" } : moveOf(e), s = n => Math.max(1, Math.round(n * b.sc)), uk = m.label || m.k, used = e.uses[uk] || 0;
      const junk = j => { for (let q = 0; q < (j.n || 1); q++) makeCard(b, j.id, j.to === "draw" ? "draw" : "disc", false, ev); };
      ev.push({ t: "enemyAct", who: idx, k: m.k === "boom" ? "atk" : m.k, n: m.n || m.atk || 0, times: m.times || 1, label: m.label || "", thorns: m.thorns || 0, all: !!m.all });
      const strike = (n, times) => { for (let k = 0; k < (times || 1) && run.hp > 0 && !e.dead; k++) { const bb = b.block; hurtPlayer(run, b, enemyDmg(b, e, s(n)), ev); if (b.reflect && bb > b.block) hitEnemy(run, b, e, bb - b.block, ev, true); if (b.pow.thorns) hitEnemy(run, b, e, b.pow.thorns, ev, true); } };
      if (m.k === "atk" || m.k === "boom") { const hp0 = run.hp; strike(m.n + (m.inc || 0) * used, (m.times || 1) + (m.grow || 0) * used); const lost = hp0 - run.hp;
        if (m.suck && lost > 0 && !e.dead) { const h = Math.min(e.max - e.hp, lost); e.hp += h; if (h) ev.push({ t: "eheal", who: idx, n: h }); }
        if (m.wound && lost > 0) junk({ id: "c355", n: m.wound, to: "disc" });
        if (m.k === "boom" && !e.dead) { e.hp = 0; e.dead = true; e.block = 0; ev.push({ t: "die", who: idx }); onFoeDie(run, b, e, ev); } }
      if (m.k === "frail") debuff("frail", m.n);
      if (m.k === "junk") junk(m);
      if (m.k === "buff") for (const y of alive(b)) { y.st.str += m.n; ev.push({ t: "status", who: b.enemies.indexOf(y), k: "str", n: m.n }); }
      if (m.k === "heal") for (const y of alive(b)) { const h = Math.min(y.max - y.hp, s(m.n)); y.hp += h; if (h) ev.push({ t: "eheal", who: b.enemies.indexOf(y), n: h }); }
      if (m.k === "guard") { const os = alive(b).filter(y => y !== e), y = os.length ? b.r.pick(os) : e; y.block += s(m.n); ev.push({ t: "block", who: b.enemies.indexOf(y), n: s(m.n) }); }
      if (m.k === "call") { let left = m.n || 1; for (const y of b.enemies) if (left > 0 && y.dead && !y.fled && y.pw && y.pw.minion) { left--; y.dead = false; y.hp = y.max; y.block = 0; y.mi = 0; y.reviveIn = 0; Object.assign(y.st, { str: 0, weak: 0, vuln: 0, poison: 0 }); ev.push({ t: "revive", who: b.enemies.indexOf(y), n: y.hp }); } }
      if (m.k === "escape") { e.dead = true; e.fled = true; e.block = 0; ev.push({ t: "flee", who: idx }); }
      if (m.k === "drain") { b.st.str -= m.n; ev.push({ t: "status", who: "p", k: "strDown", n: m.n }); }
      if (m.k !== "weak" && m.weak) debuff("weak", m.weak); if (m.k !== "weak" && m.k !== "vuln" && m.vuln) debuff("vuln", m.vuln); if (m.k !== "frail" && m.frail) debuff("frail", m.frail);
      if (m.k !== "junk" && m.junk && !e.dead) junk(m.junk);
      if (m.selfStr && !e.dead) { e.st.str += m.selfStr; ev.push({ t: "status", who: idx, k: "str", n: m.selfStr }); }
      e.uses[uk] = used + 1;
      if (!e.dead && !stunned) { if (pw.ritual) { e.st.str += pw.ritual; ev.push({ t: "status", who: idx, k: "str", n: pw.ritual }); } if (pw.plated > 0) { e.block += pw.plated; ev.push({ t: "block", who: idx, n: pw.plated }); } if (pw.regen && e.hp < e.max) { const h = Math.min(e.max - e.hp, pw.regen); e.hp += h; ev.push({ t: "eheal", who: idx, n: h }); } if (pw.intang) e.intangNow = !e.intangNow; if (pw.fade && --pw.fade === 0) { e.dead = true; e.fled = true; e.block = 0; ev.push({ t: "flee", who: idx }); } }
      if (m.k === "steal") { const n = Math.min(m.n, run.kakera); run.kakera -= n; e.stolen += n; ev.push({ t: "steal", who: idx, n }); strike(m.atk, 1); }
      if (m.k === "block") { for (const y of (m.all ? alive(b) : [e])) { y.block += s(m.n); ev.push({ t: "block", who: b.enemies.indexOf(y), n: s(m.n) }); } if (m.thorns) e.st.thorns = m.thorns; }
      else if (m.block && !e.dead) { e.block += s(m.block); ev.push({ t: "block", who: idx, n: s(m.block) }); }
      if (m.k === "str") { e.st.str += m.n; ev.push({ t: "status", who: idx, k: "str", n: m.n }); }
      if (m.k === "weak") { debuff("weak", m.n); if (m.vuln) debuff("vuln", m.vuln); }
      if (m.k === "vuln") debuff("vuln", m.n);
      if (e.st.weak > 0) e.st.weak--; if (e.st.vuln > 0) e.st.vuln--; if (e.st.mato > 0) e.st.mato--;
      if (e.tmpStr) { e.st.str += e.tmpStr; e.tmpStr = 0; }
      doomCheck(run, b, e, ev);
      if (stunned) { e.stun = false; if (ed0.pow && ed0.pow.fly) pw.fly = ed0.pow.fly; } else e.mi++;
    }
    if (run.hp <= 0 && potionsOf(run).includes("b19")) { potionsOf(run).splice(potionsOf(run).indexOf("b19"), 1); run.hp = Math.floor(run.maxHp / 3); ev.push({ t: "potionUse", id: "b19" }); ev.push({ t: "heal", n: run.hp }); }
    if (run.hp <= 0 && has(run, "r081") && !run.tail) { run.tail = true; run.hp = Math.floor(run.maxHp / 2); ev.push({ t: "relic", id: "r081" }); ev.push({ t: "heal", n: run.hp }); }
    if (run.hp <= 0) { b.over = "lose"; run.over = "lose"; ev.push({ t: "lose" }); return ev; }
    if (!alive(b).length) { b.over = "win"; ev.push({ t: "win" }); return ev; }
    if (b.tempThorns) { b.pow.thorns -= b.tempThorns; b.tempThorns = 0; }
    if (b.keepBlock > 0) b.keepBlock--; else if (!b.pow.barricade) b.block = b.rel.r022 ? Math.max(0, b.block - 10) : 0;
    startTurn(run, b, ev);
    return ev;
  }
  /* てきの こうげき 1かいの 数（もえる かまえの 時は 2ばい うける） */
  function enemyDmg(b, e, n) { let v = Math.max(0, n + e.st.str); if (e.st.weak > 0) v = b.amp > 0 || (b.rel && b.rel.r117) ? Math.floor(v / 2) : Math.floor(v * 0.75); if (b.st.vuln > 0) v = Math.floor(v * (b.rel && b.rel.r107 ? 1.25 : 1.5)); if (b.stance === "wrath") v *= 2; return v; }
  /* てきの 頭の 上に 出す よこく（つぎに する こと） */
  function intent(run, b, e) {
    const m = e.stun ? { k: "stun" } : moveOf(e), s = n => Math.max(1, Math.round(n * b.sc)), used = e.uses ? e.uses[m.label || m.k] || 0 : 0;
    const SHOW = { boom: "atk", frail: "weak", junk: "weak", drain: "weak", buff: "str", guard: "block" }, o = { k: SHOW[m.k] || m.k, label: m.label || "" };
    if (m.k === "atk" || m.k === "boom") { o.n = enemyDmg(b, e, s(m.n + (m.inc || 0) * used)); o.times = (m.times || 1) + (m.grow || 0) * used; if (m.k === "boom") o.boom = true; }
    if (m.k === "steal") { o.n = enemyDmg(b, e, s(m.atk)); o.times = 1; }
    return o;
  }
  /* かった あとの ごほうび */
  function rewards(run, b) {
    const node = nodeOf(run, b.node), r = rng(run.seed + "|rew|" + node.id), out = { kakera: 0, cards: [], relic: null, heal: 0, potion: null };
    out.kakera = gainKakera(run, node.type === "boss" ? 60 : node.type === "elite" ? 28 + r.int(8) : 12 + r.int(8));
    if (has(run, "r062")) out.kakera += gainKakera(run, Math.floor(out.kakera / 4));
    if (has(run, "shizuku")) out.heal = heal(run, 4);
    if (has(run, "r013")) out.heal += heal(run, 5);
    if (b.pow.bonusKakera) out.kakera += gainKakera(run, b.pow.bonusKakera);
    if (has(run, "r020")) out.heal += heal(run, 6); if (has(run, "r010")) out.heal += heal(run, 12); if (has(run, "r051")) { run.maxHp += 1; run.hp += 1; }
    if (has(run, "r089") && run.hp * 2 <= run.maxHp) out.heal += heal(run, 12);
    if (b.pow.repair) out.heal += heal(run, b.pow.repair);
    if (node.type !== "boss") out.cards = rollCards(run, node.id, node.type === "elite" ? "elite" : "normal", Math.max(1, (has(run, "r130") ? 4 : 3) - (has(run, "r021") ? 2 : 0)));
    if (node.type === "elite") { out.relic = rollRelic(run, node.id); if (out.relic) gainRelic(run, out.relic); }
    /* ほしの びん：10回の うち 4回 くらい おちる（もてる 数が いっぱいなら もらえない） */
    if (node.type !== "boss" && (has(run, "r190") || rng(run.seed + "|bin|" + node.id).int(10) < 4)) out.potion = gainPotion(run, rollPotion(rng(run.seed + "|binid|" + node.id), run.cls));
    run.cleared.push(node.id);
    if (node.type === "boss") {
      if (souOf(run) >= SOU_MAX) run.over = "win";
      else { /* ばんにんを たおした：げんき ぜんぶ もどる＋めずらしい ふだ 3まいから 1まい */
        out.heal += heal(run, run.maxHp); out.sou = souOf(run); run.souEnd = true;
        const r2 = rng(run.seed + "|souc"), p = poolFor(run.cls || "kenshi").filter(x => x.rar === 2 && !locked(run, x.id)); run.souCards = r2.shuffle(p).slice(0, 3).map(x => x.id);
      }
    }
    return out;
  }
  /* たたかいの とちゅうを しまう・もどす（開き直しても 同じ 場面から） */
  function saveBattle(b) { const o = JSON.parse(JSON.stringify(b)); delete o.r; o.rs = b.r.get(); return o; }
  function loadBattle(run, o) {
    const b = JSON.parse(JSON.stringify(o)), r = rng("x"); r.set(b.rs); delete b.rs; b.r = r;
    Object.defineProperty(b, "run", { value: run, enumerable: false });
    return b;
  }
  /* しらべる ための 数（ふだは いつも 1つの 山に だけ ある） */
  function zoneCount(b) { const m = {}; for (const z of ["draw", "hand", "disc", "exh", "used"]) for (const c of b[z]) m[c.uid] = (m[c.uid] || 0) + 1; return m; }

  root.BK = { SHIREN, SOU_MAX, SOU_MUL, souOf, nextSou, stopSou, souPickCards, takeSouPick, takeSouCard, GIFTS, takeGift, POTION, potionsOf, gainPotion, dropPotion, usePotion, rng, def, cardText, CARD, RELIC, MOYA, FLOORS, LANES, genMap, newRun, nodeOf, choices, enter, has, heal, addCard, removeCard, upgradeCard, gainRelic, gainKakera,
    rollRelic, rollCards, shopStock, restHeal, eventOf, startBattle, saveBattle, loadBattle, canPlay, whyNot, costOf, previewDmg, play, choose, endTurn, intent, rewards, alive, zoneCount, moveOf };
})(typeof window !== "undefined" ? window : globalThis);
