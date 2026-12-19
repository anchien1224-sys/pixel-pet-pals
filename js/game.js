import { FURNI_BY_ID, MAX_FURNITURE, AREA, inSeason } from "./furniture.js";
import { DECOR_BY_ID, DEFAULT_WALL, DEFAULT_FLOOR } from "./decor.js";
import { SPECIES } from "./sprites.js";
// ============================================================
//  遊戲規則（純邏輯，不碰畫面也不碰資料庫）
//  想調整數值？改這個檔案就好。
// ============================================================

export const MAX_MEMBERS = 6;          // 我 + 最多 5 位好友
export const FEED_XP = 10;             // 每張照片的經驗值
export const MISSION_BONUS_XP = 5;     // 任務照片額外經驗值
export const MISSION_COINS = 10;       // 完成一個任務的金幣
export const START_COINS = 20;         // 新寵物的起始金幣
export const REVIVE_COST = 50;         // 復活費用
export const WEAK_AFTER_H = 72;        // 超過 3 天沒餵 → 虛弱
export const DEAD_AFTER_H = 168;       // 超過 7 天沒餵 → 墓碑
const HOUR = 3600 * 1000;

// 升到下一級需要的經驗值
export function xpToNext(level) {
  return 20 + level * 20; // Lv1→2: 40, Lv2→3: 60 ...
}

// 外型階段
export const STAGES = [
  { id: "egg",   name: "蛋",   minLevel: 1 },
  { id: "baby",  name: "幼年", minLevel: 3 },
  { id: "adult", name: "成年", minLevel: 6 },
];

export function stageOf(level) {
  let s = STAGES[0];
  for (const st of STAGES) if (level >= st.minLevel) s = st;
  return s;
}

// 依照多久沒被餵，算出寵物狀態
export function healthOf(room, now = Date.now()) {
  const h = (now - (room.lastFedAt || room.createdAt || now)) / HOUR;
  if (h >= DEAD_AFTER_H) return { id: "dead",   label: "變成墓碑了…", hours: h };
  if (h >= WEAK_AFTER_H) return { id: "weak",   label: "好虛弱…快餵我", hours: h };
  if (h >= 24)           return { id: "hungry", label: "肚子餓了", hours: h };
  if (h >= 12)           return { id: "ok",     label: "心情不錯", hours: h };
  return                        { id: "full",   label: "吃飽飽！", hours: h };
}

export function newRoomData({ petName, uid, name, species = "mochi", now = Date.now() }) {
  return {
    petName,
    species: SPECIES[species] ? species : "mochi",
    wall: DEFAULT_WALL,
    floor: DEFAULT_FLOOR,
    decorOwned: [],
    furniture: [],
    level: 1,
    xp: 0,
    coins: START_COINS,
    createdAt: now,
    lastFedAt: now,
    lastFedBy: "",
    totalFeeds: 0,
    revives: 0,
    members: [uid],
    memberInfo: { [uid]: { name, joinedAt: now } },
  };
}

// 餵食後的寵物數值變化。回傳 { patch, result }
export function applyFeed(room, { uid, mission = false, now = Date.now() }) {
  if (healthOf(room, now).id === "dead") throw new Error("寵物變成墓碑了，要先復活才能餵食");
  let level = room.level, xp = room.xp + FEED_XP + (mission ? MISSION_BONUS_XP : 0);
  const gained = xp - room.xp;
  const oldStage = stageOf(level).id;
  let leveledUp = false;
  while (xp >= xpToNext(level)) { xp -= xpToNext(level); level++; leveledUp = true; }
  const evolved = stageOf(level).id !== oldStage;
  return {
    patch: {
      level, xp,
      coins: room.coins + (mission ? MISSION_COINS : 0),
      lastFedAt: now,
      lastFedBy: uid,
      totalFeeds: (room.totalFeeds || 0) + 1,
    },
    result: { gained, leveledUp, evolved, level, stage: stageOf(level), coins: mission ? MISSION_COINS : 0 },
  };
}

