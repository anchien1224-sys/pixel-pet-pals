// ============================================================
//  夾娃娃機：投 10 金幣，左右移動爪子，按「夾！」
//  爪子對得越準越容易夾起來，夾起來以後也可能在半路滑掉
//  夾到的娃娃會直接擺進房間（金色娃娃很稀有！）
// ============================================================
import { drawFurniture, FURNI_BY_ID } from "../furniture.js";
import { rollPlush, CLAW_COST } from "../game.js";
import { pixelCanvas } from "./pixel.js";
import { sfx } from "../sfx.js";

export const info = {
  id: "claw",
  name: "夾娃娃機",
  desc: `投 ${CLAW_COST} 金幣夾一次！移到娃娃正上方再按「夾！」，夾到的娃娃會擺進房間。`,
  machine: true,
  cost: CLAW_COST,
};

const W = 150, H = 150;
const RAIL = 26, PARK = 21, FLOOR = H - 44, WALL = 37; // 出口在左邊，WALL 是出口的隔板
const BOTTOM = [45, 57, 69, 81, 93, 105, 117, 129, 140];
const TOP = [51, 63, 75, 87, 99, 111, 123, 134];
const MOVE_TIME = 15;

export function start(root, ctx) {
  const { pay, win, petCanvas } = ctx;
  root.innerHTML = `
    <div class="cw-wrap arcade-screen"><canvas class="cw-canvas"></canvas></div>
    <div class="cw-bottom">
      <div class="cw-pet"><div class="bubble cw-bubble"></div></div>
      <div class="arcade-deck">
        <button class="ab ab-blue cw-l" aria-label="往左"><span>◀</span></button>
        <button class="ab ab-red ab-big cw-go"><span></span></button>
        <button class="ab ab-blue cw-r" aria-label="往右"><span>▶</span></button>
      </div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  $(".cw-pet").prepend(petCanvas);
  const cv = $("canvas");
  const P = pixelCanvas(cv, $(".cw-wrap"), W, H);
  const fit = () => P.fit();
  addEventListener("resize", fit);

  // 娃娃的小圖先畫好
  const sprites = {};
  const sprite = (id) => {
    if (!sprites[id]) { const c = document.createElement("canvas"); drawFurniture(c, id); sprites[id] = c; }
    return sprites[id];
  };
  const size = (id) => ({ w: FURNI_BY_ID[id].rows[0].length, h: FURNI_BY_ID[id].rows.length });

  // 機台裡的娃娃：下面一整排 + 上面幾隻
  let plushes = [];
  const make = (id, x, y) => ({ id, x, y, vy: 0, falling: false });
  BOTTOM.forEach((x) => plushes.push(make(rollPlush(), x, FLOOR)));
  TOP.forEach((x) => { if (Math.random() < 0.7) plushes.push(make(rollPlush(), x, FLOOR - 9)); });
  if (!plushes.some((p) => FURNI_BY_ID[p.id].rarity === "rare") && Math.random() < 0.5) plushes[2 + Math.floor(Math.random() * 6)].id = "plush-gold";

  let state = "idle", cx = PARK, cy = RAIL + 4, grip = 0, hold = null, slipAt = -1, timer = 0;
  let dir = 0, raf = 0, last = performance.now(), t = 0, dead = false, sayUntil = 0, aligned = false, winFlash = 0;

  const say = (s, ms = 1800) => { $(".cw-bubble").textContent = s; sayUntil = performance.now() + ms; };
  const goBtn = $(".cw-go");
  function setButtons() {
    goBtn.firstChild.textContent = state === "idle" ? `投幣 ${CLAW_COST}` : state === "move" ? "夾！" : "…";
    goBtn.disabled = !(state === "idle" || state === "move");
    $(".cw-l").disabled = $(".cw-r").disabled = state !== "move";
  }
  say(plushes.some((p) => p.id === "plush-gold") ? "有金色的娃娃耶！好想要～" : `投 ${CLAW_COST} 金幣試試看！`, 4000);
  setButtons();

  // 爪子正下方最上面的娃娃
  const under = (x) => plushes.filter((p) => !p.falling && p !== hold && Math.abs(p.x - x) <= 6).sort((a, b) => a.y - b.y)[0];
  // 某個 x 位置，娃娃掉下來會停在哪裡
  const restY = (p) => {
    const below = plushes.filter((q) => q !== p && !q.falling && Math.abs(q.x - p.x) < 9);
    return below.length ? Math.min(FLOOR, Math.min(...below.map((q) => q.y - size(q.id).h + 2))) : FLOOR;
  };

  async function onGo() {
    if (state === "idle") {
      state = "paying"; setButtons();
      const ok = await pay().catch(() => false);
      if (dead) return;
      if (!ok) { state = "idle"; setButtons(); return; }
      state = "move"; timer = MOVE_TIME; setButtons();
      sfx("coin");
      say("左右移動，對準了就按「夾！」", 2500);
    } else if (state === "move") drop();
  }
  function drop() { state = "down"; dir = 0; grip = 0; setButtons(); sfx("whirr"); }

  function step(dt) {
    t += dt;
    winFlash = Math.max(0, winFlash - dt);
    if (state === "move") {
      timer -= dt;
      cx = Math.max(PARK, Math.min(W - 10, cx + dir * 42 * dt));
      const p = under(cx);
      const nowAligned = !!p && Math.abs(p.x - cx) <= 1.5 && cx > WALL;
      if (nowAligned && !aligned) say(p.id === "plush-gold" ? "金色的！就是現在！" : "就是那裡！", 1200);
      aligned = nowAligned;
      if (timer <= 0) { say("時間到！"); drop(); }
    } else if (state === "down") {
      grip = Math.max(-1, grip - dt * 3); // 爪子張開
      const p = under(cx);
      const stopAt = p ? p.y - size(p.id).h + 3 : FLOOR - 2;
      cy += 70 * dt;
      if (cy + 10 >= stopAt) { cy = stopAt - 10; state = "close"; }
    } else if (state === "close") {
      grip = Math.min(1, grip + dt * 2.6);
      if (grip >= 1) {
        const p = under(cx);
        if (p && cx > WALL) {
          const d = Math.abs(p.x - cx);
          const gold = p.id === "plush-gold" ? 0.7 : 1;
          const grab = (d <= 1.5 ? 0.8 : d <= 3 ? 0.55 : d <= 5 ? 0.3 : 0.1) * gold;
          const keep = d <= 1.5 ? 0.8 : d <= 3 ? 0.65 : 0.45;
          sfx("grab");
          if (Math.random() < grab) {
            hold = p;
            slipAt = Math.random() < keep ? -1 : Math.random(); // 0～1：上升 / 移動到哪裡會滑掉
          } else say(d > 5 ? "沒對準…" : "差一點點！");
        } else say("什麼都沒夾到…");
        state = "up";
      }
    } else if (state === "up" || state === "carry") {
      if (state === "up") { cy -= 55 * dt; if (cy <= RAIL + 4) { cy = RAIL + 4; state = "carry"; } }
      else { cx -= 60 * dt; if (cx <= PARK) { cx = PARK; state = "release"; } }
      if (hold) {
        hold.x = cx; hold.y = cy + 10 + size(hold.id).h - 3;
        const progress = state === "up" ? 0.5 * (1 - (cy - RAIL) / (FLOOR - RAIL)) : 0.5 + 0.5 * (1 - (cx - PARK) / (W - PARK));
        if (slipAt >= 0 && progress >= slipAt) {
          hold.falling = true; hold.vy = 0; hold = null; slipAt = -1;
          sfx("fail");
          grip = 0.3;
          say(["啊！掉下去了…", "好可惜！", "滑掉了…"][Math.floor(Math.random() * 3)]);
        }
      }
    } else if (state === "release") {
      grip = Math.max(-1, grip - dt * 3);
      if (grip <= -1) {
        if (hold) { hold.falling = true; hold.vy = 0; hold.won = true; hold = null; }
        state = "back"; timer = 0.9;
      }
    } else if (state === "back") {
      grip = Math.min(0, grip + dt * 2);
      timer -= dt;
      if (timer <= 0 && !plushes.some((p) => p.falling)) { state = "idle"; setButtons(); if (performance.now() > sayUntil) say("再來一次？"); }
    }
    // 掉落中的娃娃
    for (const p of plushes) {
      if (!p.falling) continue;
      p.vy += 300 * dt; p.y += p.vy * dt;
      if (p.won) {
        if (p.y > FLOOR + 40) {
          p.gone = true;
          winFlash = 2;
          say("夾到了！！", 3000);
          win({ kind: "furni", id: p.id });
        }
      } else {
        const ry = restY(p);
        if (p.y >= ry) { p.y = ry; p.falling = false; p.vy = 0; }
      }
    }
    if (plushes.some((p) => p.gone)) {
      plushes = plushes.filter((p) => !p.gone);
      // 補貨：從上面掉一隻新的進來
      const x = TOP[Math.floor(Math.random() * TOP.length)];
      const np = make(rollPlush(), x, RAIL + 10); np.falling = true;
      plushes.push(np);
    }
    if (performance.now() > sayUntil && state !== "idle") $(".cw-bubble").textContent = state === "move" ? `剩 ${Math.ceil(timer)} 秒` : "…";
  }

  // ---------- 畫面（全部用像素格子畫）----------
  const K = "#1a1423";
  const back = P.layer((L) => {
    // 機台外殼
    L.rect(0, 0, W, H, K);
    L.bevel(1, 1, W - 2, H - 2, "#ff8fb1", "#ffc4d6", "#d9577f", 2);
    L.dither(3, H - 40, W - 6, 37, "#f07a9c");
    // 招牌
    L.rect(4, 3, W - 8, 17, K); L.rect(5, 4, W - 10, 15, "#3a1f4f"); L.dither(5, 4, W - 10, 15, "#2a1640");
    // 玻璃裡面
    L.rect(4, 21, W - 8, FLOOR - 15, K);
    L.rect(5, 22, W - 10, FLOOR - 17, "#25204a");
    L.dither(5, 22, W - 10, 40, "#1d1940");
    for (let x = 12; x < W - 8; x += 16) for (let y = 40; y < FLOOR - 24; y += 16) { L.rect(x, y, 1, 3, "#3a3370"); L.rect(x - 1, y + 1, 3, 1, "#3a3370"); }
    // 軌道和小燈
    L.rect(5, RAIL - 4, W - 10, 3, "#a99cc9"); L.rect(5, RAIL - 4, W - 10, 1, "#d8d2e6"); L.rect(5, RAIL - 2, W - 10, 1, "#5b606b");
    // 出口
    L.rect(5, FLOOR - 1, WALL - 7, 3, "#0b0816");
    L.bevel(WALL - 3, FLOOR - 18, 3, 21, "#a99cc9", "#fff6e6", "#5b606b");
    L.text("OUT", (5 + WALL - 3) / 2, FLOOR - 12, "#ffd84d", { align: "center" });
    L.line(14, FLOOR - 5, 20, FLOOR - 5, "#ffd84d"); L.line(14, FLOOR - 5, 16, FLOOR - 7, "#ffd84d"); L.line(14, FLOOR - 5, 16, FLOOR - 3, "#ffd84d");
    // 地板
    L.rect(WALL, FLOOR, W - WALL - 5, 2, "#4a3f73"); L.dither(WALL, FLOOR + 1, W - WALL - 5, 1, "#2c2654");
    // 下面的面板
    L.rect(4, FLOOR + 3, W - 8, 1, K);
    L.rect(9, FLOOR + 8, 28, 22, K); L.bevel(11, FLOOR + 10, 24, 17, "#0b0816", "#2c2654", "#000"); L.rect(11, FLOOR + 22, 24, 1, "#2c2654");
    L.text("PRIZE", 23, FLOOR + 31, "#ffc4d6", { align: "center", shadow: "#a33a5a" });
    L.rect(W / 2 - 9, FLOOR + 9, 18, 20, K); L.bevel(W / 2 - 8, FLOOR + 10, 16, 18, "#5b606b", "#d8d2e6", "#2c2654");
    L.rect(W / 2 - 1, FLOOR + 13, 2, 10, K);
    L.text("COIN", W / 2, FLOOR + 31, "#ffc4d6", { align: "center", shadow: "#a33a5a" });
    L.rect(W - 42, FLOOR + 8, 30, 22, K); L.rect(W - 41, FLOOR + 9, 28, 20, "#1f0a12");
    L.text("88", W - 27, FLOOR + 14, "#3a1424", { align: "center", k: 2 });
    L.text("TIME", W - 27, FLOOR + 31, "#ffc4d6", { align: "center", shadow: "#a33a5a" });
    // 螺絲
    for (const [x, y] of [[6, FLOOR + 6], [W - 8, FLOOR + 6], [6, H - 7], [W - 8, H - 7]]) { L.rect(x, y, 2, 2, "#a33a5a"); L.rect(x, y, 1, 1, "#ffc4d6"); }
  });
  // 玻璃反光（蓋在娃娃上面）
  const glass = P.layer((L) => {
    for (let i = 0; i < 26; i++) { L.rect(14 + i * 0.5 - i, 24 + i * 1.5, 3, 2, "#ffffff14"); }
    for (let i = 0; i < 14; i++) L.rect(W - 18 - i * 0.6, 30 + i * 2, 1, 2, "#ffffff10");
  });

  function draw() {
    P.paste(back);
    // 招牌燈（會跑馬燈）
    const step = Math.floor(t * 6);
    for (let i = 0; i < 18; i++) {
      const x = 7 + i * 8, on = (i + step) % 3 === 0;
      P.rect(x, 5, 2, 2, on ? "#ffd84d" : "#7a4a2a"); P.rect(x, 16, 2, 2, (i + step) % 3 === 1 ? "#ff5d73" : "#7a2a3a");
    }
    P.cjk("50元夾娃娃", W / 2, 7.5, 9, "#ffd84d", "#ff5d73");
    // 娃娃
    for (const p of [...plushes].sort((a, b) => a.y - b.y)) {
      const { w, h } = size(p.id);
      if (p.y - h > FLOOR + 3) continue;
      P.g.drawImage(sprite(p.id), Math.round(p.x - w / 2), Math.round(p.y - h));
      if (p.id === "plush-gold") {
        const k = Math.floor(t * 3 + p.x) % 4;
        if (k === 0) { P.rect(p.x + 4, p.y - h - 2, 1, 3, "#fff"); P.rect(p.x + 3, p.y - h - 1, 3, 1, "#fff"); }
      }
    }
    // 天車 + 繩子 + 爪子
    P.bevel(cx - 6, RAIL - 6, 12, 5, "#5b606b", "#d8d2e6", "#2c2654");
    P.rect(cx - 1, RAIL - 1, 2, 1, K);
    P.rect(cx, RAIL - 1, 1, cy - RAIL + 1, "#d8d2e6");
    P.bevel(cx - 4, cy, 9, 5, "#ffd84d", "#fff3a8", "#e0a82e");
    P.rect(cx - 1, cy + 1, 3, 2, "#ff5d73");
    const open = 1 - Math.max(-1, Math.min(1, grip)); // 0（閉）～ 2（全開）
    for (const side of [-1, 1]) {
      const x0 = cx + side * 3, xm = cx + side * (3 + open * 2), x1 = cx + side * (1 + open * 2.5);
      P.line(x0, cy + 5, xm, cy + 8, "#d8d2e6", 2);
      P.line(xm, cy + 8, x1, cy + 12, "#d8d2e6", 2);
      P.rect(x1 - (side < 0 ? 0 : 1), cy + 12, 2, 1, "#8a8f98");
    }
    P.paste(glass);
    // 玻璃上的字
    const blink = Math.floor(t * 2) % 2 === 0;
    if (state === "idle" && blink) P.text("INSERT COIN", W / 2 + 8, 32, "#ffd84d", { align: "center", shadow: K });
    if (state === "move" && t % 1 < 0.6 && timer > MOVE_TIME - 1.5) P.text("GO!", W / 2 + 8, 32, "#7cdc8c", { align: "center", k: 2, shadow: K });
    if (winFlash > 0 && Math.floor(winFlash * 8) % 2 === 0) P.text("WIN!", W / 2 + 8, 34, "#ffd84d", { align: "center", k: 3, shadow: "#ff5d73" });
    // 計時器
    const shown = state === "move" ? String(Math.max(0, Math.ceil(timer))).padStart(2, "0") : "--";
    P.text(shown, W - 27, FLOOR + 14, state === "move" && timer < 5 && blink ? "#ffd84d" : "#ff5d73", { align: "center", k: 2 });
    // 投幣口的燈
    P.rect(W / 2 - 1, FLOOR + 13, 2, 10, state === "idle" && blink ? "#ffd84d" : K);
  }

  function loop(now) {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt); draw();
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  // ---------- 操作 ----------
  const holdBtn = (el, d) => {
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); if (state === "move") { dir = d; el.classList.add("down"); } });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, () => { el.classList.remove("down"); if (dir === d) dir = 0; }));
  };
  holdBtn($(".cw-l"), -1); holdBtn($(".cw-r"), 1);
  goBtn.onclick = onGo;
  const onKey = (e) => {
    if (e.type === "keydown") {
      if (e.key === "ArrowLeft" && state === "move") dir = -1;
      else if (e.key === "ArrowRight" && state === "move") dir = 1;
      else if (e.key === " " || e.key === "Enter") { e.preventDefault(); onGo(); }
    } else if ((e.key === "ArrowLeft" && dir < 0) || (e.key === "ArrowRight" && dir > 0)) dir = 0;
  };
  addEventListener("keydown", onKey); addEventListener("keyup", onKey);

  return {
    busy: () => ["paying", "move", "down", "close", "up", "carry", "release"].includes(state),
    leaveText: "爪子還在動！現在離開，這次投的金幣不會退喔。",
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener("keydown", onKey); removeEventListener("keyup", onKey); removeEventListener("resize", fit); },
    _debug: () => ({ state, cx, plushes }),
  };
}
