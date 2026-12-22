// ============================================================
//  本機試玩模式：還沒設定 Firebase 時使用，資料存在 localStorage。
//  介面跟 FirebaseBackend 一樣，方便先玩玩看。
// ============================================================
import {
  newRoomData, applyFeed, applyRevive, healthOf, todayKey, missionsFor, randomCode, applyBuy, applyFurniturePatch, applyBuyDecor, applySetDecor, applyBuyWear, applySetWear, applySetSpecies, applyGameReward, applySpend, applyPrize, applyCheckin, applyClaimAchievement, missionProgress, applyMissionReward,
} from "./game.js";

const KEY = "pixelpet_demo_v1";
const HOUR = 3600 * 1000;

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
    await this.saveProfile({ roomId: code, name: myName });
    return code;
  }
  async joinRoom() { throw new Error("試玩模式不能加入好友房間，請先設定 Firebase"); }
  async leaveRoom() { await this.saveProfile({ roomId: null }); }
  async removeMember(roomId, uid) {
    const r = this.data.rooms[roomId];
    r.members = r.members.filter((x) => x !== uid);
    const { [uid]: _gone, ...rest } = r.memberInfo;
    r.memberInfo = rest;
    this._save();
  }
  async updateRoom(roomId, patch) { Object.assign(this.data.rooms[roomId], patch); this._save(); }
  async setMyName(roomId, name) {
    this.data.profile.name = name;
    if (roomId) this.data.rooms[roomId].memberInfo[this.user.uid].name = name;
    this._save();
  }
  async setMyAvatar(roomId, avatar) {
    this.data.profile = { ...this.data.profile, avatar: avatar || null };
    if (roomId) {
      const info = this.data.rooms[roomId].memberInfo;
      const { avatar: _old, ...rest } = info[this.user.uid];
      info[this.user.uid] = avatar ? { ...rest, avatar } : rest;
    }
    this._save();
  }

  watchRoom(roomId, cb) { return this._watch(() => { const r = this.data.rooms[roomId]; cb(r ? { id: roomId, ...r } : null); }); }
  watchPosts(roomId, cb) { return this._watch(() => cb([...(this.data.posts[roomId] || [])].sort((a, b) => b.createdAt - a.createdAt))); }
  watchComments(roomId, postId, cb) { return this._watch(() => cb(this.data.comments[postId] || [])); }

  _md() {
    const d = this.data.missionDone[todayKey()];
    // 舊版存的是陣列（拍照任務），換新任務後重新開始
    if (!d || Array.isArray(d)) this.data.missionDone = { [todayKey()]: { done: [], prog: {} } };
    return this.data.missionDone[todayKey()];
  }
  async getMissionDone() { const d = this._md(); return { done: [...d.done], prog: { ...d.prog } }; }
  async addMissionProgress(roomId, kind, n = 1, max = false) {
    const d = this._md();
    d.prog[kind] = max ? Math.max(d.prog[kind] || 0, n) : (d.prog[kind] || 0) + n;
    this._save();
  }
  async completeMission(roomId, id) {
    const m = missionsFor(roomId, todayKey()).find((x) => x.id === id);
    if (!m) throw new Error("今天沒有這個任務");
    const d = this._md();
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

  async getGameCoins() { return (this.data.gameCoins || {})[todayKey()] || 0; }
  async claimGame(roomId, { gameId, score, coins, myName }) {
    const room = this.data.rooms[roomId];
    const { patch, earned, result } = applyGameReward(room, await this.getGameCoins(), { gameId, score, coins, uid: this.user.uid, name: myName });
    Object.assign(room, patch);
    this.data.gameCoins = { [todayKey()]: earned };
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
