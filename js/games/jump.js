// ============================================================
//  麻糬跳跳：寵物會自己彈跳，按住畫面左右兩邊移動，一路往上爬
//  平台：普通 / 會移動 / 一踩就碎 / 彈簧 / 白雲（踩一次就消失）
//  100 公尺以上有蝙蝠：從上面踩可以打倒，撞到就掉下去
//  金幣：撿到幾枚就賺幾金幣（一局最多 20）
// ============================================================

import { pixelCanvas } from "./pixel.js";
import { sfx } from "../sfx.js";

export const info = {
  id: "jump",
  name: "麻糬跳跳",
  desc: "按住左右兩邊移動，踩著平台一路往上跳！撿到的金幣存進房間。",
  maxCoins: 20,
};

const W = 120;          // 遊戲世界寬度（像素）；10 像素 = 1 公尺
const G = 400;          // 重力
const JUMP = -215;      // 一般彈跳（最高大約 57 像素）
const SPRING = -360;    // 彈簧
const MOVE = 95;        // 左右最大速度
const PW = 22, PH = 4;  // 平台大小
const K = "#1a1423";
const PLAT_COL = { normal: ["#7cdc8c", "#3d8a4f"], move: ["#6fc3ff", "#2f6f9f"], break: ["#c08850", "#7a5230"], vanish: ["#fff6e6", "#b9bec7"], spring: ["#7cdc8c", "#3d8a4f"] };
// 背景顏色跟著高度（公尺）：房間 → 白天 → 夕陽 → 夜空 → 太空
const SKY = [[0, [58, 47, 102]], [40, [111, 195, 255]], [150, [140, 210, 255]], [230, [255, 154, 106]], [320, [42, 35, 80]], [500, [12, 10, 23]]];

const rand = (a, b) => a + Math.random() * (b - a);
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// 64px 的寵物圖縮成 16×16（剛好 4 倍，不會變形），另外做一張左右相反的
function petSprites(petCanvas) {
  const make = (flip) => {
    const c = document.createElement("canvas");
    c.width = 16; c.height = 20; // 上面多 4 格放帽子
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    if (flip) { g.translate(16, 0); g.scale(-1, 1); }
    if (petCanvas) g.drawImage(petCanvas, 0, 0, 16, 20);
    else { g.fillStyle = "#ff8fb1"; g.fillRect(2, 8, 12, 11); }
    return c;
  };
  return { r: make(false), l: make(true) };
}

