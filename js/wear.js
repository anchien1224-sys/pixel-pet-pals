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

export const PAL = {
  K: "#1a1423", W: "#fff6e6", w: "#d8d2e6",
  P: "#ff8fb1", p: "#ffc4d6", D: "#d9577f",
  R: "#ff5d73", r: "#c23a52",
  Y: "#ffd84d", y: "#e0a82e",
  B: "#6fc3ff", G: "#7cdc8c", N: "#3a3747", H: "#c4183a", h: "#8a0f2c", V: "#6a6390",
  M: "#9b6bd6", m: "#c49cf0", c: "#fff3a8", T: "#a8693a",
};

// 小時候戴某些帽子要坐高一點的寵物（baby.up）
const SIT_HIGH = ["shiba", "rat", "cat", "rabbit"];

// 長大的兔子耳朵（顏色同 SPECIES.rabbit），帽子蓋住時往上伸
const RABBIT_EAR = [".KK.", "KBBK", "KBPK"];
const SHIBA_K = "#0c0a12"; // 黑柴犬的外框色
const RABBIT_CROWN = ["Y....YY....Y", "KY..KYYK..YK", "KYKKYYYYKKYK", "KYBYYRRYYBYK", "KyyyyyyyyyyK"];
const LOP_EAR = [".KDD", "KDDD", "KDD.", "KDD.", "KDD.", "KDDK", "KDDK", ".KK."];
const LOP_PAL = { K: "#1a1423", D: "#bd8f66" };
const drawLop = (px, top) => LOP_EAR.forEach((r, y) => [...r].forEach((ch, i) => { if (ch !== ".") for (const x of [i, 15 - i]) px(x, top + 1 + y, LOP_PAL[ch]); }));
const EAR_PAL = { K: "#1a1423", B: "#e3bd94", P: "#ff9fb6" };

const FROG_WIDE = ["....KKK..KKK....", "...KWWWKKWWWK...", "...KWNNKKNNWK...", "..KGGGGGGGGGGK..", ".KGGGGGGGGGGGGK.", "KGGPPGGKKGGPPGGK", "KGGGGGGGGGGGGGGK", "KKKKKKKKKKKKKKKK"];

