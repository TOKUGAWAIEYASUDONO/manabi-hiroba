#!/usr/bin/env node
// クラスの とっくんランキングを 手もとで ためす サーバー（見本・検査用。本番では 使わない）
// node tools/cls-dev.js → http://localhost:8790 。データベースは メモリの 中（とめると きえる）。「ためしにログイン」が 出る
process.removeAllListeners('warning');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const { DatabaseSync } = require('node:sqlite');
const root=path.resolve(__dirname,'..'), CL=require(path.join(root,'data/classlib.js'));
const mem=new DatabaseSync(':memory:');
const DB={prepare(sql){ const st=mem.prepare(sql); let args=[];
  const o={bind(...a){ args=a; return o; }, async run(){ st.run(...args); return {}; }, async all(){ return {results:st.all(...args).map(r=>({...r}))}; }};
  return o; }};
const env={DB,CLS_DEV:'1',GOOGLE_CLIENT_ID:process.env.GOOGLE_CLIENT_ID||''};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json','.woff2':'font/woff2','.mp3':'audio/mpeg'};
http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://localhost');
  if(u.pathname==='/api/cls'){
    const chunks=[]; for await(const c of req) chunks.push(c);
    const r=new Request(u.href,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(chunks):undefined});
    const out=req.method==='POST'?await CL.handlePost(r,env):CL.handleGet(r,env);
    res.writeHead(out.status,{'content-type':'application/json'}); res.end(out.body?Buffer.from(await out.arrayBuffer()):undefined); return;
  }
  let f=path.join(root,decodeURIComponent(u.pathname)); if(!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,'index.html');
  if(!fs.existsSync(f)){ res.writeHead(404); return res.end(); }
  res.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(res);
}).listen(+process.env.PORT||8790,()=>console.log('http://localhost:'+(+process.env.PORT||8790)));
