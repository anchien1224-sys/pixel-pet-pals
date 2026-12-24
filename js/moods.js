// ============================================================
//  寵物的表情和動作
//  表情 = 暫時換掉眼睛和嘴巴那幾格，不會改到 sprites.js 的造型
//  想加新動作？在 ACTS 裡照格式多寫一個就好。
// ============================================================

// ---------------- 表情 ----------------
// 眼睛圖案（左眼；右眼會自動左右相反）。寬 3 格，最下面一排對齊原本眼睛的最下面。
//   E 眼睛線條　W 白色　R 愛心色　o 換成毛色　. 不動
const EYES = {
  closed: ["EEE"],
  happy: [".E.", "E.E"], // ^ ^
  calm: ["E.E", ".E."], // 舒服地閉著眼
  half: ["EEE", ".E."], // 想睡
  big: ["WWE", "WEE", "EEE"], // 亮晶晶（反光固定在左上，右眼不用相反）
  shock: ["EEE", "EWE", "EEE"], // 嚇到
  squint: ["EE.", "..E", "EE."], // > <
  dizzy: ["E.E", ".E.", "E.E"], // x x
  love: ["R.R", "RRR", ".R."],
  angry: ["E..", "EEE", ".EE"],
  sad: ["..E", "EEE", "EWE"],
};
// 眼睛只有 2 格寬的（大多是小時候）用小一點的，不然臉會被眼睛塞滿
const EYES2 = {
  big: [".WE", ".EE", ".EE"],
  angry: ["E..", ".EE", ".EE"],
  sad: ["..E", ".EE", ".WE"],
};
const WHITE = "#ffffff", MOUTH = "#8c2440", TONGUE = "#ff7d95", TEAR = "#62c4ff", BLUSH = "#ff7088";
const LOVE = { dragon: "#ffd3de", mochi: "#d3154c", shiba: "#ff7ba3", cat: "#e0245a" }; // 愛心要和毛色分得開

// 嘴巴的位置：眼睛下面、中間那條黑線。沒有黑線的寵物寫在這裡 [小時候, 長大]
const MOUTHS = {
  unicorn: [{ x: 7, w: 2, y: 11 }, { x: 7, w: 2, y: 11 }],
  otter: [{ x: 7, w: 2, y: 9, flat: true }, { x: 7, w: 2, y: 10 }],
  penguin: [{ x: 7, w: 2, y: 9, beak: true }, { x: 7, w: 2, y: 10, beak: true }],
};
const spots = new Map(); // 每張圖只要找一次
function faceSpots(rows, species, baby) {
  if (spots.has(rows)) return spots.get(rows);
  const eyes = [null, null];
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== "E" && ch !== "H") return;
    const e = (eyes[x < 8 ? 0 : 1] ||= { x0: x, x1: x, y0: y, y1: y });
    e.x0 = Math.min(e.x0, x); e.x1 = Math.max(e.x1, x); e.y1 = Math.max(e.y1, y);
  }));
  let mouth = MOUTHS[species]?.[baby ? 0 : 1];
  if (!mouth) for (let y = eyes[0].y1; y <= eyes[0].y1 + 3; y++) {
    if (rows[y][7] !== "K" || rows[y][8] !== "K") { if (mouth) break; continue; }
    let a = 7, b = 8;
    while (rows[y][a - 1] === "K") a--;
    while (rows[y][b + 1] === "K") b++;
    mouth = { x: a, w: b - a + 1, y };
  }
  const out = { eyes, mouth };
  spots.set(rows, out);
  return out;
}

