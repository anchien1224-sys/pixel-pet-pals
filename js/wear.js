// ============================================================
//  寵物服裝：帽子、髮飾（頭）和眼鏡（臉）
//  頭飾是小小的字元畫，會自動戴在寵物頭頂（每種寵物、每個階段都會對齊）
//  眼鏡不用畫：程式會找到寵物的眼睛，自動畫上鏡框
//
//  slot:   head 頭 / face 臉（每個位置一次戴一件）
//  price:  商店價格（0 = 不在商店賣）
//  prize:  "gacha" = 只有扭蛋機轉得到；rarity = 稀有度
//  season: 季節限定（格式和家具一樣）
//  頭飾的欄位：rows 字元畫（寬度用偶數才會置中）、ov 最下面幾排疊在頭上（負數 = 飄在頭上）、dx 往右偏幾格
//  眼鏡的欄位：frame 鏡框色、fill 鏡片色（fillL / fillR 左右分開）、hi 反光
// ============================================================

const PAL = {
  K: "#1a1423", W: "#fff6e6", w: "#d8d2e6",
  P: "#ff8fb1", p: "#ffc4d6", D: "#d9577f",
  R: "#ff5d73", r: "#c23a52",
  Y: "#ffd84d", y: "#e0a82e",
  B: "#6fc3ff", G: "#7cdc8c", N: "#3a3747",
  M: "#9b6bd6", m: "#c49cf0", c: "#fff3a8", T: "#a8693a",
};

