/* ぼうけんたい（ためし版）の データ：わざカード・てき（もや）・おまもり・できごと。
   しくみは デッキを 組みながら 塔を のぼる 形。名前・絵・数字は ぜんぶ ひらめっとの オリジナル。
   カードは データだけ（ops の ならび）。うごかすのは engine.js の 1つの しくみ。
   text の {0} {1} … は ops[i].n（きたえると 数字が 変わる）。 */
(function (root) {
  "use strict";
  /* type: atk こうげき / skl まもり・くふう / pow ずっと きく。 rar: 0 はじめの ふだ / 1 ふつう / 2 めずらしい / 3 とっておき
     target: one（てきを 1ぴき えらぶ）/ all / self / rand。 up: きたえた 時に 上書きする もの */
  /* ふだは cards.js（一覧表から 作った もの） */
  const CARDS = root.BK_CARDS.list, STARTER = root.BK_CARDS.starter;

  /* てき。img: もやの 絵（normal / boss）。hue・size で 見分ける。moves は 上から じゅんに くり返す（first は はじめだけ）。
     atk こうげき（n × times）/ block たて / str ちからを ためる / weak・vuln こちらを よわらせる / sleep ねむる / steal かけらを とる */
  const ENEMIES = {
    moyacchi: { name: "もやっち", hp: [12, 16], hue: 0, size: 1, moves: [{ k: "atk", n: 5 }, { k: "atk", n: 5 }, { k: "str", n: 2 }] },
    chibi: { name: "ちびもや", hp: [7, 9], hue: 300, size: .72, moves: [{ k: "atk", n: 3 }, { k: "weak", n: 1 }, { k: "atk", n: 4 }] },
    hatena: { name: "はてなもや", hp: [18, 18], hue: 40, size: 1.05, moves: [{ k: "vuln", n: 2 }, { k: "atk", n: 7 }, { k: "atk", n: 7 }] },
    kata: { name: "かたもや", hp: [26, 26], hue: 150, size: 1.3, moves: [{ k: "atk", n: 4, block: 6 }, { k: "atk", n: 9 }, { k: "str", n: 2 }] },
    nemu: { name: "ねむもや", hp: [22, 22], hue: 200, size: 1.15, first: [{ k: "sleep", block: 8 }, { k: "sleep", block: 8 }], moves: [{ k: "atk", n: 12 }] },
    futago: { name: "ふたごもや", hp: [14, 14], hue: 95, size: .9, moves: [{ k: "atk", n: 4 }, { k: "block", n: 5, all: true }, { k: "atk", n: 6 }] },
    uzu: { name: "うずもや", hp: [30, 30], hue: 250, size: 1.25, moves: [{ k: "atk", n: 3, times: 2 }, { k: "weak", n: 2 }, { k: "atk", n: 8 }] },
    akubi: { name: "おおあくびもや", hp: [46, 46], hue: 20, size: 1.6, elite: true, moves: [{ k: "weak", n: 2, vuln: 1 }, { k: "atk", n: 12 }, { k: "atk", n: 6, times: 2 }] },
    kagami: { name: "かがみもや", hp: [40, 40], hue: 180, size: 1.5, elite: true, moves: [{ k: "block", n: 10, thorns: 2 }, { k: "atk", n: 10 }, { k: "atk", n: 5, times: 2 }] },
    dorobou: { name: "ほしどろぼう", hp: [15, 17], hue: 330, size: .85, elite: true, moves: [{ k: "atk", n: 4 }, { k: "steal", n: 8, atk: 3 }, { k: "atk", n: 6 }] },
    fukurou: { name: "かぞえフクロウ", hp: [90, 90], img: "boss", size: 2, boss: true, count: 3, countBlock: 12,
      moves: [{ k: "atk", n: 9, label: "つつく" }, { k: "atk", n: 4, times: 2, label: "はばたき" }, { k: "str", n: 2, block: 8, label: "かぞえうた" }],
      moves2: [{ k: "atk", n: 13, label: "つつく" }, { k: "atk", n: 5, times: 3, label: "はばたき" }, { k: "str", n: 2, block: 10, label: "かぞえうた" }] },
  };
  /* 出てくる 組み合わせ。はじめの ほう（かい 1〜3）は かるい もの */
  const ENCOUNTERS = {
    easy: [["moyacchi"], ["chibi", "chibi", "chibi"], ["hatena"], ["moyacchi", "chibi"]],
    hard: [["kata"], ["nemu", "chibi"], ["futago", "futago"], ["uzu"], ["moyacchi", "hatena"], ["kata", "chibi"]],
    elite: [["akubi"], ["kagami"], ["dorobou", "dorobou", "dorobou"]],
    boss: [["fukurou"]],
  };

  /* ほしの おまもり（ためし版は 10こ）。on: いつ きくか */
  const RELICS = [
    { id: "shizuku", name: "ほしの しずく", text: "たたかいの あと げんき +4", art: "drop" },
    { id: "hane", name: "はじまりの はね", text: "さいしょの 番 ほしの ちから +1", art: "feather" },
    { id: "donguri", name: "かたい どんぐり", text: "たたかいの はじめに たて 8", art: "acorn" },
    { id: "enpitsu", name: "とがった えんぴつ", text: "こうげき +1", art: "pencil" },
    { id: "shiori", name: "しおり", text: "さいしょの 番 2まい 多く 引く", art: "bookmark" },
    { id: "keshigomu", name: "けしゴム", text: "もやカードを けすと げんき +2", art: "eraser" },
    { id: "rupe", name: "きらきら ルーペ", text: "てきが はじめ すきだらけ 1", art: "lens" },
    { id: "suzu", name: "れんげきの すず", text: "3れんぞく せいかいごとに 1まい 引く", art: "bell" },
    { id: "ryukku", name: "おおきな リュック", text: "げんきの 上が +8", art: "bag" },
    { id: "saifu", name: "ほしの さいふ", text: "かけらが 多く もらえる", art: "purse" },
  ];

  /* ほしの びん。たたかいの 中で すぐ つかえる（問題なし・1回で なくなる）。ops は ふだと 同じ しくみ。
     rar: 1 ふつう / 2 めずらしい / 3 とっておき。col: びんの 中の 色 */
  const POTIONS = [
    { id: "b04", name: "かべの びん", rar: 1, target: "self", col: "#6fb7e6", text: "たて 12", ops: [{ op: "block", n: 12 }] },
    { id: "b05", name: "いのちの びん", rar: 1, target: "self", col: "#f08a8a", text: "げんきを もどす（上が 50なら 10）", ops: [{ op: "heal", frac: 5 }] },
    { id: "b14", name: "ひかりの びん", rar: 1, target: "self", col: "#ffd84a", text: "ほしの ちから +2", ops: [{ op: "energy", n: 2 }] },
    { id: "b18", name: "どかんの びん", rar: 1, target: "all", col: "#f2a03a", text: "ぜんいんに 10 ダメージ", ops: [{ op: "dmg", n: 10, fixed: true }] },
    { id: "b21", name: "ほのおの びん", rar: 1, target: "one", col: "#ef6a3a", text: "20 ダメージ", ops: [{ op: "dmg", n: 20, fixed: true }] },
    { id: "b20", name: "ぶるぶるの びん", rar: 1, target: "one", col: "#f6c343", text: "すきだらけ 3", ops: [{ op: "st", k: "vuln", n: 3 }] },
    { id: "b41", name: "くたくたの びん", rar: 1, target: "one", col: "#9ad08a", text: "へなへな 3", ops: [{ op: "st", k: "weak", n: 3 }] },
    { id: "b30", name: "むらさきの びん", rar: 1, target: "one", col: "#a77bd8", text: "じわじわ 6", ops: [{ op: "st", k: "poison", n: 6 }] },
    { id: "b39", name: "ちからの びん", rar: 1, target: "self", col: "#e2574c", text: "こうげき +2", ops: [{ op: "str", n: 2 }] },
    { id: "b22", name: "ちからこぶの びん", rar: 1, target: "self", col: "#f07a5a", text: "この 番だけ こうげき +5", ops: [{ op: "tempStr", n: 5 }] },
    { id: "b10", name: "どっしりの びん", rar: 1, target: "self", col: "#5fa8a0", text: "まもり +2", ops: [{ op: "dex", n: 2 }] },
    { id: "b37", name: "はやあしの びん", rar: 1, target: "self", col: "#7fd0c8", text: "この 番だけ まもり +5", ops: [{ op: "tempDex", n: 5 }] },
    { id: "b40", name: "かぜの びん", rar: 1, target: "self", col: "#bfe6f2", text: "3まい 引く", ops: [{ op: "draw", n: 3 }] },
    { id: "b03", name: "きたえの びん", rar: 1, target: "self", col: "#c9a36a", text: "手もとの ふだを ぜんぶ きたえる", ops: [{ op: "upHand" }] },
    { id: "b06", name: "ひとしずくの びん", rar: 1, target: "self", col: "#fff2a0", text: "ほしの しずくを 2まい 手もとに", ops: [{ op: "make", id: "c331", to: "hand", n: 2 }] },
    { id: "b02", name: "つるぎの びん", rar: 1, target: "self", col: "#e88a7a", text: "こうげき 3まいから 1まい 手もとに。この 番 コスト 0", ops: [{ op: "discover", pool: "atk", free: "turn" }] },
    { id: "b34", name: "くふうの びん", rar: 1, target: "self", col: "#6fc7bf", text: "まもり・くふう 3まいから 1まい 手もとに。この 番 コスト 0", ops: [{ op: "discover", pool: "skl", free: "turn" }] },
    { id: "b32", name: "ながれの びん", rar: 1, target: "self", col: "#f2c45a", text: "ずっと きく ふだ 3まいから 1まい 手もとに。この 番 コスト 0", ops: [{ op: "discover", pool: "pow", free: "turn" }] },
    { id: "b07", name: "しろの びん", rar: 1, target: "self", col: "#f4f0e4", text: "きょうつうの ふだ 3まいから 1まい 手もとに。この 番 コスト 0", ops: [{ op: "discover", pool: "common", free: "turn" }] },
    { id: "b01", name: "まもりがみの びん", rar: 2, target: "self", col: "#d8c8f0", text: "ふせぎ 1", ops: [{ op: "pow", k: "artifact", n: 1 }] },
    { id: "b09", name: "かげの びん", rar: 2, target: "self", col: "#8a8fb0", text: "きたえた こがたなを 3まい 手もとに", ops: [{ op: "make", id: "shiv", to: "hand", n: 3, up: true }] },
    { id: "b13", name: "そうじの びん", rar: 2, target: "self", col: "#b8e0a0", text: "手もとの ふだを すきなだけ けす", ops: [{ op: "choose", from: "hand", act: "exhaust", n: 1, opt: true, rep: 10 }] },
    { id: "b17", name: "はがねの びん", rar: 2, target: "self", col: "#aab4c0", text: "まいばん たて 4", ops: [{ op: "pow", k: "metal", n: 4 }] },
    { id: "b25", name: "いれかえの びん", rar: 2, target: "self", col: "#7ab8f0", text: "手もとを すきなだけ すてて、同じ 数 引く", ops: [{ op: "choose", from: "hand", act: "discardDraw", n: 1, opt: true, rep: 10 }] },
    { id: "b28", name: "はりの びん", rar: 2, target: "self", col: "#d09a5a", text: "とげ 3（たたかれると やりかえす）", ops: [{ op: "pow", k: "thorns", n: 3 }] },
    { id: "b29", name: "ふりかえりの びん", rar: 2, target: "self", col: "#9ac0e8", text: "すて山の 1まいを 手もとに。この 番 コスト 0", ops: [{ op: "choose", from: "disc", act: "toHand", n: 1, free: "turn" }] },
    { id: "b08", name: "くりかえしの びん", rar: 3, target: "self", col: "#c05a7a", text: "まいばん こうげき +1", ops: [{ op: "pow", k: "demon", n: 1 }] },
    { id: "b24", name: "みのりの びん", rar: 3, target: "self", col: "#f29ac0", text: "げんきの 上 +5", ops: [{ op: "maxHp", n: 5 }] },
    { id: "b27", name: "くろがねの びん", rar: 3, target: "self", col: "#6a7480", text: "まいばん たて 6", ops: [{ op: "pow", k: "metal", n: 6 }] },
    { id: "b36", name: "ぐるぐるの びん", rar: 3, target: "self", col: "#7ad0a0", text: "5まい 引く", ops: [{ op: "draw", n: 5 }] },
  ];

  /* できごと（ふしぎな マス）。2つから 1つ えらぶ */
  const EVENTS = [
    { id: "izumi", name: "ひかる いずみ", art: "spring", a: { label: "のむ", text: "げんき +12", fx: { heal: 12 } }, b: { label: "ふだを ひたす", text: "ふだを 1まい きたえる", fx: { upgrade: 1 } } },
    { id: "otoshimono", name: "おとしもの", art: "bagfound", a: { label: "かけらを ひろう", text: "かけら +30", fx: { kakera: 30 } }, b: { label: "おくまで さがす", text: "おまもり 1こ。げんき −6", fx: { relic: 1, hurt: 6 } } },
    { id: "ishi", name: "ふしぎな 石", art: "stone", a: { label: "ふだを あずける", text: "ふだを 1まい へらす", fx: { remove: 1 } }, b: { label: "さわる", text: "げんきの 上が +5", fx: { maxhp: 5 } } },
  ];

  root.BK_DATA = { POTIONS, CARDS, STARTER, ENEMIES, ENCOUNTERS, RELICS, EVENTS };
})(typeof window !== "undefined" ? window : globalThis);
