// ============================================================
//  像素寵物圖（16x16）。每個字元代表一種顏色，"." 是透明。
//  想改造型？直接改下面的字元畫就好！
//  想新增寵物種類？在 SPECIES 裡照格式多加一種。
// ============================================================

import { drawWear } from "./wear.js";
import { drawFace } from "./moods.js";

// 所有種類共用的顏色
const BASE_PALETTE = {
  K: "#1a1423", // 外框
  W: "#fff6e6", // 白
  S: "#ffd27a", // 蛋殼花紋
  E: "#1a1423", // 眼睛
  H: "#ffffff", // 眼睛反光
  G: "#8a8f98", // 墓碑灰
  g: "#b9bec7", // 墓碑亮
  d: "#5b606b", // 墓碑暗
  M: "#4f8a4b", // 草
  m: "#7cc36e", // 草亮
};

const EGG = [
  "................",
  "......KKKK......",
  ".....KWWWWK.....",
  "....KWWWWWWK....",
  "....KWSSWWWK....",
  "...KWWWWWWWWK...",
  "...KWWWWWSSWK...",
  "...KWSSWWWWWK...",
  "..KWWWWWWWWWWK..",
  "..KWWWWSSWWWWK..",
  "..KWWWWWWWWSWK..",
  "..KWSWWWWWWWWK..",
  "...KWWWWWWWWK...",
  "....KWWWWWWK....",
  ".....KKKKKK.....",
  "................",
];

const DEAD = [
  "................",
  ".....KKKKKK.....",
  "....KggggggK....",
  "...KgGGGGGGdK...",
  "...KgGGKGGGdK...",
  "...KgGKKKGGdK...",
  "...KgGGKGGGdK...",
  "...KgGGKGGGdK...",
  "...KgGGGGGGdK...",
  "...KgGKGKGKdK...",
  "...KgGGGGGGdK...",
  "...KgGGGGGGdK...",
  "..KKKKKKKKKKKK..",
  ".KmMmMMmMMmMmMK.",
  ".KKKKKKKKKKKKKK.",
  "................",
];