export const WEAR = [
  // ---------- 商店 ----------
  { id: "bow", name: "粉紅蝴蝶結", slot: "head", price: 60, ov: 2, rows: [
    "KK....KK",
    "KpPKKPpK",
    "KPPDDPPK",
    "KpPKKPpK",
    "KK....KK",
  ], noEars: true, baby: { ov: 2, low: { dino: 1, slime: 1 }, rows: [
      ".KK......KK.",
      "KpPKK..KKPpK",
      "KPPPDKKDPPPK",
      "KPPPKDDKPPPK",
      "KPPPDKKDPPPK",
      "KDPKK..KKPDK",
      ".KK......KK.",
    ] }, grown: { ov: 2, low: { dino: 1, slime: 2, shiba: 1 }, rows: [
      ".KKK......KKK.",
      "KppPKK..KKPppK",
      "KpPPPDKKDPPPpK",
      "KPPPPKDDKPPPPK",
      "KPPPPKDDKPPPPK",
      "KPPPPDKKDPPPPK",
      "KDDPKK..KKPDDK",
      ".KKK......KKK.",
    ] } },
  { id: "flower", name: "小花髮夾", slot: "head", price: 80, byEar: true, tint: { mochi: { P: "#ffffff" } }, ov: 2, dx: 3, rows: [
    ".KKKK.",
    "KPPPPK",
    "KPYYPK",
    "KPYYPK",
    ".KKKK.",
  ], baby: { ov: 4, gap: 0, side: 2, rows: [
      ".KPK.",
      "KPPPK",
      "PPYPP",
      "KPPPK",
      ".KPK.",
    ] }, grown: { ov: 4, gap: 0, side: 2, rows: [
      ".KPK.",
      "KPPPK",
      "PPYPP",
      "KPPPK",
      ".KPK.",
    ] } },
  { id: "beanie", name: "毛線帽", slot: "head", price: 120, ov: 2, rows: [
    "....KKKK....",
    "...KWWWWK...",
    "...KWWWWK...",
    "..KKRRRRKK..",
    ".KRRrRRrRRK.",
    "KRRrRRRRrRRK",
    "KWWwWWWWwWWK",
    "KWWwWWWWwWWK",
  ], baby: { ov: 3, low: { shiba: -1, cat: -1, rabbit: -1 }, front: ["shiba", "cat", "rabbit"], rows: [
      "....KK....",
      "...KWWK...",
      "..KRRRRK..",
      ".KRrRRrRK.",
      "KRrRRRRrRK",
      "KWWwWWwWWK",
    ], slim: [
      "...KK...",
      "..KWWK..",
      "..KRRK..",
      ".KRrrRK.",
      "KWwWWwWK",
    ] }, grown: { hide: ["rabbit"], raise: true, ov: 3, up: true, low: { unicorn: -1 }, cat: ["...KKKK...", "..KWWWWK..", ".KRRRRRRK.", ".KrRRRRrK.", ".KRrRRrRK.", "KRrRRRRrRK", "KWwWWWWwWK"], front: ["unicorn", "dragon"], rows: [
      "....KKKK....",
      "...KWWWWK...",
      "..KRRRRRRK..",
      ".KRrRRRRrRK.",
      ".KRRrRRrRRK.",
      "KRRrRRRRrRRK",
      "KWWwWWWWwWWK",
    ], slim: [
      "....KK....",
      "...KWWK...",
      "..KRRRRK..",
      ".KRrRRrRK.",
      "KRrRRRRrRK",
      "KWWwWWwWWK",
    ] } },
  { id: "glasses", name: "圓框眼鏡", slot: "face", price: 100, frame: "#8a5a2e", alt: { otter: "#ffd84d" } },
  { id: "redglasses", name: "紅框眼鏡", slot: "face", price: 80, frame: "#ff5d73", alt: { mochi: "#a3123a", dragon: "#7a0f2b" } },
  { id: "strawhat", name: "草帽", slot: "head", price: 90, ov: 3, rows: [
    "....KKKKKK....",
    "...KyYYYYyK...",
    "...KYYYYYYK...",
    "...KRRRRRRK...",
    ".KKKRRRRRRKKK.",
    "KyYYYYYYYYYYyK",
    "KYYyYYYYYYyYYK",
    "KKKKKKKKKKKKKK",
  ], baby: { ov: 3, brim: 3, rows: [
      "....KKKK....",
      "...KYYYYK...",
      "...KRRRRK...",
      ".KKYYYYYYKK.",
      "KYYyyyyyyYYK",
      ".KKKKKKKKKK.",
    ], slim: [
      "...KKKK...",
      "..KYYYYK..",
      "..KRRRRK..",
      ".KYYYYYYK.",
      "KYyyyyyyYK",
      ".KKKKKKKK.",
    ], wide: [
      "....KKKKKK....",
      "...KYYYYYYK...",
      "...KRRRRRRK...",
      ".KKYYYYYYYYKK.",
      "KYYyyyyyyyyYYK",
      ".KKKKKKKKKKKK.",
    ] }, grown: { hide: ["rabbit"], ov: 3, low: { mochi: 1, penguin: 1 }, cover: true, raise: true, rows: [
      ".....KKKKKK.....",
      "...KKYYYYYYKK...",
      "...KYYyYYyYYK...",
      "...KRRRRRRRRK...",
      ".KKYYYYYYYYYYKK.",
      "KYYyYyYyyYyYyYYK",
      ".KKKKKKKKKKKKKK.",
    ], slim: [
      "....KKKK....",
      "...KYYYYK...",
      "...KRRRRK...",
      ".KKYYYYYYKK.",
      "KYYyyyyyyYYK",
      ".KKKKKKKKKK.",
    ] } },
  { id: "bunny", name: "兔耳髮箍", slot: "head", price: 100, ov: 1, rows: [
    "..KKK....KKK..",
    ".KWWWK..KWWWK.",
    ".KWPWK..KWPWK.",
    ".KWPWK..KWPWK.",
    ".KWPWK..KWPWK.",
    "..KWWK..KWWK..",
    "KDDDDDDDDDDDDK",
  ], baby: { ov: 2, rows: [
      ".KK....KK.",
      "KWWK..KWWK",
      "KWPK..KPWK",
      "KWPK..KPWK",
      ".KWKKKKWK.",
      ".KDDDDDDK.",
    ], slim: [
      "KK....KK",
      "KWK..KWK",
      "KPK..KPK",
      "KWK..KWK",
      ".KDDDDK.",
    ] }, grown: { ov: 2, rows: [
      ".KKK....KKK.",
      "KWWWK..KWWWK",
      "KWPWK..KWPWK",
      "KWPWK..KWPWK",
      "KWPWK..KWPWK",
      ".KWWKKKKWWK.",
      ".KDDDDDDDDK.",
    ], slim: [
      ".KK....KK.",
      "KWWK..KWWK",
      "KWPK..KPWK",
      "KWPK..KPWK",
      ".KWKKKKWK.",
      ".KDDDDDDK.",
    ] } },
  { id: "chef", name: "廚師帽", slot: "head", price: 110, ov: 2, rows: [
    "..KKK.KK.KKK..",
    ".KWWWKWWKWWWK.",
    "KWWWWWWWWWWWWK",
    "KWWWWWWWWWWWWK",
    ".KWWWwWWwWWWK.",
    "..KWWwWWwWWK..",
    "..KwwwwwwwwK..",
    "..KKKKKKKKKK..",
  ], baby: { ov: 2, up: true, rows: [
      ".KK.KK.KK.",
      "KWWKWWKWWK",
      "KWWWWWWWWK",
      ".KWWWWWWK.",
      ".KwwwwwwK.",
      ".KKKKKKKK.",
    ], slim: [
      ".KK..KK.",
      "KWWKKWWK",
      "KWWWWWWK",
      ".KwwwwK.",
      ".KKKKKK.",
    ] }, grown: { hide: ["rabbit"], raise: true, ov: 2, up: true, rows: [
      ".KKK.KK.KKK.",
      "KWWWKWWKWWWK",
      "KWWWWWWWWWWK",
      "KWWWWWWWWWWK",
      ".KWWWWWWWWK.",
      ".KwwwwwwwwK.",
      ".KKKKKKKKKK.",
    ], slim: [
      ".KK.KK.KK.",
      "KWWKWWKWWK",
      "KWWWWWWWWK",
      ".KWWWWWWK.",
      ".KwwwwwwK.",
      ".KKKKKKKK.",
    ] } },
  { id: "frog", name: "青蛙帽", slot: "head", price: 130, ov: 3, rows: [
    "..KKK....KKK..",
    ".KWWWK..KWWWK.",
    ".KWNNK..KNNWK.",
    ".KWNNKKKKNNWK.",
    "KGGGGGGGGGGGGK",
    "KGPPGGKKGGPPGK",
    "KGGGGGGGGGGGGK",
    "KKKKKKKKKKKKKK",
  ], noEars: true, baby: { ov: 3, rows: [
      "..KK..KK..",
      ".KWWKKWWK.",
      ".KWNKKNWK.",
      ".KGGGGGGK.",
      "KGPGKKGPGK",
      "KKKKKKKKKK",
    ], wide: [
      "...KK..KK...",
      "..KWWKKWWK..",
      "..KWNKKNWK..",
      "..KGGGGGGK..",
      ".KGGGGGGGGK.",
      "KGPPGKKGPPGK",
      "KKKKKKKKKKKK",
    ] }, grown: { shiba: FROG_WIDE, unicorn: FROG_WIDE, cat: FROG_WIDE, hide: ["rabbit"], raise: true, ov: 3, low: { penguin: 1, slime: 1 }, rows: [
      "...KKK..KKK...",
      "..KWWWKKWWWK..",
      "..KWNNKKNNWK..",
      "..KGGGGGGGGK..",
      ".KGGGGGGGGGGK.",
      "KGPPGGKKGGPPGK",
      "KGGGGGGGGGGGGK",
      "KKKKKKKKKKKKKK",
    ], slime: [
      "..KKK..KKK..",
      ".KWWWKKWWWK.",
      ".KWNNKKNNWK.",
      ".KGGGGGGGGK.",
      "KGPPGKKGPPGK",
      "KGGGGGGGGGGK",
      "KKKKKKKKKKKK",
    ] } },
  { id: "santa", name: "聖誕帽", slot: "head", price: 150, ov: 2, season: { from: "12-01", to: "12-31", label: "聖誕節" }, rows: [
    ".......KKK....",
    ".....KKRRRKKK.",
    "....KRRRRRKWWK",
    "...KRRRRRRKWWK",
    "...KRRRRRRRKK.",
    "..KRRRRRRRRK..",
    "KWWWWWWWWWWWWK",
    "KWwWWwWWwWWwWK",
  ], baby: { ov: 2, up: true, rows: [
      "......KKK.",
      "....KKRRWK",
      "...KRRRKWK",
      "..KRRRRRK.",
      ".KRRRRRRK.",
      ".KWwWWwWK.",
    ], slim: [
      "....KKK.",
      "...KRRWK",
      "..KRRKK.",
      ".KRRRRK.",
      ".KWwwWK.",
    ] }, grown: { raise: true, hide: ["mochi", "rabbit"], ov: 2, up: true, rows: [
      "......KKKK..",
      "....KKRRRWWK",
      "...KRRRRKWWK",
      "..KRRRRRRKK.",
      "..KRRRRRRRK.",
      ".KRRRRRRRRK.",
      ".KWwWWWWwWK.",
    ], slim: [
      "......KKK.",
      "....KKRRWK",
      "...KRRRKWK",
      "..KRRRRRK.",
      ".KRRRRRRK.",
      ".KWwWWwWK.",
    ] } },

  { id: "sprout", name: "小嫩芽", slot: "head", price: 70, ov: 2, rows: [
    ".KKK..KKK.",
    "KGGGKKGGGK",
    "KGGGGGGGGK",
    ".KGGGGGGK.",
    "..KKGGKK..",
    "...KGGK...",
  ], baby: { ov: 1, rows: [
      ".KK..KK.",
      "KGGKKGGK",
      ".KGGGGK.",
      "..KGGK..",
    ] }, grown: { ov: 1, rows: [
      ".KK..KK.",
      "KGGKKGGK",
      ".KGGGGK.",
      "..KGGK..",
    ], slim: [
      ".KK..KK.",
      "KGGKKGGK",
      ".KGGGGK.",
      "..KGGK..",
    ] } },
  { id: "sailor", name: "水手帽", slot: "head", price: 100, ov: 2, rows: [
    "...KKKKKKKK...",
    "..KWWWYYWWWK..",
    ".KWWWWYYWWWWK.",
    "KBBBBBBBBBBBBK",
    "KBBBBBBBBBBBBK",
    "KKKKKKKKKKKKKK",
  ], baby: { ov: 3, rows: [
      "..KKKKKK..",
      ".KWWYYWWK.",
      "KWWWYYWWWK",
      "KBBBBBBBBK",
      "KKKKKKKKKK",
    ], slim: [
      ".KKKKKK.",
      "KWWYYWWK",
      "KBBBBBBK",
      "KKKKKKKK",
    ], wide: [
      "..KKKKKKKK..",
      ".KWWWYYWWWK.",
      "KWWWWYYWWWWK",
      "KBBBBBBBBBBK",
      "KKKKKKKKKKKK",
    ] }, grown: { hide: ["rabbit"], ov: 3, low: { mochi: 1, otter: 1 }, cover: true, raise: true, rows: [
      "...KKKKKKKK...",
      "..KWWWYYWWWK..",
      ".KWWWWYYWWWWK.",
      "KWWWWWYYWWWWWK",
      "KBBBBBBBBBBBBK",
      "KKKKKKKKKKKKKK",
    ], w12: [
      "...KKKKKK...",
      "..KWWYYWWK..",
      ".KWWWYYWWWK.",
      "KWWWWYYWWWWK",
      "KBBBBBBBBBBK",
      "KKKKKKKKKKKK",
    ], w16: [
      "....KKKKKKKK....",
      "..KKWWWYYWWWKK..",
      ".KWWWWWYYWWWWWK.",
      "KWWWWWWYYWWWWWWK",
      "KBBBBBBBBBBBBBBK",
      "KKKKKKKKKKKKKKKK",
    ], slim: [
      "..KKKKKK..",
      ".KWWYYWWK.",
      "KWWWYYWWWK",
      "KBBBBBBBBK",
      "KKKKKKKKKK",
    ] } },
  { id: "strawberry", name: "草莓帽", slot: "head", price: 120, ov: 3, rows: [
    ".....GG.....",
    "..KGGGGGGK..",
    ".KRGGRRGGRK.",
    "KRRRGRRGRRRK",
    "KRcRRRRRRcRK",
    "KRRRcRRcRRRK",
    "KRRRRRRRRRRK",
    "KKKKKKKKKKKK",
  ], baby: { ov: 3, rows: [
      "....GG....",
      "..KGGGGK..",
      ".KRGRRGRK.",
      "KRRGRRGRRK",
      "KRcRRRRcRK",
      "KRRRccRRRK",
      "KKKKKKKKKK",
    ], slim: [
      "...GG...",
      ".KGGGGK.",
      "KRGRRGRK",
      "KRcRRcRK",
      "KRRRRRRK",
      "KKKKKKKK",
    ], wide: [
      ".....GG.....",
      "..KGGGGGGK..",
      ".KRGGRRGGRK.",
      "KRRRGRRGRRRK",
      "KRcRRccRRcRK",
      "KRRRRRRRRRRK",
      "KKKKKKKKKKKK",
    ] }, grown: { hide: ["rabbit"], ov: 3, low: { mochi: 1, otter: 1 }, cover: true, raise: true, rows: [
      "......GG......",
      "...KGGGGGGK...",
      "..KRGGRRGGRK..",
      ".KRRRGRRGRRRK.",
      "KRRcRRRRRRcRRK",
      "KRRRRcRRcRRRRK",
      "KKKKKKKKKKKKKK",
    ], w12: [
      ".....GG.....",
      "...KGGGGK...",
      "..KRGRRGRK..",
      ".KRRGRRGRRK.",
      "KRcRRRRRRcRK",
      "KRRRcRRcRRRK",
      "KKKKKKKKKKKK",
    ], w16: [
      ".......GG.......",
      "....KGGGGGGK....",
      "..KKRGGRRGGRKK..",
      ".KRRRRGRRGRRRRK.",
      "KRRcRRRRRRRRcRRK",
      "KRRRRcRRRRcRRRRK",
      "KKKKKKKKKKKKKKKK",
    ], slim: [
      "....GG....",
      "..KGGGGK..",
      ".KRGRRGRK.",
      "KRRGRRGRRK",
      "KRcRRRRcRK",
      "KRRRccRRRK",
      "KKKKKKKKKK",
    ] } },
  { id: "mushroom", name: "蘑菇帽", slot: "head", price: 140, ov: 3, rows: [
    "...KKKKKKKK...",
    "..KRRWWRRRRK..",
    ".KRRWWWWRRRRK.",
    "KRRRRWWRRRWWRK",
    "KWWRRRRRRWWWWK",
    "KWWRRRRRRRWWRK",
    "KKKKKKKKKKKKKK",
  ], baby: { ov: 3, rows: [
      "..KKKKKK..",
      ".KRWWRRRK.",
      "KRRWWRRWWK",
      "KRRRRRRWWK",
      "KWWRRRRRRK",
      "KKKKKKKKKK",
    ], slim: [
      ".KKKKKK.",
      "KRWWRRRK",
      "KRWWRRWK",
      "KRRRRRRK",
      "KKKKKKKK",
    ], wide: [
      "..KKKKKKKK..",
      ".KRRWWRRRRK.",
      "KRRRWWRRWWRK",
      "KWWRRRRRWWRK",
      "KWWRRRRRRRRK",
      "KKKKKKKKKKKK",
    ] }, grown: { hide: ["rabbit"], ov: 3, low: { mochi: 1, otter: 1 }, cover: true, raise: true, rows: [
      "....KKKKKK....",
      "..KKRRWWRRKK..",
      ".KRRRWWWWRRRK.",
      "KRRRRRWWRRWWRK",
      "KWWRRRRRRRWWRK",
      "KWWRRRRRRRRRRK",
      "KKKKKKKKKKKKKK",
    ], w12: [
      "...KKKKKK...",
      "..KRRWWRRK..",
      ".KRRWWWWRRK.",
      "KRRRRWWRWWRK",
      "KWWRRRRRWWRK",
      "KWWRRRRRRRRK",
      "KKKKKKKKKKKK",
    ], w16: [
      ".....KKKKKK.....",
      "...KKRRWWRRKK...",
      "..KRRRWWWWRRRK..",
      ".KRRRRRWWRRRRRK.",
      "KRWWRRRRRRRWWRRK",
      "KRWWRRRRRRRWWRRK",
      "KKKKKKKKKKKKKKKK",
    ], slim: [
      "..KKKKKK..",
      ".KRWWRRRK.",
      "KRRWWRRWWK",
      "KRRRRRRWWK",
      "KWWRRRRRRK",
      "KKKKKKKKKK",
    ] } },
  { id: "antlers", name: "麋鹿角", slot: "head", price: 130, ov: 2, season: { from: "12-01", to: "12-31", label: "聖誕節" }, rows: [
    "TK..TK..KT..KT",
    "KTK.TK..KT.KTK",
    ".KTKTK..KTKTK.",
    "..KTTK..KTTK..",
    "...KTK..KTK...",
    "...KTK..KTK...",
    "KRRRRRRRRRRRRK",
  ], baby: { ov: 2, rows: [
      "TK.T..T.KT",
      "KTKT..TKTK",
      ".KTT..TTK.",
      "..KT..TK..",
      "..KTKKTK..",
      ".KRRRRRRK.",
    ], slim: [
      "TKT..TKT",
      "KTT..TTK",
      ".KT..TK.",
      ".KT..TK.",
      ".KRRRRK.",
    ] }, grown: { hide: ["rabbit"], raise: true, ov: 2, rows: [
      "TK..T..T..KT",
      "KTK.T..T.KTK",
      ".KTKT..TKTK.",
      "..KTT..TTK..",
      "...KT..TK...",
      "...KTKKTK...",
      ".KRRRRRRRRK.",
    ], slim: [
      "TK.T..T.KT",
      "KTKT..TKTK",
      ".KTT..TTK.",
      "..KT..TK..",
      "..KTKKTK..",
      ".KRRRRRRK.",
    ] } },
  { id: "fortune", name: "財神帽", slot: "head", price: 168, ov: 3, season: { from: "01-15", to: "02-28", label: "農曆新年" }, rows: [
    ".....KYYK.....",
    "....KYRRYK....",
    "..KKRRRRRRKK..",
    ".KRRRRYYRRRRK.",
    ".KRRRYYYYRRRK.",
    "KKRRRRYYRRRRKK",
    "KYYYYYYYYYYYYK",
    "KyyyyyyyyyyyyK",
  ], baby: { ov: 3, up: true, rows: [
      "....YY....",
      "...KYYK...",
      "..KRRRRK..",
      ".KRRYYRRK.",
      ".KRYYYYRK.",
      "KRRRYYRRRK",
      "KYYYYYYYYK",
    ], slim: [
      "...YY...",
      "..KRRK..",
      ".KRYYRK.",
      "KRYYYYRK",
      "KRRYYRRK",
      "KYYYYYYK",
    ] }, grown: { raise: true, hide: ["mochi", "rabbit"], ov: 3, up: true, low: { unicorn: -1 }, rows: [
      ".....YY.....",
      "....KYYK....",
      "...KRRRRK...",
      "..KRRYYRRK..",
      ".KRRYYYYRRK.",
      "KRRRRYYRRRRK",
      "KYYYYYYYYYYK",
    ], slim: [
      "....YY....",
      "...KYYK...",
      "..KRRRRK..",
      ".KRRYYRRK.",
      ".KRYYYYRK.",
      "KRRRYYRRRK",
      "KYYYYYYYYK",
    ] } },

  // ---------- 扭蛋限定 ----------
  { id: "propeller", name: "竹蜻蜓帽", slot: "head", mast: true, price: 0, prize: "gacha", rarity: "super", ov: 3, rows: [
    "KRRRRR..BBBBBK",
    "KRRRRRKKBBBBBK",
    ".....KYYK.....",
    "...KKRYYBKK...",
    "..KRRRYYBBBK..",
    ".KRRRRYYBBBBK.",
    ".KRRRRYYBBBBK.",
    "KKKKKKKKKKKKKK",
  ], baby: { ov: 3, rows: [
      "KRRRKKBBBK",
      "...KYYK...",
      "..KRYYBK..",
      ".KRRYYBBK.",
      "KKKKKKKKKK",
    ], slim: [
      "KRRKKBBK",
      "..KYYK..",
      ".KRYYBK.",
      "KKKKKKKK",
    ] }, grown: { hide: ["mochi", "rabbit"], ov: 2, low: { penguin: 1, dino: 1, slime: 1 }, rows: [
      "KRRRRKKBBBBK",
      "....KYYK....",
      "..KKRYYBKK..",
      ".KRRRYYBBBK.",
      ".KRRRYYBBBK.",
      "KKKKKKKKKKKK",
    ], slim: [
      "KRRRKKBBBK",
      "...KYYK...",
      "..KRYYBK..",
      ".KRRYYBBK.",
      "KKKKKKKKKK",
    ] } },
  { id: "devil", name: "小惡魔角", slot: "head", price: 0, prize: "gacha", rarity: "rare", ov: 2, rows: [
    "..K......K..",
    ".KHK....KHK.",
    "KRK......KRK",
    "KHHK....KHHK",
    ".KhK....KhK.",
  ], horns: true },
  { id: "unicorn", name: "獨角獸角", slot: "head", price: 0, prize: "gacha", rarity: "common", ov: 2, rows: [
    "...KK...",
    "..KYYK..",
    "..KYcK..",
    ".KYYYYK.",
    ".KcYYcK.",
    ".KYYYYK.",
    "KPPPPPPK",
  ], baby: { ov: 2, up: true, rows: [
      "..KK..",
      ".KYYK.",
      ".KcYK.",
      "KYYYYK",
      "KPPPPK",
    ] }, grown: { ov: 1, rabbit: ["..KK..", ".KcYK.", ".KYyK.", ".KyYK.", ".KYcK.", "KcYYyK", "KYyyYK"], rows: [
      "..KK..",
      ".KcYK.",
      ".KYyK.",
      ".KyYK.",
      "KcYYyK",
      "KYyyYK",
    ], slim: [
      "..KK..",
      ".KcYK.",
      ".KYyK.",
      ".KyYK.",
      "KcYYyK",
      "KYyyYK",
    ] } },
  { id: "party", name: "派對帽", slot: "head", price: 0, prize: "gacha", rarity: "common", ov: 2, rows: [
    "....YY....",
    "...YYYY...",
    "....KK....",
    "...KBGK...",
    "..KGBBGK..",
    ".KBGGBBGK.",
    "KGBBGGBBGK",
    "KKKKKKKKKK",
  ], baby: { ov: 3, rows: [
      "....YY....",
      "...YYYY...",
      "....KK....",
      "...KBGK...",
      "..KGBBGK..",
      ".KBGGBBGK.",
      "KKKKKKKKKK",
    ], slim: [
      "...YY...",
      "..YYYY..",
      "...KK...",
      "..KBGK..",
      ".KGBBGK.",
      "KKKKKKKK",
    ] }, grown: { raise: true, hide: ["mochi", "rabbit"], ov: 2, low: { penguin: 1, dino: 1, slime: 1 }, rows: [
      ".....YY.....",
      "....YYYY....",
      ".....KK.....",
      "....KBGK....",
      "...KGBBGK...",
      "..KBGGBBGK..",
      ".KGBBGGBBGK.",
      "KKKKKKKKKKKK",
    ], slim: [
      "....YY....",
      "...YYYY...",
      "....KK....",
      "...KBGK...",
      "..KGBBGK..",
      ".KBGGBBGK.",
      "KKKKKKKKKK",
    ] } },
  { id: "starclip", name: "星星髮夾", slot: "head", byEar: true, price: 0, prize: "gacha", rarity: "common", ov: 2, dx: 3, rows: [
    "..KK..",
    "KKYYKK",
    "KYYYYK",
    ".KYYK.",
    "KYKKYK",
    "KK..KK",
  ], baby: { ov: 4, gap: 0, side: 2, rows: [
      "..K..",
      "KKYKK",
      "KYcYK",
      ".KYK.",
      "KYKYK",
    ] }, grown: { ov: 4, gap: 0, side: 2, rows: [
      "..K..",
      "KKYKK",
      "KYcYK",
      ".KYK.",
      "KYKYK",
    ] } },
  { id: "3d", name: "3D 眼鏡", slot: "face", price: 0, prize: "gacha", rarity: "common", shades: true, frame: "#1a1423", hi: "#ffffff", fillL: "#ff5d73", fillR: "#6fc3ff" },
  { id: "wizard", name: "魔法帽", slot: "head", price: 0, prize: "gacha", rarity: "rare", ov: 2, rows: [
    "........KKK...",
    ".......KMMMK..",
    ".....KKMMKK...",
    "....KMMcMK....",
    "...KMMMMMMK...",
    "..KMMMMMcMMK..",
    ".KMcMMMMMMMMK.",
    "KmmmmmmmmmmmmK",
  ], baby: { ov: 3, brim: 1, rows: [
      "......KK..",
      ".....KMMK.",
      "....KMKK..",
      "...KMcMK..",
      "..KMMMMK..",
      ".KMcMMMMK.",
      "KmmmmmmmmK",
    ], slim: [
      "....KKK.",
      "...KMKK.",
      "..KMcK..",
      ".KMMMMK.",
      "KmmmmmmK",
    ], wide: [
      ".......KK...",
      "......KMMK..",
      ".....KMKK...",
      "....KMcMK...",
      "...KMMMMK...",
      "..KMcMMMMK..",
      "KmmmmmmmmmmK",
    ] }, grown: { raise: true, hide: ["mochi", "rabbit"], ov: 2, low: { penguin: 1, dino: 1, slime: 1 }, rows: [
      "........KK....",
      ".......KMMK...",
      "......KMKK....",
      ".....KMcMK....",
      "....KMMMMMK...",
      "...KMcMMMMMK..",
      "..KMMMMMcMMMK.",
      "KmmmmmmmmmmmmK",
    ], slim: [
      "......KK..",
      ".....KMMK.",
      "....KMKK..",
      "...KMcMK..",
      "..KMMMMK..",
      ".KMcMMMMK.",
      "KmmmmmmmmK",
    ] } },
  { id: "halo", name: "天使光環", slot: "head", price: 0, prize: "gacha", rarity: "super", float: true, ov: 0, rows: [
    "KcYYYYYYcK",
    ".KKKKKKKK.",
  ] },
  { id: "catears", name: "貓耳髮箍", slot: "head", price: 0, prize: "gacha", rarity: "rare", ov: 1, rows: [
    ".K..........K.",
    "KVK........KVK",
    "KVVK......KVVK",
    "KPPVK....KVPPK",
    "KPPPVKKKKVPPPK",
  ], ears: true },
  { id: "shades", name: "酷酷墨鏡", slot: "face", price: 0, prize: "gacha", rarity: "rare", shades: true, frame: "#1a1423", fill: "#3d3a6b", hi: "#ffffff" },
  { id: "crown", name: "黃金皇冠", slot: "head", price: 0, prize: "gacha", rarity: "super", ov: 1, rows: [
    "Y....YY....Y",
    "KY..KYYK..YK",
    "KYKKYYYYKKYK",
    "KYYYYRRYYYYK",
    "KYBYYRRYYBYK",
    "KyyyyyyyyyyK",
  ], baby: { ov: 2, up: true, rows: [
      "Y..YY..Y",
      "KYKYYKYK",
      "KYYRRYYK",
      "KyyyyyyK",
    ], slim: [
      "Y.YY.Y",
      "KYYYYK",
      "KyRRyK",
    ] }, grown: { hide: ["rabbit"], raise: true, ov: 2, up: true, rows: [
      "Y...YY...Y",
      "KY.KYYK.YK",
      "KYKYYYYKYK",
      "KYBYRRYBYK",
      "KyyyyyyyyK",
    ], slim: [
      "Y..YY..Y",
      "KYKYYKYK",
      "KYYRRYYK",
      "KyyyyyyK",
    ] } },
  { id: "hearts", name: "愛心眼鏡", slot: "face", price: 0, prize: "gacha", rarity: "super", heart: true, frame: "#fff6e6", fill: "#ff5d73", hi: "#ffffff" },
];

