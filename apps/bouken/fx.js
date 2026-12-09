/* ぼうけんたいの ふだの 演出（エフェクト）。12/9 ユーザーが ためしページで「A＋B」を えらんだ。
   - A：Kenney「Particle Pack」（CC0）の 白い 光の 素材（vendor/img/fx/kenney/*.png）に 色を つけて canvas で 重ねる。ふわっと 光る 所。
   - B：mo.js（vendor/mo-1.3.0.umd.js、MIT）の ベタ塗り＋こげ茶の 太い ふちの 図形。たたく・切る・まもる の 主役。
   - どの 演出を 出すかは 表で 決める：FX_ID（ふだの id）→ FX_ART（ふだの 絵）→ kindOf()（こうげきの 形から）。
     新しい ふだの 効果や 演出を 足したら ここの 表に 1行 足し、効果音の oto.js にも 同じ 名前の 音を 足す。
   - 名前と 音（oto.js）の 対応：slash→slash, multi→swing, heavy→heavy, boom→boom, block→block, magic→magic,
     heal→buff, buff→power, weak→curse, poison→potion, thunder→thunder
   - ui.js から：BK_FX.play(名前, { stage, at:{x,y}, from:{x,y}, ang }) → 当たる 瞬間に resolve する Promise。
     mo.js が 読めない 時は A だけ、両方 ない 時は 何も しない（ui.js の 前の 演出だけ）。 */
