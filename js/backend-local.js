// ============================================================
//  本機試玩模式：還沒設定 Firebase 時使用，資料存在 localStorage。
//  介面跟 FirebaseBackend 一樣，方便先玩玩看。
// ============================================================
import {
  newRoomData, applyFeed, applyRevive, healthOf, todayKey, missionsFor, randomCode, applyBuy, applyFurniturePatch, applyBuyDecor, applySetDecor, applyBuyWear, applySetWear, applySetSpecies, applyBuyPet, applyGameReward, applySpend, applyPrize, applyCheckin, applyClaimAchievement, missionProgress, applyMissionReward, MAX_MEMBERS, keptInfo,
} from "./game.js";

const KEY = "pixelpet_demo_v1";
const HOUR = 3600 * 1000;

// 試玩用的「好友房間」：用這些代碼加入，就能試多個房間切換。FULL66 是坐滿的房間，用來試加不進去的情況
const photo = (bg, rows, colors) => {
  const px = rows.flatMap((row, y) => [...row].map((c, x) => (colors[c] ? `<rect x="${x + 2}" y="${y + 2}" width="1" height="1" fill="${colors[c]}"/>` : ""))).join("");
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shape-rendering="crispEdges"><rect width="12" height="12" fill="${bg}"/>${px}</svg>`);
};
const CAKE = ["...r....", "...w....", ".wwwwww.", ".pppppp.", ".wwwwww.", ".pppppp.", "gggggggg"];
const TEA = ["....s...", "...s....", ".cccccc.", ".cbbbbc.", ".cbbbbc.", ".ckkkkc.", "..cccc.."];
const FOOD = { r: "#ff5d73", w: "#fff6e6", p: "#ff8fb1", g: "#6fc3ff", s: "#6fc3ff", c: "#dfe8f5", b: "#c98a4b", k: "#3a2a20" };
const DEMO_ROOMS = {
  CAFE77: {
    petName: "黑糖", species: "shiba", level: 6, xp: 40, coins: 180, fedHoursAgo: 2, friends: ["小美", "阿凱"], wear: { head: "santa" }, wall: "wall-wood", floor: "floor-tatami",
    furniture: [["sofa", 22], ["xmastree", 84], ["painting", 60], ["plant", -20], ["bookshelf", 125]], post: ["下午茶時間！", photo("#4a3f78", TEA, FOOD)],
  },
  SUNNY8: {
    petName: "抹茶凍", species: "slime", level: 4, xp: 10, coins: 65, fedHoursAgo: 80, friends: ["大雄"], wear: { head: "sprout" }, wall: "wall-mint", floor: "floor-grass",
    furniture: [["beanbag", 24], ["cactus", 80], ["clock", 62]], post: ["今天是我生日", photo("#3f8f7f", CAKE, FOOD)],
  },
  FULL66: { petName: "擠擠", species: "rat", level: 2, xp: 0, coins: 20, fedHoursAgo: 5, friends: ["一一", "二二", "三三", "四四", "五五", "六六"], furniture: [] },
};
export const DEMO_CODES = Object.keys(DEMO_ROOMS);

function makeDemoRoom(code, now = Date.now()) {
  const d = DEMO_ROOMS[code], uids = d.friends.map((_, i) => `${code}-${i}`), born = now - 9 * 24 * HOUR;
  const room = {
    ...newRoomData({ petName: d.petName, uid: uids[0], name: d.friends[0], now: born }),
    species: d.species,
    level: d.level, xp: d.xp, coins: d.coins, lastFedAt: now - d.fedHoursAgo * HOUR, lastFedBy: uids[0], totalFeeds: 12, members: uids,
    memberInfo: Object.fromEntries(uids.map((u, i) => [u, { name: d.friends[i], joinedAt: born, feeds: i ? 3 : 9 }])),
  };
  if (d.wear) Object.assign(room, { wear: d.wear, wearOwned: Object.values(d.wear) });
  if (d.wall) Object.assign(room, { wall: d.wall, floor: d.floor, decorOwned: [d.wall, d.floor] });
  // 借用「買家具」來擺，位置才會合理
  for (const [type, x] of d.furniture) room.furniture = applyPrize(room, { kind: "furni", id: type }, { uid: uids[0], id: randomCode(8), x, now: born }).patch.furniture;
  const posts = d.post ? [{ id: "demo-" + code, uid: uids[0], name: d.friends[0], caption: d.post[0], missionId: "", imageUrl: d.post[1], createdAt: room.lastFedAt, likes: uids.slice(1), commentCount: 0 }] : [];
  return { room, posts };
}

export class LocalBackend {
  constructor() {
    this.mode = "local";
    this.listeners = new Set();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
    this.data = saved || { user: null, profile: null, rooms: {}, posts: {}, comments: {}, missionDone: {} };
    this.user = this.data.user;
  }
  _save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); }
    catch { console.warn("本機空間滿了，試玩模式大約只能存 20 張照片"); }
    this.listeners.forEach((fn) => fn());
  }
  _watch(fn) { fn(); this.listeners.add(fn); return () => this.listeners.delete(fn); }

  onAuth(cb) { this._authCb = cb; setTimeout(() => cb(this.user)); }
  async signInGoogle() { return this.signInGuest(); }
  async signInGuest() {
    this.user = this.data.user = { uid: "me", name: "", isAnon: true };
    this._save(); this._authCb?.(this.user);
  }
  async signOut() { this.user = this.data.user = null; this._save(); this._authCb?.(null); }

  async getProfile() { return this.data.profile; }
  async saveProfile(p) { this.data.profile = { ...this.data.profile, ...p }; this._save(); }

  async createRoom(petName, myName, species) {
    const code = randomCode();
    this.data.rooms[code] = newRoomData({ petName, uid: this.user.uid, name: myName, species });
    this.data.posts[code] = [];
    await this.saveProfile({ roomId: code, rooms: this._roomsWith(code), name: myName });
    return code;
  }
  async joinRoom(code, myName) {
    code = code.trim().toUpperCase();
    if (!this.data.rooms[code]) {
      if (!DEMO_ROOMS[code]) throw new Error(`找不到這個房間代碼（試玩版可以用 ${DEMO_CODES.join("、")}）`);
      const { room, posts } = makeDemoRoom(code);
      this.data.rooms[code] = room; this.data.posts[code] = posts;
    }
    const r = this.data.rooms[code], uid = this.user.uid;
    if (!r.members.includes(uid)) {
      if (r.members.length >= MAX_MEMBERS) throw new Error(`房間已經滿了（最多 ${MAX_MEMBERS} 人）`);
      const kept = keptInfo(r.memberInfo[uid]); // 以前待過的話，餵食次數接著算
      r.members = [...r.members, uid];
      r.memberInfo = { ...r.memberInfo, [uid]: { name: myName, joinedAt: Date.now(), ...kept } };
    }
    await this.saveProfile({ roomId: code, rooms: this._roomsWith(code), name: myName });
    return code;
  }
  async leaveRoom(roomId, nextId = null) {
    await this.removeMember(roomId, this.user.uid);
    await this.forgetRoom(roomId, nextId);
  }

  // 我的房間清單：rooms 是全部，roomId 是現在看的那個
  _roomsWith(id) { return [...new Set([...(this.data.profile?.rooms || []), id])]; }
  async openRoom(roomId) { await this.saveProfile({ roomId, rooms: this._roomsWith(roomId) }); }
  async forgetRoom(roomId, nextId = null) { await this.saveProfile({ roomId: nextId, rooms: (this.data.profile?.rooms || []).filter((x) => x !== roomId) }); }
  async peekRooms(ids) { return ids.map((id) => ({ id, room: this.data.rooms[id] ? { id, ...this.data.rooms[id] } : null, fresh: true })); }
  async removeMember(roomId, uid) {
    const r = this.data.rooms[roomId];
    r.members = r.members.filter((x) => x !== uid);
    const { [uid]: gone, ...rest } = r.memberInfo;
    r.memberInfo = gone?.feeds ? { ...rest, [uid]: keptInfo(gone) } : rest; // 只留餵食次數，加回來時接著算
    this._save();
  }
  async updateRoom(roomId, patch) { Object.assign(this.data.rooms[roomId], patch); this._save(); }
  async setMyName(roomIds, name) {
    this.data.profile.name = name;
    for (const id of roomIds) this.data.rooms[id].memberInfo[this.user.uid].name = name;
    this._save();
  }
  async setMyAvatar(roomIds, avatar) {
    this.data.profile = { ...this.data.profile, avatar: avatar || null };
    for (const id of roomIds) {
      const info = this.data.rooms[id].memberInfo;
      const { avatar: _old, ...rest } = info[this.user.uid];
      info[this.user.uid] = avatar ? { ...rest, avatar } : rest;
    }
    this._save();
  }

  watchRoom(roomId, cb) { return this._watch(() => { const r = this.data.rooms[roomId]; cb(r ? { id: roomId, ...r } : null); }); }
  watchPosts(roomId, cb) { return this._watch(() => cb([...(this.data.posts[roomId] || [])].sort((a, b) => b.createdAt - a.createdAt))); }
  watchComments(roomId, postId, cb) { return this._watch(() => cb(this.data.comments[postId] || [])); }

  // 每個房間、每天各算各的（只留今天的）
  _today(field, roomId, init) {
    const day = todayKey(), key = `${day}_${roomId}`;
    const all = this.data[field] = Object.fromEntries(Object.entries(this.data[field] || {}).filter(([k]) => k.startsWith(day + "_")));
    return (all[key] ??= init);
  }
  _md(roomId) { return this._today("missionDone", roomId, { done: [], prog: {} }); }
  async getMissionDone(roomId) { const d = this._md(roomId); return { done: [...d.done], prog: { ...d.prog } }; }
  async addMissionProgress(roomId, kind, n = 1, max = false) {
    const d = this._md(roomId);
    d.prog[kind] = max ? Math.max(d.prog[kind] || 0, n) : (d.prog[kind] || 0) + n;
    this._save();
  }
  async completeMission(roomId, id) {
    const m = missionsFor(roomId, todayKey()).find((x) => x.id === id);
    if (!m) throw new Error("今天沒有這個任務");
    const d = this._md(roomId);
    if (d.done.includes(id)) throw new Error("這個任務已經完成了");
    if (missionProgress(m, d.prog) < m.goal) throw new Error("還沒做到喔！");
    const room = this.data.rooms[roomId];
    const { patch, result } = applyMissionReward(room);
    Object.assign(room, patch);
    d.done.push(id);
    this._save();
    return result;
  }

  async feed(roomId, { dataUrl, caption, missionId, myName }) {
    const room = this.data.rooms[roomId];
    const date = todayKey();
    const mission = false; // 拍照不再算任務（任務改成「餵食幾次」這種程式能檢查的）
    const { patch, result } = applyFeed(room, { uid: this.user.uid, mission });
    Object.assign(room, patch);
    this.data.posts[roomId].push({
      id: "p" + Date.now(), uid: this.user.uid, name: myName, caption: caption || "",
      missionId: mission ? missionId : "", imageUrl: dataUrl, createdAt: Date.now(), likes: [], commentCount: 0,
    });
    this._save();
    return result;
  }

  async revive(roomId) { Object.assign(this.data.rooms[roomId], applyRevive(this.data.rooms[roomId])); this._save(); }

  async buyFurniture(roomId, type, x) {
    const room = this.data.rooms[roomId];
    const { patch, item } = applyBuy(room, { type, uid: this.user.uid, id: randomCode(8), x });
    Object.assign(room, patch);
    this._save();
    return item;
  }
  async updateFurniture(roomId, itemId, patch) {
    const room = this.data.rooms[roomId];
    Object.assign(room, applyFurniturePatch(room, itemId, patch));
    this._save();
  }

  _roomOp(roomId, fn) { const r = this.data.rooms[roomId]; Object.assign(r, fn(r)); this._save(); }
  async buyDecor(roomId, id) { this._roomOp(roomId, (r) => applyBuyDecor(r, id)); }
  async setDecor(roomId, id) { this._roomOp(roomId, (r) => applySetDecor(r, id)); }
  async buyWear(roomId, id) { this._roomOp(roomId, (r) => applyBuyWear(r, id)); }
  async setWear(roomId, slot, id) { this._roomOp(roomId, (r) => applySetWear(r, slot, id)); }
  async buyPet(roomId, id) { this._roomOp(roomId, (r) => applyBuyPet(r, id)); }
  async setSpecies(roomId, sp) { this._roomOp(roomId, (r) => applySetSpecies(r, sp)); }
  async checkin(roomId) {
    const room = this.data.rooms[roomId];
    const { patch, result } = applyCheckin(room, this.user.uid, this.now ? this.now() : Date.now());
    Object.assign(room, patch);
    this._save();
    return result;
  }
  async claimAchievement(roomId, id) {
    const room = this.data.rooms[roomId];
    const { patch, result } = applyClaimAchievement(room, id, this.user.uid, this.now ? this.now() : Date.now());
    Object.assign(room, patch);
    this._save();
    return result;
  }
  async spendCoins(roomId, cost) { this._roomOp(roomId, (r) => applySpend(r, cost)); }
  async grantPrize(roomId, prize, x) {
    const room = this.data.rooms[roomId];
    const { patch, result } = applyPrize(room, prize, { uid: this.user.uid, id: randomCode(8), x });
    Object.assign(room, patch);
    this._save();
    return result;
  }

  async getGameCoins(roomId) { return this._today("gameCoins", roomId, 0); }
  async claimGame(roomId, { gameId, score, coins, myName }) {
    const room = this.data.rooms[roomId];
    const { patch, earned, result } = applyGameReward(room, await this.getGameCoins(roomId), { gameId, score, coins, uid: this.user.uid, name: myName });
    Object.assign(room, patch);
    this.data.gameCoins[`${todayKey()}_${roomId}`] = earned;
    this._save();
    return result;
  }

  async getImage(roomId, post) { return post.imageUrl; }
  async toggleLike(roomId, post) {
    const p = this.data.posts[roomId].find((x) => x.id === post.id);
    const i = p.likes.indexOf(this.user.uid);
    i >= 0 ? p.likes.splice(i, 1) : p.likes.push(this.user.uid);
    this._save();
  }
  async addComment(roomId, postId, text, myName) {
    (this.data.comments[postId] ||= []).push({ id: "c" + Date.now(), uid: this.user.uid, name: myName, text, createdAt: Date.now() });
    this.data.posts[roomId].find((x) => x.id === postId).commentCount++;
    this._save();
  }
  async deletePost(roomId, post) {
    this.data.posts[roomId] = this.data.posts[roomId].filter((x) => x.id !== post.id);
    delete this.data.comments[post.id];
    this._save();
  }

  // 試玩專用：時光機，讓寵物「經過一天」，方便測試虛弱/墓碑
  async timeTravel(roomId, hours = 24) {
    const r = this.data.rooms[roomId];
    r.lastFedAt -= hours * HOUR;
    r.createdAt -= hours * HOUR;
    this._save();
    return healthOf(r);
  }
}