export const WEAR_BY_ID = Object.fromEntries(WEAR.map((w) => [w.id, w]));
export const SLOTS = { head: "頭飾", face: "眼鏡" };

// 把頭飾、眼鏡畫在 16×16 的寵物圖上
//   rows = 寵物的字元畫，px(x, y, 顏色) = 畫一格
//   baby = 小時候的樣子；服裝有 baby 版（小一號、貼合頭型）就用那個，尖尖的頭用 slim
//   room = 圖的上面多留了幾排空位（大帽子和光環會用到）
export function drawWear(rows, wear, px, room = 0, baby = false, species = null) {
  if (!wear) return;
  const face = WEAR_BY_ID[wear.face];
  if (face?.slot === "face") drawGlasses(rows, { ...face, frame: face.alt?.[species] || face.frame }, px); // alt：鏡框和毛色太像時換一個顏色
  const head = WEAR_BY_ID[wear.head];
  if (head?.ears || head?.horns) drawPair(rows, head, px, room, baby, species);
  else if (head?.slot === "head") {
    // 頭頂 = 中間 4 格（第 6～9 格）第一次全部都有顏色的那一排
    let top = rows.findIndex((r) => [6, 7, 8, 9].every((x) => r[x] !== "."));
    if (top < 0) top = 0;
    let hat = head.rows, ov = head.ov;
    const fit = baby ? head.baby : head.grown; // 貼合頭型的版本：小時候用 baby、長大用 grown
    if (fit) {
      const line = rows[top + 2].replace(/^\.+|\.+$/g, ""); // 帽緣那一排的頭有多寬
      const flat = !rows[top].slice(3, 13).includes("."); // 有耳朵、頭頂平平的
      hat = line.length <= 8 ? fit.slim || fit.rows : fit.rows;
      const eye = rows.findIndex((r) => /[EH]/.test(r));
      ov = Math.min(fit.ov, eye - top - (fit.gap ?? (species === "shiba" ? 2 : 1))); // 帽緣和眼睛之間留一排（黑柴多留一排給眉毛）
      if (fit[species]) hat = fit[species]; // 這隻寵物專用的大小
      if (fit.wide && line.length > 8 && !["mochi", "slime"].includes(species)) { // 寬版：蓋住整個頭頂
        hat = fit.wide;
        if (flat) ov = 2;
        if (rows[top + 1].replace(/^\.+|\.+$/g, "").length >= 14) hat = fit.brim ? hat.map((r, i) => (i < hat.length - fit.brim ? `.${r}.` : r.slice(0, 4) + r.slice(3, -3) + r.slice(-4))) : hat.map((r) => r.slice(0, 4) + r[3] + r.slice(4, -4) + r.at(-4) + r.slice(-4));
      }
      if (fit.cover === true && flat) ov = 2; // 長大：蓋住頭頂的帽子
      if (fit.cover && line.length > 8) hat = fit["w" + rows[top + ov - 1 + (fit.cover === true ? fit.low?.[species] || 0 : 0)].replace(/^\.+|\.+$/g, "").length] || fit.rows; // 和那一排的頭一樣寬
      if (fit.up && SIT_HIGH.includes(species)) ov = 1; // 帽緣貼著頭皮，不壓到額頭
      if (head.id === "fortune" && species === "rat") hat = fit.slim; // 耳朵靠得近，用窄版戴在兩耳中間
    }
    if (head.byEar === true && !baby && rows.some((r, y) => y < top && /[^.]/.test(r.slice(10)))) hat = head.baby.rows, ov = Math.min(4, rows.findIndex((r) => /[EH]/.test(r)) - top); // 有耳朵的用小朵的，才不會蓋住耳朵
    if (head.id === "crown" && !baby && species === "rabbit") hat = RABBIT_CROWN;
    const catFit = !baby && species === "shiba" && ["sailor", "strawberry", "mushroom"].includes(head.id);
    if (catFit) hat = fit.rows;
    ov += (fit?.low || head.low)?.[species] || 0; // 這隻寵物要戴低一點
    const w = hat[0].length;
    // 耳朵（角）= 頭頂那一排以上、左右兩邊的格子
    const isEar = (x, y) => y < top && (x < 6 || x > 9) && (rows[y]?.[x] ?? ".") !== ".";
    const earRow = rows.findIndex((_, y) => [...Array(16).keys()].some((x) => isEar(x, y))); // 耳尖在哪一排
    if (head.mast && earRow >= 0 && !fit?.hide?.includes(species)) { // 竹蜻蜓：桿子加長，葉片轉在耳朵上面
      const blade = hat.findIndex((r) => r.startsWith("."));
      while (top - (hat.length - ov) + blade > earRow - 1 && top - (hat.length - ov) > -room) hat = [...hat.slice(0, blade), ".".repeat(w / 2 - 2) + (!baby && species === "rabbit" ? ".YY." : "KYYK") + ".".repeat(w / 2 - 2), ...hat.slice(blade)];
    }
    const h = hat.length;
    const earFront = (head.mast && baby) || fit?.front?.includes(species); // 耳朵露在帽子前面
    // 太高的帽子會超出畫布上緣 → 整頂往下移到剛好放得下
    let x0 = 8 - w / 2 + (head.dx || 0);
    if (fit?.side) x0 = Math.min(16 - w, rows[top + 2].search(/\.*$/) - w + fit.side); // 夾在頭的右上角
    let y0 = Math.max(-room, top - (h - ov));
    if ((baby ? head.byEar : head.byEar === true) && earRow >= 0) { // 小花：有耳朵的夾在右耳上，留兩排耳尖看得到
      const eye = rows.findIndex((r) => /[EH]/.test(r));
      x0 = 16 - w;
      y0 = Math.min(earRow + 2, eye - (baby ? 3 : rows[eye][x0 + 1] === "H" || /[EH]/.test(rows[eye][x0 + 2]) ? h : h - 1)); // 不蓋到眼睛
    }
    if (head.id === "flower" && !baby && species === "rabbit") y0 += 1; // 長耳朵：夾低一點，耳朵上半截完整露出來
    if (head.id === "flower" && !baby && species === "otter") x0 = 9, y0 = earRow - 1; // 耳朵太短：夾在右耳根，耳朵露在外側
    if (head.id === "strawhat" && !baby && species === "shiba") for (let y = top; y < 16; y++) { // 黑柴犬的臉和圖一樣寬：戴草帽時臉兩邊各收 1 格，帽沿才會凸出來
      if (rows[y][0] !== "K" || rows[y][15] !== "K" || y > top + 6) break;
      for (const [out, side] of [[0, 1], [15, 14]]) px(out, y, null), px(side, y, SHIBA_K);
    }
    if (!baby && species === "rabbit" && fit?.hide?.includes("rabbit")) {
      if (y0 + h - 1 > top) y0 = Math.max(-room, y0 - 1);
      if (["party", "propeller"].includes(head.id)) hat = hat.map((r, i) => (i === h - 1 ? `.${r.slice(1, -1)}.` : r));
    }
    if (!baby && ["mochi", "penguin"].includes(species) && ["party", "propeller"].includes(head.id)) hat = hat.map((r, i) => (i === h - 1 ? `.${r.slice(1, -1)}.` : r));
    if (!baby && species === "mochi" && fit?.hide?.includes("mochi")) for (const x of [2, 3, 12, 13]) px(x, top, x === 3 || x === 12 ? PAL.K : null);
    if (catFit) for (let y = 0; y < y0 + h; y++) for (const x of [0, 15]) px(x, y, null);
    const stub = (x, y) => !baby && (x < 1 || x > 14) && y >= top && y <= top + { rat: 0, otter: 1 }[species]; // 長大的花枝鼠、水獺：耳朵比頭寬的那一格也收進帽子
    if (head.noEars || fit?.cover || fit?.hide?.includes(species)) rows.forEach((r, y) => [...r].forEach((_, x) => { if (isEar(x, y) || stub(x, y) || (species === "slime" && y < y0 + hat.length - 1)) px(x, y, null); })); // 貓耳：換掉自己的耳朵
    // 會飄的（天使光環）：跟耳朵、角、刺都隔一排，不黏在一起
    if (head.float) {
      const tip = rows.findIndex((r) => /[^.]/.test(r.slice(x0, x0 + w)));
      y0 = Math.max(-room, tip - 1 - h);
    }
    // 長大的兔子：長耳朵從帽子後面往上伸，戴什麼帽子都看得出是兔子
    const lift = !baby && species === "rabbit" && fit?.raise && !fit.hide?.includes(species);
    if (lift) {
      rows.forEach((r, y) => [...r].forEach((_, x) => { if (isEar(x, y)) px(x, y, null); }));
      const at = hat.findIndex((r) => (head.id === "wizard" ? [2, 3, 4, 5] : [2, 3, 4, 5, 10, 11, 12, 13]).some((x) => (r[x - x0] ?? ".") !== ".")) + y0; // 帽子從哪一排開始蓋到耳朵
      const tip = Math.max(-room, Math.min(earRow, at - 3));
      const full = hat.findIndex((r) => [2, 3, 4].every((x) => (r[x - x0] ?? ".") !== ".")); // 帽子從這一排起整個蓋住耳朵，後面就不用畫
      for (let y = tip; y < (full < 0 ? top : Math.min(top, y0 + full + 1)); y++) [...RABBIT_EAR[Math.min(y - tip, 2)]].forEach((ch, i) => { if (ch !== ".") for (const x of [2 + i, 13 - i]) px(x, y, EAR_PAL[ch]); });
    }
    // 耳朵被帽子蓋到只剩黑框時，把黑框也收進帽子裡，不留黑塊
    if (fit && !lift) {
      const left = (x, y) => (hat[y - y0]?.[x - x0] ?? ".") === "." ? rows[y]?.[x] ?? "." : "."; // 沒被蓋到的寵物
      for (let y = 0; y < y0 + h - 1; y++) for (let x = 0; x < 16; x++) {
        if (earFront || left(x, y) !== "K") continue;
        const near = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => !".K".includes(left(x + dx, y + dy))));
        if (!near) px(x, y, null);
      }
    }
    if (!baby && species === "rabbit" && (head.id === "bunny" || fit?.hide?.includes("rabbit"))) // 垂耳：從帽子下緣垂到臉頰旁
      drawLop(px, top);
    if (head.id === "bunny" && !baby && species === "rabbit") {
      y0 = Math.max(-room, top - h);
      for (let y = 0; y < top; y++) for (let x = 0; x < 16; x++) px(x, y, null);
      [...".KKDBBBBBBBBDKK."].forEach((ch, x) => px(x, top, ch === "." ? null : ch === "B" ? EAR_PAL.B : LOP_PAL[ch]));
      for (const x of [2, 3, 12, 13]) px(x, top - 1, LOP_PAL.K);
    }
    hat.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === "." || (earFront && (isEar(x0 + x, y0 + y) || (!head.mast && y0 + y === top && (x0 + x < 4 || x0 + x > 11))))) return; // 帽子戴在兩耳中間，不蓋住耳朵
      px(x0 + x, y0 + y, head.tint?.[species]?.[ch] || PAL[ch]); // tint：和毛色太像的寵物換一個顏色
    }));
  }
}

