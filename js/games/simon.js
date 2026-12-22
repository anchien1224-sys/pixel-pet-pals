// ============================================================
//  跟我做：寵物在小舞台上依序做動作，看完照順序按一次
//  6 種動作：跳一跳 / 轉圈圈 / 揮揮手 / 蹲下來 / 拍拍手 / 搖一搖
//  第 1 關 2 個動作，之後每關多 1 個，每關都重新隨機出題；6 個動作輪流出現、不會連續一樣
//  金幣：每過 2 關拿 1 金幣（一局最多 10）
// ============================================================

import { pixelCanvas } from "./pixel.js";
import { sfx } from "../sfx.js";

export const info = {
  id: "simon",
  name: "跟我做",
  desc: "看寵物做動作，照順序按一次！每一關多一個動作，每過 2 關拿 1 金幣。",
  maxCoins: 10,
};

const W = 96;   // 舞台寬度（像素）
const K = "#1a1423";
const ACTS = ["跳一跳", "轉圈圈", "揮揮手", "蹲下來", "拍拍手", "搖一搖"];
// 按鈕上的小圖（12×12）
const ICONS = [
  ["....KKKK....", "...KPPPPK...", "..KPKPPKPK..", "..KPPPPPPK..", "...KKKKKK...", "............", "....K..K....", "...K....K...", "..KK....KK..", "............", "KKKKKKKKKKKK", "............"],
  ["...KKKKK....", "..KYYYYYK...", ".KYK...KYK..", ".KK.....KK..", ".K.......K..", ".K.......K..", ".KK.....KK..", "..KK...KKK..", "...KK.KYYK..", "......KYK...", ".......K....", "............"],
  ["........KK..", ".......KBBK.", ".......KBBK.", "...KKKKKBK..", "..KBBBBBKK..", ".KBKBBKBBK..", ".KBBBBBBBK..", ".KBBKKBBBK..", "..KBBBBBK...", "...KKKKK....", "............", "............"],
  ["............", "............", "............", "....KKKK....", "..KKGGGGKK..", ".KGKGGGGKGK.", ".KGGGGGGGGK.", "KGGGKKKKGGGK", "KGGGGGGGGGGK", ".KKKKKKKKKK.", "............", "KKKKKKKKKKKK"],
  ["............", "..K......K..", ".K.K....K.K.", "............", "...KK..KK...", "..KMMKKMMK..", ".KMMMKKMMMK.", ".KMMMKKMMMK.", "..KMMKKMMK..", "...KKKKKK...", "............", "............"],
  ["............", "....KKKK....", "...KOOOOK...", "K.KOKOOKOK.K", "K.KOOOOOOK.K", "..KOOOOOOK..", "K.KOOOOOOK.K", "K..KOOOOK..K", "....KKKK....", "............", "KKKKKKKKKKKK", "............"],
];
const ICPAL = { K, P: "#d9577f", Y: "#c99a1e", B: "#3d7fc4", G: "#3f9a4f", M: "#8a5fd1", O: "#c96a1e" };
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

function drawIcon(g, rows, ox = 0, oy = 0) {
  rows.forEach((r, y) => [...r].forEach((ch, i) => { if (ch === ".") return; g.fillStyle = ICPAL[ch]; g.fillRect(ox + i, oy + y, 1, 1); }));
}