export function applyRevive(room, { now = Date.now() } = {}) {
  if (healthOf(room, now).id !== "dead") throw new Error("寵物還活著喔！");
  if (room.coins < REVIVE_COST) throw new Error(`金幣不夠，需要 ${REVIVE_COST} 金幣`);
  return { coins: room.coins - REVIVE_COST, xp: 0, lastFedAt: now, revives: (room.revives || 0) + 1 };
}

// ---------------- 每日任務 ----------------
export const MISSION_POOL = [
  { id: "lunch",   icon: "🍱", text: "拍今天的午餐" },
  { id: "sky",     icon: "☁️", text: "拍天空" },
  { id: "drink",   icon: "🧋", text: "拍你現在喝的飲料" },
  { id: "shoes",   icon: "👟", text: "拍你今天穿的鞋子" },
  { id: "green",   icon: "🌿", text: "拍一個綠色植物" },
  { id: "window",  icon: "🪟", text: "拍窗外的風景" },
  { id: "desk",    icon: "🖥️", text: "拍你的桌面" },
  { id: "red",     icon: "🍎", text: "拍一個紅色的東西" },
  { id: "selfie",  icon: "🤳", text: "來張自拍" },
  { id: "snack",   icon: "🍪", text: "拍今天的點心" },
  { id: "street",  icon: "🚏", text: "拍路上看到的有趣東西" },
  { id: "animal",  icon: "🐈", text: "拍一隻動物" },
  { id: "light",   icon: "💡", text: "拍一盞燈" },
  { id: "book",    icon: "📚", text: "拍你正在看的東西" },
  { id: "hand",    icon: "✌️", text: "拍你的手比個手勢" },
  { id: "dinner",  icon: "🍜", text: "拍今天的晚餐" },
  { id: "circle",  icon: "⭕", text: "拍一個圓形的東西" },
  { id: "old",     icon: "🧸", text: "拍一個有回憶的物品" },
  { id: "shadow",  icon: "🌗", text: "拍一個影子" },
  { id: "flower",  icon: "🌸", text: "拍一朵花" },
];

export function todayKey(now = Date.now()) {
  const d = new Date(now);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// 同一個房間、同一天，大家拿到的 3 個任務都一樣
export function missionsFor(roomId, dateKey) {
  const pool = [...MISSION_POOL];
  let seed = hash(roomId + "|" + dateKey);
  const out = [];
  while (out.length < 3) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    out.push(pool.splice(seed % pool.length, 1)[0]);
  }
  return out;
}