(function (root) {
  "use strict";
  const INK = "#4a2c17";
  let base = "", ready = null;
  const IMG = {}, TINT = {};
  const NAMES = "slash_03 star_06 star_07 star_08 circle_02 circle_03 circle_05 magic_02 magic_03 light_01 light_03 spark_01 spark_05 muzzle_02 flare_01 symbol_01 fire_01 scorch_02 trace_01 trace_04 dirt_01 smoke_07 twirl_01 twirl_02".split(" ");
  function init(vendor) { base = vendor + "img/fx/kenney/"; }
  function load() {
    if (ready) return ready;
    return ready = Promise.all(NAMES.map(n => new Promise(ok => { const i = new Image(); i.onload = ok; i.onerror = ok; i.src = base + n + ".png"; IMG[n] = i; })));
  }
  function tint(n, c) {
    const k = n + c; if (TINT[k]) return TINT[k];
    const i = IMG[n]; if (!i || !i.naturalWidth) return null;
    const t = document.createElement("canvas"); t.width = i.naturalWidth; t.height = i.naturalHeight;
    const g = t.getContext("2d"); g.drawImage(i, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = c; g.fillRect(0, 0, t.width, t.height);
    return (TINT[k] = t);
  }

  /* ---------- 重ねる 板（たたかいの 画面が 作り直されたら つけ直す） ---------- */
  let stage = null, cv = null, cx = null, moL = null, raf = 0;
  function layer(st) {
    stage = st;
    if (!cv || !cv.isConnected || cv.parentNode !== st) {
      cv = document.createElement("canvas"); cv.width = 1366; cv.height = 768; cv.className = "fxcv"; cx = cv.getContext("2d");
      moL = document.createElement("div"); moL.className = "fxmo";
      st.append(cv, moL);
    }
  }
  const parts = []; let T = 0, last = 0;
  const EZ = { lin: k => k, out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k };
  const R = (a, b) => a + Math.random() * (b - a);
  /* p: { t:素材, c:色, x,y, x1,y1, s:[大きさ], r:[角度], a:[こさ], sy:たて, dur, d:おくれ, b:"lighter", e:動きかた, g:おちる } */
  function sp(p) { p.st = T + (p.d || 0); p.dur = p.dur || 300; parts.push(p); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  /* ふちつき：うすい こげ茶の かげ → 色 → 白い 芯 */
  function edge(p) {
    sp(Object.assign({}, p, { c: INK, s: p.s.map(v => v * 1.05), a: (p.a || [1, 0]).map(v => v * .5) }));
    sp(Object.assign({}, p)); sp(Object.assign({}, p, { s: p.s.map(v => v * .97) }));
    sp(Object.assign({}, p, { c: "#fff", s: p.s.map(v => v * .82), b: "lighter", a: (p.a || [1, 0]).map(v => v * .8) }));
  }
  function frame(now) {
    T += Math.min(50, now - last); last = now;
    if (!cv || !cv.isConnected) { parts.length = 0; raf = 0; return; }
    cx.clearRect(0, 0, 1366, 768);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i], k = (T - p.st) / p.dur;
      if (k < 0) continue; if (k >= 1) { parts.splice(i, 1); continue; }
      const img = tint(p.t, p.c || "#fff"); if (!img) continue;
      const e = (EZ[p.e] || EZ.out)(k), a = p.a || [1, 0], s = p.s || [1, 1], r = p.r || [0, 0];
      const x = p.x + ((p.x1 ?? p.x) - p.x) * e, y = p.y + ((p.y1 ?? p.y) - p.y) * e + (p.g ? p.g * k * k : 0);
      const al = (a[0] + (a[1] - a[0]) * (p.ae ? EZ[p.ae](k) : k)) * Math.min(1, k / .08), w = 256 * (s[0] + (s[1] - s[0]) * e);
      cx.save(); cx.globalAlpha = Math.max(0, Math.min(1, al)); cx.globalCompositeOperation = p.b || "source-over";
      cx.translate(x, y); cx.rotate((r[0] + (r[1] - r[0]) * e) * Math.PI / 180); cx.scale(1, p.sy || 1);
      cx.drawImage(img, -w / 2, -w / 2, w, w); cx.restore();
    }
    raf = parts.length ? requestAnimationFrame(frame) : 0;
    if (!raf) cx.clearRect(0, 0, 1366, 768);
  }

  /* ---------- B：mo.js の 図形 ---------- */
  let shapesDone = false;
  function starPath(n, ro, ri) { let d = ""; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? ri : ro; d += (i ? "L" : "M") + (50 + Math.cos(a) * rr).toFixed(1) + "," + (50 + Math.sin(a) * rr).toFixed(1); } return d + "Z"; }
  const SH = {
    crescent: "M4,78 C24,26 64,6 96,14 C70,22 38,44 20,76 Z",
    kira: "M50,2 C54,38 62,46 98,50 C62,54 54,62 50,98 C46,62 38,54 2,50 C38,46 46,38 50,2 Z",
    star5: starPath(5, 48, 21), boom: starPath(9, 49, 30),
    shield: "M50,4 L92,18 C92,58 78,82 50,96 C22,82 8,58 8,18 Z",
    heart: "M50,90 C18,68 4,48 12,28 C20,10 42,10 50,28 C58,10 80,10 88,28 C96,48 82,68 50,90 Z",
    up: "M50,4 L94,50 L66,50 L66,96 L34,96 L34,50 L6,50 Z",
    down: "M50,96 L94,50 L66,50 L66,4 L34,4 L34,50 L6,50 Z",
    bolt: "M62,2 L18,56 L44,56 L32,98 L84,38 L56,38 L74,2 Z",
    drop: "M50,4 C66,30 80,48 80,64 C80,82 66,96 50,96 C34,96 20,82 20,64 C20,48 34,30 50,4 Z",
    cloud: "M22,78 C6,78 4,56 18,52 C12,34 34,24 44,34 C50,16 76,18 78,38 C96,36 100,60 86,70 C92,82 72,90 64,82 C56,94 34,92 30,82 C28,80 24,78 22,78 Z",
  };
  const hasMo = () => typeof root.mojs !== "undefined";
  function shapes() {
    if (shapesDone || !hasMo()) return; shapesDone = true;
    for (const k in SH) { const d = SH[k]; root.mojs.addShape(k, class extends root.mojs.CustomShape { getShape() { return `<path d="${d}"/>`; } getLength() { return 300; } }); }
  }
  function mo(o) {
    if (!hasMo()) return; shapes();
    if (o.opacity && typeof o.opacity === "object" && !o.opacity.easing) o.opacity = Object.assign({ easing: "cubic.in" }, o.opacity);
    const sh = new root.mojs.Shape(Object.assign({ parent: moL, isShowEnd: false, stroke: INK, strokeWidth: 5, fill: "#fff" }, o));
    sh.then({ onComplete() { try { sh.el.remove(); } catch (e) {} } }).play();
  }
  function burst(o, ch) {
    if (!hasMo()) return; shapes();
    const b = new root.mojs.Burst(Object.assign({ parent: moL, isShowEnd: false }, o, { children: Object.assign({ stroke: INK, strokeWidth: 4, isShowEnd: false }, ch) }));
    b.play(); setTimeout(() => { try { b.el.remove(); } catch (e) {} }, (ch.duration || 450) + (ch.delay || 0) + 200);
  }
  function lines(x, y, r0, r1, n, col, w, dur, delay) {
    const ang = R(0, 40);
    burst({ left: x, top: y, radius: { [r0]: r1 }, count: n, angle: ang }, { shape: "line", radius: { 34: 10 }, scale: 1, stroke: INK, strokeWidth: w + 5, strokeLinecap: "round", duration: dur, delay: delay || 0, easing: "quad.out" });
    burst({ left: x, top: y, radius: { [r0]: r1 }, count: n, angle: ang }, { shape: "line", radius: { 34: 10 }, scale: 1, stroke: col, strokeWidth: w, strokeLinecap: "round", duration: dur, delay: delay || 0, easing: "quad.out" });
  }

  /* ---------- 演出（A と B を いっしょに 出す。hit＝当たる までの ms） ---------- */
  const K = {
    slash: { hit: 90, run(t, o) { const ang = o.ang ?? -30;
      edge({ t: "slash_03", c: "#ffe27a", x: t.x - 40, y: t.y - 20, x1: t.x + 30, y1: t.y + 10, s: [.7, 1.35], r: [ang - 40, ang + 25], a: [1, 0], ae: "in", dur: 260 });
      sp({ t: "star_07", c: "#fff6c8", x: t.x, y: t.y, s: [.3, 1.4], a: [1, 0], b: "lighter", dur: 220, d: 70 });
      for (let i = 0; i < 7; i++) { const a = R(0, 6.28), d = R(90, 170); sp({ t: "star_06", c: "#ffd34d", x: t.x, y: t.y, x1: t.x + Math.cos(a) * d, y1: t.y + Math.sin(a) * d, s: [.32, .05], r: [0, 90], a: [1, 0], b: "lighter", dur: R(300, 420), d: 70 }); }
      mo({ shape: "crescent", left: t.x, top: t.y, radius: 120, angle: { [ang - 50]: ang + 10 }, scale: { .4: 1.15 }, opacity: { 1: 0 }, fill: "#fffbe8", strokeWidth: 3, duration: 280, easing: "cubic.out" });
      mo({ shape: "kira", left: t.x + 10, top: t.y, radius: 54, fill: "#ffe14a", scale: { 0: 1 }, opacity: { 1: 0 }, angle: { 0: 45 }, duration: 260, delay: 60, easing: "back.out" });
      lines(t.x, t.y, 30, 150, 8, "#fff3b0", 6, 320, 60);
    } },
    heavy: { hit: 120, run(t) {
      sp({ t: "light_01", c: "#fff2b0", x: t.x, y: t.y, s: [.6, 2.6], a: [.9, 0], b: "lighter", dur: 380 });
      sp({ t: "scorch_02", c: "#ffb347", x: t.x, y: t.y, s: [.5, 1.5], r: [0, 40], a: [1, 0], b: "lighter", dur: 380 });
      for (let i = 0; i < 12; i++) { const a = R(3.4, 6.0); sp({ t: "dirt_01", c: "#8a5a32", x: t.x, y: t.y + 60, x1: t.x + Math.cos(a) * R(120, 230), y1: t.y + 60 + Math.sin(a) * R(80, 160), g: 260, s: [.22, .1], r: [0, R(-180, 180)], a: [1, 0], ae: "in", dur: R(450, 650) }); }
      mo({ shape: "boom", left: t.x, top: t.y, radius: 130, fill: "#ffd84a", strokeWidth: 6, scale: { .2: 1 }, angle: { 0: 12 }, opacity: { 1: 0 }, duration: 380, easing: "back.out" });
      mo({ shape: "boom", left: t.x, top: t.y, radius: 80, fill: "#fff", strokeWidth: 0, scale: { .2: 1 }, angle: { 0: 12 }, opacity: { 1: 0 }, duration: 340, easing: "back.out" });
      mo({ shape: "circle", left: t.x, top: t.y + 50, radius: { 20: 190 }, radiusY: { 8: 70 }, fill: "none", stroke: "#fff", strokeWidth: { 16: 0 }, duration: 420, easing: "cubic.out" });
    } },
    boom: { hit: 140, run(t) {
      sp({ t: "light_01", c: "#ffe9a0", x: t.x, y: t.y, s: [.5, 3], a: [1, 0], b: "lighter", dur: 400 });
      for (let i = 0; i < 6; i++) sp({ t: "fire_01", c: i % 2 ? "#ff8a3a" : "#ffd04a", x: t.x + R(-90, 90), y: t.y + R(-60, 60), s: [.3, R(.9, 1.3)], r: [0, R(-60, 60)], a: [1, 0], ae: "in", b: "lighter", dur: R(380, 520), d: i * 40 });
      for (let i = 0; i < 5; i++) sp({ t: "smoke_07", c: "#9a8f88", x: t.x + R(-100, 100), y: t.y + R(-40, 40), y1: t.y - 120, s: [.4, 1.1], a: [.6, 0], dur: 800, d: 200 + i * 40 });
      mo({ shape: "boom", left: t.x, top: t.y, radius: 170, fill: "#ffb03a", strokeWidth: 7, scale: { .2: 1 }, angle: { 0: -10 }, opacity: { 1: 0 }, duration: 420, easing: "back.out" });
      mo({ shape: "boom", left: t.x, top: t.y, radius: 115, fill: "#ffe066", strokeWidth: 0, scale: { .2: 1 }, angle: { 0: -10 }, opacity: { 1: 0 }, duration: 400, easing: "back.out" });
      for (let i = 0; i < 5; i++) mo({ shape: "cloud", left: t.x + R(-130, 130), top: t.y + R(-60, 60), radius: R(45, 65), fill: i % 2 ? "#ffe066" : "#fff", strokeWidth: 6, scale: { 0: 1 }, opacity: { 1: 0 }, duration: R(420, 560), delay: 60 + i * 40, easing: "back.out" });
      lines(t.x, t.y, 70, 260, 12, "#ffcf3f", 8, 360, 0);
    } },
    block: { hit: 160, run(t) {
      sp({ t: "circle_03", c: "#6fd3ff", x: t.x + 70, y: t.y, s: [.4, 1.5], a: [1, 0], ae: "in", b: "lighter", dur: 520 });
      sp({ t: "magic_03", c: "#e8fbff", x: t.x + 70, y: t.y, s: [.3, 1.3], r: [0, 45], a: [1, 0], b: "lighter", dur: 520 });
      mo({ shape: "shield", left: t.x + 70, top: t.y, radius: 90, fill: "#8fdcff", strokeWidth: 7, scale: { 0: 1 }, opacity: { 1: 0 }, duration: 800, easing: "elastic.out" });
      mo({ shape: "star5", left: t.x + 70, top: t.y - 4, radius: 32, fill: "#ffe14a", strokeWidth: 5, scale: { 0: 1 }, opacity: { 1: 0 }, angle: { [-40]: 0 }, duration: 800, delay: 80, easing: "elastic.out" });
      burst({ left: t.x + 70, top: t.y, radius: { 60: 150 }, count: 6 }, { shape: "kira", radius: { 16: 0 }, fill: "#fff", strokeWidth: 3, duration: 500, delay: 200 });
    } },
    magic: { hit: 560, run(t, o) { const f = o.from || t;
      sp({ t: "magic_02", c: "#ffe27a", x: f.x, y: f.y + 120, s: [.4, 1.2], sy: .35, r: [0, 120], a: [1, 0], ae: "in", dur: 700 });
      for (let i = 0; i < 6; i++) sp({ t: "star_08", c: "#fff1a8", x: f.x + R(-70, 70), y: f.y + 110, y1: f.y - R(40, 140), s: [.25, .08], r: [0, 180], a: [1, 0], b: "lighter", dur: 500, d: i * 50 });
      for (let i = 0; i < 4; i++) sp({ t: "flare_01", c: "#ffe9a0", x: f.x + 80, y: f.y - 20, x1: t.x, y1: t.y, s: [1.6 - i * .3, 1.2 - i * .25], a: [1, .8], b: "lighter", e: "in", dur: 300, d: 260 + i * 25 });
      mo({ shape: "star5", left: f.x + 80, top: f.y - 20, radius: 40, fill: "#ffe14a", strokeWidth: 5, x: { 0: t.x - f.x - 80 }, y: { 0: t.y - f.y + 20 }, angle: { 0: 540 }, scale: { .5: 1 }, duration: 320, delay: 240, easing: "quad.in" });
      sp({ t: "star_06", c: "#ffd34d", x: t.x, y: t.y, s: [.4, 1.7], r: [0, 45], a: [1, 0], b: "lighter", dur: 360, d: 560 });
      burst({ left: t.x, top: t.y, radius: { 20: 170 }, count: 7 }, { shape: "star5", radius: { 22: 6 }, fill: ["#ffe14a", "#fff", "#ffb4d8"], strokeWidth: 4, angle: { 0: 200 }, duration: 600, delay: 560 });
      mo({ shape: "kira", left: t.x, top: t.y, radius: 80, fill: "#fff", strokeWidth: 4, scale: { 0: 1 }, opacity: { 1: 0 }, duration: 320, delay: 560, easing: "back.out" });
    } },
    heal: { hit: 200, run(t) {
      sp({ t: "light_03", c: "#9dffa8", x: t.x, y: t.y, s: [.6, 1.6], a: [.8, 0], b: "lighter", dur: 800 });
      for (let i = 0; i < 10; i++) sp({ t: "star_06", c: "#d6ffd9", x: t.x + R(-110, 110), y: t.y + R(0, 120), y1: t.y - R(60, 200), s: [.3, .05], a: [1, 0], b: "lighter", dur: 800, d: i * 50 });
      for (let i = 0; i < 5; i++) mo({ shape: "heart", left: t.x + R(-90, 90), top: t.y + R(30, 90), radius: R(30, 40), fill: "#ff7aa8", strokeWidth: 5, y: { 0: -R(120, 200) }, scale: { 0: 1 }, opacity: { 1: 0 }, duration: 1000, delay: i * 110, easing: "cubic.out" });
    } },
    buff: { hit: 200, run(t) {
      for (let i = 0; i < 8; i++) sp({ t: "muzzle_02", c: i % 2 ? "#ff7a3a" : "#ffc04a", x: t.x + (i - 3.5) * 32, y: t.y + 100, y1: t.y + 30, s: [.3, .65], a: [1, 0], ae: "in", b: "lighter", dur: 560, d: i * 35 });
      for (let i = 0; i < 3; i++) mo({ shape: "up", left: t.x + (i - 1) * 75, top: t.y + 70, radius: 36, fill: "#ff8a3d", strokeWidth: 6, y: { 0: -150 }, scale: { .2: 1 }, opacity: { 1: 0 }, duration: 750, delay: i * 110, easing: "cubic.out" });
      mo({ shape: "circle", left: t.x, top: t.y + 120, radius: { 30: 140 }, radiusY: { 10: 44 }, fill: "none", stroke: "#ff8a3d", strokeWidth: { 12: 0 }, duration: 500 });
    } },
    weak: { hit: 260, run(t) {
      sp({ t: "twirl_02", c: "#9b7dff", x: t.x, y: t.y, s: [.8, 1.8], r: [0, -300], a: [1, 0], dur: 700 });
      sp({ t: "twirl_01", c: "#5a3fb0", x: t.x, y: t.y, s: [.4, 1.1], r: [90, -200], a: [.9, 0], dur: 700, d: 60 });
      for (let i = 0; i < 3; i++) mo({ shape: "down", left: t.x + (i - 1) * 70, top: t.y - 130, radius: 38, fill: "#8f7bff", strokeWidth: 6, y: { 0: 140 }, scale: { .2: 1 }, opacity: { 1: 0 }, duration: 700, delay: i * 110, easing: "cubic.in" });
    } },
    poison: { hit: 260, run(t) {
      for (let i = 0; i < 8; i++) sp({ t: "circle_05", c: i % 2 ? "#7be05a" : "#b46cff", x: t.x + R(-80, 80), y: t.y + R(20, 110), y1: t.y - R(60, 160), s: [.15, R(.4, .6)], a: [1, 0], ae: "in", dur: R(600, 900), d: i * 50 });
      for (let i = 0; i < 8; i++) mo({ shape: "circle", left: t.x + R(-90, 90), top: t.y + R(30, 110), radius: R(16, 28), fill: i % 2 ? "#8be36a" : "#c18cff", strokeWidth: 4, y: { 0: -R(90, 180) }, scale: { 0: 1 }, opacity: { 1: 0 }, duration: R(700, 950), delay: i * 60, easing: "sin.out" });
      mo({ shape: "drop", left: t.x - 70, top: t.y - 60, radius: 38, fill: "#8be36a", strokeWidth: 5, y: { 0: 60 }, scale: { 0: 1 }, opacity: { 1: 0 }, duration: 700, easing: "quad.in" });
    } },
    thunder: { hit: 110, run(t) {
      for (let i = 0; i < 3; i++) { sp({ t: "spark_05", c: "#ffe94d", x: t.x + R(-20, 20), y: t.y - 120, s: [1.6, 1.7], r: [i * 6 - 6, i * 6 - 6], a: [1, 0], ae: "in", b: "lighter", dur: 200, d: i * 70 }); sp({ t: "spark_05", c: "#fff", x: t.x, y: t.y - 120, s: [1.5, 1.6], r: [i * 6 - 6, i * 6 - 6], a: [1, 0], ae: "in", b: "lighter", dur: 160, d: i * 70 }); }
      sp({ t: "light_01", c: "#fff8b0", x: t.x, y: t.y, s: [.8, 2.4], a: [1, 0], b: "lighter", dur: 300, d: 40 });
      for (let i = 0; i < 2; i++) mo({ shape: "bolt", left: t.x + (i ? 50 : -20), top: t.y - 120, radius: 110 - i * 30, fill: "#ffe94d", strokeWidth: 6, y: { [-260]: 0 }, opacity: { 1: 0 }, duration: 380, delay: i * 90, easing: "expo.out" });
      lines(t.x, t.y, 40, 170, 10, "#fff07a", 6, 300, 120);
    } },
  };
  K.multi = K.slash;

  /* ---------- ふだ → 演出（ここを ふやす） ---------- */
  const FX_ID = { dosshiri: "heavy" };              /* ふだ ごとに 決める 時（例: c008: "heavy"） */
  const FX_ART = { crack: "heavy", bigsword: "heavy" }; /* 絵 ごと。絵は いろいろな ふだで 使い回して いるので、形で 決まる 物は 書かない */
  const FX_NAME = [[/かみなり|いなずま|でんき|ぱちぱち/, "thunder"], [/ほのお|ばくはつ/, "boom"], [/ほし|ひかり|まほう/, "magic"]];
  /* こうげきの ふだ：絵で 決まらなければ 形から */
  function kindOf(d) {
    if (!d) return null;
    if (FX_ID[d.id]) return FX_ID[d.id];
    if (d.type !== "atk") return null;                  /* まもり・くふう・ずっと は できごと ごとに（forEv） */
    const dm = (d.ops || []).filter(o => o.op === "dmg");
    if (d.target === "all" || dm.some(o => o.all)) return "boom";
    if (dm.length > 1 || dm.some(o => (o.times || 1) > 1)) return "multi";
    if (FX_ART[d.art]) return FX_ART[d.art];
    for (const [re, k] of FX_NAME) if (re.test(d.name || "")) return k;
    if (dm.some(o => o.n >= 15)) return "heavy";
    return d.cls === "mahou" ? "magic" : "slash";
  }
  /* こうげき 以外の できごと → 演出（1まいの ふだで 同じ 物は 1回だけ） */
  const BAD = new Set(["weak", "vuln", "strDown", "frail", "choke"]);
  function forEv(x) {
    if (x.t === "block" && x.who === "p") return "block";
    if (x.t === "heal") return "heal";
    if (x.t === "status") return x.who === "p" ? (BAD.has(x.k) || x.k === "poison" ? null : "buff") : x.k === "poison" ? "poison" : BAD.has(x.k) ? "weak" : null;
    if (x.t === "orb" && x.fire && x.k === "L") return "thunder";
    return null;
  }
  function play(kind, o) {
    const k = K[kind]; if (!k || !o || !o.stage) return Promise.resolve();
    layer(o.stage);
    return load().then(() => { k.run(o.at, o); return new Promise(r => setTimeout(r, k.hit)); });
  }
  root.BK_FX = { init, play, kindOf, forEv, FX_ID, FX_ART, FX_NAME, K };
})(typeof window !== "undefined" ? window : globalThis);
