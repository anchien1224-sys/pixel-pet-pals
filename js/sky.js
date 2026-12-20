// ============================================================
//  房間窗外的景色：跟著手機的時間和季節變
//    清晨 5～7 點｜白天 7～16 點｜黃昏 16～18 點｜晚上 18～5 點
//    冬天（12～2 月）下雪｜春天（3～4 月）飄櫻花｜秋天（9～11 月）落葉
// ============================================================

const W = 24, H = 20; // 窗戶是 24×20 格

export function skyPhase(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 7) return "dawn";
  if (h >= 7 && h < 16) return "day";
  if (h >= 16 && h < 18) return "dusk";
  return "night";
}

export function skySeason(d = new Date()) {
  const m = d.getMonth() + 1;
  if (m === 12 || m <= 2) return "winter";
  if (m <= 4) return "spring";
  if (m >= 9 && m <= 11) return "autumn";
  return "summer";
}

// 天空的顏色：由上往下三段
const SKY = {
  dawn: ["#5a4a8a", "#c77a9a", "#ffb48a"],
  day: ["#4a9be0", "#6fb6f0", "#a9dcff"],
  dusk: ["#4a3a7a", "#c75a6a", "#ff9a4a"],
  night: ["#0d1230", "#141a40", "#1d2450"],
};
const HILL = { winter: "#e8eef8", spring: "#7cc36e", summer: "#3f8a45", autumn: "#c8843b" };
const HILL_NIGHT = { winter: "#8a93b0", spring: "#2f5a3a", summer: "#244a2c", autumn: "#5a3f2a" };
const FALL = { winter: ["#ffffff", "#e8eef8"], spring: ["#ffc4d6", "#ff8fb1"], autumn: ["#e8935f", "#c8643b", "#ffd84d"] };

// 每個窗戶一組：落下的雪 / 花瓣 / 葉子、雲、星星
export function startSky(canvas, { now = () => new Date(), extra = () => null } = {}) {
  const ctx = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;
  let t = 0, timer = 0;
  const flakes = Array.from({ length: 9 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.25 + Math.random() * 0.35, c: Math.random() }));
  const stars = Array.from({ length: 10 }, () => ({ x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * 11), p: Math.random() * 6 }));
  const clouds = [{ x: 3, y: 4, w: 6 }, { x: 15, y: 7, w: 5 }];
  let sparks = []; // 煙火

  const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1); };
  const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

  function draw() {
    const d = now(), phase = skyPhase(d), season = skySeason(d), ex = extra();
    const sky = SKY[phase];
    rect(0, 0, W, 7, sky[0]); rect(0, 7, W, 6, sky[1]); rect(0, 13, W, H - 13, sky[2]);

    if (phase === "night") {
      stars.forEach((s) => { if ((t + s.p) % 6 > 1) px(s.x, s.y, (t + s.p) % 6 > 4 ? "#ffffff" : "#c9c4e8"); });
      if (ex === "bigmoon") {
        // 中秋的大圓月
        const M = "#fff3a8";
        rect(16, 1, 4, 1, M); rect(15, 2, 6, 5, M); rect(14, 3, 8, 3, M); rect(16, 7, 4, 1, M);
        px(17, 3, "#f0d880"); px(19, 5, "#f0d880"); px(18, 4, "#f0d880");
      } else {
        // 月牙
        rect(17, 2, 3, 4, "#fff3a8"); rect(16, 3, 1, 2, "#fff3a8"); rect(20, 3, 1, 2, "#fff3a8");
        rect(18, 2, 2, 2, "#141a40"); px(20, 3, "#141a40");
      }
      if (ex === "fireworks") {
        if (Math.random() < 0.12) {
          const cx = 3 + Math.random() * 18, cy = 2 + Math.random() * 6, c = ["#ff5d73", "#ffd84d", "#6fc3ff", "#7cdc8c", "#ff8fb1"][Math.floor(Math.random() * 5)];
          for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; sparks.push({ x: cx, y: cy, vx: Math.cos(a) * 0.55, vy: Math.sin(a) * 0.55, life: 7, c }); }
        }
        sparks = sparks.filter((k) => k.life-- > 0);
        sparks.forEach((k) => { k.x += k.vx; k.y += k.vy; k.vy += 0.04; px(k.x, k.y, k.life > 2 ? k.c : "#fff6e6"); });
      }
    } else {
      // 太陽：白天在高處，清晨 / 黃昏在低處
      const sy = phase === "day" ? 2 : 10, sx = phase === "dawn" ? 4 : 16;
      const sun = phase === "day" ? "#ffd84d" : "#ffb04a";
      rect(sx, sy, 4, 4, sun); rect(sx + 1, sy - 1, 2, 1, sun); rect(sx + 1, sy + 4, 2, 1, sun);
      rect(sx - 1, sy + 1, 1, 2, sun); rect(sx + 4, sy + 1, 1, 2, sun);
      if (phase === "day") {
        clouds.forEach((c) => {
          const x = ((c.x + t * 0.04) % (W + c.w)) - c.w;
          rect(x, c.y, c.w, 2, "#ffffff"); rect(x + 1, c.y - 1, c.w - 3, 1, "#ffffff");
        });
      }
    }

    // 遠方的小山（顏色跟著季節）
    const hill = phase === "night" ? HILL_NIGHT[season] : HILL[season];
    for (let x = 0; x < W; x++) {
      const h = 2 + Math.round(1.5 + Math.sin(x * 0.45) * 1.2 + Math.sin(x * 0.17 + 1) * 1.1);
      rect(x, H - h, 1, h, hill);
    }
    if (season === "summer" && phase !== "night") { px(5, H - 5, "#ffd84d"); px(13, H - 4, "#ff8fb1"); px(20, H - 5, "#ffffff"); }

    // 下雪 / 櫻花 / 落葉
    const fall = FALL[season];
    if (fall) {
      flakes.forEach((f) => {
        f.y += f.s; f.x += Math.sin((t + f.c * 10) * 0.3) * 0.15 + (season === "winter" ? 0 : 0.12);
        if (f.y >= H) { f.y = -1; f.x = Math.random() * W; }
        if (f.x >= W) f.x -= W;
        px(f.x, f.y, fall[Math.floor(f.c * fall.length)]);
      });
    }
    // 窗框的十字
    rect(11, 0, 2, H, "#c7b18a"); rect(0, 9, W, 2, "#c7b18a");
    t++;
  }

  const tick = () => { if (!document.hidden && canvas.offsetParent) draw(); };
  draw();
  timer = setInterval(tick, 160);
  return { draw, stop: () => clearInterval(timer) };
}