// face = { eyes, eyeR（右眼不一樣時）, look（眼珠往旁邊移 -1 / 1）, mouth, blush, tear（0、1、2 眼淚的位置） }
export function drawFace(rows, sp, pal, px, face, species, baby) {
  const { eyes, mouth } = faceSpots(rows, species, baby);
  const col = { E: sp.lid ? "#cbc8de" : pal.K, W: WHITE, R: LOVE[species] || "#ff3d6e" }; // 黑毛要用淺色的線才看得到
  eyes.forEach((e, i) => {
    const kind = i && face.eyeR ? face.eyeR : face.eyes;
    if (!EYES[kind] && !face.look) return;
    // 先把原本的眼睛擦掉
    for (let y = e.y0; y <= e.y1; y++) for (let x = e.x0; x <= e.x1; x++) px(x, y, pal[sp.body]);
    if (!EYES[kind]) { // 眼珠往旁邊看
      for (let y = e.y0; y <= e.y1; y++) for (let x = e.x0; x <= e.x1; x++) {
        const to = rows[y][x + face.look];
        if (/[EH]/.test(to) || pal[to] === pal[sp.body]) px(x + face.look, y, pal[rows[y][x]]); // 不要畫到嘴巴上
      }
      return;
    }
    const x0 = i ? e.x0 : e.x1 - 2, small = e.x1 - e.x0 < 2, art = (small && EYES2[kind]) || EYES[kind], y0 = e.y1 - art.length + 1;
    const solid = ["big", "shock", "sad", "angry"].includes(kind); // 整顆的眼睛用原本的眼珠顏色
    const flip = i && !(kind === "big" && !small);
    art.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch !== ".") px(x0 + (flip ? 2 - x : x), y0 + y, ch === "E" && solid ? pal.E : col[ch]);
    }));
  });
  if (face.blush) eyes.forEach((e, i) => { for (const d of [0, 1]) px(i ? e.x1 - d : e.x0 + d, e.y1 + 1, BLUSH); });
  if (face.tear != null) eyes.forEach((e, i) => {
    const x = i ? e.x1 : e.x0;
    for (let d = 1; d <= 1 + face.tear; d++) px(x, e.y1 + d, TEAR);
  });
  if (face.mouth && mouth) drawMouth(mouth, face.mouth, px, pal, pal[sp.body]);
}

function drawMouth(m, kind, px, pal, body) {
  const K = pal.K, a = m.w >= 4 ? m.x : m.x - 1, b = m.w >= 4 ? m.x + m.w - 1 : m.x + m.w; // 張開時最左、最右一格
  const row = (x0, x1, y, c) => { for (let x = x0; x <= x1; x++) px(x, y, c); };
  if (m.beak) { // 企鵝的嘴巴是尖嘴：下半部往下張開
    if (kind === "open" || kind === "o") { row(m.x, m.x + 1, m.y, MOUTH); row(m.x, m.x + 1, m.y + 1, pal.o); }
    return;
  }
  if (kind === "open") { row(a, b, m.y, K); row(a, b, m.y + 1, K); row(a + 1, b - 1, m.y + 1, TONGUE); row(a + 1, b - 1, m.y + 2, K); }
  else if (kind === "o") { row(m.x, m.x + m.w - 1, m.y, K); row(m.x, m.x + m.w - 1, m.y + 1, MOUTH); }
  else if (m.w >= 4 && kind === "smile") { px(a - 1, m.y - 1, K); px(b + 1, m.y - 1, K); }
  else if (m.w >= 4 && kind === "frown") { px(a - 1, m.y - 1, body); px(b + 1, m.y - 1, body); px(a - 1, m.y + 1, K); px(b + 1, m.y + 1, K); }
  else if (m.flat && kind === "smile") return;
  else if (kind === "smile") { row(a + 1, b - 1, m.y, K); px(a, m.y - 1, K); px(b, m.y - 1, K); }
  else if (kind === "frown") { row(a + 1, b - 1, m.y, K); px(a, m.y + 1, K); px(b, m.y + 1, K); }
  else if (kind === "tongue") { row(a + 1, b - 1, m.y, K); row(m.x, m.x + 1, m.y + 1, TONGUE); }
}

