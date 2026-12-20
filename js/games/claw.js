// ============================================================
//  夾娃娃機：投 10 金幣，左右移動爪子，按「夾！」
//  爪子對得越準越容易夾起來，夾起來以後也可能在半路滑掉
//  夾到的娃娃會直接擺進房間（金色娃娃很稀有！）
// ============================================================
import { drawFurniture, FURNI_BY_ID } from "../furniture.js";
import { rollPlush, CLAW_COST } from "../game.js";

export const info = {
  id: "claw",
  name: "夾娃娃機",
  desc: `投 ${CLAW_COST} 金幣夾一次！移到娃娃正上方再按「夾！」，夾到的娃娃會擺進房間。`,
  machine: true,
  cost: CLAW_COST,
};

const W = 150, H = 184;
const RAIL = 26, PARK = 21, FLOOR = H - 44, WALL = 37; // 出口在左邊，WALL 是出口的隔板
const BOTTOM = [45, 57, 69, 81, 93, 105, 117, 129, 140];
const TOP = [51, 63, 75, 87, 99, 111, 123, 134];
const MOVE_TIME = 15;

export function start(root, ctx) {
  const { pay, win, petCanvas } = ctx;
  root.innerHTML = `
    <div class="cw-wrap"><canvas class="hp-canvas cw-canvas"></canvas></div>
    <div class="cw-bottom">
      <div class="cw-pet"><div class="bubble cw-bubble"></div></div>
      <div class="cw-ctrl">
        <button class="btn cw-l" aria-label="往左">◀</button>
        <button class="btn primary cw-go"></button>
        <button class="btn cw-r" aria-label="往右">▶</button>
      </div>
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
  let dir = 0, raf = 0, last = performance.now(), t = 0, dead = false, sayUntil = 0, aligned = false;

  const say = (s, ms = 1800) => { $(".cw-bubble").textContent = s; sayUntil = performance.now() + ms; };
  const goBtn = $(".cw-go");
  function setButtons() {
    goBtn.textContent = state === "idle" ? `投幣 ${CLAW_COST}` : state === "move" ? "夾！" : "…";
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
      say("左右移動，對準了就按「夾！」", 2500);
    } else if (state === "move") drop();
  }
  function drop() { state = "down"; dir = 0; grip = 0; setButtons(); }

  function step(dt) {
    t += dt;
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

  // ---------- 畫面 ----------
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function draw() {
    // 機台外框
    px(0, 0, W, H, "#ff8fb1");
    px(0, 0, W, 2, "#ffc4d6"); px(0, 0, 2, H, "#ffc4d6"); px(W - 2, 0, 2, H, "#d9577f");
    // 招牌燈
    px(4, 3, W - 8, 15, "#1a1423");
    for (let i = 0; i < 12; i++) px(8 + i * 11.5, 6, 4, 4, (Math.floor(t * 4) + i) % 3 ? "#ffd84d" : "#ff5d73");
    g.fillStyle = "#fff6e6"; g.font = "8px DotGothic16, monospace"; g.textAlign = "center"; g.textBaseline = "top";
    g.fillText("50 元 夾 娃 娃", W / 2, 9);
    // 玻璃裡面
    px(5, 20, W - 10, FLOOR - 16, "#1a1423");
    px(6, 21, W - 12, FLOOR - 18, "#25204a");
    for (let i = 0; i < 6; i++) px(6, 30 + i * 18, W - 12, 1, "#2c2654");
    // 出口
    px(6, FLOOR - 1, WALL - 8, 3, "#0b0816");
    px(WALL - 3, FLOOR - 18, 3, 21, "#a99cc9"); px(WALL - 3, FLOOR - 18, 3, 1, "#fff6e6");
    g.fillStyle = "#ffd84d"; g.font = "7px DotGothic16, monospace"; g.fillText("出口", (6 + WALL - 3) / 2, FLOOR - 14);
    // 地板
    px(WALL, FLOOR, W - WALL - 6, 2, "#4a3f73");
    // 娃娃
    for (const p of [...plushes].sort((a, b) => a.y - b.y)) {
      const { w, h } = size(p.id);
      if (p.y - h > FLOOR + 3) continue;
      g.drawImage(sprite(p.id), Math.round(p.x - w / 2), Math.round(p.y - h));
      if (p.id === "plush-gold" && Math.floor(t * 3 + p.x) % 4 === 0) px(p.x + 3, p.y - h - 1, 1, 1, "#fff");
    }
    // 軌道 + 爪子
    px(6, RAIL - 4, W - 12, 3, "#a99cc9");
    px(cx - 5, RAIL - 5, 10, 4, "#5b606b"); px(cx - 5, RAIL - 5, 10, 1, "#d8d2e6");
    px(cx, RAIL - 1, 1, cy - RAIL + 1, "#d8d2e6");
    px(cx - 3, cy, 7, 4, "#ffd84d"); px(cx - 3, cy, 7, 1, "#fff3a8"); px(cx - 3, cy + 3, 7, 1, "#e0a82e");
    const spread = 2 + (1 - Math.max(-1, Math.min(1, grip))) * 2; // 1（閉）～ 6（開）
    for (let i = 0; i < 7; i++) {
      const k = i / 6, off = Math.round(1 + spread * Math.sin(k * Math.PI * 0.8));
      px(cx - off - 1, cy + 4 + i, 2, 1, "#d8d2e6");
      px(cx + off, cy + 4 + i, 2, 1, "#d8d2e6");
    }
    // 玻璃反光
    g.fillStyle = "#ffffff12";
    g.beginPath(); g.moveTo(16, 21); g.lineTo(30, 21); g.lineTo(10, 60); g.lineTo(6, 60); g.closePath(); g.fill();
    // 下面的面板
    px(5, FLOOR + 4, W - 10, H - FLOOR - 8, "#d9577f");
    px(9, FLOOR + 8, 28, 22, "#1a1423"); px(11, FLOOR + 10, 24, 18, "#0b0816");
    g.fillStyle = "#ffc4d6"; g.font = "7px DotGothic16, monospace"; g.fillText("PRIZE", 23, FLOOR + 31);
    px(W - 40, FLOOR + 10, 26, 14, "#1a1423");
    g.fillStyle = state === "move" ? "#ff5d73" : "#5b606b"; g.font = "10px DotGothic16, monospace";
    g.fillText(state === "move" ? String(Math.max(0, Math.ceil(timer))).padStart(2, "0") : "--", W - 27, FLOOR + 12);
    px(W / 2 - 3, FLOOR + 12, 6, 12, "#1a1423"); px(W / 2 - 1, FLOOR + 14, 2, 8, "#ffd84d");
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
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); if (state === "move") dir = d; });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, () => { if (dir === d) dir = 0; }));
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
    busy: () => state !== "idle",
    leaveText: "爪子還在動！現在離開，這次投的金幣不會退喔。",
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener("keydown", onKey); removeEventListener("keyup", onKey); removeEventListener("resize", fit); },
    _debug: () => ({ state, cx, plushes }),
  };
}