export const SPECIES = {
  // ---------------- 麻糬怪（原本的粉紅寵物）----------------
  mochi: {
    name: "麻糬怪",
    price: 0, // 一開始就能養
    desc: "軟綿綿的粉紅色小怪獸",
    voice: ["咕嚕～", "噗噗！", "嘿嘿"],
    body: "P",
    palette: {
      P: "#ff8fb1", p: "#ffc4d6", D: "#d9577f", C: "#ff5d73", Y: "#ffd84d",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        "................",
        "................",
        "......KKKK......",
        "....KKppPPKK....",
        "...KppPPPPPPK...",
        "...KpPPPPPPPK...",
        "..KPPEHPPEHPPK..",
        "..KPPEEPPEEPPK..",
        "..KPCPPKKPPCPK..",
        "..KPPPPPPPPPPK..",
        "..KPPPPPPPPPPK..",
        "..KDPPPPPPPPDK..",
        "...KDDPPPPDDK...",
        "....KKKDDKKK....",
      ],
      adult: [
        "...KK......KK...",
        "..KYYK....KYYK..",
        "..KYPPKKKKPPYK..",
        "...KPpppppPPK...",
        "..KPppPPPPPPPK..",
        ".KPpPPPPPPPPPPK.",
        ".KPPEEHPPPEEHPK.",
        ".KPPEEEPPPEEEPK.",
        ".KPCCPPKKKPPCCK.",
        ".KPPPPPPKPPPPPK.",
        "KDKPPPPPPPPPPKDK",
        "KDKPPPPPPPPPPKDK",
        ".KDPPPPPPPPPPDK.",
        "..KDDPPPPPPDDK..",
        "..KDDKKKKKKDDK..",
        "...KK......KK...",
      ],
    },
  },

  // ---------------- 黑柴犬 ----------------
  shiba: {
    name: "黑柴犬",
    price: 200,
    desc: "黑毛、眉毛兩點棕，尾巴捲捲",
    voice: ["汪！", "汪汪！", "嗚～", "（搖尾巴）"],
    body: "n",
    lid: "#9a97b0", // 閉眼的線用淺灰色，黑毛上才看得到
    palette: {
      K: "#0c0a12", // 黑柴的外框要更深，才分得出黑毛
      N: "#3a3747", // 黑毛
      n: "#57546b", // 黑毛亮部（眼睛周圍）
      T: "#d98a3d", // 棕色（麻呂眉、臉頰、腳）
      W: "#fff3e0", // 白色（嘴邊、胸口）
      P: "#ff8fb1", // 耳朵內側、舌頭
      S: "#3a3846", // 蛋上的黑色斑點
      E: "#0c0a12",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        "................",
        "..KK........KK..",
        "..KNK......KNK..",
        "..KPNKKKKKKNPK..",
        "..KNNNNNNNNNNK..",
        ".KNNNNNNNNNNNNK.",
        ".KNNTNNNNNNTNNK.",
        ".KNnHEnNNnHEnNK.",
        ".KTnEEnWWnEEnTK.",
        ".KTTWWWKKWWWTTK.",
        "..KKWWWPPWWWKK..",
        "...KNWWWWWWNKKK.",
        "...KTTNWWNTTKNK.",
        "....KKKKKKKKKK..",
      ],
      adult: [
        ".KK..........KK.",
        "KNPK........KPNK",
        "KNNPK......KPNNK",
        "KNNNNKKKKKKNNNNK",
        "KNnNNNNNNNNNNnNK",
        "KNNTTNNNNNNTTNNK",
        "KnHEEnNNNNnHEEnK",
        "KnEEEnNNNNnEEEnK",
        "KTTnnNWWWWNnnTTK",
        ".KTTWWWKKWWWTTK.",
        "..KKWWWPPWWWKKKK",
        "..KNKWWWWWWKNKNK",
        ".KNNNKWWWWKNNNNK",
        ".KNNNNWWWWNNNKK.",
        ".KTTNNNNNNNNTTK.",
        "..KKK.KKKK.KKK..",
      ],
    },
  },
  // ---------------- 白色花枝鼠 ----------------
  rat: {
    name: "花枝鼠",
    price: 200,
    desc: "白白胖胖、粉紅耳朵和長尾巴",
    voice: ["吱吱！", "吱～", "（洗洗臉）", "（動動鼻子）"],
    body: "W",
    palette: {
      W: "#fffaf2", // 白毛
      w: "#e3dbe8", // 白毛陰影
      P: "#ff9fb6", // 粉紅（耳朵、鼻子、手腳、尾巴）
      p: "#ffd0dc", // 淺粉
      E: "#5a0d24", // 深紅寶石色眼睛
      S: "#ffb6c8", // 蛋上的粉紅斑點
      g: "#b9b2c2", // 鬍鬚
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        "................",
        "..KKK......KKK..",
        "..KPpK....KpPK..",
        "..KPPKKKKKKPPK..",
        "...KWWWWWWWWK...",
        "..KWWWWWWWWWWK..",
        "..KWWWWWWWWWWK..",
        "..KWHEWWWWHEWK..",
        "..KWEEWPPWEEWK..",
        "..KwpWWKKWWpwK..",
        "...KWWWWWWWWK...",
        "...KwWWWWWWwK.K.",
        "...KPPwwwwPPKPK.",
        "....KKKKKKKKKK..",
      ],
      adult: [
        ".KKK........KKK.",
        "KpPPK......KPPpK",
        "KpPPPK....KPPPpK",
        "KpPPKKKKKKKKPPpK",
        ".KKWWWWWWWWWWKK.",
        ".KWWWWWWWWWWWWK.",
        "KWWWHEWWWWHEWWWK",
        "KWWWEEWWWWEEWWWK",
        "KWWpWWWWWWWWpWWK",
        ".KWWWWWPPWWWWWK.",
        "ggKWWWWKKWWWWKgg",
        "..KwWWWWWWWWwK..",
        ".KwWWWWWWWWWWwK.",
        ".KwWWWWWWWWWWwK.",
        ".KPPKwwwwwwKPPKP",
        "..KKKKKKKKKKKKP.",
      ],
    },
  },

  // ---------------- 綠色史萊姆 ----------------
  slime: {
    name: "史萊姆",
    price: 0, // 一開始就能養
    desc: "綠色果凍，軟Q會彈跳",
    voice: ["噗啾～", "啵！", "（晃來晃去）", "黏黏～"],
    body: "L",
    palette: {
      L: "#6fd66b", // 綠
      l: "#c4f7b0", // 亮部
      Q: "#3a9a4a", // 暗部
      C: "#ff8fb1", // 腮紅
      S: "#8fe08a", // 蛋上的綠色斑點
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        "................",
        "................",
        ".......KK.......",
        "......KlLK......",
        "....KKlLLLKK....",
        "...KllLLLLLLK...",
        "..KllLLLLLLLLK..",
        "..KlLLLLLLLLLK..",
        ".KLLEHLLLLEHLLK.",
        ".KLLEELLLLEELLK.",
        ".KLCCLLKKLLCCLK.",
        ".KLLLLLLLLLLlLK.",
        ".KQQLLLLLLLLQQK.",
        "..KKKKKKKKKKKK..",
      ],
      adult: [
        "................",
        ".......KK.......",
        "......KllK......",
        ".....KlllLK.....",
        "....KlllLLLK....",
        "...KllLLLLLLK...",
        "..KlLLLLLLLLLK..",
        ".KlLEEHLLEEHLLK.",
        ".KLLEEELLEEELLK.",
        "KLLLEEELLEEELLLK",
        "KLLCCLLKKLLCCLLK",
        "KLLLLLLLLLLLLlLK",
        "KQLLlLLLLLLLLLQK",
        "KQQLLLLLLLLLLQQK",
        ".KQQQLLLLLLQQQK.",
        "..KKKKKKKKKKKK..",
      ],
    },
  },
  // ---------------- 橘貓 ----------------
  cat: {
    name: "貓咪",
    price: 200,
    desc: "橘色虎斑，尾巴翹翹",
    voice: ["喵～", "喵嗚！", "呼嚕呼嚕", "（舔舔手）"],
    body: "O",
    palette: {
      O: "#f7a64a", o: "#ffd092", T: "#c96a24", W: "#fff6e6", P: "#ff8fb1", C: "#ff8a7a", S: "#f7a64a",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        "..KK........KK..",
        "..KOK......KOK..",
        "..KPOKKKKKKOPK..",
        "..KOOoTOOTOOOK..",
        ".KOOOOOTTOOOOOK.",
        ".KOOOOOOOOOOOOK.",
        ".KOOHEOOOOHEOOK.",
        ".KTOEEOPPOEEOTK.",
        ".KOCOOWKKWOOCOK.",
        "..KOOOWWWWOOOK..",
        "...KOOWWWWOOKKK.",
        "...KOOWWWWOOKTK.",
        "...KWWKOOKWWOK..",
        "....KKKKKKKKK...",
      ],
      adult: [
        ".KK..........KK.",
        ".KOK........KOK.",
        ".KPOK......KOPK.",
        ".KPOOKKKKKKOOPK.",
        ".KOOoOTTTTOOOOK.",
        "KOOoOOOTTOOOOOOK",
        "KOOOOOOOOOOOOOOK",
        "KOOHEEOOOOHEEOOK",
        "KTOEEEOOOOEEEOTK",
        "KOCCOOWPPWOOCCOK",
        "KTOOOWWKKWWOOOTK",
        ".KKOOOWWWWOOOKK.",
        "..KOOWWWWWWOOKKK",
        "..KTOWWWWWWOTKTK",
        "..KWWKOOOOKWWOK.",
        "...KKKKKKKKKKK..",
      ],
    },
  },

  // ---------------- 奶茶兔 ----------------
  rabbit: {
    name: "兔子",
    price: 200,
    desc: "奶茶色長耳朵，圓尾巴",
    voice: ["啾！", "（跳跳）", "（抖抖耳朵）", "嚼嚼～"],
    body: "B",
    palette: {
      B: "#e3bd94", b: "#f7dcbc", D: "#bd8f66", W: "#fff6e6", P: "#ff9fb6", C: "#ff9a9a", S: "#e3bd94",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        "...KK......KK...",
        "..KBBK....KBBK..",
        "..KBPK....KPBK..",
        "..KBPKKKKKKPBK..",
        "..KBBbbBBBBBBK..",
        ".KBBbBBBBBBBBBK.",
        ".KBBBBBBBBBBBBK.",
        ".KBBHEBBBBHEBBK.",
        ".KBBEEBPPBEEBBK.",
        ".KBCBBWKKWBBCBK.",
        ".KDBBBWWWWBBBDK.",
        "..KDBWWWWWWBDKK.",
        "..KWWKWWWWKWWWK.",
        "...KKKKKKKKKKK..",
      ],
      adult: [
        "...KK......KK...",
        "..KBBK....KBBK..",
        "..KBPK....KPBK..",
        "..KBPK....KPBK..",
        "..KBPK....KPBK..",
        "..KBPKKKKKKPBK..",
        "..KBBbbBBBBBBK..",
        ".KBBbBBBBBBBBBK.",
        ".KBHEEBBBBHEEBK.",
        ".KBEEEBPPBEEEBK.",
        ".KCCBBWKKWBBCCK.",
        ".KBBBBWWWWBBBBK.",
        "..KDBWWWWWWBDKK.",
        ".KBBBWWWWWWBBBWK",
        ".KWWWKWWWWKWWWWK",
        "..KKKKKKKKKKKKK.",
      ],
    },
  },

  // ---------------- 企鵝 ----------------
  penguin: {
    name: "企鵝",
    price: 400,
    desc: "搖搖擺擺，小時候是灰色絨毛",
    voice: ["呱！", "嘎嘎～", "（拍拍翅膀）", "（滑倒）"],
    body: "W",
    palette: {
      N: "#3f5f9e", n: "#7394d1", A: "#a9b3c9", a: "#cfd6e4", W: "#ffffff", w: "#dbe5f2", H: "#8fb4e8",
      O: "#ffa62b", o: "#d97a12", C: "#ffb3c1", S: "#7394d1",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        ".......KK.......",
        ".....KKAAKK.....",
        "....KaaAAAAK....",
        "...KaAAAAAAAK...",
        "..KAWWWAAWWWAK..",
        "..KAWHEWWHEWAK..",
        "..KAWEEOOEEWAK..",
        "..KACWWOOWWCAK..",
        "..KAAWWWWWWAAK..",
        ".KAKAWWWWWWAKAK.",
        ".KAKAWWWWWWAKAK.",
        "..KKAAwwwwAAKK..",
        "...KOOKKKKOOK...",
        "....KK....KK....",
      ],
      adult: [
        "................",
        ".....KKKKKK.....",
        "...KKnnNNNNKK...",
        "..KNnnNNNNNNNK..",
        "..KNnNNNNNNNNK..",
        ".KNNWWWNNWWWNNK.",
        ".KNWWWWWWWWWWNK.",
        ".KNWHEEWWHEEWNK.",
        ".KNWEEEOOEEEWNK.",
        ".KNCCWOOOOWCCNK.",
        ".KNNWWWooWWWNNK.",
        "KNNKWWWWWWWWKNNK",
        "KNKNWWWWWWWWNKNK",
        ".KKNNwWWWWwNNKK.",
        "..KOOOKKKKOOOK..",
        "...KKK....KKK...",
      ],
    },
  },

  // ---------------- 水獺 ----------------
  otter: {
    name: "水獺",
    price: 400,
    desc: "抱著心愛的貝殼不放手",
    voice: ["啾啾！", "嘰～", "（敲敲貝殼）", "（漂浮中）"],
    body: "B",
    palette: {
      B: "#94633f", b: "#bd8a5c", W: "#f7dfbd", C: "#ff9a8a", Y: "#ffc2d1", y: "#ee7f9e", S: "#94633f",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        "..KKK......KKK..",
        ".KBBBKKKKKKBBBK.",
        "..KBBbbBBBBBBK..",
        "..KBbBBBBBBBBK..",
        "..KBBBBBBBBBBK..",
        ".KBBHEBBBBHEBBK.",
        ".KBBEEWKKWEEBBK.",
        ".KBCWWWKKWWWCBK.",
        "..KBWWWWWWWWBK..",
        "...KBWWWWWWBK...",
        "..KBBWWWWWWBBKK.",
        "..KBBWWWWWWBBKBK",
        "...KBBKKKKBBKBK.",
        "....KK....KKKK..",
      ],
      adult: [
        "................",
        ".KKK........KKK.",
        "KBBBKKKKKKKKBBBK",
        "KBBBBbbBBBBBBBBK",
        ".KBBbBBBBBBBBBK.",
        ".KBBBBBBBBBBBBK.",
        "KBBHEEBBBBHEEBBK",
        "KBBEEEWKKWEEEBBK",
        "KBCCWWWKKWWWCCBK",
        ".KBWWWWWWWWWWBK.",
        "..KBWWWKKWWWBK..",
        "..KBBWWWWWWBBK..",
        ".KBBKKKYYKKKBBK.",
        ".KBBBKYyYyKBBBKK",
        ".KBbBWYyYyWBBKBK",
        "..KKKKKKKKKKKKK.",
      ],
    },
  },

  // ---------------- 小恐龍 ----------------
  dino: {
    name: "恐龍",
    price: 400,
    desc: "頭上有刺，露出兩顆小虎牙",
    voice: ["嘎嗚！", "吼～", "（跺跺腳）", "嗷！"],
    body: "T",
    palette: {
      T: "#4fc1bd", t: "#a5ebe0", U: "#fff0b8", D: "#2b8c93", Y: "#ffb03a", W: "#ffffff", C: "#ff9fb0", S: "#4fc1bd",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        ".......KK.......",
        "......KYYK......",
        "....KKYYYYKK....",
        "...KttTTTTTTK...",
        "..KtTTTTTTTTTK..",
        "..KTHETTTTHETK..",
        "..KTEETTTTEETK..",
        "..KCTTDTTDTTCK..",
        "..KTTTKKKKTTTK..",
        "...KTTTWTTTTK.K.",
        "...KTUUUUUUTKKYK",
        "..KTTUUUUUUTTKTK",
        "...KTTUUUUTTTTK.",
        "....KKKKKKKKKK..",
      ],
      adult: [
        ".......KK.......",
        "...KK.KYYK.KK...",
        "..KYYKYYYYKYYK..",
        "..KYttTTTTTTYK..",
        ".KTttTTTTTTTTTK.",
        ".KTTTTTTTTTTTTK.",
        "KTTHEETTTTHEETTK",
        "KTTEEETTTTEEETTK",
        "KTCCTTDTTDTTCCTK",
        "KTTTKTTTTTTKTTTK",
        ".KTTTKKKKKKTTTK.",
        "..KTTTWTTWTTTKYK",
        ".KTTUUUUUUUUTKTK",
        ".KTTUUUUUUUUTTTK",
        "..KTTUUUUUUTTTK.",
        "...KKKKKKKKKKK..",
      ],
    },
  },

  // ---------------- 獨角獸 ----------------
  unicorn: {
    name: "獨角獸",
    price: 800,
    desc: "金色的角，彩虹鬃毛",
    voice: ["咿～", "（閃亮亮）", "噠噠噠！", "✨"],
    body: "W",
    palette: {
      W: "#fffaff", H: "#a99be8", w: "#ded5f0", Y: "#ffd84d", y: "#e8a91f", P: "#ffd3e4", M: "#ff8fc0", V: "#b48cf2", B: "#79cdf5",
      C: "#ffb0c8", D: "#9a86c9", S: "#d9b8ff",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "................",
        ".......K........",
        "..KK..KYK...KK..",
        "..KWKKKYyKKKWK..",
        "..KPMMMVVVBWPK..",
        "..KMMMVVVBBWWK..",
        ".KMMVWWWVBWWWK..",
        ".KMVHEWWWWHEWK..",
        ".KMVEEWWWWEEWK..",
        ".KVBCWPPPPWCWK..",
        ".KVBWWVPPVWWK...",
        "..KBKWWWWWWKKKK.",
        "...KWWWWWWWWKMVK",
        "...KDDKwwKDDKBK.",
        "....KKKKKKKKKK..",
      ],
      adult: [
        ".KK....K.....KK.",
        ".KWK..KYK...KWK.",
        ".KPWK.KyK..KWPK.",
        ".KPWKKKYYKKKWPK.",
        ".KWMMMyYYVVVWWK.",
        "KMMMMMVVVVBBWWWK",
        "KMMMVWWWWVBBWWWK",
        "KMVHEEWWWWHEEWWK",
        "KMVEEEWWWWEEEWWK",
        "KVBCCWWWWWWCCWWK",
        "KVBWWPPPPPPWWWK.",
        "KVBKWPVPPVPWKKK.",
        ".KBKWWPPPPWWKKMK",
        "..KWWWWWWWWWWKVK",
        "..KDDWKwwKWDDKBK",
        "...KKKKKKKKKKKK.",
      ],
    },
  },

  // ---------------- 小火龍 ----------------
  dragon: {
    name: "小火龍",
    price: 800,
    desc: "會噴小火苗，翅膀還在練習飛",
    voice: ["呼～（噴火）", "嘎啊！", "（拍翅膀）", "熱熱的～"],
    body: "R",
    palette: {
      R: "#ee5242", r: "#ff9a7d", D: "#b02c3a", U: "#ffe2a0", Y: "#ffd84d", O: "#ff9a2e", V: "#a34fc4", v: "#d79af0",
      C: "#ffb36b", S: "#ee5242",
    },
    sprites: {
      egg: EGG,
      baby: [
        "................",
        "...KK......KK...",
        "...KYK....KYK...",
        "...KYKKKKKKYK...",
        "...KrrRRRRRRK...",
        "..KrRRRRRRRRRK..",
        "..KRRRRRRRRRRK..",
        "..KRHERRRRHERK..",
        "..KREERRRREERK..",
        "..KCRRDRRDRRCK..",
        ".KKRRRRKKRRRRKK.",
        "KVvKRRRRRRRRKvVK",
        ".KKRUUUUUUUURKK.",
        "..KRRUUUUUURRKYK",
        "...KRRKKKKRRRROK",
        "....KK....KKKKK.",
      ],
      adult: [
        ".KK..........KK.",
        ".KYK........KYK.",
        ".KYYKKKKKKKKYYK.",
        "..KOrrRRRRRROK..",
        "..KrrRRDDRRRRK..",
        ".KRrRRRRRRRRRRK.",
        ".KRHEERRRRHEERK.",
        ".KREEERRRREEERK.",
        "KKCCRRDRRDRRCCKK",
        "KVKRRRRRRRRRRKVK",
        "KvVKRRKKKKRRKVvK",
        "KVvKRUUUUUURKvVK",
        ".KKRRUUUUUURRKKK",
        "..KRRUUUUUURRKYK",
        "..KRRRUUUURRROOK",
        "...KKKKKKKKKKKK.",
      ],
    },
  },
};

