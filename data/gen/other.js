/* 国語・社会・英語の型：既存の問題データ（window.MH_QUESTIONS）を単元で切り出す。データはコピーせず参照する。
   読み込み順：data/kanji-grade.js・data/questions.js・data/choices.js のあと（呼ばれたときに参照するので、順番はゆるい） */
(function (G) {
  const g = G.gens;
  const Q = () => window.MH_QUESTIONS || { kanji: [], kencho: [], eigo: [] };
  const CH = () => window.MH_CHOICE;
  /* 学期の 漢字（2026-12-03 ユーザー「国語の漢字の画面を学期ごとに」）。光村図書（令和6年度版）の 新出漢字の 順。
     出典：kanji.cloud「2024年度版 番号対照表（光村図書）」。学期の 区切りは 3年だけ 光村に そった プリント（kodomoprint.com）で 確認
     （1学期＝95字目「都」まで・2学期＝172字目「族」まで）。ほかの 学年は 3年と 同じ わりあい（95/200・172/200）の 目安 */
  const KANJI_ORDER = {
    1: "木大小一二三四五六七八九十子空先生男女手天青文字正見学校山水雨上下日火田川竹月車人気糸目玉村白土音花休虫金本森出中町入赤耳王口年立草名夕百円千犬早貝林右足石左力",
    2: "読雪声言行南図書方絵知春思記曜肉話聞黄色黒太毛高風晴多新考形体長近同今会社刀切内店姉妹線汽海魚広前元岩食教光家池組後数丸点買引羽雲夏公園通万頭来鳥歌分回直紙遠友朝顔毎当間昼半電外楽親父母兄弟午夜科国語算活工自時帰何合里週番画用角交明星東京古寺西止道野原台船米秋作理少谷細首鳴心冬戸麦茶地市場答歩才門弓矢計室馬北牛走売弱強",
    3: "詩葉習着登物持旅始進動深様面館号調使問意味湖漢由温酒題発章平決事落相洋服次所県有氷秒農仕球局全遊表昔世界速横指鉄安定運予送住具拾向坂悲緑開岸路感対区陽整部泳練助童申品商客式去倍筆銀植集化死都両負係員祭業板柱油港薬笛注悪者勝庫波放勉想写真列血暗橋暑寒軽命第返主州屋根荷守役豆育消取期畑終福急起苦待談鼻歯央階委級昭和駅皮皿短息美転病医飲重配度幸流族帳代曲投炭羊宿丁宮院礼等反君乗庭研究打受島追実神箱湯他身",
    4: "信達飛席建菜標例法類機械司典順録辞成訓印静愛昨城初景群必要的府茨栃埼奈潟富井梨量岐阜岡伝案説試選観旗利材関以季節郡戦争給飯包帯泣軍兵隊輪健康夫氏祝貨児器官良徒競芽梅約付清滋阪徳香媛佐賀崎熊鹿沖縄熱働栄養満令位置漁浴欠卒単結果径副臣街灯英参唱塩治刷変末種続折積松不議差念固便博浅倉札孫功加牧借挙協極求未芸各料然仲労焼冷照好最省課無側改周害共連願望失辺低敗老底票陸管衣完験別残希努束巣産候察特兆億鏡散民覚勇笑",
    5: "像経情象絶厚賞状喜解容技術適許可複構桜銅破修復眼停祖準備貿易際潔質報告属確識因造似限留現接応勢河歴史幹招句常序武士資査性非総測舎往演刊肥製謝罪暴防鉱績志航夢編険断境態逆判圧得比政興示張個支迷在独弁検提寄余仏貸効条件保評価賛妻混雑略採禁能過程豊布減護再増証責任統酸素設授紀財脈織築旧規則貯型液基額故婦救格職移墓義殺貧版述仮飼綿居永久毒営犯講師精慣囲益災枝費税制衛耕損粉均輸団務快燃率領導堂",
    6: "視砂腹段並降認洗異純射背捨舌乱域誌映拡展蔵訪我承蒸処就臨従恩裁律脳臓腸肺胃私密呼吸存刻激簡机難疑券障派警署銭勤諸供収納枚染宣暮探座幼著権尊庁装届沿冊宇宙俳誤幕晩模窓延論樹覧値源退厳優推貴策縮棒熟尺寸揮痛批傷若閉遺翌縦頂忠誠敵蚕己除仁泉裏系盟欲株善班危割否至宅糖紅卵乳創奏誕困看筋盛骨巻宝郷敬秘聖絹拝鋼亡干衆郵賃孝預穀俵訳忘暖詞朗胸片劇将皇后陛憲党閣革宗垂層磁操補担姿討専潮針穴灰奮済"
  };
  const TERM_AT = {};
  for (const k in KANJI_ORDER) { const a = [...KANJI_ORDER[k]], n = a.length, b1 = Math.round(n * 95 / 200), b2 = Math.round(n * 172 / 200); a.forEach((c, i) => { TERM_AT[c] = [+k, i < b1 ? 1 : i < b2 ? 2 : 3]; }); }
  /* ことばの 学期＝その 学年の 漢字の うち いちばん おそく ならう 字の 学期（その 学年の 漢字が ない ときは 1学期） */
  const kanjiTerm = x => { let t = 1; for (const c of x.q) { const v = TERM_AT[c]; if (v && v[0] === x.g && v[1] > t) t = v[1]; } return t; };
  G.kanjiTerm = kanjiTerm; G.KANJI_ORDER = KANJI_ORDER;
  // 漢字の読み（p.g 年の漢字。p.upTo=true なら p.g 年までの全部。p.t＝学期 1〜3 なら その 学期の ことばだけ）
  g.kanjiYomi = (r, p) => {
    const all = Q().kanji, pool = all.filter(x => (p.upTo ? x.g <= p.g : x.g === p.g) && (!p.t || kanjiTerm(x) === p.t));
    const item = r.pick(pool), wrong = CH().kanji(all, item, r.shuffle);
    return { q: item.q, raw: ["q"], stem: p.g <= 2 ? "この かんじの よみは？" : "この漢字の読みは？", a: item.a, ans: "choice4", choices: r.shuffle([item.a, ...wrong]), src: item.id };
  };
  // 県庁所在地（p.rg=地方コードの配列。なければ全国）。まちがいは同じ地方から、足りなければ近い地方から
  g.kencho = (r, p) => {
    const D = Q(), all = D.kencho, pool = p.rg ? all.filter(x => p.rg.includes(x.rg)) : all, item = r.pick(pool);
    const reg = D.kenchoRegions || {}, order = [item.rg, ...((reg[item.rg] || {}).near || [])];
    const wrong = [];
    for (const rg of order) for (const x of r.shuffle(all.filter(y => y.rg === rg && y.a !== item.a && !wrong.some(w => w.a === y.a)))) { if (wrong.length < 3) wrong.push(x); }
    return { q: item.q, stem: "県庁所在地は？", a: item.a, ans: "choice4", choices: r.shuffle([item.a, ...wrong.map(w => w.a)]), src: item.id };      // 県名・県庁名の読みは問題データ（questions.js）の《》に入っている
  };
  // 英単語（p.g 年・種類 p.cs の語を出す。まちがいは同じ種類から：choices.js）
  g.eigo = (r, p) => {
    const all = Q().eigo, list = all.filter(x => x.g <= p.g), pool = all.filter(x => x.g === p.g && (!p.cs || p.cs.includes(x.c))), item = r.pick(pool);
    const wrong = CH().eigo(list, item, r.shuffle);
    return { q: item.q, stem: "意味は？", a: item.a, ans: "choice4", choices: r.shuffle([item.a, ...wrong]), src: item.id };
  };
})(window.MH_GEN);
