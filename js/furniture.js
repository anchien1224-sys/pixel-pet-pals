// ============================================================
//  家具目錄：名字、價格、擺放位置、像素圖
//  想加新家具？照著下面的格式多加一筆就好！
//    layer: "wall" 掛牆上 / "floor" 放地上 / "rug" 鋪地上（永遠在最底層）
//    rows: 像素圖，每個字元一種顏色（顏色表在 FURNI_PALETTE），"." 是透明
//    use:  寵物可以怎麼用它 { pose: "sit" 坐 / "sleep" 睡, dx: 左右偏移, dy: 離底部幾格,
//          front: 從第幾排開始畫在寵物前面（看起來像陷進去 / 蓋被子）, fromCol: 從第幾欄開始 }
//    prize: "claw" 夾娃娃機 / "gacha" 扭蛋機 才拿得到（商店不賣），rarity: common / rare / super
//    season: 季節限定 { from: "月-日", to: "月-日", label: "名稱" }，只有這段期間買得到
// ============================================================

export const FURNI_PALETTE = {
  K: "#1a1423", // 外框
  B: "#4a2d1a", // 深木（書櫃背板）
  b: "#a0673a", // 木頭亮
  o: "#7a4a2a", // 木頭暗
  L: "#3f8a45", // 葉子
  l: "#7cc36e", // 葉子亮
  T: "#c8643b", // 陶盆
  t: "#e8935f", // 陶盆亮
  R: "#d6455f", // 紅
  r: "#f0899b", // 淺紅
  Y: "#ffd84d", // 黃
  A: "#5aa9e6", // 水藍
  s: "#a9dcff", // 天空 / 反光
  S: "#2e4a7a", // 螢幕
  O: "#ff9a3c", // 金魚橘
  W: "#fff6e6", // 白
  w: "#d8d2e6", // 淺灰
  g: "#5b606b", // 深灰
  P: "#ff8fb1", // 粉
  p: "#ffc4d6", // 淺粉
  M: "#9b6bd6", // 紫
  m: "#c49cf0", // 淺紫
  n: "#6e48a8", // 深紫
  y: "#e0a82e", // 深金
  c: "#fff3a8", // 金色反光
  G: "#2f5a3a", // 黑板綠
  C: "#8a5a3a", // 咖啡
};

