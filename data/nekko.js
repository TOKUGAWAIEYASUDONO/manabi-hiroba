/* ねっこの たんげん（2026-12-03 ユーザー要望）。画面には 依存しない。tools/test-nekko.js で 検査する。
   下位の 子は 前の 学年の 内容も わかって いない ことが ある。算数の 単元ごとに「もとに なる 単元（ねっこ）」を 1〜3つ 決めておき、
   「どれで あそぶ？」・つまずいた とき・★が とれなかった 結果で 見せて、そこへ すぐ 行けるように する。
   ・R[単元ID] = [ねっこの 単元ID…]  前の 学年を さきに、同じ 学年の 前の 単元を あとに 書く（3つまで。自分より 上の 学年は だめ）。
     AIの 下書き（学習指導要領の 系統を もとに）。先生の 目で 直してよい。新しい 算数の 単元を 足したら ここにも 足す（検査で 落ちる）
   ・roots(id) → ねっこの 配列（ない 単元は []）
   ・pick(id, ex, st) → つまずいた ときに すすめる ねっこ 1つ（id か null）
       ex = その 問題の 式 {nums,ops}（data/learnhelp.js の LH.parse）。整数の × ÷ で 1けた（2〜9）が あり、ねっこを たどると 九九が ある 単元なら その だん（33÷7 → 7の だん）
       st(id) = その 単元の いつもの ★（0〜3）。ねっこの 中で ★が いちばん 少ない もの（同じなら 学年の 低い もの）
   ・BONUS = もどって 7わりで もらえる どんぐり（data/collection.js の recordRun が 使う。単元ごとに 1回） */
