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
  /* タイプ。はじめの ふだが ちがい、ごほうびに 出る ふだも その タイプ＋きょうつう */
  const STARTERS = root.BK_CARDS.starters;
  const CLASSES = [
    { id: "kenshi", name: "ほしの けんし", text: "こうげきで おしきる", art: "bigsword" },
    { id: "mamorite", name: "ほしの まもりて", text: "たてを かさねて はねかえす", art: "bigshield" },
    { id: "mahou", name: "ほしの まほうつかい", text: "ほしだまを よんで はなつ", art: "stars" },
    { id: "tanken", name: "ほしの たんけんか", text: "ふだを けして 力に かえる", art: "lamp" },
  ];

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
    /* 上の そうで 出て くる てき */
    toge: { name: "とげもや", hp: [24, 24], hue: 120, size: 1.1, moves: [{ k: "block", n: 6, thorns: 2 }, { k: "atk", n: 8 }, { k: "atk", n: 8 }] },
    awate: { name: "あわてもや", hp: [15, 17], hue: 15, size: .8, moves: [{ k: "atk", n: 2, times: 3 }, { k: "atk", n: 2, times: 3 }, { k: "str", n: 1 }] },
    omoya: { name: "どっしりもや", hp: [34, 34], hue: 275, size: 1.35, moves: [{ k: "str", n: 3 }, { k: "atk", n: 10 }, { k: "atk", n: 5, block: 6 }] },
    kiri: { name: "きりもや", hp: [20, 20], hue: 170, size: 1, moves: [{ k: "weak", n: 2, vuln: 1 }, { k: "atk", n: 6 }, { k: "atk", n: 6 }] },
    arashi: { name: "あらしもや", hp: [52, 52], hue: 230, size: 1.6, elite: true, moves: [{ k: "atk", n: 3, times: 4 }, { k: "str", n: 2, block: 10 }, { k: "atk", n: 14 }] },
    yamabiko: { name: "やまびこもや", hp: [44, 44], hue: 60, size: 1.5, elite: true, first: [{ k: "vuln", n: 2 }], moves: [{ k: "atk", n: 7, times: 2 }, { k: "block", n: 12, thorns: 3 }, { k: "atk", n: 16 }] },
    fukurou2: { name: "ゆうやけフクロウ", hp: [94, 94], img: "boss", hue: 330, size: 2, boss: true, count: 3, countBlock: 14,
      moves: [{ k: "vuln", n: 2, label: "にらむ" }, { k: "atk", n: 10, label: "つつく" }, { k: "atk", n: 4, times: 2, label: "はばたき" }, { k: "str", n: 2, block: 8, label: "かぞえうた" }],
      moves2: [{ k: "atk", n: 13, label: "つつく" }, { k: "vuln", n: 2, label: "にらむ" }, { k: "atk", n: 5, times: 3, label: "はばたき" }, { k: "str", n: 2, block: 10, label: "かぞえうた" }] },
    fukurou3: { name: "たそがれフクロウ", hp: [96, 96], img: "boss", hue: 260, size: 2, boss: true, count: 2, countBlock: 8,
      moves: [{ k: "atk", n: 8, label: "つつく" }, { k: "weak", n: 2, label: "ねむたい うた" }, { k: "atk", n: 5, times: 2, label: "はばたき" }, { k: "str", n: 2, block: 6, label: "かぞえうた" }],
      moves2: [{ k: "atk", n: 12, label: "つつく" }, { k: "atk", n: 5, times: 3, label: "はばたき" }, { k: "weak", n: 2, label: "ねむたい うた" }, { k: "str", n: 3, block: 8, label: "かぞえうた" }] },
    fukurou4: { name: "つきよフクロウ", hp: [98, 98], img: "boss", hue: 200, size: 2, boss: true, count: 3, countBlock: 14,
      moves: [{ k: "atk", n: 3, times: 4, label: "はねの あめ" }, { k: "block", n: 12, thorns: 2, label: "はねを さかだてる" }, { k: "atk", n: 11, label: "つつく" }, { k: "str", n: 2, block: 8, label: "かぞえうた" }],
      moves2: [{ k: "atk", n: 4, times: 4, label: "はねの あめ" }, { k: "atk", n: 14, label: "つつく" }, { k: "block", n: 14, thorns: 3, label: "はねを さかだてる" }, { k: "str", n: 3, block: 8, label: "かぞえうた" }] },
    fukurou5: { name: "ほしぞらフクロウ", hp: [104, 104], img: "boss", hue: 60, size: 2, boss: true, count: 2, countBlock: 10,
      moves: [{ k: "weak", n: 2, vuln: 2, label: "ほしの まなざし" }, { k: "atk", n: 12, label: "つつく" }, { k: "atk", n: 4, times: 3, label: "はばたき" }, { k: "str", n: 3, block: 10, label: "かぞえうた" }],
      moves2: [{ k: "atk", n: 15, label: "つつく" }, { k: "atk", n: 5, times: 4, label: "ながれぼし" }, { k: "weak", n: 2, vuln: 2, label: "ほしの まなざし" }, { k: "str", n: 3, block: 12, label: "かぞえうた" }] },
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
  /* そうごとの 組み合わせ（2そうめ から）。上の そうほど 新しい てきと 多い 組み合わせ */
  const ENC_SOU = {
    2: { easy: [["moyacchi", "chibi"], ["hatena"], ["awate", "awate"], ["toge"]], hard: [["kata"], ["toge", "chibi"], ["awate", "awate", "awate"], ["uzu"], ["nemu", "awate"], ["futago", "futago"]], elite: [["akubi"], ["kagami"], ["arashi"]], boss: [["fukurou2"]] },
    3: { easy: [["toge"], ["kiri", "chibi"], ["awate", "awate"], ["hatena", "chibi"]], hard: [["omoya"], ["kiri", "toge"], ["uzu", "awate"], ["kata", "kiri"], ["nemu", "toge"], ["awate", "awate", "awate"]], elite: [["arashi"], ["yamabiko"], ["dorobou", "dorobou", "dorobou"]], boss: [["fukurou3"]] },
    4: { easy: [["toge"], ["kiri", "chibi"], ["awate", "awate"], ["omoya"]], hard: [["omoya"], ["kiri", "toge"], ["uzu", "awate"], ["kata", "kiri"], ["nemu", "awate"], ["futago", "futago"]], elite: [["arashi"], ["yamabiko"], ["akubi"]], boss: [["fukurou4"]] },
    5: { easy: [["omoya"], ["kiri", "awate"], ["toge", "chibi"], ["uzu"]], hard: [["omoya", "chibi"], ["kiri", "toge"], ["uzu", "awate"], ["kata", "kiri"], ["nemu", "toge"], ["awate", "awate", "awate"]], elite: [["arashi"], ["yamabiko"], ["kagami"]], boss: [["fukurou5"]] },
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
    /* 一覧表から（id は r＋行の 番号）。rar: 1 ふつう / 2 めずらしい / 3 とっておき。gain: もらった 時に おこる こと */
    { id: "r001", rar: 1, name: "あかい どんぐり", text: "さいしょの こうげきが +8 ダメージ", art: "acorn" },
    { id: "r004", rar: 1, name: "あさの ティーポット", text: "ひとやすみの つぎの たたかいで、はじめに ほしの ちから +2", art: "lamp" },
    { id: "r005", rar: 1, name: "ひとやすみの しおり", text: "こうげきを 出さなかった 番の つぎは ほしの ちから +1", art: "bookmark" },
    { id: "r007", rar: 1, name: "ビー玉の ふくろ", text: "たたかいの はじめ、ぜんいんに すきだらけ 1", art: "purse" },
    { id: "r012", rar: 1, name: "ちいさな くすりびん", text: "たたかいの はじめに げんき +2", art: "drop" },
    { id: "r027", rar: 1, name: "さかなの かざり", text: "ふだを もらうたび かけら +9", art: "gift" },
    { id: "r067", rar: 1, name: "しあわせの ひなぎく", text: "3番ごとに ほしの ちから +1", art: "stars" },
    { id: "r087", rar: 1, name: "かけらの ちょきんばこ", text: "1かい のぼるたび かけら +12", art: "purse" },
    { id: "r106", rar: 1, name: "ひらめきの だんごむし", text: "こうげきを 10まい 出すたび ほしの ちから +1", art: "spark" },
    { id: "r121", rar: 1, name: "ほしの ペンさき", text: "10回めの こうげきは ダメージが 2ばい", art: "pencil" },
    { id: "r127", rar: 1, name: "むしの こはく", text: "大きな もやの げんきが 少なく なる", art: "lens" },
    { id: "r129", rar: 1, name: "ちいさな しずく", text: "たたかいの はじめに ほしの しずくを 1まい もらう", art: "drop" },
    { id: "r133", rar: 1, name: "あかい おめん", text: "げんきが 半分 いかの 時 こうげき +3", art: "flame" },
    { id: "r134", rar: 1, name: "おやすみ まくら", text: "ひとやすみで もどる げんきが +15", art: "moon" },
    { id: "r159", rar: 1, name: "あまい いちご", text: "げんきの 上が +7", art: "heart", gain: { maxHp: 7 } },
    { id: "r177", rar: 1, name: "ブリキの とり", text: "ほしの びんを つかうたび げんき +5", art: "feather" },
    { id: "r187", rar: 1, name: "まもりの えのぐ", text: "もらった 時、まもり・くふうの ふだを 2まい きたえる", art: "shield", gain: { up: "skl", n: 2 } },
    { id: "r189", rar: 1, name: "といしの かけら", text: "もらった 時、こうげきの ふだを 2まい きたえる", art: "bigsword", gain: { up: "atk", n: 2 } },
    { id: "r045", rar: 2, name: "ふたつの かお", text: "こうげきを 出すたび、その 番だけ まもり +1", art: "doubleshield" },
    { id: "r050", rar: 2, name: "やすらぎの はね", text: "ひとやすみで、手もちの ふだ 5まいごとに げんき +3", art: "feather" },
    { id: "r054", rar: 2, name: "こおりの たまご", text: "ずっと きく ふだを もらう 時、きたえた 形に なる", art: "gift" },
    { id: "r095", rar: 2, name: "あたたかい たまご", text: "こうげきの ふだを もらう 時、きたえた 形に なる", art: "gift" },
    { id: "r176", rar: 2, name: "みどりの たまご", text: "まもり・くふうの ふだを もらう 時、きたえた 形に なる", art: "gift" },
    { id: "r063", rar: 2, name: "こびとの つの", text: "てきを たおすたび ほしの ちから +1、1まい 引く", art: "thorn" },
    { id: "r074", rar: 2, name: "まほうの インクびん", text: "ふだを 10まい 出すたび 1まい 引く", art: "powder" },
    { id: "r077", rar: 2, name: "くないの ふで", text: "1番に こうげきを 3まい 出すたび まもり +1", art: "pencil" },
    { id: "r146", rar: 2, name: "ほしの しゅりけん", text: "1番に こうげきを 3まい 出すたび こうげき +1", art: "burst" },
    { id: "r113", rar: 2, name: "ほしの せんす", text: "1番に こうげきを 3まい 出すたび たて 4", art: "wind" },
    { id: "r080", rar: 2, name: "ふうきりの ナイフ", text: "1番に まもり・くふうを 3まい 出すたび ぜんいんに 5 ダメージ", art: "finish" },
    { id: "r089", rar: 2, name: "ほねつき おにく", text: "たたかいの あと、げんきが 半分 いかなら +12", art: "heart" },
    { id: "r093", rar: 2, name: "すなどけいの おまもり", text: "番の はじめに ぜんいんに 3 ダメージ", art: "comet" },
    { id: "r104", rar: 2, name: "かげの まきもの", text: "たたかいの はじめに こがたなを 3まい もらう", art: "cards" },
    { id: "r116", rar: 2, name: "からくりの うつし", text: "ばんにんとの たたかいの はじめに げんき +25", art: "chain" },
    { id: "r120", rar: 2, name: "まるい なし", text: "げんきの 上が +10", art: "heart", gain: { maxHp: 10 } },
    { id: "r130", rar: 2, name: "ことりの カード", text: "ごほうびの ふだが 1まい 多く ならぶ", art: "cards" },
    { id: "r161", rar: 2, name: "ひのぼりの 日時計", text: "山ふだを 3回 まぜるたび ほしの ちから +2", art: "moon" },
    { id: "r163", rar: 2, name: "なみだの ペンダント", text: "しずかな かまえで たたかいが はじまる", art: "drop" },
    { id: "r166", rar: 2, name: "はこびやの かばん", text: "みせの ねだんが 少し 安く なる", art: "bag" },
    { id: "r190", rar: 2, name: "しろい けものの ぞう", text: "たたかいに かつと かならず ほしの びんが もらえる", art: "bell" },
    { id: "r009", rar: 3, name: "つばめの つぼ", text: "ずっと きく ふだを 出すたび げんき +2", art: "powder" },
    { id: "r028", rar: 3, name: "チャンピオンの ベルト", text: "すきだらけを あたえるたび へなへな 1 も あたえる", art: "chain" },
    { id: "r029", rar: 3, name: "すすの ほのお", text: "ふだが きえるたび ぜんいんに 3 ダメージ", art: "fire" },
    { id: "r041", rar: 3, name: "かれえだの ひらめき", text: "ふだが きえるたび、どれかの ふだを 1まい もらう", art: "broom" },
    { id: "r052", rar: 3, name: "かたい ほしの たまご", text: "たたかいで はじめて うける ダメージを ふせぐ", art: "bigshield" },
    { id: "r058", rar: 3, name: "ひりひり しょうが", text: "へなへなに ならない", art: "thorn" },
    { id: "r072", rar: 3, name: "おいしい アイスクリーム", text: "のこった ほしの ちからを つぎの 番に もちこせる", art: "lamp" },
    { id: "r081", rar: 3, name: "とかげの しっぽ", text: "げんきが 0に なった 時、1回だけ 半分まで もどる", art: "heart" },
    { id: "r083", rar: 3, name: "あまい マンゴー", text: "げんきの 上が +14", art: "heart", gain: { maxHp: 14 } },
    { id: "r109", rar: 3, name: "ふるい きんか", text: "もらった 時 かけら +100", art: "purse", gain: { kakera: 100 } },
    { id: "r123", rar: 3, name: "ふしぎな かいちゅう時計", text: "1番に 出した ふだが 3まい いかなら、つぎの 番 3まい 多く 引く", art: "moon" },
    { id: "r157", rar: 3, name: "ほしの こよみ", text: "7番めの おわりに ぜんいんに 52 ダメージ", art: "crack" },
    { id: "r178", rar: 3, name: "おもい てつの ぼう", text: "げんきが へる 時、1 少なく なる", art: "wall" },
    { id: "r182", rar: 3, name: "おさがりの こま", text: "手もとが 0まいに なると 1まい 引く", art: "wind" },
  ];

  /* ほしの びん。たたかいの 中で すぐ つかえる（問題なし・1回で なくなる）。ops は ふだと 同じ しくみ。
     rar: 1 ふつう / 2 めずらしい / 3 とっておき。col: びんの 中の 色 */
  const POTIONS = [
    { id: "b00", name: "かがやきの びん", rar: 3, target: "self", col: "#ffe680", text: "ほしの かまえに なる", ops: [{ op: "stance", s: "divine" }] },
    { id: "b11", name: "みだれうちの びん", rar: 2, target: "self", col: "#e0a060", text: "山ふだの 上から 3まいを つづけて 出す", ops: [{ op: "havoc", keep: true }, { op: "havoc", keep: true }, { op: "havoc", keep: true }] },
    { id: "b12", name: "ふたごの びん", rar: 2, target: "self", col: "#f0b0d0", text: "この 番、つぎの ふだを 2回 きかせる", ops: [{ op: "dupNext", n: 1 }] },
    { id: "b16", name: "よるの びん", rar: 3, target: "self", cls: "mahou", col: "#5a4a9a", text: "ほしだまの わくの 数だけ よるだまを よぶ", ops: [{ op: "orb", k: "D", n: "slots" }] },
    { id: "b19", name: "いのちびの びん", rar: 3, target: "self", col: "#ff9a6a", text: "げんきが 0に なると ふっかつ（上が 60なら 20）", ops: [{ op: "heal", frac: 3 }] },
    { id: "b23", name: "ねんりきの びん", rar: 1, target: "self", cls: "mahou", col: "#8ac0ff", text: "まりょく +2", ops: [{ op: "focus", n: 2 }] },
    { id: "b26", name: "ふわふわの びん", rar: 3, target: "self", col: "#e8f4ff", text: "すけすけ 1", ops: [{ op: "intang", n: 1 }] },
    { id: "b31", name: "ひろがりの びん", rar: 2, target: "self", cls: "mahou", col: "#a0e0d0", text: "ほしだまの わく +2", ops: [{ op: "slots", n: 2 }] },
    { id: "b33", name: "めぐみの びん", rar: 2, target: "self", col: "#b8f0a0", text: "いやし 5（番の おわりに げんきが もどり、1ずつ へる）", ops: [{ op: "pow", k: "regen", n: 5 }] },
    { id: "b38", name: "かまえの びん", rar: 2, target: "self", cls: "mamorite", col: "#f0c090", text: "もえる かまえか しずかな かまえを えらぶ", ops: [{ op: "wish", ids: ["kamae1", "kamae2"] }] },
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

  root.BK_DATA = { STARTERS, CLASSES, POTIONS, CARDS, STARTER, ENEMIES, ENCOUNTERS, ENC_SOU, RELICS, EVENTS };
})(typeof window !== "undefined" ? window : globalThis);
