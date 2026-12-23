// ============================================================
//  記憶翻牌：一次翻兩張，找出一樣的家具和服裝
//  第 1 關 3×4（6 對）、第 2 關 4×4（8 對）、第 3 關 4×5（10 對）
//  每關翻錯的次數有限，用完就結束；過關拿 3 / 5 / 8 金幣（一局最多 16）
// ============================================================

import { FURNI_BY_ID, drawFurniture } from "../furniture.js";
import { WEAR_BY_ID, drawWear, PAL } from "../wear.js";
import { sfx } from "../sfx.js";

export const info = {
  id: "memory",
  name: "記憶翻牌",
  desc: "翻開兩張一樣的家具或服裝就配對成功！共 3 關，牌越來越多，過關拿金幣。",
  maxCoins: 16,
};

// cols × rows = 幾張牌、miss = 可以翻錯幾次、coins = 過關金幣
export const LEVELS = [
  { cols: 3, rows: 4, miss: 10, coins: 3 },
  { cols: 4, rows: 4, miss: 12, coins: 5 },
  { cols: 4, rows: 5, miss: 15, coins: 8 },
];

// 牌面圖案（挑縮小後也分得出來的，長得太像的只放一個）
const FURNI = ["plant", "lamp", "clock", "chair", "painting", "beanbag", "bookshelf", "fishbowl", "tv", "cactus", "radio", "mirror", "petbed", "fridge",
  "snowman", "lantern", "watermelon", "pumpkin", "plush-bear", "plush-bunny", "plush-dino", "plush-penguin", "plush-chick", "minigacha", "discoball", "arcade", "trophy-gold"];
const WEARS = ["bow", "flower", "strawhat", "bunny", "chef", "frog", "santa", "sprout", "sailor", "mushroom", "propeller", "devil", "party", "wizard", "crown", "shades", "hearts"];

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 眼鏡要有眼睛才畫得出來，給它一張只有眼睛的空白臉
const FACE = Array.from({ length: 16 }, (_, y) => (y === 6 || y === 7 ? "...EE......EE..." : "................"));

// 一張牌的圖：裁掉空白、放大整數倍，置中在 40×40 裡
const artCache = {};
function art(kind, id) {
  const key = kind + id;
  if (artCache[key]) return artCache[key];
  const src = document.createElement("canvas");
  let x0 = 0, y0 = 0, w, h;
  if (kind === "f") { drawFurniture(src, id); w = src.width; h = src.height; }
  else {
    src.width = src.height = 16;
    const g = src.getContext("2d"), xs = [], ys = [];
    const def = WEAR_BY_ID[id], dot = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); xs.push(x); ys.push(y); };
    if (def.slot === "head") def.rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && dot(x, y, PAL[ch]))); // 頭飾只畫本身，不用戴在頭上
    else drawWear(FACE, { [WEAR_BY_ID[id].slot]: id }, dot);
    x0 = Math.min(...xs); y0 = Math.min(...ys); w = Math.max(...xs) - x0 + 1; h = Math.max(...ys) - y0 + 1;
  }
  const Q = 4, k = Math.max(1, Math.floor(36 / Math.max(w, h)));
  const o = document.createElement("canvas");
  o.width = o.height = 40 * Q;
  const c = o.getContext("2d");
  c.imageSmoothingEnabled = false;
  c.drawImage(src, x0, y0, w, h, Math.floor((40 - w * k) / 2) * Q, Math.floor((40 - h * k) / 2) * Q, w * k * Q, h * k * Q);
  return (artCache[key] = o);
}

// 選圖案：家具和服裝各一半
function pick(n) {
  const nf = Math.ceil(n / 2);
  return [
    ...shuffle([...FURNI]).slice(0, nf).map((id) => ({ kind: "f", id, name: FURNI_BY_ID[id].name })),
    ...shuffle([...WEARS]).slice(0, n - nf).map((id) => ({ kind: "w", id, name: WEAR_BY_ID[id].name })),
  ];
}

