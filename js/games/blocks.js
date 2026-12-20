// ============================================================
//  方塊堆堆樂：落下方塊、排滿一整排就消掉
//  操作：下方按鈕 / 鍵盤方向鍵 / 在畫面上滑動（左右移動、下滑直接落下、點一下旋轉）
//  金幣：每消 1 排 = 1 金幣（一局最多 20）
// ============================================================
import { sfx } from "../sfx.js";

const COLS = 10, ROWS = 20;
const COLORS = ["#ff8fb1", "#ffd84d", "#7cdc8c", "#6fc3ff", "#c79bff", "#ffab6b", "#ff5d73"];
const SHAPES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
];
const LINE_SCORE = [0, 100, 300, 500, 800];

export const info = {
  id: "blocks",
  name: "方塊堆堆樂",
  desc: "轉動落下的方塊，排滿一整排就會消掉。每消 1 排賺 1 金幣。",
  maxCoins: 20,
};

export function start(root, { onScore, onEnd }) {
  root.innerHTML = `
    <div class="bk-wrap">
      <canvas class="bk-board"></canvas>
      <div class="bk-side">
        <div class="bk-label">下一個</div>
        <canvas class="bk-next" width="48" height="48"></canvas>
        <div class="bk-label">消除</div><b class="bk-lines">0</b>
        <div class="bk-label">等級</div><b class="bk-level">1</b>
        <button class="ab ab-yellow bk-pause"><span>暫停</span></button>
      </div>
    </div>
    <div class="arcade-deck bk-pad">
      <button class="ab ab-blue rb rb-left" data-k="left" aria-label="左"><span>◀</span></button>
      <button class="ab ab-blue rb rb-right" data-k="right" aria-label="右"><span>▶</span></button>
      <button class="ab ab-yellow rb rb-rot" data-k="rot" aria-label="旋轉"><span><i class="ic ic-rot"></i></span></button>
      <button class="ab ab-blue rb rb-down" data-k="down" aria-label="往下（點兩下直接到底）"><span>▼</span></button>
    </div>`;
  const board = root.querySelector(".bk-board"), ctx = board.getContext("2d");
  const nextCv = root.querySelector(".bk-next"), nctx = nextCv.getContext("2d");

  // 依可用空間決定格子大小
  const avail = root.getBoundingClientRect();
  const padH = root.querySelector(".bk-pad").getBoundingClientRect().height;
  const cell = Math.max(12, Math.floor(Math.min((avail.width - 110) / COLS, (avail.height - padH - 34) / ROWS)));
  // 用螢幕的實際像素來畫，方塊邊緣才會銳利
  const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
  board.width = COLS * cell * dpr; board.height = ROWS * cell * dpr;
  board.style.width = COLS * cell + "px"; board.style.height = ROWS * cell + "px";
  ctx.scale(dpr, dpr);
  nextCv.width = nextCv.height = 48 * dpr; nextCv.style.width = nextCv.style.height = "48px";
  nctx.scale(dpr, dpr);

  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(-1));
  let piece, next = randPiece(), score = 0, lines = 0, level = 1;
  let dropTimer = 0, last = performance.now(), raf = 0, over = false, paused = false;

  function randPiece() {
    const t = Math.floor(Math.random() * SHAPES.length);
    return { t, m: SHAPES[t].map((r) => [...r]) };
  }
  function spawn() {
    piece = { ...next, x: Math.floor((COLS - next.m[0].length) / 2), y: 0 };
    next = randPiece();
    drawNext();
    if (collide(piece.m, piece.x, piece.y)) gameOver();
  }
  function collide(m, px, py) {
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[y].length; x++) {
      if (!m[y][x]) continue;
      const gx = px + x, gy = py + y;
      if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
      if (gy >= 0 && grid[gy][gx] >= 0) return true;
    }
    return false;
  }
  const rotate = (m) => m[0].map((_, i) => m.map((r) => r[i]).reverse());

  function move(dx) { if (!collide(piece.m, piece.x + dx, piece.y)) { piece.x += dx; sfx("move"); } draw(); }
  function turn() {
    const r = rotate(piece.m);
    for (const k of [0, -1, 1, -2, 2]) if (!collide(r, piece.x + k, piece.y)) { piece.m = r; piece.x += k; sfx("rotate"); break; }
    draw();
  }
  function soft() {
    if (!collide(piece.m, piece.x, piece.y + 1)) { piece.y++; score += 1; } else lock();
    dropTimer = 0; draw();
  }
  function hard() {
    let n = 0;
    while (!collide(piece.m, piece.x, piece.y + 1)) { piece.y++; n++; }
    score += n * 2;
    sfx("drop");
    lock(); draw();
  }
  function lock() {
    piece.m.forEach((r, y) => r.forEach((v, x) => { if (v && piece.y + y >= 0) grid[piece.y + y][piece.x + x] = piece.t; }));
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (grid[y].every((c) => c >= 0)) { grid.splice(y, 1); grid.unshift(Array(COLS).fill(-1)); cleared++; y++; }
    }
    if (cleared) {
      lines += cleared;
      score += LINE_SCORE[cleared] * level;
      level = 1 + Math.floor(lines / 10);
      root.querySelector(".bk-lines").textContent = lines;
      root.querySelector(".bk-level").textContent = level;
      flash = 6;
      sfx("line");
    }
    onScore(score);
    if (!over) spawn();
  }
  let flash = 0;

  function gameOver() {
    over = true;
    cancelAnimationFrame(raf);
    draw();
    onEnd({ score, coins: Math.min(info.maxCoins, lines), text: `消了 ${lines} 排，得到 ${score} 分` });
  }

  // 一格方塊：外框 + 亮邊 + 暗邊（像素風的立體感）
  function drawCell(c, x, y, size, col, ghost = false) {
    const px = x * size, py = y * size, b = Math.max(2, Math.round(size / 6));
    if (ghost) {
      c.fillStyle = col;
      c.fillRect(px + 2, py + 2, size - 4, 2); c.fillRect(px + 2, py + size - 4, size - 4, 2);
      c.fillRect(px + 2, py + 2, 2, size - 4); c.fillRect(px + size - 4, py + 2, 2, size - 4);
      return;
    }
    c.fillStyle = "#0b0816"; c.fillRect(px, py, size, size);
    c.fillStyle = col; c.fillRect(px + 1, py + 1, size - 2, size - 2);
    c.fillStyle = "#ffffff66"; c.fillRect(px + 1, py + 1, size - 2, b); c.fillRect(px + 1, py + 1, b, size - 2);
    c.fillStyle = "#00000040"; c.fillRect(px + 1, py + size - 1 - b, size - 2, b); c.fillRect(px + size - 1 - b, py + 1, b, size - 2);
  }
  function draw() {
    const bw = COLS * cell, bh = ROWS * cell;
    ctx.fillStyle = flash > 0 ? "#3a2f63" : "#1b1633";
    ctx.fillRect(0, 0, bw, bh);
    ctx.fillStyle = "#ffffff08";
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if ((x + y) % 2) ctx.fillRect(x * cell, y * cell, cell, cell);
    grid.forEach((r, y) => r.forEach((t, x) => { if (t >= 0) drawCell(ctx, x, y, cell, COLORS[t]); }));
    if (piece && !over) {
      let gy = piece.y;
      while (!collide(piece.m, piece.x, gy + 1)) gy++;
      piece.m.forEach((r, y) => r.forEach((v, x) => { if (v) drawCell(ctx, piece.x + x, gy + y, cell, COLORS[piece.t] + "88", true); }));
      piece.m.forEach((r, y) => r.forEach((v, x) => { if (v && piece.y + y >= 0) drawCell(ctx, piece.x + x, piece.y + y, cell, COLORS[piece.t]); }));
    }
    if (paused) {
      ctx.fillStyle = "#000000aa"; ctx.fillRect(0, 0, bw, bh);
      ctx.fillStyle = "#ffd84d"; ctx.font = `${cell}px DotGothic16, monospace`; ctx.textAlign = "center";
      ctx.fillText("暫停中", bw / 2, bh / 2);
    }
  }
  function drawNext() {
    nctx.clearRect(0, 0, 48, 48);
    const m = next.m, s = 11;
    const ox = (48 - m[0].length * s) / 2, oy = (48 - m.length * s) / 2;
    nctx.save(); nctx.translate(ox, oy);
    m.forEach((r, y) => r.forEach((v, x) => { if (v) drawCell(nctx, x, y, s, COLORS[next.t]); }));
    nctx.restore();
  }

  function loop(t) {
    const dt = t - last; last = t;
    if (!paused && !over) {
      dropTimer += dt;
      if (flash > 0) flash--;
      const speed = Math.max(90, 800 - (level - 1) * 75);
      if (dropTimer > speed) { dropTimer = 0; if (!collide(piece.m, piece.x, piece.y + 1)) piece.y++; else lock(); }
      draw();
    }
    if (!over) raf = requestAnimationFrame(loop);
  }

  // ----- 操作 -----
  const act = { left: () => move(-1), right: () => move(1), rot: turn, down: soft, drop: hard };
  const doAct = (k) => { if (!over && !paused) act[k](); };
  let repeat = null, lastDownTap = 0;
  root.querySelectorAll(".bk-pad .ab").forEach((b) => {
    const k = b.dataset.k;
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      // ▼ 點兩下 = 直接到底；點一下或按住 = 加速往下
      if (k === "down") {
        const now = Date.now();
        if (now - lastDownTap < 300) { lastDownTap = 0; clearInterval(repeat); doAct("drop"); return; }
        lastDownTap = now;
      }
      doAct(k);
      if (k === "left" || k === "right" || k === "down") {
        clearInterval(repeat);
        const startAt = Date.now();
        repeat = setInterval(() => { if (Date.now() - startAt > 180) doAct(k); }, 60);
      }
    });
  });
  const stopRepeat = () => clearInterval(repeat);
  addEventListener("pointerup", stopRepeat);
  addEventListener("pointercancel", stopRepeat);

  const pauseBtn = root.querySelector(".bk-pause");
  const setPause = (p) => { if (over) return; paused = p; pauseBtn.textContent = p ? "繼續" : "暫停"; draw(); };
  pauseBtn.onclick = () => setPause(!paused);
  const onVis = () => { if (document.hidden) setPause(true); };
  document.addEventListener("visibilitychange", onVis);

  // 在方塊區滑動：左右移動、往下快速滑 = 直接落下、點一下 = 旋轉
  let sx = 0, sy = 0, st = 0, movedCols = 0;
  board.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; st = Date.now(); movedCols = 0; board.setPointerCapture(e.pointerId); });
  board.addEventListener("pointermove", (e) => {
    if (!st) return;
    const cols = Math.trunc((e.clientX - sx) / (cell * 0.9));
    while (movedCols < cols) { doAct("right"); movedCols++; }
    while (movedCols > cols) { doAct("left"); movedCols--; }
  });
  board.addEventListener("pointerup", (e) => {
    const dx = e.clientX - sx, dy = e.clientY - sy, dt = Date.now() - st;
    st = 0;
    if (dy > cell * 3 && dy > Math.abs(dx) && dt < 400) doAct("drop");
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && dt < 300) doAct("rot");
  });

  const onKey = (e) => {
    const map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "rot", ArrowDown: "down", " ": "drop" };
    if (map[e.key]) { e.preventDefault(); doAct(map[e.key]); }
    if (e.key === "p") setPause(!paused);
  };
  addEventListener("keydown", onKey);

  spawn();
  onScore(0);
  raf = requestAnimationFrame(loop);

  return {
    destroy() {
      over = true;
      cancelAnimationFrame(raf);
      clearInterval(repeat);
      removeEventListener("keydown", onKey);
      removeEventListener("pointerup", stopRepeat);
      removeEventListener("pointercancel", stopRepeat);
      document.removeEventListener("visibilitychange", onVis);
    },
  };
}
