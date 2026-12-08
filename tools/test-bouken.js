#!/usr/bin/env node
// ぼうけんたい（ためし版 apps/bouken）の しくみの しらべ。
//   node tools/test-bouken.js          … きまりの しらべ（こわれて いたら 終了コード 1）
//   node tools/test-bouken.js --sim    … ロボットに 遊ばせて、せいかいの 割合ごとの クリアの 割合を 出す（強さを きめる 時）
const path = require('path'), root = path.join(__dirname, '..');
global.window = global;
require(path.join(root, 'apps/bouken/cards.js')); require(path.join(root, 'apps/bouken/data.js')); require(path.join(root, 'apps/bouken/engine.js'));
const BK = global.BK, D = global.BK_DATA;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('✗ ' + m); } };

/* ロボット：よこくを 見て、あぶない 時は たて、そうで なければ こうげき。acc＝せいかいの 割合 */
function botTurn(run, b, R, acc) {
  for (let g = 0; g < 40 && !b.over; g++) {
    const incoming = BK.alive(b).reduce((s, e) => { const it = BK.intent(run, b, e); return s + (it.n || 0) * (it.times || 0); }, 0);
    const cs = b.hand.filter(c => BK.canPlay(b, c.uid)); if (!cs.length) break;
    const score = c => { const d = BK.def(c), k = BK.costOf(b, c); if (d.type === 'moya') return 50; if (d.type === 'pow') return b.turn <= 2 ? 40 : 5; const blk = d.ops.some(o => o.op === 'block'); if (blk && d.type === 'skl') return incoming > b.block && b.turn < 30 ? 30 : 1; if (d.type === 'atk') return 20 + (k === 0 ? 5 : 0) + (k === 'X' ? -3 : 0); return 15; };
    cs.sort((x, y) => score(y) - score(x));
    const c = cs[0]; if (score(c) <= 1 && cs.length === 1 && incoming <= b.block) break;
    /* なかまを よぶ 親分が いる 時は、よばれる 子分より 親分を ねらう */
    const tg = BK.alive(b).sort((x, y) => ((x.pw && x.pw.minion) ? 1 : 0) - ((y.pw && y.pw.minion) ? 1 : 0) || x.hp - y.hp)[0];
    BK.play(run, b, c.uid, b.enemies.indexOf(tg), R() < acc);
    for (let w = 0; b.pend && w < 20; w++) BK.choose(run, b, b.pend.opt ? [] : b.pend.opts.slice(0, b.pend.n));
    ok(!b.pend && !b.q.length, 'えらぶ ものが のこった ' + c.id);
    const z = BK.zoneCount(b); for (const u in z) ok(z[u] === 1, 'ふだ ' + u + ' が ' + z[u] + ' つの 山に ある');
  }
}
/* 番の はじめに えらぶ もの（のぞく など）が あれば、えらんで から つづける */
function endT(run, b) { const ev = BK.endTurn(run, b); for (let w = 0; b.pend && w < 20; w++) BK.choose(run, b, b.pend.opt ? [] : b.pend.opts.slice(0, b.pend.n)); return ev; }
function botRun(seed, acc, opt) {
  const run = BK.newRun(seed, opt), R = BK.rng(seed + '|bot'); let guard = 0; if (run.gift) BK.takeGift(run, 0); while (run.souPick) BK.takeSouPick(run, BK.souPickCards(run).slice().sort((x, y) => BK.CARD[y].rar - BK.CARD[x].rar)[0]);
  while (!run.over && guard++ < 400) {
    const ch = BK.choices(run); if (!ch.length) break;
    const pref = { rest: run.hp < run.maxHp * 0.6 ? 9 : 3, treasure: 8, event: 5, battle: 4, shop: run.kakera >= 60 ? 6 : 2, elite: run.hp > run.maxHp * 0.7 ? 5 : 0, boss: 1 };
    const node = BK.enter(run, ch.slice().sort((a, b) => pref[BK.nodeOf(run, b).type] - pref[BK.nodeOf(run, a).type])[0]);
    if (['battle', 'elite', 'boss'].includes(node.type)) {
      const { b } = BK.startBattle(run, node); let t = 0;
      while (!b.over && t++ < 80) { botTurn(run, b, R, acc); if (!b.over) endT(run, b); }
      ok(b.over, 'たたかいが おわらない ' + seed + ' ' + node.id + ' ' + b.enemies.map(e => e.key + ':' + e.hp + (e.dead ? 'x' : '') + '/blk' + e.block).join(' ') + ' hp' + run.hp + ' hand' + b.hand.length + ' draw' + b.draw.length + ' disc' + b.disc.length);
      if (b.over === 'win') { const rw = BK.rewards(run, b); if (run.souEnd) { BK.takeSouCard(run, run.souCards[0]); if (opt && opt.all) BK.nextSou(run); else run.over = 'win'; } if (rw.cards.length && run.deck.length < 22) BK.addCard(run, rw.cards.slice().sort((x, y) => BK.CARD[y].rar - BK.CARD[x].rar)[0]); }
    } else if (node.type === 'rest') { if (run.hp < run.maxHp * 0.65) BK.restHeal(run); else { const c = run.deck.find(x => !x.up); if (c) BK.upgradeCard(run, c.uid); } }
    else if (node.type === 'treasure') { const id = BK.rollRelic(run, node.id); if (id) BK.gainRelic(run, id); }
    else if (node.type === 'event') { const e = BK.eventOf(run, node.id); if (e.a.fx.heal) BK.heal(run, e.a.fx.heal); else if (e.a.fx.kakera) BK.gainKakera(run, e.a.fx.kakera); else BK.removeCard(run, (run.deck.find(c => c.id === 'tsuki') || run.deck[0]).uid); }
    else if (node.type === 'shop') { const s = BK.shopStock(run, node.id); for (const c of s.cards) if (run.kakera >= c.price && BK.CARD[c.id].rar >= 2) { run.kakera -= c.price; BK.addCard(run, c.id); } if (run.kakera >= s.remove) { run.kakera -= s.remove; BK.removeCard(run, (run.deck.find(c => c.id === 'tsuki' || c.id === 'mamori') || run.deck[0]).uid); } }
  }
  return run;
}

