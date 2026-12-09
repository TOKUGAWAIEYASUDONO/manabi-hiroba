/* ぼうけんたいの 画面の 絵で、もう できて いる もの（12/9）。ない 絵は 今の 絵や しるしで 代わりに 出す。
   絵を img/ に 足したら、ここにも 名前を 足す（ない 名前を 書くと 絵が 出ない）。
   teki：img/teki/<てきの id>.webp（背景なし・足もとが 下）
   scene：img/scene/<名前>.webp（takibi・takara-shime・takara-ake・mise-hito・ev-<できごとの id>）
   hero：タイプの id → img/<名前>.webp（全身・背景なし）
   kakera：img/kakera.webp が あれば true */
window.BK_PICS = {
  teki: [],
  scene: [],
  hero: { kenshi: "hero-riku", mahou: "hero-luna" },
  kakera: false,
};