// 貓耳、惡魔角：左右兩隻分開，各自貼著頭的弧度（貓耳中間有一條順著頭型的細髮箍）
const CAT_EAR = {
  baby: [".K..", "KVK.", "KPVK", "KPPV"],
  grown: [".K...", "KVK..", "KPVK.", "KPPVK", "KPPPV"], // 和小時候同一種畫法，跟著頭放大 1 格
};
// 惡魔角：細細彎彎，尖端往內勾
const DEVIL_HORN = ["..K.", ".KHK", "KRK.", "KHHK", ".KhK"];
// 收起自己的耳朵後，每一排頭的左右邊界（不含水獺凸出來的耳朵）
const headEdge = (rows, y, species) => { const L = rows[y].search(/[^.]/); return species === "otter" && L === 0 && y < 5 ? 1 : L; };
// 每隻寵物主要的毛色，補頭頂時用
const FUR = { mochi: "#ff8fb1", shiba: "#3a3747", rat: "#fffaf2", cat: "#f7a64a", rabbit: "#e3bd94", penguin: "#3f5f9e", otter: "#94633f", dino: "#4fc1bd", dragon: "#ee5242", unicorn: "#fffaff" };
// 長大的貓耳：先把頭頂補成順順的一條弧線，再戴上髮箍和兩隻耳朵
function drawCatEars(rows, px, room, top, species) {
  const ear = CAT_EAR.grown;
  const put = (x, y, c) => { px(x, y, c); px(15 - x, y, c); };
  if (species === "slime") { // 尖頭：耳朵夾在兩側，中間的尖尖留著
    ear.forEach((r, y) => [...r].forEach((ch, i) => { if (ch !== ".") put(2 + i, top - 1 + y, PAL[ch]); }));
    return;
  }
  if (species === "rabbit") { // 兔子：自己的耳朵垂在臉兩旁，頭頂收圓（和惡魔角、兔耳髮箍同一種畫法）
    drawLop(px, top);
    [...".KDDBBBBBBBBDDK."].forEach((ch, x) => px(x, top, ch === "." ? null : x > 5 && x < 10 ? PAL.V : ch === "B" ? EAR_PAL.B : LOP_PAL[ch]));
    for (let x = 5; x < 11; x++) px(x, top - 1, LOP_PAL.K);
    ear.forEach((r, y) => [...r].forEach((ch, i) => { if (ch !== ".") put(1 + i, top - ear.length + y, PAL[ch]); }));
    return;
  }
  const round = ["penguin", "otter", "dino", "dragon"].includes(species);
  const horn = species === "unicorn"; // 獨角獸自己的角留著
  const band = top + (["mochi", "penguin", "dino"].includes(species) ? 1 : 0); // 髮箍在哪一排
  for (let y = 0; y <= band; y++) for (let x = 0; x < 16; x++) if (!(horn && y < top && x > 5 && x < 9)) px(x, y, null);
  for (let y = band + 1; y < band + 5; y++) { // 臉比髮箍窄的地方補滿，兩邊才會是直順的
    const L = headEdge(rows, y, species);
    if (species === "otter" && y < 5) put(0, y, null);
    for (let x = 1; x <= L; x++) put(x, y, x === 1 ? PAL.K : FUR[species]);
  }
  for (let x = 2; x < 8; x++) put(x, band, x > 5 ? PAL.V : FUR[species]); // 細髮箍只露在兩耳中間
  put(1, band, PAL.K);
  for (let x = 5; x < 11; x++) if (!horn || x < 6 || x > 8) px(x, band - 1, PAL.K);
  // 耳內：麻糬怪身體是粉紅色，改用奶油色才看得清楚
  ear.forEach((r, y) => [...r].forEach((ch, i) => { if (ch !== ".") put(1 + i, band - ear.length + y + (round ? 1 : 0), ch === "P" && species === "mochi" ? "#fff6e6" : PAL[ch]); }));
  if (round) { // 頭頂在兩耳中間拱成圓弧，比耳朵的根部高
    for (const x of [6, 7]) { put(x, band, FUR[species]); put(x, band - 1, PAL.V); put(x, band - 2, PAL.K); }
  }
  if (species === "dino" || species === "dragon") put(3, band + 1, FUR[species]); // 收起背刺、小角後留下的橘點
}