(function (root) {
  "use strict";
  const R = {
    /* ---- 1年 ---- */
    "m1-kazoeru": [], "m1-kazu-kurabe": ["m1-kazoeru"], "m1-nanbanme": ["m1-kazoeru"], "m1-ikutsu-5to9": ["m1-kazoeru"],
    "m1-ikutsu-to-ikutsu": ["m1-ikutsu-5to9"], "m1-juu-to-ichi": ["m1-kazoeru"], "m1-narabi": ["m1-juu-to-ichi"], "m1-big-120": ["m1-narabi"],
    "m1-add10-small": ["m1-ikutsu-5to9"], "m1-add10-ten": ["m1-ikutsu-to-ikutsu", "m1-add10-small"], "m1-add10": ["m1-ikutsu-to-ikutsu"],
    "m1-sub10-small": ["m1-ikutsu-5to9"], "m1-sub10-ten": ["m1-ikutsu-to-ikutsu", "m1-sub10-small"], "m1-sub10": ["m1-ikutsu-to-ikutsu"],
    "m1-sub-zero": ["m1-sub10-ten"], "m1-make10": ["m1-ikutsu-to-ikutsu"], "m1-add-10to": ["m1-juu-to-ichi"], "m1-sub-10to": ["m1-juu-to-ichi", "m1-sub10-ten"],
    "m1-add-over10": ["m1-make10", "m1-add10-ten", "m1-add-10to"], "m1-add-kuri-98": ["m1-make10", "m1-add10-ten", "m1-add-10to"],
    "m1-add-kuri-765": ["m1-make10", "m1-add10-ten", "m1-add-10to"], "m1-add-kuri-small": ["m1-make10", "m1-add10-ten", "m1-add-10to"],
    "m1-add-kuriage": ["m1-make10", "m1-add10-ten", "m1-add-10to"],
    "m1-sub-over10": ["m1-ikutsu-to-ikutsu", "m1-sub10-ten", "m1-sub-10to"], "m1-sub-kuri-98": ["m1-ikutsu-to-ikutsu", "m1-sub10-ten", "m1-sub-10to"],
    "m1-sub-kuri-mix": ["m1-ikutsu-to-ikutsu", "m1-sub10-ten", "m1-sub-10to"], "m1-sub-kurisage": ["m1-ikutsu-to-ikutsu", "m1-sub10-ten", "m1-sub-10to"],
    "m1-add3-under10": ["m1-add10-ten"], "m1-add3-over10": ["m1-add3-under10", "m1-add-over10"], "m1-add3": ["m1-add10-ten", "m1-sub10-ten"],
    "m1-add-2d1-no": ["m1-narabi", "m1-add10-ten"], "m1-add-2keta": ["m1-narabi", "m1-add10-ten"], "m1-sub-2d1-no": ["m1-narabi", "m1-sub10-ten"],
    "m1-nanjuu": ["m1-juu-to-ichi", "m1-add10-ten"], "m1-tokei": ["m1-kazoeru"], "m1-tokei-fun": ["m1-tokei"],
    "m1-nagasa-kurabe": ["m1-kazu-kurabe"], "m1-kasa-kurabe": ["m1-kazu-kurabe"],
    "m1-bun-awase": ["m1-add10-ten"], "m1-bun-nokori": ["m1-sub10-ten"], "m1-bun-chigai": ["m1-sub10-ten", "m1-kazu-kurabe"],
    "m1-bun-junjo": ["m1-nanbanme", "m1-add10-ten"], "m1-bun-3kazu": ["m1-add3"], "m1-bun-add20": ["m1-add-over10", "m1-bun-awase"], "m1-bun-sub20": ["m1-sub-over10", "m1-bun-nokori"],
    /* ---- 2年 ---- */
    "m2-kazu-10ko": ["m1-big-120", "m1-juu-to-ichi"], "m2-keta3": ["m1-big-120"], "m2-kazu-sen": ["m1-narabi", "m2-keta3"], "m2-keta3-kurabe": ["m1-kazu-kurabe", "m2-keta3"],
    "m2-kazu-1000": ["m2-keta3"], "m2-keta4": ["m2-kazu-1000"], "m2-nanjuu": ["m1-nanjuu", "m2-kazu-10ko"],
    "m2-add-2d-no": ["m1-add-2d1-no", "m1-add10-ten"], "m2-add-2d1d": ["m1-add-over10", "m1-add-2d1-no"], "m2-add-2d-ones": ["m1-add-over10", "m2-add-2d-no"],
    "m2-add-2d-tens": ["m1-add-over10", "m2-add-2d-no"], "m2-add-2d-100": ["m2-add-2d-tens", "m2-keta3"], "m2-add-2d-both": ["m1-add-over10", "m2-add-2d-ones"],
    "m2-add-hissan": ["m1-add-over10", "m2-add-2d-no"], "m2-add-3d2d": ["m2-keta3", "m2-add-2d-no"],
    "m2-sub-2d-no": ["m1-sub-2d1-no", "m1-sub10-ten"], "m2-sub-2d1d": ["m1-sub-over10", "m1-sub-2d1-no"], "m2-sub-2d-ones": ["m1-sub-over10", "m2-sub-2d-no"],
    "m2-sub-3d-tens": ["m1-sub-over10", "m2-sub-2d-ones"], "m2-sub-3d-both": ["m2-sub-2d-ones", "m2-sub-3d-tens"], "m2-sub-100": ["m1-sub-over10", "m2-sub-2d-ones"],
    "m2-sub-3d2d-no": ["m2-keta3", "m2-sub-2d-no"], "m2-sub-hissan": ["m1-sub-over10", "m2-sub-2d-no"], "m2-keisan-kufu": ["m1-make10", "m2-add-2d-no"],
    "m2-kuku-1": ["m1-add10"], "m2-kuku-2": ["m1-add-over10"], "m2-kuku-3": ["m1-add-over10", "m2-kuku-2"], "m2-kuku-4": ["m2-kuku-2"], "m2-kuku-5": ["m1-add-over10"],
    "m2-kuku-6": ["m2-kuku-3"], "m2-kuku-7": ["m2-kuku-5", "m2-kuku-2"], "m2-kuku-8": ["m2-kuku-4"], "m2-kuku-9": ["m1-add-over10", "m2-kuku-3"],
    "m2-kuku-low": ["m1-add-over10"], "m2-kuku-high": ["m2-kuku-low"], "m2-kake-kimari": ["m2-kuku-low", "m2-kuku-high"], "m2-kuku-hole": ["m2-kuku-low", "m2-kuku-high"],
    "m2-kake-bunsho": ["m2-kuku-low"], "m2-bun-kake": ["m2-kuku-high", "m2-kake-bunsho"],
    "m2-bun-add": ["m1-bun-awase", "m2-add-2d-ones"], "m2-bun-sub": ["m1-bun-nokori", "m2-sub-2d-ones"], "m2-bun-gyaku": ["m2-bun-add", "m2-bun-sub"], "m2-bun-tani": ["m2-nagasa-keisan", "m2-kasa-keisan"],
    "m2-nagasa-mm": ["m1-nagasa-kurabe"], "m2-nagasa-m": ["m2-nagasa-mm"], "m2-nagasa-keisan": ["m2-nagasa-m", "m2-add-2d-no"], "m2-nagasa": ["m2-nagasa-mm", "m2-nagasa-m"],
    "m2-kasa-dl": ["m1-kasa-kurabe"], "m2-kasa-ml": ["m2-kasa-dl"], "m2-kasa-keisan": ["m1-add-over10", "m2-kasa-dl"], "m2-kasa": ["m2-kasa-dl", "m2-kasa-ml"],
    "m2-jikan-fun": ["m1-tokei-fun"], "m2-jikan-gozen": ["m1-tokei"], "m2-jikan-1nichi": ["m2-jikan-gozen"], "m2-jikan": ["m2-jikan-fun", "m2-jikan-1nichi"],
    "m2-zukei-namae": [], "m2-zukei-chokkaku": ["m2-zukei-namae"], "m2-zukei-hen": ["m2-zukei-chokkaku"], "m2-zukei": ["m2-zukei-namae"], "m2-hako": ["m2-zukei-chokkaku"],
    "m2-hyo": ["m1-kazu-kurabe"], "m2-bunsu": [],
    /* ---- 3年 ---- */
    "m3-kake-kimari": ["m2-kake-kimari", "m2-nanjuu"],
    "m3-mul-2d1d-no": ["m2-kuku-low", "m2-kuku-high", "m3-kake-kimari"], "m3-mul-2d1d-carry": ["m2-kuku-high", "m1-add-over10", "m3-mul-2d1d-no"],
    "m3-mul-3d1d": ["m2-keta3", "m3-mul-2d1d-carry"], "m3-mul-3d1d-zero": ["m3-mul-3d1d"], "m3-kake-hissan1": ["m2-kuku-low", "m2-kuku-high", "m2-add-2d-ones"],
    "m3-mul-2d2d-no": ["m3-mul-2d1d-no", "m3-kake-kimari"], "m3-mul-2d2d-carry": ["m2-add-2d-both", "m3-mul-2d1d-carry"], "m3-kake-hissan2": ["m2-add-2d-both", "m3-kake-hissan1"],
    "m3-div-kuku": ["m2-kuku-hole", "m2-kuku-low", "m2-kuku-high"], "m3-wari99": ["m2-kuku-hole", "m2-kuku-low", "m2-kuku-high"],
    "m3-div-01": ["m2-kuku-1", "m3-div-kuku"], "m3-div-rem-small": ["m2-kuku-high", "m2-kuku-low", "m3-div-kuku"], "m3-div-rem-large": ["m2-kuku-high", "m2-kuku-low", "m3-div-kuku"],
    "m3-amari": ["m2-kuku-high", "m2-kuku-low", "m3-wari99"], "m3-ookii-wari": ["m2-nanjuu", "m3-div-kuku"], "m3-wari-bunsho": ["m2-kake-bunsho", "m3-div-kuku"],
    "m3-bun-amari": ["m3-amari", "m3-wari-bunsho"], "m3-bun-kiri": ["m3-bun-amari"], "m3-bun-bai": ["m2-bun-kake", "m3-div-kuku"], "m3-bun-kake": ["m2-bun-kake", "m3-mul-3d1d"],
    "m3-bun-addsub": ["m2-bun-add", "m2-bun-sub", "m3-add-3d-tens"], "m3-bun-tani": ["m2-bun-tani", "m3-omosa-kg"],
    "m3-add-3d-no": ["m2-add-3d2d", "m2-add-2d-no"], "m3-add-3d-ones": ["m2-add-2d-ones", "m3-add-3d-no"], "m3-add-3d-tens": ["m2-add-2d-both", "m3-add-3d-ones"],
    "m3-add-3d-1000": ["m2-add-2d-100", "m3-add-3d-tens"], "m3-add-4d": ["m2-keta4", "m3-add-3d-1000"], "m3-add-hissan": ["m2-add-hissan", "m2-add-2d-both"],
    "m3-sub-3d-no": ["m2-sub-3d2d-no", "m2-sub-2d-no"], "m3-sub-3d-ones": ["m2-sub-2d-ones", "m3-sub-3d-no"], "m3-sub-3d-chain": ["m2-sub-3d-both", "m3-sub-3d-ones"],
    "m3-sub-3d-zero": ["m2-sub-100", "m3-sub-3d-chain"], "m3-sub-1000": ["m2-sub-100", "m3-sub-3d-zero"], "m3-sub-4d": ["m2-keta4", "m3-sub-3d-chain"], "m3-sub-hissan": ["m2-sub-hissan", "m2-sub-3d-both"],
    "m3-anzan": ["m2-add-2d-ones", "m2-sub-2d-ones", "m2-keisan-kufu"], "m3-man": ["m2-keta4", "m2-kazu-1000"], "m3-kuuran": ["m2-bun-gyaku", "m2-kuku-hole"],
    "m3-nagai": ["m2-nagasa-m"], "m3-byou": ["m2-jikan-fun"],
    "m3-jikan-ato": ["m2-jikan-fun"], "m3-jikan-mae": ["m2-jikan-fun"], "m3-jikan-aida": ["m2-jikan-fun", "m2-jikan-1nichi"], "m3-jikan-tashi": ["m2-jikan-1nichi", "m3-jikan-ato"], "m3-jikan-keisan": ["m2-jikan", "m3-jikan-aida"],
    "m3-omosa-kg": ["m2-nagasa-m", "m2-kasa-ml"], "m3-omosa-t": ["m2-kazu-1000", "m3-omosa-kg"], "m3-omosa-keisan": ["m3-omosa-kg", "m3-add-3d-1000"], "m3-omosa": ["m2-kasa-ml", "m3-omosa-kg"],
    "m3-shosu": ["m2-kasa-dl", "m2-nagasa-mm"], "m3-dec-ikutsu": ["m2-kasa-dl", "m2-kazu-10ko"], "m3-dec-kurabe": ["m2-keta3-kurabe", "m3-dec-ikutsu"],
    "m3-shosu-tani": ["m2-nagasa-mm", "m2-kasa-dl", "m3-dec-ikutsu"], "m3-dec-add-no": ["m1-add10-ten", "m3-dec-ikutsu"], "m3-dec-add-carry": ["m1-add-over10", "m3-dec-add-no"],
    "m3-dec-sub-no": ["m1-sub10-ten", "m3-dec-ikutsu"], "m3-dec-sub-borrow": ["m1-sub-over10", "m3-dec-sub-no"], "m3-dec-sub": ["m1-sub-over10", "m3-dec-sub-no"], "m3-dec-seisu": ["m3-dec-add-no", "m3-dec-sub-no"],
    "m3-bunsu-imi": ["m2-bunsu"], "m3-frac-kurabe": ["m2-bunsu", "m3-bunsu-imi"], "m3-bunsu-add": ["m2-bunsu", "m3-bunsu-imi"], "m3-frac-1hiku": ["m1-sub10-ten", "m3-bunsu-imi"],
    "m3-frac-zu-hitotsu": ["m2-bunsu"], "m3-frac-zu-ikutsu": ["m2-bunsu", "m3-frac-zu-hitotsu"], "m3-frac-zu-nuru": ["m3-frac-zu-ikutsu"], "m3-frac-zu-masu": ["m2-kasa-dl", "m3-frac-zu-ikutsu"],
    "m3-frac-zu-bunbo": ["m3-frac-zu-ikutsu"], "m3-frac-zu-line": ["m2-kazu-sen", "m3-frac-zu-ikutsu"], "m3-frac-zu-moto": ["m3-frac-zu-ikutsu", "m3-frac-zu-line"],
    "m3-frac-zu-shosu": ["m3-dec-ikutsu", "m3-frac-zu-line"], "m3-frac-zu-tashi": ["m1-add10", "m3-frac-zu-ikutsu"], "m3-frac-zu-matome": ["m3-frac-zu-ikutsu", "m3-frac-zu-masu", "m3-frac-zu-line"],
    "m3-en-kotoba": ["m2-zukei-namae"], "m3-en-hankei": ["m2-kuku-2", "m3-en-kotoba"], "m3-en-narabi": ["m2-kuku-low", "m3-en-hankei"], "m3-en-kyuu": ["m3-en-hankei"], "m3-en": ["m2-zukei", "m3-en-kotoba"],
    "m3-sankaku-namae": ["m2-zukei-namae", "m2-zukei-chokkaku"], "m3-sankaku-kado": ["m3-sankaku-namae"], "m3-sankaku-mawari": ["m2-zukei-hen", "m3-sankaku-namae"],
    "m3-graph-memori": ["m2-hyo", "m2-kazu-sen"], "m3-graph-yomu": ["m2-hyo", "m3-graph-memori"], "m3-graph-kaku": ["m3-graph-memori"], "m3-hyo": ["m2-hyo", "m3-graph-memori"],
    /* ---- 4年 ---- */
    "m4-oku": ["m3-man"], "m4-gaisu-shisha": ["m3-man", "m2-kazu-sen"], "m4-gaisu-ue": ["m4-gaisu-shisha"], "m4-gaisu-hanni": ["m4-gaisu-shisha"],
    "m4-gaisu-mitsumori": ["m3-add-4d", "m4-gaisu-shisha"], "m4-gaisu": ["m3-man", "m4-gaisu-shisha"],
    "m4-div-2d1d-exact": ["m3-div-kuku", "m3-ookii-wari"], "m4-div-2d1d-rem": ["m3-amari", "m4-div-2d1d-exact"], "m4-div-3d1d-short": ["m3-amari", "m4-div-2d1d-rem"],
    "m4-div-3d1d-zero": ["m3-div-01", "m4-div-3d1d-short"], "m4-div-3d1d-rem": ["m3-amari", "m4-div-3d1d-short"],
    "m4-wari-21": ["m3-amari", "m3-mul-2d1d-carry", "m2-sub-2d-ones"], "m4-wari-31": ["m3-amari", "m3-mul-3d1d", "m4-wari-21"],
    "m4-div-2d2d-exact": ["m3-mul-2d1d-carry", "m4-div-2d1d-exact"], "m4-div-2d2d-rem": ["m3-amari", "m4-div-2d2d-exact"],
    "m4-div-3d2d-1q": ["m3-mul-2d1d-carry", "m3-sub-3d-chain", "m4-div-2d2d-rem"], "m4-div-3d2d-2q": ["m3-mul-2d2d-carry", "m3-sub-3d-chain", "m4-div-3d2d-1q"],
    "m4-wari-22": ["m3-mul-2d1d-carry", "m3-amari", "m4-wari-21"], "m4-wari-32": ["m3-mul-2d1d-carry", "m3-sub-3d-chain", "m4-wari-22"], "m4-wari-mitsumori": ["m3-ookii-wari", "m4-gaisu-shisha"],
    "m4-mul-3d2d-no": ["m3-mul-2d2d-no", "m3-mul-3d1d"], "m4-mul-3d2d-carry": ["m3-mul-2d2d-carry", "m3-add-4d"], "m4-kake-32": ["m3-kake-hissan2", "m3-mul-3d1d"],
    "m4-dec-add-hundredth": ["m3-dec-add-carry"], "m4-dec-sub-hundredth": ["m3-dec-sub-borrow"], "m4-shosu-add": ["m3-dec-add-carry", "m3-shosu"], "m4-shosu-sub": ["m3-dec-sub-borrow", "m3-shosu"],
    "m4-dec-keta": ["m3-dec-seisu", "m4-dec-add-hundredth"], "m4-dec-seisu": ["m3-dec-seisu"], "m4-dec-zero": ["m4-dec-add-hundredth"],
    "m4-dec-mul-int": ["m3-dec-ikutsu", "m3-mul-2d1d-carry"], "m4-shosu-kake": ["m3-dec-ikutsu", "m3-kake-hissan1"], "m4-dec-mul2": ["m3-mul-2d2d-carry", "m4-dec-mul-int"],
    "m4-dec-div-int": ["m3-dec-ikutsu", "m4-div-2d1d-exact"], "m4-shosu-wari": ["m3-dec-ikutsu", "m4-wari-21"], "m4-dec-susumu": ["m4-div-2d1d-rem", "m4-dec-div-int"],
    "m4-dec-gaisu": ["m4-gaisu-shisha", "m4-dec-susumu"], "m4-dec-amari": ["m3-amari", "m4-dec-div-int"],
    "m4-bunsu-kawaru": ["m3-bunsu-imi", "m3-amari"], "m4-bunsu-mixed": ["m3-bunsu-add", "m4-bunsu-kawaru"], "m4-frac-mixed-add": ["m3-bunsu-add", "m4-bunsu-kawaru"], "m4-frac-mixed-sub": ["m3-frac-1hiku", "m4-bunsu-kawaru"],
    "m4-kakudo": ["m3-sankaku-kado"], "m4-kaku-jougi": ["m3-sankaku-kado", "m4-kakudo"], "m4-kaku-ookii": ["m3-sub-3d-ones", "m4-kakudo"], "m4-kaku-keisan": ["m3-anzan", "m4-kakudo"],
    "m4-men-chou": ["m2-zukei-hen", "m3-mul-2d1d-carry"], "m4-men-sei": ["m2-zukei-hen", "m2-kuku-high"], "m4-men-hen": ["m3-div-kuku", "m4-men-chou"], "m4-men-kiri": ["m3-sub-3d-ones", "m4-men-chou"],
    "m4-men-a": ["m3-kake-kimari", "m4-men-chou"], "m4-menseki": ["m2-zukei-hen", "m3-kake-hissan1"], "m4-menseki-tan": ["m3-nagai", "m4-menseki"],
    "m4-kimari-kakko": ["m2-kake-kimari", "m3-anzan"], "m4-kimari-saki": ["m2-kuku-high", "m3-anzan"], "m4-kimari-mix": ["m4-kimari-kakko", "m4-kimari-saki"],
    "m4-kimari-kufu": ["m2-keisan-kufu", "m3-kake-kimari"], "m4-keisan-kimari": ["m4-kimari-kakko", "m4-kimari-saki"],
    "m4-henka": ["m3-kuuran", "m3-hyo"], "m4-bun-bai": ["m3-bun-bai"], "m4-bun-shiki": ["m3-bun-addsub", "m3-bun-kake"], "m4-bun-shosu": ["m3-dec-seisu", "m4-dec-mul-int"],
    /* ---- 5年 ---- */
    "m5-seisu-shosu": ["m4-oku", "m4-dec-keta"],
    "m5-dec-mul-tenths": ["m3-kake-hissan2", "m4-dec-mul-int"], "m5-dec-mul-hundredths": ["m4-dec-mul-int", "m5-dec-mul-tenths"], "m5-shosu-kake": ["m4-shosu-kake", "m4-dec-mul-int"],
    "m5-dec-div-tenths": ["m4-dec-div-int", "m4-wari-22"], "m5-dec-div-hundredths": ["m4-dec-susumu", "m5-dec-div-tenths"], "m5-shosu-wari": ["m4-shosu-wari", "m4-dec-susumu"],
    "m5-guusu": ["m3-amari"], "m5-baisu": ["m2-kuku-low", "m2-kuku-high"], "m5-yakusu": ["m3-wari99", "m3-amari"], "m5-kobaisu": ["m2-kuku-high", "m5-baisu"], "m5-koyakusu": ["m3-wari99", "m5-yakusu"],
    "m5-frac-reduce-one": ["m3-wari99", "m5-koyakusu"], "m5-frac-reduce-multi": ["m4-div-2d1d-exact", "m5-frac-reduce-one"], "m5-yakubun": ["m3-wari99", "m5-koyakusu"],
    "m5-frac-common-multiple": ["m2-kuku-high", "m5-kobaisu"], "m5-frac-common-coprime": ["m2-kuku-high", "m5-kobaisu", "m5-frac-common-multiple"], "m5-tsubun": ["m2-kuku-high", "m5-kobaisu"],
    "m5-frac-add-simple": ["m4-frac-mixed-add", "m5-frac-common-coprime"], "m5-frac-add-reduce": ["m5-frac-add-simple", "m5-frac-reduce-one"],
    "m5-frac-sub-simple": ["m4-frac-mixed-sub", "m5-frac-common-coprime"], "m5-frac-sub-reduce": ["m5-frac-sub-simple", "m5-frac-reduce-one"],
    "m5-bunsu-add": ["m4-bunsu-mixed", "m5-tsubun", "m5-yakubun"], "m5-bunsu-sub": ["m4-bunsu-mixed", "m5-tsubun", "m5-yakubun"],
    "m5-bs-shou": ["m3-wari99", "m3-bunsu-imi"], "m5-bs-toshosu": ["m3-bunsu-imi", "m4-dec-susumu"], "m5-bs-tobunsu": ["m3-bunsu-imi", "m4-dec-keta"], "m5-bunsu-shosu": ["m3-bunsu-imi", "m4-dec-susumu"],
    "m5-men-para": ["m4-men-chou"], "m5-men-tri": ["m4-men-chou", "m5-men-para"], "m5-menseki-sankaku": ["m4-menseki", "m4-div-2d1d-exact"],
    "m5-men-trap": ["m4-kimari-kakko", "m5-men-tri"], "m5-men-hishi": ["m4-men-chou", "m5-men-tri"], "m5-menseki-daikei": ["m4-kimari-kakko", "m5-menseki-sankaku"],
    "m5-enshu-motomeru": ["m3-en-hankei", "m4-dec-mul-int"], "m5-enshu-chokkei": ["m4-dec-div-int", "m5-enshu-motomeru"], "m5-enshu": ["m3-en", "m4-shosu-kake"],
    "m5-tai-chokuhou": ["m3-mul-2d1d-carry", "m4-men-chou"], "m5-tai-rippou": ["m2-kuku-high", "m5-tai-chokuhou"], "m5-tai-tani": ["m2-kasa-ml", "m4-menseki-tan"],
    "m5-tai-kumi": ["m4-men-kiri", "m5-tai-chokuhou"], "m5-taiseki": ["m3-kake-hissan2", "m4-menseki"],
    "m5-kaku-sankaku": ["m3-sankaku-kado", "m4-kaku-keisan"], "m5-kaku-shikaku": ["m4-kaku-keisan", "m5-kaku-sankaku"], "m5-kaku-takakkei": ["m3-mul-2d1d-carry", "m5-kaku-sankaku"], "m5-naikaku": ["m4-kakudo", "m4-kaku-keisan"],
    "m5-heikin-motomeru": ["m3-add-3d-tens", "m4-div-3d1d-short"], "m5-heikin-goukei": ["m3-mul-2d1d-carry", "m5-heikin-motomeru"], "m5-heikin-nokori": ["m3-sub-3d-ones", "m5-heikin-goukei"], "m5-heikin": ["m3-add-hissan", "m4-wari-31"],
    "m5-tan-ryou": ["m4-shosu-wari", "m4-bun-bai"],
    "m5-wari-pct": ["m3-dec-ikutsu", "m4-dec-keta"], "m5-wari-wariai": ["m4-bun-bai", "m4-dec-susumu"], "m5-wari-kuraberu": ["m4-bun-bai", "m5-dec-mul-tenths", "m5-wari-wariai"],
    "m5-wari-moto": ["m4-bun-bai", "m5-dec-div-tenths", "m5-wari-wariai"], "m5-hyakubun": ["m4-bun-bai", "m4-shosu-wari"], "m5-bun-wariai": ["m5-wari-wariai", "m5-wari-pct"], "m5-bun-buai": ["m4-dec-keta", "m5-wari-pct"],
    "m5-hayasa-motomeru": ["m4-div-2d1d-exact", "m5-tan-ryou"], "m5-hayasa-kansan": ["m2-jikan-1nichi", "m3-byou"], "m6-speed-distance": ["m3-mul-2d1d-carry", "m5-hayasa-motomeru"],
    "m6-speed-time": ["m4-div-2d1d-exact", "m5-hayasa-motomeru"], "m6-hayasa": ["m4-shosu-wari", "m5-tan-ryou"],
    /* ---- 6年 ---- */
    "m5-frac-mul-int": ["m4-bunsu-kawaru", "m5-frac-reduce-one"], "m5-frac-div-int": ["m4-bunsu-kawaru", "m5-frac-reduce-one"], "m5-bunsu-int": ["m4-bunsu-kawaru", "m5-yakubun"],
    "m6-frac-mul-proper": ["m5-frac-reduce-one", "m5-frac-mul-int"], "m6-frac-mul-cross": ["m5-frac-reduce-multi", "m6-frac-mul-proper"], "m6-frac-div-proper": ["m5-frac-div-int", "m6-frac-mul-proper"],
    "m6-frac-div-mixed": ["m4-bunsu-kawaru", "m6-frac-div-proper"], "m6-bunsu-kake": ["m5-yakubun", "m5-bunsu-int"], "m6-bunsu-wari": ["m5-bunsu-int", "m6-bunsu-kake"],
    "m6-mix-dec-frac": ["m5-bs-tobunsu", "m6-frac-mul-proper"], "m6-bunsu-shosu": ["m5-bunsu-shosu", "m6-bunsu-kake"],
    "m6-ratio-reduce": ["m5-koyakusu", "m5-frac-reduce-one"], "m6-hi-kantan": ["m5-yakubun", "m5-koyakusu"], "m6-hi-tokku": ["m2-kuku-high", "m6-hi-kantan"], "m6-bun-hi": ["m5-bun-wariai", "m6-hi-tokku"],
    "m6-en-hankei": ["m5-enshu-motomeru", "m5-dec-mul-tenths"], "m6-en-chokkei": ["m5-enshu-chokkei", "m6-en-hankei"], "m6-en-han": ["m4-dec-div-int", "m6-en-hankei"], "m6-en-menseki": ["m5-enshu", "m5-shosu-kake"],
    "m6-tai-kakuchuu": ["m5-tai-chokuhou", "m5-men-tri"], "m6-tai-enchuu": ["m5-tai-chokuhou", "m6-en-hankei"], "m6-chuutai": ["m5-taiseki", "m6-en-menseki"], "m6-oyoso-menseki": ["m4-gaisu-shisha", "m5-menseki-sankaku"],
    "m6-moji-atai": ["m3-kuuran", "m4-kimari-saki"], "m6-moji-xadd": ["m2-bun-gyaku", "m3-kuuran"], "m6-moji-xmul": ["m3-kuuran", "m3-div-kuku"], "m6-moji-shiki": ["m4-bun-shiki", "m6-moji-atai"], "m6-moji": ["m3-kuuran", "m4-bun-shiki"],
    "m6-hirei-y": ["m4-henka", "m5-dec-mul-tenths"], "m6-hirei-k": ["m4-henka", "m5-dec-div-tenths"], "m6-hanpi-y": ["m4-henka", "m4-div-2d1d-exact", "m6-hirei-y"],
    "m6-hanpi-k": ["m3-mul-2d1d-carry", "m6-hanpi-y"], "m6-hirei": ["m4-henka", "m5-tan-ryou"],
    "m6-baai-narabi": ["m2-kuku-low", "m3-mul-2d1d-no"], "m6-baai-kumi": ["m3-div-kuku", "m6-baai-narabi"], "m6-baai-kake": ["m2-kuku-low", "m6-baai-narabi"], "m6-baai": ["m2-kuku-low", "m3-hyo"],
    "m6-dai-chuuou": ["m3-hyo", "m5-heikin-motomeru"], "m6-dai-saihin": ["m2-hyo", "m3-hyo"], "m6-daihyou": ["m3-hyo", "m5-heikin"],
    "m6-tani": ["m3-omosa-t", "m4-menseki-tan", "m5-tai-tani"], "m6-bun-bunsu": ["m4-bun-bai", "m6-bunsu-kake"]
  };
  const KUKU = /^m2-kuku-(low|high|hole|[1-9])$/;
  const NK = { R, MAX: 3, BONUS: 2 };
  NK.roots = id => (R[id] || []).slice();
  /* ねっこを 2だん まで たどって 九九が あるか */
  const hasKuku = id => { const r1 = R[id] || []; return r1.some(x => KUKU.test(x) || (R[x] || []).some(y => KUKU.test(y))); };
  /* 式から 九九の だん（2〜9）。整数の × ÷ だけ。÷ は わる数、× は 1けたの ほう */
  NK.dan = function (ex) {
    if (!ex || !Array.isArray(ex.nums) || !Array.isArray(ex.ops) || ex.ops.length !== 1 || ex.nums.length !== 2) return 0;
    const [a, b] = ex.nums, op = ex.ops[0], one = n => Number.isInteger(n) && n >= 2 && n <= 9;
    if (op === "÷") return one(b) ? b : 0;
    if (op === "×") return one(b) ? b : one(a) ? a : 0;
    return 0;
  };
  NK.pick = function (id, ex, st, gOf) {
    const r = R[id] || []; if (!r.length) return null;
    const d = NK.dan(ex), g = typeof gOf === "function" ? gOf : (x => +x[1] || 0);
    if (d && +id[1] >= 3 && hasKuku(id)) return "m2-kuku-" + d;
    const s = typeof st === "function" ? st : () => 0;
    return r.slice().sort((a, b) => s(a) - s(b) || g(a) - g(b))[0];
  };
  root.MH_NEKKO = NK;
  if (typeof module !== "undefined" && module.exports) module.exports = NK;
})(typeof window !== "undefined" ? window : globalThis);