export const FURNITURE = [
  { id: "plant", name: "小盆栽", price: 30, layer: "floor", rows: [
    "...l..l...",
    "..lLl.lL..",
    ".lLLlLLLl.",
    ".lLlLLlLl.",
    "..lLLLLl..",
    ".lLlLLlLl.",
    "..lLLLLl..",
    "....LL....",
    "..KKKKKK..",
    "..KtTTTK..",
    "..KTTTTK..",
    "...KTTK...",
    "...KTTK...",
    "...KKKK...",
  ]},
  { id: "lamp", name: "立燈", price: 35, layer: "floor", rows: [
    "..KKKK..",
    ".KYYYYK.",
    ".KYYYYK.",
    "KYYYYYYK",
    "KKKKKKKK",
    "...KK...",
    "...gg...",
    "...gg...",
    "...gg...",
    "...gg...",
    "...gg...",
    "...gg...",
    "...gg...",
    "..KKKK..",
    ".KggggK.",
    ".KKKKKK.",
  ]},
  { id: "rug", name: "圓點地毯", price: 40, layer: "rug", rows: [
    "..KKKKKKKKKKKKKKKKKKKK..",
    ".KRRrRRrRRrRRrRRrRRrRRK.",
    "KRYrrrrrrrrrrrrrrrrrrYRK",
    "KRYrrrrrrrrrrrrrrrrrrYRK",
    ".KRRrRRrRRrRRrRRrRRrRRK.",
    "..KKKKKKKKKKKKKKKKKKKK..",
  ]},
  { id: "clock", name: "掛鐘", price: 40, layer: "wall", rows: [
    "..KKKKKK..",
    ".KWWWWWWK.",
    "KWWWKWWWWK",
    "KWWWKWWWWK",
    "KWWWKKKWWK",
    "KWWWWWWWWK",
    "KWWWWWWWWK",
    ".KWWWWWWK.",
    "..KKKKKK..",
  ]},
  { id: "chair", name: "木椅", price: 45, layer: "floor", use: { pose: "sit", dx: 0, dy: 4, front: 7 }, rows: [
    "..KKKKKKKK..",
    "..KbbbbbbK..",
    "..KboooobK..",
    "..KboooobK..",
    "..KbbbbbbK..",
    "..KoKKKKoK..",
    "..KoK..KoK..",
    "KKKKKKKKKKKK",
    "KbbbbbbbbbbK",
    "KooooooooooK",
    "KKKKKKKKKKKK",
    ".KoK....KoK.",
    ".KoK....KoK.",
    ".KKK....KKK.",
  ]},
  { id: "painting", name: "風景畫", price: 50, layer: "wall", rows: [
    "KKKKKKKKKKKKKK",
    "KbbbbbbbbbbbbK",
    "KbssssssssYYbK",
    "KbssssssssYYbK",
    "KbssssssssssbK",
    "KbsssslsssssbK",
    "KbssslllssslbK",
    "KbsslllllslLbK",
    "KbllLLllllLLbK",
    "KbLLLLLLLLLLbK",
    "KbbbbbbbbbbbbK",
    "KKKKKKKKKKKKKK",
  ]},
  { id: "beanbag", name: "懶骨頭", price: 55, layer: "floor", use: { pose: "sit", dx: 0, dy: 2, front: 4 }, rows: [
    "....KKKKKK....",
    "..KKMMMMMMKK..",
    ".KMMMmmMMMMMK.",
    "KMMmmMMMMMMMMK",
    "KMMMMMMMMMMMMK",
    "KMMMMMMMMMMMMK",
    "KMMMMMMMMMMMMK",
    "KnMMMMMMMMMMnK",
    ".KnnMMMMMMnnK.",
    "..KKKKKKKKKK..",
  ]},
  { id: "lights", name: "星星燈串", price: 60, layer: "wall", rows: [
    "KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK",
    "..K....K....K....K....K....K....",
    ".YYY..RRR..AAA..lll..PPP..YYY...",
    "..Y....R....A....l....P....Y....",
  ]},
  { id: "bookshelf", name: "書櫃", price: 80, layer: "floor", rows: [
    "KKKKKKKKKKKKKK",
    "KbbbbbbbbbbbbK",
    "KbRRALLYMMAgbK",
    "KbRRALLYMMAgbK",
    "KbRRALLYMMAgbK",
    "KbbbbbbbbbbbbK",
    "KbYAABRRLMgBbK",
    "KbYAABRRLMgBbK",
    "KbYAABRRLMgBbK",
    "KbbbbbbbbbbbbK",
    "KbBBMMLLBRYYbK",
    "KbBBMMLLBRYYbK",
    "KbBBMMLLBRYYbK",
    "KbbbbbbbbbbbbK",
    "KKKKKKKKKKKKKK",
    ".KK........KK.",
  ]},
  { id: "fishbowl", name: "金魚缸", price: 90, layer: "floor", rows: [
    "...KKKKKKKK...",
    "..KwwwwwwwwK..",
    "...KssssssK...",
    "..KAAAAAAAAK..",
    ".KAAAAAAAAAAK.",
    "KAAOOAAAAAAAAK",
    "KAOOOOOAAAAsAK",
    "KAAOOAAAAAAsAK",
    "KAAAAAAAAAAAAK",
    ".KAAAAAOOAAAK.",
    ".KAAAAAAAAAAK.",
    "..KAAlAAlAAK..",
    "...KlLlLlLK...",
    "....KKKKKK....",
  ]},
  { id: "tv", name: "復古電視", price: 100, layer: "floor", rows: [
    "KKKKKKKKKKKKKKKK",
    "KggggggggggggggK",
    "KgKKKKKKKKKKKKgK",
    "KgKSSSSSSSSSsKgK",
    "KgKSSSSSSSSssKgK",
    "KgKSSSSSSSSSSKgK",
    "KgKSSSSSSSSSSKgK",
    "KgKSSSSSSSSSSKgK",
    "KgKKKKKKKKKKKKgK",
    "KggggggggggRgYgK",
    "KKKKKKKKKKKKKKKK",
    "....KbbbbbbK....",
    "...KbbbbbbbbK...",
    "...KKKKKKKKKK...",
  ]},
  { id: "bed", name: "小床", price: 120, layer: "floor", use: { pose: "sleep", dx: 3, dy: 3, front: 4, fromCol: 9 }, rows: [
    "KKKK..................",
    "KbbK..................",
    "KbbK..................",
    "KbbKKKKKK.............",
    "KbbKWWWWWKKKKKKKKKKKKK",
    "KbbKWWWWWKPPPPPPPPPPPK",
    "KbbKKKKKKKPpPpPpPpPpPK",
    "KbbKwwwwwKPPPPPPPPPPPK",
    "KbbKKKKKKKKKKKKKKKKKKK",
    "KbbbbbbbbbbbbbbbbbbbbK",
    "KoKKKKKKKKKKKKKKKKKKoK",
    "KKK................KKK",
  ]},
  { id: "cactus", name: "仙人掌", price: 35, layer: "floor", rows: [
    "....KK....",
    "...KlLK...",
    "...KlLK.K.",
    ".K.KlLKKlK",
    "KlKKlLKKlK",
    "KlLLlLLLLK",
    ".KKKlLKKK.",
    "...KlLK...",
    "..KKKKKK..",
    "..KtTTTK..",
    "..KTTTTK..",
    "...KKKK...",
  ]},
  { id: "radio", name: "收音機", price: 45, layer: "floor", rows: [
    "......K.....",
    ".......K....",
    "KKKKKKKKKKKK",
    "KRRRRRRRRRRK",
    "KRKKKKRWWWRK",
    "KRKgKgRWWWRK",
    "KRKKKKRRYRRK",
    "KRKgKgRRRRRK",
    "KRKKKKRRYRRK",
    "KRRRRRRRRRRK",
    "KKKKKKKKKKKK",
  ]},
  { id: "table", name: "小茶几", price: 40, layer: "floor", rows: [
    "......KKK.....",
    ".....KWWWKK...",
    ".....KWCWK.K..",
    ".....KWWWKK...",
    "KKKKKKKKKKKKKK",
    "KbbbbbbbbbbbbK",
    "KooooooooooooK",
    "KKKKKKKKKKKKKK",
    ".KoK......KoK.",
    ".KoK......KoK.",
    ".KKK......KKK.",
  ]},
  { id: "mirror", name: "圓鏡", price: 50, layer: "wall", rows: [
    "..KKKK..",
    ".KyyyyK.",
    "KyssWsyK",
    "KysWssyK",
    "KyssssyK",
    "KysssWyK",
    "KyssssyK",
    ".KyyyyK.",
    "..KKKK..",
  ]},
  { id: "blackboard", name: "小黑板", price: 55, layer: "wall", rows: [
    "KKKKKKKKKKKKKKKKKK",
    "KbbbbbbbbbbbbbbbbK",
    "KbGGGGGGGGGGGGGGbK",
    "KbGWGWGGGGGGGGGGbK",
    "KbGWWWGGPGPGGGGGbK",
    "KbGWGWGGPPPGGGGGbK",
    "KbGGGGGGGPGGGGWWbK",
    "KbGGGGGGGGGGGGGGbK",
    "KbbbbbbbbbbbbbbbbK",
    "KKKKKKKKKKKKKKKKKK",
  ]},
  { id: "petbed", name: "寵物窩", price: 60, layer: "floor", use: { pose: "sleep", dx: 0, dy: 3, front: 4 }, rows: [
    "..KKKKKKKKKKKK..",
    ".KPPPPPPPPPPPPK.",
    "KPPKKKKKKKKKKPPK",
    "KPPKppppppppKPPK",
    "KPPPPPPPPPPPPPPK",
    "KPrPPPrPPPrPPPrK",
    ".KKKKKKKKKKKKKK.",
  ]},
  { id: "desk", name: "書桌", price: 65, layer: "floor", rows: [
    "..KKK...........",
    "..KAK.....KKKK..",
    ".KKKKK....KWWK..",
    "KKKKKKKKKKKKKKKK",
    "KbbbbbbbbbbbbbbK",
    "KKKKKKKKKKKKKKKK",
    "KoK.......KbbbbK",
    "KoK.......KbYbbK",
    "KoK.......KKKKKK",
    "KoK.......KbbbbK",
    "KoK.......KbYbbK",
    "KKK.......KKKKKK",
  ]},
  { id: "sofa", name: "紅沙發", price: 75, layer: "floor", use: { pose: "sit", dx: 0, dy: 5, front: 5 }, rows: [
    "..KKKKKKKKKKKKKKKK..",
    ".KRRRRRRRRRRRRRRRRK.",
    ".KRrrrrrrrrrrrrrrRK.",
    ".KRRRRRRRRRRRRRRRRK.",
    "KKKRRRRRRRRRRRRRRKKK",
    "KRRKKKKKKKKKKKKKKRRK",
    "KRRKrrrrrrrrrrrrKRRK",
    "KRRKRRRRRRRRRRRRKRRK",
    "KRRKKKKKKKKKKKKKKRRK",
    "KRRRRRRRRRRRRRRRRRRK",
    "KKKKKKKKKKKKKKKKKKKK",
    ".KoK............KoK.",
    ".KKK............KKK.",
  ]},
  { id: "fridge", name: "小冰箱", price: 85, layer: "floor", rows: [
    "KKKKKKKKKK",
    "KWWWWWWWWK",
    "KWWWWWWgWK",
    "KWWWWWWgWK",
    "KwwwwwwwwK",
    "KKKKKKKKKK",
    "KWWWWWWWWK",
    "KWRWWWWgWK",
    "KWWWWWWgWK",
    "KWWYWWWgWK",
    "KWWWWWWWWK",
    "KWWWWWWWWK",
    "KwwwwwwwwK",
    "KKKKKKKKKK",
    ".KK....KK.",
  ]},
  // ---------------- 季節限定 ----------------
  { id: "xmastree", name: "聖誕樹", price: 88, layer: "floor", season: { from: "12-01", to: "12-31", label: "聖誕節" }, rows: [
    "......YY......",
    ".....YYYY.....",
    "......YY......",
    ".....KlLK.....",
    "....KlLLLK....",
    "...KlLRLLLK...",
    "...KLLLLYLK...",
    "..KlLLLLLLLK..",
    "...KLLALLLK...",
    "..KlLLLLRLLK..",
    ".KlLYLLLLLALK.",
    "..KLLLLLLLLK..",
    ".KlLLRLLLLYLK.",
    "KlLLLLLLLLLLLK",
    "KKKKKKKKKKKKKK",
    ".....KooK.....",
    "....KRRRRK....",
    "....KKKKKK....",
  ]},
  { id: "snowman", name: "雪人", price: 66, layer: "floor", season: { from: "12-01", to: "02-28", label: "冬季" }, rows: [
    "....KKKK....",
    "....KggK....",
    "....KggK....",
    "..KKKKKKKK..",
    "...KWWWWK...",
    "..KWKWWKWK..",
    "..KWWOOWWK..",
    "..KWWWWWWK..",
    "...KRRRRK...",
    "..KWWRWWWK..",
    ".KWWWWKWWWK.",
    "KWWWWWWWWWWK",
    "KWWWWWKWWWWK",
    "KwWWWWWWWWwK",
    ".KwwWWWWwwK.",
    "..KKKKKKKK..",
  ]},
  { id: "lantern", name: "新春燈籠", price: 66, layer: "wall", season: { from: "01-15", to: "02-28", label: "農曆新年" }, rows: [
    "....KK....",
    "....KK....",
    "..KKKKKK..",
    ".KRRRRRRK.",
    "KRRYRRYRRK",
    "KRRRRRRRRK",
    "KRRYYYYRRK",
    "KRRYRRYRRK",
    "KRRRRRRRRK",
    ".KRRRRRRK.",
    "..KKKKKK..",
    "....YY....",
    "...YYYY...",
    "...Y..Y...",
  ]},
  { id: "sakura", name: "櫻花盆栽", price: 70, layer: "floor", season: { from: "03-01", to: "04-30", label: "春天" }, rows: [
    "....KKKKKK....",
    "..KKppPPppKK..",
    ".KppPPppPPppK.",
    "KpPPppPPpPPppK",
    "KppPPpppPPpPpK",
    "KPppPPppPPPppK",
    ".KppPPppoPPpK.",
    "..KKpKoKKpKK..",
    ".....KooK.....",
    ".....KooK.....",
    "....KoooK.....",
    ".....KooK.....",
    "....KKKKKK....",
    "....KtTTtK....",
    "....KTTTTK....",
    ".....KTTK.....",
    ".....KKKK.....",
  ]},
  { id: "watermelon", name: "大西瓜", price: 45, layer: "floor", season: { from: "07-01", to: "08-31", label: "夏天" }, rows: [
    "..KKKKKKKKKK..",
    ".KRRKRRRRKRRK.",
    "KRRRRRRKRRRRRK",
    "KRKRRRRRRRRKRK",
    "KWWWWWWWWWWWWK",
    "KLLLLLLLLLLLLK",
    ".KKKKKKKKKKKK.",
  ]},
  { id: "pumpkin", name: "南瓜燈", price: 60, layer: "floor", season: { from: "10-01", to: "10-31", label: "萬聖節" }, rows: [
    "......KK......",
    "......KLK.....",
    "...KKKKKKKK...",
    "..KOOOOOOOOK..",
    ".KOOOOOOOOOOK.",
    "KOOYYOOOOYYOOK",
    "KOOOYOOOOYOOOK",
    "KOOOOOYYOOOOOK",
    "KOYYYYYYYYYYOK",
    ".KOOYOYOYOOOK.",
    "..KOOOOOOOOK..",
    "...KKKKKKKK...",
  ]},

  // ---------- 獎品：只能從夾娃娃機 / 扭蛋機拿到，商店不賣 ----------
  { id: "plush-bear", name: "小熊娃娃", price: 0, layer: "floor", prize: "claw", rarity: "common", rows: [
    ".KK....KK.",
    "KoKKKKKKoK",
    "KbbbbbbbbK",
    "KbKbbbbKbK",
    "KbbWKKWbbK",
    ".KbbWWbbK.",
    "..KbbbbK..",
    ".KbKWWKbK.",
    ".KbbWWbbK.",
    "..KK..KK..",
  ]},
  { id: "plush-bunny", name: "兔兔娃娃", price: 0, layer: "floor", prize: "claw", rarity: "common", rows: [
    "..KK..KK..",
    ".KWpK.KpWK",
    ".KWpKKKpWK",
    "..KWWWWWK.",
    ".KWWWWWWWK",
    ".KWKWWWKWK",
    ".KPWWKWWPK",
    "..KWWWWWK.",
    "..KWpppWK.",
    "..KWWWWWK.",
    "...KK.KK..",
  ]},
  { id: "plush-dino", name: "恐龍娃娃", price: 0, layer: "floor", prize: "claw", rarity: "common", rows: [
    "....KKKK..",
    "...KlllLK.",
    "...KlKllLK",
    "...KlllllK",
    "KK..KlLLK.",
    "KlK.KllK..",
    "KLlKKlllK.",
    ".KLllLllLK",
    "..KllllllK",
    "...KLKKLK.",
    "...KK..KK.",
  ]},
  { id: "plush-penguin", name: "企鵝娃娃", price: 0, layer: "floor", prize: "claw", rarity: "common", rows: [
    "...KKKK...",
    "..KSSSSK..",
    ".KSWWWWSK.",
    ".KSKWWKSK.",
    ".KSWOOWSK.",
    "KSSWWWWSSK",
    "KSKWWWWKSK",
    ".KSWWWWSK.",
    ".KSSWWSSK.",
    "..KOKKOK..",
    "..KK..KK..",
  ]},
  { id: "plush-chick", name: "小雞娃娃", price: 0, layer: "floor", prize: "claw", rarity: "common", rows: [
    "....KK....",
    "...KYK....",
    "..KKKKKK..",
    ".KYYYYYYK.",
    "KYYKYYKYYK",
    "KYYYOOYYYK",
    "KYrYYYYrYK",
    ".KYYYYYYK.",
    "KYYYYYYYYK",
    ".KYYYYYYK.",
    "..KOKKOK..",
    "...KK.KK..",
  ]},
  { id: "plush-cat", name: "貓咪娃娃", price: 0, layer: "floor", prize: "claw", rarity: "common", rows: [
    "K........K",
    "KwK....KwK",
    "KwwKKKKwwK",
    "KwwwwwwwwK",
    "KwKwwwwKwK",
    "KwwwPPwwwK",
    ".KwwwwwwK.",
    "..KwwwwK..",
    ".KwKwwKwK.",
    ".KwwwwwwKK",
    "..KKKKKKgK",
  ]},
  { id: "plush-gold", name: "金色麻糬娃娃", price: 0, layer: "floor", prize: "claw", rarity: "rare", rows: [
    "..........",
    "...KKKK...",
    "..KYcYYK..",
    ".KYcYYYYK.",
    "KYYYYYYYyK",
    "KYKYYYYKyK",
    "KYYYrrYYyK",
    "KyYYYYYYyK",
    ".KyyyyyyK.",
    "..KKKKKK..",
  ]},
  { id: "minigacha", name: "迷你扭蛋機", price: 0, layer: "floor", prize: "gacha", rarity: "rare", rows: [
    "..KKKKKK..",
    ".KsssssWK.",
    "KsPssYssWK",
    "KssAsssPsK",
    "KsYssPAssK",
    ".KssssssK.",
    "KKKKKKKKKK",
    "KRRRRRRRRK",
    "KRKKRRwwRK",
    "KRKgRRwgRK",
    "KRKKRRwwRK",
    "KRRRRRRRRK",
    "KRRKKKKRRK",
    "KRRKggKRRK",
    "KKKKKKKKKK",
  ]},
  { id: "discoball", name: "迪斯可球", price: 0, layer: "wall", prize: "gacha", rarity: "rare", rows: [
    "....KK....",
    "....gg....",
    "....gg....",
    "...KKKK...",
    ".KKswsmKK.",
    "KswsmswsmK",
    "KmswWmswsK",
    "KswsmswsmK",
    "KsmswsmswK",
    ".KKmswsKK.",
    "...KKKK...",
  ]},
  { id: "neon50", name: "「50」霓虹招牌", price: 0, layer: "wall", prize: "gacha", rarity: "rare", rows: [
    "KKKKKKKKKKKKKK",
    "KnnnnnnnnnnnnK",
    "KnPPPnnnPPPnnK",
    "KnPnnnnnPnPnnK",
    "KnPPPnnnPnPnnK",
    "KnnnPnnnPnPnnK",
    "KnPPPnnnPPPnnK",
    "KnnnnnnnnnnnnK",
    "KKKKKKKKKKKKKK",
  ]},
  { id: "arcade", name: "小街機", price: 0, layer: "floor", prize: "gacha", rarity: "rare", rows: [
    "KKKKKKKKKK",
    "KMMMMMMMMK",
    "KMKKKKKKMK",
    "KMKSsSSKMK",
    "KMKSSlSKMK",
    "KMKSSSSKMK",
    "KMKKKKKKMK",
    "KMMMMMMMMK",
    "KMgKMMRYMK",
    "KMKKMMMMMK",
    "KnnnnnnnnK",
    "KnnnKKnnnK",
    "KnnnnnnnnK",
    "KKKKKKKKKK",
  ]},
  { id: "trophy-gold", name: "黃金獎盃", price: 0, layer: "floor", prize: "gacha", rarity: "super", rows: [
    "KKKKKKKKKK",
    "KYcYYYYYyK",
    "KYcYYYYYyK",
    ".KYYYYYyK.",
    "..KYYYyK..",
    "...KYyK...",
    "....KK....",
    "...KYyK...",
    "..KKKKKK..",
    "..KbbbbK..",
    "..KoooOK..",
    "..KKKKKK..",
  ]},
];