/* --sousim：そうごとに、その そうだけを のぼらせて クリアの 割合と、組み合わせごとの かち・へった げんきを 出す（てきの 強さを きめる 時） */
if (process.argv.includes('--sousim')) {
  const cls = (process.argv.find(a => a.startsWith('--cls=')) || '--cls=kenshi').slice(6), N = 300;
  const start = BK.startBattle, rew = BK.rewards; let cur = null; const st = {};
  BK.startBattle = (run, node) => { const o = start(run, node); cur = { key: (node.type === 'boss' ? 'B ' : node.type === 'elite' ? 'E ' : '  ') + o.b.enemies.map(e => e.key).join('+'), hp: run.hp, sou: BK.souOf(run) }; const z = st[cur.sou + cur.key] = st[cur.sou + cur.key] || { n: 0, win: 0, lost: 0, turns: 0, sou: cur.sou, key: cur.key }; z.n++; cur.z = z; cur.b = o.b; return o; };
  BK.rewards = (run, b) => { cur.z.win++; cur.z.lost += cur.hp - run.hp; cur.z.turns += b.turn; return rew(run, b); };
  for (let sou = 1; sou <= BK.SOU_MAX; sou++) for (const acc of [1, 0.8]) {
    let win = 0, fl = 0; for (let i = 0; i < N; i++) { const r = botRun('ss' + sou + i, acc, { cls, sou }); if (r.over === 'win') win++; fl += r.floor; }
    console.log(`${sou}そうめから せいかい${acc * 100}%  その そうを クリア ${(win / N * 100).toFixed(0)}%  へいきん ${(fl / N).toFixed(1)}かい`);
  }
  for (const z of Object.values(st).sort((a, b) => a.sou - b.sou || a.key.localeCompare(b.key))) console.log(`${z.sou} ${z.key.padEnd(40)} ${String(z.n).padStart(5)}回  かち ${(z.win / z.n * 100).toFixed(0).padStart(3)}%  へった げんき ${(z.lost / Math.max(1, z.win)).toFixed(1).padStart(5)}  ${(z.turns / Math.max(1, z.win)).toFixed(1)}番`);
  process.exit(0);
}

