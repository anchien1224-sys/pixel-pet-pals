// ============================================================
//  8-bit 音效和小遊戲音樂：全部用程式即時合成，不用音檔
//    sfx("buy")       播一個音效
//    music(true/false) 小遊戲的背景音樂
//    設定存在這支手機上（pp_sound / pp_music），預設都開著
// ============================================================

let ac = null, master = null;
const pref = (k) => localStorage.getItem(k) !== "0";
let soundOn = pref("pp_sound"), musicOn = pref("pp_music");

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.22;
    master.connect(ac.destination);
  }
  if (ac.state === "suspended") ac.resume();
  return ac;
}

// iPhone 要等使用者碰一下螢幕才能出聲
export function unlockAudio() {
  const a = ctx();
  if (!a) return;
  const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource();
  s.buffer = b; s.connect(master); s.start(0);
}

// 一個音：波形、頻率、長度、音量，可以滑音（to）
function tone(t0, freq, dur, { type = "square", vol = 0.5, to = null, out = master } = {}) {
  const a = ac, o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(out);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(t0, dur, vol = 0.3) {
  const a = ac, len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource(), g = a.createGain();
  s.buffer = buf; g.gain.value = vol;
  s.connect(g); g.connect(master); s.start(t0);
}

const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI 音高 → 頻率
const seq = (t, notes, step, opt) => notes.forEach((n, i) => n && tone(t + i * step, N(n), step * 0.95, opt));

const SFX = {
  tap: (t) => tone(t, 1100, 0.035, { vol: 0.18 }),
  coin: (t) => { tone(t, N(83), 0.07, { vol: 0.35 }); tone(t + 0.07, N(88), 0.18, { vol: 0.35 }); },
  buy: (t) => seq(t, [72, 76, 79, 84], 0.06, { vol: 0.35 }),
  wear: (t) => seq(t, [79, 84, 88], 0.07, { type: "triangle", vol: 0.5 }),
  place: (t) => { tone(t, 220, 0.08, { type: "triangle", vol: 0.5, to: 120 }); },
  pickup: (t) => tone(t, 300, 0.08, { type: "triangle", vol: 0.45, to: 600 }),
  shutter: (t) => { noise(t, 0.05, 0.4); tone(t + 0.05, 1600, 0.04, { vol: 0.2 }); noise(t + 0.09, 0.04, 0.25); },
  feed: (t) => seq(t, [67, 71, 74, 79], 0.07, { type: "triangle", vol: 0.55 }),
  eat: (t) => { for (let i = 0; i < 3; i++) tone(t + i * 0.12, 260 + i * 40, 0.06, { vol: 0.3, to: 180 }); },
  heart: (t) => { tone(t, N(81), 0.06, { vol: 0.3 }); tone(t + 0.06, N(86), 0.12, { vol: 0.3 }); },
  levelup: (t) => { seq(t, [72, 76, 79, 84, 79, 84, 88], 0.09, { vol: 0.35 }); tone(t + 0.63, N(91), 0.4, { vol: 0.3 }); },
  prize: (t) => { seq(t, [76, 79, 84, 88], 0.08, { vol: 0.35 }); tone(t + 0.32, N(91), 0.35, { type: "triangle", vol: 0.5 }); },
  super: (t) => { seq(t, [72, 76, 79, 84, 88, 91, 96], 0.06, { vol: 0.32 }); seq(t + 0.45, [84, 0, 88, 91], 0.1, { type: "triangle", vol: 0.5 }); },
  fail: (t) => { tone(t, 330, 0.18, { vol: 0.35, to: 160 }); tone(t + 0.2, 220, 0.3, { vol: 0.35, to: 90 }); },
  error: (t) => { tone(t, 180, 0.09, { vol: 0.3 }); tone(t + 0.11, 150, 0.14, { vol: 0.3 }); },
  pet: (t) => { tone(t, N(84), 0.07, { type: "triangle", vol: 0.5 }); tone(t + 0.08, N(88), 0.1, { type: "triangle", vol: 0.5 }); },
  move: (t) => tone(t, 520, 0.025, { vol: 0.12 }),
  rotate: (t) => tone(t, 700, 0.04, { vol: 0.15, to: 900 }),
  drop: (t) => { tone(t, 400, 0.09, { vol: 0.3, to: 90 }); noise(t + 0.06, 0.05, 0.2); },
  line: (t) => seq(t, [84, 88, 91, 96], 0.05, { vol: 0.32 }),
  over: (t) => seq(t, [72, 67, 64, 60], 0.16, { type: "triangle", vol: 0.55 }),
  throw: (t) => tone(t, 250, 0.15, { type: "triangle", vol: 0.4, to: 700 }),
  score: (t) => { tone(t, N(84), 0.06, { vol: 0.3 }); tone(t + 0.06, N(91), 0.14, { vol: 0.3 }); },
  grab: (t) => { tone(t, 180, 0.12, { vol: 0.35, to: 120 }); noise(t + 0.1, 0.05, 0.2); },
  whirr: (t) => { for (let i = 0; i < 6; i++) tone(t + i * 0.09, 320 + (i % 2) * 60, 0.07, { vol: 0.18 }); },
  // 麻糬跳跳
  bounce: (t) => tone(t, 330, 0.07, { vol: 0.16, to: 560 }),
  spring: (t) => tone(t, 300, 0.22, { vol: 0.3, to: 1000 }),
  crack: (t) => { noise(t, 0.09, 0.35); tone(t, 180, 0.08, { vol: 0.2, to: 90 }); },
  // 跟我做：6 個動作各一個音（Do Re Mi Sol La 高音 Do）
  note0: (t) => tone(t, N(72), 0.16, { vol: 0.35 }),
  note1: (t) => tone(t, N(74), 0.16, { vol: 0.35 }),
  note2: (t) => tone(t, N(76), 0.16, { vol: 0.35 }),
  note3: (t) => tone(t, N(79), 0.16, { vol: 0.35 }),
  note4: (t) => tone(t, N(81), 0.16, { vol: 0.35 }),
  note5: (t) => tone(t, N(84), 0.16, { vol: 0.35 }),
  stack: (t) => { tone(t, 260, 0.07, { type: "triangle", vol: 0.5, to: 170 }); noise(t, 0.03, 0.15); },
  cut: (t) => { tone(t, 300, 0.12, { type: "triangle", vol: 0.45, to: 120 }); noise(t, 0.05, 0.2); },
  perfect: (t) => { tone(t, N(84), 0.06, { vol: 0.3 }); tone(t + 0.06, N(91), 0.1, { vol: 0.3 }); },
  fall: (t) => tone(t, 620, 0.55, { type: "triangle", vol: 0.35, to: 110 }),
  pop: (t) => { tone(t, 600, 0.06, { vol: 0.35, to: 1400 }); noise(t + 0.02, 0.05, 0.2); },
  hatch: (t) => { noise(t, 0.08, 0.3); noise(t + 0.18, 0.08, 0.3); seq(t + 0.36, [72, 76, 79, 84], 0.08, { vol: 0.35 }); },
};

export function sfx(name) {
  if (!soundOn || !SFX[name]) return;
  const a = ctx();
  if (!a) return;
  try { SFX[name](a.currentTime + 0.01); } catch { /* 有些舊手機不支援，安靜就好 */ }
}

// ---------------- 寵物表情動作的音效 ----------------
// 名字跟 moods.js 的 ACTS 一樣；招牌動作用寵物種類的名字（special-…）
const TRI = { type: "triangle", vol: 0.5 };
const PET_SFX = {
  laugh: (t) => [84, 81, 84, 81, 86].forEach((n, i) => tone(t + i * 0.13, N(n), 0.09, { vol: 0.3, to: N(n - 4) })),
  dance: (t) => { seq(t, [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84], 0.2, { vol: 0.26 }); for (let i = 0; i < 6; i++) noise(t + i * 0.4, 0.04, 0.15); },
  sing: (t) => seq(t, [79, 81, 83, 86, 83, 81, 79], 0.3, { type: "triangle", vol: 0.55 }),
  love: (t) => { seq(t, [76, 80, 83, 88], 0.09, TRI); tone(t + 0.45, N(88), 0.12, { vol: 0.2 }); tone(t + 0.6, N(92), 0.25, { vol: 0.2 }); },
  shy: (t) => { tone(t, N(79), 0.16, { ...TRI, to: N(83) }); tone(t + 0.22, N(83), 0.26, { ...TRI, to: N(76) }); },
  wink: (t) => { tone(t + 0.35, N(91), 0.06, { vol: 0.3 }); tone(t + 0.42, N(96), 0.22, { vol: 0.28 }); },
  shock: (t) => { tone(t, 300, 0.1, { vol: 0.35, to: 1300 }); tone(t + 0.12, 1300, 0.2, { vol: 0.25, to: 900 }); },
  angry: (t) => { for (let i = 0; i < 3; i++) { tone(t + i * 0.4, 190, 0.16, { vol: 0.35, to: 110 }); noise(t + i * 0.4, 0.06, 0.25); } },
  cry: (t) => { for (let i = 0; i < 3; i++) tone(t + i * 0.55, N(76 - i), 0.42, { ...TRI, to: N(69 - i) }); },
  dizzy: (t) => { for (let i = 0; i < 6; i++) tone(t + i * 0.2, i % 2 ? 620 : 420, 0.2, { ...TRI, vol: 0.4, to: i % 2 ? 420 : 620 }); tone(t + 1.25, 500, 0.7, { ...TRI, vol: 0.4, to: 150 }); },
  roll: (t) => { for (let i = 0; i < 4; i++) tone(t + i * 0.24, 260 + i * 60, 0.2, { ...TRI, to: 420 + i * 60 }); for (let i = 0; i < 4; i++) tone(t + 1.3 + i * 0.24, 480 - i * 60, 0.2, { ...TRI, to: 300 - i * 40 }); },
  jump: (t) => { tone(t + 0.35, 280, 0.4, { vol: 0.3, to: 1100 }); tone(t + 1.3, 220, 0.09, { ...TRI, to: 110 }); noise(t + 1.3, 0.05, 0.2); },
  peek: (t) => [0, 0.7, 1.4, 2.1].forEach((d, i) => tone(t + d, i % 2 ? N(79) : N(74), 0.1, { ...TRI, to: i % 2 ? N(81) : N(76) })),
  think: (t) => { tone(t, N(67), 0.3, { ...TRI, to: N(64) }); [0.9, 1.15, 1.4].forEach((d) => tone(t + d, N(72), 0.05, { vol: 0.2 })); tone(t + 1.8, N(76), 0.09, { vol: 0.25 }); tone(t + 1.9, N(83), 0.22, { vol: 0.25 }); },
  proud: (t) => { seq(t, [72, 72, 72], 0.1, { vol: 0.28 }); tone(t + 0.32, N(79), 0.45, { vol: 0.3 }); },
  wow: (t) => seq(t, [79, 83, 86, 91, 95, 98], 0.07, { vol: 0.25 }),
  doze: (t) => { for (let i = 0; i < 2; i++) { tone(t + 0.3 + i * 1.2, 130, 0.5, { ...TRI, to: 190 }); tone(t + 0.9 + i * 1.2, 520, 0.4, { ...TRI, vol: 0.25, to: 300 }); } tone(t + 3, 400, 0.12, { vol: 0.3, to: 1100 }); },
  hungry: (t) => { for (let i = 0; i < 5; i++) tone(t + i * 0.13, 150 + (i % 2) * 50, 0.12, { ...TRI, vol: 0.6, to: 95 }); tone(t + 1, N(72), 0.5, { ...TRI, to: N(65) }); },
  yum: (t) => { for (let i = 0; i < 3; i++) tone(t + i * 0.13, 280 + i * 40, 0.06, { vol: 0.28, to: 180 }); seq(t + 0.5, [79, 84, 88], 0.1, TRI); },
  yawn: (t) => { tone(t + 0.2, 330, 0.6, { ...TRI, to: 560 }); tone(t + 0.8, 560, 0.7, { ...TRI, to: 200 }); },
  sneeze: (t) => { tone(t, 420, 0.22, { ...TRI, vol: 0.35, to: 620 }); tone(t + 0.3, 460, 0.24, { ...TRI, vol: 0.4, to: 760 }); noise(t + 0.65, 0.2, 0.6); tone(t + 0.65, 900, 0.16, { vol: 0.35, to: 200 }); },
  stretch: (t) => { tone(t, 260, 0.8, { ...TRI, to: 620 }); tone(t + 0.95, N(84), 0.14, { ...TRI, to: N(79) }); },
  tickle: (t) => [88, 84, 89, 85, 90, 86, 91, 87].forEach((n, i) => tone(t + i * 0.1, N(n), 0.07, { vol: 0.26, to: N(n - 3) })),
  petted: (t) => { for (let i = 0; i < 6; i++) tone(t + i * 0.14, 150, 0.1, { ...TRI, vol: 0.35, to: 120 }); tone(t + 0.95, N(81), 0.12, TRI); tone(t + 1.08, N(86), 0.25, TRI); },
  "special-mochi": (t) => { tone(t + 0.2, 420, 0.35, { ...TRI, to: 90 }); tone(t + 1.95, 160, 0.2, { ...TRI, to: 640 }); tone(t + 2.2, N(84), 0.12, { vol: 0.25 }); },
  "special-shiba": (t) => { for (let i = 0; i < 5; i++) tone(t + i * 0.35, 380, 0.3, { ...TRI, vol: 0.35, to: 760 }); [2.0, 2.25].forEach((d) => { tone(t + d, 640, 0.1, { vol: 0.35, to: 280 }); noise(t + d, 0.05, 0.25); }); },
  "special-rat": (t) => { for (let i = 0; i < 4; i++) noise(t + i * 0.4, 0.14, 0.18); [1.8, 1.95].forEach((d) => tone(t + d, N(96), 0.08, { vol: 0.22, to: N(101) })); },
  "special-slime": (t) => { for (let i = 0; i < 4; i++) { tone(t + i * 0.7, 170, 0.16, { ...TRI, to: 90 }); tone(t + i * 0.7 + 0.2, 200, 0.2, { ...TRI, to: 700 }); } },
  "special-cat": (t) => { [0.2, 0.5, 0.8].forEach((d) => tone(t + d, N(60), 0.05, { ...TRI, vol: 0.4 })); tone(t + 1.3, 500, 0.16, { vol: 0.28, to: 950 }); tone(t + 1.46, 950, 0.34, { vol: 0.26, to: 480 }); },
  "special-rabbit": (t) => [0, 0.72, 1.45].forEach((d, i) => { tone(t + d, 320 + i * 80, 0.24, { vol: 0.28, to: 900 + i * 180 }); tone(t + d + 0.5, 200, 0.07, { ...TRI, to: 120 }); }),
  "special-penguin": (t) => { noise(t + 0.4, 1.0, 0.25); tone(t + 0.4, 900, 1.0, { ...TRI, vol: 0.35, to: 260 }); tone(t + 2.35, N(79), 0.09, { vol: 0.28 }); tone(t + 2.45, N(84), 0.18, { vol: 0.28 }); },
  "special-otter": (t) => { [0, 0.16, 0.32].forEach((d) => { tone(t + d, 1500, 0.04, { ...TRI, vol: 0.5 }); noise(t + d, 0.02, 0.25); }); seq(t + 0.6, [74, 78, 81, 86, 81, 78, 74], 0.22, TRI); },
  "special-dino": (t) => { tone(t + 0.7, 120, 0.9, { type: "sawtooth", vol: 0.6, to: 60 }); tone(t + 0.7, 187, 0.85, { vol: 0.3, to: 85 }); noise(t + 0.7, 0.8, 0.35); },
  "special-unicorn": (t) => { seq(t + 0.2, [72, 76, 79, 83, 86, 88, 91, 95], 0.1, TRI); seq(t + 1.1, [96, 0, 98, 0, 103], 0.09, { vol: 0.18 }); },
  "special-dragon": (t) => { tone(t, 180, 0.6, { ...TRI, vol: 0.35, to: 420 }); noise(t + 0.78, 1.0, 0.6); tone(t + 0.78, 240, 0.95, { type: "sawtooth", vol: 0.35, to: 70 }); },
};
export const PET_SFX_NAMES = Object.keys(PET_SFX); // 給測試用
let petBus = null;
// 一次只播一個寵物音效：換動作時上一個先停掉，連點才不會吵成一團
export function petSfx(name) {
  petSfxStop();
  if (!soundOn || !PET_SFX[name]) return;
  const a = ctx();
  if (!a) return;
  const main = master;
  petBus = a.createGain(); petBus.connect(main);
  master = petBus; // tone、noise 這段時間先接到寵物自己的音量
  try { PET_SFX[name](a.currentTime + 0.01); } catch { /* 有些舊手機不支援，安靜就好 */ } finally { master = main; }
}
export function petSfxStop() {
  if (!petBus) return;
  const b = petBus; petBus = null;
  b.gain.setTargetAtTime(0.0001, ac.currentTime, 0.02);
  setTimeout(() => b.disconnect(), 150);
}

// ---------------- 小遊戲音樂：短短的 8-bit 循環 ----------------
const TUNE = {
  bpm: 132,
  lead: [76, 0, 79, 81, 79, 0, 76, 74, 72, 0, 74, 76, 74, 0, 0, 0, 76, 0, 79, 81, 84, 0, 81, 79, 76, 0, 74, 72, 74, 0, 0, 0],
  bass: [48, 0, 55, 0, 45, 0, 52, 0, 41, 0, 48, 0, 43, 0, 50, 0, 48, 0, 55, 0, 45, 0, 52, 0, 41, 0, 43, 0, 48, 0, 0, 0],
};
let musicTimer = 0, musicWanted = false, musicBus = null, nextT = 0, stepI = 0;

function scheduleMusic() {
  const a = ac, step = 60 / TUNE.bpm / 2;
  while (nextT < a.currentTime + 0.25) {
    const i = stepI % TUNE.lead.length;
    if (TUNE.lead[i]) tone(nextT, N(TUNE.lead[i]), step * 0.9, { vol: 0.16, out: musicBus });
    if (TUNE.bass[i]) tone(nextT, N(TUNE.bass[i]), step * 1.8, { type: "triangle", vol: 0.32, out: musicBus });
    if (i % 4 === 0) tone(nextT, 90, 0.05, { type: "sine", vol: 0.25, to: 50, out: musicBus });
    nextT += step; stepI++;
  }
}

export function music(on) {
  musicWanted = on;
  clearInterval(musicTimer); musicTimer = 0;
  if (musicBus) { const b = musicBus; b.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05); setTimeout(() => b.disconnect(), 300); musicBus = null; }
  if (!on || !musicOn || document.hidden) return;
  const a = ctx();
  if (!a) return;
  musicBus = a.createGain(); musicBus.gain.value = 0.7; musicBus.connect(master);
  nextT = a.currentTime + 0.05; stepI = 0;
  scheduleMusic();
  musicTimer = setInterval(scheduleMusic, 100);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) { const w = musicWanted; music(false); musicWanted = w; }
  else if (musicWanted) music(true);
});

export const soundSettings = {
  get sound() { return soundOn; },
  get music() { return musicOn; },
  setSound(v) { soundOn = v; localStorage.setItem("pp_sound", v ? "1" : "0"); if (v) sfx("tap"); },
  setMusic(v) { musicOn = v; localStorage.setItem("pp_music", v ? "1" : "0"); if (musicWanted) music(true); },
};
