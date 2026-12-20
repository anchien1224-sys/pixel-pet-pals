// ============================================================
//  投籃機：40 秒內往上滑動投籃，投進越多分數越高
//  最後 10 秒每球 3 分；得到 10 分以後籃框會開始左右移動
//  金幣：每 3 分 = 1 金幣（一局最多 20）
// ============================================================

import { pixelCanvas } from "./pixel.js";
import { sfx } from "../sfx.js";

export const info = {
  id: "hoops",
  name: "投籃機",
  desc: "40 秒內用手指往上滑投籃，最後 10 秒每球 3 分！每 3 分賺 1 金幣。",
  maxCoins: 20,
};

const TIME = 40, G = 620, W = 160;

export function start(root, { onScore, onEnd }) {
  root.innerHTML = `<div class="hp-wrap"><canvas class="hp-canvas"></canvas><div class="hp-hint">按住籃球，往籃框方向滑出去！</div></div>`;
  const cv = root.querySelector("canvas");
  const rect = root.getBoundingClientRect();
  const H = Math.round(Math.min(W * 1.9, Math.max(W * 1.3, (W * rect.height) / rect.width)));
  // 整數倍放大，球和字都不會糊
  const P = pixelCanvas(cv, root.querySelector(".hp-wrap"), W, H);
  const hint = root.querySelector(".hp-hint");

  const rimY = Math.round(H * 0.3), rimW = 30, R = 9;
  const startX = W / 2, startY = H - 26;
  let hx = W / 2, score = 0, timeLeft = TIME, over = false, raf = 0, last = performance.now(), elapsed = 0;
  let ready = true, balls = [], texts = [], netShake = 0;

  function shoot(dx, dy) {
    if (!ready || over || dy > -12) return;
    hint.style.display = "none";
    const ax = startX + dx * 2.3, ay = Math.max(-40, startY + dy * 2.3);
    const vy = -Math.sqrt(2 * G * (startY - ay));
    const tApex = -vy / G;
    balls.push({ x: startX, y: startY, vx: (ax - startX) / tApex, vy, t: 0, tApex, z: 0, touched: false, scored: false, prevY: startY });
    ready = false;
    sfx("throw");
    setTimeout(() => (ready = true), 320);
  }

  function step(dt) {
    elapsed += dt;
    timeLeft = Math.max(0, TIME - elapsed);
    if (score >= 10) hx = W / 2 + Math.sin(elapsed * 1.3) * W * 0.24;
    const L = { x: hx - rimW / 2, y: rimY }, Rr = { x: hx + rimW / 2, y: rimY };
    for (const b of balls) {
      b.t += dt;
      b.prevY = b.y;
      b.vy += G * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      const wasZ = b.z;
      b.z = Math.min(1, b.t / b.tApex);
      const r = R * (1 - 0.42 * b.z);
      if (b.z < 0.95) continue;
      // 打到籃板：在最高點時剛好在籃板範圍內 → 水平速度被吃掉，往下掉
      if (wasZ < 1 && b.z >= 1 && Math.abs(b.x - hx) < 26 && b.y > rimY - 34 && b.y < rimY) { b.vx *= 0.25; b.touched = true; }
      // 籃框兩端
      for (const e of [L, Rr]) {
        const dx = b.x - e.x, dy = b.y - e.y, d = Math.hypot(dx, dy);
        if (d < r + 1.5 && d > 0) {
          const nx = dx / d, ny = dy / d, dot = b.vx * nx + b.vy * ny;
          if (dot < 0) { b.vx = (b.vx - 2 * dot * nx) * 0.6; b.vy = (b.vy - 2 * dot * ny) * 0.6; }
          b.x = e.x + nx * (r + 1.6); b.y = e.y + ny * (r + 1.6);
          b.touched = true;
        }
      }
      // 進球：往下掉、穿過籃框那條線、在兩端之間
      if (!b.scored && b.vy > 0 && b.prevY < rimY && b.y >= rimY && b.x > L.x + 1 && b.x < Rr.x - 1) {
        b.scored = true;
        const pts = timeLeft <= 10 ? 3 : 2;
        score += pts;
        sfx("score");
        onScore(score);
        netShake = 0.4;
        texts.push({ x: hx, y: rimY - 14, t: 0, s: `+${pts}`, swish: !b.touched });
      }
    }
    balls = balls.filter((b) => b.y < H + 30 && b.t < 4);
    texts = texts.filter((t) => (t.t += dt) < 0.9);
    netShake = Math.max(0, netShake - dt);
    if (timeLeft <= 0 && !over) {
      over = true;
      draw();
      onEnd({ score, coins: Math.min(info.maxCoins, Math.floor(score / 3)), text: `40 秒投進 ${score} 分` });
    }
  }

  const K = "#1a1423";
  function drawBall(b) {
    const r = Math.max(4, Math.round(R * (1 - 0.42 * b.z)));
    const x = Math.round(b.x), y = Math.round(b.y);
    P.disc(x, y, r + 1, K);
    P.disc(x, y, r, "#ff8a3c");
    P.disc(x, y, r, "#d9662a", Math.ceil(r / 2)); // 下半部陰影
    P.rect(x - r, y, r * 2 + 1, 1, "#7a3510"); P.rect(x, y - r, 1, r * 2 + 1, "#7a3510");
    P.rect(x - Math.ceil(r / 2), y - Math.ceil(r / 2), 2, 2, "#ffd1a8");
  }
  // 不會動的機台背景先畫好
  const back = P.layer((B) => {
    B.clear("#1b1633");
    for (let y = 0; y < H; y += 8) B.rect(0, y, W, 4, "#211a3f");
    // 地板斜坡（一排一排畫成梯形）
    const top = Math.round(H * 0.5);
    for (let y = top; y < H; y++) {
      const k = (y - top) / (H - top), half = Math.round(W * 0.12 + k * (W / 2 - 6 - W * 0.12));
      B.rect(W / 2 - half, y, half * 2, 1, "#2c2450");
    }
    for (let y = top + 6; y < H; y += 10) B.dither(6, y, W - 12, 1, "#3a2f63", y);
    // 兩側的燈條
    B.rect(0, 0, 6, H, "#ff5d73"); B.rect(W - 6, 0, 6, H, "#ff5d73");
    B.rect(5, 0, 1, H, "#c23a52"); B.rect(W - 6, 0, 1, H, "#c23a52");
  });
  function draw() {
    P.paste(back);
    // 跑馬燈：每 0.25 秒輪流亮
    const blink = Math.floor(elapsed * 4) % 2;
    for (let y = 4, i = 0; y < H; y += 12, i++) {
      const on = (i + blink) % 2 === 0;
      P.rect(2, y, 2, 4, on ? "#ffd84d" : "#8a5a1a"); P.rect(W - 4, y, 2, 4, on ? "#8a5a1a" : "#ffd84d");
    }
    // 籃板
    const bx = Math.round(hx);
    P.rect(bx - 26, rimY - 36, 52, 34, K);
    P.bevel(bx - 25, rimY - 35, 50, 32, "#f4ecff", "#ffffff", "#c9bfe0");
    P.rect(bx - 9, rimY - 20, 18, 14, "#ff5d73"); P.rect(bx - 7, rimY - 18, 14, 10, "#f4ecff");
    // 籃框後半
    P.rect(bx - rimW / 2, rimY - 2, rimW, 2, "#b5501f");
    // 已經到籃框深度的球（畫在籃框後面）
    balls.filter((b) => b.z >= 0.95).forEach(drawBall);
    // 籃框前半 + 網子
    P.rect(bx - rimW / 2 - 1, rimY, rimW + 2, 2, "#ff8a3c");
    const sway = netShake > 0 ? Math.round(Math.sin(netShake * 40)) : 0;
    for (let i = 0; i <= 5; i++) {
      const nx = bx - rimW / 2 + 2 + i * ((rimW - 4) / 5);
      for (let j = 0; j < 5; j++) P.rect(nx + sway + (nx < bx ? j * 0.6 : -j * 0.6), rimY + 2 + j * 3, 1, 2, "#f4ecff");
    }
    // 還在飛過來的球（在籃框前面）
    balls.filter((b) => b.z < 0.95).forEach(drawBall);
    if (ready && !over) drawBall({ x: startX, y: startY, z: 0 });
    // 拖曳中的瞄準線
    if (aim) for (let i = 1; i <= 6; i++) P.rect(startX + aim.dx * 0.35 * i, startY + aim.dy * 0.35 * i, 2, 2, "#ffd84d");
    // 文字
    texts.forEach((t) => {
      const y = t.y - t.t * 20;
      P.text(t.s, t.x - (t.swish ? 10 : 0), y, "#ffd84d", { align: "center", shadow: K });
      if (t.swish) P.cjk("刷！", t.x + 10, y - 2, 9, "#7cdc8c", K);
    });
    const left = Math.ceil(timeLeft), hurry = timeLeft <= 10;
    P.rect(W / 2 - 20, H - 12, 40, 10, K);
    P.text("TIME " + String(left).padStart(2, "0"), W / 2, H - 9, hurry ? "#ff5d73" : "#f4ecff", { align: "center" });
    if (hurry && !over && blink) P.cjk("最後衝刺！每球 3 分", W / 2, 8, 9, "#ffd84d", K);
  }

  function loop(t) {
    const dt = Math.min(0.033, (t - last) / 1000); last = t;
    if (!paused) { step(dt); draw(); }
    if (!over) raf = requestAnimationFrame(loop);
  }

  // ----- 操作：在畫面上往上滑 -----
  let start0 = null, aim = null, paused = false;
  const toLogical = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  cv.addEventListener("pointerdown", (e) => { start0 = toLogical(e); aim = null; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => { if (!start0) return; const p = toLogical(e); aim = { dx: p.x - start0.x, dy: p.y - start0.y }; });
  cv.addEventListener("pointerup", (e) => {
    if (!start0) return;
    const p = toLogical(e);
    shoot(p.x - start0.x, p.y - start0.y);
    start0 = null; aim = null;
  });
  const onVis = () => { paused = document.hidden; last = performance.now(); };
  document.addEventListener("visibilitychange", onVis);

  onScore(0);
  raf = requestAnimationFrame(loop);
  return {
    destroy() { over = true; cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", onVis); },
    _shoot: shoot, // 給測試用
    _state: () => ({ hx, rimY, startX, startY, score }),
  };
}
