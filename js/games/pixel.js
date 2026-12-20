// ============================================================
//  像素畫工具：給夾娃娃機、扭蛋機用
//  畫布用「整數倍」放大，每一格都是方方正正的像素，不會糊掉
// ============================================================

// 3×5 點陣字（數字和英文大寫），復古街機的感覺
const FONT = {
  "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001111001111",
  "4": "101101111001001", "5": "111100111001111", "6": "111100111101111", "7": "111001001010010",
  "8": "111101111101111", "9": "111101111001111",
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110",
  E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101",
  I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111",
  M: "101111111101101", N: "110101101101101", O: "010101101101010", P: "110101110100100",
  Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
  U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101",
  Y: "101101010010010", Z: "111001010100111",
  "!": "010010010000010", "-": "000000111000000", ":": "000010000010000", ".": "000000000000010",
  "?": "110001010000010", "+": "000010111010000", " ": "000000000000000",
};

export function pixelCanvas(cv, wrap, W, H) {
  const g = cv.getContext("2d");
  let s = 1;
  const P = api(g, W, H);
  P.fit = fit;
  // 不會動的背景先畫在一張 1 倍大的圖上，之後每一格直接貼上（比較省電）
  P.layer = (draw) => {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    draw(api(c.getContext("2d"), W, H));
    return c;
  };
  P.paste = (c, x = 0, y = 0) => g.drawImage(c, x, y);
  function fit() {
    const r = wrap.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    s = Math.max(1, Math.floor(Math.min(r.width / W, r.height / H) * dpr));
    cv.width = W * s; cv.height = H * s;
    cv.style.width = (W * s) / dpr + "px"; cv.style.height = (H * s) / dpr + "px";
    g.setTransform(s, 0, 0, s, 0, 0);
    g.imageSmoothingEnabled = false;
  }
  fit();
  return P;
}

function api(g, W, H) {
  const R = Math.round;
  const P = {
    g,
    clear(c = "#000") { g.fillStyle = c; g.fillRect(0, 0, W, H); },
    rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); },
    // 有立體感的方塊：左上亮、右下暗
    bevel(x, y, w, h, c, hi, lo, d = 1) {
      P.rect(x, y, w, h, c); P.rect(x, y, w, d, hi); P.rect(x, y, d, h, hi);
      P.rect(x, y + h - d, w, d, lo); P.rect(x + w - d, y, d, h, lo);
    },
    // 棋盤格網點（復古的陰影畫法）
    dither(x, y, w, h, c, phase = 0) {
      g.fillStyle = c;
      for (let j = 0; j < h; j++) for (let i = (j + phase) % 2; i < w; i += 2) g.fillRect(R(x) + i, R(y) + j, 1, 1);
    },
    // 像素圓（一排一排畫，不會有糊糊的邊）
    disc(cx, cy, r, c, from = -Infinity, to = Infinity) {
      cx = R(cx); cy = R(cy); g.fillStyle = c;
      for (let dy = -r; dy <= r; dy++) {
        if (dy < from || dy > to) continue;
        const half = R(Math.sqrt(r * r - dy * dy));
        g.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
      }
    },
    // 像素直線（Bresenham）
    line(x0, y0, x1, y1, c, t = 1) {
      x0 = R(x0); y0 = R(y0); x1 = R(x1); y1 = R(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy; g.fillStyle = c;
      const o = Math.floor(t / 2);
      for (;;) {
        g.fillRect(x0 - o, y0 - o, t, t);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) { e += dy; x0 += sx; }
        if (e2 <= dx) { e += dx; y0 += sy; }
      }
    },
    // 點陣字：align = "left" | "center" | "right"，k = 放大倍數
    text(str, x, y, c, { align = "left", k = 1, shadow } = {}) {
      str = String(str).toUpperCase();
      const w = str.length * 4 * k - k;
      let ox = R(align === "center" ? x - w / 2 : align === "right" ? x - w : x);
      if (shadow) P.text(str, ox + k, y + k, shadow, { k });
      g.fillStyle = c;
      for (const ch of str) {
        const bits = FONT[ch] || FONT["?"];
        for (let i = 0; i < 15; i++) if (bits[i] === "1") g.fillRect(ox + (i % 3) * k, R(y) + Math.floor(i / 3) * k, k, k);
        ox += 4 * k;
      }
    },
    // 中文招牌：用像素字型畫在高解析度上，再對齊格子
    cjk(str, x, y, size, c, shadow) {
      g.font = `${size}px DotGothic16, monospace`;
      g.textAlign = "center"; g.textBaseline = "top";
      if (shadow) { g.fillStyle = shadow; g.fillText(str, R(x) + 1, R(y) + 1); }
      g.fillStyle = c; g.fillText(str, R(x), R(y));
    },
  };
  return P;
}
