// ============================================================
//  投籃機：40 秒內往上滑動投籃，投進越多分數越高
//  最後 10 秒每球 3 分；得到 10 分以後籃框會開始左右移動
//  金幣：每 3 分 = 1 金幣（一局最多 20）
// ============================================================

export const info = {
  id: "hoops",
  name: "投籃機",
  desc: "40 秒內用手指往上滑投籃，最後 10 秒每球 3 分！每 3 分賺 1 金幣。",
  maxCoins: 20,
};

const TIME = 40, G = 620, W = 160;

export function start(root, { onScore, onEnd }) {
  root.innerHTML = `<div class="hp-wrap"><canvas class="hp-canvas"></canvas><div class="hp-hint">按住籃球，往籃框方向滑出去！</div></div>`;
  const cv = root.querySelector("canvas"), ctx = cv.getContext("2d");
  const rect = root.getBoundingClientRect();
  const H = Math.round(Math.min(W * 1.9, Math.max(W * 1.3, (W * rect.height) / rect.width)));
  cv.width = W; cv.height = H;
  const px = Math.min(rect.width / W, rect.height / H);
  cv.style.width = W * px + "px"; cv.style.height = H * px + "px";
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
        onScore(score);
        netShake = 0.4;
        texts.push({ x: hx, y: rimY - 14, t: 0, s: b.touched ? `+${pts}` : `+${pts} 刷！` });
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

  function px1(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
  function drawBall(b) {
    const r = Math.max(4, Math.round(R * (1 - 0.42 * b.z)));
    const x = Math.round(b.x), y = Math.round(b.y);
    ctx.fillStyle = "#1a1423";
    ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff8a3c";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffb27a"; ctx.fillRect(x - r + 2, y - r + 2, 2, 2);
    ctx.fillStyle = "#7a3510"; ctx.fillRect(x - r, y, r * 2, 1); ctx.fillRect(x, y - r, 1, r * 2);
  }
  function draw() {
    // 背景：投籃機的機台
    ctx.fillStyle = "#1b1633"; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8) px1(0, y, W, 4, "#211a3f");
    px1(0, 0, 6, H, "#ff5d73"); px1(W - 6, 0, 6, H, "#ff5d73");
    for (let y = 4; y < H; y += 12) { px1(2, y, 2, 4, "#ffd84d"); px1(W - 4, y, 2, 4, "#ffd84d"); }
    // 地板斜坡
    ctx.fillStyle = "#2c2450"; ctx.beginPath(); ctx.moveTo(6, H); ctx.lineTo(W - 6, H); ctx.lineTo(W * 0.62, H * 0.5); ctx.lineTo(W * 0.38, H * 0.5); ctx.fill();
    // 籃板
    const bx = Math.round(hx);
    px1(bx - 26, rimY - 36, 52, 34, "#1a1423");
    px1(bx - 25, rimY - 35, 50, 32, "#f4ecff");
    px1(bx - 9, rimY - 20, 18, 14, "#ff5d73"); px1(bx - 7, rimY - 18, 14, 10, "#f4ecff");
    // 籃框後半
    px1(bx - rimW / 2, rimY - 2, rimW, 2, "#b5501f");
    // 已經到籃框深度的球（畫在籃框後面）
    balls.filter((b) => b.z >= 0.95).forEach(drawBall);
    // 籃框前半 + 網子
    px1(bx - rimW / 2 - 1, rimY, rimW + 2, 2, "#ff8a3c");
    const sway = netShake > 0 ? Math.round(Math.sin(netShake * 40)) : 0;
    for (let i = 0; i <= 5; i++) {
      const nx = bx - rimW / 2 + 2 + i * ((rimW - 4) / 5);
      for (let j = 0; j < 5; j++) px1(nx + (j % 2 ? 1 : -1) * 0.5 + sway + (nx < bx ? j * 0.6 : -j * 0.6), rimY + 2 + j * 3, 1, 2, "#f4ecff");
    }
    // 還在飛過來的球（在籃框前面）
    balls.filter((b) => b.z < 0.95).forEach(drawBall);
    if (ready && !over) drawBall({ x: startX, y: startY, z: 0 });
    // 拖曳中的瞄準線
    if (aim) {
      ctx.fillStyle = "#ffd84d";
      for (let i = 1; i <= 6; i++) px1(startX + aim.dx * 0.35 * i, startY + aim.dy * 0.35 * i, 2, 2, "#ffd84d");
    }
    // 文字
    ctx.textAlign = "center";
    ctx.font = "10px DotGothic16, monospace";
    texts.forEach((t) => { ctx.fillStyle = "#ffd84d"; ctx.fillText(t.s, t.x, t.y - t.t * 20); });
    ctx.fillStyle = timeLeft <= 10 ? "#ff5d73" : "#f4ecff";
    ctx.font = "12px DotGothic16, monospace";
    ctx.fillText(`⏱ ${Math.ceil(timeLeft)}`, W / 2, H - 4);
    if (timeLeft <= 10 && !over) { ctx.fillStyle = "#ffd84d"; ctx.font = "9px DotGothic16, monospace"; ctx.fillText("最後衝刺！每球 3 分", W / 2, 14); }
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
