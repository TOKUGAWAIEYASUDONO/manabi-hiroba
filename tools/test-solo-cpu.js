#!/usr/bin/env node
// ひとり用 バトル（たからばこ・すごろく）の CPUの つよさ（2026-11-30）。 node tools/test-solo-cpu.js
// index.html の 本物の CPUの 部分（「CPU の動き」〜 drawSide の まえ）と すごろくの raceMove を とり出し、
// 「はやい子」「ふつうの子」「ゆっくりの子」の まねを して 何回も あそばせて しらべる。
//  1) つよさ レベル：1位で 上がる・3位／4位で 下がる・2位は そのまま・上と下で とまる・こわれた 値は はじめの レベル
//  1b) 単元ごとに べつの レベル（えらぶ じゅんばんが ちがっても 同じ 単元なら 同じ）
//  2) CPUは その子の ペースに あわせる（はやい子には はやく、ゆっくりの子には ゆっくり）
//  3) 20回 つづけて あそぶと、どの子も 1位は 25〜65%（かんたんすぎず、むずかしすぎない）・4位は 30% 以下
//  4) 前より むずかしい：はやい子の 1位が 前の しくみ（90%以上）より へる
//  5) やさしいルールは 前の まま（学年の 係数・CPUの サイコロ ひかえめ）
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert(i >= 0 && j > i, '見つからない: ' + a); return html.slice(i, j); };
const cpuSrc = cut('/* --- CPU の動き --- */', 'function drawSide(){');
const raceSrc = cut('const GOAL=40, EV=', 'const raceEvMsg=');
let n = 0; const t = (name, fn) => { try { fn(); n++; console.log('ok  ' + name); } catch (e) { console.log('NG  ' + name + '\n    ' + String(e && e.stack || e).split('\n').slice(0, 4).join('\n    ')); process.exitCode = 1; } };

let seed = 7; const rand = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };      // きまった 乱数（毎回 同じ 結果）
let clock = 0; const FakeDate = { now: () => clock };
const mem = {};
const ctx = { Math: Object.create(Math), Date: FakeDate, Number, JSON, setTimeout() {}, console };
ctx.Math.random = rand;
vm.createContext(ctx);
vm.runInContext(`
  const store={get(k,d){return k in this.m?JSON.parse(this.m[k]):d},set(k,v){this.m[k]=JSON.stringify(v)},m:{}};
  const rnd=n=>Math.floor(Math.random()*n), rr=(a,b)=>a+Math.random()*(b-a), CHG=3;
  const BOTS=[{n:"パンダ",e:"🐼"},{n:"ウサギ",e:"🐰"},{n:"カエル",e:"🐸"}];
  const ruleOf=v=>v==="easy"?"easy":"normal";
  function evOf(rule){ if(ruleOf(rule)!=="easy") return EV; const e={}; for(const k in EV) if(EV[k]!=="🌀") e[k]=EV[k]; return e; }
  let M=null; function modeFinish(){}
  ${raceSrc}
  ${cpuSrc}
  this.api={store,cpuKey,mkBots,botTick,cpuLv,cpuLvSet,raceMove,setM:m=>{M=m},getM:()=>M,LVK:CPU_LVK,LV0:CPU_LV0,GOAL};
`, ctx);
const A = ctx.api;

