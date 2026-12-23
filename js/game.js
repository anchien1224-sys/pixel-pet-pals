import { FURNITURE, FURNI_BY_ID, MAX_FURNITURE, AREA, inSeason } from "./furniture.js";
import { DECOR_BY_ID, DEFAULT_WALL, DEFAULT_FLOOR } from "./decor.js";
import { SPECIES, STARTER_PETS } from "./sprites.js";
import { WEAR, WEAR_BY_ID } from "./wear.js";
// ============================================================
//  遊戲規則（純邏輯，不碰畫面也不碰資料庫）
//  想調整數值？改這個檔案就好。
// ============================================================

export const MAX_MEMBERS = 6;          // 我 + 最多 5 位好友
export const MAX_ROOMS = 5;            // 一個人最多同時待在幾個房間
export const FEED_XP = 10;             // 每張照片的經驗值
export const FIRST_PHOTO_COINS = 10;   // 每人每天第一張照片，另外加的金幣（每個房間各算）
export const MISSION_BONUS_XP = 5;     // 完成一個任務的經驗值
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
    species: STARTER_PETS.includes(species) ? species : "mochi", // 其他寵物要用金幣買
    petsOwned: [],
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
  const me = room.memberInfo?.[uid] || {}, day = todayKey(now);
  const coins = (mission ? MISSION_COINS : 0) + (me.photoDay === day ? 0 : FIRST_PHOTO_COINS);
  const oldStage = stageOf(level).id;
  let leveledUp = false;
  while (xp >= xpToNext(level)) { xp -= xpToNext(level); level++; leveledUp = true; }
  const evolved = stageOf(level).id !== oldStage;
  return {
    patch: {
      level, xp,
      coins: room.coins + coins,
      lastFedAt: now,
      lastFedBy: uid,
      totalFeeds: (room.totalFeeds || 0) + 1,
      // 每個人餵了幾次（動態牆只會載入最近 50 張，所以另外記）、領過首張照片金幣的日期
      memberInfo: { ...room.memberInfo, [uid]: { ...me, feeds: (me.feeds || 0) + 1, photoDay: day } },
    },
    result: { gained, leveledUp, evolved, level, stage: stageOf(level), coins },
  };
}

// 離開房間後還要留著的個人紀錄：餵食次數，和今天領過首張照片金幣沒有（不然離開再加回就能重領）
export function keptInfo({ feeds, photoDay } = {}) {
  return { ...(feeds ? { feeds } : {}), ...(photoDay ? { photoDay } : {}) };
}

export function applyRevive(room, { now = Date.now() } = {}) {
  if (healthOf(room, now).id !== "dead") throw new Error("寵物還活著喔！");
  if (room.coins < REVIVE_COST) throw new Error(`金幣不夠，需要 ${REVIVE_COST} 金幣`);
  // 復活後從蛋重新養；topLevel 記住養到過的最高等級，成就才不會倒退
  return { coins: room.coins - REVIVE_COST, level: 1, xp: 0, topLevel: bestLevel(room), lastFedAt: now, revives: (room.revives || 0) + 1 };
}

