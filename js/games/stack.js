// ============================================================
//  疊疊樂：方塊左右滑，點一下放下去，沒對準的部分會被切掉
//  完美對準（誤差 3 格以內）不會被切，連續 3 次完美方塊會變寬
//  金幣：每疊 5 層拿 1 金幣（一局最多 10）
// ============================================================

import { pixelCanvas } from "./pixel.js";
import { sfx } from "../sfx.js";

export const info = {
  id: "stack",
  name: "疊疊樂",
  desc: "點一下放下方塊，對準了才不會被切掉，疊越高越好！每 5 層拿 1 金幣。",
  maxCoins: 10,
};

const W = 120;               // 遊戲世界寬度（像素）
const LH = 8;                // 每層高度
const BASE_W = 56;           // 一開始的寬度
const PERFECT = 3;           // 誤差幾格以內算完美
const GROW = 4;              // 連續完美時變寬多少
const K = "#1a1423";
// 每層的顏色（蛋糕、果凍、餅乾…輪流）：主色、亮色、暗色、裝飾
const LAYERS = [
  ["#ff8fb1", "#ffc4d6", "#d9577f", "#fff6e6"],
  ["#ffd84d", "#fff1a8", "#e0a82e", "#ff5d73"],
  ["#7cdc8c", "#bff0c6", "#3f9a4f", "#fff6e6"],
  ["#6fc3ff", "#c4e8ff", "#3d7fc4", "#ffd84d"],
  ["#c79bff", "#e6d4ff", "#8a5fd1", "#fff6e6"],
  ["#ff9a3c", "#ffd1a8", "#c96a1e", "#7cdc8c"],
  ["#c98a52", "#e8c39a", "#8a5530", "#ff8fb1"],
];
// 背景跟著高度（層數）慢慢變：房間 → 天空 → 夕陽 → 夜空
const SKY = [[0, [44, 36, 80]], [15, [111, 195, 255]], [40, [255, 170, 120]], [60, [70, 50, 110]], [90, [14, 12, 30]]];
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// 64px 的寵物圖縮成 16×16，另外做一張上下顛倒的（掉下去用）
function petSprites(petCanvas) {
  const make = (flip) => {
    const c = document.createElement("canvas");
    c.width = 16; c.height = 20; // 上面多 4 格放帽子
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    if (flip) { g.translate(0, 20); g.scale(1, -1); }
    if (petCanvas) g.drawImage(petCanvas, 0, 0, 16, 20);
    else { g.fillStyle = "#ff8fb1"; g.fillRect(2, 8, 12, 11); }
    return c;
  };
  return { pet: make(false), fall: make(true) };
}

function skyAt(n) {
  for (let i = 1; i < SKY.length; i++) if (n < SKY[i][0]) {
    const [a, ca] = SKY[i - 1], [b, cb] = SKY[i], t = (n - a) / (b - a);
    return ca.map((v, j) => Math.round(v + (cb[j] - v) * t));
  }
  return SKY[SKY.length - 1][1];
}