export function start(root, { onScore, onEnd, petCanvas }) {
  root.innerHTML = `<div class="mm-wrap">
    <div class="mm-top"><canvas class="mm-pet" width="64" height="80"></canvas><div class="mm-say" aria-live="polite"></div></div>
    <div class="mm-info"><span class="mm-lv"></span><span class="mm-left"></span><span class="mm-coins"></span></div>
    <div class="mm-pips" aria-hidden="true"></div>
    <div class="mm-stage"><div class="mm-board"></div></div>
  </div>`;
  const $ = (s) => root.querySelector(s);
  const pet = $(".mm-pet"), sayEl = $(".mm-say"), stage = $(".mm-stage"), board = $(".mm-board");
  if (petCanvas) { const g = pet.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(petCanvas, 0, 0, 64, 80); }

  let lv = 0, cards = [], open = [], found = 0, left = 0, misses = 0, coins = 0, streak = 0;
  let state = "deal", shownAt = 0, closeTimer = 0;
  const timers = new Set();
  const later = (ms, f) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };

  function say(s, mood) {
    sayEl.textContent = s;
    pet.classList.remove("hop", "shake");
    if (mood) { void pet.offsetWidth; pet.classList.add(mood); }
  }
  function renderInfo() {
    const L = LEVELS[lv];
    $(".mm-lv").textContent = `第 ${lv + 1} 關`;
    $(".mm-left").textContent = `還能翻錯 ${left} 次`;
    $(".mm-left").classList.toggle("low", left <= 3);
    $(".mm-coins").textContent = coins;
    $(".mm-pips").innerHTML = Array.from({ length: L.miss }, (_, i) => `<i class="${i < left ? "on" : ""}"></i>`).join("");
  }
  // 牌的大小：塞得進畫面的最大正方形
  function layout() {
    const L = LEVELS[lv], gap = 8, w = stage.clientWidth, h = stage.clientHeight;
    const s = Math.floor(Math.min((w - gap * (L.cols - 1)) / L.cols, (h - gap * (L.rows - 1)) / L.rows, 112));
    board.style.gridTemplateColumns = `repeat(${L.cols}, ${s}px)`;
    board.style.gridAutoRows = s + "px";
  }

  function deal() {
    const L = LEVELS[lv];
    open = []; found = 0; left = L.miss; streak = 0; state = "deal";
    board.innerHTML = "";
    const set = pick((L.cols * L.rows) / 2);
    cards = shuffle([...set, ...set]).map((it, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "mm-card"; el.style.animationDelay = i * 35 + "ms";
      const c = document.createElement("canvas");
      c.width = c.height = 160;
      c.getContext("2d").drawImage(art(it.kind, it.id), 0, 0);
      el.append(c);
      const card = { it, el, i, up: false, done: false };
      label(card);
      el.addEventListener("click", () => flip(card));
      board.append(el);
      return card;
    });
    layout(); renderInfo();
    say(lv === 0 ? "把一樣的找出來！" : `第 ${lv + 1} 關，牌變多了！`, "hop");
    later(cards.length * 35 + 200, () => { cards.forEach((c) => c.el.classList.add("ready")); state = "play"; });
  }
  function label(c) { c.el.setAttribute("aria-label", `第 ${c.i + 1} 張，${c.up ? c.it.name : "蓋著"}`); }

  // 翻面：壓扁 → 換圖 → 彈回來
  function turn(c, up) {
    c.up = up; label(c);
    c.el.classList.remove("turn"); void c.el.offsetWidth; c.el.classList.add("turn");
    later(80, () => c.el.classList.toggle("up", c.up));
  }
  function closeOpen() {
    clearTimeout(closeTimer);
    open.forEach((c) => { c.el.classList.remove("bad"); turn(c, false); });
    open = [];
  }

  function flip(card) {
    if (state !== "play" || card.up || card.done) return;
    if (open.length === 2) {            // 翻錯的兩張還開著：看過一下後，直接點下一張就會先蓋回去
      if (performance.now() - shownAt < 350) return;
      closeOpen();
    }
    turn(card, true); open.push(card); sfx("move");
    if (open.length < 2) return;
    const [a, b] = open;
    if (a.it.id === b.it.id) return match(a, b);
    shownAt = performance.now();
    left--; misses++; streak = 0;
    renderInfo();
    later(160, () => { if (open.includes(a)) { a.el.classList.add("bad"); b.el.classList.add("bad"); } });
    if (left <= 0) return fail();
    later(140, () => sfx("error"));
    say(left <= 3 ? `小心，只剩 ${left} 次！` : "不一樣，記住位置喔", "shake");
    closeTimer = later(950, closeOpen);
  }

  function match(a, b) {
    open = []; a.done = b.done = true; found++; streak++;
    later(170, () => { a.el.classList.add("done"); b.el.classList.add("done"); sfx("score"); });
    say(streak >= 2 ? `${a.it.name}！連對 ${streak} 次！` : `找到${a.it.name}了！`, "hop");
    if (found * 2 === cards.length) clear();
  }

  function clear() {
    state = "clear";
    const got = LEVELS[lv].coins, last = lv === LEVELS.length - 1;
    later(550, () => {
      coins += got; renderInfo(); onScore(lv + 1);
      say(`${last ? "全部過關！" : `第 ${lv + 1} 關過了！`} +${got} 金幣`, "hop");
      sfx(last ? "levelup" : "line"); later(350, () => sfx("coin"));
      cards.forEach((c, i) => { c.el.style.animationDelay = (i % LEVELS[lv].cols) * 60 + "ms"; c.el.classList.add("cheer"); });
    });
    later(2300, () => { if (last) end(3); else { lv++; deal(); } });
  }

  function fail() {
    state = "over";
    later(150, () => sfx("over"));
    say("次數用完了，答案在這裡", "shake");
    later(900, () => { open.forEach((c) => c.el.classList.remove("bad")); cards.forEach((c) => { if (!c.up) { c.el.classList.add("peek"); turn(c, true); } }); });
    later(3000, () => end(lv));
  }
  function end(n) {
    onEnd({ score: n, coins, misses, text: n === LEVELS.length ? `3 關全部過關，只翻錯 ${misses} 次！` : n ? `過了 ${n} 關，再挑戰一次！` : `還差 ${cards.length / 2 - found} 對就過第 1 關了！` });
  }

  const ro = new ResizeObserver(layout);
  ro.observe(stage);
  onScore(0);
  deal();
  return {
    destroy() { ro.disconnect(); timers.forEach(clearTimeout); },
    _state: () => ({ state, lv, left, misses, coins, found, ids: cards.map((c) => c.it.id), up: cards.map((c) => c.up) }), // 給測試用
  };
}