// ---------------- 每日任務 ----------------
// 都是程式能自己檢查的事（以前是「拍天空」這種拍照任務，但亂拍也能過）
// kind：要累計的動作；score:遊戲id 是「單場分數到多少」；goal：要做到多少
// tier：每天從 care（照顧）、play（多玩幾場）、hard（單場挑戰）各出一題，所以不會整天都是簡單的
// 每個人每天的進度存在 rooms/{id}/missionDone/{日期_uid} 的 prog 裡
export const MISSION_POOL = [
  { tier: "care", id: "feed2",    text: "今天餵寵物 2 次",          kind: "feed",    goal: 2,  icon: "m-feed",  go: "feed" },
  { tier: "care", id: "feed3",    text: "今天餵寵物 3 次",          kind: "feed",    goal: 3,  icon: "m-snack", go: "feed" },
  { tier: "care", id: "pet50",    text: "摸摸寵物 50 下",           kind: "pet",     goal: 50, icon: "paw",     go: "pet" },
  { tier: "care", id: "heart3",   text: "在動態按 3 個愛心",        kind: "heart",   goal: 3,  icon: "heart",   go: "feed-list" },
  { tier: "care", id: "comment3", text: "在動態留 3 則言",          kind: "comment", goal: 3,  icon: "comment", go: "feed-list" },
  { tier: "care", id: "move5",    text: "在房間「擺放」移動 5 次家具", kind: "move", goal: 5,  icon: "sofa",    go: "pet" },
  { tier: "play", id: "game4",    text: "玩 4 場小遊戲",            kind: "game",    goal: 4,  icon: "gamepad", go: "games" },
  { tier: "play", id: "game6",    text: "玩 6 場小遊戲",            kind: "game",    goal: 6,  icon: "gamepad", go: "games" },
  { tier: "play", id: "gcoin25",  text: "從小遊戲賺 25 金幣",       kind: "gcoins",  goal: 25, icon: "coin",    go: "games" },
  { tier: "play", id: "gcoin40",  text: "從小遊戲賺 40 金幣",       kind: "gcoins",  goal: 40, icon: "coin",    go: "games" },
  { tier: "hard", id: "jump80",   text: "麻糬跳跳一場跳到 80 公尺", kind: "score:jump",   goal: 80,  icon: "jump",  go: "games" },
  { tier: "hard", id: "stack20",  text: "疊疊樂一場疊到 20 層",     kind: "score:stack",  goal: 20,  icon: "stack", go: "games" },
  { tier: "hard", id: "simon5",   text: "跟我做一場過 5 關",        kind: "score:simon",  goal: 5,   icon: "simon", go: "games" },
  { tier: "hard", id: "hoops30",  text: "投籃機一場拿 30 分",       kind: "score:hoops",  goal: 30,  icon: "ball",  go: "games" },
  { tier: "hard", id: "blocks1000", text: "方塊堆堆樂一場拿 1000 分", kind: "score:blocks", goal: 1000, icon: "blocks", go: "games" },
];
const MISSION_TIERS = ["care", "play", "hard"];

// 這個任務的進度（prog 是 { 動作: 次數 }）
export const missionProgress = (m, prog = {}) => Math.min(m.goal, prog[m.kind] || 0);

// 完成任務的獎勵：金幣 + 經驗值（可能升級）
export function applyMissionReward(room) {
  let level = room.level, xp = room.xp + MISSION_BONUS_XP;
  const oldStage = stageOf(level).id;
  let leveledUp = false;
  while (xp >= xpToNext(level)) { xp -= xpToNext(level); level++; leveledUp = true; }
  return {
    patch: { coins: room.coins + MISSION_COINS, level, xp },
    result: { coins: MISSION_COINS, gained: MISSION_BONUS_XP, leveledUp, evolved: stageOf(level).id !== oldStage, level, stage: stageOf(level) },
  };
}

// ---------------- 每日簽到 ----------------
// 每個人每天簽到一次，金幣進全房間；連續簽到第 7 天是大獎，之後重新從第 1 天算
export const CHECKIN_REWARDS = [5, 5, 10, 10, 15, 20, 50];

// 我的簽到狀態：今天簽了沒、連續幾天、今天（或下一次）是 7 天裡的第幾天
export function checkinStatus(room, uid, now = Date.now()) {
  const prev = (room.checkin || {})[uid];
  const today = todayKey(now), yesterday = todayKey(now - 86400000);
  const done = prev?.day === today;
  const streak = done ? prev.streak : prev?.day === yesterday ? prev.streak : 0; // 到目前為止連續幾天
  const day = done ? ((streak - 1) % 7) + 1 : (streak % 7) + 1; // 今天是第幾天（1～7）
  return { done, streak, day, reward: CHECKIN_REWARDS[day - 1] };
}