export const FURNI_BY_ID = Object.fromEntries(FURNITURE.map((f) => [f.id, f]));
export const MAX_FURNITURE = 40; // 房間 + 倉庫加起來最多幾件

// 擺放範圍（以房間畫面的百分比計算；y 是家具「底部」的位置）
export const AREA = {
  wall:  { yMin: 12, yMax: 62 },
  floor: { yMin: 74, yMax: 98 },
  rug:   { yMin: 74, yMax: 98 },
};

export function furniSize(type) {
  const f = FURNI_BY_ID[type];
  return { w: f.rows[0].length, h: f.rows.length };
}

// 把家具畫到 canvas 上（1 像素 = 1 格，交給 CSS 放大）
// fromRow / fromCol：只畫一部分（寵物坐上去時，畫在寵物前面的那一塊）
export function drawFurniture(canvas, type, { fromRow = 0, fromCol = 0 } = {}) {
  const f = FURNI_BY_ID[type];
  if (!f) return;
  canvas.width = f.rows[0].length;
  canvas.height = f.rows.length;
  const ctx = canvas.getContext("2d");
  f.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === "." || y < fromRow || x < fromCol) return;
    ctx.fillStyle = FURNI_PALETTE[ch];
    ctx.fillRect(x, y, 1, 1);
  }));
}

// ---------------- 季節 ----------------
const md = (d) => (d.getMonth() + 1) * 100 + d.getDate();
const parseMD = (s) => { const [m, d] = s.split("-").map(Number); return m * 100 + d; };

// 今天在不在這個季節裡（支援跨年，例如 12-01 ~ 02-28）
export function inSeason(season, now = Date.now()) {
  if (!season) return true;
  const t = md(new Date(now)), a = parseMD(season.from), b = parseMD(season.to);
  return a <= b ? t >= a && t <= b : t >= a || t <= b;
}

// 還剩幾天 / 幾月幾號開賣
export function seasonText(season, now = Date.now()) {
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const [fm, fd] = season.from.split("-").map(Number);
  if (inSeason(season, now)) {
    const [tm, td] = season.to.split("-").map(Number);
    let end = new Date(today.getFullYear(), tm - 1, td);
    if (end < today) end = new Date(today.getFullYear() + 1, tm - 1, td);
    const days = Math.round((end - today) / 86400000) + 1;
    return { on: true, text: `${season.label}限定・剩 ${days} 天` };
  }
  return { on: false, text: `${season.label}限定・${fm}/${fd} 開賣` };
}