export function start(root, { onScore, onEnd, petCanvas }) {
  root.innerHTML = `<div class="jp-wrap"><canvas class="jp-canvas"></canvas>
    <div class="jp-hint">按住左邊 / 右邊移動</div>
    <div class="jp-side l">◀</div><div class="jp-side r">▶</div></div>`;
  const wrap = root.querySelector(".jp-wrap"), cv = root.querySelector("canvas");
  const rect = root.getBoundingClientRect();
  const H = Math.round(Math.min(W * 2.1, Math.max(W * 1.4, (W * rect.height) / rect.width)));
  const P = pixelCanvas(cv, wrap, W, H);
  const g = P.g;
  const IMG = petSprites(petCanvas);
  const hint = root.querySelector(".jp-hint");
  setTimeout(() => (hint.style.opacity = 0), 2500);

  // ---------------- 狀態 ----------------
  const pet = { x: W / 2 - 8, y: -16, vx: 0, vy: JUMP, face: "r", squash: 0, hit: false };
  let plats = [{ x: 0, y: 0, w: W, type: "floor" }], coins = [], bits = [], bats = [];
  let camY = -H + 30, topY = 0, maxH = 0, got = 0, over = false, raf = 0, last = performance.now(), paused = false;
  const keys = { l: false, r: false }, touch = { l: 0, r: 0 };

  // 往上產生下一層平台（主要那條路一定跳得到）
  function addRow() {
    const h = -topY;
    const gap = rand(22, 22 + Math.min(20, h / 40));            // 越高越稀疏（最多 42）
    const y = topY - gap;
    const w = Math.round(Math.max(18, PW - h / 200));           // 越高平台越窄
    const pm = h > 200 ? Math.min(0.35, (h - 200) / 2000) : 0;  // 會移動
    const pv = h > 800 ? Math.min(0.25, (h - 800) / 4000) : 0;  // 白雲
    let type = "normal";
    const r = Math.random();
    if (h > 300 && r < 0.06) type = "spring";
    else if (r < 0.05 + pm) type = "move";
    else if (r < 0.05 + pm + pv) type = "vanish";
    const x = rand(0, W - w);
    plats.push({ x, y, w, type, vx: type === "move" ? (Math.random() < 0.5 ? -1 : 1) * rand(20, 20 + Math.min(30, h / 60)) : 0, sq: 0 });
    // 一踩就碎的假平台（陷阱，不會是唯一的路）
    if (h > 150 && Math.random() < Math.min(0.4, h / 1500)) {
      let bx = rand(0, W - PW); if (Math.abs(bx - x) < PW + 4) bx = (bx + W / 2) % (W - PW);
      plats.push({ x: bx, y: y + gap * rand(0.35, 0.65), w: PW, type: "break" });
    }
    // 蝙蝠
    if (h > 1000 && Math.random() < Math.min(0.1, (h - 1000) / 8000)) {
      bats.push({ x: rand(0, W - 10), y: y + gap * 0.5 - 4, vx: (Math.random() < 0.5 ? -1 : 1) * rand(20, 40), t: 0 });
    }
    // 金幣：20% 平台上方一枚，5% 兩層中間一串三枚
    const cr = Math.random();
    if (cr < 0.2) coins.push({ x: x + w / 2 - 3, y: y - 14 - rand(0, 10), t: Math.random() * 6 });
    else if (cr < 0.25) {
      const cx = rand(8, W - 30), cy = y + gap * 0.5;
      for (let i = 0; i < 3; i++) coins.push({ x: cx + i * 9, y: cy - (i === 1 ? 5 : 0), t: i * 0.3 });
    }
    topY = y;
  }
  while (topY > camY - 60) addRow();

  // ---------------- 更新 ----------------
  function step(dt) {
    const dir = pet.hit ? 0 : (keys.r || touch.r ? 1 : 0) - (keys.l || touch.l ? 1 : 0);
    pet.vx += (dir * MOVE - pet.vx) * Math.min(1, dt * 12);
    if (dir) pet.face = dir > 0 ? "r" : "l";
    pet.x += pet.vx * dt;
    if (pet.x < -12) pet.x += W + 8; else if (pet.x > W - 4) pet.x -= W + 8; // 從另一邊出來
    const prevBottom = pet.y + 16;
    pet.vy += G * dt; pet.y += pet.vy * dt;
    pet.squash = Math.max(0, pet.squash - dt);
    // 踩平台（只有往下掉的時候）
    if (pet.vy > 0 && !pet.hit) {
      const feetL = pet.x + 3, feetR = pet.x + 13, bottom = pet.y + 16;
      for (const p of plats) {
        if (p.dead) continue;
        if (prevBottom <= p.y + 1 && bottom >= p.y && feetR > p.x && feetL < p.x + p.w) {
          if (p.type === "break") { p.dead = true; crumble(p); sfx("crack"); continue; }
          pet.y = p.y - 16;
          pet.vy = p.type === "spring" ? SPRING : JUMP;
          pet.squash = 0.12;
          if (p.type === "spring") { p.sq = 0.25; sfx("spring"); } else sfx("bounce");
          if (p.type === "vanish") { p.dead = true; puff(p); }
          break;
        }
      }
    }
    for (const p of plats) {
      if (p.type === "move") { p.x += p.vx * dt; if (p.x < 0 || p.x > W - p.w) { p.vx *= -1; p.x = Math.max(0, Math.min(W - p.w, p.x)); } }
      if (p.sq) p.sq = Math.max(0, p.sq - dt);
    }
    // 蝙蝠
    for (const e of bats) {
      e.t += dt; e.x += e.vx * dt;
      if (e.x < 0 || e.x > W - 10) { e.vx *= -1; e.x = Math.max(0, Math.min(W - 10, e.x)); }
      if (e.dead || pet.hit) continue;
      const ey = e.y + Math.sin(e.t * 4) * 3;
      if (pet.x + 13 > e.x + 1 && pet.x + 3 < e.x + 9 && pet.y + 15 > ey + 1 && pet.y + 3 < ey + 6) {
        if (pet.vy > 0 && pet.y + 16 < ey + 5) {
          e.dead = true; pet.vy = JUMP; pet.squash = 0.12; sfx("spring");
          for (let i = 0; i < 4; i++) bits.push({ x: e.x + i * 2, y: ey, vx: rand(-30, 30), vy: rand(-60, -10), w: 2, h: 2, col: K });
        } else { pet.hit = true; pet.vy = Math.max(pet.vy, 40); sfx("crack"); }
      }
    }
    bats = bats.filter((e) => !e.dead && e.y < camY + H + 30);
    for (const b of bits) { b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    bits = bits.filter((b) => b.y < camY + H + 20);
    for (const k of coins) {
      k.t += dt;
      if (!k.got && pet.x + 13 > k.x && pet.x + 3 < k.x + 6 && pet.y + 14 > k.y && pet.y + 2 < k.y + 6) { k.got = true; got++; sfx("coin"); }
    }
    // 鏡頭只往上跟
    const target = pet.y - H * 0.42;
    if (target < camY) camY = target;
    const m = Math.max(0, Math.floor(-pet.y / 10));
    if (m > maxH) { maxH = m; onScore(maxH); }
    while (topY > camY - 60) addRow();
    plats = plats.filter((p) => p.y < camY + H + 30 && !p.dead);
    coins = coins.filter((k) => !k.got && k.y < camY + H + 30);
    // 掉出畫面 → 結束
    if (pet.y > camY + H + 10 && !over) {
      over = true;
      sfx("fall");
      draw();
      const coinsEarned = Math.min(info.maxCoins, got);
      onEnd({ score: maxH, coins: coinsEarned, text: `跳了 ${maxH} 公尺，撿到 ${got} 枚金幣${got > info.maxCoins ? `（一局最多 ${info.maxCoins}）` : ""}` });
    }
  }

  function crumble(p) { for (let i = 0; i < 6; i++) bits.push({ x: p.x + i * 4, y: p.y, vx: rand(-25, 25), vy: rand(-40, 0), w: 4, h: 3, col: "#c08850" }); }
  function puff(p) { for (let i = 0; i < 6; i++) bits.push({ x: p.x + i * (p.w / 6), y: p.y, vx: rand(-15, 15), vy: rand(-50, -20), w: 3, h: 3, col: "#fff6e6" }); }

  // ---------------- 畫面 ----------------
  function skyAt(m) {
    for (let i = 1; i < SKY.length; i++) if (m < SKY[i][0]) {
      const [a, ca] = SKY[i - 1], [b, cb] = SKY[i], t = (m - a) / (b - a);
      return ca.map((v, j) => Math.round(v + (cb[j] - v) * t));
    }
    return SKY[SKY.length - 1][1];
  }
  function drawPlat(x, y, p) {
    const col = PLAT_COL[p.type];
    P.rect(x - 1, y - 1, p.w + 2, PH + 2, K);
    P.rect(x, y, p.w, PH, col[0]);
    P.rect(x, y + PH - 1, p.w, 1, col[1]);
    if (p.type === "break") { P.rect(x + 7, y, 1, 2, K); P.rect(x + 8, y + 2, 1, 2, K); P.rect(x + 15, y + 1, 1, 3, K); }
    if (p.type === "vanish") { P.rect(x + 3, y - 2, 5, 2, "#fff6e6"); P.rect(x + p.w - 9, y - 2, 6, 2, "#fff6e6"); }
    if (p.type === "move") { P.rect(x + 3, y + 1, 1, 1, "#fff6e6"); P.rect(x + p.w - 4, y + 1, 1, 1, "#fff6e6"); }
    if (p.type === "spring") {
      const sx = Math.round(x + p.w / 2 - 3), h = p.sq > 0 ? 2 : 5;
      P.rect(sx - 1, y - h - 2, 8, h + 2, K);
      for (let i = 0; i < h; i += 2) P.rect(sx, y - h + i, 6, 1, "#b9bec7");
      P.rect(sx, y - h - 1, 6, 2, "#ffd84d");
    }
  }
  function draw() {
    const cy = Math.round(camY), m = Math.max(0, -camY / 10);
    const top = skyAt(m + H / 10), bot = skyAt(m);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, `rgb(${top})`); gr.addColorStop(1, `rgb(${bot})`);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // 星星
    const starA = Math.min(1, Math.max(0, (m - 250) / 120));
    if (starA > 0) {
      const base = Math.floor((cy * 0.3) / 20);
      for (let row = base - 1; row < base + H / 20 + 2; row++) for (let k = 0; k < 2; k++) {
        P.rect(Math.floor(hash(row * 7 + k) * W), row * 20 + Math.floor(hash(row * 13 + k) * 20) - cy * 0.3, 1, 1, `rgba(255,246,230,${starA})`);
      }
    }
    // 雲（淡淡的，跟白雲平台分得出來）
    const cloudA = Math.max(0, Math.min(1, (m - 25) / 30)) * Math.max(0, Math.min(1, (320 - m) / 60));
    if (cloudA > 0) {
      const base = Math.floor((cy * 0.5) / 70), col = `rgba(255,255,255,${cloudA * 0.38})`;
      for (let row = base - 1; row < base + H / 70 + 2; row++) {
        const cx = Math.floor(hash(row * 3.3) * (W - 20)), y = row * 70 + hash(row) * 40 - cy * 0.5;
        P.rect(cx, y, 18, 4, col); P.rect(cx + 4, y - 3, 9, 3, col);
      }
    }
    // 起點的房間
    if (cy + H > -80) {
      const fy = -cy;
      P.rect(0, fy - 70, W, 70, "#3a2f66");
      for (let i = 0; i < W; i += 8) P.rect(i, fy - 70, 4, 70, "#2c2450");
      P.rect(12, fy - 56, 26, 22, K); P.rect(14, fy - 54, 22, 18, "#6fc3ff");
      P.rect(24, fy - 54, 2, 18, "#d9b98a"); P.rect(14, fy - 46, 22, 2, "#d9b98a");
    }
    for (const p of plats) {
      const x = Math.round(p.x), y = Math.round(p.y) - cy;
      if (p.type === "floor") {
        P.rect(0, y, W, H, "#8a5a3a");
        for (let i = 0; i < W; i += 12) P.rect(i, y + 2, 1, H, "#6b4329");
        P.rect(0, y, W, 1, K);
      } else drawPlat(x, y, p);
    }
    for (const b of bits) P.rect(b.x, b.y - cy, b.w, b.h, b.col);
    for (const e of bats) {
      const x = Math.round(e.x), y = Math.round(e.y + Math.sin(e.t * 4) * 3) - cy, up = Math.floor(e.t * 8) % 2;
      P.rect(x, y + (up ? 0 : 3), 3, 2, "#6b4fa0"); P.rect(x + 7, y + (up ? 0 : 3), 3, 2, "#6b4fa0");
      P.rect(x + 2, y + 1, 6, 5, K); P.rect(x + 3, y, 1, 1, K); P.rect(x + 6, y, 1, 1, K);
      P.rect(x + 3, y + 2, 1, 1, "#ff5d73"); P.rect(x + 6, y + 2, 1, 1, "#ff5d73");
    }
    for (const k of coins) {
      const w = [6, 4, 2, 4][Math.floor(k.t * 8) % 4], x = Math.round(k.x + (6 - w) / 2), y = Math.round(k.y) - cy;
      P.rect(x - 1, y - 1, w + 2, 8, K); P.rect(x, y, w, 6, "#ffd84d"); P.rect(x, y + 5, w, 1, "#c99a1e");
    }
    // 寵物：落地壓扁、往上衝拉長；撞到蝙蝠會翻過來
    const img = IMG[pet.face];
    const sq = pet.squash > 0 ? 3 : pet.vy < -150 ? -1 : 0;
    const x = Math.round(pet.x), y = Math.round(pet.y) - cy;
    const drawPet = (px) => {
      if (pet.hit) { g.save(); g.translate(px + 8, y + 8); g.scale(1, -1); g.drawImage(img, -8, -12, 16, 20); g.restore(); }
      else g.drawImage(img, px - (sq > 0 ? 1 : 0), y - 4 + sq, 16 + (sq > 0 ? 2 : 0), 20 - sq);
    };
    drawPet(x);
    if (x < 0) drawPet(x + W + 8);
    if (x > W - 16) drawPet(x - W - 8);
    // 撿到的金幣
    P.rect(W - 30, 3, 27, 9, K);
    P.rect(W - 27, 5, 4, 5, "#ffd84d");
    P.text(String(got), W - 6, 5, "#ffd84d", { align: "right" });
  }

  function loop(t) {
    const dt = Math.min(0.033, (t - last) / 1000); last = t;
    if (!paused) { step(dt / 2); if (!over) step(dt / 2); if (!over) draw(); } // 拆兩小步，掉很快也不會穿過平台
    if (!over) raf = requestAnimationFrame(loop);
  }

  // ---------------- 操作：按住左半邊 / 右半邊 ----------------
  const ptrs = new Map();
  const sides = { l: root.querySelector(".jp-side.l"), r: root.querySelector(".jp-side.r") };
  function sync() {
    touch.l = touch.r = 0;
    for (const s of ptrs.values()) touch[s]++;
    sides.l.classList.toggle("on", !!(touch.l || keys.l));
    sides.r.classList.toggle("on", !!(touch.r || keys.r));
  }
  const sideOf = (e) => { const r = wrap.getBoundingClientRect(); return e.clientX - r.left < r.width / 2 ? "l" : "r"; };
  wrap.addEventListener("pointerdown", (e) => { ptrs.set(e.pointerId, sideOf(e)); sync(); });
  wrap.addEventListener("pointermove", (e) => { if (ptrs.has(e.pointerId)) { ptrs.set(e.pointerId, sideOf(e)); sync(); } });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) wrap.addEventListener(ev, (e) => { ptrs.delete(e.pointerId); sync(); });
  wrap.addEventListener("contextmenu", (e) => e.preventDefault());
  const onKey = (down) => (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") keys.l = down;
    else if (e.key === "ArrowRight" || e.key === "d") keys.r = down;
    else return;
    e.preventDefault(); sync();
  };
  const kd = onKey(true), ku = onKey(false);
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  const onVis = () => { paused = document.hidden; last = performance.now(); if (paused) { ptrs.clear(); keys.l = keys.r = false; sync(); } };
  document.addEventListener("visibilitychange", onVis);

  onScore(0);
  draw();
  raf = requestAnimationFrame(loop);
  return {
    destroy() {
      over = true; cancelAnimationFrame(raf);
      removeEventListener("keydown", kd); removeEventListener("keyup", ku);
      document.removeEventListener("visibilitychange", onVis);
    },
    _state: () => ({ pet, plats, maxH, got, over }), // 給測試用
  };
}