export function applyCheckin(room, uid, now = Date.now()) {
  const st = checkinStatus(room, uid, now);
  if (st.done) throw new Error("今天已經簽到過了，明天再來！");
  const streak = st.streak + 1;
  const best = Math.max(streak, (room.checkin || {})[uid]?.best || 0); // 最長連續紀錄（成就用）
  return {
    patch: { coins: (room.coins || 0) + st.reward, checkin: { ...(room.checkin || {}), [uid]: { day: todayKey(now), streak, best } } },
    result: { reward: st.reward, streak, day: st.day },
  };
}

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

// 同一個房間、同一天，大家拿到的 3 個任務都一樣（每種 tier 一題）
export function missionsFor(roomId, dateKey) {
  return MISSION_TIERS.map((tier) => {
    const pool = MISSION_POOL.filter((m) => m.tier === tier);
    return pool[hash(`${roomId}|${dateKey}|${tier}`) % pool.length];
  });
}

// ---------------- 小工具 ----------------
export function timeAgo(ts, now = Date.now()) {
  const s = Math.max(0, (now - ts) / 1000);
  if (s < 60) return "剛剛";
  if (s < 3600) return `${Math.floor(s / 60)} 分鐘前`;
  if (s < 86400) return `${Math.floor(s / 3600)} 小時前`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} 天前`;
  // 超過 7 天就顯示日期；不是今年的加上年份
  const d = new Date(ts), y = new Date(now).getFullYear();
  return `${d.getFullYear() !== y ? d.getFullYear() + "年" : ""}${d.getMonth() + 1}月${d.getDate()}日`;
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
export const ROOM_X_MIN = -46, ROOM_X_MAX = 146;

// 把位置限制在合理範圍（牆上的東西不能掉到地板）
export function clampPos(type, x, y) {
  const area = AREA[FURNI_BY_ID[type].layer];
  // 房間是兩倍寬：0～100 是中間那一格，左右各多 50
  return { x: Math.round(clamp(x, ROOM_X_MIN, ROOM_X_MAX) * 10) / 10, y: Math.round(clamp(y, area.yMin, area.yMax) * 10) / 10 };
}

// 購買家具：扣金幣，直接擺進房間（x = 玩家現在看到的位置）。回傳要更新的欄位
export function applyBuy(room, { type, uid, id, x, now = Date.now() }) {
  const f = FURNI_BY_ID[type];
  if (!f) throw new Error("沒有這個家具");
  if (!inSeason(f.season, now)) throw new Error(`「${f.name}」是${f.season.label}限定，現在買不到喔`);
  if (room.coins < f.price) throw new Error(`金幣不夠，${f.name} 要 ${f.price} 金幣`);
  const list = furnitureOf(room);
  if (list.length >= MAX_FURNITURE) throw new Error(FULL_MSG);
  const item = newFurniItem(type, { uid, id, x, now });
  return { patch: { coins: room.coins - f.price, furniture: [...list, item] }, item };
}

const FULL_MSG = `家具最多 ${MAX_FURNITURE} 件（房間和倉庫加起來），裝不下了`;

// 新家具放在 x；沒有指定的話，放在中間那一格隨便一個位置
function newFurniItem(type, { uid, id, x = 25 + Math.random() * 50, now }) {
  const f = FURNI_BY_ID[type], area = AREA[f.layer];
  const pos = clampPos(type, x, f.layer === "wall" ? 40 : (area.yMin + area.yMax) / 2 + 4);
  return { id, type, ...pos, flip: false, placed: true, by: uid, at: now };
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
  return !!d && ((d.price === 0 && !d.prize) || (room.decorOwned || []).includes(id));
}

// 買壁紙或地板（買了就直接換上）
export function applyBuyDecor(room, id, now = Date.now()) {
  const d = DECOR_BY_ID[id];
  if (!d) throw new Error("沒有這個樣式");
  if (ownsDecor(room, id)) return applySetDecor(room, id);
  if (d.prize) throw new Error(`「${d.name}」只能從扭蛋機轉到喔`);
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

// ---------------- 寵物服裝 ----------------
export function ownsWear(room, id) {
  const w = WEAR_BY_ID[id];
  return !!w && (room.wearOwned || []).includes(id);
}

// 買服裝（買了就直接戴上）
export function applyBuyWear(room, id, now = Date.now()) {
  const w = WEAR_BY_ID[id];
  if (!w) throw new Error("沒有這件服裝");
  if (ownsWear(room, id)) return applySetWear(room, w.slot, id);
  if (w.prize) throw new Error(`「${w.name}」只能從扭蛋機轉到喔`);
  if (!inSeason(w.season, now)) throw new Error(`「${w.name}」是${w.season.label}限定，現在買不到喔`);
  if (room.coins < w.price) throw new Error(`金幣不夠，${w.name} 要 ${w.price} 金幣`);
  return { coins: room.coins - w.price, wearOwned: [...(room.wearOwned || []), id], wear: { ...(room.wear || {}), [w.slot]: id } };
}

// 戴上已經有的服裝；id = null 就是脫下來
export function applySetWear(room, slot, id) {
  if (slot !== "head" && slot !== "face") throw new Error("沒有這個位置");
  if (id != null) {
    if (!ownsWear(room, id)) throw new Error("還沒有這件服裝");
    if (WEAR_BY_ID[id].slot !== slot) throw new Error("這件不是戴在這裡的");
  }
  return { wear: { ...(room.wear || {}), [slot]: id ?? null } };
}

export function applySetSpecies(room, species) {
  if (!SPECIES[species]) throw new Error("沒有這種寵物");
  if (!ownsPet(room, species)) throw new Error(`還沒有${SPECIES[species].name}，要先到商店買`);
  return { petsOwned: petsOwned(room), ...switchPet(room, species) };
}

// ---------------- 用金幣買寵物 ----------------
// 每隻寵物的等級、經驗值分開算：換走時記下來，換回來接著養；沒養過的從蛋（Lv.1）開始
// 服裝、家具、金幣、名字是房間的，換寵物不會變
export function petProgress(room, id) {
  if (id === (room.species || "mochi")) return { level: room.level, xp: room.xp };
  return room.petLevels?.[id] || { level: 1, xp: 0 };
}
function switchPet(room, id) {
  if (healthOf(room).id === "dead") throw new Error("寵物變成墓碑了，要先復活才能換寵物");
  const now = room.species || "mochi";
  return { species: id, ...petProgress(room, id), petLevels: { ...(room.petLevels || {}), [now]: { level: room.level, xp: room.xp } } };
}
// 養過的寵物裡最高的等級（成就用，換了新寵物也不會倒退）
const bestLevel = (r) => Math.max(r.level || 1, r.topLevel || 1, ...Object.values(r.petLevels || {}).map((p) => p.level));

// 買過的寵物。正在養的也算，這樣以前免費選的黑柴犬、花枝鼠換掉以後還是換得回來
function petsOwned(room) {
  const now = room.species || "mochi";
  return [...new Set([...(room.petsOwned || []), ...(SPECIES[now]?.price ? [now] : [])])];
}
export function ownsPet(room, id) {
  return !!SPECIES[id] && (!SPECIES[id].price || petsOwned(room).includes(id));
}

// 買寵物：買了就直接換上，從蛋開始養
export function applyBuyPet(room, id, now = Date.now()) {
  const sp = SPECIES[id];
  if (!sp) throw new Error("沒有這種寵物");
  if (ownsPet(room, id)) return applySetSpecies(room, id);
  if (room.coins < sp.price) throw new Error(`金幣不夠，${sp.name}要 ${sp.price} 金幣`);
  return { ...switchPet(room, id), coins: room.coins - sp.price, petsOwned: [...petsOwned(room), id], lastFedAt: now }; // 新來的寵物是吃飽的
}

// ---------------- 小遊戲 ----------------
export const GAME_DAILY_CAP = 50; // 每人每天從小遊戲最多賺幾金幣
export const GAMES = {
  blocks: { name: "方塊堆堆樂", better: "high", unit: "分" },
  hoops:  { name: "投籃機",     better: "high", unit: "分" },
  jump:   { name: "麻糬跳跳",   better: "high", unit: "公尺" },
  stack:  { name: "疊疊樂",     better: "high", unit: "層" },
  simon:  { name: "跟我做",     better: "high", unit: "關" },
  memory: { name: "記憶翻牌",   better: "high", unit: "關" },
  guess:  { name: "猜數字",     better: "low",  unit: "次猜中" },
};

// 結算小遊戲：發金幣（有每日上限）、更新房間最高紀錄
// earnedToday = 這個人今天已經從小遊戲賺了多少
export function applyGameReward(room, earnedToday, { gameId, score, coins, uid, name, now = Date.now() }) {
  const meta = GAMES[gameId];
  if (!meta) throw new Error("沒有這個遊戲");
  const grant = Math.max(0, Math.min(Math.floor(coins), GAME_DAILY_CAP - earnedToday));
  const patch = { plays: { ...(room.plays || {}), [gameId]: ((room.plays || {})[gameId] || 0) + 1 } }; // 玩了幾次（成就用）
  if (grant > 0) patch.coins = room.coins + grant;
  const best = room.games?.[gameId];
  const valid = score != null && score > 0;
  const record = valid && (!best || (meta.better === "high" ? score > best.score : score < best.score));
  if (record) patch.games = { ...(room.games || {}), [gameId]: { score, uid, name, at: now } };
  return { patch, earned: earnedToday + grant, result: { coins: grant, record, earnedToday: earnedToday + grant, capped: grant < Math.floor(coins) } };
}

// ---------------- 夾娃娃機 / 扭蛋機 ----------------
// 這兩台是「花金幣」的機器：先投幣（扣金幣），夾到 / 轉到的獎品再放進房間
export const CLAW_COST = 10;
export const GACHA_COST = 50;
export const DUP_REFUND = 20; // 扭蛋轉到已經有的壁紙 / 地板 → 換回金幣

export const RARITY = {
  common: { name: "普通",   color: "#d8d2e6" },
  rare:   { name: "稀有",   color: "#6fc3ff" },
  super:  { name: "超稀有", color: "#ffd84d" },
};

// 夾娃娃機裡的娃娃：金色的很少出現
export const CLAW_PRIZES = FURNITURE.filter((f) => f.prize === "claw").map((f) => f.id);
export function rollPlush(rand = Math.random) {
  const commons = CLAW_PRIZES.filter((id) => FURNI_BY_ID[id].rarity === "common");
  const rares = CLAW_PRIZES.filter((id) => FURNI_BY_ID[id].rarity !== "common");
  const pool = rand() < 0.07 ? rares : commons;
  return pool[Math.floor(rand() * pool.length)];
}

// 扭蛋機：普通 60%（一般家具）、稀有 30%、超稀有 10%
export const GACHA_RATES = [["common", 0.6], ["rare", 0.3], ["super", 0.1]];
export const GACHA_POOL = {
  common: ["plant", "lamp", "rug", "clock", "chair", "painting", "beanbag", "lights"].map((id) => ({ kind: "furni", id })),
  rare: [
    ...FURNITURE.filter((f) => f.prize === "gacha" && f.rarity === "rare").map((f) => ({ kind: "furni", id: f.id })),
    ...WEAR.filter((w) => w.prize === "gacha" && w.rarity === "rare").map((w) => ({ kind: "wear", id: w.id })),
  ],
  super: [
    ...FURNITURE.filter((f) => f.prize === "gacha" && f.rarity === "super").map((f) => ({ kind: "furni", id: f.id })),
    ...Object.values(DECOR_BY_ID).filter((d) => d.prize === "gacha").map((d) => ({ kind: "decor", id: d.id })),
    ...WEAR.filter((w) => w.prize === "gacha" && w.rarity === "super").map((w) => ({ kind: "wear", id: w.id })),
  ],
};
// 普通的扭蛋也有機會轉到服裝
GACHA_POOL.common.push(...WEAR.filter((w) => w.prize === "gacha" && w.rarity === "common").map((w) => ({ kind: "wear", id: w.id })));
export const GACHA_PRIZES = [...GACHA_POOL.common.filter((p) => p.kind === "wear"), ...GACHA_POOL.rare, ...GACHA_POOL.super].map((p) => p.id); // 圖鑑（只算限定的）

export function rollGacha(rand = Math.random) {
  let r = rand(), rarity = "common";
  for (const [k, p] of GACHA_RATES) { if (r < p) { rarity = k; break; } r -= p; }
  const list = GACHA_POOL[rarity];
  return { ...list[Math.floor(rand() * list.length)], rarity };
}

export function prizeInfo(p) {
  const def = p.kind === "decor" ? DECOR_BY_ID[p.id] : p.kind === "wear" ? WEAR_BY_ID[p.id] : FURNI_BY_ID[p.id];
  return { ...p, name: def?.name || "神秘獎品", rarity: p.rarity || def?.rarity || "common", def };
}

// 投幣：金幣夠、家具還放得下才能玩
export function applySpend(room, cost) {
  if ((room.coins || 0) < cost) throw new Error(`金幣不夠，玩一次要 ${cost} 金幣`);
  if (furnitureOf(room).length >= MAX_FURNITURE) throw new Error(FULL_MSG + "，先到「擺放」把用不到的收掉吧");
  return { coins: room.coins - cost };
}

// 拿到獎品：家具直接擺進房間；重複的壁紙 / 地板 / 服裝、或家具滿了 → 換成金幣
export function applyPrize(room, prize, { uid, id, x, now = Date.now() }) {
  const p = prizeInfo(prize);
  if (!p.def) throw new Error("沒有這個獎品");
  p.first = !(room.collect || {})[p.id]; // 圖鑑第一次拿到
  const collect = { ...(room.collect || {}), [p.id]: ((room.collect || {})[p.id] || 0) + 1 };
  if (p.kind === "decor") {
    if (ownsDecor(room, p.id)) return { patch: { coins: room.coins + DUP_REFUND, collect }, result: { ...p, refund: DUP_REFUND, dup: true } };
    return { patch: { decorOwned: [...(room.decorOwned || []), p.id], collect }, result: { ...p } };
  }
  if (p.kind === "wear") {
    if (ownsWear(room, p.id)) return { patch: { coins: room.coins + DUP_REFUND, collect }, result: { ...p, refund: DUP_REFUND, dup: true } };
    return { patch: { wearOwned: [...(room.wearOwned || []), p.id], collect }, result: { ...p } };
  }
  const list = furnitureOf(room);
  if (list.length >= MAX_FURNITURE) return { patch: { coins: room.coins + DUP_REFUND, collect }, result: { ...p, refund: DUP_REFUND, full: true } };
  const item = newFurniItem(p.id, { uid, id, x, now });
  return { patch: { furniture: [...list, item], collect }, result: { ...p, item } };
}

// ---------------- 成就徽章 ----------------
// 整個房間共用：達成後任何一位成員都可以按「領取」，領一次就好
// val(room, now) 算出目前的進度，到 goal 就達成
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
const DAY = 86400000;
const SUPER_IDS = new Set(GACHA_POOL.super.map((p) => p.id));
export const ACHIEVEMENTS = [
  { id: "feed1",    name: "第一口",   desc: "餵食 1 次",           icon: "m-feed",   goal: 1,   coins: 5,  val: (r) => r.totalFeeds || 0 },
  { id: "feed50",   name: "小吃貨",   desc: "餵食 50 次",          icon: "m-snack",  goal: 50,  coins: 30, val: (r) => r.totalFeeds || 0 },
  { id: "feed200",  name: "大胃王",   desc: "餵食 200 次",         icon: "m-dinner", goal: 200, coins: 80, val: (r) => r.totalFeeds || 0 },
  { id: "lv3",      name: "破殼而出", desc: "升到 Lv.3",           icon: "egg",      goal: 3,   coins: 10, val: bestLevel },
  { id: "lv6",      name: "長大了",   desc: "升到 Lv.6",           icon: "up",       goal: 6,   coins: 20, val: bestLevel },
  { id: "lv15",     name: "老大哥",   desc: "升到 Lv.15",          icon: "star",     goal: 15,  coins: 50, val: bestLevel },
  { id: "friends3", name: "好朋友",   desc: "房間有 3 個人",       icon: "friends",  goal: 3,   coins: 20, val: (r) => (r.members || []).length },
  { id: "friends6", name: "滿屋子",   desc: `房間有 ${MAX_MEMBERS} 個人`, icon: "friends", goal: MAX_MEMBERS, coins: 50, val: (r) => (r.members || []).length },
  { id: "furni10",  name: "小窩",     desc: "有 10 件家具",        icon: "sofa",     goal: 10,  coins: 20, val: (r) => furnitureOf(r).length },
  { id: "furni25",  name: "豪宅",     desc: "有 25 件家具",        icon: "box",      goal: 25,  coins: 50, val: (r) => furnitureOf(r).length },
  { id: "decor3",   name: "裝潢師",   desc: "買 3 種壁紙或地板",   icon: "brick",    goal: 3,   coins: 20, val: (r) => (r.decorOwned || []).length },
  { id: "wear5",    name: "時尚達人", desc: "有 5 件服裝",         icon: "hat",      goal: 5,   coins: 30, val: (r) => (r.wearOwned || []).length },
  { id: "prize10",  name: "扭蛋迷",   desc: "夾到或轉到 10 個獎品", icon: "gacha",   goal: 10,  coins: 30, val: (r) => sum(r.collect) },
  { id: "super1",   name: "超級幸運", desc: "轉到超稀有",          icon: "star",     goal: 1,   coins: 50, val: (r) => Object.keys(r.collect || {}).filter((id) => SUPER_IDS.has(id)).length },
  { id: "play20",   name: "遊戲咖",   desc: "小遊戲玩 20 次",      icon: "gamepad",  goal: 20,  coins: 20, val: (r) => sum(r.plays) },
  { id: "records",  name: "全能選手", desc: `${Object.keys(GAMES).length} 個小遊戲都有紀錄`, icon: "trophy", goal: Object.keys(GAMES).length,   coins: 30, val: (r) => Object.keys(GAMES).filter((g) => r.games?.[g]).length },
  { id: "streak7",  name: "全勤獎",   desc: "有人連續簽到 7 天",   icon: "check",    goal: 7,   coins: 30, val: (r) => Math.max(0, ...Object.values(r.checkin || {}).map((c) => c.best || c.streak || 0)) },
  { id: "days30",   name: "滿月",     desc: "一起養 30 天",        icon: "clock",    goal: 30,  coins: 30, val: (r, now) => Math.floor((now - (r.createdAt || now)) / DAY) },
  { id: "days100",  name: "百日紀念", desc: "一起養 100 天",       icon: "heart",    goal: 100, coins: 80, val: (r, now) => Math.floor((now - (r.createdAt || now)) / DAY) },
  { id: "revive1",  name: "起死回生", desc: "復活寵物 1 次",       icon: "heart-off", goal: 1,  coins: 10, val: (r) => r.revives || 0 },
];
export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

// 每個成就的狀態：cur 進度、done 達成、claimed 已領
export function achievementStatus(room, now = Date.now()) {
  return ACHIEVEMENTS.map((a) => {
    const cur = Math.max(0, a.val(room, now) || 0);
    const claimed = !!(room.badges || {})[a.id];
    return { ...a, cur: Math.min(cur, a.goal), done: claimed || cur >= a.goal, claimed };
  });
}

export function applyClaimAchievement(room, id, uid, now = Date.now()) {
  const a = achievementStatus(room, now).find((x) => x.id === id);
  if (!a) throw new Error("沒有這個成就");
  if (a.claimed) throw new Error("這個成就已經領過了");
  if (!a.done) throw new Error("還沒達成喔！");
  return {
    patch: { coins: (room.coins || 0) + a.coins, badges: { ...(room.badges || {}), [id]: { at: now, by: uid } } },
    result: { coins: a.coins, name: a.name },
  };
}
