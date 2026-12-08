#!/usr/bin/env node
// クラスの とっくんランキング（data/classlib.js）の 単体テスト。node tools/test-classlib.js
// ・先生：Google の ログインの しるしを たしかめる・クラスを つくる／けす・ほかの 先生の クラスは さわれない
// ・子ども：コードで 入る・自動ニックネーム・ベストだけ のこす・ランキング（上位10人＋じぶん）
// ・のこす 物：名前・メールアドレスの 列が ない・4月1日に クラスが きえる
// ・index.html：じゅんびちゅう（PUBLIC=false）・送るのは タイムアタック／サドンデスの 1回だけ
process.removeAllListeners('warning');
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const CL=require(path.join(root,'data/classlib.js'));
const { DatabaseSync } = require('node:sqlite');

(async()=>{
assert.equal(CL.PUBLIC,false,'まだ じゅんびちゅう');
/* こまかい 部品 */
assert.equal(CL.normCode(' ab-c 23x '),'ABC23X');
assert.equal(CL.okCode('ABC23X'),true); assert.equal(CL.okCode('012345'),true,'数字 6けた');
assert.equal(CL.normCode('ａｂｃ２３ｘ'),'ABC23X','全角・小文字でも'); assert.equal(CL.normCode('１２３－４５６'),'123456'); assert.equal(CL.okCode('ABC10X'),false,'0 と 1 は 使わない'); assert.equal(CL.okCode('ABC'),false);
assert.equal(CL.keyOf({x:{id:'calc'},g:3}),'calc:3');
assert.equal(CL.keyOf({x:{id:'calc'},g:3,u:{ids:['m3-amari']}}),'u:m3-amari');
assert.equal(CL.keyOf({x:{id:'calc'},g:3,u:{ids:['m3-amari','m3-kake']}}),null,'単元 2つは 入れない');
assert.equal(CL.keyOf({x:{id:'calc'},g:3,u:{ids:['m3-amari'],box:{}}}),null,'にがて ボックスは 入れない');
assert.equal(CL.keyOf({x:{id:'kanji'},g:3}),null);
assert.equal(CL.cleanScore('calc:3','sd',12),12); assert.equal(CL.cleanScore('calc:3','sd',0),null); assert.equal(CL.cleanScore('calc:3','sd',1.5),null);
assert.equal(CL.cleanScore('calc:3','ta',42.34),42.3); assert.equal(CL.cleanScore('calc:3','ta',0.2),null); assert.equal(CL.cleanScore('calc:3','n',5),null);
/* 100マス（2026-12-02）：時間だけ・40秒より はやいのは だめ */
assert.equal(CL.cleanScore('m100:add','ta',51.74),51.7); assert.equal(CL.cleanScore('m100:mul','ta',39.9),null); assert.equal(CL.cleanScore('m100:sub','sd',30),null);
assert.equal(CL.cleanScore('m100:div','ta',60),null); assert.ok(CL.KEY_RE.test('m100:add')&&!CL.KEY_RE.test('m100:'));
{ const m1=fs.readFileSync(path.join(root,'apps/100masu/index.html'),'utf8'); assert.match(m1,/data\/classlib\.js/); assert.match(m1,/data\/masu100\.js/); assert.match(m1,/hiroba-cls\.js/); }
assert.equal(CL.cleanScore('<b>','sd',5),null); assert.equal(CL.cleanScore('u:たろう','sd',5),null);
assert.equal(CL.cleanTitle(' 3年2組<script> '),'3年2組script');
assert.equal(CL.cleanTitle('あ'.repeat(30)).length,20);
const J=(y,mo,d,h=0)=>Date.UTC(y,mo-1,d,h)-9*3600e3;          // 日本時間
assert.equal(CL.expOf(J(2026,11,30,10)),J(2027,4,1),'11月に つくると 来年の 4月1日');
assert.equal(CL.expOf(J(2027,3,31,23)),J(2027,4,1),'3月31日なら つぎの 日');
assert.equal(CL.expOf(J(2027,4,1,0)),J(2028,4,1),'4月1日に つくると 1年');
{ const used=new Set(); for(let i=0;i<CL.MAX_MEM;i++){ const n=CL.pickNick(used); assert.ok(n&&!used.has(n[0])); used.add(n[0]); } }
assert.deepEqual(CL.ranked([{v:30,at:2},{v:20,at:3},{v:30,at:1}],'ta').map(x=>[x.v,x.rank]),[[20,1],[30,2],[30,2]],'同じ 数は 同じ 順位');
assert.deepEqual(CL.ranked([{v:3,at:2},{v:9,at:3}],'sd').map(x=>x.v),[9,3]);

/* Google の しるし（RS256）。にせの かぎで 署名して たしかめる */
const { subtle } = globalThis.crypto;
const kp=await subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const pub={...(await subtle.exportKey('jwk',kp.publicKey)),kid:'k1'};
const other=await subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const b64u=x=>Buffer.from(x).toString('base64url');
async function jwt(body,key=kp.privateKey,kid='k1'){ const h=b64u(JSON.stringify({alg:'RS256',kid,typ:'JWT'})), b=b64u(JSON.stringify(body));
  return h+'.'+b+'.'+b64u(await subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(h+'.'+b))); }
const CID='cid-123.apps.googleusercontent.com', NOW=J(2026,11,30,10), keys=async()=>[pub];
const good={iss:'https://accounts.google.com',aud:CID,sub:'1111',email:'sensei@example.test',exp:NOW/1000+600};
assert.deepEqual(await CL.verifyGoogle(await jwt(good),CID,NOW,keys),{sub:'1111',email:'sensei@example.test'});
assert.equal(await CL.verifyGoogle(await jwt({...good,aud:'x'}),CID,NOW,keys),null,'ちがう アプリ向け');
assert.equal(await CL.verifyGoogle(await jwt({...good,iss:'evil'}),CID,NOW,keys),null);
assert.equal(await CL.verifyGoogle(await jwt({...good,exp:NOW/1000-1}),CID,NOW,keys),null,'きれた しるし');
assert.equal(await CL.verifyGoogle(await jwt(good,other.privateKey),CID,NOW,keys),null,'ちがう かぎで 署名');
assert.equal(await CL.verifyGoogle(await jwt(good,kp.privateKey,'k9'),CID,NOW,keys),null);
{ const t=(await jwt(good)).split('.'); t[1]=b64u(JSON.stringify({...good,sub:'2222'})); assert.equal(await CL.verifyGoogle(t.join('.'),CID,NOW,keys),null,'中身を かえた'); }
assert.equal(await CL.verifyGoogle('abc',CID,NOW,keys),null);

/* D1 の かわり（node:sqlite） */
const mem=new DatabaseSync(':memory:');
const DB={prepare(sql){ const st=mem.prepare(sql); let args=[];
  const o={bind(...a){ args=a; return o; }, async run(){ st.run(...args); return {}; }, async all(){ return {results:st.all(...args).map(r=>({...r}))}; }};
  return o; }};
const env={DB,GOOGLE_CLIENT_ID:CID};
const call=async(body,tok,now=NOW)=>{ const r=await CL.handlePost(new Request('https://example.test/api/cls',{method:'POST',body:JSON.stringify(body),headers:tok?{authorization:'Bearer '+tok}:{}}),env,now,keys); return {s:r.status,j:await r.json()}; };
assert.equal((await CL.handlePost(new Request('https://x/api/cls',{method:'POST',body:'{}'}),{},NOW)).status,503,'データベースが ない');
assert.equal((await call({a:'login',cred:'dev:a'})).s,401,'CLS_DEV で なければ ためしの ログインは だめ');
assert.equal((await call({a:'mine'})).s,401,'ログインなし');
const L1=await call({a:'login',cred:await jwt(good)}); assert.equal(L1.s,200); const T1=L1.j.tok;
const L2=await call({a:'login',cred:await jwt({...good,sub:'2222',email:'b@example.test'})}); const T2=L2.j.tok;
assert.equal((await call({a:'make',title:''},T1)).s,400);
const C=(await call({a:'make',title:'3年2組'},T1)).j; assert.ok(CL.okCode(C.code)); assert.match(C.code,/^[0-9]{6}$/,'新しい コードは 数字 6けた'); assert.equal(C.exp,J(2027,4,1));
assert.equal((await call({a:'mine'},T1)).j.classes.length,1);
assert.equal((await call({a:'mine'},T2)).j.classes.length,0,'ほかの 先生の クラスは 見えない');
assert.equal((await call({a:'members',code:C.code},T2)).s,404,'ほかの 先生は さわれない');
assert.equal((await call({a:'del',code:C.code},T2)).s,404);
for(let i=1;i<CL.MAX_CLASS;i++) await call({a:'make',title:'くみ'+i},T1);
assert.equal((await call({a:'make',title:'もう1つ'},T1)).s,409,'クラスは 10こまで');

/* 子ども */
assert.equal((await call({a:'join',code:'ZZZZZZ'})).s,404);
const K1=(await call({a:'join',code:C.code.toLowerCase().replace(/(...)/,'$1-')})).j; assert.ok(K1.mid&&K1.mk&&K1.nick&&K1.emoji); assert.equal(K1.title,'3年2組');
const K2=(await call({a:'join',code:C.code})).j, K3=(await call({a:'join',code:C.code})).j;
assert.notEqual(K1.nick,K2.nick,'ニックネームは かぶらない');
const id=k=>({code:k.code,mid:k.mid,mk:k.mk});
assert.equal((await call({a:'put',...id(K1),mk:'0'.repeat(32),k:'calc:3',m:'sd',v:5})).s,404,'かぎが ちがう');
assert.equal((await call({a:'put',...id(K1),k:'calc:3',m:'sd',v:0})).s,400);
let p=await call({a:'put',...id(K1),k:'calc:3',m:'sd',v:8}); assert.deepEqual({...p.j,near:undefined,full:undefined},{up:true,best:8,rank:1,was:0,n:1,near:undefined,full:undefined}); assert.equal(p.j.full,5,'3人の クラスは 5人で 大'); assert.deepEqual(p.j.near.map(x=>[x.rank,x.me]),[[1,true]]);
p=await call({a:'put',...id(K1),k:'calc:3',m:'sd',v:5}); assert.deepEqual({...p.j,near:undefined,full:undefined},{up:false,best:8,rank:1,was:1,n:1,near:undefined,full:undefined},'ベストより 下は のこさない');
await call({a:'put',...id(K2),k:'calc:3',m:'sd',v:12},null,NOW+1);
await call({a:'put',...id(K3),k:'calc:3',m:'sd',v:8},null,NOW+2);
await call({a:'put',...id(K1),k:'u:m3-amari',m:'ta',v:50.25});
p=await call({a:'put',...id(K2),k:'u:m3-amari',m:'ta',v:40}); assert.equal(p.j.rank,1,'タイムアタックは 小さい ほうが 上');
let r=(await call({a:'rank',...id(K1),k:'calc:3',m:'sd'})).j;
assert.deepEqual(r.top.map(x=>[x.rank,x.v,x.me]),[[1,12,false],[2,8,true],[2,8,false]]);
assert.ok(r.top.every(x=>!('mid' in x)),'子どもの 画面には ほかの子の 番号を 出さない');
assert.deepEqual(r.me,{rank:2,nick:K1.nick,emoji:K1.emoji,v:8});
r=(await call({a:'rank',...id(K1)})).j; assert.deepEqual(r.kinds.map(x=>[x.k,x.m,x.n]),[['calc:3','sd',3],['u:m3-amari','ta',2]]);
assert.equal(r.kinds.find(x=>x.k==='u:m3-amari').n,2);
/* 2026-12-01：URL から 入る 前の peek */
r=await call({a:'peek',code:K1.code}); assert.equal(r.s,200); assert.deepEqual(Object.keys(r.j).sort(),['code','title']);
assert.equal((await call({a:'peek',code:'ZZZZZZ'})).s,404); assert.equal((await call({a:'peek',code:'x'})).s,400);
/* 2026-12-01：じぶんの まわり（near）・前の 順位（was）・ぜんぶの 順位（ranks） */
r=(await call({a:'rank',...id(K1),k:'calc:3',m:'sd'})).j; assert.deepEqual(r.near.map(x=>[x.rank,x.v,x.me]),[[1,12,false],[2,8,true],[2,8,false]]);
assert.ok(r.near.every(x=>!('mid' in x)));
r=(await call({a:'ranks',...id(K1)})).j; assert.deepEqual(r.ranks.map(x=>[x.k,x.m,x.rank,x.n]).sort(),[['calc:3','sd',2,3],['u:m3-amari','ta',2,2]]);
p=await call({a:'put',...id(K1),k:'u:m3-amari',m:'ta',v:39.5},null,NOW+5); assert.equal(p.j.up,true); assert.equal(p.j.was,2); assert.equal(p.j.rank,1,'2位 → 1位');
assert.deepEqual(p.j.near.map(x=>[x.rank,x.v,x.me]),[[1,39.5,true],[2,40,false]]);
r=(await call({a:'ranks',...id(K2)})).j; assert.deepEqual(r.ranks.map(x=>[x.k,x.m,x.rank,x.n]).sort(),[['calc:3','sd',1,3],['u:m3-amari','ta',2,2]]);
assert.equal((await call({a:'ranks',...id(K1),mk:'0'.repeat(32)})).s,404);
/* 先生の 画面 */
const M=(await call({a:'members',code:C.code},T1)).j; assert.equal(M.members.length,3); assert.equal(M.kinds.length,2);
const B=(await call({a:'board',code:C.code,k:'calc:3',m:'sd'},T1)).j; assert.equal(B.rows[0].mid,K2.mid);
assert.equal((await call({a:'kick',code:C.code,mid:K3.mid},T1)).s,200);
assert.equal((await call({a:'me',...id(K3)})).s,404,'外された 子');
assert.equal((await call({a:'board',code:C.code,k:'calc:3',m:'sd'},T1)).j.rows.length,2);
assert.equal((await call({a:'title',code:C.code,title:'3年2組 ひまわり'},T1)).j.title,'3年2組 ひまわり');
assert.equal((await call({a:'me',...id(K1)})).j.title,'3年2組 ひまわり');
/* のこす 物 */
const cols=t=>mem.prepare(`PRAGMA table_info(${t})`).all().map(c=>c.name).join(',');
assert.equal(cols('cl_class'),'code,who,title,made,exp'); assert.equal(cols('cl_mem'),'code,mid,mk,nick,emoji,joined'); assert.equal(cols('cl_sess'),'tok,who,exp');
const dump=JSON.stringify(['cl_sess','cl_class','cl_mem','cl_score'].map(t=>mem.prepare('SELECT * FROM '+t).all()));
assert.ok(!dump.includes('sensei@example.test')&&!dump.includes('1111'),'メールアドレス・Google の 番号は そのまま のこさない');
assert.ok(!dump.includes(T1)&&!dump.includes(K1.mk),'かぎは ハッシュだけ');
/* 子どもが ぬける */
assert.equal((await call({a:'leave',...id(K2)})).s,200); assert.equal((await call({a:'board',code:C.code,k:'calc:3',m:'sd'},T1)).j.rows.length,1);
/* 4月1日に きえる */
const APR=J(2027,4,1,0);
assert.equal((await call({a:'me',...id(K1)},null,APR)).s,404);
await call({a:'login',cred:await jwt({...good,exp:APR/1000+600})},null,APR);
assert.equal(mem.prepare('SELECT COUNT(*) AS n FROM cl_class').get().n,0,'クラスが きえた'); assert.equal(mem.prepare('SELECT COUNT(*) AS n FROM cl_score').get().n,0);
assert.equal((await call({a:'mine'},T1,NOW+31*864e5)).s,401,'ログインは 30日で きれる');
/* ログアウト・けす */
const L3=(await call({a:'login',cred:await jwt(good)})).j.tok; const C2=(await call({a:'make',title:'4年'},L3)).j;
assert.equal((await call({a:'del',code:C2.code},L3)).s,200); assert.equal((await call({a:'join',code:C2.code})).s,404);
assert.equal((await call({a:'logout'},L3)).s,200); assert.equal((await call({a:'mine'},L3)).s,401);
/* 人数の 上限 */
{ const t=(await call({a:'login',cred:await jwt(good)})).j.tok, c=(await call({a:'make',title:'大'},t)).j;
  for(let i=0;i<CL.MAX_MEM;i++) assert.equal((await call({a:'join',code:c.code})).s,200);
  assert.equal((await call({a:'join',code:c.code})).s,409,'60人まで'); }
/* 2026-12-01：クラスの きまり・2つの アカウントを つなぐ */
{ assert.equal(CL.cleanRule(null),null);
  const r0=CL.cleanRule({units:['m3-kake','<x>','m3-kake'],modes:['ta','zz'],days:[1,9,1],from:'8:15',to:'99:00',rest:1,when:'always',strict:1});
  assert.deepEqual(r0,{units:['m3-kake'],modes:['ta'],days:[1],from:'8:15',to:'15:30',rest:true,when:'always',strict:true});
  assert.deepEqual(CL.cleanRule({}).modes,['n','ta','sd','ud']); assert.equal(CL.cleanRule({}).units,null); assert.equal(CL.cleanRule({}).when,'school');
  const sc={days:[1,2,3,4,5],from:'8:15',to:'15:30'};
  assert.equal(CL.inSchool(sc,new Date(2026,11,1,10,0)),true,'火曜 10時'); assert.equal(CL.inSchool(sc,new Date(2026,11,1,15,30)),false,'おわりの 時こくは 学校の 外');
  assert.equal(CL.inSchool(sc,new Date(2026,11,6,10,0)),false,'日曜'); assert.equal(CL.inSchool(sc,new Date(2026,11,1,7,59)),false);
  const T1=(await call({a:'login',cred:await jwt(good)})).j.tok, T2=(await call({a:'login',cred:await jwt({...good,sub:'2222'})})).j.tok;
  const cc=(await call({a:'make',title:'きまり'},T1)).j;
  assert.equal((await call({a:'rule',code:cc.code,rule:{units:['m3-kake'],modes:['n','ta'],rest:true,strict:true}},T2)).s,404,'ほかの 先生は きめられない');
  const rr=await call({a:'rule',code:cc.code,rule:{units:['m3-kake'],modes:['n','ta'],rest:true,strict:true}},T1); assert.equal(rr.s,200); assert.deepEqual(rr.j.rule.units,['m3-kake']);
  assert.deepEqual((await call({a:'members',code:cc.code},T1)).j.rule.modes,['n','ta']);
  const kk=(await call({a:'join',code:cc.code})).j; const me=(await call({a:'me',code:kk.code,mid:kk.mid,mk:kk.mk})).j;
  assert.equal(me.rule.strict,true,'子どもにも きまりが とどく'); assert.equal(me.rule.rest,true);
  assert.equal((await call({a:'rule',code:cc.code,rule:null},T1)).j.rule,null); assert.equal((await call({a:'me',code:kk.code,mid:kk.mid,mk:kk.mk})).j.rule,null);
  /* 2026-12-03：先生の おすすめ（大単元・じゅぎょう／テスト） */
  assert.equal(CL.cleanPick({kind:'test',units:['m3-amari']}),null,'テストは 日が いる');
  assert.equal(CL.cleanPick({kind:'now',units:[]}),null,'小単元が いる');
  assert.deepEqual(CL.cleanPick({kind:'zz',g:3,groups:['wari','<x>'],units:['m3-amari','m3-amari','<y>'],end:'2026-13-01'}),{kind:'now',g:3,groups:['wari'],units:['m3-amari'],end:null});
  assert.equal((await call({a:'pick',code:cc.code,pick:{kind:'now',units:['m3-amari']}},T2)).s,404,'ほかの 先生は きめられない');
  assert.equal((await call({a:'pick',code:cc.code,pick:{kind:'test',units:['m3-amari']}},T1)).s,400);
  const pk=await call({a:'pick',code:cc.code,pick:{kind:'test',g:3,groups:['wari'],units:['m3-wari99','m3-amari'],end:'2026-12-08'}},T1); assert.equal(pk.s,200);
  assert.deepEqual((await call({a:'members',code:cc.code},T1)).j.pick.units,['m3-wari99','m3-amari']);
  assert.equal((await call({a:'me',code:kk.code,mid:kk.mid,mk:kk.mk})).j.pick.end,'2026-12-08','子どもにも おすすめが とどく');
  assert.equal((await call({a:'pick',code:cc.code,pick:null},T1)).j.pick,null); assert.equal((await call({a:'me',code:kk.code,mid:kk.mid,mk:kk.mk})).j.pick,null);
  /* つなぐ：アカウント3で クラスを 作って から アカウント1に つなぐ → 3で 入っても 1の クラスが 見える。3を 消しても（もう 使わなくても）1から 見える */
  const T3=(await call({a:'login',cred:await jwt({...good,sub:'3333'})})).j.tok; const c3=(await call({a:'make',title:'がっこうで つくった'},T3)).j;
  assert.equal((await call({a:'link',cred:await jwt(good)},T1)).s,409,'じぶんと おなじ');
  const lk=await call({a:'link',cred:await jwt({...good,sub:'3333'})},T1); assert.equal(lk.s,200); assert.equal(lk.j.moved,1);
  assert.ok((await call({a:'mine'},T1)).j.classes.some(x=>x.code===c3.code),'つないだ アカウントの クラスが うつる'); assert.equal((await call({a:'mine'},T1)).j.links,1);
  assert.ok((await call({a:'mine'},T3)).j.classes.some(x=>x.code===cc.code),'いままでの ログインも 同じ 先生に なる');
  const T3b=(await call({a:'login',cred:await jwt({...good,sub:'3333'})})).j.tok; assert.ok((await call({a:'mine'},T3b)).j.classes.some(x=>x.code===cc.code),'つないだ あとの ログイン');
  assert.equal((await call({a:'link',cred:'dev:x'},T1)).s,401);
  for(const x of [cc,c3]) await call({a:'del',code:x.code},T1); }
/* 2026-12-01：しょうごう（mt）。ID の 形だけ のこす・ちがう 形は はずす */
{ const T1=(await call({a:'login',cred:await jwt(good)})).j.tok; const cm=(await call({a:'make',title:'しょうごう'},T1)).j;
  const k1=(await call({a:'join',code:cm.code})).j, k2=(await call({a:'join',code:cm.code})).j, id=k=>({code:k.code,mid:k.mid,mk:k.mk});
  await call({a:'put',...id(k1),k:'calc:3',m:'sd',v:9,mt:'t-ippo'}); await call({a:'put',...id(k2),k:'calc:3',m:'sd',v:5,mt:'<b>x</b>'});
  let r=(await call({a:'rank',...id(k1),k:'calc:3',m:'sd'})).j; assert.equal(r.top[0].mt,'t-ippo'); assert.ok(!('mt' in r.top[1]),'ちがう 形は のこさない');
  await call({a:'rank',...id(k1),k:'calc:3',m:'sd',mt:null}); r=(await call({a:'rank',...id(k1),k:'calc:3',m:'sd'})).j; assert.ok(!('mt' in r.top[0]),'はずせる');
  await call({a:'del',code:cm.code},T1); }
/* 2026-12-02：アイコン（av：素体＋ぼうしの ID）と ニックネーム（ことば＋素体の 名前） */
{ const T1=(await call({a:'login',cred:await jwt(good)})).j.tok; const cm=(await call({a:'make',title:'アイコン'},T1)).j;
  const k1=(await call({a:'join',code:cm.code})).j, k2=(await call({a:'join',code:cm.code})).j, id=k=>({code:k.code,mid:k.mid,mk:k.mk});
  await call({a:'put',...id(k1),k:'calc:3',m:'sd',v:9,av:{mk:'neko',mh:'h-ribbon'}}); await call({a:'put',...id(k2),k:'calc:3',m:'sd',v:5,av:{mk:'<img>',mh:'h-ribbon'}});
  let r=(await call({a:'rank',...id(k1),k:'calc:3',m:'sd'})).j; assert.equal(r.top[0].mk,'neko'); assert.equal(r.top[0].mh,'h-ribbon'); assert.ok(!('mk' in r.top[1]),'表に ない 素体は のこさない');
  await call({a:'rank',...id(k1),k:'calc:3',m:'sd',av:{mk:'panda',mh:'<x>'}}); r=(await call({a:'rank',...id(k1),k:'calc:3',m:'sd'})).j; assert.equal(r.top[0].mk,'panda'); assert.ok(!('mh' in r.top[0]),'ちがう ぼうしは のこさない');
  await call({a:'rank',...id(k1),k:'calc:3',m:'sd'}); r=(await call({a:'rank',...id(k1),k:'calc:3',m:'sd'})).j; assert.equal(r.top[0].mk,'panda','av が なければ そのまま');
  let n=await call({a:'nick',...id(k1),w:0,sb:'neko'}); assert.equal(n.s,200); assert.equal(n.j.nick,CL.NICK_ADJ[0]+'ねこ');
  assert.equal((await call({a:'nick',...id(k2),w:0,sb:'neko'})).s,409,'おなじ 名前は だめ');
  assert.equal((await call({a:'nick',...id(k2),w:99,sb:'neko'})).s,400); assert.equal((await call({a:'nick',...id(k2),w:1,sb:'toString'})).s,400); assert.equal((await call({a:'nick',...id(k2),w:'1',sb:'neko'})).s,400);
  r=(await call({a:'rank',...id(k1),k:'calc:3',m:'sd'})).j; assert.equal(r.top[0].nick,CL.NICK_ADJ[0]+'ねこ');
  await call({a:'leave',...id(k1)}); await call({a:'del',code:cm.code},T1); }
/* 2026-12-03：週ごとの のびた・がんばり・👑（月曜 0時 日本の 時間で 区切る） */
{ assert.equal(CL.dowOf(Date.UTC(2026,10,29,15,0)),0,'日本の 月曜 0時は 月曜'); assert.equal(CL.dowOf(Date.UTC(2026,10,29,14,59)),6,'その 1分 前は 日曜');
  assert.equal(CL.weekOf(Date.UTC(2026,10,29,15,0)),CL.weekOf(Date.UTC(2026,11,6,14,59))); assert.equal(CL.weekOf(Date.UTC(2026,11,6,15,0)),CL.weekOf(Date.UTC(2026,10,29,15,0))+1);
  const T1=(await call({a:'login',cred:await jwt(good)})).j.tok; const cm=(await call({a:'make',title:'のびた'},T1)).j;
  const ks=[]; for(let i=0;i<5;i++) ks.push((await call({a:'join',code:cm.code})).j); const id=k=>({code:k.code,mid:k.mid,mk:k.mk});
  const W0=Date.UTC(2026,10,23,1), W1=Date.UTC(2026,10,30,1), W2=Date.UTC(2026,11,7,1);      // 先週（月）・こんしゅう（月）・らいしゅう（月）
  /* 先週：はじめての 記録（のびたには 入らない） */
  for(const [i,v] of [[0,40],[1,60],[2,80],[3,50]].map(([i,v])=>[i,v])) await call({a:'put',...id(ks[i]),k:'calc:3',m:'ta',v},undefined,W0);
  let w=(await call({a:'week',...id(ks[0]),prev:1},undefined,W1)).j; assert.equal(w.aw.pb.n,0,'はじめての 記録は こえたに 入らない'); assert.equal(w.aw.plays.n,4);
  /* こんしゅう：1は 60→45（15のびた）、2は 80→70→55（25）、0は 40→39（1）、3は おなじ（あそんだだけ） */
  let p=(await call({a:'put',...id(ks[1]),k:'calc:3',m:'ta',v:45},undefined,W1)).j; assert.deepEqual({...p.nobi},{rank:1,n:1,d:15,v0:60,v1:45,pb:true});
  await call({a:'put',...id(ks[2]),k:'calc:3',m:'ta',v:70},undefined,W1); p=(await call({a:'put',...id(ks[2]),k:'calc:3',m:'ta',v:55},undefined,W1+864e5)).j; assert.equal(p.nobi.d,25); assert.equal(p.nobi.v0,80,'週の はじめの ベストは かわらない'); assert.equal(p.nobi.rank,1);
  p=(await call({a:'put',...id(ks[0]),k:'calc:3',m:'ta',v:39},undefined,W1)).j; assert.equal(p.nobi.rank,3); assert.equal(p.rank,1,'はやさは 1位のまま');
  p=(await call({a:'put',...id(ks[3]),k:'calc:3',m:'ta',v:52},undefined,W1)).j; assert.ok(!p.nobi,'こえて いない 子は のびたに のらない');
  let nb=(await call({a:'nobi',...id(ks[0]),k:'calc:3',m:'ta'},undefined,W1)).j; assert.deepEqual(nb.top.map(x=>[x.rank,x.v,x.v0,x.v1]),[[1,25,80,55],[2,15,60,45],[3,1,40,39]]); assert.equal(nb.me.rank,3);
  w=(await call({a:'week',...id(ks[2])},undefined,W1+864e5)).j; assert.equal(w.aw.pb.top[0].v,2); assert.ok(w.aw.pb.top[0].me); assert.equal(w.aw.days.me.v,2,'2日 あそんだ'); assert.equal(w.aw.plays.n,4); assert.equal(w.left,6);
  assert.equal((await call({a:'nobi',...id(ks[0]),k:'calc:9',m:'ta'},undefined,W1)).s,400);
  /* らいしゅう：せんしゅうの けっかと 👑 */
  let me=(await call({a:'me',...id(ks[2])},undefined,W2)).j; assert.equal(me.last.pb,2); assert.equal(me.last.top.pb,1);
  me=(await call({a:'me',...id(ks[4])},undefined,W2)).j; assert.deepEqual(me.last.top,{}); assert.equal(me.last.pb,0,'あそんで いない 子は なし');
  nb=(await call({a:'nobi',...id(ks[0]),k:'calc:3',m:'ta'},undefined,W2)).j; assert.equal(nb.n,0,'月曜に 0から');
  const r=(await call({a:'rank',...id(ks[0]),k:'calc:3',m:'ta'},undefined,W2)).j; assert.equal(r.top.find(x=>x.v===55).cw,1,'先週の 1位に 1位の メダル'); assert.ok(r.top.every(x=>x.cw),'4人とも どれかの 賞で 3位まで');
  await call({a:'leave',...id(ks[1])},undefined,W1); nb=(await call({a:'nobi',...id(ks[0]),k:'calc:3',m:'ta'},undefined,W1)).j; assert.equal(nb.n,2,'ぬけた 子は のこさない');
  await call({a:'del',code:cm.code},T1); }
/* 2026-12-03：はやさ賞（先週の おわりの はやさで 3位まで・先週 あそんだ 子）と はじめての 1位（r1）。
   2026-12-08：人数で どんぐりを かえる（5人 未満＝なし・5人〜spFull＝小・spFull いじょう＝大。12人の クラスは spFull＝6） */
{ const T1=(await call({a:'login',cred:await jwt(good)})).j.tok; const cm=(await call({a:'make',title:'はやさ'},T1)).j;
  const ks=[]; for(let i=0;i<12;i++) ks.push((await call({a:'join',code:cm.code})).j); const id=k=>({code:k.code,mid:k.mid,mk:k.mk});
  const W0=Date.UTC(2026,10,23,1), W1=Date.UTC(2026,10,30,1);
  assert.equal(CL.spFull(12),6); assert.equal(CL.spFull(30),10); assert.equal(CL.spFull(4),5); assert.equal(CL.spGift(4,5,1),0); assert.equal(CL.spGift(5,6,1),2); assert.equal(CL.spGift(6,6,1),5);
  assert.equal(CL.weekOf(CL.weekStart(CL.weekOf(W1))),CL.weekOf(W1)); assert.equal(CL.weekOf(CL.weekStart(CL.weekOf(W1))-1),CL.weekOf(W1)-1,'週の はじめ');
  for(const [i,v] of [[0,40],[1,60],[2,80],[3,50],[4,70],[5,90]]) await call({a:'put',...id(ks[i]),k:'calc:3',m:'ta',v},undefined,W0);      // 6人＝大
  for(const [i,v] of [[6,20],[7,18],[8,16],[9,14],[10,12]]) await call({a:'put',...id(ks[i]),k:'calc:4',m:'sd',v},undefined,W0);      // 5人＝小
  await call({a:'put',...id(ks[2]),k:'calc:5',m:'sd',v:30},undefined,W0); await call({a:'put',...id(ks[3]),k:'calc:5',m:'sd',v:10},undefined,W0);      // 2人だけの 種類は 数えない
  await call({a:'put',...id(ks[2]),k:'calc:3',m:'ta',v:30},undefined,W1);      // こんしゅう 1位に なっても 先週の けっかは 80 で 数える
  await call({a:'put',...id(ks[11]),k:'calc:3',m:'ta',v:10},undefined,W1);      // こんしゅう はじめて のせた 子は 先週に 入らない
  const sp=async i=>(await call({a:'me',...id(ks[i])},undefined,W1+1000)).j;
  let m=await sp(0); assert.equal(m.last.top.sp,1); assert.equal(m.last.spg,5,'人の 多い 種類の 1位は 5'); assert.equal(m.r1,0,'いまは 1位では ない');
  m=await sp(3); assert.equal(m.last.top.sp,2); assert.equal(m.last.spg,3); m=await sp(1); assert.equal(m.last.top.sp,3); assert.equal(m.last.spg,2);
  m=await sp(6); assert.equal(m.last.top.sp,1); assert.equal(m.last.spg,2,'人の 少ない 種類の 1位は 2だけ'); assert.equal(m.r1,0,'spFull より 少ない 種類の 1位では きせかえなし');
  m=await sp(7); assert.equal(m.last.spg,1);
  m=await sp(2); assert.ok(!m.last.top.sp,'先週は 5位（2人の 種類は 数えない）');
  m=await sp(11); assert.ok(!m.last.top.sp); assert.equal(m.r1,1,'spFull いじょうで 1位');
  const r=(await call({a:'rank',...id(ks[0]),k:'calc:3',m:'ta'},undefined,W1+1000)).j; assert.ok(r.top.find(x=>x.v===50).cw,'はやさ賞の 2位に メダル'); assert.equal(r.full,6);
  { const lw=(await call({a:'week',...id(ks[0]),prev:1},undefined,W1+1000)).j; assert.deepEqual(lw.aw.sp.top.map(x=>[x.rank,x.v]),[[1,5],[1,2],[2,3],[2,1],[3,2],[3,1]],'せんしゅうの はやさ賞の 一覧（v＝どんぐり）'); assert.ok(lw.aw.sp.top[0].me); assert.equal(lw.cw,1);
    assert.ok(!(await call({a:'week',...id(ks[0])},undefined,W1+1000)).j.aw.sp,'こんしゅうには はやさ賞の 一覧なし'); }
  await call({a:'put',...id(ks[0]),k:'calc:6',m:'sd',v:9},undefined,W1); await call({a:'put',...id(ks[1]),k:'calc:6',m:'sd',v:8},undefined,W1);
  assert.equal((await sp(0)).r1,0,'2人だけの 種類で 1位でも もらえない');
  await call({a:'del',code:cm.code},T1); }
/* GET */
const g=await (await CL.handleGet(new Request('https://x/api/cls'),env)).json(); assert.deepEqual(g,{on:true,cid:CID,dev:false});
/* ためしの ログイン（手もとの 見本だけ） */
{ const env2={...env,CLS_DEV:'1'}; const r=await CL.handlePost(new Request('https://x/api/cls',{method:'POST',body:JSON.stringify({a:'login',cred:'dev:taro'})}),env2,NOW); assert.equal(r.status,200); }

/* index.html と 受けとり口 */
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.match(html,/<script src="data\/classlib\.js\?v=[0-9a-f]{8}"><\/script>/);
assert.match(html,/function clsOn\(/,'出すかどうかを きめる 所');
assert.match(fs.readFileSync(path.join(root,'functions/api/cls.js'),'utf8'),/CL\.handlePost/);
assert.ok(!/clsSend\([^)]*\bp\.name/.test(html));
console.log('test-classlib: ok');
})().catch(e=>{ console.error(e); process.exit(1); });
