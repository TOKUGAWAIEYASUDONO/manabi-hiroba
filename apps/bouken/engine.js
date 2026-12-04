/* ぼうけんたい（ためし版）の しくみ。画面を 知らない 計算だけ（node でも 動く：tools/test-bouken.js）。
   ・ふだは 1まいずつ uid を もち、いつも 山ふだ・手ふだ・すて山・きえた 山の どれか 1つに ある。
   ・らんすうは 1つの たね（run.seed）から、地図・てき・ごほうび・まぜ方 べつに 分けて 作る（同じ たねなら 同じ 塔）。
   ・1まい 出す ごとに 1問。せいかい＝書いて ある とおり。まちがい＝半分＋もやカードが 1まい ふえる。 */
(function (root) {
  "use strict";
  const D = root.BK_DATA, CARD = {}, RELIC = {};
  D.CARDS.forEach(c => { CARD[c.id] = c; }); D.RELICS.forEach(r => { RELIC[r.id] = r; });
  const MOYA = { id: "moya", name: "もやカード", type: "moya", cost: 0, target: "self", art: "moya", rar: 0, ops: [], text: "せいかいで きえる。1まい 引く" };

  function hash(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0; }
  function rng(seed) {
    let a = hash(String(seed));
    const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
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
  function cardText(c) {
    const d = def(c);
    return d.text.replace(/\{([tgp]?)(\d)\}/g, (_, k, i) => { const o = d.ops[+i] || {}; return k === "t" ? o.times : k === "g" ? o.grow : k === "p" ? o.per : o.n; });
  }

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
  function newRun(seed, opt) {
    opt = opt || {}; seed = String(seed);
    return { v: 1, seed, easy: !!opt.easy, units: (opt.units || []).slice(), hp: 50, maxHp: 50, kakera: 0, nextUid: D.STARTER.length + 1,
      deck: D.STARTER.map((id, i) => ({ id, uid: i + 1, up: false })), relics: [], map: genMap(seed), at: null, floor: 0, cleared: [],
      stats: { ok: 0, ng: 0, battles: 0, turns: 0, best: 0 }, lastEnc: "", over: null };
  }
  const nodeOf = (run, id) => run.map.find(n => n.id === id);
  function choices(run) { return run.at ? nodeOf(run, run.at).next.slice() : run.map.filter(n => n.f === 1).map(n => n.id); }
  function enter(run, id) { if (!choices(run).includes(id)) return null; const n = nodeOf(run, id); run.at = id; run.floor = n.f; return n; }
  const has = (run, id) => run.relics.includes(id);
  function heal(run, n) { const b = run.hp; run.hp = Math.min(run.maxHp, run.hp + n); return run.hp - b; }
  function addCard(run, id) { const c = { id, uid: run.nextUid++, up: false }; run.deck.push(c); return c; }
  function removeCard(run, uid) { const i = run.deck.findIndex(c => c.uid === uid); if (i < 0 || run.deck.length <= 5) return false; run.deck.splice(i, 1); return true; }
  function upgradeCard(run, uid) { const c = run.deck.find(x => x.uid === uid); if (!c || c.up || !CARD[c.id].up) return false; c.up = true; return true; }
  function gainRelic(run, id) { if (!RELIC[id] || has(run, id)) return false; run.relics.push(id); if (id === "ryukku") { run.maxHp += 8; run.hp += 8; } return true; }
  function gainKakera(run, n) { n = has(run, "saifu") ? Math.round(n * 1.25) : n; run.kakera += n; return n; }
  function rollRelic(run, tag) { const pool = D.RELICS.filter(r => !has(run, r.id)); return pool.length ? rng(run.seed + "|relic|" + tag).pick(pool).id : null; }
  function rollCards(run, tag, kind, n) {
    const r = rng(run.seed + "|cards|" + tag), w = kind === "elite" ? [[1, 45], [2, 40], [3, 15]] : kind === "shop" ? [[1, 50], [2, 37], [3, 13]] : [[1, 62], [2, 32], [3, 6]], out = [];
    for (let g = 0; out.length < (n || 3) && g < 200; g++) { const rar = r.weighted(w), c = r.pick(D.CARDS.filter(x => x.rar === rar)); if (!out.includes(c.id)) out.push(c.id); }
    return out;
  }
  const PRICE = { 1: 35, 2: 55, 3: 85 };
  function shopStock(run, tag) {
    return { cards: rollCards(run, "shop" + tag, "shop", 3).map(id => ({ id, price: PRICE[CARD[id].rar] })), relic: (id => id ? { id, price: 110 } : null)(rollRelic(run, "shop" + tag)), remove: 50 };
  }
  function restHeal(run) { return heal(run, Math.round(run.maxHp * 0.3)); }
  function eventOf(run, id) { return rng(run.seed + "|event|" + id).pick(D.EVENTS); }

  /* ---------- たたかい ---------- */
  function encounter(run, node) {
    const pool = node.type === "boss" ? D.ENCOUNTERS.boss : node.type === "elite" ? D.ENCOUNTERS.elite : node.f <= 3 ? D.ENCOUNTERS.easy : D.ENCOUNTERS.hard;
    const r = rng(run.seed + "|enc|" + node.id); let e = r.pick(pool);
    for (let g = 0; g < 8 && pool.length > 1 && e.join() === run.lastEnc; g++) e = r.pick(pool);
    run.lastEnc = e.join(); return e;
  }
  function moveOf(e) {
    const d = D.ENEMIES[e.key], first = e.phase2 ? [] : (d.first || []), ms = e.phase2 ? d.moves2 : d.moves;
    return e.mi < first.length ? first[e.mi] : ms[(e.mi - first.length) % ms.length];
  }
  function startBattle(run, node) {
    const keys = encounter(run, node), r = rng(run.seed + "|battle|" + node.id), sc = run.easy ? 0.7 : 1;
    const b = { node: node.id, kind: node.type, r, sc, turn: 0, energy: 0, maxEnergy: run.easy ? 2 : 3, handSize: run.easy ? 4 : 5, block: 0,
      st: { str: has(run, "enpitsu") ? 1 : 0, weak: 0, vuln: 0 }, pow: {}, played: 0, combo: 0, grow: {}, nextUid: 9000,
      draw: r.shuffle(run.deck.map(c => ({ id: c.id, uid: c.uid, up: c.up }))), hand: [], disc: [], exh: [], used: [], over: null,
      enemies: keys.map((key, i) => {
        const d = D.ENEMIES[key], hp = Math.max(1, Math.round((d.hp[0] + r.int(d.hp[1] - d.hp[0] + 1)) * sc));
        return { key, name: d.name, hp, max: hp, block: 0, st: { str: 0, weak: 0, vuln: has(run, "rupe") ? 1 : 0, poison: 0, thorns: 0 }, mi: d.first ? 0 : i % d.moves.length, stolen: 0, phase2: false, cnt: 0, dead: false };
      }) };
    run.stats.battles++;
    const ev = [];
    if (has(run, "donguri")) { b.block += 8; ev.push({ t: "block", who: "p", n: 8, relic: "donguri" }); }
    startTurn(run, b, ev);
    return { b, ev };
  }
  function drawCards(b, n, ev) {
    for (let i = 0; i < n; i++) {
      if (!b.draw.length) { if (!b.disc.length) return; b.draw = b.r.shuffle(b.disc); b.disc = []; ev.push({ t: "reshuffle" }); }
      const c = b.draw.pop();
      if (b.hand.length >= 10) { b.disc.push(c); continue; }
      b.hand.push(c); ev.push({ t: "draw", uid: c.uid });
    }
  }
  function startTurn(run, b, ev) {
    b.turn++; run.stats.turns++; b.energy = b.maxEnergy + (b.turn === 1 && has(run, "hane") ? 1 : 0); b.played = 0;
    b.enemies.forEach(e => { e.cnt = 0; });
    ev.push({ t: "turn", n: b.turn });
    drawCards(b, b.handSize + (b.pow.drawPlus || 0) + (b.turn === 1 && has(run, "shiori") ? 2 : 0), ev);
  }
  const alive = b => b.enemies.filter(e => !e.dead);
  const half = (n, ok, min) => ok ? n : Math.max(min, Math.floor(n / 2));
  function atkValue(run, b, base, e) {
    let v = base + b.st.str + (b.pow.renkama ? Math.min(5, b.combo) : 0);
    if (b.st.weak > 0) v = Math.floor(v * 0.75);
    if (e && e.st.vuln > 0) v = Math.floor(v * 1.5);
    return Math.max(0, v);
  }
  function hitEnemy(run, b, e, dmg, ev, raw) {
    if (e.dead) return;
    const blocked = raw ? 0 : Math.min(e.block, dmg); e.block -= blocked; e.hp -= dmg - blocked;
    ev.push({ t: "hit", who: b.enemies.indexOf(e), n: dmg - blocked, blocked, vuln: !raw && e.st.vuln > 0 });
    if (!raw && e.st.thorns > 0) hurtPlayer(run, b, e.st.thorns, ev, true);
    if (e.hp <= 0) { e.hp = 0; e.dead = true; e.block = 0; ev.push({ t: "die", who: b.enemies.indexOf(e) }); if (e.stolen) { run.kakera += e.stolen; ev.push({ t: "kakera", n: e.stolen }); e.stolen = 0; } }
    else { const d = D.ENEMIES[e.key]; if (d.moves2 && !e.phase2 && e.hp <= e.max / 2) { e.phase2 = true; e.mi = 0; ev.push({ t: "phase2", who: b.enemies.indexOf(e) }); } }
  }
  function hurtPlayer(run, b, dmg, ev, raw) {
    const blocked = raw ? 0 : Math.min(b.block, dmg); b.block -= blocked; run.hp = Math.max(0, run.hp - (dmg - blocked));
    ev.push({ t: "hurt", n: dmg - blocked, blocked });
  }
  /* この ふだを、この てき（e。いなければ てきの ぶんを 入れない）に 出した 時の 1かいの ダメージ。ふだに 書く 数（n）と くらべて 見せる */
  function previewDmg(run, b, c, e) {
    const d = def(c);
    for (const o of d.ops) {
      const base = o.op === "dmg" ? o.n : o.op === "dmgBlock" ? b.block : o.op === "dmgGrow" ? o.n + (b.grow[c.uid] || 0) : o.op === "dmgPlayed" ? o.n + o.per * b.played : null;
      if (base != null) return { n: o.op === "dmgBlock" ? null : o.n, val: atkValue(run, b, base, e), times: o.times || 1, vuln: !!(e && e.st.vuln > 0) };
    }
    return null;
  }
  function canPlay(b, uid) { const c = b.hand.find(x => x.uid === uid); return !!c && !b.over && def(c).cost <= b.energy; }

  /* ふだを 出す。ok＝問題に せいかいしたか。target＝てきの 番号（one の時）。返すのは 画面で じゅんに 見せる できごとの ならび */
  function play(run, b, uid, target, ok) {
    const i = b.hand.findIndex(x => x.uid === uid), ev = [];
    if (i < 0 || b.over) return ev;
    const c = b.hand[i], d = def(c);
    if (d.cost > b.energy) return ev;
    if (d.target === "one" && !(b.enemies[target] && !b.enemies[target].dead)) { const a = alive(b)[0]; target = b.enemies.indexOf(a); }
    b.hand.splice(i, 1); b.energy -= d.cost;
    if (ok) { b.combo++; run.stats.ok++; run.stats.best = Math.max(run.stats.best, b.combo); } else { b.combo = 0; run.stats.ng++; }
    ev.push({ t: "play", uid, ok, combo: b.combo });
    if (d.type === "moya") {
      if (ok) {
        b.exh.push(c); ev.push({ t: "moyaGone", uid });
        if (b.pow.moyabarai) { b.block += b.pow.moyabarai; ev.push({ t: "block", who: "p", n: b.pow.moyabarai }); }
        if (has(run, "keshigomu")) { const h = heal(run, 2); if (h) ev.push({ t: "heal", n: h, relic: "keshigomu" }); }
        drawCards(b, 1, ev);
      } else b.disc.push(c);
      return finish(run, b, ev, ok);
    }
    const tgt = () => d.target === "all" ? alive(b) : d.target === "rand" ? [b.r.pick(alive(b))].filter(Boolean) : d.target === "one" ? [b.enemies[target]].filter(e => e && !e.dead) : [];
    for (const o of d.ops) {
      if (!alive(b).length) break;
      if (o.op === "dmg") { for (let k = 0; k < (o.times || 1); k++) for (const e of tgt()) hitEnemy(run, b, e, atkValue(run, b, half(o.n, ok, 1), e), ev); }
      else if (o.op === "dmgBlock") { for (const e of tgt()) hitEnemy(run, b, e, atkValue(run, b, half(b.block, ok, 0), e), ev); }
      else if (o.op === "dmgGrow") { const g = b.grow[c.uid] || 0; for (const e of tgt()) hitEnemy(run, b, e, atkValue(run, b, half(o.n + g, ok, 1), e), ev); b.grow[c.uid] = g + o.grow; }
      else if (o.op === "dmgPlayed") { for (const e of tgt()) hitEnemy(run, b, e, atkValue(run, b, half(o.n + o.per * b.played, ok, 1), e), ev); }
      else if (o.op === "block") { const n = half(o.n, ok, 1); b.block += n; ev.push({ t: "block", who: "p", n }); }
      else if (o.op === "dblBlock") { const n = ok ? b.block : Math.floor(b.block / 2); b.block += n; ev.push({ t: "block", who: "p", n }); }
      else if (o.op === "draw") drawCards(b, half(o.n, ok, 0), ev);
      else if (o.op === "energy") { const n = half(o.n, ok, 0); b.energy += n; ev.push({ t: "energy", n }); }
      else if (o.op === "heal") { const n = heal(run, half(o.n, ok, 1)); ev.push({ t: "heal", n }); }
      else if (o.op === "vuln" || o.op === "weak" || o.op === "poison") { const n = half(o.n, ok, 1); for (const e of (o.all ? alive(b) : tgt())) { e.st[o.op] += n; ev.push({ t: "status", who: b.enemies.indexOf(e), k: o.op, n }); } }
      else if (o.op === "str") { const n = half(o.n, ok, 1); b.st.str += n; ev.push({ t: "status", who: "p", k: "str", n }); }
      else if (o.op === "pow") { const n = half(o.n, ok, 1); b.pow[o.key] = (b.pow[o.key] || 0) + n; ev.push({ t: "status", who: "p", k: o.key, n }); }
      else if (o.op === "ifVuln") { const e = b.enemies[target]; if (ok && e && e.st.vuln > 0) { drawCards(b, o.draw, ev); b.energy += o.energy; ev.push({ t: "energy", n: o.energy }); } }
    }
    (d.type === "pow" ? b.used : d.exhaust ? b.exh : b.disc).push(c);
    if (!ok) { const m = { id: "moya", uid: b.nextUid++, up: false, from: uid }; b.disc.push(m); ev.push({ t: "moyaAdd", uid: m.uid, from: uid }); }
    b.played++;
    for (const e of alive(b)) { const ed = D.ENEMIES[e.key]; if (ed.count && ++e.cnt === ed.count) { const n = Math.round(ed.countBlock * b.sc); e.block += n; ev.push({ t: "block", who: b.enemies.indexOf(e), n, count: true }); } }
    return finish(run, b, ev, ok);
  }
  function finish(run, b, ev, ok) {
    if (ok && b.combo > 0 && b.combo % 3 === 0 && has(run, "suzu") && alive(b).length) { ev.push({ t: "relic", id: "suzu" }); drawCards(b, 1, ev); }
    if (run.hp <= 0) { b.over = "lose"; run.over = "lose"; ev.push({ t: "lose" }); }
    else if (!alive(b).length) { b.over = "win"; ev.push({ t: "win" }); }
    return ev;
  }
  function endTurn(run, b) {
    const ev = []; if (b.over) return ev;
    if (b.pow.metal) { b.block += b.pow.metal; ev.push({ t: "block", who: "p", n: b.pow.metal }); }
    b.disc.push(...b.hand); b.hand = []; ev.push({ t: "discardHand" });
    if (b.st.weak > 0) b.st.weak--; if (b.st.vuln > 0) b.st.vuln--;
    for (const e of b.enemies) {
      if (e.dead || run.hp <= 0) continue;
      const idx = b.enemies.indexOf(e); e.block = 0; e.st.thorns = 0;
      if (e.st.poison > 0) { hitEnemy(run, b, e, e.st.poison, ev, true); e.st.poison--; if (e.dead) continue; }
      const m = moveOf(e), s = n => Math.max(1, Math.round(n * b.sc));
      ev.push({ t: "enemyAct", who: idx, k: m.k });
      const strike = (n, times) => { for (let k = 0; k < (times || 1) && run.hp > 0 && !e.dead; k++) { let v = s(n) + e.st.str; if (e.st.weak > 0) v = Math.floor(v * 0.75); if (b.st.vuln > 0) v = Math.floor(v * 1.5); hurtPlayer(run, b, v, ev); if (b.pow.thorns) hitEnemy(run, b, e, b.pow.thorns, ev, true); } };
      if (m.k === "atk") strike(m.n, m.times);
      if (m.k === "steal") { const n = Math.min(m.n, run.kakera); run.kakera -= n; e.stolen += n; ev.push({ t: "steal", who: idx, n }); strike(m.atk, 1); }
      if (m.k === "block") { for (const x of (m.all ? alive(b) : [e])) { x.block += s(m.n); ev.push({ t: "block", who: b.enemies.indexOf(x), n: s(m.n) }); } if (m.thorns) e.st.thorns = m.thorns; }
      else if (m.block && !e.dead) { e.block += s(m.block); ev.push({ t: "block", who: idx, n: s(m.block) }); }
      if (m.k === "str") { e.st.str += m.n; ev.push({ t: "status", who: idx, k: "str", n: m.n }); }
      if (m.k === "weak") { b.st.weak += m.n; ev.push({ t: "status", who: "p", k: "weak", n: m.n }); if (m.vuln) { b.st.vuln += m.vuln; ev.push({ t: "status", who: "p", k: "vuln", n: m.vuln }); } }
      if (m.k === "vuln") { b.st.vuln += m.n; ev.push({ t: "status", who: "p", k: "vuln", n: m.n }); }
      if (e.st.weak > 0) e.st.weak--; if (e.st.vuln > 0) e.st.vuln--;
      e.mi++;
    }
    if (run.hp <= 0) { b.over = "lose"; run.over = "lose"; ev.push({ t: "lose" }); return ev; }
    if (!alive(b).length) { b.over = "win"; ev.push({ t: "win" }); return ev; }
    b.block = 0; startTurn(run, b, ev);
    return ev;
  }
  /* てきの 頭の 上に 出す よこく（つぎに する こと） */
  function intent(run, b, e) {
    const m = moveOf(e), s = n => Math.max(1, Math.round(n * b.sc)), o = { k: m.k, label: m.label || "" };
    const dmg = n => { let v = s(n) + e.st.str; if (e.st.weak > 0) v = Math.floor(v * 0.75); if (b.st.vuln > 0) v = Math.floor(v * 1.5); return v; };
    if (m.k === "atk") { o.n = dmg(m.n); o.times = m.times || 1; }
    if (m.k === "steal") { o.n = dmg(m.atk); o.times = 1; }
    return o;
  }
  /* かった あとの ごほうび */
  function rewards(run, b) {
    const node = nodeOf(run, b.node), r = rng(run.seed + "|rew|" + node.id), out = { kakera: 0, cards: [], relic: null, heal: 0 };
    out.kakera = gainKakera(run, node.type === "boss" ? 60 : node.type === "elite" ? 28 + r.int(8) : 12 + r.int(8));
    if (has(run, "shizuku")) out.heal = heal(run, 4);
    if (node.type !== "boss") out.cards = rollCards(run, node.id, node.type === "elite" ? "elite" : "normal", 3);
    if (node.type === "elite") { out.relic = rollRelic(run, node.id); if (out.relic) gainRelic(run, out.relic); }
    run.cleared.push(node.id);
    if (node.type === "boss") run.over = "win";
    return out;
  }
  /* しらべる ための 数（ふだは いつも 1つの 山に だけ ある） */
  function zoneCount(b) { const m = {}; for (const z of ["draw", "hand", "disc", "exh", "used"]) for (const c of b[z]) m[c.uid] = (m[c.uid] || 0) + 1; return m; }

  root.BK = { rng, def, cardText, CARD, RELIC, MOYA, FLOORS, LANES, genMap, newRun, nodeOf, choices, enter, has, heal, addCard, removeCard, upgradeCard, gainRelic, gainKakera,
    rollRelic, rollCards, shopStock, restHeal, eventOf, startBattle, canPlay, previewDmg, play, endTurn, intent, rewards, alive, zoneCount, moveOf };
})(typeof window !== "undefined" ? window : globalThis);
