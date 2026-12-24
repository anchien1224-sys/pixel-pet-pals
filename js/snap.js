// ============================================================
//  房間截圖：把現在的房間畫成一張照片卡片
//  不用套件、也不是錄螢幕，是照著畫面上的位置重新畫一次，
//  所以按鈕不會被拍進去，手機上（包含 iPhone）也能用。
// ============================================================

const LINE = "#0b0816", PAPER = "#fff6e6", INK = "#1a1423", PINK = "#ff8fb1", PINK_D = "#c9557c", SOFT = "#7a6a86";
const FONT = '"DotGothic16", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", monospace';

const newCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };

// ---------------- 壁紙、地板：看懂 decor.js 的 CSS 寫法 ----------------
// 支援 linear / radial（圓點）/ conic（格子）漸層和純色；以後加新壁紙，用這幾種寫法就會自動拍得到
function splitTop(s, sep) { // 只切最外層的逗號或空白
  const out = []; let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++; if (ch === ")") depth--;
    if (!depth && ch === sep) { if (cur.trim()) out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function hexRGBA(s) {
  let h = s.slice(1);
  if (s === "transparent") return [0, 0, 0, 0];
  if (h.length < 6) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4, 6].map((i) => (i < h.length ? parseInt(h.slice(i, i + 2), 16) : 255)).map((v, i) => (i === 3 ? v / 255 : v));
}
// "#fff 0 6px" → 顏色和起訖位置（% 換算成 full 的長度）
function parseStops(parts, full) {
  const stops = []; let last = 0;
  for (const p of parts) {
    const [color, ...at] = splitTop(p, " ");
    for (const a of at) { last = Math.max(last, a.endsWith("%") ? (parseFloat(a) / 100) * full : parseFloat(a)); stops.push([last, hexRGBA(color)]); }
  }
  return stops;
}
function colorAt(stops, d) {
  if (d <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [b, cb] = stops[i];
    if (d >= b) continue;
    const [a, ca] = stops[i - 1], k = (d - a) / (b - a);
    if (ca === cb) return ca;
    const al = ca[3] + (cb[3] - ca[3]) * k;
    return al ? [0, 1, 2].map((n) => (ca[n] * ca[3] * (1 - k) + cb[n] * cb[3] * k) / al).concat(al) : [0, 0, 0, 0];
  }
  return stops[stops.length - 1][1];
}
function parseLayer(css, w, h) {
  const m = css.match(/^([a-z-]+)-gradient\(/);
  if (!m) { const c = hexRGBA(css); return Object.assign(() => c, { px: 1, py: 1 }); }
  let end = m[0].length, depth = 1;
  while (depth) { if (css[end] === "(") depth++; if (css[end] === ")") depth--; end++; }
  const args = splitTop(css.slice(m[0].length, end - 1), ",");
  const [pos, size] = css.slice(end).split("/").map((s) => s.trim().split(/\s+/).map(parseFloat));
  const [tw, th] = size || [w, h], [ox, oy] = pos?.length === 2 ? pos : [0, 0];
  const kind = m[1].replace("repeating-", ""), repeat = m[1] !== kind;
  let dist, full = 1, turn = null;
  if (kind === "linear") {
    const a = args[0].endsWith("deg") ? (parseFloat(args.shift()) * Math.PI) / 180 : Math.PI;
    const sx = Math.sin(a), sy = -Math.cos(a);
    turn = [Math.abs(sx), Math.abs(sy)];
    full = Math.abs(tw * sx) + Math.abs(th * sy);
    dist = (x, y) => (x - tw / 2) * sx + (y - th / 2) * sy + full / 2;
  } else if (kind === "radial") dist = (x, y) => Math.hypot(x - tw / 2, ((y - th / 2) * tw) / th);
  else dist = (x, y) => (Math.atan2(x - tw / 2, th / 2 - y) / (Math.PI * 2) + 1) % 1;
  const stops = parseStops(args, full), len = stops[stops.length - 1][0];
  const mod = (v, n) => ((v % n) + n) % n;
  // 花紋多久重複一次（1 = 這個方向都一樣）
  const period = (i, tile, all) => (tile < all ? tile : !turn ? all : turn[i] < 1e-9 ? 1 : repeat && turn[i] > 1 - 1e-9 ? len : all);
  const at = (x, y) => { const d = dist(mod(x - ox, tw), mod(y - oy, th)); return colorAt(stops, repeat ? mod(d, len) : d); };
  return Object.assign(at, { px: period(0, tw, w), py: period(1, th, h) });
}
// 畫一塊 w×h（CSS 像素）的背景，放大 s 倍
function paintBg(css, w, h, s, filter) {
  const c = newCanvas(w * s, h * s), g = c.getContext("2d"), img = g.createImageData(c.width, c.height), px = img.data;
  const layers = splitTop(css, ",").map((l) => parseLayer(l, w, h));
  // 只算一組花紋，剩下的用複製的，手機上快很多
  const common = (k, all) => { const n = layers.map((l) => l[k]).reduce((a, b) => { let m = a; while (m < all && m % b) m += a; return m; }); return Number.isInteger(n) ? Math.min(n, all) : all; };
  const cw = Math.min(c.width, common("px", w) * s), ch = Math.min(c.height, common("py", h) * s), row = c.width * 4;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = y * row + x * 4;
    let r = 0, gr = 0, b = 0, left = 1; // 上面的圖層先畫，不透明了就不用看下面
    for (const at of layers) {
      const q = at((x + 0.5) / s, (y + 0.5) / s), k = q[3] * left;
      r += q[0] * k; gr += q[1] * k; b += q[2] * k; left -= k;
      if (left < 0.004) break;
    }
    px[i] = r; px[i + 1] = gr; px[i + 2] = b; px[i + 3] = 255;
  }
  if (cw === c.width) tint(px.subarray(0, ch * row), filter);
  else for (let y = 0; y < ch; y++) tint(px.subarray(y * row, y * row + cw * 4), filter);
  for (let y = 0; y < ch; y++) for (let x = cw * 4; x < row; x += cw * 4) px.copyWithin(y * row + x, y * row, y * row + Math.min(cw * 4, row - x));
  for (let y = ch; y < c.height; y += ch) px.copyWithin(y * row, 0, Math.min(ch, c.height - y) * row);
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------- 白天晚上的光線（CSS filter） ----------------
// iPhone 的 canvas 不支援 ctx.filter，所以自己算顏色
function filterSteps(css) {
  return [...(css || "").matchAll(/(brightness|saturate|sepia|hue-rotate)\(([-\d.]+)(deg|%)?\)/g)].map(([, name, n, unit]) => {
    const v = unit === "%" ? n / 100 : +n;
    if (name === "brightness") return [v, 0, 0, 0, v, 0, 0, 0, v];
    if (name === "sepia") { const k = 1 - Math.min(1, v); return [.393 + .607 * k, .769 - .769 * k, .189 - .189 * k, .349 - .349 * k, .686 + .314 * k, .168 - .168 * k, .272 - .272 * k, .534 - .534 * k, .131 + .869 * k]; }
    if (name === "saturate") return [.213 + .787 * v, .715 - .715 * v, .072 - .072 * v, .213 - .213 * v, .715 + .285 * v, .072 - .072 * v, .213 - .213 * v, .715 - .715 * v, .072 + .928 * v];
    const c = Math.cos((v * Math.PI) / 180), s = Math.sin((v * Math.PI) / 180);
    return [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072];
  });
}
function tint(px, filter) {
  const steps = filterSteps(filter);
  if (!steps.length) return;
  const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i < px.length; i += 4) {
    let r = px[i], g = px[i + 1], b = px[i + 2];
    for (const m of steps) [r, g, b] = [cl(m[0] * r + m[1] * g + m[2] * b), cl(m[3] * r + m[4] * g + m[5] * b), cl(m[6] * r + m[7] * g + m[8] * b)];
    px[i] = r; px[i + 1] = g; px[i + 2] = b;
  }
}
function tinted(cv) {
  const c = newCanvas(cv.width, cv.height), g = c.getContext("2d");
  g.drawImage(cv, 0, 0);
  const img = g.getImageData(0, 0, c.width, c.height);
  tint(img.data, getComputedStyle(cv).filter);
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------- 拍下整個房間 ----------------
// 回傳 { canvas, scale, view }：canvas 是整個兩倍寬的房間，view 是現在滑到的那一段（CSS 像素）
export function shootRoom(scene, view, { wall, floor }) {
  const q = (s) => scene.querySelector(s), W = scene.clientWidth, H = scene.clientHeight;
  const s = Math.max(2, Math.round(1080 / view.clientWidth));
  const out = newCanvas(W * 2 * s, H * s), g = out.getContext("2d");
  const crop = { x: Math.max(0, Math.min(view.scrollLeft, W * 2 - view.clientWidth)), w: view.clientWidth };
  g.scale(s, s);
  g.imageSmoothingEnabled = false;
  const sprite = (cv, x, y, w, h, flip) => { g.save(); g.translate(x + w / 2, y); if (flip) g.scale(-1, 1); g.drawImage(tinted(cv), -w / 2, 0, w, h); g.restore(); };
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  // 牆、地板（地板上緣有一條 4px 的線）
  const wallEl = q("#wall-bg"), floorEl = q("#floor-bg"), wh = wallEl.offsetHeight, fh = H - wh;
  g.drawImage(paintBg(wall, W * 2, wh, s, getComputedStyle(wallEl).filter), 0, 0, W * 2, wh);
  g.drawImage(paintBg(floor, W * 2, fh - 4, s, getComputedStyle(floorEl).filter), 0, wh + 4, W * 2, fh - 4);
  box(0, wh, W * 2, 4, LINE);
  g.translate(W / 2, 0); // 之後的座標都跟 #room-scene 一樣

  const win = q(".window"), wx = win.offsetLeft, wy = win.offsetTop, ww = win.offsetWidth, wwh = win.offsetHeight;
  box(wx - 7, wy - 7, ww + 14, wwh + 14, LINE); box(wx - 4, wy - 4, ww + 8, wwh + 8, "#c7b18a");
  g.drawImage(q("#win-cv"), wx, wy, ww, wwh);

  // 家具、節日裝飾、寵物照前後順序疊
  const z = (el) => parseInt(getComputedStyle(el).zIndex) || 0;
  const items = [...scene.querySelectorAll(".furni")].map((el) => ({ z: z(el), draw() {
    const w = parseFloat(el.style.width), h = parseFloat(el.style.height);
    sprite(el, (parseFloat(el.style.left) / 100) * W - w / 2, (parseFloat(el.style.top) / 100) * H - h, w, h, el.classList.contains("flip"));
  } }));
  const hol = q("#holiday-deco");
  if (!hol.classList.contains("hidden")) items.push({ z: z(hol), draw: () => holiday(g, box, hol, W) });
  const pet = q("#pet-wrap");
  items.push({ z: z(pet), draw: () => drawPet(g, box, sprite, scene, pet, crop, W) });
  items.sort((a, b) => a.z - b.z).forEach((it) => it.draw());
  return { canvas: out, scale: s, height: H, view: crop, full: { x: 0, w: W * 2 } };
}

function holiday(g, box, el, W) {
  box(-W / 2, 0, W * 2, 3, LINE);
  const flags = [...el.querySelectorAll("i")], gap = (W * 2 - flags.length * 14) / (flags.length * 2);
  flags.forEach((f, i) => {
    const x = -W / 2 + gap + i * (14 + gap * 2);
    g.fillStyle = f.style.background; g.beginPath(); g.moveTo(x, 3); g.lineTo(x + 14, 3); g.lineTo(x + 7, 17); g.fill();
  });
  const text = el.querySelector("#hd-banner").textContent;
  if (!text) return;
  g.font = `13px ${FONT}`; g.textBaseline = "middle"; g.textAlign = "center";
  const w = g.measureText(text).width + 20, x = W / 2 - w / 2;
  box(x - 2, 20, w + 4, 29, PINK_D); box(x, 22, w, 25, LINE);
  g.fillStyle = "#ffd84d"; g.fillText(text, W / 2, 35);
}

function drawPet(g, box, sprite, scene, wrap, crop, W) {
  const a = scene.getBoundingClientRect(), b = wrap.getBoundingClientRect(); // 走到一半也拍得到現在的位置
  const x = b.left - a.left, y = b.top - a.top, w = b.width, h = b.height, left = wrap.classList.contains("face-left");
  const part = (el, flip) => { const k = el.width / el.height, eh = el.offsetHeight, ew = el.offsetWidth || eh * k; sprite(el, x + el.offsetLeft, y + el.offsetTop, ew, eh, flip); };
  if (!wrap.matches(".sit, .sleep")) { const sh = wrap.querySelector(".shadow"); box(x + sh.offsetLeft, y + sh.offsetTop, sh.offsetWidth, sh.offsetHeight, "#00000055"); }
  wrap.querySelectorAll("canvas.pet-rainbow").forEach((el) => part(el));
  sprite(wrap.querySelector("#pet-canvas"), x, y - h * 0.25, w, h * 1.25, left);
  wrap.querySelectorAll("canvas.pet-emote").forEach((el) => part(el));
  wrap.querySelectorAll("canvas.pet-prop").forEach((el) => part(el, left));

  // 對話框：寵物在照片邊邊時，往裡面移一點才不會被切掉
  const bub = wrap.querySelector(".bubble"), text = bub.textContent.trim();
  if (!text || getComputedStyle(bub).display === "none") return;
  g.font = `13px ${FONT}`; g.textBaseline = "middle"; g.textAlign = "left";
  const bw = g.measureText(text).width + 20, bh = 28, onLeft = wrap.classList.contains("bubble-left");
  const lo = crop.x - W / 2 + 8, hi = lo + crop.w - 16 - bw, seen = x + w > lo && x < lo + crop.w;
  let bx = x + (onLeft ? w * 0.6 - bw : w * 0.4);
  if (seen) bx = Math.max(lo, Math.min(hi, bx));
  const by = Math.max(6, y + bub.offsetTop), tx = Math.max(bx + 8, Math.min(bx + bw - 20, x + w * (onLeft ? 0.6 : 0.4) + (onLeft ? -23 : 14)));
  box(bx - 3, by - 3, bw + 6, bh + 6, LINE); box(tx - 3, by + bh, 15, 12, LINE);
  box(bx, by, bw, bh, "#fff"); box(tx, by + bh - 1, 9, 10, "#fff");
  g.fillStyle = LINE; g.fillText(text, bx + 10, by + bh / 2 + 1);
}

// ---------------- 裝進照片卡片 ----------------
// info：{ name, level, line, date }。不放房間代碼，照片傳出去才不會有陌生人加入
export function makeCard(shot, whole, info) {
  const { x, w } = whole ? shot.full : shot.view, s = shot.scale, k = whole ? 1.5 : 1; // 整個房間比較寬，字跟著放大
  const m = 12 * k, foot = 66 * k, cw = w + m * 2, ch = shot.height + m + foot;
  const c = newCanvas(cw * s, ch * s), g = c.getContext("2d");
  g.scale(s, s);
  g.fillStyle = LINE; g.fillRect(0, 0, cw, ch);
  g.fillStyle = PINK; g.fillRect(3, 3, cw - 6, ch - 6);
  g.fillStyle = PAPER; g.fillRect(6, 6, cw - 12, ch - 12);
  g.fillStyle = LINE; g.fillRect(m - 3, m - 3, w + 6, shot.height + 6);
  g.imageSmoothingEnabled = false;
  g.drawImage(shot.canvas, x * s, 0, w * s, shot.height * s, m, m, w, shot.height);

  const y1 = m + shot.height + 25 * k, y2 = y1 + 21 * k, right = cw - m - 2;
  g.textBaseline = "middle";
  g.textAlign = "right";
  g.fillStyle = PINK_D; g.font = `${14 * k}px ${FONT}`; g.fillText("50元寵物機", right, y1);
  const brand = g.measureText("50元寵物機").width;
  g.fillStyle = SOFT; g.font = `${12 * k}px ${FONT}`; g.fillText(info.date, right, y2);
  const dateW = g.measureText(info.date).width;
  g.textAlign = "left";
  g.fillStyle = INK; g.font = `${20 * k}px ${FONT}`;
  const lv = ` Lv.${info.level}`, room = right - m - brand - 14 * k;
  g.fillText(info.name + lv, m + 2, y1, room);
  g.fillStyle = SOFT; g.font = `${12 * k}px ${FONT}`; g.fillText(info.line, m + 2, y2, right - m - dateW - 14 * k);
  return c;
}

// 像素字型是用到才下載，先等它好再畫
export const loadSnapFont = (text) => Promise.race([
  document.fonts?.load(`13px "DotGothic16"`, text).catch(() => {}), new Promise((r) => setTimeout(r, 2000)),
]);
