// ============================================================
//  家具目錄：名字、價格、擺放位置、像素圖
//  想加新家具？照著下面的格式多加一筆就好！
//    layer: "wall" 掛牆上 / "floor" 放地上 / "rug" 鋪地上（永遠在最底層）
//    rows: 像素圖，每個字元一種顏色（顏色表在 FURNI_PALETTE），"." 是透明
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
  { id: "chair", name: "木椅", price: 45, layer: "floor", rows: [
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
  { id: "beanbag", name: "懶骨頭", price: 55, layer: "floor", rows: [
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
  { id: "bed", name: "小床", price: 120, layer: "floor", rows: [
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
];

export const FURNI_BY_ID = Object.fromEntries(FURNITURE.map((f) => [f.id, f]));
export const MAX_FURNITURE = 30;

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
export function drawFurniture(canvas, type) {
  const f = FURNI_BY_ID[type];
  if (!f) return;
  canvas.width = f.rows[0].length;
  canvas.height = f.rows.length;
  const ctx = canvas.getContext("2d");
  f.rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === ".") return;
    ctx.fillStyle = FURNI_PALETTE[ch];
    ctx.fillRect(x, y, 1, 1);
  }));
}