// ---------------- 小工具 ----------------
export function timeAgo(ts, now = Date.now()) {
  const s = Math.max(0, (now - ts) / 1000);
  if (s < 60) return "剛剛";
  if (s < 3600) return `${Math.floor(s / 60)} 分鐘前`;
  if (s < 86400) return `${Math.floor(s / 3600)} 小時前`;
  return `${Math.floor(s / 86400)} 天前`;
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function randomCode(len = 6) {
  let s = "";
  const arr = crypto.getRandomValues(new Uint32Array(len));
  for (const n of arr) s += CODE_CHARS[n % CODE_CHARS.length];
  return s;
}

// ---------------- 家具 ----------------

export function furnitureOf(room) { return room.furniture || []; }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// 把位置限制在合理範圍（牆上的東西不能掉到地板）
export function clampPos(type, x, y) {
  const area = AREA[FURNI_BY_ID[type].layer];
  return { x: Math.round(clamp(x, 4, 96) * 10) / 10, y: Math.round(clamp(y, area.yMin, area.yMax) * 10) / 10 };
}

// 購買家具：扣金幣，直接擺進房間。回傳要更新的欄位
export function applyBuy(room, { type, uid, id, now = Date.now() }) {
  const f = FURNI_BY_ID[type];
  if (!f) throw new Error("沒有這個家具");
  if (!inSeason(f.season, now)) throw new Error(`「${f.name}」是${f.season.label}限定，現在買不到喔`);
  if (room.coins < f.price) throw new Error(`金幣不夠，${f.name} 要 ${f.price} 金幣`);
  const list = furnitureOf(room);
  if (list.length >= MAX_FURNITURE) throw new Error(`房間最多只能放 ${MAX_FURNITURE} 件家具`);
  const area = AREA[f.layer];
  const pos = clampPos(type, 25 + Math.random() * 50, f.layer === "wall" ? 40 : (area.yMin + area.yMax) / 2 + 4);
  const item = { id, type, ...pos, flip: false, placed: true, by: uid, at: now };
  return { patch: { coins: room.coins - f.price, furniture: [...list, item] }, item };
}

// 移動 / 翻轉 / 收起來 / 擺出來
export function applyFurniturePatch(room, itemId, patch) {
  const list = furnitureOf(room);
  const it = list.find((f) => f.id === itemId);
  if (!it) throw new Error("這件家具已經不在了");
  const next = { ...it, ...patch };
  Object.assign(next, clampPos(next.type, next.x, next.y));
  return { furniture: list.map((f) => (f.id === itemId ? next : f)) };
}

// ---------------- 壁紙 / 地板 ----------------
export function ownsDecor(room, id) {
  const d = DECOR_BY_ID[id];
  return !!d && (d.price === 0 || (room.decorOwned || []).includes(id));
}

// 買壁紙或地板（買了就直接換上）
export function applyBuyDecor(room, id, now = Date.now()) {
  const d = DECOR_BY_ID[id];
  if (!d) throw new Error("沒有這個樣式");
  if (ownsDecor(room, id)) return applySetDecor(room, id);
  if (!inSeason(d.season, now)) throw new Error(`「${d.name}」是${d.season.label}限定，現在買不到喔`);
  if (room.coins < d.price) throw new Error(`金幣不夠，${d.name} 要 ${d.price} 金幣`);
  return { coins: room.coins - d.price, decorOwned: [...(room.decorOwned || []), id], [d.kind]: id };
}

// 換成已經擁有的壁紙或地板（免費）
export function applySetDecor(room, id) {
  const d = DECOR_BY_ID[id];
  if (!ownsDecor(room, id)) throw new Error("還沒買這個樣式");
  return { [d.kind]: id };
}

export function applySetSpecies(room, species) {
  if (!SPECIES[species]) throw new Error("沒有這種寵物");
  return { species };
}

// ---------------- 小遊戲 ----------------
export const GAME_DAILY_CAP = 50; // 每人每天從小遊戲最多賺幾金幣
export const GAMES = {
  blocks: { name: "方塊堆堆樂", better: "high", unit: "分" },
  hoops:  { name: "投籃機",     better: "high", unit: "分" },
  guess:  { name: "猜數字",     better: "low",  unit: "次猜中" },
};

// 結算小遊戲：發金幣（有每日上限）、更新房間最高紀錄
// earnedToday = 這個人今天已經從小遊戲賺了多少
export function applyGameReward(room, earnedToday, { gameId, score, coins, uid, name, now = Date.now() }) {
  const meta = GAMES[gameId];
  if (!meta) throw new Error("沒有這個遊戲");
  const grant = Math.max(0, Math.min(Math.floor(coins), GAME_DAILY_CAP - earnedToday));
  const patch = {};
  if (grant > 0) patch.coins = room.coins + grant;
  const best = room.games?.[gameId];
  const valid = score != null && score > 0;
  const record = valid && (!best || (meta.better === "high" ? score > best.score : score < best.score));
  if (record) patch.games = { ...(room.games || {}), [gameId]: { score, uid, name, at: now } };
  return { patch, earned: earnedToday + grant, result: { coins: grant, record, earnedToday: earnedToday + grant, capped: grant < Math.floor(coins) } };
}
