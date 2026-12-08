/* ひらめっと で 足した 小さな スクリプト：100マス計算の クラスランキング（2026-12-02 ユーザー）
 *
 * ・クラスに 入って いる 子だけ。おわった 画面（data-testid="result-popup"）に、クラスでの 順位を 出す。
 * ・くらべるのは 計算ごと（たし算・ひき算・かけ算）の 100マスが おわるまでの 時間。はやい 子が 上。
 * ・クラスの 記録に 入れるのは「数える回」だけ（100問・だん なし・とちゅうで やめない・9割 正解・40秒より おそい。data/masu100.js の valid）。
 *   数えない回のときは 送らずに、いまの 順位だけ 見せる。
 * ・先生の「100マス はっぴょう」（ひらめっとの 画面の 中＝iframe）では 何も しない。
 * ・クラスの しくみが まだ じゅんびちゅう（data/classlib.js の PUBLIC）の あいだは、手もと（localhost）と
 *   #teacher?clstry=1 を ひらいた 端末だけで 出る（index.html の clsOn と おなじ）。
 * ・記録（localStorage の study.records.v1）は 読むだけ。書きかえない。
 */
(function () {
  'use strict';
  try { if (window.self !== window.top) return; } catch (e) { return; }
  var CL = window.MH_CLS, M = window.MH_M100;
  if (!CL || !M) return;

  function sget(k) { try { var v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function sset(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function on() { return CL.PUBLIC || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || sget('mh_clstry') === 1; }
  function mine() { var c = sget(CL.KEEP); return c && CL.okCode(c.code) && c.mid && c.mk ? c : null; }
  if (!on()) return;

  var OPN = { add: 'たしざん', sub: 'ひきざん', mul: 'かけざん' };
  var SENT = 'mh_m100cls';          // さいごに 送った 回（同じ 回を 2どは 送らない）
  var home = new URL('../../', location.href);
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (v) { v = Math.round(v * 10) / 10; if (v < 60) return v.toFixed(1) + 'びょう'; var m = Math.floor(v / 60), s = v - m * 60; return m + 'ふん' + (s ? s.toFixed(1) + 'びょう' : ''); };

  function api(body) {
    return fetch(CL.ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'http'); e.status = r.status; throw e; } return j; }); });
  }

  function css() {
    if (document.getElementById('mh-cls-css')) return;
    var s = document.createElement('style'); s.id = 'mh-cls-css';
    s.textContent = '#mh-cls{margin:12px 0 2px;padding:10px 12px;border-radius:16px;background:linear-gradient(#fffdf2,#fff3cc);border:3px solid #8a5a2b;box-shadow:0 3px 0 #8a5a2b;color:#4a2a10;text-align:left;font-size:15px}'
      + '#mh-cls .top{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;font-weight:800}#mh-cls .tr{font-size:26px;line-height:1}'
      + '#mh-cls .big{font-size:24px;color:#b05a00}#mh-cls .arr{font-size:16px;color:#8a5a2b;font-style:normal}'
      + '#mh-cls .up{margin-left:auto;padding:2px 10px;border-radius:99px;background:#e8452c;color:#fff;font-size:13px;animation:mhclsup 1s ease-in-out infinite alternate}'
      + '@keyframes mhclsup{to{transform:scale(1.08)}}@media (prefers-reduced-motion:reduce){#mh-cls .up{animation:none}}'
      + '#mh-cls .k{font-size:13px;color:#8a5a2b;font-weight:700;margin-bottom:2px}'
      + '#mh-cls ol{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:3px}'
      + '#mh-cls li{display:grid;grid-template-columns:2.6em 1.5em minmax(0,1fr) auto;align-items:center;gap:4px;padding:2px 6px;border-radius:8px}'
      + '#mh-cls li.me{background:#ffe7a3;font-weight:800}#mh-cls .rk{font-weight:800;color:#8a5a2b}#mh-cls .nk{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '#mh-cls .nb{margin-top:6px;padding:6px 8px;border-radius:10px;background:#e9f8ea;border:2px solid #6cbf73;color:#1f5e27;font-weight:800;font-size:14px}#mh-cls .nb b{font-size:18px;color:#1f7a2e}#mh-cls .nt{margin-top:4px;font-size:13px;color:#8a5a2b}#mh-cls .gap{margin-top:4px;font-weight:800;color:#c0392b;text-align:right}'
      + '#mh-cls .ft{display:flex;justify-content:space-between;margin-top:4px;font-size:13px;color:#8a5a2b}#mh-cls .ft a{color:#8a5a2b;font-weight:800}';
    document.head.appendChild(s);
  }

  /* アイコン：きせかえた まなびっこ（素体の 絵。ぼうしは ひらめっとの 画面だけ）。なければ どうぶつ */
  var SBS = ['neko', 'kuma', 'hiyoko', 'obake', 'kyoryu', 'robo', 'usagi', 'pengin', 'kaeru', 'panda', 'kitsune', 'hamster', 'hitsuji', 'tako', 'uchujin', 'slime'];
  function ic(x) { return x.mk && SBS.indexOf(x.mk) >= 0 ? '<img src="' + home.href + 'vendor/img/soutai/' + x.mk + '-128.webp" alt="" width="24" height="24" style="width:1.6em;height:1.6em;vertical-align:middle">' : esc(x.emoji || ''); }
  function gap(rows) {
    var me = null, i; for (i = 0; i < rows.length; i++) if (rows[i].me) me = rows[i];
    if (!me) return '';
    if (me.rank === 1) return '<div class="gap">1いを まもろう！</div>';
    var up = rows.filter(function (x) { return x.rank < me.rank; }).pop(); if (!up) return '';
    return '<div class="gap">' + up.rank + 'いまで あと ' + fmt(Math.max(0.1, me.v - up.v)) + '！</div>';
  }
  function html(j, op, k, counted) {
    var rk = j.rank, was = j.was | 0;
    var badge = !j.up ? '' : !was ? 'ランキングに のったよ！' : was > rk ? '⬆ ' + (was - rk) + 'つ あがった！' : 'クラスの きろく こうしん！';
    var head = rk ? 'クラスで ' + (was && was !== rk ? '<i class="arr">' + was + 'い →</i> ' : '') + '<b class="big">' + rk + 'い</b>'
      : (counted ? 'クラスの ランキングに のるよ！' : '100もん ぜんぶ・9わり せいかいで クラスの ランキングに のるよ！');
    var near = (j.near || []).map(function (x) {
      return '<li class="' + (x.me ? 'me' : '') + '"><span class="rk">' + x.rank + 'い</span><span aria-hidden="true">' + ic(x) + '</span><span class="nk">' + esc(x.nick || '') + (x.me ? '（じぶん）' : '') + '</span><b>' + fmt(x.v) + '</b></li>';
    }).join('');
    return '<div class="k">🏫 クラスの 100マス（' + OPN[op] + '）</div>'
      + '<div class="top"><span class="tr" aria-hidden="true">🏆</span><span>' + head + '</span>' + (badge ? '<span class="up">' + badge + '</span>' : '') + '</div>'
      + (near ? '<ol>' + near + '</ol>' : '') + (rk ? gap(j.near || []) : '')
      + (j.nobi ? '<div class="nb">📈 こんしゅう のびた <b>' + j.nobi.rank + 'い</b>（−' + fmt(j.nobi.d) + '・' + j.nobi.n + 'にん ちゅう）</div>' : '')
      + (rk === 1 && j.up && j.n >= (j.full || CL.SP_MIN || 5) ? '<div class="nb">🏆 クラスで 1いに なったよ！ はじめての ときは、ホームに もどると とくべつな きせかえが もらえるよ</div>' : '')
      + (rk && !counted ? '<div class="nt">100もん ぜんぶ・9わり せいかいの かいが クラスの きろくに なるよ</div>' : '')
      + '<div class="ft"><span>' + (j.n ? j.n + 'にん ちゅう' : '') + '</span><a href="' + esc(home.href + 'index.html#crank?k=' + encodeURIComponent(k) + '&m=ta') + '">ぜんぶ みる ▶</a></div>';
  }

  /* おわった 回を 学習ログから さがす（書かれるのが すこし おくれる ことが あるので 何回か 見る） */
  function lastRun(cb, tries) {
    var now = Date.now(), raw = null; try { raw = localStorage.getItem(M.LOG_KEY || 'study.records.v1'); } catch (e) {}
    var runs = M.readRuns(raw, now), r = runs[runs.length - 1];
    if (r && Math.abs(now - r.end) < 20000) return cb(r);
    if (tries > 0) setTimeout(function () { lastRun(cb, tries - 1); }, 300); else cb(null);
  }

  function show(pop) {
    if (pop.querySelector('#mh-cls')) return;
    var c = mine(); if (!c) return;
    var box = document.createElement('div'); box.id = 'mh-cls'; box.setAttribute('role', 'status'); box.textContent = 'よみこみちゅう…';
    var area = pop.querySelector('.scroll-area') || pop;
    var t = area.querySelector('[data-testid="result-time"]');
    if (t && t.parentNode === area) area.insertBefore(box, t.nextSibling); else area.appendChild(box);
    css();
    lastRun(function (r) {
      if (!r) { box.remove(); return; }
      var k = 'm100:' + r.op, id = { code: c.code, mid: c.mid, mk: c.mk };
      var send = r.valid && sget(SENT) !== r.at;
      var p = send ? api({ a: 'put', code: id.code, mid: id.mid, mk: id.mk, k: k, m: 'ta', v: Math.round(r.ms / 100) / 10 }).then(function (j) { sset(SENT, r.at); return j; })
        : api({ a: 'rank', code: id.code, mid: id.mid, mk: id.mk, k: k, m: 'ta' }).then(function (j) { return { rank: j.me ? j.me.rank : 0, n: j.n, near: j.near || [] }; });
      p.then(function (j) { box.innerHTML = html(j, r.op, k, r.valid); },
        function (e) { if (e && e.status === 404) { sset(CL.KEEP, null); box.textContent = 'この クラスは もう ありません。'; } else box.remove(); });
    }, 10);
  }

  function look() { var pop = document.querySelector('[data-testid="result-popup"]'); if (pop) show(pop); }
  function boot() { look(); new MutationObserver(look).observe(document.getElementById('root') || document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