// ---------------- 頭旁邊冒出來的小圖 ----------------
const EMOTE_COLORS = { K: "#1a1423", R: "#ff4d6d", r: "#ffb3c1", Y: "#ffd84d", B: "#62c4ff", W: "#ffffff", O: "#ff8a2e", P: "#b48cf2", G: "#7cd66f" };
const EMOTES = {
  heart: [".KK.KK.", "KRRKRRK", "KRrRRRK", "KRRRRRK", ".KRRRK.", "..KRK..", "...K..."],
  broken: ["..KKK..", ".KBBBK.", ".KBWBK.", ".KBBBK.", "..KBK..", "...K...", "......."],
  bang: ["..KKK..", "..KYK..", "..KYK..", "..KYK..", "..KKK..", "..KYK..", "..KKK.."],
  ask: [".KKKKK.", "KYYYYYK", "KKKKYYK", "..KYYK.", "..KKK..", "..KYK..", "..KKK.."],
  anger: ["..K.K..", ".RK.KR.", "KKR.RKK", ".......", "KKR.RKK", ".RK.KR.", "..K.K.."].map((r) => r.replace(/K/g, "R")),
  sweat: ["...K...", "..KBK..", ".KBBK..", "KBWBBK.", "KBBBBK.", ".KKKK..", "......."],
  note: ["..KKKKK", "..KPPPK", "..KPKPK", "..KPKPK", "KKPKKPK", "KPPKPPK", "KKKKKKK"],
  star: ["...K...", "..KYK..", "KKYYYKK", "KYYYYYK", ".KYYYK.", "KYYKYYK", "KKK.KKK"],
  dots: [".......", ".......", "KKKKKKK", "KWKWKWK", "KKKKKKK", ".......", "......."],
  zz: ["KKKKKKK", "KWWWWWK", "KKKKWKK", "..KWKK.", "KKWKKKK", "KWWWWWK", "KKKKKKK"],
  swirl: [".KKKKK.", "KYYYYYK", "KYKKKYK", "KYKYKYK", "KYKYYYK", "KYKKKK.", ".KYYYYK"],
  meat: [".KKKK..", "KOOOOK.", "KOrOOK.", "KOOOOK.", ".KKKWK.", "....KWK", ".....KK"],
};
export function pixelArt(rows, colors = EMOTE_COLORS) {
  const cv = document.createElement("canvas");
  cv.width = rows[0].length; cv.height = rows.length;
  const c = cv.getContext("2d");
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ".") { c.fillStyle = colors[ch]; c.fillRect(x, y, 1, 1); } }));
  return cv;
}
export const emoteArt = (name) => pixelArt(EMOTES[name]);

// 招牌動作的道具（畫在寵物旁邊）
export const PROPS = {
  fire: [
    ["......OOO..", "..OOOOYYYO.", "OYYYYWWYYYO", "..OOOOYYYO.", "......OOO.."],
    [".....OO.O..", ".OOOYYYO.O.", "OYYYWWWYYO.", ".OOOYYYOO..", ".....OOO.O."],
  ],
  roar: [["K.....", ".K..K.", "..K..K", "..K..K", ".K..K.", "K....."], [".K....", "..K..K", "...K.K", "...K.K", "..K..K", ".K...."]].map((f) => f.map((r) => r.replace(/K/g, "W"))),
};

