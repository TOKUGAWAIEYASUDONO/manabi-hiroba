#!/usr/bin/env node
// ひとり用 バトル（たからばこ・すごろく）の CPUの つよさ（2026-11-30・12-01）。 node tools/test-solo-cpu.js
// index.html の 本物の CPUの 部分（「CPU の動き」〜 drawSide の まえ）と すごろくの raceMove を とり出し、
// 「はやい子」〜「とても ゆっくりの子」の まねを して 何回も あそばせて しらべる。
//  1) CPUは その子の ペースに あわせる（はやい子には はやく、ゆっくりの子には ゆっくり）
//  2) うでだめしの つよさ（やさしい・ふつう・つよい）の じゅんに 1位が とりにくい
//  3) ふつうの子：やさしいは 1位 6わり以上・ふつうは 4〜7わり・つよいは 4わり以下
//  4) 前より むずかしい：はやい子でも「ふつう」の 1位は 9わり より 少ない（前は ほぼ 毎回 1位）
//  5) やさしいルールは 前の まま（学年の 係数で ゆっくり）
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
  let M=null; function modeFinish(){} const UD_LVK=[1.35,1,0.75];      // うでだめしの やさしいルール用（index.html の UD_LVK と 同じ）
  ${raceSrc}
  ${cpuSrc}
  this.api={store,mkBots,botTick,raceMove,setM:m=>{M=m},getM:()=>M,UDK:CPU_UDK,GOAL};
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
function play(mode, g, q, acc, rule = 'normal', T = 120, lv = 2) {
  clock = 0;
  const M = { m: { id: mode }, g, rule, me: { v: 0 }, chg: 0, rw: 0, t0: 0, clean: true, over: false };
  M.lv = lv; A.setM(M); M.bots = A.mkBots(g, rule, lv);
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

t('CPUは その子の ペースに あわせる（はやい子の あいては はやく うごく）', () => {
  const rate = q => { let c = 0; for (let k = 0; k < 200; k++) { A.store.m = {}; play('chest', 4, q, .85); c += A.getM().bots.reduce((n, b) => n + b.moves, 0) / Math.max(1, clock / 1000); } return c / 200; };
  const fast = rate(3), slow = rate(9);
  assert(fast > slow * 1.6, `はやい子 ${fast.toFixed(3)}回/秒・ゆっくりの子 ${slow.toFixed(3)}回/秒`);
});

const win = (mode, g, q, acc, lv, N = 400) => { let c = 0; for (let k = 0; k < N; k++) if (play(mode, g, q, acc, 'normal', 120, lv) === 1) c++; return c / N; };
for (const mode of ['chest', 'race']) for (const g of [3, 6]) t(`${mode === 'chest' ? 'たからばこ' : 'すごろく'} ${g}年：やさしい＞ふつう＞つよい の じゅんに 1位が とりにくい`, () => {
  const out = [];
  for (const [nm, q, acc] of KIDS) { const r = [1, 2, 3].map(lv => win(mode, g, q, acc, lv)); out.push(`${nm} ${r.map(x => Math.round(x * 100)).join('/')}%`);
    assert(r[0] > r[1] && r[1] > r[2], out.join('／'));
    if (nm === 'ふつうの子') assert(r[0] >= .6 && r[1] >= .4 && r[1] <= .7 && r[2] <= .4, out.join('／'));
    if (nm === 'はやい子') assert(r[1] < .9, '前より むずかしい：' + out.join('／')); }
  console.log('    1位（やさしい/ふつう/つよい） ' + out.join('／'));
});

t('やさしいルールは 前の まま（学年の 係数で ゆっくり）', () => {
  const b = A.mkBots(1, 'easy', 2);
  assert(b.every(x => x.spd && x.s === undefined && x.wait >= 8 * 1.8 && x.wait <= 14 * 1.8 + 1e-9));
  for (let k = 0; k < 50; k++) assert(play('chest', 2, 5, .85, 'easy') >= 1);
});

console.log(process.exitCode ? 'NG があります' : `ひとり用 バトルの CPU：${n} 件 OK`);
