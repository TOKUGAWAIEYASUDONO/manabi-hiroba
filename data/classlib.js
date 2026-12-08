/* ひらめっと クラスの とっくんランキング（クラスコード・自動ニックネーム・先生は Google で ログイン）
   - 先生：Google で ログイン → クラスを つくる → 6文字の クラスコードが 出る。クラスは つぎの 4月1日（日本時間）に 自動で きえる
   - 子ども：アカウントなし。クラスコードを 一度 入れると、自動の ニックネーム（「はやいパンダ」など）で クラスに 入る
   - とっくんの タイムアタック・サドンデスの じぶんの ベストだけを 送る（算数の 単元 1つ、または 計算の 学年）
   - サーバーに のこす もの：クラスコード・クラスの なまえ（先生が つける）・ニックネーム・ベストの 数字。
     子どもの 名前・先生の メールアドレス・接続元（IPアドレス）は のこさない。先生は Google の 番号（sub）を ハッシュに して のこすだけ
   - 先生が ニックネームの 横に 書く 名前の メモは、先生の 端末の 中だけ（mh_clsmemo）。サーバーには 送らない
   PUBLIC が false の あいだは、子どもの 画面にも 先生の 画面にも 出さない（localhost では 出る）。検査は node tools/test-classlib.js */
(function (root) {
  "use strict";
  const PUBLIC = false;                     // 公開の スイッチ（じゅんびちゅう）
  const ENDPOINT = "/api/cls";
  const KEEP = "mh_cls";                    // 子どもの 端末：{code, mid, mk, nick, emoji, title}
  const MEMO = "mh_clsmemo";                // 先生の 端末：{code:{mid:"なまえ"}}
  const TOK = "mh_clstok";                  // 先生の 端末：ログインの しるし {tok, exp, email}
  const CODE_CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // 2026-11-30 の さいしょの コード（英字＋数字。まぎらわしい 0/O・1/I は 使わない）。いまも 入れられる
  /* 2026-12-01 ユーザー「大文字小文字・半角全角で つまらないように」：新しい コードは 数字 6けた（「コードで さんか」の 数字パッドで 入る） */
  const CODE_LEN = 6;
  const MAX_CLASS = 10, MAX_MEM = 60, MAX_TITLE = 20, TOP = 10;
  const SESS_MS = 30 * 864e5;
  const NICK_ADJ = ["はやい", "かしこい", "げんきな", "つよい", "やさしい", "ひかる", "ふしぎな", "まじめな", "すごい", "のんびり"];
  const NICK_ANI = [["パンダ", "🐼"], ["ウサギ", "🐰"], ["カエル", "🐸"], ["ネコ", "🐱"], ["イヌ", "🐶"], ["キツネ", "🦊"], ["コアラ", "🐨"], ["ペンギン", "🐧"], ["トラ", "🐯"], ["ライオン", "🦁"], ["タコ", "🐙"], ["ヒヨコ", "🐤"]];
  /* 2026-12-02 ユーザー：ニックネームを「ことば＋じぶんの まなびっこ（素体）の 名前」に かえられる。素体の ID と 名前（index.html の col.sb.c.* と おなじ） */
  const SB_NAME = { neko: "ねこ", kuma: "くま", hiyoko: "ひよこ", obake: "おばけ", kyoryu: "きょうりゅう", robo: "ロボ", usagi: "うさぎ", pengin: "ペンギン", kaeru: "かえる",
    panda: "パンダ", kitsune: "きつね", hamster: "ハムスター", hitsuji: "ひつじ", tako: "たこ", uchujin: "うちゅうじん", slime: "スライム" };
  const UNIT = "[a-z][0-9]-[a-z0-9-]{1,40}";
  /* m100:add|sub|mul＝100マス計算（2026-12-02 ユーザー）。おわるまでの 時間（秒）を ta で くらべる */
  const KEY_RE = new RegExp("^(?:u:" + UNIT + "|calc:[1-6]|m100:(?:add|sub|mul))$");
  const M100_MIN = 40;                      // 100マスで 40秒より はやいのは ありえない（data/masu100.js の FLOOR_MS と おなじ）
  const MODES = ["ta", "sd"];               // タイムアタック（秒・小さいほど よい）・サドンデス（れんぞく正解の 数・大きいほど よい）

  const int = v => typeof v === "number" && Number.isInteger(v);
  const normCode = s => String(s || "").normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LEN);
  const okCode = s => typeof s === "string" && s.length === CODE_LEN && ([...s].every(c => CODE_CH.includes(c)) || /^[0-9]+$/.test(s));
  /* 1回の とっくん（index.html の P）から ランキングの 種類。とれなければ null */
  function keyOf(p) {
    if (!p || !p.x) return null;
    if (p.u) { if (p.u.box || !Array.isArray(p.u.ids) || p.u.ids.length !== 1) return null; const k = "u:" + p.u.ids[0]; return KEY_RE.test(k) ? k : null; }
    if (p.x.id === "calc" && int(p.g) && p.g >= 1 && p.g <= 6) return "calc:" + p.g;
    return null;
  }
  /* 送る 数字の 検査。だめなら null */
  function cleanScore(k, m, v) {
    if (typeof k !== "string" || !KEY_RE.test(k) || !MODES.includes(m) || typeof v !== "number" || !isFinite(v)) return null;
    if (k.startsWith("m100:") && m !== "ta") return null;             // 100マスは 時間だけ
    if (m === "sd") return int(v) && v >= 1 && v <= 1000 ? v : null;
    const t = Math.round(v * 10) / 10; return t >= (k.startsWith("m100:") ? M100_MIN : 1) && t <= 3600 ? t : null;
  }
  const better = (m, a, b) => b == null || (m === "ta" ? a < b : a > b);
  const cleanTitle = s => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, MAX_TITLE);
  /* クラスの きまり（2026-12-01 ユーザー）。
     units：やって いい 単元の ID（null＝ぜんぶ）、modes：n・ta・sd・ud（ud＝うでだめし・バトル）、
     days：学校の 曜日（0＝日〜6＝土）、from・to：学校の 時間（"8:15"）、rest：学校の 時間は ひろば・きせかえ・たんけんを おやすみ、
     when："school"＝きまりは 学校の 時間だけ／"always"＝いつも、strict：true＝えらんだ ものだけ あそべる／false＝「しゅくだい」として 出すだけ */
  const UNIT_RE = /^[a-z0-9][a-z0-9-]{0,47}$/, HM_RE = /^([01]?[0-9]|2[0-3]):([0-5][0-9])$/, RMODES = ["n", "ta", "sd", "ud"];
  function cleanRule(r) {
    if (!r || typeof r !== "object") return null;
    const o = {};
    o.units = Array.isArray(r.units) ? [...new Set(r.units.filter(x => typeof x === "string" && UNIT_RE.test(x)))].slice(0, 600) : null;
    o.modes = Array.isArray(r.modes) ? RMODES.filter(x => r.modes.includes(x)) : RMODES.slice();
    o.days = Array.isArray(r.days) ? [...new Set(r.days.filter(x => Number.isInteger(x) && x >= 0 && x <= 6))].sort() : [1, 2, 3, 4, 5];
    const hm = (v, d) => { const m = HM_RE.exec(typeof v === "string" ? v : ""); return m ? (+m[1]) + ":" + m[2] : d; };
    o.from = hm(r.from, "8:00"); o.to = hm(r.to, "15:30");
    o.rest = !!r.rest; o.when = r.when === "always" ? "always" : "school"; o.strict = !!r.strict;
    return o;
  }
  /* いま 学校の 時間か（端末の 時計。from〜to の あいだ） */
  function inSchool(rule, d) {
    if (!rule) return false; const mins = s => { const [h, m] = s.split(":"); return h * 60 + (+m); };
    const n = d.getHours() * 60 + d.getMinutes();
    return rule.days.includes(d.getDay()) && n >= mins(rule.from) && n < mins(rule.to);
  }
  /* 先生の おすすめ（2026-12-03 ユーザー）：いま 授業で やって いる／テストに 出る 大単元（まとまり）。
     kind："now"＝じゅぎょう／"test"＝テスト、g：学年、groups：まとまりの ID（算数の へやの タイル）、units：中の 小単元（先生が しぼれる）、
     end："YYYY-MM-DD"（この 日まで。テストは テストの 日）か null（先生が けすまで。じゅぎょうだけ）。
     子どもは この 小単元を とっくんすると、★が すくない ほど 多く どんぐりを もらう（data/collection.js の PK_*） */
  const GRP_RE = /^[a-z0-9-]{1,24}$/, DAY_RE = /^20[2-9][0-9]-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
  function cleanPick(p) {
    if (!p || typeof p !== "object") return null;
    const units = Array.isArray(p.units) ? [...new Set(p.units.filter(x => typeof x === "string" && UNIT_RE.test(x)))].slice(0, 120) : [];
    const groups = Array.isArray(p.groups) ? [...new Set(p.groups.filter(x => typeof x === "string" && GRP_RE.test(x)))].slice(0, 12) : [];
    if (!units.length) return null;
    const kind = p.kind === "test" ? "test" : "now", end = typeof p.end === "string" && DAY_RE.test(p.end) ? p.end : null;
    if (kind === "test" && !end) return null;
    return { kind, g: Number.isInteger(p.g) && p.g >= 1 && p.g <= 6 ? p.g : 0, groups, units, end };
  }
  /* つぎの 4月1日 0時（日本時間）。この 時に クラスは きえる */
  function expOf(now) {
    const j = new Date(now + 9 * 3600e3), y = j.getUTCFullYear() + (j.getUTCMonth() >= 3 ? 1 : 0);
    return Date.UTC(y, 3, 1) - 9 * 3600e3;
  }
  /* ニックネーム：クラスの 中で かぶらない ように えらぶ */
  function pickNick(used, rnd) {
    rnd = rnd || Math.random; const all = [];
    for (const a of NICK_ADJ) for (const [n, e] of NICK_ANI) if (!used.has(a + n)) all.push([a + n, e]);
    if (!all.length) return null;
    return all[Math.floor(rnd() * all.length) % all.length];
  }
  /* ランキング：よい 順。同じ 数なら さきに とった 子が 上。同じ 数の 子は 同じ 順位 */
  function ranked(rows, m) {
    const s = rows.slice().sort((a, b) => (m === "ta" ? a.v - b.v : b.v - a.v) || a.at - b.at);
    let last = null, r = 0; s.forEach((x, i) => { if (x.v !== last) { r = i + 1; last = x.v; } x.rank = r; }); return s;
  }

  /* ---- 文字と ハッシュ ---- */
  const enc = new TextEncoder();
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  const sha = async s => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
  const randHex = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); };
  function randCode() { let c = ""; while (c.length < CODE_LEN) { const a = new Uint8Array(16); crypto.getRandomValues(a); for (const x of a) if (x < 250 && c.length < CODE_LEN) c += String(x % 10); } return c; }
  const b64u = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  const jparse = u8 => { try { return JSON.parse(new TextDecoder().decode(u8)); } catch (e) { return null; } };

  /* ---- Google の ログインの しるし（ID トークン）を たしかめる ---- */
  let keyCache = null;
  async function googleKeys(now) {
    if (keyCache && keyCache.until > now) return keyCache.keys;
    const r = await fetch("https://www.googleapis.com/oauth2/v3/certs"); if (!r.ok) throw new Error("certs");
    const j = await r.json(); keyCache = { keys: j.keys || [], until: now + 3600e3 }; return keyCache.keys;
  }
  /* もどり：{sub, email} か null。getKeys は 検査の ときに 入れかえる */
  async function verifyGoogle(cred, cid, now, getKeys) {
    if (typeof cred !== "string" || cred.length > 4096 || !cid) return null;
    const parts = cred.split("."); if (parts.length !== 3) return null;
    let head, body, sig;
    try { head = jparse(b64u(parts[0])); body = jparse(b64u(parts[1])); sig = b64u(parts[2]); } catch (e) { return null; }
    if (!head || !body || head.alg !== "RS256" || typeof head.kid !== "string") return null;
    const keys = await (getKeys || googleKeys)(now), jwk = keys.find(k => k.kid === head.kid); if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, enc.encode(parts[0] + "." + parts[1]));
    if (!ok) return null;
    if (!["accounts.google.com", "https://accounts.google.com"].includes(body.iss) || body.aud !== cid) return null;
    if (!(body.exp * 1000 > now) || typeof body.sub !== "string" || !body.sub) return null;
    return { sub: body.sub, email: typeof body.email === "string" ? body.email : "" };
  }

  /* ---- サーバー（D1）---- */
  const SCHEMA = [
    "CREATE TABLE IF NOT EXISTS cl_sess (tok TEXT PRIMARY KEY, who TEXT NOT NULL, exp INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS cl_class (code TEXT PRIMARY KEY, who TEXT NOT NULL, title TEXT NOT NULL, made INTEGER NOT NULL, exp INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS cl_mem (code TEXT NOT NULL, mid TEXT NOT NULL, mk TEXT NOT NULL, nick TEXT NOT NULL, emoji TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (code, mid))",
    "CREATE TABLE IF NOT EXISTS cl_score (code TEXT NOT NULL, mid TEXT NOT NULL, k TEXT NOT NULL, m TEXT NOT NULL, v REAL NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (code, mid, k, m))",
    /* 2026-12-01：クラスの きまり（JSON）と、2つの Google アカウントを 同じ 先生に する つながり（alt → who。どちらも sub の ハッシュ） */
    "CREATE TABLE IF NOT EXISTS cl_rule (code TEXT PRIMARY KEY, rule TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS cl_link (alt TEXT PRIMARY KEY, who TEXT NOT NULL)",
    /* 2026-12-03：先生の おすすめ（cleanPick の JSON） */
    "CREATE TABLE IF NOT EXISTS cl_pick (code TEXT PRIMARY KEY, pick TEXT NOT NULL)",
    /* 2026-12-01：ニックネームに つける しょうごう（きせかえの s:"t" の 品の ID だけ。文字は 画面の 表から 出す） */
    "CREATE TABLE IF NOT EXISTS cl_mt (code TEXT NOT NULL, mid TEXT NOT NULL, mt TEXT NOT NULL, PRIMARY KEY (code, mid))",
    /* 2026-12-02：アイコンに する きせかえた まなびっこ（素体の ID と ぼうしの ID だけ。絵は 画面の 表から 出す） */
    "CREATE TABLE IF NOT EXISTS cl_av (code TEXT NOT NULL, mid TEXT NOT NULL, mk TEXT NOT NULL, mh TEXT, PRIMARY KEY (code, mid))",
    /* 2026-12-03 ユーザー「はやい子が1位は そのまま、じこベストを のばした子も ほめたい」：週（月曜〜日曜・日本の時間）ごとの のびた・がんばり。
       cl_wk：その週に じこベストを こえた 種類ごとの 週の はじめの ベスト v0 と いまの ベスト v1。cl_wa：その週の じこベストを こえた 回数 pb・あそんだ 回数 plays・あそんだ 曜日 dm（7ビット） */
    "CREATE TABLE IF NOT EXISTS cl_wk (code TEXT NOT NULL, mid TEXT NOT NULL, wk INTEGER NOT NULL, k TEXT NOT NULL, m TEXT NOT NULL, v0 REAL NOT NULL, v1 REAL NOT NULL, PRIMARY KEY (code, mid, wk, k, m))",
    "CREATE TABLE IF NOT EXISTS cl_wa (code TEXT NOT NULL, mid TEXT NOT NULL, wk INTEGER NOT NULL, pb INTEGER NOT NULL, plays INTEGER NOT NULL, dm INTEGER NOT NULL, PRIMARY KEY (code, mid, wk))"];
  let made = false;
  async function ensure(db) { if (!made) { for (const s of SCHEMA) await db.prepare(s).run(); made = true; } }
  const q = (db, sql, ...a) => db.prepare(sql).bind(...a);
  const all = async (db, sql, ...a) => (await q(db, sql, ...a).all()).results || [];
  const one = async (db, sql, ...a) => (await all(db, sql, ...a))[0] || null;
  const res = (status, body) => new Response(body === undefined ? null : JSON.stringify(body),
    { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  const E = (status, error) => res(status, { error });

  /* 古い クラス（4月1日を すぎた）・ログインの しるしを けす */
  async function sweep(db, now) {
    const old = "SELECT code FROM cl_class WHERE exp <= ?1";
    await q(db, "DELETE FROM cl_score WHERE code IN (" + old + ")", now).run();
    await q(db, "DELETE FROM cl_mem WHERE code IN (" + old + ")", now).run();
    await q(db, "DELETE FROM cl_rule WHERE code IN (" + old + ")", now).run();
    await q(db, "DELETE FROM cl_pick WHERE code IN (" + old + ")", now).run();
    await q(db, "DELETE FROM cl_mt WHERE code IN (" + old + ")", now).run();
    await q(db, "DELETE FROM cl_av WHERE code IN (" + old + ")", now).run();
    for (const t of ["cl_wk", "cl_wa"]) { await q(db, "DELETE FROM " + t + " WHERE code IN (" + old + ")", now).run(); await q(db, "DELETE FROM " + t + " WHERE wk < ?1", weekOf(now) - 1).run(); }      // 先週の ぶんまで のこす（「せんしゅうの けっか」）
    await q(db, "DELETE FROM cl_class WHERE exp <= ?1", now).run();
    await q(db, "DELETE FROM cl_sess WHERE exp <= ?1", now).run();
  }
  async function teacher(request, env, now) {
    const m = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get("authorization") || ""); if (!m) return null;
    const s = await one(env.DB, "SELECT who, exp FROM cl_sess WHERE tok = ?1", await sha(m[1]));
    return s && s.exp > now ? s.who : null;
  }
  async function ownClass(env, who, code, now) {
    if (!okCode(code)) return null;
    const c = await one(env.DB, "SELECT code, title, made, exp FROM cl_class WHERE code = ?1 AND who = ?2", code, who);
    return c && c.exp > now ? c : null;
  }
  async function member(env, b, now) {
    const code = b.code; if (!okCode(code) || typeof b.mid !== "string" || !/^[0-9a-f]{16}$/.test(b.mid) || typeof b.mk !== "string" || !/^[0-9a-f]{32}$/.test(b.mk)) return null;
    const r = await one(env.DB, "SELECT m.mid, m.nick, m.emoji, m.mk, c.title, c.exp FROM cl_mem m JOIN cl_class c ON c.code = m.code WHERE m.code = ?1 AND m.mid = ?2", code, b.mid);
    if (!r || r.exp <= now || r.mk !== await sha(b.mk)) return null;
    return { code, mid: r.mid, nick: r.nick, emoji: r.emoji, title: r.title, exp: r.exp };
  }
  /* 種類（単元・計算）ごとの 人数 */
  const kinds = (env, code) => all(env.DB, "SELECT k, m, COUNT(*) AS n FROM cl_score WHERE code = ?1 GROUP BY k, m ORDER BY k, m", code);
  async function board(env, code, k, m) {
    return ranked(await all(env.DB, "SELECT s.mid, s.v, s.at, m.nick, m.emoji, t.mt, v.mk, v.mh FROM cl_score s JOIN cl_mem m ON m.code = s.code AND m.mid = s.mid LEFT JOIN cl_mt t ON t.code = s.code AND t.mid = s.mid LEFT JOIN cl_av v ON v.code = s.code AND v.mid = s.mid WHERE s.code = ?1 AND s.k = ?2 AND s.m = ?3", code, k, m), m);
  }
  /* 週の 番号：日本の 時間（UTC+9）の 月曜 0時 から 1週。1970-01-01 は 木曜 */
  const weekOf = ms => Math.floor((Math.floor((ms + 9 * 36e5) / 864e5) + 3) / 7);
  const dowOf = ms => (Math.floor((ms + 9 * 36e5) / 864e5) + 3) % 7;        // 0＝月曜 〜 6＝日曜
  const AWARDS = ["pb", "days", "plays"];      // のびたで賞（じこベストを こえた 回数）・コツコツ賞（あそんだ 日）・チャレンジ賞（あそんだ 回数）
  const popc = n => { let c = 0; for (; n; n &= n - 1) c++; return c; };
  const MEMJ = "JOIN cl_mem m ON m.code = x.code AND m.mid = x.mid LEFT JOIN cl_mt t ON t.code = x.code AND t.mid = x.mid LEFT JOIN cl_av v ON v.code = x.code AND v.mid = x.mid";
  /* その週の がんばり（賞ごと）。0の 子は のせない */
  async function awardBoards(env, code, wk) {
    const rows = await all(env.DB, "SELECT x.mid, x.pb, x.plays, x.dm, m.nick, m.emoji, t.mt, v.mk, v.mh FROM cl_wa x " + MEMJ + " WHERE x.code = ?1 AND x.wk = ?2", code, wk);
    const out = {};
    for (const a of AWARDS) out[a] = ranked(rows.map(r => ({ ...r, v: a === "pb" ? r.pb : a === "days" ? popc(r.dm) : r.plays, at: 0 })).filter(r => r.v > 0), "sd");
    return out;
  }
  /* 2026-12-03 ユーザー「ランキングに応じた報酬」：はやさ賞＝先週の おわり（日曜の 夜）の はやさの ランキングで、どれかの 種類で 3位まで（3人 いじょうの 種類だけ）。
     先週 1回も あそんで いない 子は 入れない。こんしゅう 記録を こえた 子は、こんしゅうの はじめの ベスト（cl_wk の v0）で 数える。こんしゅう はじめて のせた 記録は 数えない。
     2026-12-08 ユーザー「人の 少ない 単元で かんたんに ごほうびが とれる」→ 人数で ごほうびを かえる：
     SP_MIN（5人）より 少ない 種類は なし、SP_MIN〜spFull は 小（SP_GIFT_S）、spFull（10人。クラスが 20人より 少なければ その 半分、5人より 下には しない）いじょうは 大（SP_GIFT）。
     かえす値：Map（mid → {r：順位 1〜3, g：どんぐり}）。どんぐりの 多い 方、同じなら 順位の よい 方 */
  const weekStart = wk => (7 * wk - 3) * 864e5 - 9 * 36e5;
  const SP_MIN = 5, SP_GIFT = [0, 5, 3, 2], SP_GIFT_S = [0, 2, 1, 1];      // はやさ賞の どんぐり（1位・2位・3位）。わたすのは 子どもの 端末
  const spFull = mc => Math.min(10, Math.max(SP_MIN, Math.ceil(mc / 2)));
  const spGift = (n, full, rank) => rank < 1 || rank > 3 || n < SP_MIN ? 0 : (n >= full ? SP_GIFT : SP_GIFT_S)[rank];
  async function fullOf(db, code) { const r = await one(db, "SELECT COUNT(*) AS n FROM cl_mem WHERE code = ?1", code); return spFull(r ? r.n : 0); }
  async function speedLast(env, code, now) {
    const wk = weekOf(now), t0 = weekStart(wk), out = new Map(), full = await fullOf(env.DB, code);
    const act = new Set((await all(env.DB, "SELECT mid FROM cl_wa WHERE code = ?1 AND wk = ?2 AND plays > 0", code, wk - 1)).map(r => r.mid));
    if (!act.size) return out;
    const sc = await all(env.DB, "SELECT s.mid, s.k, s.m, s.v, s.at, w.v0 FROM cl_score s JOIN cl_mem m ON m.code = s.code AND m.mid = s.mid LEFT JOIN cl_wk w ON w.code = s.code AND w.mid = s.mid AND w.k = s.k AND w.m = s.m AND w.wk = ?2 WHERE s.code = ?1", code, wk);
    const by = new Map();
    for (const r of sc) {
      const v = r.at < t0 ? r.v : r.v0 != null ? r.v0 : null; if (v == null) continue;
      const key = r.k + "|" + r.m; if (!by.has(key)) by.set(key, []); by.get(key).push({ mid: r.mid, v, at: r.at < t0 ? r.at : 0, m: r.m });
    }
    for (const rows of by.values()) {
      if (rows.length < SP_MIN) continue;
      for (const r of ranked(rows, rows[0].m)) {
        if (r.rank > 3 || !act.has(r.mid)) continue;
        const g = spGift(rows.length, full, r.rank), o = out.get(r.mid);
        if (!o || g > o.g || (g === o.g && r.rank < o.r)) out.set(r.mid, { r: r.rank, g });
      }
    }
    return out;
  }
  /* 先週の どれかの 賞（はやさ賞も）で 3位までの 子（名前の 札の メダル）。かえす値：Map（mid → いちばん よい 順位 1〜3）。
     2026-12-08 ユーザー「先週と 今週が わかりにくい」：👑（いまの 1位と おなじ 絵）を やめ、先週の 順位の メダルに */
  async function crowns(env, code, now) {
    const b = await awardBoards(env, code, weekOf(now) - 1), s = new Map(), add = (mid, r) => { if (!(s.get(mid) <= r)) s.set(mid, r); };
    for (const a of AWARDS) for (const r of b[a]) if (r.rank <= 3) add(r.mid, r.rank);
    for (const [mid, x] of await speedLast(env, code, now)) add(mid, x.r);
    return s;
  }
  /* のびた ランキング（その週・その種類）。d＝のばした 分（ta は 秒・sd は 問） */
  async function nobiBoard(env, code, wk, k, m) {
    const rows = await all(env.DB, "SELECT x.mid, x.v0, x.v1, m.nick, m.emoji, t.mt, v.mk, v.mh FROM cl_wk x " + MEMJ + " WHERE x.code = ?1 AND x.wk = ?2 AND x.k = ?3 AND x.m = ?4", code, wk, k, m);
    return ranked(rows.map(r => ({ ...r, v: Math.round((m === "ta" ? r.v0 - r.v1 : r.v1 - r.v0) * 10) / 10, at: 0 })).filter(r => r.v > 0), "sd");
  }
  const withCw = (bd, cw) => { for (const r of bd) if (cw.has(r.mid)) r.cw = cw.get(r.mid); return bd; };
  async function ruleOf(db, code) { const r = await one(db, "SELECT rule FROM cl_rule WHERE code = ?1", code); try { return r ? cleanRule(JSON.parse(r.rule)) : null; } catch (e) { return null; } }
  async function pickOf(db, code) { const r = await one(db, "SELECT pick FROM cl_pick WHERE code = ?1", code); try { return r ? cleanPick(JSON.parse(r.pick)) : null; } catch (e) { return null; } }
  const strip = r => { const o = { rank: r.rank, nick: r.nick, emoji: r.emoji, v: r.v }; if (r.mt) o.mt = r.mt; if (r.mk) { o.mk = r.mk; if (r.mh) o.mh = r.mh; } if (r.cw) o.cw = r.cw; if (r.v0 != null) { o.v0 = r.v0; o.v1 = r.v1; } return o; };
  const MT_RE = /^t-[a-z0-9-]{1,24}$/, MH_RE = /^h-[a-z0-9-]{1,24}$/;
  /* じぶんの まわり：1位・じぶんの 1つ上・じぶん・1つ下（3人に みたなければ 下を 足す）。2026-12-01 単元カード・モードえらび・リザルト用 */
  function near(bd, mid) {
    const i = bd.findIndex(x => x.mid === mid); if (i < 0) return bd.slice(0, 3).map(x => ({ ...strip(x), me: false }));
    const ix = new Set([0, i - 1, i, i + 1].filter(j => j >= 0 && j < bd.length));
    for (let j = 0; ix.size < 3 && j < bd.length; j++) ix.add(j);
    return [...ix].sort((a, b) => a - b).map(j => ({ ...strip(bd[j]), me: bd[j].mid === mid }));
  }

  /* GET /api/cls：ログインに つかう 番号（Google の クライアント ID）だけ */
  function handleGet(request, env) {
    return res(200, { on: !!(env && env.DB), cid: (env && env.GOOGLE_CLIENT_ID) || "", dev: !!(env && env.CLS_DEV === "1") });
  }
  /* POST /api/cls {a:"…"} */
  async function handlePost(request, env, now, getKeys) {
    now = now || Date.now();
    if (!env || !env.DB) return E(503, "db");
    let b; try { const t = await request.text(); if (t.length > 4096 + 512) return E(413, "big"); b = JSON.parse(t); } catch (e) { return E(400, "json"); }
    if (!b || typeof b !== "object" || typeof b.a !== "string") return E(400, "a");
    await ensure(env.DB);
    const db = env.DB, a = b.a;
    if (a === "login") {
      let u = null;
      if (env.CLS_DEV === "1" && typeof b.cred === "string" && /^dev:[a-z0-9]{1,20}$/.test(b.cred)) u = { sub: b.cred, email: b.cred.slice(4) + "@example.test" };
      else u = await verifyGoogle(b.cred, env.GOOGLE_CLIENT_ID, now, getKeys);
      if (!u) return E(401, "login");
      await sweep(db, now);
      const tok = randHex(32), exp = now + SESS_MS, w0 = await sha("cls:" + u.sub), lk = await one(db, "SELECT who FROM cl_link WHERE alt = ?1", w0);
      await q(db, "INSERT INTO cl_sess (tok, who, exp) VALUES (?1, ?2, ?3)", await sha(tok), lk ? lk.who : w0, exp).run();
      return res(200, { tok, exp, email: u.email });          // メールアドレスは 先生の 画面に 出すだけ（サーバーには のこさない）
    }
    /* peek：URL から 入る 前に クラスの 名前だけ 見せる（2026-12-01） */
    if (a === "peek") {
      const code = normCode(b.code); if (!okCode(code)) return E(400, "code");
      const c = await one(db, "SELECT title, exp FROM cl_class WHERE code = ?1", code); if (!c || c.exp <= now) return E(404, "code");
      return res(200, { code, title: c.title });
    }
    if (a === "join") {
      const code = normCode(b.code); if (!okCode(code)) return E(400, "code");
      await sweep(db, now);
      const c = await one(db, "SELECT title, exp FROM cl_class WHERE code = ?1", code); if (!c) return E(404, "code");
      const mem = await all(db, "SELECT nick FROM cl_mem WHERE code = ?1", code);
      if (mem.length >= MAX_MEM) return E(409, "full");
      const n = pickNick(new Set(mem.map(x => x.nick))); if (!n) return E(409, "full");
      const mid = randHex(8), mk = randHex(16);
      await q(db, "INSERT INTO cl_mem (code, mid, mk, nick, emoji, joined) VALUES (?1, ?2, ?3, ?4, ?5, ?6)", code, mid, await sha(mk), n[0], n[1], now).run();
      return res(200, { code, mid, mk, nick: n[0], emoji: n[1], title: c.title, exp: c.exp });
    }
    if (a === "me" || a === "put" || a === "rank" || a === "leave" || a === "ranks" || a === "nick" || a === "nobi" || a === "week") {
      const me = await member(env, b, now); if (!me) return E(404, "member");
      if ("mt" in b && a !== "leave") {      // しょうごう：ID の 形だけ たしかめる（ない・ちがう 形なら はずす）
        if (typeof b.mt === "string" && MT_RE.test(b.mt)) await q(db, "INSERT INTO cl_mt (code, mid, mt) VALUES (?1, ?2, ?3) ON CONFLICT (code, mid) DO UPDATE SET mt = excluded.mt", me.code, me.mid, b.mt).run();
        else await q(db, "DELETE FROM cl_mt WHERE code = ?1 AND mid = ?2", me.code, me.mid).run();
      }
      if ("av" in b && a !== "leave") {      // アイコン：素体の ID（表に ある 物）と ぼうしの ID の 形だけ たしかめる（ない・ちがう 形なら はずす）
        const v = b.av && typeof b.av === "object" ? b.av : null;
        if (v && typeof v.mk === "string" && Object.prototype.hasOwnProperty.call(SB_NAME, v.mk)) await q(db, "INSERT INTO cl_av (code, mid, mk, mh) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (code, mid) DO UPDATE SET mk = excluded.mk, mh = excluded.mh", me.code, me.mid, v.mk, typeof v.mh === "string" && MH_RE.test(v.mh) ? v.mh : null).run();
        else await q(db, "DELETE FROM cl_av WHERE code = ?1 AND mid = ?2", me.code, me.mid).run();
      }
      /* nick：ことば（NICK_ADJ の 番号）＋ 素体の 名前。クラスの 中で おなじ 名前は だめ（409 used） */
      if (a === "nick") {
        const w = NICK_ADJ[b.w], sb = Object.prototype.hasOwnProperty.call(SB_NAME, b.sb) ? SB_NAME[b.sb] : null;
        if (!int(b.w) || !w || !sb) return E(400, "nick");
        const nick = w + sb; if (nick === me.nick) return res(200, { nick });
        const u = await one(db, "SELECT mid FROM cl_mem WHERE code = ?1 AND nick = ?2", me.code, nick); if (u) return E(409, "used");
        await q(db, "UPDATE cl_mem SET nick = ?1 WHERE code = ?2 AND mid = ?3", nick, me.code, me.mid).run();
        return res(200, { nick });
      }
      if (a === "me") {
        /* last：せんしゅうの けっか（月曜に 子どもの 画面で 1回 見せる。どんぐりは 子どもの 端末で わたす） */
        const lw = weekOf(now) - 1, lb = await awardBoards(env, me.code, lw), last = { wk: lw, top: {}, pb: 0 };
        for (const x of AWARDS) { const r = lb[x].find(y => y.mid === me.mid); if (r) { if (r.rank <= 3) last.top[x] = r.rank; if (x === "pb") last.pb = r.v; } }
        const sp = (await speedLast(env, me.code, now)).get(me.mid); if (sp) { last.top.sp = sp.r; last.spg = sp.g; }
        /* r1：いま どれかの 種類（spFull 人 いじょう。2026-12-08 から）で 1位（はじめての 1位の きせかえ。100マスの 画面で 1位に なった 子にも ホームで わたす） */
        const r1 = await one(db, "SELECT 1 AS y FROM cl_score s WHERE s.code = ?1 AND s.mid = ?2 AND (SELECT COUNT(*) FROM cl_score t WHERE t.code = s.code AND t.k = s.k AND t.m = s.m) >= ?3 AND NOT EXISTS (SELECT 1 FROM cl_score t WHERE t.code = s.code AND t.k = s.k AND t.m = s.m AND ((s.m = 'ta' AND t.v < s.v) OR (s.m = 'sd' AND t.v > s.v)))", me.code, me.mid, await fullOf(db, me.code));
        return res(200, { nick: me.nick, emoji: me.emoji, title: me.title, exp: me.exp, rule: await ruleOf(db, me.code), pick: await pickOf(db, me.code), last, r1: r1 ? 1 : 0 });
      }
      /* nobi：その 種類の こんしゅうの のびた ランキング */
      if (a === "nobi") {
        if (typeof b.k !== "string" || !KEY_RE.test(b.k) || !MODES.includes(b.m)) return E(400, "k");
        const bd = withCw(await nobiBoard(env, me.code, weekOf(now), b.k, b.m), await crowns(env, me.code, now)), mine = bd.find(x => x.mid === me.mid);
        return res(200, { n: bd.length, top: bd.slice(0, TOP).map(x => ({ ...strip(x), me: x.mid === me.mid })), me: mine ? strip(mine) : null, near: near(bd, me.mid) });
      }
      /* week：こんしゅうの がんばり（3つの 賞）と じぶんの 数。prev＝1 で せんしゅう */
      if (a === "week") {
        const wk = weekOf(now) - (b.prev === 1 ? 1 : 0), bs = await awardBoards(env, me.code, wk), cw = await crowns(env, me.code, now), out = {};
        for (const x of AWARDS) { const bd = withCw(bs[x], cw), mine = bd.find(y => y.mid === me.mid); out[x] = { n: bd.length, top: bd.slice(0, TOP).map(y => ({ ...strip(y), me: y.mid === me.mid })), me: mine ? strip(mine) : null, near: near(bd, me.mid) }; }
        if (b.prev === 1) {      // せんしゅうの はやさ賞（どれかの 種類で 3位まで。v＝順位）
          const sp = await speedLast(env, me.code, now);
          const rows = sp.size ? (await all(db, "SELECT x.mid, x.nick, x.emoji, t.mt, v.mk, v.mh FROM cl_mem x LEFT JOIN cl_mt t ON t.code = x.code AND t.mid = x.mid LEFT JOIN cl_av v ON v.code = x.code AND v.mid = x.mid WHERE x.code = ?1", me.code)).filter(r => sp.has(r.mid)) : [];
          const bd = withCw(rows.map(r => ({ ...r, v: sp.get(r.mid).g, rank: sp.get(r.mid).r })).sort((p, q2) => p.rank - q2.rank || q2.v - p.v), cw), mine = bd.find(y => y.mid === me.mid);
          out.sp = { n: bd.length, top: bd.slice(0, TOP).map(y => ({ ...strip(y), me: y.mid === me.mid })), me: mine ? strip(mine) : null, near: [] };
        }
        const dl = Math.max(0, 7 - dowOf(now));      // のこり 日
        return res(200, { wk, left: dl, aw: out, cw: cw.get(me.mid) || 0, nick: me.nick, emoji: me.emoji, title: me.title });
      }
      if (a === "leave") {
        await q(db, "DELETE FROM cl_score WHERE code = ?1 AND mid = ?2", me.code, me.mid).run();
        await q(db, "DELETE FROM cl_mt WHERE code = ?1 AND mid = ?2", me.code, me.mid).run();
        await q(db, "DELETE FROM cl_av WHERE code = ?1 AND mid = ?2", me.code, me.mid).run();
        await q(db, "DELETE FROM cl_wk WHERE code = ?1 AND mid = ?2", me.code, me.mid).run();
        await q(db, "DELETE FROM cl_wa WHERE code = ?1 AND mid = ?2", me.code, me.mid).run();
        await q(db, "DELETE FROM cl_mem WHERE code = ?1 AND mid = ?2", me.code, me.mid).run();
        return res(200, {});
      }
      /* ranks：じぶんの 記録が ある 種類ぜんぶの 順位（単元カードに 出す。同じ 数は 同じ 順位＝ranked と おなじ） */
      if (a === "ranks") {
        const rs = await all(db, "SELECT s.k, s.m, (SELECT COUNT(*) FROM cl_score t WHERE t.code = s.code AND t.k = s.k AND t.m = s.m AND ((s.m = 'ta' AND t.v < s.v) OR (s.m = 'sd' AND t.v > s.v))) + 1 AS rank, (SELECT COUNT(*) FROM cl_score t WHERE t.code = s.code AND t.k = s.k AND t.m = s.m) AS n FROM cl_score s WHERE s.code = ?1 AND s.mid = ?2", me.code, me.mid);
        return res(200, { title: me.title, nick: me.nick, emoji: me.emoji, full: await fullOf(db, me.code), ranks: rs.map(r => ({ k: r.k, m: r.m, rank: r.rank, n: r.n })) });
      }
      if (a === "put") {
        const v = cleanScore(b.k, b.m, b.v); if (v == null) return E(400, "score");
        const old = await one(db, "SELECT v FROM cl_score WHERE code = ?1 AND mid = ?2 AND k = ?3 AND m = ?4", me.code, me.mid, b.k, b.m);
        const up = better(b.m, v, old ? old.v : null);
        let was = 0; if (up && old) { const b0 = await board(env, me.code, b.k, b.m), m0 = b0.find(x => x.mid === me.mid); was = m0 ? m0.rank : 0; }      // 記録が よくなる 前の 順位（はじめての 記録は 0）
        if (up) await q(db, "INSERT INTO cl_score (code, mid, k, m, v, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (code, mid, k, m) DO UPDATE SET v = excluded.v, at = excluded.at",
          me.code, me.mid, b.k, b.m, v, now).run();
        /* こんしゅうの がんばり：あそんだ 回数・曜日、じこベストを こえた 回数（はじめての 記録は こえたに 入れない）と のびた 分 */
        const wk = weekOf(now), pb = up && old ? 1 : 0;
        await q(db, "INSERT INTO cl_wa (code, mid, wk, pb, plays, dm) VALUES (?1, ?2, ?3, ?4, 1, ?5) ON CONFLICT (code, mid, wk) DO UPDATE SET pb = pb + excluded.pb, plays = MIN(plays + 1, 9999), dm = dm | excluded.dm",
          me.code, me.mid, wk, pb, 1 << dowOf(now)).run();
        if (pb) await q(db, "INSERT INTO cl_wk (code, mid, wk, k, m, v0, v1) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT (code, mid, wk, k, m) DO UPDATE SET v1 = excluded.v1",
          me.code, me.mid, wk, b.k, b.m, old.v, v).run();
        const cw = await crowns(env, me.code, now);
        const bd = withCw(await board(env, me.code, b.k, b.m), cw), mine = bd.find(x => x.mid === me.mid);
        const out = { full: await fullOf(db, me.code), up, best: mine ? mine.v : v, rank: mine ? mine.rank : 0, was: up ? was : (mine ? mine.rank : 0), n: bd.length, near: near(bd, me.mid) };
        const nb = await nobiBoard(env, me.code, wk, b.k, b.m), nm = nb.find(x => x.mid === me.mid);
        if (nm) out.nobi = { rank: nm.rank, n: nb.length, d: nm.v, v0: nm.v0, v1: nm.v1, pb: !!pb };
        return res(200, out);
      }
      /* rank：k・m が なければ 種類の 一覧 */
      if (b.k == null) return res(200, { title: me.title, nick: me.nick, emoji: me.emoji, full: await fullOf(db, me.code), kinds: await kinds(env, me.code) });
      if (typeof b.k !== "string" || !KEY_RE.test(b.k) || !MODES.includes(b.m)) return E(400, "k");
      const bd = withCw(await board(env, me.code, b.k, b.m), await crowns(env, me.code, now)), mine = bd.find(x => x.mid === me.mid);
      return res(200, { title: me.title, full: await fullOf(db, me.code), n: bd.length, top: bd.slice(0, TOP).map(x => ({ ...strip(x), me: x.mid === me.mid })), me: mine ? strip(mine) : null, near: near(bd, me.mid) });
    }
    /* ここから 先生（ログインが いる） */
    const who = await teacher(request, env, now); if (!who) return E(401, "login");
    if (a === "logout") { const m = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get("authorization") || ""); await q(db, "DELETE FROM cl_sess WHERE tok = ?1", await sha(m[1])).run(); return res(200, {}); }
    if (a === "mine") {
      await sweep(db, now);
      const cs = await all(db, "SELECT c.code, c.title, c.made, c.exp, (SELECT COUNT(*) FROM cl_mem m WHERE m.code = c.code) AS n FROM cl_class c WHERE c.who = ?1 ORDER BY c.made DESC", who);
      const ln = await one(db, "SELECT COUNT(*) AS n FROM cl_link WHERE who = ?1", who);
      return res(200, { classes: cs, links: ln ? ln.n : 0 });
    }
    /* link：いま ログインして いる 先生に、もう 1つの Google アカウントを つなぐ（どちらで 入っても 同じ クラス。2026-12-01 ユーザー：学校の アカウントは いずれ 使えなく なる） */
    if (a === "link") {
      let u = null;
      if (env.CLS_DEV === "1" && typeof b.cred === "string" && /^dev:[a-z0-9]{1,20}$/.test(b.cred)) u = { sub: b.cred };
      else u = await verifyGoogle(b.cred, env.GOOGLE_CLIENT_ID, now, getKeys);
      if (!u) return E(401, "login");
      const alt = await sha("cls:" + u.sub); if (alt === who) return E(409, "same");
      const lk = await one(db, "SELECT who FROM cl_link WHERE alt = ?1", alt); if (lk && lk.who === who) return res(200, { moved: 0 });
      const mv = await one(db, "SELECT COUNT(*) AS n FROM cl_class WHERE who = ?1", alt);
      await q(db, "UPDATE cl_class SET who = ?1 WHERE who = ?2", who, alt).run();      // つなぐ アカウントで 作った クラスも こちらへ
      await q(db, "UPDATE cl_link SET who = ?1 WHERE who = ?2", who, alt).run();
      await q(db, "UPDATE cl_sess SET who = ?1 WHERE who = ?2", who, alt).run();
      await q(db, "INSERT INTO cl_link (alt, who) VALUES (?1, ?2) ON CONFLICT (alt) DO UPDATE SET who = excluded.who", alt, who).run();
      return res(200, { moved: mv ? mv.n : 0 });
    }
    if (a === "make") {
      const title = cleanTitle(b.title); if (!title) return E(400, "title");
      const n = await one(db, "SELECT COUNT(*) AS n FROM cl_class WHERE who = ?1 AND exp > ?2", who, now);
      if (n && n.n >= MAX_CLASS) return E(409, "many");
      for (let i = 0; i < 8; i++) {
        const code = randCode();
        if (await one(db, "SELECT code FROM cl_class WHERE code = ?1", code)) continue;
        await q(db, "INSERT INTO cl_class (code, who, title, made, exp) VALUES (?1, ?2, ?3, ?4, ?5)", code, who, title, now, expOf(now)).run();
        return res(200, { code, title, made: now, exp: expOf(now), n: 0 });
      }
      return E(503, "code");
    }
    const c = await ownClass(env, who, b.code, now); if (!c) return E(404, "class");
    if (a === "del") {
      for (const t of ["cl_score", "cl_mem", "cl_rule", "cl_pick", "cl_mt", "cl_av", "cl_wk", "cl_wa", "cl_class"]) await q(db, "DELETE FROM " + t + " WHERE code = ?1", c.code).run();
      return res(200, {});
    }
    if (a === "title") { const t = cleanTitle(b.title); if (!t) return E(400, "title"); await q(db, "UPDATE cl_class SET title = ?1 WHERE code = ?2", t, c.code).run(); return res(200, { title: t }); }
    if (a === "members") return res(200, { ...c, members: await all(db, "SELECT mid, nick, emoji, joined FROM cl_mem WHERE code = ?1 ORDER BY joined", c.code), kinds: await kinds(env, c.code), rule: await ruleOf(db, c.code), pick: await pickOf(db, c.code) });
    if (a === "rule") {
      if (b.rule === null) { await q(db, "DELETE FROM cl_rule WHERE code = ?1", c.code).run(); return res(200, { rule: null }); }
      const r = cleanRule(b.rule); if (!r) return E(400, "rule");
      await q(db, "INSERT INTO cl_rule (code, rule) VALUES (?1, ?2) ON CONFLICT (code) DO UPDATE SET rule = excluded.rule", c.code, JSON.stringify(r)).run();
      return res(200, { rule: r });
    }
    if (a === "pick") {
      if (b.pick === null) { await q(db, "DELETE FROM cl_pick WHERE code = ?1", c.code).run(); return res(200, { pick: null }); }
      const p = cleanPick(b.pick); if (!p) return E(400, "pick");
      await q(db, "INSERT INTO cl_pick (code, pick) VALUES (?1, ?2) ON CONFLICT (code) DO UPDATE SET pick = excluded.pick", c.code, JSON.stringify(p)).run();
      return res(200, { pick: p });
    }
    if (a === "kick") {
      if (typeof b.mid !== "string") return E(400, "mid");
      await q(db, "DELETE FROM cl_score WHERE code = ?1 AND mid = ?2", c.code, b.mid).run();
      await q(db, "DELETE FROM cl_mt WHERE code = ?1 AND mid = ?2", c.code, b.mid).run();
      await q(db, "DELETE FROM cl_av WHERE code = ?1 AND mid = ?2", c.code, b.mid).run();
      for (const t of ["cl_wk", "cl_wa"]) await q(db, "DELETE FROM " + t + " WHERE code = ?1 AND mid = ?2", c.code, b.mid).run();
      await q(db, "DELETE FROM cl_mem WHERE code = ?1 AND mid = ?2", c.code, b.mid).run();
      return res(200, {});
    }
    if (a === "board") {
      if (typeof b.k !== "string" || !KEY_RE.test(b.k) || !MODES.includes(b.m)) return E(400, "k");
      return res(200, { rows: (await board(env, c.code, b.k, b.m)).map(x => ({ mid: x.mid, ...strip(x), at: x.at })) });
    }
    return E(400, "a");
  }

  const API = { weekOf, dowOf, weekStart, SP_MIN, SP_GIFT, SP_GIFT_S, spFull, spGift, AWARDS, SB_NAME, NICK_ADJ, PUBLIC, ENDPOINT, KEEP, MEMO, TOK, CODE_CH, CODE_LEN, cleanRule, cleanPick, inSchool, RMODES, MAX_CLASS, MAX_MEM, TOP, MODES, KEY_RE,
    normCode, okCode, keyOf, cleanScore, better, cleanTitle, expOf, pickNick, ranked, verifyGoogle, handleGet, handlePost,
    _reset() { made = false; keyCache = null; } };
  if (typeof module === "object" && module.exports) module.exports = API;
  if (root) root.MH_CLS = API;
})(typeof window !== "undefined" ? window : null);