// ---------------- 動作 ----------------
//   音效寫在 sfx.js 的 PET_SFX，用一樣的名字
//   name 名字　cls 身體怎麼動（css 的 q-…）　ms 多久　face 表情（一格一格換，fms 是換的速度）
//   emote 頭旁邊的小圖　say 說的話　sit: true 坐著的時候也可以做　auto: false 不會自己做，要互動才會
const f = (eyes, mouth, more) => ({ eyes, mouth, ...more });
export const ACTS = {
  laugh: { name: "開心大笑", cls: "q-hop", ms: 1500, fms: 180, face: [f("happy", "open"), f("happy", "smile")], emote: "star", say: ["哈哈哈！", "好開心～", "嘿嘿嘿！"], sit: true },
  dance: { name: "跳舞", cls: "q-dance", ms: 3200, fms: 400, face: [f("happy", "open"), f("happy", "smile")], emote: "note", say: ["跟我一起跳！", "扭一扭～", "♪～♪～"], notes: true },
  sing: { name: "唱歌", cls: "q-sway", ms: 3000, fms: 300, face: [f("calm", "open"), f("calm", "o"), f("calm", "open"), f("calm", "smile")], emote: "note", say: ["啦啦啦～♪", "♪～嗚～♪"], notes: true, sit: true },
  love: { name: "愛心眼", cls: "q-pulse", ms: 2200, face: [f("love", "smile", { blush: true })], emote: "heart", say: ["最喜歡你了！", "愛你喔～"], hearts: true, sit: true },
  shy: { name: "害羞", cls: "q-wiggle", ms: 2200, fms: 700, face: [f("squint", "smile", { blush: true }), f("calm", "smile", { blush: true })], emote: "heart", say: ["不要一直看啦…", "好害羞～"], sit: true },
  wink: { name: "眨眼", cls: "q-tilt", ms: 1500, fms: 350, face: [{}, f("", "smile", { eyeR: "happy" }), f("", "smile", { eyeR: "happy" }), f("", "smile", { eyeR: "happy" }), {}], emote: "star", say: ["啾咪！", "嘿～"], sit: true },
  shock: { name: "嚇一跳", cls: "q-startle", ms: 1500, face: [f("shock", "o")], emote: "bang", say: ["哇！", "嚇我一跳！"] },
  angry: { name: "氣噗噗", cls: "q-stomp", ms: 2000, face: [f("angry", "frown", { blush: true })], emote: "anger", say: ["哼！", "氣氣氣！"], auto: false },
  cry: { name: "哭哭", cls: "q-tremble", ms: 2600, fms: 260, face: [f("sad", "frown", { tear: 0 }), f("sad", "frown", { tear: 1 }), f("sad", "frown", { tear: 2 })], emote: "broken", say: ["嗚嗚嗚…", "嗚…陪我玩嘛"] },
  dizzy: { name: "轉到頭暈", cls: "q-dizzy", ms: 3000, fms: 750, face: [f("happy", "smile"), f("dizzy", "o"), f("dizzy", "open"), f("dizzy", "o")], emote: "swirl", say: ["轉圈圈～…好暈…", "世界在轉～"] },
  roll: { name: "打滾", cls: "q-roll", ms: 2400, fms: 300, face: [f("happy", "open")], emote: "note", say: ["滾滾滾～", "翻一圈！"] },
  jump: { name: "跳高高", cls: "q-jump", ms: 1800, fms: 450, face: [f("closed", "smile"), f("big", "open"), f("big", "open"), f("happy", "open")], emote: "star", say: ["看我跳多高！", "嘿咻！"] },
  peek: { name: "東張西望", cls: "", ms: 2800, fms: 700, face: [{ look: -1 }, { look: 1 }, { look: -1 }, { look: 1 }], emote: "ask", say: ["有誰在嗎？", "那是什麼？"], sit: true },
  think: { name: "想事情", cls: "q-tilt", ms: 2600, fms: 900, face: [{ look: 1 }, f("closed", ""), f("big", "o")], emote: "dots", say: ["嗯…", "我想想喔…"], sit: true },
  proud: { name: "得意", cls: "q-proud", ms: 2000, face: [f("closed", "smile", { blush: true })], emote: "star", say: ["我超厲害！", "哼哼～"] },
  wow: { name: "眼睛發亮", cls: "q-pulse", ms: 1800, face: [f("big", "open")], emote: "star", say: ["哇～～！", "好棒喔！"], sit: true },
  doze: { name: "打瞌睡", cls: "q-doze", ms: 3600, fms: 600, face: [f("half", ""), f("closed", ""), f("closed", "o"), f("closed", ""), f("closed", "o"), f("shock", "o")], emote: "zz", say: ["好想睡…"], sit: true },
  hungry: { name: "肚子餓", cls: "q-tremble", ms: 2400, fms: 600, face: [f("sad", "frown"), f("sad", "o")], emote: "meat", say: ["咕嚕咕嚕…", "想吃東西…"] },
  yum: { name: "吃飽飽", cls: "q-pulse", ms: 2000, fms: 250, face: [f("happy", "tongue", { blush: true }), f("happy", "smile", { blush: true })], emote: "heart", say: ["好好吃！", "吃飽了～"], auto: false },
  yawn: { name: "打呵欠", cls: "q-yawn", ms: 1800, fms: 450, face: [f("half", ""), f("closed", "open"), f("closed", "open"), f("half", "")], say: ["呼啊～"], sit: true },
  sneeze: { name: "打噴嚏", cls: "q-sneeze2", ms: 1300, fms: 325, face: [f("half", "o"), f("half", "o"), f("squint", "open"), f("sad", "")], emote: "sweat", say: ["哈…哈啾！"] },
  stretch: { name: "伸懶腰", cls: "q-stretch", ms: 1600, face: [f("squint", "smile")], say: ["伸懶腰～"] },
  tickle: { name: "怕癢", cls: "q-tickle", ms: 1800, fms: 150, face: [f("squint", "open"), f("happy", "open")], emote: "sweat", say: ["好癢！哈哈哈！", "不要搔我啦～"], auto: false },
  petted: { name: "被摸摸", cls: "q-sway", ms: 1800, face: [f("calm", "smile", { blush: true })], emote: "heart", say: ["好舒服～", "再摸摸！"], hearts: true, auto: false },
};

