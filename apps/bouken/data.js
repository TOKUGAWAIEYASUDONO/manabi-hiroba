/* ぼうけんたい（ためし版）の データ：わざカード・てき（もや）・おまもり・できごと。
   しくみは デッキを 組みながら 塔を のぼる 形。名前・絵・数字は ぜんぶ ひらめっとの オリジナル。
   カードは データだけ（ops の ならび）。うごかすのは engine.js の 1つの しくみ。
   text の {0} {1} … は ops[i].n（きたえると 数字が 変わる）。 */
(function (root) {
  "use strict";
  /* type: atk こうげき / skl まもり・くふう / pow ずっと きく。 rar: 0 はじめの ふだ / 1 ふつう / 2 めずらしい / 3 とっておき
     target: one（てきを 1ぴき えらぶ）/ all / self / rand。 up: きたえた 時に 上書きする もの */
  const CARDS = [
    { id: "hitofuri", name: "ひかりの ひとふり", type: "atk", cost: 1, rar: 0, target: "one", art: "sword", ops: [{ op: "dmg", n: 6 }], up: { ops: [{ op: "dmg", n: 9 }] }, text: "もやを {0} はらう" },
    { id: "tate", name: "ほしの たて", type: "skl", cost: 1, rar: 0, target: "self", art: "shield", ops: [{ op: "block", n: 5 }], up: { ops: [{ op: "block", n: 8 }] }, text: "たてを {0} はる" },
    { id: "miyaburu", name: "みやぶる", type: "atk", cost: 1, rar: 0, target: "one", art: "eye", ops: [{ op: "dmg", n: 4 }, { op: "vuln", n: 2 }], up: { ops: [{ op: "dmg", n: 6 }, { op: "vuln", n: 3 }] }, text: "{0} はらう。すきだらけ {1}" },

    { id: "arashi", name: "ほしの あらし", type: "atk", cost: 2, rar: 1, target: "all", art: "burst", ops: [{ op: "dmg", n: 8 }], up: { ops: [{ op: "dmg", n: 11 }] }, text: "ぜんぶの もやを {0} はらう" },
    { id: "hirameki", name: "すばやい ひらめき", type: "atk", cost: 0, rar: 1, target: "one", art: "spark", ops: [{ op: "dmg", n: 3 }, { op: "draw", n: 1 }], up: { ops: [{ op: "dmg", n: 5 }, { op: "draw", n: 1 }] }, text: "{0} はらう。{1}まい 引く" },
    { id: "nidan", name: "にだん ぎり", type: "atk", cost: 1, rar: 1, target: "one", art: "twin", ops: [{ op: "dmg", n: 4, times: 2 }], up: { ops: [{ op: "dmg", n: 5, times: 2 }] }, text: "{0} を 2かい はらう" },
    { id: "ookiku", name: "おおきな ひとふり", type: "atk", cost: 2, rar: 1, target: "one", art: "bigsword", ops: [{ op: "dmg", n: 14 }], up: { ops: [{ op: "dmg", n: 18 }] }, text: "もやを {0} はらう" },
    { id: "nagare", name: "ながれぼし", type: "atk", cost: 1, rar: 1, target: "rand", art: "comet", ops: [{ op: "dmg", n: 3, times: 3 }], up: { ops: [{ op: "dmg", n: 3, times: 4 }] }, text: "どれかの もやを {0} ずつ {t0}かい" },
    { id: "sukitsuki", name: "すきを つく", type: "atk", cost: 1, rar: 1, target: "one", art: "arrow", ops: [{ op: "dmg", n: 6 }, { op: "ifVuln", draw: 1, energy: 1 }], up: { ops: [{ op: "dmg", n: 9 }, { op: "ifVuln", draw: 1, energy: 1 }] }, text: "{0} はらう。すきだらけなら 1まい 引き ちから+1" },
    { id: "tategiri", name: "たてごと どーん", type: "atk", cost: 1, rar: 2, target: "one", art: "shieldbash", ops: [{ op: "dmgBlock" }], up: { cost: 0 }, text: "いまの たての 数だけ はらう" },
    { id: "ikioi", name: "いきおいづけ", type: "atk", cost: 1, rar: 2, target: "one", art: "wind", ops: [{ op: "dmgGrow", n: 6, grow: 4 }], up: { ops: [{ op: "dmgGrow", n: 6, grow: 6 }] }, text: "{0} はらう。つかう たびに +{g0}" },
    { id: "shiage", name: "しあげの いちげき", type: "atk", cost: 1, rar: 2, target: "one", art: "finish", ops: [{ op: "dmgPlayed", n: 4, per: 3 }], up: { ops: [{ op: "dmgPlayed", n: 4, per: 4 }] }, text: "{0} はらう。この番に 出した ふだ 1まいごとに +{p0}" },
    { id: "hoshiwari", name: "ほしを わる", type: "atk", cost: 3, rar: 3, target: "one", art: "crack", ops: [{ op: "dmg", n: 28 }], up: { ops: [{ op: "dmg", n: 36 }] }, text: "もやを {0} はらう" },
    { id: "zenryoku", name: "ぜんりょく", type: "atk", cost: 0, rar: 2, target: "one", art: "fire", exhaust: true, ops: [{ op: "dmg", n: 10 }], up: { ops: [{ op: "dmg", n: 14 }] }, text: "{0} はらう。1回きり" },

    { id: "junbi", name: "じゅんび うんどう", type: "skl", cost: 1, rar: 1, target: "self", art: "cards", ops: [{ op: "draw", n: 2 }], up: { ops: [{ op: "draw", n: 3 }] }, text: "{0}まい 引く" },
    { id: "katai", name: "かたい たて", type: "skl", cost: 2, rar: 1, target: "self", art: "bigshield", ops: [{ op: "block", n: 12 }], up: { ops: [{ op: "block", n: 16 }] }, text: "たてを {0} はる" },
    { id: "kamaete", name: "かまえて ひく", type: "skl", cost: 1, rar: 1, target: "self", art: "shieldcard", ops: [{ op: "block", n: 4 }, { op: "draw", n: 1 }], up: { ops: [{ op: "block", n: 7 }, { op: "draw", n: 1 }] }, text: "たてを {0}。{1}まい 引く" },
    { id: "yowarase", name: "よわらせる こえ", type: "skl", cost: 1, rar: 1, target: "all", art: "voice", ops: [{ op: "weak", n: 2 }], up: { ops: [{ op: "weak", n: 3 }] }, text: "ぜんぶの もやを へなへな {0}" },
    { id: "atsume", name: "ほし あつめ", type: "skl", cost: 0, rar: 2, target: "self", art: "stars", exhaust: true, ops: [{ op: "energy", n: 2 }], up: { ops: [{ op: "energy", n: 3 }] }, text: "ほしの ちから +{0}。1回きり" },
    { id: "hitoiki", name: "ひといき", type: "skl", cost: 1, rar: 2, target: "self", art: "heart", exhaust: true, ops: [{ op: "heal", n: 5 }], up: { ops: [{ op: "heal", n: 8 }] }, text: "げんきを {0} もどす。1回きり" },
    { id: "okawari", name: "たての おかわり", type: "skl", cost: 1, rar: 3, target: "self", art: "doubleshield", ops: [{ op: "dblBlock" }], up: { cost: 0 }, text: "いまの たてを 2ばいに する" },
    { id: "jiwajiwa", name: "じわじわの こな", type: "skl", cost: 1, rar: 1, target: "one", art: "powder", ops: [{ op: "poison", n: 5 }], up: { ops: [{ op: "poison", n: 7 }] }, text: "じわじわ {0}" },
    { id: "hikari", name: "ひらめきの ひかり", type: "skl", cost: 0, rar: 1, target: "self", art: "lamp", ops: [{ op: "draw", n: 1 }], up: { ops: [{ op: "draw", n: 2 }] }, text: "{0}まい 引く" },
    { id: "mamorikiri", name: "まもりきる", type: "skl", cost: 2, rar: 2, target: "self", art: "wall", ops: [{ op: "block", n: 8 }, { op: "weak", n: 1, all: true }], up: { ops: [{ op: "block", n: 11 }, { op: "weak", n: 2, all: true }] }, text: "たてを {0}。ぜんぶ へなへな {1}" },

    { id: "yaruki", name: "もえる やるき", type: "pow", cost: 1, rar: 2, target: "self", art: "flame", ops: [{ op: "str", n: 2 }], up: { ops: [{ op: "str", n: 3 }] }, text: "ずっと こうげき +{0}" },
    { id: "renkama", name: "れんぞく せいかいの かまえ", type: "pow", cost: 2, rar: 3, target: "self", art: "chain", ops: [{ op: "pow", key: "renkama", n: 1 }], up: { cost: 1 }, text: "せいかいが つづく ほど こうげき +1（+5まで）" },
    { id: "nokoru", name: "まいばんの たて", type: "pow", cost: 1, rar: 2, target: "self", art: "moon", ops: [{ op: "pow", key: "metal", n: 3 }], up: { ops: [{ op: "pow", key: "metal", n: 4 }] }, text: "番の おわりに たて +{0}" },
    { id: "megumi", name: "ほしの めぐみ", type: "pow", cost: 2, rar: 3, target: "self", art: "gift", ops: [{ op: "pow", key: "drawPlus", n: 1 }], up: { cost: 1 }, text: "まいばん 1まい 多く 引く" },
    { id: "toge", name: "とげの よろい", type: "pow", cost: 1, rar: 2, target: "self", art: "thorn", ops: [{ op: "pow", key: "thorns", n: 3 }], up: { ops: [{ op: "pow", key: "thorns", n: 5 }] }, text: "たたかれると {0} やりかえす" },
    { id: "moyabarai", name: "もやばらい", type: "pow", cost: 1, rar: 2, target: "self", art: "broom", ops: [{ op: "pow", key: "moyabarai", n: 4 }], up: { ops: [{ op: "pow", key: "moyabarai", n: 6 }] }, text: "もやカードを けすと たて +{0}" },
  ];
  const STARTER = ["hitofuri", "hitofuri", "hitofuri", "hitofuri", "hitofuri", "tate", "tate", "tate", "tate", "miyaburu"];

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

  /* できごと（ふしぎな マス）。2つから 1つ えらぶ */
  const EVENTS = [
    { id: "izumi", name: "ひかる いずみ", art: "spring", a: { label: "のむ", text: "げんき +12", fx: { heal: 12 } }, b: { label: "ふだを ひたす", text: "ふだを 1まい きたえる", fx: { upgrade: 1 } } },
    { id: "otoshimono", name: "おとしもの", art: "bagfound", a: { label: "かけらを ひろう", text: "かけら +30", fx: { kakera: 30 } }, b: { label: "おくまで さがす", text: "おまもり 1こ。げんき −6", fx: { relic: 1, hurt: 6 } } },
    { id: "ishi", name: "ふしぎな 石", art: "stone", a: { label: "ふだを あずける", text: "ふだを 1まい へらす", fx: { remove: 1 } }, b: { label: "さわる", text: "げんきの 上が +5", fx: { maxhp: 5 } } },
  ];

  root.BK_DATA = { CARDS, STARTER, ENEMIES, ENCOUNTERS, RELICS, EVENTS };
})(typeof window !== "undefined" ? window : globalThis);
