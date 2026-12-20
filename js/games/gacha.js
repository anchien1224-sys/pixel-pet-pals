// ============================================================
//  扭蛋機：投 50 金幣，轉三下旋鈕，掉出一顆扭蛋，點開看看是什麼！
//  普通 60%（一般家具）、稀有 30%、超稀有 10%（金色扭蛋）
// ============================================================
import { rollGacha, GACHA_COST, RARITY } from "../game.js";

export const info = {
  id: "gacha",
  name: "扭蛋機",
  desc: `投 ${GACHA_COST} 金幣轉一顆扭蛋！會開出家具，還有只有扭蛋才有的稀有家具和壁紙。`,
  machine: true,
  cost: GACHA_COST,
};

const W = 150, H = 190, TURNS = 3;
const GX = 75, GY = 60, GR = 46;             // 透明球
const KX = 75, KY = 132;                     // 旋鈕
const TRAY = { x: 54, y: 160, w: 42, h: 18 }; // 出口
const COLORS = ["#ff8fb1", "#6fc3ff", "#7cdc8c", "#ff9a3c", "#c79bff", "#ff5d73"];
const CAP = { common: null, rare: "#c79bff", super: "#ffd84d" };

export function start(root, ctx) {
  const { pay, win, petCanvas } = ctx;
  root.innerHTML = `
    <div class="cw-wrap"><canvas class="hp-canvas gc-canvas"></canvas></div>
    <div class="cw-bottom">
      <div class="cw-pet"><div class="bubble cw-bubble"></div></div>
      <div class="cw-ctrl gc-ctrl"><button class="btn primary cw-go"></button></div>
      <p class="tiny center gc-rate">普通 60%・稀有 30%・<b style="color:${RARITY.super.color}">超稀有 10%</b></p>
    </div>`;
  const $ = (s) => root.querySelector(s);
  $(".cw-pet").prepend(petCanvas);
  const cv = $("canvas"), g = cv.getContext("2d");
  cv.width = W; cv.height = H;
  const fit = () => {
    const r = $(".cw-wrap").getBoundingClientRect();
    const px = Math.max(1, Math.min(r.width / W, r.height / H));
    cv.style.width = W * px + "px"; cv.style.height = H * px + "px";
  };
  fit();
  addEventListener("resize", fit);

  // 球裡面的扭蛋
  // 球裡面的扭蛋：從底部一排一排往上堆
  const caps = [];
  for (let row = 0, y = GY + GR - 11; row < 4; row++, y -= 12) {
    const half = Math.sqrt(GR * GR - (y - GY) ** 2) - 9;
    for (let x = GX - half + (row % 2) * 6; x <= GX + half; x += 14) {
      const i = caps.length;
      caps.push({ x: x + (Math.random() - 0.5) * 3, y: y + (Math.random() - 0.5) * 3, c: COLORS[(i * 7 + row) % COLORS.length], c2: i % 5 === 0 ? "#ffd84d" : "#fff6e6", jx: 0, jy: 0 });
    }
  }

  let state = "idle", turns = 0, angle = 0, targetAngle = 0, prize = null, cap = null, coin = null;
  let t = 0, raf = 0, last = performance.now(), dead = false, shake = 0, burst = [], openT = 0;

  const say = (s) => ($(".cw-bubble").textContent = s);
  const btn = $(".cw-go");
  function setButton() {
    btn.disabled = !["idle", "turn", "ready"].includes(state) || (state === "turn" && angle !== targetAngle);
    btn.textContent = state === "idle" ? `投幣 ${GACHA_COST}` : state === "turn" ? `轉！（${turns}/${TURNS}）` : state === "ready" ? "打開扭蛋！" : "…";
  }
  say(`投 ${GACHA_COST} 金幣轉一顆！`);
  setButton();

  async function act() {
    if (state === "idle") {
      state = "paying"; setButton();
      const ok = await pay().catch(() => false);
      if (dead) return;
      if (!ok) { state = "idle"; setButton(); return; }
      prize = rollGacha();
      coin = { y: 0 };
      state = "coin"; turns = 0; setButton();
      say("叮！");
    } else if (state === "turn" && angle === targetAngle) {
      turns++; targetAngle += Math.PI * 2 / 3; shake = 0.5;
      say(["喀啦…", "喀啦喀啦…", "要出來了！"][turns - 1] || "喀啦…");
      setButton();
    } else if (state === "ready") {
      state = "open"; openT = 0; setButton();
      const col = prize.rarity === "super" ? ["#ffd84d", "#fff6e6", "#ff9a3c"] : prize.rarity === "rare" ? ["#c79bff", "#6fc3ff", "#fff6e6"] : ["#fff6e6", cap.c];
      const n = prize.rarity === "super" ? 50 : prize.rarity === "rare" ? 32 : 18;
      burst = Array.from({ length: n }, () => {
        const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 70;
        return { x: cap.x, y: cap.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, c: col[Math.floor(Math.random() * col.length)], life: 0.8 + Math.random() * 0.6 };
      });
    }
  }

  function step(dt) {
    t += dt;
    shake = Math.max(0, shake - dt);
    for (const c of caps) { c.jx = shake ? (Math.random() - 0.5) * 3 : 0; c.jy = shake ? (Math.random() - 0.5) * 3 : 0; }
    if (state === "coin") {
      coin.y += dt * 2.5;
      if (coin.y >= 1) { coin = null; state = "turn"; say("轉動旋鈕！（按按鈕或點旋鈕）"); setButton(); }
    }
    if (angle !== targetAngle) {
      angle = Math.min(targetAngle, angle + dt * 5);
      if (angle === targetAngle) {
        if (turns >= TURNS) {
          state = "drop";
          cap = { x: GX + (Math.random() - 0.5) * 10, y: GY + GR - 4, vy: 0, bounce: 0, c: COLORS[Math.floor(Math.random() * COLORS.length)] };
          if (CAP[prize.rarity]) cap.c = CAP[prize.rarity];
        }
        setButton();
      }
    }
    if (state === "drop") {
      cap.vy += 420 * dt; cap.y += cap.vy * dt;
      const floor = TRAY.y + TRAY.h - 8;
      if (cap.x < TRAY.x + TRAY.w / 2) cap.x += dt * 20;
      if (cap.y >= floor) {
        cap.y = floor;
        if (cap.vy > 60 && cap.bounce < 3) { cap.vy *= -0.45; cap.bounce++; }
        else {
          cap.vy = 0; state = "ready"; setButton();
          say(prize.rarity === "super" ? "金、金色的扭蛋！！" : prize.rarity === "rare" ? "紫色的！好像不錯喔！" : "掉出來了！點開看看～");
        }
      }
    }
    if (state === "open") {
      openT += dt;
      for (const b of burst) { b.vy += 120 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
      if (openT > 0.9) {
        state = "done"; setButton();
        say(prize.rarity === "super" ? "超稀有！！太幸運了！" : prize.rarity === "rare" ? "是稀有的耶！" : "好耶～");
        win(prize).finally(() => {
          if (dead) return;
          cap = null; prize = null; burst = []; state = "idle"; setButton();
          say("要再轉一次嗎？");
        });
      }
    }
  }

  // ---------- 畫面 ----------
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const circle = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2); g.fill(); };
  function drawCap(x, y, r, c, c2, open = 0) {
    circle(x, y, r + 1, "#1a1423");
    g.save(); g.beginPath(); g.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2); g.clip();
    px(x - r, y - r - open * 10, r * 2, r, c);
    px(x - r, y, r * 2, r, c2);
    px(x - r, y - 1, r * 2, 1, "#1a1423");
    px(x - r / 2, y - r * 0.7 - open * 10, 2, 2, "#ffffffaa");
    g.restore();
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    // 底座
    px(30, 100, 90, 84, "#1a1423");
    px(32, 102, 86, 80, "#ff5d73");
    px(32, 102, 86, 2, "#ff9aa8"); px(116, 102, 2, 80, "#c23a52");
    // 頂蓋 + 透明球
    circle(GX, GY, GR + 2, "#1a1423");
    circle(GX, GY, GR, "#2c2654");
    for (const c of caps) drawCap(c.x + c.jx, c.y + c.jy, 7, c.c, c.c2);
    g.fillStyle = "#ffffff18"; g.beginPath(); g.arc(GX, GY, GR, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffffff55"; g.beginPath(); g.arc(GX - 20, GY - 22, 7, 0, Math.PI * 2); g.fill();
    px(GX - 30, GY + GR - 6, 60, 10, "#1a1423"); px(GX - 28, GY + GR - 4, 56, 6, "#d9577f");
    px(GX - 10, 6, 20, 8, "#1a1423"); px(GX - 8, 8, 16, 4, "#ffd84d");
    // 招牌
    px(38, 106, 74, 12, "#1a1423");
    g.fillStyle = "#ffd84d"; g.font = "8px DotGothic16, monospace"; g.textAlign = "center"; g.textBaseline = "top";
    g.fillText("50 元 扭 蛋", GX, 108);
    // 投幣口
    px(100, 124, 12, 20, "#1a1423"); px(105, 127, 2, 14, "#5b606b");
    g.fillStyle = "#fff6e6"; g.font = "7px DotGothic16, monospace"; g.fillText("50", 106, 146);
    if (coin) { const cy = 110 + coin.y * 22; circle(106, cy, 5, "#1a1423"); circle(106, cy, 4, "#ffd84d"); px(105, cy - 2, 1, 3, "#e0a82e"); }
    // 旋鈕
    circle(KX, KY, 15, "#1a1423"); circle(KX, KY, 13, "#fff6e6"); circle(KX, KY, 10, "#d8d2e6");
    g.save(); g.translate(KX, KY); g.rotate(angle);
    px(-12, -3, 24, 6, "#1a1423"); px(-11, -2, 22, 4, "#ffd84d"); px(-11, -2, 22, 1, "#fff3a8");
    g.restore();
    if (state === "turn" && angle === targetAngle && Math.floor(t * 2) % 2) {
      g.fillStyle = "#fff6e6"; g.font = "8px DotGothic16, monospace"; g.fillText("轉！", KX + 26, KY - 4);
    }
    // 出口
    px(TRAY.x - 2, TRAY.y - 2, TRAY.w + 4, TRAY.h + 4, "#1a1423");
    px(TRAY.x, TRAY.y, TRAY.w, TRAY.h, "#0b0816");
    if (cap) {
      const glow = prize?.rarity === "super" && state !== "open";
      if (glow) { g.fillStyle = `rgba(255,216,77,${0.25 + 0.2 * Math.sin(t * 8)})`; g.beginPath(); g.arc(cap.x, cap.y, 14, 0, Math.PI * 2); g.fill(); }
      const shakeX = state === "ready" ? Math.round(Math.sin(t * 20) * (Math.floor(t * 1.5) % 2)) : 0;
      if (state !== "open" || openT < 0.6) drawCap(cap.x + shakeX, cap.y, 8, cap.c, "#fff6e6", state === "open" ? Math.min(1, openT * 3) : 0);
    }
    px(TRAY.x - 2, TRAY.y - 2, TRAY.w + 4, 3, "#1a1423");
    // 光芒
    if (state === "open") {
      if (prize.rarity !== "common") {
        g.save(); g.translate(cap.x, cap.y); g.rotate(t * 2);
        g.fillStyle = prize.rarity === "super" ? "#ffd84d66" : "#c79bff55";
        for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(0, -2, 60 * Math.min(1, openT * 2), 4); }
        g.restore();
      }
      for (const b of burst) if (b.life > 0) px(b.x, b.y, 2, 2, b.c);
    }
  }

  function loop(now) {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt); draw();
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  btn.onclick = act;
  // 直接點旋鈕 / 扭蛋也可以
  cv.addEventListener("pointerdown", (e) => {
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    if (state === "turn" && Math.hypot(x - KX, y - KY) < 22) act();
    else if (state === "ready" && cap && Math.hypot(x - cap.x, y - cap.y) < 18) act();
    else if (state === "idle" && x > 94 && x < 118 && y > 118 && y < 150) act();
  });
  const onKey = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!btn.disabled) act(); } };
  addEventListener("keydown", onKey);

  return {
    busy: () => !["idle", "done"].includes(state),
    leaveText: "扭蛋還沒打開！現在離開，這次投的金幣不會退喔。",
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener("keydown", onKey); removeEventListener("resize", fit); },
    _debug: () => ({ state, prize }),
  };
}
