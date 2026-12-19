// ============================================================
//  像素寵物圖（16x16）。每個字元代表一種顏色，"." 是透明。
//  想改造型？直接改下面的字元畫就好！
// ============================================================

const PALETTE = {
  K: "#1a1423", // 外框
  W: "#fff6e6", // 蛋殼白
  S: "#ffd27a", // 蛋殼花紋
  P: "#ff8fb1", // 身體粉
  p: "#ffc4d6", // 身體亮部
  D: "#d9577f", // 身體暗部
  E: "#1a1423", // 眼睛
  H: "#ffffff", // 眼睛反光
  C: "#ff5d73", // 腮紅
  Y: "#ffd84d", // 角/冠
  G: "#8a8f98", // 墓碑灰
  g: "#b9bec7", // 墓碑亮
  d: "#5b606b", // 墓碑暗
  M: "#4f8a4b", // 草
  m: "#7cc36e", // 草亮
};

const SPRITES = {
  egg: [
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
  ],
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
  dead: [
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
  ],
};

export function spriteSize() { return 16; }

// 把字元畫成 canvas。weak=true 會讓顏色變灰暗
export function drawSprite(canvas, key, { weak = false } = {}) {
  const rows = SPRITES[key];
  const scale = Math.floor(canvas.width / 16);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      let col = PALETTE[ch];
      if (weak && ch !== "K" && ch !== "E") col = desat(col);
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    });
  });
  // 虛弱時眼睛變成「－ －」半閉眼
  if (weak && key !== "egg" && key !== "dead") {
    const eyeRow = key === "baby" ? 7 : 6;
    for (const y of [eyeRow, eyeRow + 1]) {
      [...rows[y]].forEach((ch, x) => {
        if (ch !== "E" && ch !== "H") return;
        ctx.fillStyle = y === eyeRow ? desat(PALETTE.P) : PALETTE.K;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      });
    }
  }
}

function desat(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const l = Math.round(r * 0.3 + g * 0.59 + b * 0.11);
  const mix = (c) => Math.round(c * 0.35 + l * 0.65 * 0.85);
  return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
}

export const SPRITE_KEYS = Object.keys(SPRITES);
export const _SPRITES = SPRITES; // 給測試用