if (process.argv.includes('--sim')) {
  const cls = (process.argv.find(a => a.startsWith('--cls=')) || '--cls=kenshi').slice(6);
  for (const easy of [false, true]) for (const acc of [1, 0.9, 0.8, 0.65, 0.5]) {
    let win = 0, fl = 0, hp = 0, turns = 0, bt = 0; const N = 400;
    for (let i = 0; i < N; i++) { const r = botRun('sim' + i, acc, { easy, cls }); if (r.over === 'win') { win++; hp += r.hp; } fl += r.floor; turns += r.stats.turns; bt += r.stats.battles; }
    console.log(`${easy ? 'やさしい' : 'ふつう　'} せいかい${Math.round(acc * 100)}%  クリア ${(win / N * 100).toFixed(0)}%  へいきん ${(fl / N).toFixed(1)}かい  クリア時の げんき ${(hp / Math.max(1, win)).toFixed(0)}  1たたかい ${(turns / bt).toFixed(1)}番`);
  }
  process.exit(0);
}

// 1) 同じ たねなら 同じ 塔・同じ けっか
const h = r => JSON.stringify([r.map, r.deck, r.hp, r.kakera, r.relics, r.floor, r.stats]);
ok(h(botRun('abc', 0.8)) === h(botRun('abc', 0.8)), '同じ たねで けっかが ちがう');
// 2) 地図：500の たねで、どの マスにも 行けて、きまりの マスが ある
for (let i = 0; i < 500; i++) {
  const m = BK.genMap('m' + i), by = t => m.filter(n => n.type === t).length;
  ok(m.filter(n => n.f === 10).length === 1 && m.find(n => n.f === 10).type === 'boss', '10かいが ばんにんで ない');
  ok(m.filter(n => n.f === 1).every(n => n.type === 'battle') && m.filter(n => n.f === 5).every(n => n.type === 'treasure') && m.filter(n => n.f === 9).every(n => n.type === 'rest'), 'きまりの かいが ちがう');
  ok(by('elite') >= 1 && by('shop') >= 1, '大きな もや・みせが ない');
  ok(m.every(n => n.f === 10 || n.next.length >= 1), '行きどまりが ある');
}
// 3) まぜ方の かたより（4まいを 24000回。24とおりが ほぼ 1000回ずつ）
{ const r = BK.rng('shuffle'), cnt = {}; for (let i = 0; i < 24000; i++) { const k = r.shuffle([1, 2, 3, 4]).join(''); cnt[k] = (cnt[k] || 0) + 1; }
  const chi = Object.values(cnt).reduce((s, n) => s + (n - 1000) ** 2 / 1000, 0); ok(Object.keys(cnt).length === 24 && chi < 41.6, 'まぜ方が かたよって いる chi=' + chi.toFixed(1)); }