// 每種寵物自己的招牌動作
export const SPECIAL = {
  mochi: { name: "變成麻糬餅", cls: "q-flat", ms: 2600, fms: 650, face: [f("happy", "smile"), f("calm", ""), f("calm", ""), f("happy", "open")], say: ["攤～平～", "軟綿綿～"] },
  shiba: { name: "追自己的尾巴", cls: "q-chase", ms: 2800, fms: 200, face: [f("big", "open"), f("happy", "tongue")], emote: "bang", say: ["尾巴別跑！汪！"] },
  rat: { name: "洗洗臉", cls: "q-wash", ms: 2600, fms: 260, face: [f("closed", ""), f("squint", "smile", { blush: true })], emote: "star", say: ["洗臉臉，吱～"] },
  slime: { name: "果凍彈彈", cls: "q-jelly", ms: 2800, fms: 350, face: [f("happy", "smile"), f("happy", "open")], say: ["噗啾噗啾～"] },
  cat: { name: "撲過去", cls: "q-pounce", ms: 2600, fms: 650, face: [{ look: 1 }, f("half", ""), f("big", "open"), f("happy", "smile")], emote: "bang", say: ["盯…喵！"] },
  rabbit: { name: "兔子連跳", cls: "q-binky", ms: 2600, fms: 325, face: [f("happy", "smile"), f("big", "open")], emote: "note", say: ["蹦！蹦！蹦！"] },
  penguin: { name: "肚子滑行", cls: "q-slide", ms: 2800, fms: 700, face: [f("big", ""), f("happy", "open"), f("happy", "open"), f("happy", "")], emote: "star", say: ["滑～～～"] },
  otter: { name: "抱著貝殼滾", cls: "q-roll", ms: 2400, fms: 300, face: [f("calm", "smile", { blush: true })], emote: "heart", say: ["貝殼抱緊緊～"] },
  dino: { name: "大吼", cls: "q-roar", ms: 2400, fms: 1200 / 2, face: [f("closed", ""), f("angry", "open"), f("angry", "open"), f("happy", "smile")], prop: "roar", say: ["吼～～～！"] },
  unicorn: { name: "彩虹魔法", cls: "q-proud", ms: 2800, fms: 700, face: [f("calm", ""), f("big", "open"), f("big", "open"), f("happy", "")], emote: "star", say: ["變！彩虹！"], rainbow: true },
  dragon: { name: "噴火", cls: "q-fire", ms: 2600, fms: 650, face: [f("closed", ""), f("squint", "open"), f("squint", "open"), f("happy", "smile")], prop: "fire", say: ["呼～～火！"] },
};
