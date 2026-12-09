/* ぼうけんたい（ためし版）の 小さな 絵（ふだの 絵・しるし・地図の マス）。手で かいた SVG。
   こい 茶色の ふち＋べた ぬり。あとで PC の image2 の 絵に 入れかえる（名前は そのまま）。 */
(function (root) {
  "use strict";
  const INK = "#4a2c17";
  const S = (inner, sw) => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="${sw || 3}" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
  const star = (cx, cy, r, fill, r2) => { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? (r2 || r * 0.46) : r; d += (i ? "L" : "M") + (cx + q * Math.cos(a)).toFixed(1) + " " + (cy + q * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${fill || "#ffd34d"}"/>`; };
  /* 剣：まっすぐ 上むきに かいて から、ななめ（右上むき）に まわす。は・つば・にぎり・かしらが 1本の 線に のる */
  const sword = (t, c) => `<g transform="${t || ""}"><g transform="rotate(45 32 32)"><path d="M32 2l6 9v29H26V11z" fill="${c || "#f3f8ff"}"/><path d="M32 11v27" stroke-width="1.5" opacity=".3"/><rect x="29" y="45" width="6" height="12" fill="#8a5226"/><rect x="18" y="39" width="28" height="7" rx="3.5" fill="#e8a920"/><circle cx="32" cy="59" r="3.6" fill="#e8a920"/></g></g>`;
  const shield = (t, c) => `<g transform="${t || ""}"><path d="M32 7 54 15v17c0 14-10 22-22 26C20 54 10 46 10 32V15z" fill="${c || "#7fd9e6"}"/><path d="M32 7v51" stroke-width="2" opacity=".35"/></g>`;
  const card = (x, y, rot, c) => `<rect x="${x}" y="${y}" width="24" height="34" rx="4" fill="${c || "#fff4d6"}" transform="rotate(${rot} ${x + 12} ${y + 17})"/>`;
  const cloud = c => `<path d="M18 46c-8 0-12-6-10-12 1-4 5-6 8-6 0-8 7-13 14-11 3-6 13-6 16 1 7-1 12 5 10 12 4 3 4 12-4 14-3 5-10 5-13 2-2 5-6 9-9 12 1-4 1-8-1-11-4 1-8 1-11-1z" fill="${c || "#b7a6e6"}"/>`;
  const A = {
    sword: S(sword() + star(47, 46, 8)),
    /* ポコ（おとも）。かりの 絵 */
    poko: S('<path d="M14 24 10 8l14 8M50 24l4-16-14 8" fill="#ffd9a0"/><ellipse cx="32" cy="38" rx="23" ry="20" fill="#ffe9c4"/><ellipse cx="32" cy="45" rx="12" ry="9" fill="#fff8ea" stroke="none"/><circle cx="23" cy="34" r="3" fill="#4a2c17" stroke="none"/><circle cx="41" cy="34" r="3" fill="#4a2c17" stroke="none"/><path d="M28 42q4 4 8 0" stroke-width="2.5"/><circle cx="17" cy="41" r="3.5" fill="#ffb3a8" stroke="none"/><circle cx="47" cy="41" r="3.5" fill="#ffb3a8" stroke="none"/>' + star(32, 20, 7)),
    bigsword: S(sword("translate(-6 -6) scale(1.2)", "#ffe9a8")),
    twin: S(sword("translate(-8 2)") + sword("translate(64 2) scale(-1 1) translate(-8 0)")),
    shield: S(shield() + star(32, 30, 11)),
    bigshield: S(shield("translate(-4 -4) scale(1.12)", "#5fc6d8") + star(32, 30, 14)),
    shieldbash: S(shield("translate(-6 4) rotate(-14 32 32)") + '<path d="M44 14l14-6M48 26l12 0M46 38l12 6" stroke="#e2574c" stroke-width="4"/>'),
    shieldcard: S(shield("translate(-10 0) scale(.92)") + card(36, 22, 12)),
    doubleshield: S(shield("translate(-10 -2) scale(.82)", "#a6e6ee") + shield("translate(14 8) scale(.82)")),
    wall: S('<rect x="8" y="14" width="48" height="38" rx="3" fill="#e9b874"/><path d="M8 27h48M8 40h48M24 14v13M42 14v13M16 27v13M34 27v13M50 27v13M24 40v12M42 40v12" stroke-width="2.5"/>'),
    eye: S('<path d="M5 32C16 15 48 15 59 32 48 49 16 49 5 32z" fill="#fff"/><circle cx="32" cy="32" r="10" fill="#2fa8a0"/><circle cx="32" cy="32" r="4" fill="#4a2c17" stroke="none"/><path d="M32 8v-4M14 13l-3-4M50 13l3-4" stroke-width="3"/>'),
    burst: S(star(32, 32, 20) + '<path d="M32 4v6M32 54v6M4 32h6M54 32h6M12 12l4 4M48 48l4 4M52 12l-4 4M16 48l-4 4" stroke="#e8a920" stroke-width="4"/>'),
    spark: S('<path d="M38 5 15 36h14l-4 23 24-33H35z" fill="#ffd34d"/>'),
    comet: S('<path d="M6 54 30 32M12 40l10-9M22 56l12-12" stroke="#fff" stroke-width="5"/><path d="M6 54 30 32M12 40l10-9M22 56l12-12" stroke-width="1.5" opacity=".4"/>' + star(42, 22, 15)),
    arrow: S('<circle cx="42" cy="22" r="15" fill="#fff"/><circle cx="42" cy="22" r="8" fill="#e2574c"/><path d="M8 56 40 24" stroke-width="5"/><path d="M40 24l-12 2M40 24l-2 12" stroke-width="5"/>'),
    wind: S('<path d="M6 22h30a8 8 0 1 0-8-8M6 34h42a8 8 0 1 1-8 8M10 46h18" stroke="#fff" stroke-width="7"/><path d="M6 22h30a8 8 0 1 0-8-8M6 34h42a8 8 0 1 1-8 8M10 46h18" stroke-width="2"/>'),
    finish: S(sword("translate(-4 0)") + '<path d="M40 44l16 12M46 36l12 4M36 50l8 10" stroke="#e8a920" stroke-width="4"/>'),
    crack: S(star(32, 32, 24, "#ffd34d") + '<path d="M32 12l-5 12 9 6-8 10 6 10" stroke-width="3.5"/>'),
    fire: S('<path d="M32 5c7 12 19 18 19 33a19 19 0 0 1-38 0c0-8 6-12 8-20 4 4 6 6 6 11 3-8 3-16 5-24z" fill="#ff8a3d"/><path d="M32 30c4 6 8 8 8 14a8 8 0 0 1-16 0c0-5 5-8 8-14z" fill="#ffd34d" stroke-width="2"/>'),
    cards: S(card(10, 16, -14, "#fff4d6") + card(28, 14, 10, "#ffd34d")),
    voice: S('<path d="M8 26v12l10 2 18 12V12L18 24z" fill="#ffb14a"/><path d="M44 22c4 4 4 16 0 20M51 16c7 8 7 24 0 32" stroke-width="4"/>'),
    stars: S(star(22, 26, 15) + star(44, 42, 11, "#fff4b0") + star(46, 16, 7, "#fff")),
    heart: S('<path d="M32 56C12 42 6 32 6 22a13 13 0 0 1 26-3 13 13 0 0 1 26 3c0 10-6 20-26 34z" fill="#ff7a8a"/><path d="M17 20c1-4 4-6 8-6" stroke="#fff" stroke-width="3"/>'),
    powder: S('<path d="M18 26h28l6 26a4 4 0 0 1-4 5H16a4 4 0 0 1-4-5z" fill="#b7e07a"/><path d="M22 26c-4-8 2-14 10-14s14 6 10 14" fill="#8fc55a"/><circle cx="26" cy="42" r="3" fill="#fff" stroke-width="2"/><circle cx="38" cy="46" r="3" fill="#fff" stroke-width="2"/><circle cx="34" cy="36" r="2.500" fill="#fff" stroke-width="2"/>'),
    lamp: S('<path d="M32 6a18 18 0 0 1 10 33v7H22v-7A18 18 0 0 1 32 6z" fill="#fff4b0"/><path d="M24 52h16M27 58h10" stroke-width="4"/><path d="M27 30l5 6 5-6" stroke-width="2.500"/>'),
    flame: S('<path d="M32 5c7 12 19 18 19 33a19 19 0 0 1-38 0c0-8 6-12 8-20 4 4 6 6 6 11 3-8 3-16 5-24z" fill="#ff6b5a"/>' + star(32, 40, 10, "#ffd34d")),
    chain: S('<ellipse cx="22" cy="24" rx="13" ry="9" transform="rotate(-35 22 24)" stroke-width="7"/><ellipse cx="22" cy="24" rx="13" ry="9" transform="rotate(-35 22 24)" stroke="#ffd34d" stroke-width="3"/><ellipse cx="42" cy="40" rx="13" ry="9" transform="rotate(-35 42 40)" stroke-width="7"/><ellipse cx="42" cy="40" rx="13" ry="9" transform="rotate(-35 42 40)" stroke="#fff4b0" stroke-width="3"/>'),
    moon: S('<path d="M42 7a25 25 0 1 0 15 35A20 20 0 0 1 42 7z" fill="#ffe27a"/>' + shield("translate(28 30) scale(.5)")),
    orbL: S('<circle cx="32" cy="32" r="24" fill="#ffe27a"/><path d="M36 12 22 34h10l-4 18 14-22H32z" fill="#fff" stroke-width="2.5"/>'),
    orbF: S('<circle cx="32" cy="32" r="24" fill="#bfe9ff"/><path d="M32 14v36M16.500 23l31 18M16.500 41l31-18" stroke="#fff" stroke-width="6"/><path d="M32 14v36M16.500 23l31 18M16.500 41l31-18" stroke-width="2"/>'),
    orbD: S('<circle cx="32" cy="32" r="24" fill="#6a4fb0"/><path d="M40 18a15 15 0 1 0 6 22 12 12 0 0 1-6-22z" fill="#ffe27a" stroke-width="2.5"/>'),
    orbP: S('<circle cx="32" cy="32" r="24" fill="#fff"/>' + star(32, 33, 15, "#ffb84d")),
    gift: S('<rect x="10" y="26" width="44" height="30" rx="3" fill="#ff9ec7"/><rect x="6" y="18" width="52" height="11" rx="3" fill="#ffc2dc"/><path d="M32 18v38" stroke="#ffd34d" stroke-width="7"/><path d="M32 18v38" stroke-width="1.500" opacity=".4"/><path d="M32 18c-8-12-18-6-12 0zM32 18c8-12 18-6 12 0z" fill="#ffd34d"/>'),
    thorn: S(star(32, 32, 27, "#8fc55a", 15) + '<circle cx="32" cy="32" r="8" fill="#e6f7c2" stroke-width="2.500"/>'),
    broom: S('<path d="M50 6 30 34" stroke-width="6"/><path d="M50 6 30 34" stroke="#e9b874" stroke-width="2"/><path d="M22 30l14 10-8 18-22-12z" fill="#ffd34d"/><path d="M14 44l8 8M20 40l8 8" stroke-width="2"/>'),
    moya: S(cloud() + '<circle cx="24" cy="32" r="2.500" fill="#4a2c17" stroke="none"/><circle cx="38" cy="32" r="2.500" fill="#4a2c17" stroke="none"/><path d="M28 39c2 2 5 2 7 0" stroke-width="2.500"/>'),
    // おまもり
    bin: S('<path d="M26 8h12v12l12 26a6 6 0 0 1-6 9H20a6 6 0 0 1-6-9l12-26z" fill="#fffdf2"/><path d="M20 36h24l6 11a5 5 0 0 1-5 7H19a5 5 0 0 1-5-7z" fill="var(--bin,#7fd9e6)"/><path d="M23 6h18" stroke-width="5"/>' + star(32, 45, 5, "#fff")),
    drop: S('<path d="M32 5c10 14 18 22 18 33a18 18 0 0 1-36 0C14 27 22 19 32 5z" fill="#7fd9e6"/>' + star(32, 40, 9, "#fff")),
    feather: S('<path d="M52 8C30 8 14 22 12 44l-4 12 12-4c22-2 34-20 32-44z" fill="#fff"/><path d="M10 54 44 18M22 42h12M28 34h12" stroke-width="2.500"/>'),
    acorn: S('<path d="M14 26c0 18 8 30 18 32 10-2 18-14 18-32z" fill="#c98a4b"/><path d="M10 26c0-10 10-16 22-16s22 6 22 16z" fill="#8a5226"/><path d="M32 10V4" stroke-width="4"/>'),
    pencil: S('<path d="M44 6l14 14-34 34-18 4 4-18z" fill="#ffd34d"/><path d="M10 40l14 14M38 12l14 14" stroke-width="2.500"/><path d="M6 58l6-2-4-4z" fill="#4a2c17"/>'),
    bookmark: S('<path d="M18 6h28v52L32 46 18 58z" fill="#e2574c"/>' + star(32, 24, 9)),
    eraser: S('<rect x="8" y="22" width="48" height="24" rx="5" fill="#fff" transform="rotate(-18 32 34)"/><path d="M30 20l8 26" stroke-width="2.500" transform="rotate(-18 32 34)"/><rect x="8" y="22" width="22" height="24" rx="5" fill="#7fb6f0" transform="rotate(-18 32 34)"/>'),
    lens: S('<circle cx="26" cy="26" r="18" fill="#d9f6ff"/><path d="M40 40l16 16" stroke-width="8"/><path d="M40 40l16 16" stroke="#c98a4b" stroke-width="3"/>' + star(26, 26, 8, "#fff")),
    bell: S('<path d="M32 8c12 0 16 10 16 22l6 14H10l6-14C16 18 20 8 32 8z" fill="#ffd34d"/><circle cx="32" cy="52" r="5" fill="#e8a920"/><path d="M32 8V4" stroke-width="4"/>'),
    bag: S('<path d="M14 22h36l4 30a5 5 0 0 1-5 6H15a5 5 0 0 1-5-6z" fill="#7fb6f0"/><path d="M22 22c0-10 4-14 10-14s10 4 10 14" stroke-width="4"/><rect x="24" y="34" width="16" height="12" rx="2" fill="#fff4d6" stroke-width="2.500"/>'),
    purse: S('<path d="M12 24c-6 14-2 32 20 32s26-18 20-32z" fill="#b99cf0"/><path d="M14 24c6-8 30-8 36 0" stroke-width="5"/>' + star(32, 40, 9)),
    // 地図の マス
    n_battle: S(sword("translate(2 2) scale(.94)")),
    n_elite: S(cloud("#e2574c") + '<path d="M22 20l-4-10 10 6M42 20l4-10-10 6" fill="#e2574c"/><path d="M21 30l7 3M43 30l-7 3" stroke-width="3"/><path d="M27 41c3-2 7-2 10 0" stroke-width="2.500"/>'),
    n_rest: S('<path d="M10 52h44M18 52l10-8M46 52l-10-8" stroke-width="5"/><path d="M32 12c5 8 12 12 12 21a12 12 0 0 1-24 0c0-5 4-8 5-13 3 3 4 4 4 7 2-5 2-10 3-15z" fill="#ff8a3d"/>'),
    n_event: S('<circle cx="32" cy="32" r="25" fill="#fff4d6"/><path d="M24 25c0-11 16-11 16-1 0 7-8 7-8 14" stroke-width="6"/><circle cx="32" cy="48" r="3.500" fill="#4a2c17" stroke="none"/>'),
    n_shop: S('<path d="M8 28l6-16h36l6 16z" fill="#ff9ec7"/><path d="M8 28a6 6 0 0 0 12 0 6 6 0 0 0 12 0 6 6 0 0 0 12 0 6 6 0 0 0 12 0" fill="#fff"/><path d="M12 34v22h40V34" fill="#fff4d6"/><rect x="26" y="40" width="12" height="16" fill="#c98a4b" stroke-width="2.500"/>'),
    n_treasure: S('<path d="M8 30c0-12 8-18 24-18s24 6 24 18v22H8z" fill="#c98a4b"/><path d="M8 30h48" stroke-width="4"/><rect x="26" y="24" width="12" height="14" rx="2" fill="#ffd34d"/><path d="M32 29v4" stroke-width="3"/>'),
    n_boss: S('<path d="M10 20 18 6l8 8h12l8-8 8 14c4 20-6 36-22 38C16 56 6 40 10 20z" fill="#7a5bc7"/><circle cx="23" cy="28" r="8" fill="#fff"/><circle cx="41" cy="28" r="8" fill="#fff"/><circle cx="23" cy="28" r="3" fill="#4a2c17" stroke="none"/><circle cx="41" cy="28" r="3" fill="#4a2c17" stroke="none"/><path d="M28 38l4 6 4-6z" fill="#ffb14a"/>'),
    // しるし
    i_heart: S('<path d="M32 56C12 42 6 32 6 22a13 13 0 0 1 26-3 13 13 0 0 1 26 3c0 10-6 20-26 34z" fill="#ff6b7d"/>', 4),
    i_star: S(star(32, 33, 26), 4),
    i_cost: S(star(32, 32, 31, "#f2b632", 22) + '<circle cx="32" cy="32" r="18" fill="#ffe27a" stroke-width="2.5"/>', 3.5),
    i_orb: S('<circle cx="32" cy="32" r="28" fill="#f2b632"/><circle cx="32" cy="32" r="21" fill="#ffe27a" stroke-width="2"/>' + star(32, 13, 6, "#fff", 2.8) + '<path d="M14 40a20 20 0 0 0 10 10" stroke="#fff" stroke-width="3"/>', 3),
    i_shield: S(shield("", "#7fd9e6"), 4),
    i_str: S('<path d="M32 5c7 12 19 18 19 33a19 19 0 0 1-38 0c0-8 6-12 8-20 4 4 6 6 6 11 3-8 3-16 5-24z" fill="#ff8a3d"/>', 4),
    i_weak: S('<path d="M32 8v38M16 34l16 18 16-18" stroke-width="12"/><path d="M32 8v38M16 34l16 18 16-18" stroke="#8fb4f0" stroke-width="6"/>', 4),
    i_vuln: S(shield("", "#f0c9a0") + '<path d="M34 10l-8 16 10 6-8 12 6 10" stroke-width="4"/>', 4),
    i_poison: S('<path d="M32 5c10 14 18 22 18 33a18 18 0 0 1-36 0C14 27 22 19 32 5z" fill="#8fc55a"/>', 4),
    i_thorns: S(star(32, 32, 27, "#8fc55a", 15), 4),
    i_count: S('<circle cx="32" cy="32" r="25" fill="#fff4d6"/><path d="M32 16v16l10 8" stroke-width="5"/>', 4),
    i_sleep: S('<path d="M14 14h18L14 34h18M36 34h14L36 52h14" stroke-width="5"/>', 4),
    i_up: S('<path d="M32 56V18M14 30 32 8l18 22" stroke-width="12"/><path d="M32 56V18M14 30 32 8l18 22" stroke="#ffd34d" stroke-width="6"/>', 4),
    i_back: S('<path d="M40 12 20 32l20 20" stroke-width="9"/>', 4),
    i_check: S('<path d="M12 34l14 14 26-30" stroke-width="12"/><path d="M12 34l14 14 26-30" stroke="#8fe07a" stroke-width="6"/>', 4),
    i_deck: S(card(12, 16, -10, "#c98a4b") + card(26, 14, 8, "#fff4d6"), 4),
    i_map: S('<path d="M6 14l16-6 20 6 16-6v42l-16 6-20-6-16 6z" fill="#fff4d6"/><path d="M22 8v42M42 14v42" stroke-width="3"/>', 4),
    i_sound: S('<path d="M8 24v16h10l14 12V12L18 24z" fill="#fff4d6"/><path d="M42 22c5 5 5 15 0 20" stroke-width="5"/>', 4),
    /* 12/9 画面の 見直しで 足した しるし。かけら（お金）は ★と まちがえない ように 結晶の 形 */
    kakera: S('<path d="M32 5 48 22 40 58H24L16 22z" fill="#8fe3f0"/><path d="M16 22h32M32 5l-6 17 6 36 6-36z" stroke-width="2.5"/><path d="M24 14l-3 6" stroke="#fff" stroke-width="3"/>', 3.5),
    i_gear: S('<path d="M28 4h8l2 8 6 3 7-4 6 6-4 7 3 6 8 2v8l-8 2-3 6 4 7-6 6-7-4-6 3-2 8h-8l-2-8-6-3-7 4-6-6 4-7-3-6-8-2v-8l8-2 3-6-4-7 6-6 7 4 6-3z" fill="#d8c3a0"/><circle cx="32" cy="32" r="9" fill="#fff4d6"/>', 3.5),
    crown: S('<path d="M8 48 6 18l15 12 11-20 11 20 15-12-2 30z" fill="#ffd34d"/><path d="M8 48h48v8H8z" fill="#f0a830"/><circle cx="32" cy="36" r="4" fill="#e2574c"/>', 3.5),
    i_book: S('<path d="M6 12c10-3 18-1 26 5 8-6 16-8 26-5v40c-10-3-18-1-26 5-8-6-16-8-26-5z" fill="#fff4d6"/><path d="M32 17v40" stroke-width="3"/><path d="M12 22c6-1 10 0 14 2M12 30c6-1 10 0 14 2M38 24c4-2 8-3 14-2M38 32c4-2 8-3 14-2" stroke-width="2.5"/>', 3.5),
    chest: S('<path d="M8 30h48v24H8z" fill="#c98a4b"/><path d="M8 30c0-12 8-18 24-18s24 6 24 18z" fill="#e0a660"/><path d="M8 30h48M20 13v41M44 13v41" stroke-width="3"/><rect x="27" y="26" width="10" height="12" rx="2" fill="#ffd34d"/>', 3.5),
    chestOpen: S('<path d="M8 32h48v22H8z" fill="#c98a4b"/><path d="M10 30 14 6h36l4 24z" fill="#e0a660"/><path d="M14 32c6-8 30-8 36 0" fill="#ffe680" stroke="none"/><path d="M8 32h48M20 32v22M44 32v22" stroke-width="3"/>', 3.5),
    campfire: S('<path d="M10 54 54 44M10 44l44 10" stroke="#8a5226" stroke-width="7"/><path d="M32 8c8 10 14 16 14 26a14 14 0 0 1-28 0c0-6 4-10 6-14 2 4 4 6 6 6-2-6 0-12 2-18z" fill="#ff9a3d"/><path d="M32 26c4 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12z" fill="#ffe680"/>', 3.5),
    i_mute: S('<path d="M8 24v16h10l14 12V12L18 24z" fill="#fff4d6"/><path d="M42 24l14 16M56 24 42 40" stroke-width="5"/>', 4),
  };
  root.BK_ART = { get: k => A[k] || A.sword, star };
})(typeof window !== "undefined" ? window : globalThis);