export const WEAR = [
  // ---------- 商店 ----------
  { id: "bow", name: "粉紅蝴蝶結", slot: "head", price: 60, ov: 2, rows: [
    "KK....KK",
    "KpPKKPpK",
    "KPPDDPPK",
    "KpPKKPpK",
    "KK....KK",
  ] },
  { id: "flower", name: "小花髮夾", slot: "head", price: 80, ov: 2, dx: 3, rows: [
    ".KKKK.",
    "KPPPPK",
    "KPYYPK",
    "KPYYPK",
    ".KKKK.",
  ] },
  { id: "beanie", name: "毛線帽", slot: "head", price: 120, ov: 1, rows: [
    "....KK....",
    "...KWWK...",
    "..KRRRRK..",
    ".KRrRRrRK.",
    "KWWWWWWWWK",
  ] },
  { id: "glasses", name: "圓框眼鏡", slot: "face", price: 100, frame: "#8a5a2e" },
  { id: "redglasses", name: "紅框眼鏡", slot: "face", price: 80, frame: "#ff5d73" },
  { id: "strawhat", name: "草帽", slot: "head", price: 90, ov: 3, rows: [
    "...KKKKKK...",
    "..KyYYYYyK..",
    "..KRRRRRRK..",
    "KKyYYYYYYyKK",
    "KYYYYYYYYYYK",
    "KKKKKKKKKKKK",
  ] },
  { id: "bunny", name: "兔耳髮箍", slot: "head", price: 100, ov: 1, rows: [
    "..KK....KK..",
    ".KWWK..KWWK.",
    ".KWPK..KPWK.",
    ".KWWK..KWWK.",
    "KDDDDDDDDDDK",
  ] },
  { id: "chef", name: "廚師帽", slot: "head", price: 110, ov: 2, rows: [
    ".KK.KK.KK.",
    "KWWKWWKWWK",
    "KWWWWWWWWK",
    ".KWWWWWWK.",
    ".KwwwwwwK.",
    ".KKKKKKKK.",
  ] },
  { id: "frog", name: "青蛙帽", slot: "head", price: 130, ov: 3, rows: [
    ".KKK....KKK.",
    "KWNWK..KWNWK",
    "KWWWKKKKWWWK",
    "KGGGGGGGGGGK",
    "KGGGGGGGGGGK",
    "KKKKKKKKKKKK",
  ] },
  { id: "santa", name: "聖誕帽", slot: "head", price: 150, ov: 1, dx: 1, season: { from: "12-01", to: "12-31", label: "聖誕節" }, rows: [
    "......KK..",
    ".....KWWK.",
    "....KRRK..",
    "...KRRRK..",
    "..KRRRRRK.",
    "KWWWWWWWWK",
  ] },

  { id: "sprout", name: "小嫩芽", slot: "head", price: 70, ov: 2, rows: [
    ".KK..KK.",
    "KGGKKGGK",
    ".KGGGGK.",
    "..KGGK..",
  ] },
  { id: "sailor", name: "水手帽", slot: "head", price: 100, ov: 2, rows: [
    "..KKKKKK..",
    ".KWWYYWWK.",
    "KBBBBBBBBK",
    "KKKKKKKKKK",
  ] },
  { id: "strawberry", name: "草莓帽", slot: "head", price: 120, ov: 3, rows: [
    ".KGGGGGGK.",
    "KRGGRRGGRK",
    "KRcRRRRcRK",
    "KRRRcRRRRK",
    "KKKKKKKKKK",
  ] },
  { id: "mushroom", name: "蘑菇帽", slot: "head", price: 140, ov: 3, rows: [
    "..KKKKKKKK..",
    ".KRWWRRRRRK.",
    "KRRWWRRRWWRK",
    "KRRRRRRRWWRK",
    "KKKKKKKKKKKK",
  ] },
  { id: "antlers", name: "麋鹿角", slot: "head", price: 130, ov: 3, season: { from: "12-01", to: "12-31", label: "聖誕節" }, rows: [
    "TK.TK..KT.KT",
    "KTTTK..KTTTK",
    "..KTK..KTK..",
    "..KTK..KTK..",
    "KRRRRRRRRRRK",
  ] },
  { id: "fortune", name: "財神帽", slot: "head", price: 168, ov: 3, season: { from: "01-15", to: "02-28", label: "農曆新年" }, rows: [
    "....KYYK....",
    "..KKRRRRKK..",
    ".KRRRYYRRRK.",
    "KKRRRYYRRRKK",
    "KYYYYYYYYYYK",
  ] },

  // ---------- 扭蛋限定 ----------
  { id: "propeller", name: "竹蜻蜓帽", slot: "head", price: 0, prize: "gacha", rarity: "super", ov: 3, rows: [
    ".RRRKKBBB.",
    "..KKYYKK..",
    ".KRRYYBBK.",
    "KRRRYYBBBK",
    "KKKKKKKKKK",
  ] },
  { id: "devil", name: "小惡魔角", slot: "head", price: 0, prize: "gacha", rarity: "rare", ov: 2, rows: [
    "KRK......KRK",
    "KRRK....KRRK",
    ".KrrK..KrrK.",
    "KNNNNNNNNNNK",
  ] },
  { id: "unicorn", name: "獨角獸角", slot: "head", price: 0, prize: "gacha", rarity: "common", ov: 2, rows: [
    "..KK..",
    ".KYYK.",
    ".KccK.",
    "KPPPPK",
  ] },
  { id: "party", name: "派對帽", slot: "head", price: 0, prize: "gacha", rarity: "common", ov: 1, rows: [
    "..YY..",
    "..KK..",
    ".KBGK.",
    ".KGBK.",
    "KBGBGK",
    "KKKKKK",
  ] },
  { id: "starclip", name: "星星髮夾", slot: "head", price: 0, prize: "gacha", rarity: "common", ov: 2, dx: 3, rows: [
    "..KK..",
    "KKYYKK",
    "KYYYYK",
    ".KYYK.",
    "KYKKYK",
    "KK..KK",
  ] },
  { id: "3d", name: "3D 眼鏡", slot: "face", price: 0, prize: "gacha", rarity: "common", frame: "#fff6e6", fillL: "#ff5d73", fillR: "#6fc3ff" },
  { id: "wizard", name: "魔法帽", slot: "head", price: 0, prize: "gacha", rarity: "rare", ov: 2, rows: [
    ".......KK...",
    "......KMMK..",
    "....KMcMMK..",
    "...KMMMMMMK.",
    "..KMMMcMMMMK",
    "KmmmmmmmmmmK",
  ] },
  { id: "halo", name: "天使光環", slot: "head", price: 0, prize: "gacha", rarity: "super", ov: 0, rows: [
    "KcYYYYYYcK",
    ".KKKKKKKK.",
  ] },
  { id: "catears", name: "貓耳髮箍", slot: "head", price: 0, prize: "gacha", rarity: "rare", ov: 1, rows: [
    "KK........KK",
    "KWK......KWK",
    "KPWK....KWPK",
    "KNNNNNNNNNNK",
  ] },
  { id: "shades", name: "酷酷墨鏡", slot: "face", price: 0, prize: "gacha", rarity: "rare", frame: "#1a1423", fill: "#2a2440", hi: "#8a86a8" },
  { id: "crown", name: "黃金皇冠", slot: "head", price: 0, prize: "gacha", rarity: "super", ov: 1, rows: [
    "Y..YY..Y",
    "KYKYYKYK",
    "KYYRYYYK",
    "KyyyyyyK",
  ] },
  { id: "hearts", name: "愛心眼鏡", slot: "face", price: 0, prize: "gacha", rarity: "super", frame: "#d9577f", fill: "#ff8fb1", hi: "#ffffff" },
];