export function start(root, { onScore, onEnd, petCanvas }) {
  root.innerHTML = `<div class="sm-wrap">
    <div class="sm-stage"><canvas class="sm-canvas"></canvas>
      <div class="sm-banner"></div><div class="sk-pop sm-pop"></div><div class="sm-dots"></div></div>
    <div class="sm-pad lock">${ACTS.map((n, i) => `<button class="sm-act" data-a="${i}"><canvas width="12" height="12"></canvas>${n}</button>`).join("")}</div>
  </div>`;
  const stage = root.querySelector(".sm-stage"), cv = root.querySelector(".sm-canvas");
  const bannerEl = root.querySelector(".sm-banner"), popEl = root.querySelector(".sm-pop"), dotsEl = root.querySelector(".sm-dots");
  const pad = root.querySelector(".sm-pad"), btns = [...root.querySelectorAll(".sm-act")];
  const r = stage.getBoundingClientRect();
  const H = Math.round(Math.min(W * 1.6, Math.max(W * 0.7, (W * r.height) / Math.max(1, r.width))));
  const P = pixelCanvas(cv, stage, W, H);
  const c = P.g;
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  // 寵物圖：64px 縮成 32px（剛好一半，不會糊）
  const pet = document.createElement("canvas");
  pet.width = pet.height = 32;
  { const g = pet.getContext("2d"); g.imageSmoothingEnabled = false; if (petCanvas) g.drawImage(petCanvas, 0, 0, 32, 32); else { g.fillStyle = "#ff8fb1"; g.fillRect(4, 8, 24, 22); } }

  // ---------------- 狀態 ----------------
  let state = "show", seq = [], level = 0, input = 0, coins = 0, anim = null, mood = "", moodT = 0, raf = 0, dead = false;
  const timers = [];
  const later = (ms, f) => timers.push(setTimeout(f, ms));

  // 抽籤袋：6 個動作洗牌後輪流抽，抽完再重洗 → 每 6 個動作每一顆按鈕都會輪到一次
  // 同一個動作不會連續出現兩次（新的一袋第一個跟上一個一樣就換掉）
  let bag = [];
  function nextAct() {
    if (!bag.length) {
      bag = ACTS.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (bag[bag.length - 1] === seq[seq.length - 1]) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
    return bag.pop();
  }

  function doAct(a, dur) { anim = { a, t0: performance.now(), dur }; sfx("note" + a); }

  function nextLevel() {
    level++;
    // 第 1 關就有 2 個動作，之後每關多 1 個；每一關都整串重新出題（不沿用上一關的順序）
    seq = []; bag = [];
    while (seq.length < level + 1) seq.push(nextAct());
    showDots(0, true);
    show();
  }

  // 示範：寵物依序做，按鈕跟著亮
  function show() {
    state = "show"; input = 0; mood = "";
    pad.classList.add("lock");
    banner("看清楚！");
    const dur = Math.max(340, 640 - level * 24), gap = Math.max(120, 200 - level * 6);
    let t = 700;
    seq.forEach((a, i) => {
      later(t, () => { doAct(a, dur); lit(a, dur - 60); showDots(i + 1, true); });
      t += dur + gap;
    });
    later(t + 150, () => { state = "input"; pad.classList.remove("lock"); banner("換你了！", true); showDots(0, false); });
  }

  function press(a) {
    if (state !== "input") return;
    doAct(a, 360);
    if (a !== seq[input]) return fail();
    input++;
    showDots(input, false);
    if (input < seq.length) return;
    state = "clear"; pad.classList.add("lock");
    mood = "happy"; moodT = performance.now() + 1000;
    banner("");
    onScore(level);
    later(300, () => {
      sfx("line");
      let msg = `第 ${level} 關過了！`;
      if (level % 2 === 0 && coins < info.maxCoins) { coins++; msg += " +1 金幣"; later(350, () => sfx("coin")); }
      popText(msg);
    });
    later(1400, nextLevel);
  }

  function fail() {
    state = "over"; pad.classList.add("lock");
    mood = "wow"; moodT = Infinity;
    banner("");
    later(120, () => sfx("fail"));
    const right = seq[input];
    later(300, () => lit(right, 260)); later(700, () => lit(right, 260)); // 正確答案閃兩下
    popText(`應該是「${ACTS[right]}」`);
    const n = level - 1;
    later(1800, () => {
      dead = true;
      onEnd({ score: n, coins, text: n ? `過了 ${n} 關，記住了 ${n + 1} 個動作` : "第 1 關就做錯了，再試一次！" });
    });
  }

  function lit(a, ms) { btns[a].classList.add("lit"); later(ms, () => btns[a].classList.remove("lit")); }
  function banner(s, go) { bannerEl.textContent = s; bannerEl.classList.toggle("go", !!go); }
  function showDots(n, watching) {
    dotsEl.innerHTML = seq.map((_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("");
    dotsEl.style.opacity = watching ? 0.6 : 1;
  }
  function popText(s) { popEl.textContent = s; popEl.classList.remove("show"); void popEl.offsetWidth; popEl.classList.add("show"); }

  // ---------------- 畫面 ----------------
  function draw(now) {
    // 背景：小舞台
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#2c2450"); gr.addColorStop(1, "#3a2f66");
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) R(hash(i) * W, hash(i + 9) * H * 0.55, 1, 1, `rgba(255,246,230,${0.25 + 0.35 * ((Math.floor(now / 500) + i) % 2)})`);
    // 布幕
    const fy = Math.round(H * 0.72);
    R(0, 0, W, 6, "#c9557c"); R(0, 6, W, 1, K);
    for (let x = 0; x < W; x += 8) { R(x, 6, 8, 3, "#c9557c"); R(x + 3, 9, 2, 1, "#c9557c"); R(x, 9, 1, 1, K); }
    R(0, 0, 9, fy, "#c9557c"); R(9, 0, 1, fy, K); R(W - 9, 0, 9, fy, "#c9557c"); R(W - 10, 0, 1, fy, K);
    for (let y = 4; y < fy; y += 6) { R(4, y, 1, 3, "#9a3d5e"); R(W - 5, y, 1, 3, "#9a3d5e"); }
    // 舞台地板
    R(0, fy, W, H - fy, "#8a5a3a"); R(0, fy, W, 2, "#c98a52"); R(0, fy - 1, W, 1, K);
    for (let x = 6; x < W; x += 14) R(x, fy + 3, 1, H - fy, "#6b4329");
    // 聚光燈
    c.fillStyle = "rgba(255,246,230,.08)";
    c.beginPath(); c.moveTo(W / 2 - 6, 0); c.lineTo(W / 2 + 6, 0); c.lineTo(W / 2 + 22, fy + 3); c.lineTo(W / 2 - 22, fy + 3); c.fill();
    R(W / 2 - 18, fy, 36, 3, "rgba(255,246,230,.12)");

    // 寵物（32×32）
    const pw = 32;
    let lift = 0, w = pw, h = pw, flip = false, hand = null, shake = 0;
    if (anim) {
      const t = (now - anim.t0) / anim.dur;
      if (t >= 1) anim = null;
      else if (anim.a === 0) { // 跳一跳
        lift = Math.round(Math.sin(Math.PI * t) * 18);
        if (t < 0.12 || t > 0.88) { h = pw - 4; w = pw + 4; }
      } else if (anim.a === 1) { // 轉圈圈：左右壓扁再翻過來
        const k = Math.cos(t * Math.PI * 2);
        w = Math.max(4, Math.round((pw * Math.abs(k)) / 2) * 2); flip = k < 0;
        lift = Math.round(Math.sin(Math.PI * t) * 4);
      } else if (anim.a === 2) { // 揮揮手
        hand = { up: Math.floor(t * 6) % 2 === 0 };
      } else if (anim.a === 3) { // 蹲下來
        const k = Math.sin(Math.PI * Math.min(1, t * 1.25));
        h = pw - Math.round(k * 5) * 2; w = pw + Math.round(k * 3) * 2;
      } else if (anim.a === 4) { // 拍拍手
        hand = { clap: Math.floor(t * 6) % 2 === 1 };
      } else if (anim.a === 5) { // 搖一搖
        shake = [0, 3, 0, -3][Math.floor(t * 12) % 4];
      }
    }
    if (mood === "wow") shake = [0, 1, 0, -1][Math.floor(now / 60) % 4]; // 做錯了：嚇到發抖
    R(W / 2 - 12, fy, 24, 2, "rgba(11,8,22,.35)"); // 影子
    const dx = Math.round(W / 2 - w / 2) + shake, dy = fy + 1 - h - lift;
    c.save();
    if (flip) { c.translate(dx * 2 + w, 0); c.scale(-1, 1); }
    c.drawImage(pet, dx, dy, w, h);
    c.restore();
    if (hand && hand.clap !== undefined) { // 拍手：兩隻手在肚子前面
      const cx = dx + w / 2, hy = dy + 17, off = hand.clap ? 3 : 10;
      for (const hx of [cx - off - 5, cx + off - 1]) { R(hx, hy, 6, 6, K); R(hx + 1, hy + 1, 4, 4, "#ffc4d6"); R(hx + 1, hy + 1, 2, 1, "#fff6e6"); }
      if (hand.clap) { R(cx - 6, hy - 4, 1, 2, "#ffd84d"); R(cx, hy - 5, 1, 2, "#ffd84d"); R(cx + 5, hy - 4, 1, 2, "#ffd84d"); }
    } else if (hand) { // 右手舉起來揮
      const hx = dx + w - 2, hy = dy + (hand.up ? 4 : 10);
      R(hx, hy, 6, 6, K); R(hx + 1, hy + 1, 4, 4, "#ffc4d6"); R(hx + 1, hy + 1, 2, 1, "#fff6e6");
      R(hx - 2, hy + 6, 4, 2, K);
      R(hx + 8, hy + (hand.up ? 0 : 2), 1, 3, "#fff6e6"); R(hx + 10, hy + (hand.up ? 1 : 3), 1, 2, "#fff6e6");
    }
    // 過關：頭上冒愛心；做錯：頭上冒驚嘆號
    if (mood === "happy" && now < moodT) {
      const b = Math.floor(now / 200) % 2;
      for (const [hx, hy] of [[dx - 4, dy + 2 - b], [dx + w - 2, dy - b]]) { R(hx, hy, 2, 2, "#ff5d73"); R(hx + 3, hy, 2, 2, "#ff5d73"); R(hx, hy + 1, 5, 2, "#ff5d73"); R(hx + 1, hy + 3, 3, 1, "#ff5d73"); R(hx + 2, hy + 4, 1, 1, "#ff5d73"); }
    }
    if (mood === "wow") { const bx = dx + w - 4, by = dy - 8; R(bx - 1, by - 1, 5, 11, K); R(bx, by, 3, 6, "#ffd84d"); R(bx, by + 7, 3, 2, "#ffd84d"); }
    // 示範時頭旁邊冒出動作的小圖示
    if (anim && state === "show") {
      const bx = Math.round(W / 2 + 16), by = fy - pw - 8;
      R(bx - 1, by - 1, 18, 16, K); R(bx, by, 16, 14, "#fff6e6");
      drawIcon(c, ICONS[anim.a], bx + 2, by + 1);
      R(bx - 3, by + 12, 3, 2, K); R(bx - 1, by + 12, 2, 1, "#fff6e6");
    }
    // 拿到的金幣
    R(W - 30, 12, 27, 9, K);
    R(W - 27, 14, 4, 5, "#ffd84d");
    P.text(String(coins), W - 6, 14, "#ffd84d", { align: "right" });
  }

  function loop(t) {
    draw(t);
    if (!dead) raf = requestAnimationFrame(loop);
  }

  // ---------------- 操作 ----------------
  btns.forEach((b, i) => {
    drawIcon(b.querySelector("canvas").getContext("2d"), ICONS[i]);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.classList.add("down"); press(i); });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, () => b.classList.remove("down"));
  });
  const onKey = (e) => {
    const m = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 }[e.key];
    if (m === undefined) return;
    e.preventDefault(); press(m);
  };
  addEventListener("keydown", onKey);

  onScore(0);
  nextLevel();
  raf = requestAnimationFrame(loop);
  return {
    destroy() {
      dead = true; cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      removeEventListener("keydown", onKey);
    },
    _state: () => ({ state, seq, input, level, coins }), // 給測試用
  };
}