// 4) ふだの 文に 数字が 入る・きたえた ふだが ある
for (const c of D.CARDS) { const t = BK.cardText({ id: c.id, up: false }), u = BK.cardText({ id: c.id, up: true }); ok(!/undefined|\{|[0-9]\.[0-9]|ばい半/.test(t + u) && t.length > 0, c.id + ' の 文が おかしい: ' + t); ok(c.up || c.type === 'sts' || c.type === 'crs', c.id + ' に きたえた 形が ない'); }
// 4b) どの ふだも、1まいずつ 手もとに 入れて 出せる（きたえた 形も）。こわれない・ふだが 2つの 山に 入らない
for (const c of D.CARDS) for (const up of [false, true]) for (const okAns of [true, false]) {
  const run = BK.newRun('one' + c.id), node = run.map.find(n => n.f === 1); BK.enter(run, node.id);
  const { b } = BK.startBattle(run, node); const card = { id: c.id, uid: 7000, up: up && !!c.up }; if (c.id === 'kiribarai') card.x = 2;
  b.hand.push(card); b.energy = 5; b.kira = 9; b.pokoHp = b.pokoMax = 5; b.arrows = 1; b.draw.length = Math.min(b.draw.length, c.req === 'drawEmpty' ? 0 : 99); if (c.req) b.hand = [card];
  try {
    if (BK.canPlay(b, 7000)) { BK.play(run, b, 7000, 0, okAns); for (let w = 0; b.pend && w < 20; w++) BK.choose(run, b, b.pend.opts.slice(0, b.pend.n)); }
    else ok(c.cost == null, c.id + ' が 出せない');
    if (!b.over) endT(run, b);
    const z = BK.zoneCount(b); for (const u in z) ok(z[u] === 1, c.id + '：ふだ ' + u + ' が ' + z[u] + ' つの 山に ある');
    ok(Number.isFinite(run.hp) && b.enemies.every(e => Number.isFinite(e.hp) && Number.isFinite(e.block)) && Number.isFinite(b.block) && Number.isFinite(b.energy), c.id + '：数が おかしい');
  } catch (e) { ok(false, c.id + ' で こわれた: ' + e.message); }
}
// 4c) ほしの びん：どれも つかえる・つかうと なくなる・3つまで
for (const p of D.POTIONS) {
  const run = BK.newRun('bin' + p.id), node = run.map.find(n => n.f === 1); BK.enter(run, node.id); const { b } = BK.startBattle(run, node);
  ok(BK.gainPotion(run, p.id) === p.id, p.id + ' を もらえない');
  try { BK.usePotion(run, b, 0, 0); for (let w = 0; b.pend && w < 20; w++) BK.choose(run, b, b.pend.opt && w > 1 ? [] : b.pend.opts.slice(0, 1)); ok(!b.pend && !b.q.length && BK.potionsOf(run).length === 0, p.id + ' が おわらない'); if (!b.over) endT(run, b);
    const z = BK.zoneCount(b); for (const u in z) ok(z[u] === 1, p.id + '：ふだ ' + u + ' が ' + z[u] + ' つの 山に ある'); ok(Number.isFinite(run.hp) && Number.isFinite(b.block), p.id + '：数が おかしい');
  } catch (e) { ok(false, p.id + ' で こわれた: ' + e.message); }
}
{ const run = BK.newRun('bin3'); for (let i = 0; i < 5; i++) BK.gainPotion(run, 'b04'); ok(BK.potionsOf(run).length === 3, 'びんを 3つより 多く 持てる'); }
// 4d) おまもり：どれを 持って いても たたかいが こわれない（ひとやすみ・みせ・ごほうびも 通す）
for (const rl of D.RELICS) {
  const run = BK.newRun('rel' + rl.id), R = BK.rng('relbot' + rl.id); ok(BK.gainRelic(run, rl.id), rl.id + ' を もらえない'); ok(rl.name && rl.text && rl.art, rl.id + ' の 名前・文・絵が ない');
  try {
    BK.restHeal(run); BK.shopStock(run, 'x'); BK.addCard(run, 'c316'); BK.gainPotion(run, 'b04');
    for (const f of [1, 2]) { const node = run.map.find(n => n.f === f && n.type === 'battle'); if (!node || run.over) break; run.at = null; if (f === 2) run.at = run.map.find(n => n.next.includes(node.id)).id; BK.enter(run, node.id);
      const { b } = BK.startBattle(run, node); if (f === 1) BK.usePotion(run, b, 0, 0); let t2 = 0; while (!b.over && t2++ < 80) { botTurn(run, b, R, 0.8); if (!b.over) endT(run, b); }
      ok(b.over, rl.id + '：たたかいが おわらない'); if (b.over === 'win') BK.rewards(run, b); ok(Number.isFinite(run.hp) && Number.isFinite(run.kakera), rl.id + '：数が おかしい'); }
  } catch (e) { ok(false, rl.id + ' で こわれた: ' + e.message); }
}
// 4e) タイプ：どの タイプでも 通して あそべる・はじめの ふだが ある
for (const k of D.CLASSES) { ok(D.STARTERS[k.id] && D.STARTERS[k.id].every(id => BK.CARD[id]), k.id + ' の はじめの ふだが ない'); for (let i = 0; i < 12; i++) { const r = botRun('cls' + k.id + i, 0.85, { cls: k.id }); ok(r.cls === k.id && r.over, k.id + ' の ぼうけんが おわらない'); } }
// 5) まけたら おわり・せいかい 100% の ロボットは よく かつ／50% だと むずかしい
{ let w1 = 0, w5 = 0; for (let i = 0; i < 150; i++) { if (botRun('t' + i, 1).over === 'win') w1++; if (botRun('t' + i, 0.5).over === 'win') w5++; }
  console.log(`ロボット 150回：せいかい100% → クリア ${w1}、50% → クリア ${w5}`); ok(w1 > w5, '正しく 答えても とくに ならない'); }
// 6) たたかいの とちゅうを しまって もどしても、同じ つづきに なる
for (const cls of D.CLASSES.map(k => k.id)) for (let i = 0; i < 6; i++) {
  const mk = () => { const run = BK.newRun('sv' + cls + i, { cls }), node = BK.enter(run, BK.choices(run)[0]); return { run, node, b: BK.startBattle(run, node).b }; };
  const A = mk(), B = mk(), RA = BK.rng('q' + i), RB = BK.rng('q' + i);
  for (let t = 0; t < 3 && !A.b.over; t++) { botTurn(A.run, A.b, RA, 0.8); if (!A.b.over) endT(A.run, A.b); botTurn(B.run, B.b, RB, 0.8); if (!B.b.over) endT(B.run, B.b);
    const run2 = JSON.parse(JSON.stringify(B.run)); B.b = BK.loadBattle(run2, JSON.parse(JSON.stringify(BK.saveBattle(B.b)))); B.run = run2; }
  for (let t = 0; t < 80 && !A.b.over; t++) { botTurn(A.run, A.b, RA, 0.8); if (!A.b.over) endT(A.run, A.b); botTurn(B.run, B.b, RB, 0.8); if (!B.b.over) endT(B.run, B.b); }
  ok(A.b.over === B.b.over && A.run.hp === B.run.hp && A.b.turn === B.b.turn, 'しまって もどすと つづきが かわる ' + cls + i);
}
// 7) そう：上の そうから 出発すると おくりものが あり、5そうまで つづけて のぼれる
{ const r3 = BK.newRun('sou3', { sou: 3 }), r1 = BK.newRun('sou3', {});
  ok(r3.sou === 3 && r3.souPick === 6 && r3.relics.length === 2 && r3.maxHp === r1.maxHp + 16, 'そうの おくりものが おかしい');
  const rp = BK.newRun('pity', { pity: 2 }); ok(rp.relics.length === 2 && rp.maxHp === 60, 'おたすけの ほしが おかしい');
  const n1 = BK.enter(r1, BK.choices(r1)[0]), b1 = BK.startBattle(r1, n1).b; const r5 = BK.newRun('sou3', { sou: 5 }); while (r5.souPick) BK.takeSouPick(r5, null); const n5 = BK.enter(r5, BK.choices(r5)[0]), b5 = BK.startBattle(r5, n5).b;
  ok(b5.enemies.every(e => Number.isInteger(e.max)) && b5.sc > b1.sc, '上の そうの てきが 強く ない');
  let far = 0; for (let i = 0; i < 40; i++) { const r = botRun('all' + i, 1, { all: true }); ok(r.over, 'とおしの ぼうけんが おわらない'); far = Math.max(far, r.sou || 1); }
  console.log('せいかい100% の ロボット 40回：いちばん 上は ' + far + 'そうめ'); }
// 8) ほしの しれん：数が 上がるほど むずかしい・数は 整数の まま
{ const r0 = BK.newRun('sh', {}), r10 = BK.newRun('sh', { shiren: 10 }); ok(r10.maxHp === r0.maxHp - 10 && r10.deck.length === r0.deck.length + 1, 'しれんの はじまりが おかしい');
  const n0 = BK.enter(r0, BK.choices(r0)[0]), n10 = BK.enter(r10, BK.choices(r10)[0]), b0 = BK.startBattle(r0, n0).b, b10 = BK.startBattle(r10, n10).b;
  ok(b10.enemies[0].max > b0.enemies[0].max && Number.isInteger(b10.enemies[0].max), 'しれんで てきが 強く ならない');
  let w0 = 0, w10 = 0; for (let i = 0; i < 80; i++) { if (botRun('sh' + i, 1, {}).over === 'win') w0++; if (botRun('sh' + i, 1, { shiren: 10 }).over === 'win') w10++; }
  console.log('しれん 0 → クリア ' + w0 + '／80、しれん 10 → クリア ' + w10 + '／80'); ok(w10 < w0, 'しれん 10が むずかしく ない'); }
console.log(bad ? `✗ ${bad} けん` : '✓ ぼうけんたいの しくみ：ぜんぶ 合格');
process.exit(bad ? 1 : 0);
