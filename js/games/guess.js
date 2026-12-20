// ============================================================
//  猜數字（終極密碼）：密碼在 1～100 之間，每猜一次範圍就縮小
//  7 次內猜中就贏，越少次猜中金幣越多
// ============================================================
import { sfx } from "../sfx.js";

export const info = {
  id: "guess",
  name: "猜數字",
  desc: "終極密碼！1～100 之間猜一個數字，每猜一次範圍縮小，7 次內猜中就贏。",
  maxCoins: 15,
};

const MAX_TRIES = 7;
const coinsFor = (tries) => Math.max(3, 17 - tries * 2); // 1 次 15、2 次 13 … 7 次 3

export function start(root, { onScore, onEnd, petCanvas, petName }) {
  const secret = 1 + Math.floor(Math.random() * 100);
  let lo = 1, hi = 100, tries = 0, input = "", over = false;
  root.innerHTML = `
    <div class="gs-wrap">
      <div class="gs-pet"><div class="bubble gs-bubble"></div></div>
      <div class="gs-range"><b class="gs-lo">1</b><span>～</span><b class="gs-hi">100</b></div>
      <div class="gs-tries"></div>
      <div class="gs-input">_</div>
      <div class="gs-history"></div>
      <div class="arcade-deck gs-pad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="ab ab-blue" data-n="${n}"><span>${n}</span></button>`).join("")}
        <button class="ab ab-yellow" data-n="del" aria-label="刪除"><span>刪</span></button><button class="ab ab-blue" data-n="0"><span>0</span></button><button class="ab ab-red" data-n="ok"><span>猜！</span></button>
      </div>
    </div>`;
  root.querySelector(".gs-pet").prepend(petCanvas);
  const $ = (s) => root.querySelector(s);
  const say = (t) => ($(".gs-bubble").textContent = t);
  say(`${petName} 心裡想了一個數字，猜猜看！`);

  function render() {
    $(".gs-lo").textContent = lo;
    $(".gs-hi").textContent = hi;
    $(".gs-input").textContent = input || "_";
    $(".gs-tries").textContent = `還剩 ${MAX_TRIES - tries} 次　猜中可得 ${coinsFor(tries + 1)} 金幣`;
  }

  function guess() {
    if (over) return;
    const n = Number(input);
    input = "";
    if (!n || n < lo || n > hi) { sfx("error"); say(`要猜 ${lo}～${hi} 之間的數字喔！`); return render(); }
    tries++;
    const chip = document.createElement("span");
    chip.textContent = n;
    if (n === secret) {
      over = true;
      chip.className = "hit";
      sfx("line");
      $(".gs-history").append(chip);
      say(`答對了！就是 ${secret}！`);
      $(".gs-lo").textContent = $(".gs-hi").textContent = secret;
      onScore(tries);
      onEnd({ score: tries, coins: coinsFor(tries), text: `第 ${tries} 次就猜中了 ${secret}！` });
      return;
    }
    if (n < secret) lo = n + 1; else hi = n - 1;
    chip.className = n < secret ? "low" : "high";
    sfx(n < secret ? "pickup" : "place");
    $(".gs-history").append(chip);
    const close = Math.abs(n - secret) <= 5;
    say(`${n < secret ? "太小了" : "太大了"}！${close ? "不過很接近囉～" : ""}`);
    if (tries >= MAX_TRIES) {
      over = true;
      say(`沒猜到…答案是 ${secret}`);
      onEnd({ score: null, coins: 1, text: `7 次都沒猜中，答案是 ${secret}（安慰獎 1 金幣）` });
      return;
    }
    render();
  }

  root.querySelectorAll(".gs-pad .ab").forEach((b) => (b.onclick = () => {
    if (b.dataset.n !== "ok") sfx("move");
    const k = b.dataset.n;
    if (over) return;
    if (k === "del") input = input.slice(0, -1);
    else if (k === "ok") return guess();
    else if (input.length < 3) input = (input + k).replace(/^0+/, "");
    render();
  }));
  const onKey = (e) => {
    if (/^[0-9]$/.test(e.key) && input.length < 3) { input = (input + e.key).replace(/^0+/, ""); render(); }
    else if (e.key === "Backspace") { input = input.slice(0, -1); render(); }
    else if (e.key === "Enter") guess();
  };
  addEventListener("keydown", onKey);
  render();
  onScore(0);
  return { destroy() { over = true; removeEventListener("keydown", onKey); }, _secret: secret };
}
