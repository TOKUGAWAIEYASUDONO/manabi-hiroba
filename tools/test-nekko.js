#!/usr/bin/env node
// ねっこの たんげん（data/nekko.js）の 検査。node tools/test-nekko.js
// ・算数の 出せる 単元 ぜんぶに ねっこの 行が ある（新しい 単元を 足したら data/nekko.js にも 足す）
// ・ねっこは ある 単元・3つまで・自分より 上の 学年は だめ・自分じしんは だめ・ぐるぐる（循環）しない
// ・3年いじょうの 単元は ねっこが 1つ いじょう（2年の 図形の はじめ・分数の はじめ・1年の かぞえるは なくてよい）
// ・つまずいた ときの えらびかた（九九の だん・★の 少ない もの）
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const NK=require(path.join(root,'data/nekko.js'));
const ctx={window:{}}; vm.createContext(ctx);
const files=['data/kanji-grade.js','data/questions.js','data/choices.js','data/gen/core.js'];
for(const f of fs.readdirSync(path.join(root,'data/gen')).sort()) if(f!=='core.js'&&f.endsWith('.js')) files.push('data/gen/'+f);
files.push('data/units.js');
for(const f of files) vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const U=ctx.window.MH_UNITS.UNITS, BY={}; U.forEach(u=>{ BY[u.id]=u; });
const math=U.filter(u=>u.subj==='sansu'&&u.status==='ready');
const err=[];
for(const u of math) if(!(u.id in NK.R)) err.push(`ねっこの 行が ない: ${u.id}（${u.title}）`);
for(const id in NK.R){
  const u=BY[id]; if(!u||u.subj!=='sansu'){ err.push(`ない 単元: ${id}`); continue; }
  const r=NK.R[id];
  if(r.length>NK.MAX) err.push(`${id}: ねっこが ${r.length}こ（${NK.MAX}こまで）`);
  if(new Set(r).size!==r.length) err.push(`${id}: おなじ ねっこが 2かい`);
  for(const x of r){
    const v=BY[x];
    if(!v||v.subj!=='sansu'||v.status!=='ready') err.push(`${id}: ねっこ ${x} が ない（出せない）`);
    else if(v.g>u.g) err.push(`${id}（${u.g}年）: ねっこ ${x} が ${v.g}年`);
    if(x===id) err.push(`${id}: 自分じしんが ねっこ`);
  }
  if(u.g>=3&&!r.length) err.push(`${id}: 3年いじょうなのに ねっこが ない`);
}
/* ぐるぐる しない */
const seen={}, walk=(id,st)=>{ if(st.includes(id)){ err.push('ぐるぐる: '+[...st,id].join(' → ')); return; } if(seen[id]) return; seen[id]=1; for(const x of NK.R[id]||[]) walk(x,[...st,id]); };
for(const id in NK.R) walk(id,[]);
if(err.length){ console.error(err.join('\n')); process.exit(1); }

/* えらびかた */
assert.equal(NK.dan({nums:[33,7],ops:['÷']}),7);
assert.equal(NK.dan({nums:[24,6],ops:['×']}),6);
assert.equal(NK.dan({nums:[3,46],ops:['×']}),3);
assert.equal(NK.dan({nums:[33,17],ops:['÷']}),0);
assert.equal(NK.dan({nums:[3,4],ops:['+']}),0);
assert.equal(NK.dan(null),0);
const g=id=>BY[id].g;
assert.equal(NK.pick('m3-amari',{nums:[33,7],ops:['÷']},()=>0,g),'m2-kuku-7','わり算は わる数の だん');
assert.equal(NK.pick('m4-wari-21',{nums:[84,4],ops:['÷']},()=>0,g),'m2-kuku-4','2だん たどって 九九');
assert.equal(NK.pick('m2-kuku-hole',{nums:[3,7],ops:['×']},()=>0,g),'m2-kuku-low','2年の 九九の 単元は 九九の だんに しない');
const st={ 'm2-kuku-high':3, 'm2-kuku-low':1, 'm3-wari99':0 };
assert.equal(NK.pick('m3-amari',null,id=>st[id]|0,g),'m3-wari99','★の 少ない もの');
assert.equal(NK.pick('m3-amari',null,()=>3,g),'m2-kuku-high','★が 同じなら 学年の 低い もの（先に 書いた もの）');
assert.equal(NK.pick('m1-kazoeru',null),null);
assert.deepEqual(NK.roots('nai'),[]);
const n=math.filter(u=>NK.R[u.id].length).length;
console.log(`ねっこの たんげん: OK（算数 ${math.length}単元、ねっこ あり ${n}単元）`);
