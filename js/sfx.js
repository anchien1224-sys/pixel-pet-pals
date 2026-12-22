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
