#!/usr/bin/env node
// 画面を 本物の ブラウザ（Playwright）で ひらいて、絵を とり、こわれて いないか はかる 道具。
// 見た目を 変えたら かならず これで とって、自分の 目で 見る（docs/design/VISUAL-VERIFY.md）。
//
//   node tools/ui-shot.js --out <フォルダ> [--vp pc,tab,sp] [--ls 保存データ.json] [--do "<JS>"] [--wait 800]
//                         [--full] [--motion reduce] 名前=#行き先 [名前=#行き先 ...]
//   例: node tools/ui-shot.js --out /tmp/shots home=#home kiroku=#record "ude=#ude"
//
// ・サーバーは この中で 立てる（127.0.0.1 だけ・終わると 止まる）。外へは 何も 送らない。
// ・--ls は localStorage に 入れる { "キー": 値 } の JSON（遊んだ あとの 画面を とる 時）。
// ・--do は ひらいた あとに ページの 中で 走らせる JS（ボタンを おす など）。
// ・結果は <out>/report.json にも 書く。コンソールの エラー・よこ はみ出し・小さい 文字・小さい ボタンを 数える。
// ・終了コード: コンソール エラーか よこ はみ出しが あれば 1。
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const VPS = {
  pc: { width: 1366, height: 768 },    // 学校の Chromebook
  tab: { width: 1024, height: 768 },   // タブレット（よこ）
  sp: { width: 390, height: 844 },     // スマホ
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };

function args() {
  const a = process.argv.slice(2), o = { vp: 'pc,sp', wait: 800, targets: [] };
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--full') o.full = true;
    else if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
    else o.targets.push(a[i]);
  }
  return o;
}
function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.normalize(path.join(root, p));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok(srv)));
}
// ページの 中で はかる（よこ はみ出し・小さい 文字・小さい ボタン）
function measure() {
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  const small = [], tiny = [];
  for (const el of document.querySelectorAll('button,a[href],[role=button],input,select')) {
    if (!vis(el)) continue; const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) small.push((el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 16) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  const seen = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const t = n.textContent.trim(), el = n.parentElement; if (!t || !el || seen.has(el) || !vis(el) || el.closest('rt')) continue; seen.add(el);
    const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 12) tiny.push(t.slice(0, 14) + ` ${fs}px`);
  }
  const de = document.documentElement;
  return { overflowX: de.scrollWidth - innerWidth, smallTargets: small.length, smallSample: small.slice(0, 6), tinyText: tiny.length, tinySample: tiny.slice(0, 6), emoji: (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).length };
}
(async () => {
  const o = args();
  if (!o.out || !o.targets.length) { console.error('使い方: node tools/ui-shot.js --out <フォルダ> 名前=#行き先 ...'); process.exit(2); }
  const { chromium } = require('playwright');
  fs.mkdirSync(o.out, { recursive: true });
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}/`;
  const ls = o.ls ? JSON.parse(fs.readFileSync(o.ls, 'utf8')) : null;
  const browser = await chromium.launch();
  const report = []; let bad = 0;
  for (const vn of o.vp.split(',')) {
    const vp = VPS[vn]; if (!vp) { console.error('知らない 画面サイズ: ' + vn); continue; }
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: +(o.scale || 1), hasTouch: vn !== 'pc', isMobile: vn === 'sp', reducedMotion: o.motion === 'reduce' ? 'reduce' : 'no-preference', locale: 'ja-JP' });
    if (ls) await ctx.addInitScript(d => { for (const k in d) try { localStorage.setItem(k, typeof d[k] === 'string' ? d[k] : JSON.stringify(d[k])); } catch (e) {} }, ls);
    for (const t of o.targets) {
      const i = t.indexOf('='), name = i > 0 ? t.slice(0, i) : t.replace(/[^a-z0-9]+/gi, '-'), dest = i > 0 ? t.slice(i + 1) : t;
      const page = await ctx.newPage(), errs = [];
      page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
      page.on('pageerror', e => errs.push('pageerror: ' + String(e.message).slice(0, 200)));
      page.on('requestfailed', r => errs.push('読みこめない: ' + r.url().replace(base, '')));
      await page.goto(base + (dest.startsWith('#') ? 'index.html' + dest : dest), { waitUntil: 'load' });
      await page.waitForTimeout(+o.wait);
      if (o.do) { try { await page.evaluate(o.do); } catch (e) { errs.push('--do: ' + String(e.message).slice(0, 200)); } await page.waitForTimeout(+o.wait); }
      const file = path.join(o.out, `${name}-${vn}.png`);
      await page.screenshot({ path: file, fullPage: !!o.full });
      const m = await page.evaluate(measure);
      if (errs.length || m.overflowX > 1) bad++;
      report.push({ name, vp: vn, dest, file, errors: errs, ...m });
      console.log(`${errs.length || m.overflowX > 1 ? '✗' : '✓'} ${name}-${vn}  エラー${errs.length} よこはみ出し${Math.max(0, m.overflowX)}px 小さいボタン${m.smallTargets} 小さい文字${m.tinyText} 絵文字${m.emoji}`);
      for (const e of errs.slice(0, 5)) console.log('    ' + e);
      await page.close();
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
  fs.writeFileSync(path.join(o.out, 'report.json'), JSON.stringify(report, null, 1));
  console.log(`絵と report.json: ${o.out}`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