export const WEAR_BY_ID = Object.fromEntries(WEAR.map((w) => [w.id, w]));
export const SLOTS = { head: "頭飾", face: "眼鏡" };

// 把頭飾、眼鏡畫在 16×16 的寵物圖上
//   rows = 寵物的字元畫，px(x, y, 顏色) = 畫一格
export function drawWear(rows, wear, px) {
  if (!wear) return;
  const face = WEAR_BY_ID[wear.face];
  if (face?.slot === "face") drawGlasses(rows, face, px);
  const head = WEAR_BY_ID[wear.head];
  if (head?.slot === "head") {
    // 頭頂 = 中間 4 格（第 6～9 格）第一次全部都有顏色的那一排
    let top = rows.findIndex((r) => [6, 7, 8, 9].every((x) => r[x] !== "."));
    if (top < 0) top = 0;
    const h = head.rows.length, w = head.rows[0].length;
    // 太高的帽子會超出畫布上緣 → 整頂往下移到剛好放得下
    const y0 = Math.max(0, top - (h - head.ov)), x0 = 8 - w / 2 + (head.dx || 0);
    head.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== ".") px(x0 + x, y0 + y, PAL[ch]);
    }));
  }
}

// 找出左右兩隻眼睛的範圍，畫鏡框（墨鏡會把鏡片塗滿）
function drawGlasses(rows, g, px) {
  const eyes = [null, null];
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== "E" && ch !== "H") return;
    const s = x < 8 ? 0 : 1, e = eyes[s] || (eyes[s] = { x0: x, x1: x, y0: y, y1: y });
    e.x0 = Math.min(e.x0, x); e.x1 = Math.max(e.x1, x); e.y0 = Math.min(e.y0, y); e.y1 = Math.max(e.y1, y);
  }));
  if (!eyes[0] || !eyes[1]) return; // 蛋、墓碑沒有眼睛
  eyes.forEach((e, i) => {
    const L = e.x0 - 1, R = e.x1 + 1, T = e.y0 - 1, B = e.y1 + 1;
    const fill = (i === 0 ? g.fillL : g.fillR) || g.fill; // 3D 眼鏡左右顏色不一樣
    for (let x = L; x <= R; x++) for (let y = T; y <= B; y++) {
      const edge = x === L || x === R || y === T || y === B;
      if (edge) px(x, y, g.frame);
      else if (fill) px(x, y, fill);
    }
    if (g.hi) px(e.x0, e.y0, g.hi);
  });
  // 中間的鼻樑
  const y = eyes[0].y0;
  for (let x = eyes[0].x1 + 2; x < eyes[1].x0 - 1; x++) px(x, y, g.frame);
}
