// ============================================================
//  像素寵物圖（16x16）。每個字元代表一種顏色，"." 是透明。
//  想改造型？直接改下面的字元畫就好！
//  想新增寵物種類？在 SPECIES 裡照格式多加一種。
// ============================================================

import { drawWear } from "./wear.js";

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
        "......KKKK......",
        "....KKppPPKK....",
        "...KppPPPPPPK...",
        "...KpPPPPPPPK...",
        "..KPPEHPPEHPPK..",
        "..KPPEEPPEEPPK..",
        "..KPCPPKKPPCPK..",
        "..KPPPPPPPPPPK..",
        "..KDPPPPPPPPDK..",
        "...KDDPPPPDDK...",
        "....KKKDDKKK....",
        "................",
        "................",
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
        "..KK........KK..",
        ".KNPK......KPNK.",
        ".KNNPKKKKKKPNNK.",
        ".KNnNNNNNNNNnNK.",
        "KNNTNNNNNNNNTNNK",
        "KnHEEnNNNNnHEEnK",
        "KnEEEnNNNNnEEEnK",
        "KTTnnWWWWWWnnTTK",
        ".KTWWWWKKWWWWTK.",
        "..KKWWWPPWWWKK..",
        "..KNNKWWWWKNNKKK",
        "..KNNNWWWWNNNKNK",
        "..KTTKNNNNKTTKK.",
        "...KK.KKKK.KK...",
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
        "..KKK......KKK..",
        ".KpPPK....KPPpK.",
        ".KpPPKKKKKKPPpK.",
        "..KKWWWWWWWWKK..",
        ".KWWWWWWWWWWWWK.",
        ".KWWHEWWWWHEWWK.",
        ".KWWEEWWWWEEWWK.",
        ".KwpWWWPPWWWpwK.",
        "..KWWWWKKWWWWK..",
        "..KwWWWWWWWWwK..",
        "..KwWWWWWWWWwK..",
        "..KPPKwwwwKPPKPK",
        "...KKKKKKKKKKPK.",
        "............KK..",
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
        "......KllK......",
        ".....KlLLLK.....",
        "....KlLLLLLK....",
        "...KlLLLLLLLK...",
        "..KlLEHLLEHLLK..",
        "..KLLEELLEELLK..",
        ".KLLCLLKKLLCLLK.",
        ".KQLLLLLLLLLLQK.",
        ".KQQLLLLLLLLQQK.",
        "..KKKKKKKKKKKK..",
        "................",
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
};

export const SPECIES_IDS = Object.keys(SPECIES);
export function speciesOf(id) { return SPECIES[id] || SPECIES.mochi; }

// 把字元畫成 canvas
//   weak=true   顏色變灰暗、眼睛半閉
//   closed=true 閉眼（睡覺）
//   wear={ head, face } 戴上的服裝（看 wear.js）
export function drawSprite(canvas, key, { weak = false, closed = false, species = "mochi", wear = null } = {}) {
  const sp = speciesOf(species);
  const rows = key === "dead" ? DEAD : sp.sprites[key];
  const pal = { ...BASE_PALETTE, ...sp.palette };
  const scale = Math.floor(canvas.width / 16);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x * scale, y * scale, scale, scale); };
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
  if (key !== "dead") drawWear(rows, wear, (x, y, col) => px(x, y, weak ? desat(col) : col));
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