export function start(root, { onScore, onEnd, petCanvas }) {
  root.innerHTML = `<div class="sk-wrap"><canvas class="sk-canvas"></canvas>
    <div class="sk-pop"></div><div class="sk-hint">點一下放下去！</div></div>`;
  const wrap = root.querySelector(".sk-wrap"), cv = root.querySelector("canvas");
  const pop = root.querySelector(".sk-pop"), hint = root.querySelector(".sk-hint");
  const rect = root.getBoundingClientRect();
  const H = Math.round(Math.min(W * 2.1, Math.max(W * 1.3, (W * rect.height) / rect.width)));
  const P = pixelCanvas(cv, wrap, W, H);
  const c = P.g;
  const IMG = petSprites(petCanvas);
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const hintT = setTimeout(() => hint.classList.add("hide"), 2200);
  const timers = [hintT];

  // 世界座標：地面在 y=0，往上是負的；第 i 層的頂端在 -(i+1)*LH（第 0 層是桌子）
  const layerY = (i) => -(i + 1) * LH;
  // 鏡頭：地板固定在畫面底部往上 30 格，塔頂超過畫面 45% 的高度才往上捲
  const camTarget = () => Math.min(-(H - 30), layerY(tower.length) - H * 0.45);

  // ---------------- 狀態 ----------------
  const tower = [{ x: (W - BASE_W) / 2, w: BASE_W, col: -1 }];
  let bits = [], cur = null, coins = 0, perfects = 0, combo = 0, flash = 0, petHop = 0, petFall = null;
  let over = false, ended = false, paused = false, raf = 0, last = performance.now();
  const t0 = performance.now();
  let camY = camTarget();

  // 下一塊從左邊或右邊滑進來
  function spawn() {
    const n = tower.length, top = tower[n - 1];
    const fromLeft = n % 2 === 1;
    const speed = Math.min(120, 38 + n * 2.5); // 一開始慢一點，越疊越快
    cur = { w: top.w, x: fromLeft ? -top.w * 0.4 : W - top.w * 0.6, dir: fromLeft ? 1 : -1, speed, col: (n - 1) % LAYERS.length };
  }

  function popText(s) {
    pop.textContent = s;
    pop.classList.remove("show"); void pop.offsetWidth; pop.classList.add("show");
  }

  function drop() {
    if (over || !cur) return;
    const n = tower.length, top = tower[n - 1];
    const left = Math.max(cur.x, top.x), right = Math.min(cur.x + cur.w, top.x + top.w);
    if (right - left <= 0) {
      // 完全沒對到：整塊掉下去，遊戲結束
      bits.push({ x: cur.x, y: layerY(n), w: cur.w, vx: cur.dir * 20, vy: 0, col: cur.col });
      return gameOver(cur);
    }
    const off = cur.x - top.x, perfect = Math.abs(off) <= PERFECT;
    let x, w;
    if (perfect) {
      // 完美：對齊上一層，不切
      x = top.x; w = top.w;
      perfects++; combo++; flash = 0.25;
      let msg = combo >= 2 ? `完美 ×${combo}！` : "完美！";
      if (combo % 3 === 0) {
        const nw = Math.min(BASE_W, w + GROW);
        x = Math.max(0, Math.min(W - nw, x - (nw - w) / 2)); w = nw;
        msg += " 變寬了！"; sfx("line");
      } else sfx("perfect");
      popText(msg);
    } else {
      combo = 0;
      // 切掉凸出去的部分
      if (cur.x < top.x) bits.push({ x: cur.x, y: layerY(n), w: top.x - cur.x, vx: -25, vy: -10, col: cur.col });
      if (cur.x + cur.w > top.x + top.w) bits.push({ x: top.x + top.w, y: layerY(n), w: cur.x + cur.w - (top.x + top.w), vx: 25, vy: -10, col: cur.col });
      x = Math.round(left); w = Math.max(1, Math.round(right) - x);
      sfx("cut");
    }
    tower.push({ x, w, col: cur.col, born: performance.now() });
    const layers = tower.length - 1;
    // 每疊 5 層拿 1 金幣
    if (layers % 5 === 0 && coins < info.maxCoins) {
      coins++;
      timers.push(setTimeout(() => { sfx("coin"); popText(`第 ${layers} 層！+1 金幣`); }, perfect ? 500 : 0));
    } else if (!perfect) sfx("stack");
    petHop = 0.25;
    onScore(layers);
    spawn();
  }

  function gameOver(last) {
    over = true; cur = null;
    sfx("fall");
    petFall = { x: last.x + last.w / 2 - 8, y: layerY(tower.length) - 17, vx: (Math.random() < 0.5 ? -1 : 1) * 30, vy: -80 };
    const n = tower.length - 1;
    timers.push(setTimeout(() => {
      ended = true;
      onEnd({ score: n, coins, text: `疊了 ${n} 層，完美 ${perfects} 次` });
    }, 1100));
  }

  // ---------------- 更新 ----------------
  function update(dt) {
    if (cur) {
      cur.x += cur.dir * cur.speed * dt;
      // 滑到另一邊就折返
      if (cur.x > W - cur.w * 0.6 && cur.dir > 0) cur.dir = -1;
      if (cur.x < -cur.w * 0.4 && cur.dir < 0) cur.dir = 1;
    }
    for (const b of bits) { b.vy += 300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    bits = bits.filter((b) => b.y < camY + H + 40);
    flash = Math.max(0, flash - dt);
    petHop = Math.max(0, petHop - dt);
    if (petFall) { petFall.vy += 300 * dt; petFall.x += petFall.vx * dt; petFall.y += petFall.vy * dt; }
    camY += (camTarget() - camY) * Math.min(1, dt * 4);
  }

  // ---------------- 畫面 ----------------
  function drawBlock(x, y, w, col) {
    if (w < 1) return;
    if (col < 0) { // 底座：木頭桌子
      R(x - 1, y - 1, w + 2, LH + 2, K); R(x, y, w, LH, "#c98a52"); R(x, y, w, 1, "#e8c39a"); R(x, y + LH - 2, w, 2, "#8a5530");
      return;
    }
    const [m, hi, lo, deco] = LAYERS[col];
    R(x - 1, y - 1, w + 2, LH + 2, K);
    R(x, y, w, LH, m);
    R(x, y, w, 2, hi);            // 上面的奶油
    R(x, y + LH - 1, w, 1, lo);   // 底下的陰影
    for (let i = 2; i < w - 2; i += 6) R(x + i, y + 2, 2, 1 + ((i / 6) % 2), hi); // 奶油滴下來
    for (let i = 4; i < w - 3; i += 8) R(x + i, y + 4, 1, 1, deco);              // 小裝飾
  }

  function draw() {
    const cy = Math.round(camY);
    const n = Math.max(0, (-camY - (H - 30)) / LH);
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, `rgb(${skyAt(n + H / LH)})`); gr.addColorStop(1, `rgb(${skyAt(n)})`);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // 星星
    const starA = Math.min(1, Math.max(0, (n - 55) / 25));
    if (starA > 0) for (let i = 0; i < 40; i++) {
      const sy = ((hash(i) * 400 - cy * 0.3) % H + H) % H;
      R(hash(i + 50) * W, sy, 1, 1, `rgba(255,246,230,${starA})`);
    }
    // 雲
    const cloudA = Math.max(0, Math.min(1, (n - 8) / 8)) * Math.max(0, Math.min(1, (60 - n) / 15));
    if (cloudA > 0) for (let i = 0; i < 6; i++) {
      const y = ((hash(i * 3) * 300 - cy * 0.5) % (H + 40) + H + 40) % (H + 40) - 20, x = hash(i * 7) * (W - 20);
      R(x, y, 18, 4, `rgba(255,255,255,${cloudA * 0.35})`); R(x + 4, y - 3, 9, 3, `rgba(255,255,255,${cloudA * 0.35})`);
    }
    // 地板（房間）
    const gy = -cy;
    if (gy < H + 10) {
      R(0, gy, W, H, "#8a5a3a");
      for (let i = 0; i < W; i += 12) R(i, gy + 2, 1, H, "#6b4329");
      R(0, gy, W, 1, K);
    }
    // 塔
    const now = performance.now();
    tower.forEach((t, i) => {
      const y = layerY(i) - cy;
      if (y > H + 10 || y < -LH * 2) return;
      let dy = 0;
      if (t.born) { const a = (now - t.born) / 1000; if (a < 0.12) dy = -Math.round((1 - a / 0.12) * 2); } // 落下時輕輕彈一下
      drawBlock(t.x, y + dy, t.w, t.col);
    });
    // 完美的閃光
    if (flash > 0) {
      const tp = tower[tower.length - 1], y = layerY(tower.length - 1) - cy;
      c.globalAlpha = Math.min(1, flash * 3);
      R(tp.x - 3, y - 3, tp.w + 6, LH + 6, "#fff6e6");
      c.globalAlpha = 1;
      drawBlock(tp.x, y, tp.w, tp.col);
    }
    for (const b of bits) drawBlock(b.x, b.y - cy, b.w, b.col);
    // 正在滑的方塊，寵物坐在上面
    if (cur) {
      const y = layerY(tower.length) - cy - 1;
      drawBlock(cur.x, y, cur.w, cur.col);
      c.drawImage(IMG.pet, Math.round(cur.x + cur.w / 2 - 8), Math.round(y - 20 - (petHop > 0 ? 3 : 0)), 16, 20);
    }
    if (petFall) c.drawImage(IMG.fall, Math.round(petFall.x), Math.round(petFall.y - cy), 16, 20);
    // 拿到的金幣
    R(W - 30, 3, 27, 9, K);
    R(W - 27, 5, 4, 5, "#ffd84d");
    P.text(String(coins), W - 6, 5, "#ffd84d", { align: "right" });
  }

  function loop(t) {
    const dt = Math.min(0.033, (t - last) / 1000); last = t;
    if (!paused) { update(dt); draw(); }
    if (!ended) raf = requestAnimationFrame(loop);
  }

  // ---------------- 操作：點畫面任何地方 ----------------
  wrap.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (performance.now() - t0 < 300) return; // 剛打開遊戲的那一下不算
    drop();
  });
  wrap.addEventListener("contextmenu", (e) => e.preventDefault());
  const onKey = (e) => {
    if (e.key !== " " && e.key !== "Enter" && e.key !== "ArrowDown") return;
    e.preventDefault(); drop();
  };
  addEventListener("keydown", onKey);
  const onVis = () => { paused = document.hidden; last = performance.now(); };
  document.addEventListener("visibilitychange", onVis);

  spawn();
  onScore(0);
  draw();
  raf = requestAnimationFrame(loop);
  return {
    destroy() {
      over = ended = true; cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    },
    _state: () => ({ tower, cur, coins, perfects, over }), // 給測試用
  };
}
