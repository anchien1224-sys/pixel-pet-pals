// ============================================================
//  Firebase 版資料層：登入、Firestore 即時同步、照片儲存
// ============================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup,
  signInAnonymously, signOut, linkWithPopup,
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, orderBy,
  limit, onSnapshot, runTransaction, arrayUnion, arrayRemove, increment, writeBatch, deleteField,
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";
import {
  getStorage, ref as sRef, uploadBytes, getDownloadURL, deleteObject,
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-storage.js";
import {
  newRoomData, applyFeed, applyRevive, healthOf, todayKey, missionsFor, randomCode, MAX_MEMBERS,
  applyBuy, applyFurniturePatch, applyBuyDecor, applySetDecor, applyBuyWear, applySetWear, applySetSpecies, applyBuyPet, applyGameReward,
  applySpend, applyPrize, applyCheckin, applyClaimAchievement, missionProgress, applyMissionReward, keptInfo,
} from "./game.js";

export class FirebaseBackend {
  constructor(config, photoMode) {
    this.mode = "firebase";
    this.photoMode = photoMode;
    this.app = initializeApp(config);
    this.auth = getAuth(this.app);
    // 資料先存在手機裡：重新打開網頁時馬上就看得到寵物，不用等網路
    this.db = initializeFirestore(this.app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
    this.storage = photoMode === "storage" ? getStorage(this.app) : null;
    this.user = null;
    this.imgCache = new Map();
  }

  // ---------- 登入 ----------
  onAuth(cb) {
    onAuthStateChanged(this.auth, (u) => {
      this.user = u ? { uid: u.uid, name: u.displayName || "", isAnon: u.isAnonymous } : null;
      cb(this.user);
    });
  }
  async signInGoogle() { await signInWithPopup(this.auth, new GoogleAuthProvider()); }
  async signInGuest() { await signInAnonymously(this.auth); }
  // 訪客帳號綁定 Google：帳號不變（房間、照片都留著），之後在哪裡都能用 Google 登入同一個人
  async linkGoogle() {
    try {
      const { user: u } = await linkWithPopup(this.auth.currentUser, new GoogleAuthProvider());
      this.user = { uid: u.uid, name: u.displayName || "", isAnon: u.isAnonymous };
      return this.user;
    } catch (e) {
      if (e.code === "auth/credential-already-in-use" || e.code === "auth/email-already-in-use")
        throw new Error("這個 Google 帳號已經有自己的遊戲帳號了。可以先登出、改用 Google 登入，再把這個訪客帳號從房間移出。");
      if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") throw new Error("取消綁定了");
      throw e;
    }
  }
  async signOut() { await signOut(this.auth); }

  // ---------- 使用者資料 ----------
  async getProfile() {
    const snap = await getDoc(doc(this.db, "users", this.user.uid));
    return snap.exists() ? snap.data() : null;
  }
  async saveProfile(data) {
    await setDoc(doc(this.db, "users", this.user.uid), data, { merge: true });
  }

  // ---------- 房間 ----------
  async createRoom(petName, myName, species) {
    let code;
    for (let i = 0; i < 5; i++) {
      code = randomCode();
      if (!(await getDoc(doc(this.db, "rooms", code))).exists()) break;
    }
    await setDoc(doc(this.db, "rooms", code), newRoomData({ petName, uid: this.user.uid, name: myName, species }));
    await this.saveProfile({ roomId: code, rooms: arrayUnion(code), name: myName });
    return code;
  }

  async joinRoom(code, myName) {
    code = code.trim().toUpperCase();
    const ref = doc(this.db, "rooms", code);
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error("找不到這個房間代碼");
      const room = snap.data();
      if (room.members.includes(this.user.uid)) return;
      if (room.members.length >= MAX_MEMBERS) throw new Error(`房間已經滿了（最多 ${MAX_MEMBERS} 人）`);
      // 以前待過這個房間的話，餵食次數接著算
      const kept = keptInfo(room.memberInfo?.[this.user.uid]);
      tx.update(ref, {
        members: arrayUnion(this.user.uid),
        [`memberInfo.${this.user.uid}`]: { name: myName, joinedAt: Date.now(), ...kept },
      });
    });
    // 手機裡可能還存著「我已離開」的舊房間資料，先更新成最新的，不然一進房間就會被當成不是成員
    await getDoc(ref);
    await this.saveProfile({ roomId: code, rooms: arrayUnion(code), name: myName });
    return code;
  }

  // 在房間裡記下我的帳號類型（好友列表用來標示「訪客」）
  async setMyGuest(roomId, guest) {
    await updateDoc(doc(this.db, "rooms", roomId), { [`memberInfo.${this.user.uid}.guest`]: guest });
  }

  // 把成員移出房間（例如重複加入的帳號）。名字、頭像這些都清掉，只留下 keptInfo 那幾項，加回來時接著算
  async removeMember(roomId, uid) {
    const gone = Object.fromEntries(["name", "joinedAt", "guest", "avatar"].map((k) => [`memberInfo.${uid}.${k}`, deleteField()]));
    await updateDoc(doc(this.db, "rooms", roomId), { members: arrayRemove(uid), ...gone });
  }

  // nextId：離開後要改看哪個房間（沒有別的房間就是 null）
  async leaveRoom(roomId, nextId = null) {
    await this.removeMember(roomId, this.user.uid);
    await this.forgetRoom(roomId, nextId);
  }

  // ---------- 我的房間清單（存在自己的 users 資料裡：rooms 是全部，roomId 是現在看的那個）----------
  async openRoom(roomId) { await this.saveProfile({ roomId, rooms: arrayUnion(roomId) }); }
  async forgetRoom(roomId, nextId = null) { await this.saveProfile({ roomId: nextId, rooms: arrayRemove(roomId) }); }
  // 一次讀好幾個房間的現況。fresh = false 表示沒網路、讀到的是手機裡存的舊資料；room = null 表示房間不存在
  async peekRooms(ids) {
    return Promise.all(ids.map(async (id) => {
      try {
        const s = await getDoc(doc(this.db, "rooms", id));
        return { id, room: s.exists() ? { id, ...s.data() } : null, fresh: !s.metadata.fromCache };
      } catch { return { id, room: null, fresh: false }; }
    }));
  }

  async updateRoom(roomId, patch) {
    await updateDoc(doc(this.db, "rooms", roomId), patch);
  }

  // 改我在每個房間裡的資料。第一個是現在的房間，失敗要讓使用者知道；其他房間改不到（例如已被移出）就算了
  async _updateMe(roomIds, patch) {
    const [cur, ...others] = roomIds.map((id) => updateDoc(doc(this.db, "rooms", id), patch));
    await Promise.all([cur, Promise.allSettled(others)]);
  }
  async setMyName(roomIds, name) {
    await this.saveProfile({ name });
    await this._updateMe(roomIds, { [`memberInfo.${this.user.uid}.name`]: name });
  }
  // 頭像（很小的像素圖，直接存成文字）；null = 拿掉
  async setMyAvatar(roomIds, avatar) {
    await this.saveProfile({ avatar: avatar || null });
    await this._updateMe(roomIds, { [`memberInfo.${this.user.uid}.avatar`]: avatar || deleteField() });
  }

  watchRoom(roomId, cb, onError) {
    return onSnapshot(doc(this.db, "rooms", roomId),
      (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), onError);
  }

  watchPosts(roomId, cb, onError) {
    const q = query(collection(this.db, "rooms", roomId, "posts"), orderBy("createdAt", "desc"), limit(50));
    return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
  }

  watchComments(roomId, postId, cb) {
    const q = query(collection(this.db, "rooms", roomId, "posts", postId, "comments"), orderBy("createdAt", "asc"));
    return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }

  // 今天完成了哪些任務、每個動作做了幾次：{ done: [任務id], prog: { 動作: 次數 } }
  async getMissionDone(roomId) {
    const snap = await getDoc(doc(this.db, "rooms", roomId, "missionDone", `${todayKey()}_${this.user.uid}`));
    const d = snap.exists() ? snap.data() : {};
    return { done: d.done || [], prog: d.prog || {} };
  }

  // 記錄任務進度：一般動作加 n 次；max = true 是「單場最高分」，只在比較高時才更新
  async addMissionProgress(roomId, kind, n = 1, max = false) {
    const uid = this.user.uid, date = todayKey();
    const ref = doc(this.db, "rooms", roomId, "missionDone", `${date}_${uid}`);
    if (!max) return setDoc(ref, { uid, date, prog: { [kind]: increment(n) } }, { merge: true });
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      if (n > ((snap.exists() && snap.data().prog?.[kind]) || 0)) tx.set(ref, { uid, date, prog: { [kind]: n } }, { merge: true });
    });
  }

  // 任務做到了就領獎勵（伺服器上再檢查一次進度）
  async completeMission(roomId, id) {
    const uid = this.user.uid, date = todayKey();
    const m = missionsFor(roomId, date).find((x) => x.id === id);
    if (!m) throw new Error("今天沒有這個任務");
    const roomRef = doc(this.db, "rooms", roomId);
    const mdRef = doc(this.db, "rooms", roomId, "missionDone", `${date}_${uid}`);
    return runTransaction(this.db, async (tx) => {
      const room = (await tx.get(roomRef)).data();
      const md = await tx.get(mdRef);
      const d = md.exists() ? md.data() : {};
      const done = d.done || [];
      if (done.includes(id)) throw new Error("這個任務已經完成了");
      if (missionProgress(m, d.prog) < m.goal) throw new Error("還沒做到喔！");
      const { patch, result } = applyMissionReward(room);
      tx.update(roomRef, patch);
      tx.set(mdRef, { uid, date, done: [...done, id] }, { merge: true });
      return result;
    });
  }

  // ---------- 餵食（上傳照片 + 加經驗值）----------
  async feed(roomId, { blob, dataUrl, caption, missionId, myName }) {
    const uid = this.user.uid;
    const roomRef = doc(this.db, "rooms", roomId);
    const pre = await getDoc(roomRef);
    if (healthOf(pre.data()).id === "dead") throw new Error("寵物變成墓碑了，要先復活才能餵食");

    const postRef = doc(collection(this.db, "rooms", roomId, "posts"));
    let imageUrl = "", storagePath = "";
    if (this.photoMode === "storage") {
      storagePath = `rooms/${roomId}/${uid}/${postRef.id}.jpg`;
      const r = sRef(this.storage, storagePath);
      await uploadBytes(r, blob, { contentType: "image/jpeg" });
      imageUrl = await getDownloadURL(r);
    } else {
      await setDoc(doc(this.db, "rooms", roomId, "photos", postRef.id), { uid, data: dataUrl });
      this.imgCache.set(postRef.id, dataUrl); // 自己剛傳的照片不用再抓一次
    }

    const date = todayKey();
    const mdRef = doc(this.db, "rooms", roomId, "missionDone", `${date}_${uid}`);
    return runTransaction(this.db, async (tx) => {
      const snap = await tx.get(roomRef);
      const room = snap.data();
      let mission = false, done = [];
      if (missionId && missionsFor(roomId, date).some((m) => m.id === missionId)) {
        const md = await tx.get(mdRef);
        done = md.exists() ? md.data().done || [] : [];
        mission = !done.includes(missionId);
      }
      const { patch, result } = applyFeed(room, { uid, mission });
      tx.update(roomRef, patch);
      if (mission) tx.set(mdRef, { uid, date, done: [...done, missionId] }, { merge: true }); // merge：保留小遊戲的 gameCoins
      tx.set(postRef, {
        uid, name: myName, caption: caption || "", missionId: mission ? missionId : "",
        imageUrl, storagePath, createdAt: Date.now(), likes: [], commentCount: 0,
      });
      return result;
    });
  }

  async revive(roomId) {
    const ref = doc(this.db, "rooms", roomId);
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      tx.update(ref, applyRevive(snap.data()));
    });
  }

  // ---------- 家具 ----------
  async buyFurniture(roomId, type, x) {
    const ref = doc(this.db, "rooms", roomId);
    return runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      const { patch, item } = applyBuy(snap.data(), { type, uid: this.user.uid, id: randomCode(8), x });
      tx.update(ref, patch);
      return item;
    });
  }

  async updateFurniture(roomId, itemId, patch) {
    const ref = doc(this.db, "rooms", roomId);
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      tx.update(ref, applyFurniturePatch(snap.data(), itemId, patch));
    });
  }

  // 壁紙、地板、寵物種類：讀最新資料再改，避免跟好友同時操作時互相蓋掉
  async _roomTx(roomId, fn) {
    const ref = doc(this.db, "rooms", roomId);
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      tx.update(ref, fn(snap.data()));
    });
  }
  buyDecor(roomId, id) { return this._roomTx(roomId, (r) => applyBuyDecor(r, id)); }
  setDecor(roomId, id) { return this._roomTx(roomId, (r) => applySetDecor(r, id)); }
  buyWear(roomId, id) { return this._roomTx(roomId, (r) => applyBuyWear(r, id)); }
  setWear(roomId, slot, id) { return this._roomTx(roomId, (r) => applySetWear(r, slot, id)); }
  buyPet(roomId, id) { return this._roomTx(roomId, (r) => applyBuyPet(r, id)); }
  setSpecies(roomId, sp) { return this._roomTx(roomId, (r) => applySetSpecies(r, sp)); }

  // ---------- 夾娃娃機 / 扭蛋機 ----------
  spendCoins(roomId, cost) { return this._roomTx(roomId, (r) => applySpend(r, cost)); }
  async grantPrize(roomId, prize, x) {
    const ref = doc(this.db, "rooms", roomId);
    return runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      const { patch, result } = applyPrize(snap.data(), prize, { uid: this.user.uid, id: randomCode(8), x });
      tx.update(ref, patch);
      return result;
    });
  }

  // ---------- 每日簽到 ----------
  async checkin(roomId) {
    const ref = doc(this.db, "rooms", roomId);
    return runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      const { patch, result } = applyCheckin(snap.data(), this.user.uid);
      tx.update(ref, patch);
      return result;
    });
  }

  async claimAchievement(roomId, id) {
    const ref = doc(this.db, "rooms", roomId);
    return runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      const { patch, result } = applyClaimAchievement(snap.data(), id, this.user.uid);
      tx.update(ref, patch);
      return result;
    });
  }

  // ---------- 小遊戲 ----------
  async getGameCoins(roomId) {
    const snap = await getDoc(doc(this.db, "rooms", roomId, "missionDone", `${todayKey()}_${this.user.uid}`));
    return snap.exists() ? snap.data().gameCoins || 0 : 0;
  }

  async claimGame(roomId, { gameId, score, coins, myName }) {
    const uid = this.user.uid, date = todayKey();
    const roomRef = doc(this.db, "rooms", roomId);
    const mdRef = doc(this.db, "rooms", roomId, "missionDone", `${date}_${uid}`);
    return runTransaction(this.db, async (tx) => {
      const room = (await tx.get(roomRef)).data();
      const md = await tx.get(mdRef);
      const mdData = md.exists() ? md.data() : { uid, date, done: [] };
      const { patch, earned, result } = applyGameReward(room, mdData.gameCoins || 0, { gameId, score, coins, uid, name: myName });
      if (Object.keys(patch).length) tx.update(roomRef, patch);
      tx.set(mdRef, { ...mdData, gameCoins: earned });
      return result;
    });
  }

  // ---------- 動態牆 ----------
  async getImage(roomId, post) {
    if (post.imageUrl) return post.imageUrl;
    if (this.imgCache.has(post.id)) return this.imgCache.get(post.id);
    const snap = await getDoc(doc(this.db, "rooms", roomId, "photos", post.id));
    const url = snap.exists() ? snap.data().data : "";
    this.imgCache.set(post.id, url);
    return url;
  }

  async toggleLike(roomId, post) {
    const liked = (post.likes || []).includes(this.user.uid);
    await updateDoc(doc(this.db, "rooms", roomId, "posts", post.id), {
      likes: liked ? arrayRemove(this.user.uid) : arrayUnion(this.user.uid),
    });
  }

  async addComment(roomId, postId, text, myName) {
    const batch = writeBatch(this.db);
    const postRef = doc(this.db, "rooms", roomId, "posts", postId);
    batch.set(doc(collection(postRef, "comments")), { uid: this.user.uid, name: myName, text, createdAt: Date.now() });
    batch.update(postRef, { commentCount: increment(1) });
    await batch.commit();
  }

  async deletePost(roomId, post) {
    await deleteDoc(doc(this.db, "rooms", roomId, "posts", post.id));
    if (post.storagePath) await deleteObject(sRef(this.storage || getStorage(this.app), post.storagePath)).catch(() => {});
    else await deleteDoc(doc(this.db, "rooms", roomId, "photos", post.id)).catch(() => {});
  }
}