function drawPair(rows, head, px, room, baby, species) {
  const top = rows.findIndex((r) => [6, 7, 8, 9].every((x) => r[x] !== "."));
  if (top < 0) return;
  // 先收起自己的耳朵，再量每一欄的頭頂在哪一排
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (y < top && (x < 6 || x > 9) && ch !== ".") px(x, y, null); }));
  const line = (x) => rows.findIndex((r, y) => r[x] !== "." && (y >= top || (x > 5 && x < 10)));
  const ear = head.horns ? DEVIL_HORN : baby ? CAT_EAR.baby : CAT_EAR.grown, w = ear[0].length, x0 = baby || head.horns || species === "slime" ? 2 : 1;
  if (head.horns && !baby && species === "rabbit") { // 惡魔角：兔子用垂耳，頭頂多一排收圓才不會扁，角和其他寵物一樣
    drawLop(px, top);
    [...".KKDBBBBBBBBDKK."].forEach((ch, x) => px(x, top, ch === "." ? null : ch === "B" ? EAR_PAL.B : LOP_PAL[ch]));
    for (let x = 2; x < 14; x++) px(x, top - 1, LOP_PAL.K);
    DEVIL_HORN.forEach((r, y) => [...r].forEach((ch, k) => { if (ch !== ".") for (const x of [2 + k, 13 - k]) px(x, top - 5 + y, PAL[ch]); }));
    return;
  }
  if (head.ears && !baby) return drawCatEars(rows, px, room, top, species);
  if (!head.horns) for (let x = x0 + w; x < 16 - x0 - w; x++) px(x, Math.max(line(x), top) + 1, PAL.V); // 細髮箍
  if (head.horns && !baby && ["shiba", "rat", "cat", "otter", "dragon"].includes(species)) {
    const L = headEdge(rows, top + 1, species);
    if (species === "otter") for (const y of [top, top + 1]) px(0, y, null), px(15, y, null);
    for (let x = 0; x < 16; x++) px(x, top, x < L + 1 || x > 14 - L ? null : x === L + 1 || x === 14 - L ? PAL.K : FUR[species]);
    if (L === 0) for (const x of [0, 15]) px(x, top + 1, PAL.K);
    for (let x = L + 2; x < 14 - L; x++) px(x, top - 1, PAL.K);
    DEVIL_HORN.forEach((r, y) => [...r].forEach((ch, k) => { if (ch !== ".") for (const x of [2 + k, 13 - k]) px(x, top - 5 + y, PAL[ch]); }));
    return;
  }
  for (const flip of [false, true]) {
    const col = (i) => (flip ? 15 - x0 - i : x0 + i);
    const base = Math.min(...[...ear[0]].map((_, i) => (head.horns && i !== 1 && i !== 2 ? 99 : head.horns ? Math.max(line(col(i)), line(15 - col(i))) : line(col(i)))));
    for (let i = 0; i < w; i++) {
      const y0 = Math.max(-room, base - ear.length + 1);
      ear.forEach((r, y) => { if (r[i] !== ".") px(col(i), y0 + y, PAL[r[i]]); });
      for (let y = y0 + ear.length; y <= line(col(i)); y++) if (!head.horns || i) px(col(i), y, i === (head.horns ? 1 : 0) ? PAL.K : head.horns ? PAL.h : PAL.V); // 往下長到碰到頭
      for (let y = line(col(i)); y < top + 3; y++) if (i && !head.horns && rows[y][col(i)] === ".") px(col(i), y, PAL.V); // 收起耳朵後留下的洞
    }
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
  if (g.heart) return drawHearts(eyes, g, px);
  if (g.shades) return drawShades(rows, eyes, g, px);
  const close = eyes[1].x0 - eyes[0].x1 <= 3; // 兩眼靠很近：內側的角切掉，兩片鏡框才分得開
  eyes.forEach((e, i) => {
    const L = e.x0 - 1, R = e.x1 + 1, T = e.y0 - 1, B = e.y1 + 1;
    const fill = (i === 0 ? g.fillL : g.fillR) || g.fill; // 3D 眼鏡左右顏色不一樣
    for (let x = L; x <= R; x++) for (let y = T; y <= B; y++) {
      const edge = x === L || x === R || y === T || y === B;
      const corner = (x === L || x === R) && (y === T || y === B);
      if (corner && close && x === (i ? L : R)) continue;
      if (edge) px(x, y, g.frame);
      else if (fill) px(x, y, fill);
    }
    if (g.hi) px(e.x0, e.y0, g.hi);
  });
  // 中間的鼻樑
  const y = eyes[0].y0;
  for (let x = eyes[0].x1 + 2; x < eyes[1].x0 - 1; x++) px(x, y, g.frame);
}

