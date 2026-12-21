// ============================================================
//  扭蛋機：投 50 金幣，轉三下旋鈕，掉出一顆扭蛋，點開看看是什麼！
//  普通 60%（一般家具、派對帽）、稀有 30%、超稀有 10%（金色扭蛋）
// ============================================================
import { rollGacha, GACHA_COST, RARITY } from "../game.js";
import { pixelCanvas } from "./pixel.js";
import { sfx } from "../sfx.js";

export const info = {
  id: "gacha",
  name: "扭蛋機",
  desc: `投 ${GACHA_COST} 金幣轉一顆扭蛋！會開出家具，還有只有扭蛋才有的稀有家具、壁紙和寵物服裝。`,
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
    <div class="cw-wrap arcade-screen"><canvas class="gc-canvas"></canvas></div>
    <div class="cw-bottom">
      <div class="cw-pet"><div class="bubble cw-bubble"></div></div>
      <div class="arcade-deck one">
        <button class="ab ab-yellow ab-big cw-go"><span></span></button>
      </div>
      <p class="tiny center gc-rate">普通 60%・<b style="color:${RARITY.rare.color}">稀有 30%</b>・<b style="color:${RARITY.super.color}">超稀有 10%</b></p>
    </div>`;
  const $ = (s) => root.querySelector(s);
  $(".cw-pet").prepend(petCanvas);
  const cv = $("canvas");
  const P = pixelCanvas(cv, $(".cw-wrap"), W, H);
  const fit = () => P.fit();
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
    btn.firstChild.textContent = state === "idle" ? `投幣 ${GACHA_COST}` : state === "turn" ? `轉！（${turns}/${TURNS}）` : state === "ready" ? "打開扭蛋！" : "…";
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
      sfx("coin");
      say("叮！");
    } else if (state === "turn" && angle === targetAngle) {
      turns++; targetAngle += Math.PI * 2 / 3; shake = 0.5;
      sfx("whirr");
      say(["喀啦…", "喀啦喀啦…", "要出來了！"][turns - 1] || "喀啦…");
      setButton();
    } else if (state === "ready") {
      state = "open"; openT = 0; setButton();
      sfx("pop");
      const col = prize.rarity === "super" ? ["#ffd84d", "#fff6e6", "#ff9a3c"] : prize.rarity === "rare" ? ["#c79bff", "#6fc3ff", "#fff6e6"] : ["#fff6e6", cap.c];
      const n = prize.rarity === "super" ? 50 : prize.rarity === "rare" ? 32 : 18;
      burst = Array.from({ length: n }, () => {
        const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 70;
        return { x: cap.x, y: cap.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, c: col[Math.floor(Math.random() * col.length)], life: 0.8 + Math.random() * 0.6, star: Math.random() < 0.3 };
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
          // 扭蛋在機器裡面滾下來（看不到），從出口上緣掉進來
          cap = { x: TRAY.x + TRAY.w / 2 - 6 + Math.random() * 4, y: TRAY.y - 10, vy: 60, bounce: 0, c: COLORS[Math.floor(Math.random() * COLORS.length)] };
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
        if (cap.vy > 60 && cap.bounce < 3) { cap.vy *= -0.45; cap.bounce++; sfx("place"); }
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

  // ---------- 畫面（全部用像素格子畫）----------
  const K = "#1a1423";
  const back = P.layer((L) => {
    // 背景：遊樂場的牆
    L.rect(0, 0, W, H, "#16122a");
    L.dither(0, 0, W, H, "#1d1838");
    for (let i = 0; i < 18; i++) { const x = (i * 37) % W, y = (i * 53) % 96; L.rect(x, y, 1, 1, i % 3 ? "#3a3370" : "#ffd84d"); }
    L.rect(0, H - 8, W, 8, "#0b0816");
    // 底座
    L.rect(29, 99, 92, 86, K);
    L.bevel(30, 100, 90, 84, "#ff5d73", "#ff9aa8", "#c23a52", 2);
    L.dither(32, 160, 86, 22, "#e04a63");
    L.rect(30, 120, 90, 1, "#c23a52");
    // 招牌
    L.rect(38, 104, 74, 14, K); L.rect(39, 105, 72, 12, "#3a1f4f"); L.dither(39, 105, 72, 12, "#2a1640");
    // 投幣口
    L.rect(100, 124, 13, 21, K); L.bevel(101, 125, 11, 19, "#5b606b", "#d8d2e6", "#2c2654"); L.rect(105, 127, 3, 14, K);
    L.text("50", 106, 147, "#fff6e6", { align: "center", shadow: "#a3243a" });
    // 旋鈕底座
    L.disc(KX, KY, 15, K); L.disc(KX, KY, 14, "#fff6e6"); L.disc(KX, KY, 12, "#d8d2e6"); L.dither(KX - 12, KY, 24, 12, "#b8b2c8");
    L.disc(KX, KY, 12, "#d8d2e6", -12, -1);
    // 出口
    L.rect(TRAY.x - 2, TRAY.y - 2, TRAY.w + 4, TRAY.h + 4, K);
    L.rect(TRAY.x, TRAY.y, TRAY.w, TRAY.h, "#0b0816");
    L.dither(TRAY.x, TRAY.y, TRAY.w, 4, "#1a1423");
    // 透明球的底座和頂蓋
    L.rect(GX - 31, GY + GR - 7, 62, 12, K); L.bevel(GX - 30, GY + GR - 6, 60, 10, "#d9577f", "#ff8fb1", "#a33a5a");
    L.rect(GX - 11, 5, 22, 10, K); L.bevel(GX - 10, 6, 20, 8, "#ffd84d", "#fff3a8", "#e0a82e");
  });

  function capsule(x, y, r, c, c2, lift = 0) {
    P.disc(x, y, r + 1, K, -r - 1, 0);
    P.disc(x, y, r + 1, K, 0, r + 1);
    if (lift) P.disc(x, y - lift, r + 1, K, -r - 1, 0);
    P.disc(x, y - lift, r, c, -r, -1);
    P.disc(x, y, r, c2, 1, r);
    P.rect(x - r, y, 2 * r + 1, 1, K);
    P.rect(x - Math.ceil(r / 2), y - lift - r + 2, 2, 2, "#ffffffcc");
    P.rect(x + r - 3, y + r - 3, 2, 1, "#00000033");
  }

  function draw() {
    P.paste(back);
    // 透明球
    P.disc(GX, GY, GR + 2, K);
    P.disc(GX, GY, GR, "#2c2654");
    P.disc(GX, GY, GR - 2, "#25204a", 6, GR);
    for (const c of caps) capsule(c.x + c.jx, c.y + c.jy, 7, c.c, c.c2);
    P.disc(GX, GY, GR, "#ffffff10");
    // 反光
    for (let a = 200; a <= 250; a += 5) { const r = a * Math.PI / 180; P.rect(GX + Math.cos(r) * (GR - 5), GY + Math.sin(r) * (GR - 5), 2, 2, "#ffffff66"); }
    P.disc(GX - 21, GY - 21, 5, "#ffffff33"); P.disc(GX - 22, GY - 22, 2, "#ffffffaa");
    // 招牌
    const blink = Math.floor(t * 2) % 2 === 0;
    P.cjk("50元扭蛋", GX, 106, 9, "#ffd84d", "#ff5d73");
    if (coin) { const cy = 112 + coin.y * 22; P.disc(106, cy, 5, K); P.disc(106, cy, 4, "#ffd84d"); P.rect(105, cy - 2, 1, 4, "#e0a82e"); P.rect(104, cy - 3, 1, 1, "#fff3a8"); }
    // 旋鈕（一格一格轉，像素風）
    const a = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4), cs = Math.cos(a) * 11, sn = Math.sin(a) * 11;
    P.line(KX - cs, KY - sn, KX + cs, KY + sn, K, 7);
    P.line(KX - cs, KY - sn, KX + cs, KY + sn, "#ffd84d", 5);
    P.line(KX - cs, KY - sn - 1, KX + cs, KY + sn - 1, "#fff3a8", 1);
    P.disc(KX, KY, 4, K); P.disc(KX, KY, 3, "#ff5d73"); P.rect(KX - 1, KY - 2, 1, 1, "#ffc4d6");
    // 提示字
    if (state === "idle" && blink) P.text("INSERT COIN", GX, 90, "#ffd84d", { align: "center", shadow: K });
    if (state === "turn" && angle === targetAngle && blink) P.text("TURN!", KX + 34, KY - 3, "#fff6e6", { align: "center", shadow: K });
    if (state === "ready" && blink) P.text("OPEN!", GX, TRAY.y - 9, "#fff6e6", { align: "center", shadow: K });
    // 出口裡的扭蛋
    if (cap) {
      if (prize?.rarity === "super" && state === "ready") {
        const r = 12 + (Math.floor(t * 6) % 2) * 2;
        for (let i = 0; i < 16; i++) { const q = (i / 16) * Math.PI * 2; P.rect(cap.x + Math.cos(q) * r, cap.y + Math.sin(q) * r, 1, 1, "#ffd84d"); }
      }
      const shakeX = state === "ready" ? (Math.floor(t * 12) % 2 ? 1 : -1) * (Math.floor(t * 1.5) % 2) : 0;
      // 掉下來的時候只畫在出口裡面，不會蓋到機器的招牌和旋鈕
      if (state === "drop") { P.g.save(); P.g.beginPath(); P.g.rect(TRAY.x, TRAY.y, TRAY.w, TRAY.h); P.g.clip(); }
      if (state !== "open" || openT < 0.6) capsule(cap.x + shakeX, cap.y, 8, cap.c, "#fff6e6", state === "open" ? Math.round(Math.min(1, openT * 3) * 10) : 0);
      if (state === "drop") P.g.restore();
    }
    P.rect(TRAY.x - 2, TRAY.y - 2, TRAY.w + 4, 3, K);
    // 打開的光芒：8 個方向的像素虛線
    if (state === "open") {
      if (prize.rarity !== "common") {
        const col = prize.rarity === "super" ? "#ffd84d" : "#c79bff", phase = Math.floor(t * 12);
        for (let i = 0; i < 8; i++) {
          const q = (i / 8) * Math.PI * 2, len = 70 * Math.min(1, openT * 2);
          for (let d = 12, k = 0; d < len; d += 4, k++) if ((k + phase) % 3) P.rect(cap.x + Math.cos(q) * d - 1, cap.y + Math.sin(q) * d - 1, 2, 2, col);
        }
      }
      for (const b of burst) if (b.life > 0) {
        if (b.star) { P.rect(b.x - 1, b.y, 3, 1, b.c); P.rect(b.x, b.y - 1, 1, 3, b.c); } else P.rect(b.x, b.y, 2, 2, b.c);
      }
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
