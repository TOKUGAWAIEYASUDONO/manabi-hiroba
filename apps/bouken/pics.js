/* ぼうけんたいの 画面の 絵で、もう できて いる もの（12/9）。ない 絵は 今の 絵や しるしで 代わりに 出す。
   絵を img/ に 足したら、ここにも 名前を 足す（ない 名前を 書くと 絵が 出ない）。
   teki：img/teki/<てきの id>.webp（背景なし・足もとが 下）
   scene：img/scene/<名前>.webp（takibi・takara-shime・takara-ake・mise-hito・ev-<できごとの id>）
   hero：タイプの id → img/<名前>.webp（全身・背景なし）
   kakera：img/kakera.webp が あれば true */
window.BK_PICS = {
  teki: ["moyacchi", "chibi", "hatena", "kata", "nemu", "futago", "uzu", "akubi", "kagami", "dorobou", "toge", "awate", "kiri", "arashi", "gabu", "hajiki", "hebi", "hebitsukai", "hinotama", "hoshikui", "inori", "kagebou", "kara", "kinoko", "maruiwa", "marumushi", "mihari", "nebosuke", "nusutto", "omoya", "tatemochi", "togeiwa", "tsuru", "uneune", "utau", "futagoboshi", "kachikachi", "kobun", "majinai", "maruboshi", "nagareboshi", "ooatama", "oyabun", "shikakuboshi", "tobi", "togemi", "yamabiko", "zukan"],
  scene: ["takibi", "takara-shime", "takara-ake", "mise-hito", "ev-izumi", "ev-otoshimono", "ev-ishi"],
  hero: { kenshi: "hero-riku", mahou: "hero-luna", mamorite: "hero-mamorite", tanken: "hero-tanken", tsurugi: "hero-tsurugi", yumi: "hero-yumi", otomo: "hero-otomo" },
  kakera: true,
};