// 商店「寵物」的排列順序：便宜的在前面
export const PETS_BY_PRICE = Object.keys(SPECIES).sort((a, b) => SPECIES[a].price - SPECIES[b].price);
export const STARTER_PETS = PETS_BY_PRICE.filter((id) => !SPECIES[id].price); // 建立房間時可以選的
export const SPECIES_IDS = Object.keys(SPECIES);
export function speciesOf(id) { return SPECIES[id] || SPECIES.mochi; }

// 把字元畫成 canvas
//   weak=true   顏色變灰暗、眼睛半閉
//   closed=true 閉眼（睡覺）
//   wear={ head, face } 戴上的服裝（看 wear.js）
//   face={ eyes, mouth… } 暫時的表情（看 moods.js）
//   畫布是 16×20 格的話，寵物踩在最下面，上面 4 格留給帽子和光環
export function drawSprite(canvas, key, { weak = false, closed = false, species = "mochi", wear = null, face = null } = {}) {
  const sp = speciesOf(species);
  const rows = key === "dead" ? DEAD : sp.sprites[key];
  const pal = { ...BASE_PALETTE, ...sp.palette };
  const scale = Math.floor(canvas.width / 16);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const room = Math.max(0, Math.floor(canvas.height / scale) - 16); // 畫布比較高時，上面多出來的排數
  const px = (x, y, col) => { if (!col) return ctx.clearRect(x * scale, (y + room) * scale, scale, scale); ctx.fillStyle = col; ctx.fillRect(x * scale, (y + room) * scale, scale, scale); };
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      let col = pal[ch];
      if (weak && ch !== "K" && ch !== "E") col = desat(col);
      px(x, y, col);
    });
  });
  // 閉眼：最上面一排眼睛變成毛色，最下面一排變成一條線「－ －」
  if ((weak || closed) && key !== "egg" && key !== "dead") {
    const eyeRows = rows.map((r, y) => (/[EH]/.test(r) ? y : -1)).filter((y) => y >= 0);
    const top = eyeRows[0], bottom = eyeRows[eyeRows.length - 1];
    const bodyCol = weak ? desat(pal[sp.body]) : pal[sp.body];
    for (const y of eyeRows) {
      [...rows[y]].forEach((ch, x) => {
        if (ch !== "E" && ch !== "H") return;
        px(x, y, y === bottom ? (sp.lid || pal.K) : bodyCol);
      });
    }
    void top;
  }
  else if (face && key !== "egg" && key !== "dead") drawFace(rows, sp, pal, px, face, species, key === "baby");
  if (key === "dead") return;
  const put = (x, y, col) => px(x, y, weak && col ? desat(col) : col);
  if (key === "egg") { // 蛋每種寵物都一樣，頭飾用尖頭的戴法；有幾件會浮在空中，往下挪一點
    const [dx, dy] = { flower: [-1, 2], starclip: [-1, 2], crown: [0, 1], sprout: [0, 1], propeller: [0, 1], sailor: [0, 1] }[wear?.head] || [0, 0];
    drawWear(rows, wear, (x, y, col) => put(x + dx, y + dy, col), room, false, "slime");
  } else drawWear(rows, wear, put, room, key === "baby", species);
}

function desat(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const l = Math.round(r * 0.3 + g * 0.59 + b * 0.11);
  const mix = (c) => Math.round(c * 0.35 + l * 0.65 * 0.85);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}

export function _allSprites() { // 給測試用
  const out = { dead: DEAD };
  for (const [id, sp] of Object.entries(SPECIES)) for (const [k, rows] of Object.entries(sp.sprites)) out[`${id}.${k}`] = rows;
  return out;
}