// 墨鏡：兩片分開的鏡片，中間至少空兩格，只用一條細鼻樑連起來；鏡腳連到臉的兩側
function drawShades(rows, eyes, g, px) {
  const gap = eyes[1].x0 - eyes[0].x1 - 1, big = eyes[0].x1 - eyes[0].x0 > 1;
  const inn = gap >= 4 ? 1 : 0, w = big ? 5 : 4;
  eyes.forEach((e, i) => {
    const L = i ? e.x0 - inn : e.x1 + inn - w + 1, R = L + w - 1, T = e.y0 - 1, B = e.y1 + 1;
    for (let y = T; y <= B; y++) for (let x = L; x <= R; x++) {
      const side = x === L || x === R;
      if (y === B && side) continue; // 下面圓圓的
      px(x, y, side || y === T || y === B ? g.frame : (i ? g.fillR : g.fillL) || g.fill);
    }
    px(L + 1, e.y0, g.hi); // 反光
    if (big) px(L + 2, e.y0, g.hi);
    for (let x = i ? R + 1 : L - 1; (rows[e.y0]?.[x] ?? ".") !== "."; x += i ? 1 : -1) px(x, e.y0, g.frame);
  });
  for (let x = eyes[0].x1 + inn + 1; x < eyes[1].x0 - inn; x++) px(x, eyes[0].y0, g.frame);
}

// 愛心眼鏡：兩顆小愛心鏡片，外面一圈鏡框
const HEART = ["#.#", "###", ".#."];
function drawHearts(eyes, g, px) {
  const on = (x, y) => HEART[y]?.[x] === "#";
  eyes.forEach((e, i) => {
    const x0 = i === 0 ? e.x1 - 2 : e.x0, y0 = e.y0;
    for (let y = -1; y <= 3; y++) for (let x = -1; x <= 3; x++) {
      if (on(x, y)) px(x0 + x, y0 + y, g.fill);
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) px(x0 + x, y0 + y, g.frame);
    }
  });
}