/* 人の まね：q＝1問に かかる びょう、acc＝正解の 割合。3問 正解で ごほうび（れんぞくなら ボーナス） */
const TB = [['+10', 20], ['+20', 22], ['+30', 16], ['+50', 10], ['x2', 8], ['lose', 8], ['steal', 10], ['swap', 4], ['none', 2]];
function chestMe(me, L) {
  let r = rand() * 100, k = '+10'; for (const [kk, w] of TB) { if ((r -= w) < 0) { k = kk; break; } }
  if (k[0] === '+') me.v += +k.slice(1); else if (k === 'x2') me.v *= 2; else if (k === 'lose') me.v -= Math.round(me.v * .25);
  else if (k === 'steal') { if (L.v <= 0) me.v += 20; else { const x = Math.round(L.v * .2); L.v -= x; me.v += x; } }
  else if (k === 'swap') { if (L.v > me.v) [L.v, me.v] = [me.v, L.v]; else me.v += 20; }
}
function play(mode, g, q, acc, rule = 'normal', T = 120) {
  clock = 0;
  const M = { m: { id: mode }, g, rule, me: { v: 0 }, chg: 0, rw: 0, t0: 0, clean: true, over: false };
  A.setM(M); M.bots = A.mkBots(mode, g, rule);
  const dt = .2, jit = () => q * (.6 + rand() * .8); let next = 1.5 + jit();
  for (let s = 0; s < T && !M.finishing; s += dt) {
    clock = s * 1000; const before = M.bots.map(b => b.wait); A.botTick(dt); M.bots.forEach((b, i) => { if (b.wait > before[i]) b.moves = (b.moves || 0) + 1; });
    if (s < next || M.finishing) continue;
    if (rand() < acc) {
      M.chg++;
      if (M.chg >= 3) {
        const bonus = M.clean; M.chg = 0; M.clean = true; M.rw++; if (bonus) M.rwb = (M.rwb || 0) + 1;
        const L = [...M.bots].sort((a, b) => b.v - a.v)[0]; let extra;
        if (mode === 'chest') { chestMe(M.me, L); if (bonus) chestMe(M.me, L); extra = 3.5 + (bonus ? 1 : 0); }
        else {
          const cheer = M.bots.every(b => b.v > M.me.v + 3); let sum = cheer ? 2 : 0; for (let i = 0; i < (bonus ? 3 : 2); i++) sum += 1 + Math.floor(rand() * 6);
          let o = A.raceMove(M.me, sum, rule, L.v > M.me.v ? L : null, false); extra = 3.8;
          while (o.again && M.me.v < A.GOAL) { o = A.raceMove(M.me, 1 + Math.floor(rand() * 6), rule, null, false); extra += 5.5; }
          if (M.me.v >= A.GOAL) break;
        }
        next = s + .65 + extra + jit(); continue;
      }
      next = s + .65 + jit();
    } else { if (M.clean && M.chg > 0) M.clean = false; next = s + 1.8 + jit(); }
  }
  const ps = [M.me, ...M.bots].sort((a, b) => b.v - a.v || (a === M.me ? -1 : 1));
  return ps.indexOf(M.me) + 1;
}
const KIDS = [['はやい子', 3, .92], ['ふつうの子', 5, .85], ['ゆっくりの子', 8, .75], ['とても ゆっくりの子', 11, .65]];

t('つよさ レベル：1位で 上がる・3位／4位で 下がる・2位は そのまま・上と下で とまる', () => {
  A.store.m = {};
  assert.strictEqual(A.cpuLv('chest'), A.LV0);
  assert.deepStrictEqual([...A.cpuLvSet('chest', 1)], [A.LV0, A.LV0 + 1]);
  assert.deepStrictEqual([...A.cpuLvSet('chest', 2)], [A.LV0 + 1, A.LV0 + 1]);
  assert.deepStrictEqual([...A.cpuLvSet('chest', 4)], [A.LV0 + 1, A.LV0]);
  assert.deepStrictEqual([...A.cpuLvSet('chest', 3)], [A.LV0, A.LV0 - 1]);
  assert.strictEqual(A.cpuLv('race'), A.LV0, 'すごろくは べつに おぼえる');
  for (let i = 0; i < 40; i++) A.cpuLvSet('race', 1); assert.strictEqual(A.cpuLv('race'), A.LVK.length - 1);
  for (let i = 0; i < 40; i++) A.cpuLvSet('race', 4); assert.strictEqual(A.cpuLv('race'), 0);
  A.store.m.mh_cpulv = JSON.stringify({ chest: 99, race: 'x' });
  assert.strictEqual(A.cpuLv('chest'), A.LV0); assert.strictEqual(A.cpuLv('race'), A.LV0);
});

t('単元ごとに べつの レベル（えらぶ じゅんばんが ちがっても 同じ 単元なら 同じ）', () => {
  A.store.m = {};
  const k1 = A.cpuKey('chest', 'unit', 3, ['m3-wari', 'm3-kake']), k2 = A.cpuKey('chest', 'unit', 3, ['m3-kake', 'm3-wari']);
  const k3 = A.cpuKey('chest', 'unit', 3, ['m3-kake']), k4 = A.cpuKey('race', 'unit', 3, ['m3-kake']), k5 = A.cpuKey('chest', 'calc', 3, []), k6 = A.cpuKey('chest', 'calc', 4, []);
  assert.strictEqual(k1, k2); assert.strictEqual(new Set([k1, k3, k4, k5, k6]).size, 5);
  A.cpuLvSet(k1, 1); A.cpuLvSet(k1, 1);
  assert.strictEqual(A.cpuLv(k2), A.LV0 + 2); assert.strictEqual(A.cpuLv(k3), A.LV0); assert.strictEqual(A.cpuLv(k4), A.LV0); assert.strictEqual(A.cpuLv(k5), A.LV0);
});

t('CPUは その子の ペースに あわせる（はやい子の あいては はやく うごく）', () => {
  const rate = q => { let c = 0; for (let k = 0; k < 200; k++) { A.store.m = {}; play('chest', 4, q, .85); c += A.getM().bots.reduce((n, b) => n + b.moves, 0) / Math.max(1, clock / 1000); } return c / 200; };
  const fast = rate(3), slow = rate(9);
  assert(fast > slow * 1.6, `はやい子 ${fast.toFixed(3)}回/秒・ゆっくりの子 ${slow.toFixed(3)}回/秒`);
});

const ladder = (mode, g, q, acc, N = 120, G = 20, warm = 8) => {
  let first = 0, last = 0, cnt = 0;
  for (let k = 0; k < N; k++) { A.store.m = {}; for (let i = 0; i < G; i++) { const p = play(mode, g, q, acc); A.cpuLvSet(mode, p); if (i >= warm) { cnt++; if (p === 1) first++; if (p === 4) last++; } } }
  return [first / cnt, last / cnt];
};
for (const mode of ['chest', 'race']) for (const g of [3, 6]) t(`${mode === 'chest' ? 'たからばこ' : 'すごろく'} ${g}年：20回 あそぶと 1位は 25〜65%・4位は 30%以下`, () => {
  const out = [];
  for (const [nm, q, acc] of KIDS) { const [f, l] = ladder(mode, g, q, acc); out.push(`${nm} 1位${Math.round(f * 100)}% 4位${Math.round(l * 100)}%`);
    assert(f >= .25 && f <= .65 && l <= .30, out.join('／')); }
  console.log('    ' + out.join('／'));
});

t('前より むずかしい：はやい子でも はじめの 5回の 1位は 80% より 少ない（前の しくみでは ほぼ 毎回 1位）', () => {
  for (const mode of ['chest', 'race']) { let c = 0, all = 0;
    for (let k = 0; k < 200; k++) { A.store.m = {}; for (let i = 0; i < 5; i++) { const p = play(mode, 6, 3, .92); A.cpuLvSet(mode, p); all++; if (p === 1) c++; } }
    assert(c / all < .8, `${mode} ${Math.round(c / all * 100)}%`); }
});

t('やさしいルールは 前の まま（学年の 係数で ゆっくり・レベルを つかわない）', () => {
  A.store.m = { mh_cpulv: JSON.stringify({ chest: 14 }) };
  const b = A.mkBots('chest', 1, 'easy');
  assert(b.every(x => x.spd && x.s === undefined && x.wait >= 8 * 1.8 && x.wait <= 14 * 1.8));
  for (let k = 0; k < 50; k++) assert(play('chest', 2, 5, .85, 'easy') >= 1);
});

console.log(process.exitCode ? 'NG があります' : `ひとり用 バトルの CPU：${n} 件 OK`);
