// ============================================================
//  主程式：畫面切換、按鈕事件、把資料畫到畫面上
// ============================================================
import { firebaseConfig, PHOTO_MODE } from "./config.js";
import { drawSprite, SPECIES, SPECIES_IDS, PETS_BY_PRICE, STARTER_PETS, speciesOf } from "./sprites.js";
import { ACTS, SPECIAL, PROPS, emoteArt, pixelArt } from "./moods.js";
import {
  applyFeed, FIRST_PHOTO_COINS, xpToNext, stageOf, healthOf, missionsFor, missionProgress, todayKey, timeAgo, REVIVE_COST, MISSION_COINS, checkinStatus, CHECKIN_REWARDS, achievementStatus,
  furnitureOf, clampPos as clampPosLocal, ROOM_X_MIN, ROOM_X_MAX, ownsDecor, ownsWear,
  applyBuyWear, applySetWear, applyBuyDecor, applySetSpecies, applyBuyPet, ownsPet, petProgress, MAX_ROOMS,
} from "./game.js";
import { FURNITURE, FURNI_BY_ID, furniSize, drawFurniture, inSeason, seasonText } from "./furniture.js";
import { WALLS, FLOORS, DECOR, DECOR_BY_ID, DEFAULT_WALL, DEFAULT_FLOOR } from "./decor.js";
import { WEAR, WEAR_BY_ID, SLOTS, drawWear } from "./wear.js";
import { startSky, skyPhase, skySeason } from "./sky.js";
import { holidayToday } from "./holiday.js";
import { sfx, music, unlockAudio, soundSettings, petSfx, petSfxStop } from "./sfx.js";
import { GAMES, GAME_DAILY_CAP, CLAW_PRIZES, GACHA_PRIZES, RARITY, prizeInfo, applySpend } from "./game.js";
import * as blocksGame from "./games/blocks.js";
import * as hoopsGame from "./games/hoops.js";
import * as jumpGame from "./games/jump.js";
import * as stackGame from "./games/stack.js";
import * as simonGame from "./games/simon.js";
import { initInstall } from "./install.js";
import * as memoryGame from "./games/memory.js";
import * as guessGame from "./games/guess.js";
import * as clawGame from "./games/claw.js";
import * as gachaGame from "./games/gacha.js";
import { installIcons, ic, COIN } from "./icons.js";
import { shootRoom, makeCard, loadSnapFont } from "./snap.js";

installIcons();

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

// localStorage 有時候會被瀏覽器禁用，包起來比較安全
function store(key, val) {
  try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch { return null; }
}

// 任務的像素圖示（沒有任務 = 一般餵食）
const missionIcon = (id) => ic(id ? "m-" + id : "m-feed"); // 舊的拍照任務（動態牆上舊照片的標籤）

// 像素風確認視窗（取代瀏覽器的 confirm）
function ask(text, yes = "確定") {
  return new Promise((resolve) => {
    $("#ask-text").textContent = text;
    $("#btn-ask-yes").textContent = yes;
    $("#modal-ask").classList.add("open");
    const done = (v) => { $("#modal-ask").classList.remove("open"); resolve(v); };
    $("#btn-ask-yes").onclick = () => done(true);
    $("#btn-ask-no").onclick = () => done(false);
  });
}

const state = {
  backend: null, user: null, profile: null, roomId: null, room: null,
  posts: [], mission: { done: [], prog: {} }, unsub: [], pendingPhoto: null, pendingMission: "",
  commentUnsub: new Map(), joinCode: "", lastSeenPost: 0, setupSpecies: "mochi",
  adding: false, // 正在「加入其他房間」的畫面（原本的房間還開著）
};

// ---------------- 啟動 ----------------
async function boot() {
  const configured = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("請貼上");
  try {
    if (configured) {
      const { FirebaseBackend } = await import("./backend-firebase.js");
      state.backend = new FirebaseBackend(firebaseConfig, PHOTO_MODE);
    } else throw "demo";
  } catch (e) {
    if (e !== "demo") console.error(e);
    const { LocalBackend } = await import("./backend-local.js");
    state.backend = new LocalBackend();
    // 試玩版：把可以試著加入的房間代碼列出來，點一下就填好
    const { DEMO_CODES } = await import("./backend-local.js");
    $("#demo-codes").classList.remove("hidden");
    DEMO_CODES.forEach((code) => {
      const b = document.createElement("button");
      b.className = "chip"; b.textContent = code;
      b.onclick = () => { $("#setup-code").value = code; };
      $("#demo-codes .chips").append(b);
    });
  }
  const demo = state.backend.mode === "local";
  $("#demo-hint").classList.toggle("hidden", !demo);
  $("#demo-tools").classList.toggle("hidden", !demo);
  $("#mode-text").innerHTML = demo ? "本機試玩模式（資料只存在這台裝置）" : `已連線 Firebase ${ic("check")}`;
  if (demo) { $("#btn-google").classList.add("hidden"); $("#btn-guest").textContent = "開始試玩"; $("#guest-hint").classList.add("hidden"); }
  if (/Line\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent)) $("#inapp-warning").classList.remove("hidden");

  initInstall({ isGuest: () => !demo && !!state.user?.isAnon, isDemo: () => demo });

  const joinCode = new URLSearchParams(location.search).get("join");
  if (joinCode) $("#setup-code").value = state.joinCode = joinCode.trim().toUpperCase();

  drawSprite($("#login-pet"), "egg");
  startSky($("#win-cv"), { extra: () => (state.room ? holidayToday(state.room)?.sky : null) });
  setInterval(holidayFx, 650);
  // 載入畫面的百分比跟著進度條跑
  setInterval(() => {
    const fill = $("#load-fill");
    const ld = $("#screen-loading");
    if (!ld.classList.contains("active") || ld.classList.contains("screen-done")) return;
    const pct = Math.round((fill.offsetWidth / fill.parentElement.clientWidth) * 100);
    $("#load-pct").textContent = Math.min(100, pct) + "%";
  }, 100);
  $("#setup-more").textContent = SPECIES_IDS.length - STARTER_PETS.length;
  renderSpeciesPicker($("#setup-species"), STARTER_PETS, state.setupSpecies, (id) => { state.setupSpecies = id; });
  state.backend.onAuth(onAuthChanged);
  setInterval(() => { if (state.room) { renderPet(); renderMissions(); } refreshTimes(); }, 60 * 1000);
}

async function onAuthChanged(user) {
  cleanup();
  state.user = user;
  if (!user) { photoJobs.clear(); renderPhotoJobs(); return show("screen-login"); }
  show("screen-loading");
  try {
    state.profile = (await state.backend.getProfile()) || {};
    if (!state.profile.name) state.profile.name = user.name || "玩家" + user.uid.slice(0, 4);
    $("#setup-name").value = state.profile.name;
    // 以前只記一個房間（roomId），沒有清單的人就從那一個開始
    const ids = state.profile.rooms ||= [];
    const cur = state.profile.roomId || ids[0];
    if (!cur) return showSetup();
    if (!ids.includes(cur)) { ids.push(cur); state.backend.openRoom(cur).catch(() => {}); }
    enterRoom(cur);
  } catch (e) { toastErr(e); showSetup(); }
}

function cleanup() {
  flushMissions(); // 還沒存的任務進度要存到「現在這個」房間，不能帶去下一個
  enterSeq++;
  closeCamera();
  state.unsub.forEach((f) => f && f());
  state.unsub = [];
  state.commentUnsub.forEach((f) => f());
  state.commentUnsub.clear();
  state.room = null; state.roomId = null; state.posts = []; serverRoom = null;
  state.mission = { done: [], prog: {} }; gameCoinsToday = 0;
  state.adding = false;
  $("#feed-dot").classList.add("hidden");
  $$(".modal.open").forEach((m) => m.id !== "modal-ask" && m.classList.remove("open"));
  for (const el of [$("#set-pet"), $("#set-name")]) { el.value = ""; delete el.dataset.from; }
  $("#feed-list").innerHTML = "";
  postEls.clear();
  setEditing(false);
  $("#furni-layer").innerHTML = "";
  furniEls.clear();
  petReset();
  holidayShown = null;
  closeGame();
}

let loadDoneTimer = 0;
function show(id) {
  const ld = $("#screen-loading");
  const wasLoading = ld.classList.contains("active") && !ld.classList.contains("screen-done");
  clearTimeout(loadDoneTimer);
  if (id === "screen-loading") {
    if (!wasLoading) {
      // 重新開始跑進度條
      ld.classList.remove("screen-done");
      const fill = $("#load-fill");
      fill.style.animation = "none"; void fill.offsetWidth; fill.style.animation = "";
      $("#load-pct").textContent = "0%";
    }
    return switchScreen(id);
  }
  switchScreen(id);
  if (wasLoading) {
    // 載入完成：下一個畫面已經準備好了，載入畫面蓋在上面讓進度條衝到 100% 再淡出
    ld.classList.add("screen-done");
    $("#load-pct").textContent = "100%";
    loadDoneTimer = setTimeout(() => ld.classList.remove("screen-done"), 450);
  } else ld.classList.remove("screen-done");
}
function switchScreen(id) {
  $$(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
}

// ---------------- 房間 ----------------
let enterSeq = 0; // 每次換房間就 +1，上一個房間晚到的資料才不會畫到新房間
function enterRoom(roomId) {
  cleanup();
  const seq = enterSeq, here = () => seq === enterSeq;
  state.roomId = roomId;
  state.lastSeenPost = Number(store("pp_lastSeen_" + roomId) || store("pp_lastSeen") || 0);
  show("screen-loading");
  const onErr = (e) => { if (here()) toastErr(e); };
  const off = state.backend.watchRoom(roomId, (room) => {
    if (!here()) return;
    if (!room || !room.members.includes(state.user.uid)) return void roomGone(roomId, here);
    const prev = state.room;
    state.room = room; serverRoom = room;
    // 記下我是不是訪客，好友列表才分得出重複加入的帳號
    const me = room.memberInfo?.[state.user.uid];
    if (state.backend.setMyGuest && me && me.guest !== !!state.user.isAnon) state.backend.setMyGuest(roomId, !!state.user.isAnon).catch(() => {});
    if (!state.adding && !$("#screen-main").classList.contains("active")) show("screen-main");
    renderRoom(prev);
    if (!prev) { maybeAskCheckin(); maybeSwitchRoom(); checkOtherRooms(); }
  }, (e) => { if (here()) { onErr(e); showSetup(); } });
  if (!here()) return off(); // 一打開就發現房間不見、已經換去別間了
  state.unsub.push(off);
  state.unsub.push(state.backend.watchPosts(roomId, (posts) => { if (here()) { state.posts = posts; renderFeed(); } }, onErr));
  loadMissionDone();
  loadGameCoins();
}

// 房間不見了，或我被移出了：從清單拿掉，改看下一個房間
async function roomGone(roomId, here) {
  // 手機裡可能存著「我已離開」的舊資料，先跟伺服器確認；其實還在的話，畫面會自己更新
  const [{ room, fresh }] = await state.backend.peekRooms([roomId]);
  if (!here() || room?.members.includes(state.user.uid)) return;
  if (!fresh) { toast("網路不穩，請稍後再試"); return showSetup(); }
  const next = dropRoom(roomId);
  state.backend.forgetRoom(roomId, next).catch(() => {});
  toast(next ? `已經不在房間 ${roomId} 了，先帶你到另一個房間` : "找不到房間，請重新建立或加入");
  if (next) enterRoom(next); else { cleanup(); showSetup(); }
}

// ---------------- 多個房間 ----------------
// state.profile.rooms 是我待著的所有房間；現在看的是 state.roomId
const myRooms = () => state.profile?.rooms || [];
// 現在的房間排第一個（改暱稱、頭像時每個房間都要改）
const myRoomsHereFirst = () => [state.roomId, ...myRooms().filter((id) => id !== state.roomId)];

function dropRoom(roomId) {
  state.profile.rooms = myRooms().filter((id) => id !== roomId);
  return state.profile.roomId = state.profile.rooms[0] || null;
}

function switchRoom(roomId) {
  $("#modal-rooms").classList.remove("open");
  if (roomId === state.roomId) return;
  state.profile.roomId = roomId;
  state.backend.openRoom(roomId).catch(() => {});
  switchView("view-pet");
  enterRoom(roomId);
}

// 加入或建立好了：記進清單、進去
async function arrive(roomId) {
  if (!myRooms().includes(roomId)) state.profile.rooms = [...myRooms(), roomId];
  state.profile.roomId = roomId;
  if (state.profile.avatar) await state.backend.setMyAvatar([roomId], state.profile.avatar).catch(() => {});
  switchView("view-pet");
  enterRoom(roomId);
}

function checkRoomLimit() {
  if (myRooms().length >= MAX_ROOMS) throw new Error(`最多同時待在 ${MAX_ROOMS} 個房間，要先離開一個才能再加入`);
}

// 建立 / 加入房間的畫面。已經有房間的人從清單進來時，可以按「返回」
function showSetup(adding = false) {
  state.adding = adding;
  $("#setup-title").textContent = adding ? "加入其他房間" : "歡迎！";
  $("#setup-back").classList.toggle("hidden", !adding);
  $("#setup-logout").classList.toggle("hidden", adding);
  $("#setup-name-panel").classList.toggle("hidden", adding); // 每個房間用同一個暱稱，不用再填
  $("#setup-create-panel")[adding ? "before" : "after"]($("#setup-join-panel")); // 已經有房間的人多半是要輸入代碼，放上面
  if (adding) { $("#setup-name").value = state.profile.name; $("#setup-pet").value = $("#setup-code").value = ""; }
  show("screen-setup");
  $("#screen-setup .scroll").scrollTop = 0;
}
function closeSetup() { state.adding = false; show("screen-main"); }

async function openRooms() {
  $("#modal-rooms").classList.add("open");
  renderRooms([{ id: state.roomId, room: state.room }]);
  const infos = await loadRooms();
  if ($("#modal-rooms").classList.contains("open")) renderRooms(infos);
}

// 讀每個房間的現況；已經不在裡面的順便從清單拿掉
async function loadRooms() {
  const seq = enterSeq, others = myRooms().filter((id) => id !== state.roomId);
  const infos = await state.backend.peekRooms(others);
  if (seq !== enterSeq) return [];
  const gone = infos.filter((x) => x.fresh && !x.room?.members.includes(state.user.uid)).map((x) => x.id);
  gone.forEach((id) => state.backend.forgetRoom(id, state.roomId).catch(() => {}));
  state.profile.rooms = myRooms().filter((id) => !gone.includes(id));
  const ok = infos.filter((x) => !gone.includes(x.id));
  // 別的房間有寵物快不行了，上面的房間名字旁邊亮紅點
  $("#rooms-dot").classList.toggle("hidden", !ok.some((x) => x.room && ["weak", "dead"].includes(healthOf(x.room).id)));
  return ok;
}
const checkOtherRooms = () => loadRooms().catch(() => {});

function renderRooms(infos) {
  const byId = { ...Object.fromEntries(infos.map((x) => [x.id, x.room])), [state.roomId]: state.room };
  const list = $("#rooms-list");
  list.innerHTML = "";
  $("#rooms-count").textContent = `${myRooms().length} / ${MAX_ROOMS}`;
  myRooms().forEach((id) => {
    const r = byId[id], here = id === state.roomId;
    const el = document.createElement("button");
    el.className = "room-row" + (here ? " here" : "");
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 80;
    const info = document.createElement("span"), name = document.createElement("b"), sub = document.createElement("small"), go = document.createElement("em");
    if (r) {
      const h = healthOf(r);
      drawSprite(cv, h.id === "dead" ? "dead" : stageOf(r.level).id, { weak: h.id === "weak", species: r.species, wear: r.wear });
      name.textContent = `${r.petName} Lv.${r.level}`;
      sub.textContent = `${h.label}・${r.members.length} 人`;
      sub.className = h.id === "dead" ? "health-dead" : ["weak", "hungry"].includes(h.id) ? "health-weak" : "health-good";
    } else {
      name.textContent = `房間 ${id}`;
      sub.textContent = id in byId ? "現在讀不到，等一下再試" : "讀取中…";
    }
    go.textContent = here ? "目前在這" : "切換";
    info.append(name, sub);
    el.append(cv, info, go);
    el.onclick = () => switchRoom(id);
    list.append(el);
  });
  const full = myRooms().length >= MAX_ROOMS;
  $("#btn-rooms-add").disabled = full;
  $("#rooms-tip").textContent = full ? `已經到 ${MAX_ROOMS} 個房間的上限，離開一個才能再加入。` : "每個房間的寵物、金幣、任務都是分開算的。";
}

// 已經有房間的人點了別人的邀請連結：問要不要加入（原本的房間會留著）
async function maybeSwitchRoom() {
  const code = state.joinCode, oldId = state.roomId;
  if (!code) return;
  state.joinCode = "";
  history.replaceState(history.state, "", location.pathname);
  if (code === oldId) return;
  if (myRooms().includes(code)) return switchRoom(code);
  try {
    checkRoomLimit();
    if (!(await ask(`要加入房間 ${code} 嗎？原本的房間會留著，點左上角的寵物名字就能切換。`, "加入"))) return;
    if (state.roomId !== oldId) return;
    await arrive(await state.backend.joinRoom(code, state.profile.name));
  } catch (e) { toastErr(e); }
}

async function loadMissionDone() {
  const roomId = state.roomId;
  let d;
  try { d = await state.backend.getMissionDone(roomId); } catch { d = { done: [], prog: {} }; }
  if (state.roomId !== roomId) return;
  state.mission = d;
  renderMissions();
  checkMissions();
}

// ---------------- 每日任務進度 ----------------
// 做了某個動作就記一筆（摸摸這種會連按的，先在手機上累積，停下來 0.8 秒再一次存）
// max = true：小遊戲的單場分數，只記最高的
const missionBuf = {};
let missionFlushT = 0, missionQueue = Promise.resolve();
const missionClaiming = new Set();
function track(kind, n = 1, max = false) {
  if (!state.roomId || !(n > 0)) return;
  const prog = state.mission.prog;
  prog[kind] = max ? Math.max(prog[kind] || 0, n) : (prog[kind] || 0) + n;
  // 今天的任務裡沒有這個動作就不用存
  if (!missionsFor(state.roomId, todayKey()).some((m) => m.kind === kind)) return;
  const roomId = state.roomId;
  if (max) { missionQueue = missionQueue.then(() => state.backend.addMissionProgress(roomId, kind, n, true)).catch(() => {}); checkMissions(); return; }
  missionBuf[kind] = (missionBuf[kind] || 0) + n;
  clearTimeout(missionFlushT);
  missionFlushT = setTimeout(flushMissions, 800);
  renderMissions();
}
function flushMissions() {
  clearTimeout(missionFlushT);
  const roomId = state.roomId;
  if (!roomId) return;
  for (const [kind, n] of Object.entries(missionBuf)) {
    delete missionBuf[kind];
    missionQueue = missionQueue.then(() => state.backend.addMissionProgress(roomId, kind, n)).catch(() => {});
  }
  checkMissions();
}
// 做到了就自動完成、領獎勵（等進度存好再領，伺服器會再檢查一次）
function checkMissions() {
  if (!state.roomId) return;
  const roomId = state.roomId;
  for (const m of missionsFor(roomId, todayKey())) {
    const claimKey = roomId + "/" + m.id;
    if (state.mission.done.includes(m.id) || missionClaiming.has(claimKey)) continue;
    if (missionProgress(m, state.mission.prog) < m.goal) continue;
    missionClaiming.add(claimKey);
    missionQueue = missionQueue.then(async () => {
      try {
        const res = await state.backend.completeMission(roomId, m.id);
        if (state.roomId !== roomId) return;
        state.mission.done = [...state.mission.done, m.id];
        sfx("coin");
        toast(`任務完成「${m.text}」！+${res.coins} 金幣　+${res.gained} XP`);
        if (res.leveledUp) setTimeout(() => showLevelUp(res), 1500);
      } catch (e) { if (!/已經完成/.test(e.message)) console.warn(e); else if (state.roomId === roomId) state.mission.done = [...state.mission.done, m.id]; }
      finally { missionClaiming.delete(claimKey); renderMissions(); }
    });
  }
  renderMissions();
}
function goMission(m) {
  if (m.go === "feed") return openCamera();
  if (m.go === "pet") { switchView("view-pet"); if (m.kind === "move") setTimeout(() => toast("按房間左下角的「擺放」，拖一個家具換位置"), 300); else setTimeout(() => toast("點一下寵物就是摸摸牠"), 300); return; }
  if (m.go === "feed-list") return switchView("view-feed");
  if (m.go === "shop") { switchView("view-shop"); setTimeout(() => toast("在商店的「服裝」幫寵物換衣服"), 300); return; }
  switchView("view-games");
}

// ---------------- 先在畫面上改好，再等伺服器 ----------------
// 換裝、換壁紙這種小事不用等網路回來，按下去畫面就馬上變；
// 萬一伺服器拒絕了，就換回伺服器上的樣子
let serverRoom = null;
async function optimistic(patch, send) {
  const prev = state.room, roomId = state.roomId;
  state.room = { ...prev, ...patch };
  renderRoom(prev);
  try { await send(); }
  catch (e) {
    if (state.roomId === roomId && serverRoom && state.room !== serverRoom) { const cur = state.room; state.room = serverRoom; renderRoom(cur); }
    throw e;
  }
}

function renderRoom(prev) {
  const r = state.room;
  $("#top-name").textContent = r.petName;
  $("#top-lv").textContent = "Lv." + r.level;
  $("#top-coins").textContent = r.coins;
  renderDecor();
  renderGames();
  refreshAvatars();
  renderAccount();
  renderMachineCoins();
  renderPet();
  renderMembers();
  renderFurniture();
  renderShop();
  renderMissions();
  renderSpeciesPicker($("#set-species"), PETS_BY_PRICE.filter((id) => ownsPet(r, id)), r.species || "mochi", (id) => setPet(id));
  fillInput($("#set-pet"), r.petName);
  fillInput($("#set-name"), state.profile.name);
  $("#room-code").textContent = r.id;
  // 好友餵食時也播放一下吃東西動畫
  if (prev && (r.totalFeeds || 0) > (prev.totalFeeds || 0) && r.lastFedBy !== state.user.uid) {
    playEat(`${r.memberInfo[r.lastFedBy]?.name || "好友"} 餵了我！`);
  }
}

// 資料更新時填入輸入框，但使用者改到一半的內容不蓋掉
function fillInput(el, value) {
  if (el.value === (el.dataset.from ?? "")) el.value = value;
  el.dataset.from = value;
}

// 只重畫寵物本人（換表情、眨眼的時候用）
function petDraw() {
  const r = state.room, health = healthOf(r).id, hol = holidayToday(r);
  const wear = hol?.hat && !r.wear?.head ? { ...r.wear, head: hol.hat } : r.wear; // 節日沒戴帽子就自動戴上節日帽
  drawSprite($("#pet-canvas"), health === "dead" ? "dead" : petStage(), {
    weak: health === "weak", closed: pet.mode === "sleep", species: petSpecies(), wear, face: pet.faceNow || (pet.blink ? { eyes: "closed" } : null),
  });
}
const petSpecies = () => state.room.species || "mochi";
const petStage = () => stageOf(state.room.level).id;

function renderPet() {
  const r = state.room;
  const health = healthOf(r);
  const stage = stageOf(r.level);
  const dead = health.id === "dead", weak = health.id === "weak";
  const cv = $("#pet-canvas");
  const hol = holidayToday(r);
  const wear = hol?.hat && !r.wear?.head ? { ...r.wear, head: hol.hat } : r.wear; // 節日沒戴帽子就自動戴上節日帽
  petDraw();
  cv.classList.toggle("bob", !dead && !weak && !pet.anim && !cv.classList.contains("eat") && !cv.classList.contains("walk") && pet.mode !== "sleep");
  renderHoliday(hol);
  $("#pet-wrap").classList.toggle("hat", !!wear?.head && !dead);
  cv.classList.toggle("weak", weak);

  const need = xpToNext(r.level);
  $("#st-stage").textContent = dead ? "墓碑" : stage.name;
  $("#st-level").textContent = "Lv." + r.level;
  $("#st-xpfill").style.width = Math.min(100, (r.xp / need) * 100) + "%";
  $("#st-xptext").textContent = `${r.xp} / ${need} XP`;
  const h = $("#st-health");
  h.textContent = health.label;
  h.className = dead ? "health-dead" : weak || health.id === "hungry" ? "health-weak" : "health-good";
  const who = r.lastFedBy ? (r.memberInfo[r.lastFedBy]?.name || "某人") : "";
  $("#st-last").textContent = r.lastFedBy ? `${timeAgo(r.lastFedAt)}（${who}）` : "還沒被餵過";

  $("#btn-feed").classList.toggle("hidden", dead);
  $("#btn-revive").classList.toggle("hidden", !dead);
  $("#btn-revive").innerHTML = `${ic("star")} 花 ${REVIVE_COST} 金幣復活（目前 ${r.coins}）`;
  $("#feed-hint").textContent = dead
    ? "超過 7 天沒人餵…集滿金幣就能讓牠復活，從蛋重新養"
    : `每張照片 +10 經驗值，每日第一張另外 +${FIRST_PHOTO_COINS} 金幣`;

  updateRoomLight();
  if (!cv.classList.contains("eat") && !pet.talking) $("#pet-bubble").textContent = bubbleText(health, stage);
  if (dead || weak) petGoHome();
}

// 窗外的天色、房間的光線（晚上有擺燈就比較亮）
const LIGHT_FURNI = ["lamp", "lights", "tv", "fishbowl", "neon50", "discoball", "arcade", "xmastree", "pumpkin", "lantern"];
function updateRoomLight() {
  const sc = $("#room-scene"), phase = skyPhase();
  for (const p of ["dawn", "day", "dusk", "night"]) sc.classList.toggle("sky-" + p, p === phase);
  sc.classList.toggle("lit", furnitureOf(state.room || {}).some((f) => f.placed && LIGHT_FURNI.includes(f.type)));
}

function bubbleText(health, stage) {
  if (health.id === "dead") return "R.I.P.";
  if (pet.mode === "sleep") return "呼…呼…";
  if (pet.mode === "sit" && health.id !== "weak") return stage.id === "egg" ? "（蛋窩著不動）" : "好舒服～";
  if (stage.id === "egg") return health.id === "weak" ? "（蛋殼好冷…）" : ["（咕嚕咕嚕）", "（蛋在晃動）", "（喀…喀…）"][Math.floor(Date.now() / 60000) % 3];
  return { full: "好飽～謝謝！", ok: "今天拍了什麼？", hungry: "肚子餓了…", weak: "好…餓…" }[health.id];
}

function renderMembers() {
  const r = state.room;
  const list = $("#member-list");
  list.innerHTML = "";
  r.members.forEach((uid) => {
    const info = r.memberInfo[uid] || { name: "?" };
    const li = document.createElement("li");
    li.append(avatar(uid, info.name));
    const name = document.createElement("span");
    name.textContent = info.name + (uid === state.user.uid ? "（我）" : "");
    // 舊房間沒有 feeds 欄位，就用載入的照片數
    const feeds = info.feeds ?? state.posts.filter((p) => p.uid === uid).length;
    if (info.guest && state.backend.mode !== "local") {
      const tag = document.createElement("em");
      tag.className = "guest-tag"; tag.textContent = "訪客";
      name.append(tag);
    }
    const small = document.createElement("small");
    small.textContent = `餵了 ${feeds} 次`;
    li.append(name, small);
    // 別人可以被移出（例如同一個人不小心用兩個帳號加入）
    if (uid !== state.user.uid) {
      const kick = document.createElement("button");
      kick.className = "btn kick";
      kick.textContent = "移出";
      kick.onclick = () => kickMember(uid, info.name, kick);
      li.append(kick);
    }
    list.append(li);
  });
  $("#member-count").textContent = `${r.members.length} / 6`;
}

async function kickMember(uid, name, btn) {
  const same = state.room.memberInfo[uid]?.name === state.profile.name;
  const msg = same
    ? `要把另一個「${name}」移出房間嗎？如果那是你在別的瀏覽器開的帳號，移出後就只剩現在這個。照片會留著。`
    : `要把「${name}」移出房間嗎？照片會留著，之後他可以再用代碼加回來。`;
  if (!(await ask(msg, "移出"))) return;
  await run(btn, async () => {
    await state.backend.removeMember(state.roomId, uid);
    toast(`已經把「${name}」移出房間`);
  });
}

function renderAccount() {
  const u = state.user, local = state.backend.mode === "local";
  $("#account-panel").classList.toggle("hidden", local || !u);
  if (local || !u) return;
  $("#account-text").textContent = u.isAnon ? "現在是：訪客帳號" : `現在是：Google 帳號${u.name ? `（${u.name}）` : ""}`;
  $("#btn-link-google").classList.toggle("hidden", !u.isAnon);
  $("#account-guest-tip").classList.toggle("hidden", !u.isAnon);
}

function avatar(uid, name) {
  const el = document.createElement("div");
  el.className = "avatar";
  el.dataset.uid = uid;
  el.dataset.name = name || "?";
  paintAvatar(el, uid, name);
  return el;
}

// 有上傳頭像就用頭像，沒有就是彩色方塊 + 名字第一個字
function paintAvatar(el, uid, name, pic = state.room?.memberInfo?.[uid]?.avatar) {
  const colors = ["#ff8fb1", "#ffd84d", "#7cdc8c", "#6fc3ff", "#c79bff", "#ffab6b"];
  let h = 0; for (const c of uid) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  el.style.background = pic ? `url(${pic})` : colors[h % colors.length];
  el.classList.toggle("pic", !!pic);
  el.textContent = (name || "?").slice(0, 1);
}

// 房間資料更新時，畫面上所有頭像一起換
function refreshAvatars() {
  $$(".avatar[data-uid]").forEach((el) => paintAvatar(el, el.dataset.uid, state.room?.memberInfo?.[el.dataset.uid]?.name || el.dataset.name));
  const me = state.user?.uid;
  if (me) {
    paintAvatar($("#my-avatar"), me, state.profile?.name, state.room?.memberInfo?.[me]?.avatar ?? state.profile?.avatar);
    $("#btn-avatar-del").classList.toggle("hidden", !$("#my-avatar").classList.contains("pic"));
  }
}

// 把照片變成 32×32 的像素頭像（取正中間的正方形）
const AVATAR_PX = 32;
async function makeAvatar(file) {
  const img = await new Promise((ok, bad) => {
    const i = new Image(), url = URL.createObjectURL(file);
    i.onload = () => { URL.revokeObjectURL(url); ok(i); };
    i.onerror = () => { URL.revokeObjectURL(url); bad(new Error("讀不到這張照片，換一張試試")); };
    i.src = url;
  });
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const c = document.createElement("canvas");
  c.width = c.height = AVATAR_PX;
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, AVATAR_PX, AVATAR_PX);
  // 顏色減少一點，更有復古像素的感覺
  const d = g.getImageData(0, 0, AVATAR_PX, AVATAR_PX), px = d.data;
  for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, Math.round(px[i + k] / 24) * 24);
  g.putImageData(d, 0, 0);
  return c.toDataURL("image/png");
}

// 只換掉我自己的頭像欄位（給畫面先更新用）
function withMyAvatar(pic) {
  const uid = state.user.uid, { avatar: _old, ...rest } = state.room.memberInfo[uid] || {};
  return { memberInfo: { ...state.room.memberInfo, [uid]: pic ? { ...rest, avatar: pic } : rest } };
}

async function onAvatarChosen(file) {
  if (!file) return;
  try {
    const pic = await makeAvatar(file);
    state.profile.avatar = pic;
    if (state.room) await optimistic(withMyAvatar(pic), () => state.backend.setMyAvatar(myRoomsHereFirst(), pic));
    else await state.backend.setMyAvatar([], pic);
    refreshAvatars();
    toast("頭像換好了！");
  } catch (e) { toastErr(e); }
}

// ---------------- 餵食 ----------------
// 像素復古相機：直接在畫面裡開相機拍照（不支援時改用相簿）
const cam = { stream: null, facing: "environment", token: 0, open: false, zoom: 1, starting: false, snapping: false };
const ZOOM_MAX = 4;

// 放大：用裁切的方式放大（每支手機都能用），拍下來的照片和取景框看到的一樣
function setZoom(z) {
  cam.zoom = Math.round(Math.min(ZOOM_MAX, Math.max(1, z)) * 10) / 10;
  const v = $("#cam-video");
  v.style.transform = `${cam.facing === "user" ? "scaleX(-1) " : ""}scale(${cam.zoom})`;
  $("#cam-zoom-text").textContent = cam.zoom.toFixed(1).replace(".0", "") + "x";
  $$("#cam-zoom button").forEach((b) => b.classList.toggle("sel", Math.abs(+b.dataset.z - cam.zoom) < 0.05));
}

// 兩隻手指捏合放大縮小
function bindPinch() {
  const scr = $(".cam-screen"), pts = new Map();
  let startDist = 0, startZoom = 1;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  scr.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { startDist = dist(); startZoom = cam.zoom; }
  });
  scr.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && startDist > 0) setZoom(startZoom * dist() / startDist);
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) startDist = 0; };
  scr.addEventListener("pointerup", up);
  scr.addEventListener("pointercancel", up);
}

function openCamera(missionId = "") {
  if (!state.room) return;
  if (healthOf(state.room).id === "dead") return toast("寵物變成墓碑了，要先復活");
  state.pendingMission = missionId;
  $("#cam-mission").innerHTML = `${ic("m-feed")} 拍照餵食`;
  cam.open = true;
  $("#cam").classList.add("open");
  setZoom(1);
  startCamStream();
}

function pickFromGallery() {
  closeCamera();
  $("#photo-input").value = "";
  $("#photo-input").click();
}

function stopCamStream() {
  cam.token++;
  cam.stream?.getTracks().forEach((t) => t.stop());
  cam.stream = null;
  cam.starting = false;
  $("#cam-wait").classList.add("hidden");
  $("#cam-video").srcObject = null;
}

function camFail(text) {
  cam.starting = false;
  $("#cam-wait").classList.add("hidden");
  $("#cam-msg-text").textContent = text;
  $("#cam-msg").classList.remove("hidden");
  $("#cam-led").classList.add("off");
  $("#cam-flip").disabled = true;
  if (state.room) drawSprite($("#cam-pet"), stageOf(state.room.level).id, { species: state.room.species, closed: true, wear: state.room.wear });
}

async function startCamStream() {
  stopCamStream();
  const my = cam.token;
  $("#cam-msg").classList.add("hidden");
  $("#cam-led").classList.remove("off");
  if (!navigator.mediaDevices?.getUserMedia) return camFail("這個瀏覽器不能直接開相機，改用相簿選照片吧！");
  cam.starting = true;
  $("#cam-wait").classList.remove("hidden");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: cam.facing }, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false,
    });
    if (my !== cam.token || !cam.open) { stream.getTracks().forEach((t) => t.stop()); return; }
    cam.stream = stream;
    const v = $("#cam-video");
    v.srcObject = stream;
    setZoom(cam.zoom);
    await v.play().catch(() => {});
    if (my !== cam.token) return;
    cam.starting = false;
    $("#cam-wait").classList.add("hidden");
    const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
    $("#cam-flip").disabled = devices.filter((x) => x.kind === "videoinput").length < 2;
  } catch (e) {
    if (my !== cam.token) return;
    camFail(e.name === "NotAllowedError" || e.name === "SecurityError"
      ? "相機權限被拒絕了…可以到瀏覽器設定打開，或先從相簿選照片。"
      : "找不到可以用的相機，改用相簿選照片吧！");
  }
}

function closeCamera() {
  cam.open = false;
  cam.snapping = false;
  $("#cam-shutter").classList.remove("snap");
  $(".cam-freeze")?.remove();
  stopCamStream(); // 一關掉就把鏡頭真的關掉（狀態列的相機燈號也會跟著熄掉）
  $("#cam").classList.remove("open");
}

function snapPhoto() {
  const v = $("#cam-video");
  if (cam.starting || cam.snapping) return; // 鏡頭還在開，或已經按過快門
  if (!cam.stream || !v.videoWidth) return pickFromGallery();
  cam.snapping = true;
  sfx("shutter");
  // 取正中間的正方形（跟取景框看到的一樣；有放大就裁得更小），直接畫成最後要存的大小
  const side = Math.min(v.videoWidth, v.videoHeight) / cam.zoom;
  const out = Math.round(Math.min(1440, photoMaxSide(), Math.max(side, 720)));
  const c = document.createElement("canvas");
  c.width = c.height = out;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (cam.facing === "user") { ctx.translate(out, 0); ctx.scale(-1, 1); }
  ctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, out, out);
  // 取景框停在剛拍的那一張，鏡頭馬上關
  c.className = "cam-freeze";
  v.after(c);
  stopCamStream();
  const fl = $("#cam-flash"), sh = $("#cam-shutter");
  fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go");
  sh.classList.add("snap");
  navigator.vibrate?.(30);
  setTimeout(() => {
    if (!cam.snapping) return; // 閃光的時候就按了關閉
    closeCamera();
    showFeedPreview(c);
  }, 250);
}

// 資料庫一筆最多 1MB，所以最長邊 1440
const photoMaxSide = () => state.backend.mode === "local" ? 800 : PHOTO_MODE === "storage" ? 2048 : 1440;

// 打開餵食視窗：預覽直接用畫好的照片，壓縮在背景做，不用等
function showFeedPreview(canvas) {
  const ready = encodePhoto(canvas);
  ready.catch(() => {}); // 失敗會在送出時處理
  state.pendingPhoto = { ready };
  canvas.className = "";
  $("#feed-preview").replaceChildren(canvas);
  $("#feed-caption").value = "";
  $("#btn-feed-go").disabled = false;
  $("#modal-feed").classList.add("open");
}

// 從相簿選的照片：先打開視窗，再讀照片
async function onPhotoChosen(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("請選擇圖片檔");
  const loading = state.pendingPhoto = {};
  $("#feed-preview").textContent = "讀取照片中…";
  $("#btn-feed-go").disabled = true;
  $("#modal-feed").classList.add("open");
  const still = () => state.pendingPhoto === loading && $("#modal-feed").classList.contains("open");
  try {
    const canvas = await loadPhoto(file, photoMaxSide());
    if (still()) showFeedPreview(canvas);
  } catch (e) {
    if (!still()) return;
    $("#modal-feed").classList.remove("open");
    toast("這張照片讀不到，換一張試試");
  }
}

// 按下「餵食！」：寵物馬上吃，照片在背景上傳
function doFeed() {
  const photo = state.pendingPhoto;
  if (!photo?.ready || !state.room) return;
  let fed;
  try { fed = applyFeed(state.room, { uid: state.user.uid }); } catch (e) { return toastErr(e); }
  state.pendingPhoto = null;
  $("#modal-feed").classList.remove("open");
  switchView("view-pet");
  sendPhoto({ roomId: state.roomId, ready: photo.ready, caption: $("#feed-caption").value.trim(), myName: state.profile.name }, fed.patch);
  playEat("好好吃！", fed.result);
  sfx("feed");
  if (fed.result.leveledUp) setTimeout(() => showLevelUp(fed.result), 1300);
}

// 還沒傳完、或沒傳成功的照片
const photoJobs = new Set();
async function sendPhoto(job, patch) {
  job.error = null;
  photoJobs.add(job);
  renderPhotoJobs();
  const send = async () => {
    const { blob, dataUrl } = await job.ready;
    // missionId 是空的：拍照不再算任務
    await state.backend.feed(job.roomId, { blob, dataUrl, caption: job.caption, missionId: "", myName: job.myName });
  };
  try {
    await (patch ? optimistic(patch, send) : send());
    photoJobs.delete(job);
    // 傳到一半換去別的房間的話，任務進度還是記在原本的房間
    if (state.roomId === job.roomId) track("feed");
    else if (missionsFor(job.roomId, todayKey()).some((m) => m.kind === "feed")) state.backend.addMissionProgress(job.roomId, "feed").catch(() => {});
  } catch (e) {
    if (!photoJobs.has(job)) return; // 已經登出了
    toastErr(e);
    job.error = e;
  }
  renderPhotoJobs();
}

function renderPhotoJobs() {
  const el = $("#feed-status"), failed = [...photoJobs].some((j) => j.error);
  el.classList.toggle("hidden", !photoJobs.size);
  el.classList.toggle("failed", failed);
  el.disabled = !failed;
  el.textContent = failed ? "照片沒傳成功，點這裡再試一次" : "照片上傳中…先不要關掉遊戲";
}

async function retryPhotos() {
  const failed = [...photoJobs].filter((j) => j.error);
  if (!failed.length) return;
  const again = await ask("照片沒傳成功，要再試一次嗎？按「取消」就不傳這張了。", "再試一次");
  for (const job of failed) {
    if (!photoJobs.has(job)) continue;
    if (!again) { photoJobs.delete(job); continue; }
    let patch = null;
    if (state.room && state.roomId === job.roomId) {
      try { patch = applyFeed(state.room, { uid: state.user.uid }).patch; } catch (e) { toastErr(e); continue; }
    }
    sendPhoto(job, patch);
  }
  renderPhotoJobs();
}

function playEat(text, result) {
  if (pet.mode === "sleep") { pet.mode = "idle"; pet.until = 0; }
  const cv = $("#pet-canvas");
  petAnimStop();
  cv.classList.remove("bob", "eat"); void cv.offsetWidth; cv.classList.add("eat");
  $("#pet-bubble").textContent = text;
  petFace([{ eyes: "happy", mouth: "open" }, { eyes: "happy", mouth: "" }], 140); // 嚼嚼嚼
  clearTimeout(pet.eatT);
  pet.eatT = setTimeout(() => {
    cv.classList.remove("eat"); petFace(null); renderPet();
    if (pet.mode === "idle" && petCanAct() && petStage() !== "egg") petAct("yum", null, true);
  }, 1100);
  const fx = $("#fx-layer");
  const heart = ic("heart");
  const items = result ? [`+${result.gained} XP`, ...(result.coins ? [`+${result.coins} ${COIN}`] : []), heart] : [heart, heart];
  items.forEach((t, i) => {
    const s = document.createElement("div");
    s.className = "float";
    s.innerHTML = t;
    s.style.left = 40 + (i % 2 ? 18 : -12) + Math.random() * 10 + "%";
    s.style.top = 140 + i * 22 + "px";
    s.style.animationDelay = i * 0.15 + "s";
    fx.append(s);
    setTimeout(() => s.remove(), 1800);
  });
}

function showLevelUp(result) {
  drawSprite($("#lv-canvas"), result.stage.id, { species: state.room.species, wear: state.room.wear });
  $("#lv-title").innerHTML = result.evolved ? `${ic("star")} 進化了！ ${ic("star")}` : `${ic("up")} 升級了！`;
  $("#lv-text").textContent = result.evolved
    ? `${state.room.petName} 長成「${result.stage.name}」了！（Lv.${result.level}）`
    : `${state.room.petName} 升到 Lv.${result.level} 了！`;
  $("#modal-level").classList.add("open");
  sfx(result.evolved ? "super" : "levelup");
}

// 讀照片並縮小到最長邊 maxSide
async function loadPhoto(file, maxSide) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode(); // 在背景解開照片，畫面不會卡住
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

// 壓縮成 JPEG：先用最高畫質，放不進資料庫才找「放得下的最高畫質」
const PHOTO_QUALITY = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9];
const MAX_PHOTO_BYTES = 674000; // 轉成文字會變大 1/3，剛好在 90 萬字以內
async function encodePhoto(canvas) {
  const encode = (q) => new Promise((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error("照片處理失敗，請重拍一張"))), "image/jpeg", q));
  let lo = 0, hi = PHOTO_QUALITY.length - 1, blob = await encode(PHOTO_QUALITY[hi]);
  if (blob.size > MAX_PHOTO_BYTES) {
    blob = null;
    while (lo < hi) {
      const mid = (lo + hi) >> 1, b = await encode(PHOTO_QUALITY[mid]);
      if (b.size <= MAX_PHOTO_BYTES) { blob = b; lo = mid + 1; } else hi = mid;
    }
    blob ||= await encode(PHOTO_QUALITY[0]);
  }
  const dataUrl = await new Promise((ok, bad) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => bad(r.error);
    r.readAsDataURL(blob);
  });
  return { blob, dataUrl };
}

// ---------------- 動態牆 ----------------
const postEls = new Map();

function renderFeed() {
  const list = $("#feed-list");
  const ids = new Set(state.posts.map((p) => p.id));
  for (const [id, el] of postEls) if (!ids.has(id)) { el.remove(); postEls.delete(id); state.commentUnsub.get(id)?.(); state.commentUnsub.delete(id); }
  state.posts.forEach((p) => {
    let el = postEls.get(p.id);
    if (!el) { el = buildPost(p); postEls.set(p.id, el); }
    updatePost(el, p);
    list.append(el); // 依時間順序重新排列
  });
  $("#feed-empty").classList.toggle("hidden", state.posts.length > 0);
  const newest = state.posts[0]?.createdAt || 0;
  const onFeed = $("#view-feed").classList.contains("active");
  if (onFeed) markFeedSeen();
  else $("#feed-dot").classList.toggle("hidden", !(newest > state.lastSeenPost && state.posts[0].uid !== state.user.uid));
  if (state.room) renderMembers();
  if ($("#modal-likes").classList.contains("open")) renderLikes();
}

function markFeedSeen() {
  state.lastSeenPost = state.posts[0]?.createdAt || state.lastSeenPost;
  store("pp_lastSeen_" + state.roomId, state.lastSeenPost);
  $("#feed-dot").classList.add("hidden");
}

// 照片快滑到的時候才讀取，不會一進房間就把 50 張全部抓下來
const nearLoad = new WeakMap();
let nearWatcher = null;
function whenNear(el, load) {
  if (!window.IntersectionObserver) return load();
  nearWatcher ||= new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    nearWatcher.unobserve(e.target);
    nearLoad.get(e.target)();
  }), { root: $("#view-feed .scroll"), rootMargin: "1200px 0px" });
  nearLoad.set(el, load);
  nearWatcher.observe(el);
}

function buildPost(p) {
  const el = document.createElement("article");
  el.className = "post";
  const mission = p.missionId ? missionsFor(state.roomId, todayKey(p.createdAt)).find((m) => m.id === p.missionId) : null;
  el.innerHTML = `
    <div class="post-head">
      <div class="post-meta"><b></b><small class="time" data-ts="${p.createdAt}"></small></div>
    </div>
    <img class="post-img" alt="照片" loading="lazy" />
    <div class="post-cap"></div>
    <div class="post-actions">
      <button class="act like">${ic("heart-off")} <span>0</span></button>
      <button class="act cmt">${ic("comment")} <span>0</span></button>
      ${p.uid === state.user.uid ? `<button class="act del">${ic("trash")}</button>` : ""}
    </div>
    <div class="comments hidden">
      <div class="comment-list"></div>
      <form class="comment-form"><input maxlength="100" placeholder="留言…" /><button class="btn primary">送出</button></form>
    </div>`;
  el.querySelector(".post-head").prepend(avatar(p.uid, p.name));
  el.querySelector(".post-meta b").textContent = p.name;
  if (mission) {
    const tag = document.createElement("span");
    tag.className = "tag"; tag.innerHTML = `${missionIcon(mission.id)} ${mission.text}`;
    el.querySelector(".post-meta").append(tag);
  }
  const cap = el.querySelector(".post-cap");
  if (p.caption) cap.textContent = p.caption; else cap.remove();
  const img = el.querySelector(".post-img"), roomId = state.roomId;
  whenNear(img, () => state.backend.getImage(roomId, p).then((src) => { img.src = src; }).catch(() => {}));

  const held = bindLikeHold(el.querySelector(".like"), p.id);
  el.querySelector(".like").onclick = (e) => {
    if (held(e)) return; // 長按是看名單，放開時不要按到愛心
    const cur = state.posts.find((x) => x.id === p.id);
    if (!(cur.likes || []).includes(state.user.uid)) { sfx("heart"); track("heart"); }
    state.backend.toggleLike(state.roomId, cur).catch(toastErr);
    const btn = e.currentTarget;
    btn.classList.remove("heart-pop"); void btn.offsetWidth; btn.classList.add("heart-pop");
    btn.addEventListener("animationend", () => btn.classList.remove("heart-pop"), { once: true });
  };
  el.querySelector(".post-img").ondblclick = () => {
    const cur = state.posts.find((x) => x.id === p.id);
    if (!cur.likes?.includes(state.user.uid)) { state.backend.toggleLike(state.roomId, cur).catch(toastErr); track("heart"); }
  };
  el.querySelector(".cmt").onclick = () => toggleComments(el, p.id);
  el.querySelector(".del")?.addEventListener("click", async () => {
    if (await ask("確定要刪除這張照片嗎？（寵物的經驗值不會扣掉）", "刪除")) state.backend.deletePost(state.roomId, p).catch(toastErr);
  });
  el.querySelector(".comment-form").onsubmit = async (e) => {
    e.preventDefault();
    const input = e.target.querySelector("input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    try { await state.backend.addComment(state.roomId, p.id, text, state.profile.name); track("comment"); }
    catch (err) { input.value = text; toastErr(err); }
  };
  refreshTimes(el);
  return el;
}

// 長按愛心：看誰按了愛心。回傳的函式用來判斷「這次點擊是不是長按放開」
function bindLikeHold(btn, postId) {
  let timer = 0, sx = 0, sy = 0, done = false;
  const stop = () => clearTimeout(timer);
  btn.addEventListener("pointerdown", (e) => {
    stop(); done = false;
    if (e.button) return;
    sx = e.clientX; sy = e.clientY;
    timer = setTimeout(() => { done = true; openLikes(postId); }, 450);
  });
  btn.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) stop(); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) btn.addEventListener(ev, stop);
  btn.addEventListener("contextmenu", (e) => e.preventDefault()); // 手機長按不要跳選單
  return (e) => { const was = done && e.detail > 0; done = false; return was; }; // detail 是 0 代表用鍵盤按的
}

let likesPostId = null;
function openLikes(postId) {
  likesPostId = postId;
  renderLikes();
  $("#modal-likes").classList.add("open");
}

function renderLikes() {
  const p = state.posts.find((x) => x.id === likesPostId);
  if (!p) return $("#modal-likes").classList.remove("open"); // 照片被刪掉了
  const likes = p.likes || [], list = $("#likes-list");
  $("#likes-count").textContent = likes.length ? `${likes.length} 人` : "";
  $("#likes-empty").classList.toggle("hidden", likes.length > 0);
  list.innerHTML = "";
  likes.forEach((uid) => {
    // 已經離開房間的人沒有名字了，就從他發過的照片找
    const name = state.room?.memberInfo?.[uid]?.name || state.posts.find((x) => x.uid === uid)?.name || "離開的朋友";
    const li = document.createElement("li"), span = document.createElement("span");
    span.textContent = name + (uid === state.user.uid ? "（我）" : "");
    li.append(avatar(uid, name), span);
    list.append(li);
  });
}

function updatePost(el, p) {
  const liked = (p.likes || []).includes(state.user.uid);
  const like = el.querySelector(".like");
  like.classList.toggle("liked", liked);
  like.querySelector(".ic").className = `ic ic-${liked ? "heart" : "heart-off"}`;
  like.querySelector("span").textContent = (p.likes || []).length;
  el.querySelector(".cmt span").textContent = p.commentCount || 0;
}

function toggleComments(el, postId) {
  const box = el.querySelector(".comments");
  const open = box.classList.toggle("hidden") === false;
  if (open && !state.commentUnsub.has(postId)) {
    state.commentUnsub.set(postId, state.backend.watchComments(state.roomId, postId, (cs) => {
      const list = box.querySelector(".comment-list");
      list.innerHTML = cs.length ? "" : '<p class="tiny">還沒有留言</p>';
      cs.forEach((c) => {
        const d = document.createElement("div");
        d.className = "comment";
        const b = document.createElement("b"); b.textContent = c.name;
        const s = document.createElement("small"); s.className = "time"; s.dataset.ts = c.createdAt; s.textContent = timeAgo(c.createdAt);
        d.append(b, document.createTextNode(c.text), s);
        list.append(d);
      });
    }));
  }
  if (open) box.querySelector("input").focus();
}

function refreshTimes(root = document) {
  root.querySelectorAll(".time").forEach((t) => (t.textContent = timeAgo(Number(t.dataset.ts))));
}

// ---------------- 任務 ----------------
// ---------------- 每日簽到 ----------------
function fillCheckin(box, inModal) {
  const st = checkinStatus(state.room, state.user.uid);
  // 這一輪 7 天裡已經簽到過的天數
  const got = st.done ? st.day : st.day - 1;
  box.innerHTML = `<h3><span>${ic("star")} 每日簽到</span><small></small></h3><div class="ck-days"></div>
    <p class="tiny"></p><button class="btn wide"></button>`;
  box.querySelector("h3 small").textContent = st.streak ? `連續 ${st.streak} 天` : "";
  const days = box.querySelector(".ck-days");
  CHECKIN_REWARDS.forEach((c, i) => {
    const d = document.createElement("div");
    d.className = "ck-day" + (i < got ? " got" : "") + (!st.done && i === st.day - 1 ? " now" : "") + (i === 6 ? " big" : "");
    d.innerHTML = `第${i + 1}天${i === 6 ? ic("gacha") : COIN}<b>${c}</b>${i < got ? `<span class="ck-check">${ic("check")}</span>` : ""}`;
    days.append(d);
  });
  const btn = box.querySelector(".btn"), tip = box.querySelector(".tiny");
  tip.textContent = st.done ? "今天簽到過了，明天再來！" : "每天簽到一次，金幣存進房間。連續 7 天有大獎，中斷就從第 1 天重新算。";
  if (st.done) {
    btn.textContent = inModal ? "好" : `明天可以領 ${CHECKIN_REWARDS[st.day % 7]} 金幣`;
    btn.disabled = !inModal;
    btn.onclick = () => $("#modal-checkin").classList.remove("open");
  } else {
    btn.classList.add("primary");
    btn.textContent = `簽到！領 ${st.reward} 金幣`;
    btn.onclick = () => doCheckin(btn);
  }
}

function renderCheckin() {
  if (!state.room || !state.user) return;
  fillCheckin($("#checkin-panel"), false);
  if ($("#modal-checkin").classList.contains("open") && !$("#checkin-modal-box .ck-got")) fillCheckin($("#checkin-modal-box"), true);
}

async function doCheckin(btn) {
  btn.disabled = true;
  try {
    const res = await state.backend.checkin(state.roomId);
    sfx(res.day === 7 ? "super" : "coin");
    toast(res.day === 7 ? `連續 7 天大獎！+${res.reward} 金幣` : `簽到成功！+${res.reward} 金幣`);
    const box = $("#checkin-modal-box");
    if ($("#modal-checkin").classList.contains("open")) {
      // 視窗裡顯示領到多少，按「好」關掉
      setTimeout(() => {
        fillCheckin(box, true);
        const got = document.createElement("div");
        got.className = "ck-got";
        got.innerHTML = `${ic("coin")} +${res.reward}${res.day === 7 ? "　大獎！" : ""}`;
        box.querySelector(".ck-days").after(got);
      }, 50);
    }
  } catch (e) { toastErr(e); btn.disabled = false; }
}

// 每天第一次進房間、還沒簽到，就跳出簽到視窗（每支手機每天只跳一次）
function maybeAskCheckin() {
  if (!state.room || checkinStatus(state.room, state.user.uid).done) return;
  const k = `pp_ck_ask_${state.user.uid}_${state.roomId}`; // 每個房間各自簽到
  if (store(k) === todayKey()) return;
  store(k, todayKey());
  fillCheckin($("#checkin-modal-box"), true);
  setTimeout(() => $("#modal-checkin").classList.add("open"), 400);
}

function renderMissions() {
  if (!state.roomId) return;
  const list = $("#mission-list");
  list.innerHTML = "";
  const missions = missionsFor(state.roomId, todayKey());
  let left = 0;
  missions.forEach((m) => {
    const done = state.mission.done.includes(m.id);
    if (!done) left++;
    const n = done ? m.goal : missionProgress(m, state.mission.prog);
    const el = document.createElement("div");
    el.className = "panel mission" + (done ? " done" : "");
    el.innerHTML = `<div class="icon">${ic(m.icon)}</div>
      <div class="info"><b></b><div class="m-bar"><i style="width:${(n / m.goal) * 100}%"></i><span>${n} / ${m.goal}</span></div><small>+${MISSION_COINS} ${COIN}　+5 XP</small></div>`;
    el.querySelector("b").textContent = m.text;
    if (done) {
      const c = document.createElement("span"); c.className = "check"; c.innerHTML = `${ic("check")} 完成`; el.append(c);
    } else {
      const b = document.createElement("button"); b.className = "btn primary"; b.textContent = "去做";
      b.onclick = () => goMission(m);
      el.append(b);
    }
    list.append(el);
  });
  renderCheckin();
  if (state.room && !checkinStatus(state.room, state.user.uid).done) left++;
  left += renderAchievements();
  const badge = $("#mission-badge");
  badge.textContent = left;
  badge.classList.toggle("hidden", left === 0);
  const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
  const mins = Math.ceil((mid - now) / 60000);
  $("#mission-reset").textContent = `${todayKey()}・還有 ${Math.floor(mins / 60)} 小時 ${mins % 60} 分鐘換新任務`;
  // 跨日了就重新讀取完成紀錄
  if (state.missionDay && state.missionDay !== todayKey()) { state.missionDay = todayKey(); loadMissionDone(); loadGameCoins(); }
  state.missionDay = todayKey();
}

// ---------------- 成就徽章 ----------------
// 回傳「達成了還沒領」的數量（算進任務頁的紅點）
function renderAchievements() {
  if (!state.room) return 0;
  const list = achievementStatus(state.room);
  const box = $("#ach-list");
  box.innerHTML = "";
  let ready = 0;
  for (const a of list) {
    const can = a.done && !a.claimed;
    if (can) ready++;
    const el = document.createElement("div");
    el.className = "ach" + (a.claimed ? " claimed" : can ? " ready" : " locked");
    el.innerHTML = `<div class="ach-medal">${ic(a.icon)}</div><b></b><small></small>`;
    el.querySelector("b").textContent = a.name;
    el.querySelector("small").textContent = a.desc;
    if (a.claimed) {
      const c = document.createElement("span"); c.className = "ach-done"; c.innerHTML = `${ic("check")} 已領取`; el.append(c);
    } else if (can) {
      const b = document.createElement("button"); b.className = "btn primary"; b.innerHTML = `領取 +${a.coins} ${COIN}`;
      b.onclick = () => claimAchievement(a, b);
      el.append(b);
    } else {
      const bar = document.createElement("div"); bar.className = "ach-bar";
      bar.innerHTML = `<i style="width:${(a.cur / a.goal) * 100}%"></i><span>${a.cur} / ${a.goal}</span>`;
      el.append(bar);
    }
    box.append(el);
  }
  $("#ach-count").textContent = `${list.filter((a) => a.done).length} / ${list.length}`;
  // 新達成的成就：打個招呼（每支手機每個成就只提醒一次）
  const k = "pp_ach_" + state.roomId;
  const seen = new Set((store(k) || "").split(",").filter(Boolean));
  const fresh = list.filter((a) => a.done && !a.claimed && !seen.has(a.id));
  if (fresh.length) {
    list.filter((a) => a.done).forEach((a) => seen.add(a.id));
    store(k, [...seen].join(","));
    setTimeout(() => { toast(fresh.length === 1 ? `達成成就「${fresh[0].name}」！到任務頁領獎勵` : `達成 ${fresh.length} 個成就！到任務頁領獎勵`); sfx("levelup"); }, 3800);
  }
  return ready;
}

async function claimAchievement(a, btn) {
  btn.disabled = true;
  try {
    const res = await state.backend.claimAchievement(state.roomId, a.id);
    sfx("prize");
    toast(`成就「${res.name}」+${res.coins} 金幣`);
  } catch (e) { toastErr(e); btn.disabled = false; }
}

// ---------------- 房間家具 ----------------
const furniEls = new Map();
let editing = false, selectedId = null, drag = null;

// 依房間寬度決定 1 個像素格 = 幾 px（寵物和家具用同一個比例）
function pixelUnit() {
  const w = $("#room-scene").clientWidth || lastView.w;
  return Math.max(5, Math.min(8, Math.floor(w / 56)));
}

function renderFurniture() {
  if (!state.room) return;
  const u = pixelUnit();
  $("#room-scene").style.setProperty("--u", u + "px");
  if (!roomCentered) roomCenter();
  const placed = furnitureOf(state.room).filter((f) => f.placed && FURNI_BY_ID[f.type]);
  const ids = new Set(placed.map((f) => f.id));
  for (const [id, el] of furniEls) if (!ids.has(id)) { el.remove(); furniEls.delete(id); }
  if (selectedId && !ids.has(selectedId)) selectFurni(null);
  placed.forEach((f) => {
    let el = furniEls.get(f.id);
    if (!el) {
      el = document.createElement("canvas");
      el.className = "furni";
      el.dataset.id = f.id;
      drawFurniture(el, f.type);
      el.addEventListener("pointerdown", onFurniDown);
      if (FURNI_BY_ID[f.type].use) el.classList.add("usable");
      $("#furni-layer").append(el);
      furniEls.set(f.id, el);
    }
    const { w, h } = furniSize(f.type);
    el.style.width = w * u + "px";
    el.style.height = h * u + "px";
    el.classList.toggle("flip", !!f.flip);
    el.classList.toggle("sel", f.id === selectedId);
    if (drag?.id === f.id) return; // 正在拖的那件不要被同步蓋掉
    placeFurni(el, f.type, f.x, f.y);
  });
  petSyncSeat();
  updateStorageCount();
  updateRoomLight();
}

function placeFurni(el, type, x, y) {
  el.style.left = x + "%";
  el.style.top = y + "%";
  const layer = FURNI_BY_ID[type].layer;
  el.style.zIndex = layer === "wall" ? 1 : layer === "rug" ? 2 : Math.round(y);
}

function setEditing(on) {
  editing = on;
  $("#room-scene").classList.toggle("editing", on);
  $("#room-box").classList.toggle("editing", on);
  $("#edit-bar").classList.toggle("hidden", !on);
  if (!on) selectFurni(null);
  else if (!furnitureOf(state.room || {}).some((f) => f.placed)) $("#edit-hint").textContent = "房間還沒有家具，" + (storedFurniture(state.room).length ? "按「倉庫」把收起來的拿出來吧！" : "去商店逛逛吧！");
  else $("#edit-hint").textContent = "點一下家具選取，拖曳可以移動位置";
}

function selectFurni(id) {
  selectedId = id;
  furniEls.forEach((el, fid) => el.classList.toggle("sel", fid === id));
  $("#btn-flip").disabled = !id;
  $("#btn-store").disabled = !id;
  if (id) {
    const f = furnitureOf(state.room).find((x) => x.id === id);
    const by = state.room.memberInfo[f.by]?.name;
    $("#edit-hint").textContent = `選取：${FURNI_BY_ID[f.type].name}${by ? `（${by} 買的）` : ""}`;
  }
}

function onFurniDown(e) {
  if (!editing) {
    const f = furnitureOf(state.room).find((x) => x.id === e.currentTarget.dataset.id);
    if (f && FURNI_BY_ID[f.type].use) petUse(f, 40000 + Math.random() * 20000, true);
    return;
  }
  e.preventDefault();
  const el = e.currentTarget;
  const id = el.dataset.id;
  const f = furnitureOf(state.room).find((x) => x.id === id);
  if (!f) return;
  selectFurni(id);
  const rect = $("#room-scene").getBoundingClientRect(), view = $("#room-view");
  drag = { id, el, type: f.type, rect, startX: e.clientX, startY: e.clientY, x0: f.x, y0: f.y, x: f.x, y: f.y, moved: false, sl0: view.scrollLeft };
  el.setPointerCapture(e.pointerId);
  el.classList.add("dragging");
  sfx("pickup");
  el.onpointermove = (ev) => {
    if (pet.seatId === id) petStandUp();
    // 拖到房間框框的左右邊緣，房間會跟著捲過去
    const vr = view.getBoundingClientRect();
    if (ev.clientX < vr.left + 36) view.scrollLeft -= 10;
    else if (ev.clientX > vr.right - 36) view.scrollLeft += 10;
    const dx = ((ev.clientX - drag.startX + view.scrollLeft - drag.sl0) / drag.rect.width) * 100;
    const dy = ((ev.clientY - drag.startY) / drag.rect.height) * 100;
    if (Math.abs(ev.clientX - drag.startX) + Math.abs(ev.clientY - drag.startY) > 3) drag.moved = true;
    const p = clampPosLocal(drag.type, drag.x0 + dx, drag.y0 + dy);
    drag.x = p.x; drag.y = p.y;
    placeFurni(el, drag.type, p.x, p.y);
  };
  el.onpointerup = el.onpointercancel = async () => {
    el.onpointermove = el.onpointerup = el.onpointercancel = null;
    el.classList.remove("dragging");
    const d = drag;
    drag = null;
    if (!d.moved) return;
    sfx("place");
    if (pet.seatId === d.id) petSyncSeat({ x: d.x, y: d.y });
    try { await state.backend.updateFurniture(state.roomId, d.id, { x: d.x, y: d.y }); track("move"); }
    catch (err) { toastErr(err); renderFurniture(); }
  };
}

async function buyFurni(type, btn) {
  const f = FURNI_BY_ID[type];
  if (state.room.coins < f.price) return toast(`金幣不夠，還差 ${f.price - state.room.coins} 金幣`);
  if (!(await ask(`要花 ${f.price} 金幣買「${f.name}」嗎？`, "買！"))) return;
  btn.disabled = true;
  try {
    const item = await state.backend.buyFurniture(state.roomId, type, xInView(type));
    sfx("buy");
    switchView("view-pet");
    setEditing(true);
    showFurni(item);
    selectFurni(item.id);
    toast(`買到 ${f.name} 了！拖曳把它擺到喜歡的位置`);
  } catch (e) { toastErr(e); }
  finally { btn.disabled = false; }
}

function renderShop() {
  if (!state.room) return;
  const room = state.room;
  $("#shop-coins").textContent = room.coins;
  const owned = {};
  furnitureOf(room).forEach((f) => (owned[f.type] = (owned[f.type] || 0) + 1));

  // 家具 + 季節限定
  const fillFurni = (grid, items) => {
    if (!grid.children.length) items.forEach((f) => {
      const card = shopCard(f.name, f.price, (thumb) => {
        const cv = document.createElement("canvas");
        drawFurniture(cv, f.id);
        const { w, h } = furniSize(f.id);
        const scale = Math.max(1, Math.floor(Math.min(120 / w, 80 / h)));
        cv.style.width = w * scale + "px"; cv.style.height = h * scale + "px";
        thumb.append(cv);
      });
      card.dataset.type = f.id;
      const btn = card.querySelector(".btn");
      btn.onclick = () => buyFurni(f.id, btn);
      grid.append(card);
    });
    grid.querySelectorAll(".shop-item").forEach((card) => {
      const f = FURNI_BY_ID[card.dataset.type];
      const n = owned[f.id] || 0;
      const available = inSeason(f.season);
      card.querySelector(".owned").textContent = n ? `已擁有 ${n} 個` : "";
      setSeasonTag(card, f.season);
      card.classList.toggle("locked", !available);
      setBuyBtn(card.querySelector(".btn"), room.coins, f.price, available ? "購買" : "還沒開賣");
    });
  };
  fillFurni($("#shop-grid"), FURNITURE.filter((f) => !f.season && !f.prize));
  // 季節限定：正在賣的排前面
  const seasonal = FURNITURE.filter((f) => f.season && !f.prize).sort((a, b) => inSeason(b.season) - inSeason(a.season));
  const sg = $("#season-grid"), order = seasonal.map((f) => f.id).join();
  if (sg.dataset.order !== order) { sg.innerHTML = ""; sg.dataset.order = order; }
  fillFurni(sg, seasonal);
  const onSale = seasonal.filter((f) => inSeason(f.season)).length;
  $('#shop-tabs [data-sec="season"] span').textContent = `季節限定${onSale ? `（${onSale}）` : ""}`;

  // 壁紙 / 地板
  [[$("#wall-grid"), WALLS, room.wall || DEFAULT_WALL], [$("#floor-grid"), FLOORS, room.floor || DEFAULT_FLOOR]].forEach(([grid, all, current]) => {
    // 扭蛋限定的樣式：轉到了才會出現在這裡
    const list = all.filter((d) => !d.prize || ownsDecor(room, d.id));
    const order = list.map((d) => d.id).join();
    if (grid.dataset.order !== order) { grid.innerHTML = ""; grid.dataset.order = order; }
    if (!grid.children.length) list.forEach((d) => {
      const card = shopCard(d.name, d.price, (thumb) => {
        thumb.className = "decor-thumb";
        thumb.style.background = d.bg;
      });
      card.dataset.id = d.id;
      const btn = card.querySelector(".btn");
      btn.onclick = () => buyDecor(d.id, btn);
      grid.append(card);
    });
    grid.querySelectorAll(".shop-item").forEach((card) => {
      const d = DECOR_BY_ID[card.dataset.id];
      const have = ownsDecor(room, d.id), available = inSeason(d.season);
      setSeasonTag(card, d.season);
      card.querySelector(".price").innerHTML = d.prize ? "扭蛋限定" : d.price ? `${COIN} ${d.price}` : "免費";
      card.querySelector(".owned").textContent = have && d.price ? "已擁有" : "";
      card.classList.toggle("current", d.id === current);
      card.classList.toggle("locked", !have && !available);
      const btn = card.querySelector(".btn");
      if (d.id === current) { btn.textContent = "使用中"; btn.disabled = true; btn.classList.remove("primary"); }
      else if (have) { btn.textContent = "換上"; btn.disabled = false; btn.classList.add("primary"); }
      else setBuyBtn(btn, room.coins, d.price, available ? "購買" : "還沒開賣");
    });
  });

  renderWearShop();
  renderPetShop();
  renderBook();

  // 倉庫
  fillStorage($("#storage-list"), (f) => { switchView("view-pet"); setEditing(true); showFurni(f); selectFurni(f.id); });
}

function storedFurniture(room) {
  return furnitureOf(room || {}).filter((f) => !f.placed && FURNI_BY_ID[f.type]);
}

// 把倉庫裡的家具列出來（商店頁跟擺放模式的倉庫視窗共用）
function fillStorage(list, afterPlace) {
  list.innerHTML = "";
  const stored = storedFurniture(state.room);
  if (!stored.length) list.innerHTML = '<p class="tiny">倉庫是空的。在房間「擺放」模式把家具「收起來」就會放到這裡。</p>';
  stored.forEach((f) => {
    const row = document.createElement("div");
    row.className = "store-row";
    const cv = document.createElement("canvas");
    drawFurniture(cv, f.type);
    const name = document.createElement("span");
    name.textContent = FURNI_BY_ID[f.type].name;
    const btn = document.createElement("button");
    btn.className = "btn"; btn.textContent = "擺出來";
    btn.onclick = () => run(btn, async () => {
      // 原本的位置現在看得到就放回原位，看不到就放到眼前
      const patch = furniInView(f) ? { placed: true } : { placed: true, x: xInView(f.type) };
      await state.backend.updateFurniture(state.roomId, f.id, patch);
      afterPlace({ ...f, ...patch });
    });
    row.append(cv, name, btn);
    list.append(row);
  });
}

function updateStorageCount() {
  const n = storedFurniture(state.room).length;
  $("#storage-count").textContent = n ? ` (${n})` : "";
  if ($("#modal-storage").classList.contains("open")) openStorage();
}

function openStorage() {
  fillStorage($("#storage-modal-list"), (f) => {
    $("#modal-storage").classList.remove("open");
    showFurni(f);
    selectFurni(f.id);
  });
  $("#modal-storage").classList.add("open");
}

// ---------------- 圖鑑 ----------------
// 拿過就算：現在有的（房間、倉庫、已擁有）＋夾到 / 轉到過的紀錄
function bookHave(room, kind, id) {
  if ((room.collect || {})[id]) return true;
  if (kind === "furni") return furnitureOf(room).some((f) => f.type === id);
  if (kind === "wear") return ownsWear(room, id);
  return ownsDecor(room, id);
}

function bookWhere(def) {
  if (def.prize === "claw") return { text: "夾娃娃機", cls: "" };
  if (def.prize === "gacha") return { text: `扭蛋・${RARITY[def.rarity]?.name || ""}`, cls: "r-" + def.rarity };
  if (def.season) return { text: `${def.season.label}限定`, cls: "" };
  return { text: def.price ? `商店 ${def.price}` : "一開始就有", cls: "" };
}

function renderBook() {
  const room = state.room, list = $("#book-list");
  if (!room || !list) return;
  const sections = [
    { kind: "furni", title: "家具", items: FURNITURE },
    { kind: "wear", title: "服裝", items: WEAR },
    { kind: "decor", title: "壁紙・地板", items: DECOR },
  ];
  const key = JSON.stringify(sections.map((sec) => sec.items.map((d) => +bookHave(room, sec.kind, d.id)).join(""))) + room.species + room.level;
  if (list.dataset.key === key) return; // 沒變就不重畫
  list.dataset.key = key;
  list.innerHTML = "";
  let have = 0, all = 0;
  for (const sec of sections) {
    const n = sec.items.filter((d) => bookHave(room, sec.kind, d.id)).length;
    have += n; all += sec.items.length;
    const box = document.createElement("div");
    box.className = "book-sec";
    box.innerHTML = `<h3><span></span><small></small></h3><div class="book-grid"></div>`;
    box.querySelector("h3 span").textContent = sec.title;
    box.querySelector("h3 small").textContent = `${n} / ${sec.items.length}`;
    const grid = box.querySelector(".book-grid");
    for (const d of sec.items) {
      const got = bookHave(room, sec.kind, d.id);
      const card = document.createElement("div");
      card.className = "book-item" + (got ? "" : " unknown");
      card.innerHTML = `<div class="book-thumb"></div><b></b><small></small>`;
      const thumb = card.querySelector(".book-thumb");
      if (sec.kind === "decor") {
        const sw = document.createElement("div");
        sw.className = "book-swatch"; sw.style.background = d.bg;
        thumb.append(sw);
      } else {
        const cv = document.createElement("canvas");
        if (sec.kind === "furni") {
          drawFurniture(cv, d.id);
          const { w, h } = furniSize(d.id), k = Math.max(1, Math.floor(Math.min(84 / w, 56 / h)));
          cv.style.width = w * k + "px"; cv.style.height = h * k + "px";
        } else {
          cv.width = 64; cv.height = 80; cv.style.width = "48px"; cv.style.height = "60px";
          const st = wearStage(room, d.slot);
          if (got) drawSprite(cv, st, { species: room.species, wear: { [d.slot]: d.id } });
          else {
            // 還沒拿到：寵物照常畫，只有服裝是黑影
            cv.className = "wear-cv";
            drawSprite(cv, st, { species: room.species });
            const c2 = cv.getContext("2d");
            c2.fillStyle = "#16122a";
            drawWear(speciesOf(room.species).sprites[st], { [d.slot]: d.id }, (x, y, col) => col ? c2.fillRect(x * 4, (y + 4) * 4, 4, 4) : c2.clearRect(x * 4, (y + 4) * 4, 4, 4), 4, st === "baby", room.species);
          }
        }
        thumb.append(cv);
      }
      card.querySelector("b").textContent = got ? d.name : "？？？";
      const where = bookWhere(d), sm = card.querySelector("small");
      sm.textContent = where.text; if (where.cls) sm.classList.add(where.cls);
      grid.append(card);
    }
    list.append(box);
  }
  $("#book-count").textContent = `${have} / ${all}`;
  $("#book-total").textContent = `已收集 ${have} / ${all}${have === all ? "　全收集！" : ""}`;
}

// ---------------- 服裝 ----------------
// 預覽用的階段：蛋沒有眼睛，所以眼鏡改用幼年的樣子給大家看
function wearStage(room, slot) {
  const st = stageOf(room.level).id;
  return st === "egg" && slot === "face" ? "baby" : st;
}

function renderWearShop() {
  const room = state.room, wear = room.wear || {};
  drawSprite($("#wear-pet"), stageOf(room.level).id, { species: room.species, wear });
  const on = Object.keys(SLOTS).map((k) => WEAR_BY_ID[wear[k]]?.name).filter(Boolean);
  $("#wear-now").textContent = on.length ? `${room.petName} 現在戴著：${on.join("、")}` : `${room.petName} 現在什麼都沒戴`;
  for (const slot of Object.keys(SLOTS)) {
    const grid = $(`#wear-${slot}-grid`);
    // 扭蛋限定的：轉到了才會出現
    const list = WEAR.filter((w) => w.slot === slot && (!w.prize || ownsWear(room, w.id)))
      .sort((a, b) => !!a.season - !!b.season);
    const order = [room.species, wearStage(room, slot), ...list.map((w) => w.id)].join();
    if (grid.dataset.order !== order) {
      grid.innerHTML = ""; grid.dataset.order = order;
      list.forEach((w) => {
        const card = shopCard(w.name, w.price, (thumb) => {
          const cv = document.createElement("canvas");
          cv.width = 64; cv.height = 80; cv.style.width = "80px"; cv.style.height = "100px";
          drawSprite(cv, wearStage(room, slot), { species: room.species, wear: { [slot]: w.id } });
          thumb.append(cv);
        });
        card.dataset.id = w.id;
        const btn = card.querySelector(".btn");
        btn.onclick = () => buyWear(w.id, btn);
        grid.append(card);
      });
    }
    grid.querySelectorAll(".shop-item").forEach((card) => {
      const w = WEAR_BY_ID[card.dataset.id];
      const have = ownsWear(room, w.id), worn = wear[slot] === w.id, available = inSeason(w.season);
      setSeasonTag(card, w.season);
      card.querySelector(".price").innerHTML = w.prize ? `扭蛋限定・<span style="color:${RARITY[w.rarity].color}">${RARITY[w.rarity].name}</span>` : `${COIN} ${w.price}`;
      card.querySelector(".owned").textContent = ""; // 按鈕已經寫「戴上 / 脫下」了
      card.classList.toggle("current", worn);
      card.classList.toggle("locked", !have && !available);
      const btn = card.querySelector(".btn");
      if (worn) { btn.textContent = "脫下"; btn.disabled = false; btn.classList.remove("primary"); }
      else if (have) { btn.textContent = "戴上"; btn.disabled = false; btn.classList.add("primary"); }
      else setBuyBtn(btn, room.coins, w.price, available ? "購買" : "還沒開賣");
    });
  }
}

async function buyWear(id, btn) {
  const w = WEAR_BY_ID[id], room = state.room;
  if ((room.wear || {})[w.slot] === id) {
    toast(`把「${w.name}」脫下來了`);
    return optimistic(applySetWear(room, w.slot, null), () => state.backend.setWear(state.roomId, w.slot, null)).catch(toastErr);
  }
  if (!ownsWear(room, id)) {
    if (room.coins < w.price) return toast(`金幣不夠，還差 ${w.price - room.coins} 金幣`);
    if (!(await ask(`要花 ${w.price} 金幣買「${w.name}」給 ${room.petName} 嗎？`, "買！"))) return;
  }
  try {
    const have = ownsWear(state.room, id);
    const patch = have ? applySetWear(state.room, w.slot, id) : applyBuyWear(state.room, id);
    toast(`${state.room.petName} 戴上「${w.name}」了！`);
    sfx(have ? "wear" : "buy");
    await optimistic(patch, () => have ? state.backend.setWear(state.roomId, w.slot, id) : state.backend.buyWear(state.roomId, id));
    track("wear");
  } catch (e) { toastErr(e); }
}

function shopCard(name, price, drawThumb) {
  const card = document.createElement("div");
  card.className = "shop-item";
  card.innerHTML = `<div class="shop-thumb"></div><div class="season"></div><b></b><div class="price">${COIN} ${price}</div><div class="owned"></div><button class="btn primary">購買</button>`;
  card.querySelector("b").textContent = name;
  drawThumb(card.querySelector(".shop-thumb"));
  return card;
}

function setSeasonTag(card, season) {
  const tag = card.querySelector(".season");
  if (!tag) return;
  if (!season) return tag.remove();
  const st = seasonText(season);
  tag.textContent = st.text;
  tag.classList.toggle("off", !st.on);
}

function setBuyBtn(btn, coins, price, label) {
  const locked = label !== "購買";
  btn.disabled = locked;
  btn.classList.toggle("primary", !locked && coins >= price);
  btn.textContent = locked ? label : coins >= price ? "購買" : `還差 ${price - coins}`;
}

async function buyDecor(id, btn) {
  const d = DECOR_BY_ID[id];
  if (!ownsDecor(state.room, id)) {
    if (state.room.coins < d.price) return toast(`金幣不夠，還差 ${d.price - state.room.coins} 金幣`);
    if (!(await ask(`要花 ${d.price} 金幣買「${d.name}」${d.kind === "wall" ? "壁紙" : "地板"}嗎？`, "買！"))) return;
  }
  try {
    const patch = applyBuyDecor(state.room, id);
    toast(`換上「${d.name}」了！`);
    sfx(ownsDecor(state.room, id) ? "wear" : "buy");
    await optimistic(patch, () => state.backend.buyDecor(state.roomId, id));
  } catch (e) { toastErr(e); }
}

function renderDecor() {
  const r = state.room;
  $("#wall-bg").style.background = (DECOR_BY_ID[r.wall] || DECOR_BY_ID[DEFAULT_WALL]).bg;
  $("#floor-bg").style.background = (DECOR_BY_ID[r.floor] || DECOR_BY_ID[DEFAULT_FLOOR]).bg;
}

// ---------------- 房間截圖 ----------------
// 按下去就把那一刻的房間畫成圖片；切換「現在的畫面／整個房間」用的是同一張，寵物不會跑掉
const snap = { shot: null, info: null, cards: {}, mode: "view" };
const SNAP_TIP = "長按圖片也可以儲存或分享";

async function openSnap() {
  const r = state.room, d = new Date();
  const days = Math.floor((Date.now() - (r.createdAt || Date.now())) / 86400000) + 1;
  const info = {
    name: r.petName, level: r.level,
    line: `一起生活第 ${days} 天` + (r.members.length > 1 ? `・${r.members.length} 個人一起養` : ""),
    date: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`,
  };
  await loadSnapFont(Object.values(info).join("") + $("#pet-bubble").textContent + $("#hd-banner").textContent + "Lv.50元寵物機");
  if (state.room?.id !== r.id || !$("#view-pet").classList.contains("active")) return; // 等字型的時候換頁了
  snap.shot = shootRoom($("#room-scene"), $("#room-view"), {
    wall: (DECOR_BY_ID[r.wall] || DECOR_BY_ID[DEFAULT_WALL]).bg, floor: (DECOR_BY_ID[r.floor] || DECOR_BY_ID[DEFAULT_FLOOR]).bg,
  });
  snap.info = info;
  Object.values(snap.cards).forEach((c) => URL.revokeObjectURL(c.url));
  snap.cards = {};
  sfx("shutter");
  const fl = $("#snap-flash");
  fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go");
  await showSnap("view");
  $("#modal-snap").classList.add("open");
}

async function showSnap(mode) {
  const shot = snap.shot;
  snap.mode = mode;
  $$("#snap-modes .chip").forEach((b) => b.classList.toggle("sel", b.dataset.mode === mode));
  snapMsg(SNAP_TIP);
  // 先把圖片準備好，按分享時才來得及（iPhone 規定按下去就要馬上分享）
  if (!snap.cards[mode]) {
    const blob = await new Promise((ok) => makeCard(shot, mode === "full", snap.info).toBlob(ok, "image/png"));
    if (!blob) throw new Error("圖片做不出來，再試一次");
    if (snap.shot !== shot) return;
    const name = `pet-room-${snap.info.date.replaceAll(".", "-")}.png`; // 檔名用英文，有些手機遇到中文檔名會存成奇怪的名字
    snap.cards[mode] = { url: URL.createObjectURL(blob), file: new File([blob], name, { type: "image/png" }) };
  }
  if (snap.mode === mode) $("#snap-img").src = snap.cards[mode].url;
}

function snapMsg(text, good = false) {
  $("#snap-msg").textContent = text;
  $("#snap-msg").classList.toggle("good", good);
}

async function saveSnap() {
  const card = snap.cards[snap.mode];
  if (!card) return;
  // 試玩版放在 Claude 的頁面裡，要透過它的下載功能；正式版直接下載
  if (window.claude?.use) {
    snapMsg("準備存圖片…");
    try {
      const dl = await window.claude.use("downloads");
      if (!dl) return snapMsg("這裡不能直接存，請長按圖片儲存");
      await dl.save({ filename: card.file.name, data: card.file });
      snapMsg("圖片存好了！", true);
    } catch (e) { snapMsg(e?.code === "declined" ? SNAP_TIP : "這裡不能直接存，請長按圖片儲存"); }
    return;
  }
  const a = document.createElement("a");
  a.href = card.url; a.download = card.file.name;
  a.click();
  snapMsg("圖片下載好了！沒看到的話，長按圖片也可以儲存", true);
}

async function shareSnap() {
  const card = snap.cards[snap.mode];
  if (!card) return;
  if (window.claude?.use) return snapMsg("試玩版不能直接分享，正式版會跳出手機的分享選單。先按「存圖片」試試");
  if (!navigator.canShare?.({ files: [card.file] })) return snapMsg("這個瀏覽器不能直接分享，請先存圖片再傳給朋友");
  try { await navigator.share({ files: [card.file] }); }
  catch (e) { if (e.name !== "AbortError") snapMsg("分享沒有成功，請先存圖片再傳給朋友"); }
}

// ---------------- 買寵物 ----------------
function renderPetShop() {
  const room = state.room, grid = $("#pet-grid"), now = room.species || "mochi";
  if (!grid.children.length) PETS_BY_PRICE.forEach((id) => {
    const sp = SPECIES[id];
    const card = shopCard(sp.name, sp.price, (thumb) => { // 小時候和長大後一起給大家看
      const duo = document.createElement("div"); duo.className = "pet-duo";
      for (const [st, px] of [["baby", 48], ["adult", 80]]) {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 64; cv.style.width = cv.style.height = px + "px";
        drawSprite(cv, st, { species: id });
        duo.append(cv);
      }
      thumb.append(duo);
    });
    card.querySelector(".season").remove();
    card.querySelector(".owned").textContent = sp.desc;
    card.dataset.id = id;
    const btn = card.querySelector(".btn");
    btn.onclick = () => buyPet(id);
    grid.append(card);
  });
  grid.querySelectorAll(".shop-item").forEach((card) => {
    const id = card.dataset.id, sp = SPECIES[id], have = ownsPet(room, id), here = id === now;
    card.querySelector(".price").innerHTML = have ? `${sp.price ? "已經有了" : "免費"}・Lv.${petProgress(room, id).level}` : `${COIN} ${sp.price}`;
    card.classList.toggle("current", here);
    const btn = card.querySelector(".btn");
    if (here) { btn.textContent = "正在養"; btn.disabled = true; btn.classList.remove("primary"); }
    else if (have) { btn.textContent = "換成牠"; btn.disabled = false; btn.classList.add("primary"); }
    else setBuyBtn(btn, room.coins, sp.price, "購買");
  });
}

// 還是蛋的時候每種寵物都長一樣，要講清楚孵出來會是誰
const petChanged = (id, { level }) => (stageOf(level).id === "egg" ? `換成${SPECIES[id].name}的蛋了，餵牠就會孵出來！` : `換成${SPECIES[id].name}了（Lv.${level}）`);

async function buyPet(id) {
  const sp = SPECIES[id], room = state.room;
  if (ownsPet(room, id)) return setPet(id);
  if (room.coins < sp.price) return toast(`金幣不夠，還差 ${sp.price - room.coins} 金幣`);
  if (!(await ask(`要花 ${sp.price} 金幣買「${sp.name}」嗎？會從一顆蛋（Lv.1）開始養，服裝和家具都留著。現在的${speciesOf(room.species).name}停在 Lv.${room.level}，換回來可以接著養。`, "買！"))) return;
  try {
    const patch = applyBuyPet(state.room, id);
    toast(petChanged(id, patch));
    sfx("buy");
    await optimistic(patch, () => state.backend.buyPet(state.roomId, id));
  } catch (e) { toastErr(e); }
}

// 換成已經有的寵物（免費）
function setPet(id) {
  if (id === (state.room.species || "mochi")) return;
  try {
    const patch = applySetSpecies(state.room, id);
    toast(petChanged(id, patch));
    optimistic(patch, () => state.backend.setSpecies(state.roomId, id)).catch(toastErr);
  } catch (e) { toastErr(e); }
}

// ---------------- 寵物種類 ----------------
function renderSpeciesPicker(box, ids, selected, onPick) {
  if (box.dataset.sel === selected && box.dataset.ids === ids.join()) return;
  box.dataset.sel = selected; box.dataset.ids = ids.join();
  box.innerHTML = "";
  ids.forEach((id) => {
    const sp = SPECIES[id];
    const b = document.createElement("button");
    b.type = "button";
    b.className = "species-opt" + (id === selected ? " sel" : "");
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    drawSprite(cv, "adult", { species: id });
    const name = document.createElement("b"); name.textContent = sp.name;
    b.append(cv, name);
    b.onclick = () => {
      box.querySelectorAll(".species-opt").forEach((x) => x.classList.toggle("sel", x === b));
      box.dataset.sel = id;
      onPick(id);
    };
    box.append(b);
  });
}

// ---------------- 寵物行為：走來走去、坐、睡 ----------------
// 寵物的位置只存在自己的畫面上（每個人看到的可能不一樣），不會寫進資料庫
const HOME = { x: 50, y: 92 };
const pet = { ...HOME, mode: "idle", seatId: null, until: 0, timer: null, zzz: null, talking: false, face: 1 };

function petReset() {
  clearTimeout(pet.timer); clearInterval(pet.zzz); clearTimeout(pet.arrive);
  clearTimeout(pet.eatT); clearTimeout(pet.hiT); petAnimStop(); stopButterfly();
  taps = []; madUntil = 0;
  Object.assign(pet, { ...HOME, mode: "idle", seatId: null, until: 0, talking: false, anim: null });
  petPlace(0);
  petSchedule();
  petBlink();
  // 一進房間先跟你打招呼
  pet.hiT = setTimeout(() => {
    if (!petCanAct() || petStage() === "egg" || pet.mode !== "idle" || pet.anim || pet.talking || petEating()) return;
    petAct(healthOf(state.room).id === "hungry" ? "hungry" : pick2(["laugh", "wow", "wink"]), healthOf(state.room).id === "hungry" ? null : pick2(["你來了！", "等你好久了！", "嗨～"]));
  }, 1800);
  roomCentered = false;
}

function petCanAct() {
  if (!state.room || editing) return false;
  const h = healthOf(state.room).id;
  return h !== "dead" && h !== "weak";
}

// 把寵物放到 pet.x / pet.y（腳底的位置，百分比），ms 是走過去要花的時間
function petPlace(ms, z) {
  const wrap = $("#pet-wrap");
  wrap.style.setProperty("--walk", ms + "ms");
  wrap.style.left = pet.x + "%";
  wrap.style.top = pet.y + "%";
  wrap.style.zIndex = z ?? Math.round(pet.y);
  wrap.classList.toggle("face-left", pet.face < 0);
  const vw = roomViewPct();
  wrap.classList.toggle("bubble-left", pet.x > vw.l + (vw.r - vw.l) * 0.62);
  wrap.classList.toggle("sit", pet.mode === "sit");
  wrap.classList.toggle("sleep", pet.mode === "sleep");
  const cv = $("#pet-canvas");
  if (ms > 0) {
    petAnimStop();
    cv.classList.add("walk"); cv.classList.remove("bob");
    clearTimeout(pet.walkEnd);
    pet.walkEnd = setTimeout(() => { cv.classList.remove("walk"); if (state.room) renderPet(); }, ms);
    roomFollowPet();
  }
}

// ---------------- 房間左右滑動 ----------------
// 房間框框裡現在看得到的範圍（用家具的座標，0～100 是中間那一格）
function roomViewPct() {
  const v = $("#room-view"), sc = $("#room-scene"), w = sc.clientWidth;
  if (!w) return lastView; // 在別的分頁時房間是藏起來的，量不到，用離開前看到的範圍
  const l = ((v.scrollLeft - sc.offsetLeft) / w) * 100;
  return (lastView = { l, r: l + (v.clientWidth / w) * 100, w });
}
let lastView = { l: 0, r: 100, w: 390 };
// 家具一半的寬度（座標 %）
const furniHalf = (type) => ((furniSize(type).w * pixelUnit()) / 2 / roomViewPct().w) * 100;
function furniInView(f) {
  const vw = roomViewPct(), h = furniHalf(f.type);
  return f.x - h >= vw.l && f.x + h <= vw.r;
}
// 在現在看得到的範圍裡挑一個位置，整件都看得到，也盡量不被左右箭頭擋住
function xInView(type) {
  const vw = roomViewPct(), size = vw.r - vw.l;
  const m = Math.min(size / 2, Math.max(size / 4, furniHalf(type) + (28 / vw.w) * 100));
  // 多試幾個位置，挑跟同類家具重疊最少的，才不會一擺出來就被擋住
  const others = furnitureOf(state.room).filter((f) => f.placed && FURNI_BY_ID[f.type]?.layer === FURNI_BY_ID[type].layer);
  const overlap = (x) => others.reduce((n, f) => n + Math.max(0, furniHalf(type) + furniHalf(f.type) - Math.abs(f.x - x)), 0);
  const tries = Array.from({ length: 12 }, () => vw.l + m + Math.random() * (size - m * 2));
  return tries.reduce((best, x) => (overlap(x) < overlap(best) ? x : best));
}
// 剛拿到 / 剛擺出來的家具：馬上畫出來，不在畫面裡的話把鏡頭移過去
function showFurni(item) {
  const list = furnitureOf(state.room);
  // 雲端的同步可能慢一點點才到，先補進畫面上的資料
  if (!list.some((f) => f.id === item.id && f.placed)) state.room = { ...state.room, furniture: [...list.filter((f) => f.id !== item.id), item] };
  renderFurniture();
  roomTouchedAt = Date.now(); // 鏡頭先別被寵物帶走
  $("#view-pet .scroll").scrollTop = 0;
  if (furniInView(item)) return;
  const v = $("#room-view"), sc = $("#room-scene");
  v.scrollLeft = sc.offsetLeft + (item.x / 100) * sc.clientWidth - v.clientWidth / 2;
}
let roomTouchedAt = 0, roomCentered = false;
function roomCenter() {
  const v = $("#room-view"), sc = $("#room-scene");
  if (!v.clientWidth) return;
  v.scrollLeft = sc.offsetLeft;
  roomCentered = true;
  roomArrows();
}
// 寵物走出畫面時，鏡頭跟過去（自己剛滑過就先不動）
function roomFollowPet() {
  if (editing || Date.now() - roomTouchedAt < 5000) return;
  const v = $("#room-view"), vw = roomViewPct(), m = (vw.r - vw.l) * 0.12;
  if (pet.x > vw.l + m && pet.x < vw.r - m) return;
  const sc = $("#room-scene");
  v.scrollTo({ left: sc.offsetLeft + (pet.x / 100) * sc.clientWidth - v.clientWidth / 2, behavior: "smooth" });
}
function roomArrows() {
  const v = $("#room-view"), max = v.scrollWidth - v.clientWidth;
  $("#room-l").classList.toggle("off", v.scrollLeft < 4);
  $("#room-r").classList.toggle("off", v.scrollLeft > max - 4);
  const vw = roomViewPct();
  $("#pet-wrap").classList.toggle("bubble-left", pet.x > vw.l + (vw.r - vw.l) * 0.62);
}
function bindRoomScroll() {
  const v = $("#room-view");
  for (const ev of ["pointerdown", "touchstart", "wheel"]) v.addEventListener(ev, () => (roomTouchedAt = Date.now()), { passive: true });
  v.addEventListener("scroll", roomArrows, { passive: true });
  const go = (d) => { roomTouchedAt = Date.now(); v.scrollBy({ left: d * v.clientWidth * 0.6, behavior: "smooth" }); };
  $("#room-l").onclick = () => go(-1);
  $("#room-r").onclick = () => go(1);
}

function petWalkTo(x, y, z) {
  const scene = $("#room-scene");
  const dx = ((x - pet.x) / 100) * scene.clientWidth, dy = ((y - pet.y) / 100) * scene.clientHeight;
  if (Math.abs(dx) > 2) pet.face = dx < 0 ? -1 : 1;
  pet.x = x; pet.y = y;
  const ms = Math.round(Math.min(7000, Math.hypot(dx, dy) * 14)); // 房間變寬，最遠要走久一點，速度才不會忽快忽慢
  petPlace(ms, z);
  return ms;
}

// 家具上「坐的位置」：家具底部往上 dy 格、往旁邊 dx 格
function seatPos(f, override) {
  const def = FURNI_BY_ID[f.type];
  const u = pixelUnit(), scene = $("#room-scene");
  const fx = override?.x ?? f.x, fy = override?.y ?? f.y;
  const dx = (def.use.dx || 0) * (f.flip ? -1 : 1);
  return {
    x: fx + ((dx * u) / scene.clientWidth) * 100,
    y: fy - ((def.use.dy * u) / scene.clientHeight) * 100,
    z: Math.round(fy) + 1,
  };
}

function petUse(f, duration, byTap = false) {
  if (!petCanAct()) { if (byTap) petSay(healthOf(state.room).id === "dead" ? "……" : "沒力氣動…"); return; }
  const def = FURNI_BY_ID[f.type];
  petStandUp(false);
  petAnimStop();
  stopButterfly(false);
  pet.seatId = f.id;
  pet.mode = "walking";
  const pos = seatPos(f);
  const ms = petWalkTo(pos.x, pos.y, Math.max(pos.z, Math.round(pet.y)));
  if (byTap) petSay(def.use.pose === "sleep" ? "想睡了…" : "去坐坐！");
  clearTimeout(pet.arrive);
  pet.arrive = setTimeout(() => {
    if (pet.seatId !== f.id) return;
    pet.mode = def.use.pose;
    pet.until = Date.now() + duration;
    petPlace(0, pos.z);
    const cur = furnitureOf(state.room).find((x) => x.id === f.id);
    if (cur?.placed) showSeatFront(cur);
    renderPet();
    if (pet.mode === "sleep") { clearInterval(pet.zzz); pet.zzz = setInterval(spawnZzz, 1600); spawnZzz(); }
  }, ms + 50);
}

// 家具「前面那一塊」：疊在寵物上面，看起來像坐進去 / 蓋著被子
function showSeatFront(f) {
  let el = $("#seat-front");
  if (!f) return el?.remove();
  const def = FURNI_BY_ID[f.type];
  if (!el) {
    el = document.createElement("canvas");
    el.id = "seat-front";
    el.className = "furni seat-front";
    $("#furni-layer").append(el);
  }
  if (el.dataset.key !== f.type) {
    drawFurniture(el, f.type, { fromRow: def.use.front || 0, fromCol: def.use.fromCol || 0 });
    el.dataset.key = f.type;
  }
  const { w, h } = furniSize(f.type), u = pixelUnit();
  el.style.width = w * u + "px"; el.style.height = h * u + "px";
  el.style.left = f.x + "%"; el.style.top = f.y + "%";
  el.style.zIndex = Math.round(f.y) + 2;
  el.classList.toggle("flip", !!f.flip);
}

function petStandUp(render = true) {
  showSeatFront(null);
  if (pet.mode === "idle" && !pet.seatId) return;
  pet.mode = "idle"; pet.seatId = null; pet.until = 0;
  clearInterval(pet.zzz); clearTimeout(pet.arrive);
  $("#pet-wrap").classList.remove("sit", "sleep");
  if (render && state.room) renderPet();
}

// 家具被移動、收起來的時候，寵物跟著調整
function petSyncSeat(override) {
  if (!pet.seatId || !state.room) return;
  const f = furnitureOf(state.room).find((x) => x.id === pet.seatId);
  if (!f || !f.placed) { petStandUp(); petPlace(0); return; }
  if (pet.mode === "walking") return;
  const pos = seatPos(f, override);
  pet.x = pos.x; pet.y = pos.y;
  petPlace(0, pos.z);
  if (pet.mode === "sit" || pet.mode === "sleep") showSeatFront(override ? { ...f, ...override } : f);
}

function petGoHome() {
  if (pet.x === HOME.x && pet.y === HOME.y && pet.mode === "idle") return;
  petStandUp(false);
  Object.assign(pet, HOME);
  petPlace(0);
}

function spawnZzz() {
  if (pet.mode !== "sleep") return clearInterval(pet.zzz);
  const z = document.createElement("div");
  z.className = "zzz";
  z.textContent = ["z", "Z", "z z"][Math.floor(Math.random() * 3)];
  const wrap = $("#pet-wrap"), scene = $("#room-scene");
  const rect = wrap.getBoundingClientRect(), sr = scene.getBoundingClientRect();
  z.style.left = rect.left - sr.left + rect.width * 0.6 + "px";
  z.style.top = rect.top - sr.top + rect.height * 0.1 + "px";
  $("#fx-layer").append(z);
  setTimeout(() => z.remove(), 2500);
}

function petSay(text, ms = 2200) {
  pet.talking = true;
  $("#pet-bubble").textContent = text;
  clearTimeout(pet.sayT);
  pet.sayT = setTimeout(() => { pet.talking = false; if (state.room) renderPet(); }, ms);
}

function petSchedule() {
  clearTimeout(pet.timer);
  pet.timer = setTimeout(petTick, 4000 + Math.random() * 4500);
}

// 每隔幾秒決定寵物要做什麼
function petTick() {
  petSchedule();
  if (!state.room || document.hidden || !petCanAct()) return;
  if (pet.anim || pet.holding || petEating()) return; // 吃東西、被摸的時候不打斷
  if ((pet.mode === "sit" || pet.mode === "sleep") && Date.now() < pet.until) {
    // 坐著的時候也會有表情
    if (pet.mode === "sit" && petStage() !== "egg" && Math.random() < 0.55) petAct(pick2(Object.keys(ACTS).filter((k) => ACTS[k].sit)));
    return;
  }
  if (pet.mode === "walking") return;
  const placed = furnitureOf(state.room).filter((f) => f.placed && FURNI_BY_ID[f.type]?.use);
  const beds = placed.filter((f) => FURNI_BY_ID[f.type].use.pose === "sleep");
  const seats = placed.filter((f) => FURNI_BY_ID[f.type].use.pose === "sit");
  const hour = new Date().getHours();
  const night = hour >= 22 || hour < 7;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const r = Math.random();
  if (beds.length && (night ? r < 0.7 : r < 0.15)) return petUse(pick(beds), (night ? 90 : 30) * 1000 + Math.random() * 30000);
  if (seats.length && r < 0.4) return petUse(pick(seats), 20000 + Math.random() * 20000);
  petStandUp(false);
  const egg = petStage() === "egg";
  if (Math.random() < (egg ? 0.6 : 0.3)) { petWalkTo(ROOM_X_MIN + 8 + Math.random() * (ROOM_X_MAX - ROOM_X_MIN - 16), 84 + Math.random() * 12); return; }
  if (!egg && Math.random() < 0.92) return petQuirk();
  renderPet();
  if (!egg) petSay(petLine());
}

// 寵物平常說的話（節日會多說節日的話）
function petLine() {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const hol = holidayToday(state.room);
  if (hol && Math.random() < 0.6) return hol.id === "birthday" && Math.random() < 0.4 ? `我 ${hol.age} 歲了！` : pick(hol.say);
  return pick(speciesOf(state.room.species).voice);
}

// ---------------- 寵物小動作 ----------------
// 停掉小動作（被點、吃東西、走路的時候，讓那些動畫優先）
function petAnimStop() {
  clearTimeout(pet.animEnd);
  (pet.actT || []).forEach(clearTimeout); pet.actT = [];
  if (pet.anim) $("#pet-canvas").classList.remove(pet.anim);
  pet.anim = null;
  petSfxStop();
  petFace(null);
  document.querySelectorAll("#pet-wrap :is(.pet-emote, .pet-prop, .pet-rainbow)").forEach((e) => e.remove());
}
// 換表情：frames 裡的表情輪流換，null = 變回平常的臉
function petFace(frames, ms = 300) {
  clearInterval(pet.faceT);
  const had = pet.faceNow;
  pet.faceNow = frames ? frames[0] : null;
  if (frames?.length > 1) {
    let i = 0;
    pet.faceT = setInterval(() => { pet.faceNow = frames[++i % frames.length]; if (state.room) petDraw(); }, ms);
  }
  if (state.room && (had || frames)) petDraw();
}
// 平常每隔幾秒眨一下眼睛
function petBlink() {
  clearTimeout(pet.blinkT);
  pet.blinkT = setTimeout(() => {
    if (state.room && !document.hidden && !pet.faceNow && pet.mode !== "sleep" && petCanAct()) {
      pet.blink = true; petDraw();
      setTimeout(() => { pet.blink = false; if (state.room) petDraw(); }, 150);
    }
    petBlink();
  }, 2200 + Math.random() * 3800);
}

// 走到一半要做動作：就停在現在的位置
function petHalt() {
  const cv = $("#pet-canvas"), wrap = $("#pet-wrap"), scene = $("#room-scene");
  if (!cv.classList.contains("walk") || pet.mode !== "idle") return;
  const at = getComputedStyle(wrap);
  if (scene.clientWidth) { pet.x = (parseFloat(at.left) / scene.clientWidth) * 100; pet.y = (parseFloat(at.top) / scene.clientHeight) * 100; }
  clearTimeout(pet.arrive); clearTimeout(pet.walkEnd);
  cv.classList.remove("walk");
  petPlace(0);
}

const petEating = () => $("#pet-canvas").classList.contains("eat");

// 做一個有表情的動作（動作清單在 moods.js）。id 是 "special" 就做這種寵物的招牌動作
// loud = true 才有聲音：你點牠、摸牠、餵牠的時候。牠自己做的時候安靜，房間才不會一直響
function petAct(id, say, loud = false) {
  const act = id === "special" ? SPECIAL[petSpecies()] : ACTS[id];
  if (!act || !state.room) return;
  clearTimeout(pet.eatT);
  petAnimStop();
  petHalt();
  const cv = $("#pet-canvas"), wrap = $("#pet-wrap"), seated = pet.mode === "sit";
  cv.classList.remove("bob", "eat"); void cv.offsetWidth;
  pet.anim = (!seated && act.cls) || "q-still"; // 坐著只換表情，身體不動才不會離開椅子
  cv.classList.add(pet.anim);
  petFace(act.face, act.fms);
  petSay(say || pick2(act.say), act.ms + 400);
  if (loud) petSfx(id === "special" ? "special-" + petSpecies() : id);
  if (act.emote) { const e = emoteArt(act.emote); e.className = "pet-emote"; wrap.append(e); }
  if (act.notes) musicNotes();
  if (act.hearts) heartFx();
  if (act.rainbow) wrap.prepend(rainbowArt());
  if (act.prop) { // 噴火、大吼：吸一口氣之後才出來
    const fr = PROPS[act.prop].map((x) => { const e = pixelArt(x); e.className = "pet-prop"; return e; });
    for (let i = 0; i < 8; i++) pet.actT.push(setTimeout(() => { fr[(i + 1) % 2].remove(); wrap.append(fr[i % 2]); }, act.ms * 0.3 + i * (act.ms * 0.05)));
    pet.actT.push(setTimeout(() => fr.forEach((e) => e.remove()), act.ms * 0.72));
  }
  pet.animEnd = setTimeout(() => { petAnimStop(); if (state.room) renderPet(); }, act.ms);
}

function heartFx() {
  const fx = $("#fx-layer");
  for (let i = 0; i < 3; i++) pet.actT.push(setTimeout(() => {
    const n = document.createElement("div");
    n.className = "heart-fx"; n.innerHTML = ic("heart");
    n.style.left = pet.x + (i - 1) * 7 - 2 + "%"; n.style.top = pet.y - 32 + "%";
    fx.append(n); setTimeout(() => n.remove(), 1700);
  }, i * 300));
}

function rainbowArt() {
  const cv = document.createElement("canvas"), c = cv.getContext("2d");
  cv.width = 34; cv.height = 17; cv.className = "pet-rainbow";
  ["#ff5d73", "#ffa62b", "#ffd84d", "#7cd66f", "#62c4ff", "#b48cf2"].forEach((col, i) => {
    c.fillStyle = col;
    const R = 16.5 - i, q = R - 1;
    for (let y = 0; y < 17; y++) for (let x = 0; x < 34; x++) { const d = Math.hypot(x - 16.5, y - 16.5); if (d <= R && d > q) c.fillRect(x, y, 1, 1); }
  });
  return cv;
}

// 走到某個位置後再做事
function petGoThen(x, y, then) {
  const ms = petWalkTo(Math.max(10, Math.min(90, x)), Math.max(82, Math.min(96, y)));
  clearTimeout(pet.arrive);
  pet.arrive = setTimeout(() => { if (state.room && pet.mode === "idle") then(); }, ms + 150);
}

// 家具旁邊會說的話
const FURNI_LINES = {
  fishbowl: ["魚魚～", "金魚在吐泡泡！"], tv: ["在演什麼？", "好看！"], radio: ["♪～♪～", "這首歌我會唱！"],
  fridge: ["肚子餓了…", "有布丁嗎？"], bookshelf: ["看書中…", "這本好看！"], desk: ["要寫功課…", "畫畫中～"],
  mirror: ["鏡子裡的是誰？", "今天也很可愛！"], blackboard: ["Hi～", "今天學什麼？"], xmastree: ["好多禮物！", "閃閃發亮～"],
  arcade: ["玩一下！", "破紀錄了！"], plant: ["長大了一點！", "要澆水嗎？"], cactus: ["刺刺的！", "不要碰～"],
  painting: ["好漂亮的畫", "我也想去那裡"], clock: ["幾點了？", "滴答滴答"], lamp: ["亮亮的～"], lights: ["閃閃～"],
  snowman: ["雪人朋友！"], pumpkin: ["南瓜燈！"], minigacha: ["再轉一次！"], "trophy-gold": ["冠軍是我！"],
};

// 看到家具會有什麼表情（沒寫的就開心一下）
const FURNI_MOODS = {
  radio: ["dance", "sing"], tv: ["laugh", "wow", "cry"], fridge: ["hungry"], bookshelf: ["think", "doze"], desk: ["think", "doze"],
  mirror: ["proud", "wink", "shy"], fishbowl: ["wow", "peek"], cactus: ["shock"], plant: ["wow"], painting: ["wow", "think"], clock: ["think", "peek"],
  arcade: ["laugh", "angry"], blackboard: ["think"], snowman: ["laugh", "sneeze"], pumpkin: ["shock"], "trophy-gold": ["proud"], minigacha: ["wow"],
};

// 現在的心情會想做哪些動作：餓了會可憐兮兮，晚上會想睡，平常就到處玩
function moodPool(sleepy) {
  if (healthOf(state.room).id === "hungry") return ["hungry", "hungry", "cry", "think", "peek", "yawn"];
  if (sleepy) return ["doze", "doze", "yawn", "yawn", "stretch", "sing", "peek", "love", "shy"];
  return Object.keys(ACTS).filter((k) => ACTS[k].auto !== false && !["hungry", "cry", "doze"].includes(k)).concat("doze", "cry");
}

function petQuirk() {
  const room = state.room, pick = (a) => a[Math.floor(Math.random() * a.length)];
  const hour = new Date().getHours(), sleepy = hour >= 21 || hour < 8;
  const scene = $("#room-scene");
  const visits = furnitureOf(room).filter((f) => f.placed && FURNI_LINES[f.type]);
  const opts = [
    // 招牌動作多放一個，比較常看到
    () => petAct("special"), () => petAct("special"),
    ...moodPool(sleepy).map((id) => () => petAct(id)),
    // 看窗外
    () => {
      const wx = ((24 + 36) / scene.clientWidth) * 100;
      petGoThen(wx + 4, 84, () => {
        pet.face = -1; petPlace(0);
        const ex = holidayToday(room)?.sky, phase = skyPhase(), season = skySeason();
        petAct("wow", ex === "fireworks" && phase === "night" ? "煙火！好漂亮！" : ex === "bigmoon" && phase !== "day" ? "月亮好圓喔！"
          : phase === "night" ? "星星好漂亮～" : season === "winter" ? "下雪了耶！" : season === "spring" ? "櫻花飄飄～"
          : season === "autumn" ? "葉子掉下來了" : phase === "dusk" ? "夕陽好美…" : "天氣真好～");
      });
    },
    // 追蝴蝶（白天、不是冬天）
    () => {
      if (skyPhase() === "night" || skySeason() === "winter") return petAct("jump");
      chaseButterfly();
    },
  ];
  // 去找房間裡的家具
  if (visits.length) for (let i = 0; i < 4; i++) opts.push(() => {
    const f = pick(visits), wall = FURNI_BY_ID[f.type].layer === "wall";
    const side = f.x > 50 ? -1 : 1;
    petGoThen(wall ? f.x : f.x + side * 12, wall ? 86 : f.y + 1, () => {
      pet.face = wall ? pet.face : -side; petPlace(0);
      petAct(pick(FURNI_MOODS[f.type] || ["wow", "laugh"]), pick(FURNI_LINES[f.type]));
    });
  });
  pick(opts)();
}

function musicNotes() {
  const fx = $("#fx-layer");
  for (let i = 0; i < 3; i++) setTimeout(() => {
    const n = document.createElement("div");
    n.className = "note-fx"; n.innerHTML = ic("note");
    n.style.left = pet.x + (i - 1) * 6 + "%"; n.style.top = pet.y - 40 + "%";
    fx.append(n); setTimeout(() => n.remove(), 1900);
  }, i * 350);
}

function butterflyCanvas(colors = ["#ff8fb1", "#ffd84d"]) {
  const cv = document.createElement("canvas");
  cv.width = 7; cv.height = 5;
  const c = cv.getContext("2d");
  const rows = ["AA.K.AA", "ABAKABA", ".AAKAA.", "AA.K.AA", "A..K..A"];
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === ".") return; c.fillStyle = ch === "K" ? "#1a1423" : ch === "A" ? colors[0] : colors[1]; c.fillRect(x, y, 1, 1); }));
  return cv;
}

// 蝴蝶的計時器都記在 pet.bfT，換房間、去坐家具的時候一起取消
// removeEl = false：只取消「寵物追過去」，蝴蝶照樣飛走、消失
function stopButterfly(removeEl = true) {
  clearTimeout(pet.bfChase);
  if (!removeEl) return;
  (pet.bfT || []).forEach(clearTimeout);
  pet.bfT = [];
  document.querySelectorAll(".butterfly").forEach((b) => b.remove());
}

function chaseButterfly() {
  stopButterfly();
  const fx = $("#fx-layer");
  const b = document.createElement("div");
  b.className = "butterfly";
  b.append(butterflyCanvas([["#ff8fb1", "#ffd84d"], ["#6fc3ff", "#fff6e6"], ["#ffd84d", "#ff9a3c"]][Math.floor(Math.random() * 3)]));
  const fromLeft = Math.random() < 0.5, vw = roomViewPct(), span = vw.r - vw.l;
  b.style.left = (fromLeft ? vw.l - 8 : vw.r + 4) + "%"; b.style.top = 30 + Math.random() * 20 + "%";
  fx.append(b);
  const midX = vw.l + span * (0.25 + Math.random() * 0.5);
  requestAnimationFrame(() => requestAnimationFrame(() => { b.style.left = midX + "%"; b.style.top = 45 + Math.random() * 15 + "%"; }));
  petSay("蝴蝶！", 1500);
  pet.bfChase = setTimeout(() => {
    if (!state.room || pet.mode !== "idle") return;
    petGoThen(midX, 88, () => { petAct(pick2(["jump", "cry", "laugh"]), pick2(["抓不到～", "飛走了！", "等等我！"])); });
  }, 700);
  pet.bfT = [
    setTimeout(() => { b.style.left = (fromLeft ? vw.r + 8 : vw.l - 10) + "%"; b.style.top = "10%"; }, 4300),
    setTimeout(() => b.remove(), 8500),
  ];
}
const pick2 = (a) => a[Math.floor(Math.random() * a.length)];

// ---------------- 節日彩蛋 ----------------
let holidayShown = null;
function renderHoliday(hol) {
  const deco = $("#holiday-deco");
  const key = hol ? `${state.roomId}|${hol.id}|${hol.age || ""}|${state.room.petName}` : "";
  if (holidayShown === key) return;
  holidayShown = key;
  deco.classList.toggle("hidden", !hol);
  if (!hol) return;
  const flags = $("#hd-flags");
  flags.innerHTML = "";
  for (let i = 0; i < 14; i++) { const f = document.createElement("i"); f.style.background = hol.flags[i % hol.flags.length]; flags.append(f); }
  $("#hd-banner").textContent = hol.id === "birthday" ? `${state.room.petName} ${hol.age} 歲生日快樂` : hol.banner;
  // 每天第一次看到打個招呼
  const k = "pp_hol_" + state.roomId;
  const dayKey = todayKey() + hol.id + (hol.age || "");
  if (store(k) !== dayKey) {
    store(k, dayKey);
    setTimeout(() => { toast(hol.id === "birthday" ? `今天是 ${state.room.petName} 的 ${hol.age} 歲生日！` : `今天是${hol.name}！${hol.banner}！`); sfx("prize"); }, 1200);
  }
}

// 節日的飄落效果：彩帶、愛心、雪花、蝙蝠
let batImg = null;
function holidayFx() {
  if (!state.room || document.hidden || !$("#view-pet").classList.contains("active")) return;
  const hol = holidayToday(state.room);
  if (!hol?.fx) return;
  // 房間是兩倍寬（座標 -50～150%），左右兩半各自飄，整個房間才會一樣密
  for (const from of [-50, 50]) if (Math.random() >= 0.35) dropHolidayFx(hol, from + Math.random() * 98);
}
function dropHolidayFx(hol, x) {
  const fx = $("#fx-layer"), e = document.createElement("div");
  e.className = "hfx";
  e.style.left = x + "%";
  e.style.setProperty("--dx", (Math.random() * 40 - 20) + "px");
  e.style.setProperty("--rot", (Math.random() * 360) + "deg");
  let dur = 3 + Math.random() * 2;
  if (hol.fx === "hearts") { e.classList.add("up"); e.innerHTML = ic("heart"); }
  else if (hol.fx === "bats") {
    e.classList.add("up");
    if (!batImg) {
      batImg = document.createElement("canvas"); batImg.width = 7; batImg.height = 4;
      const c = batImg.getContext("2d"); c.fillStyle = "#1a1423";
      ["K.....K", "KK.K.KK", ".KKKKK.", "...K..."].forEach((r, y) => [...r].forEach((ch, x) => ch === "K" && c.fillRect(x, y, 1, 1)));
    }
    const cv = document.createElement("canvas"); cv.width = 7; cv.height = 4; cv.getContext("2d").drawImage(batImg, 0, 0);
    e.append(cv); e.style.setProperty("--dx", (Math.random() * 120 - 60) + "px");
  } else {
    e.classList.add("sq");
    e.style.background = hol.fx === "snow" ? "#fff6e6" : hol.flags[Math.floor(Math.random() * hol.flags.length)];
    if (hol.fx === "snow") dur += 2;
  }
  e.style.animationDuration = dur + "s";
  fx.append(e);
  setTimeout(() => e.remove(), dur * 1000 + 100);
}

// 點寵物：每次反應不一樣；連續點會怕癢，點太多會生氣
let taps = [], madUntil = 0;
function onPetTap() {
  if (!state.room || editing) return;
  if (pet.holdDone) { pet.holdDone = false; return; } // 剛剛是長按摸摸，不算點
  const h = healthOf(state.room).id;
  if (h === "dead") return;
  track("pet");
  if (pet.mode === "sleep") { petStandUp(); petAct("yawn", "（被吵醒了）嗯…？", true); return; }
  const egg = petStage() === "egg";
  if (egg || h === "weak" || pet.mode === "walking") {
    const cv = $("#pet-canvas");
    sfx("pet");
    petAnimStop();
    cv.classList.remove("eat"); void cv.offsetWidth; cv.classList.add("eat");
    setTimeout(() => cv.classList.remove("eat"), 600);
    petSay(egg ? "（蛋晃了一下）" : h === "weak" ? "好餓…" : petLine());
    return;
  }
  const now = Date.now();
  taps = [...taps.filter((t) => now - t < 4000), now];
  if (taps.length >= 10 || now < madUntil) { // 第 10 下以後再點都是生氣，停手 4 秒才會消氣
    madUntil = now + 4000;
    if (pet.anim !== "q-stomp") petAct("angry", pick2(["不要一直戳啦！", "哼！生氣了！", "還戳！", "不理你了！"]), true);
    return;
  }
  if (taps.length >= 4) { if (pet.anim !== "q-tickle") petAct("tickle", null, true); return; }
  if (h === "hungry" && Math.random() < 0.4) return petAct("hungry", null, true);
  const id = pick2(["laugh", "love", "shy", "wink", "wow", "shock", "special"]);
  petAct(id, id !== "special" && id !== "shock" && Math.random() < 0.5 ? petLine() : null, true);
}

// 按住寵物不放：摸摸頭，放開才停
function bindPetHold() {
  const w = $("#pet-wrap");
  let sx = 0, sy = 0;
  const stop = () => {
    clearTimeout(pet.holdT);
    if (!pet.holding) return;
    clearInterval(pet.holding); pet.holding = null;
  };
  w.addEventListener("pointerdown", (e) => {
    stop(); pet.holdDone = false; sx = e.clientX; sy = e.clientY;
    pet.holdT = setTimeout(() => {
      if (editing || !petCanAct() || petStage() === "egg" || !["idle", "sit"].includes(pet.mode)) return;
      const go = () => { petAct("petted", null, true); };
      pet.holdDone = true;
      go(); pet.holding = setInterval(go, 1800);
    }, 450);
  });
  w.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 24) stop(); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) w.addEventListener(ev, stop);
  w.addEventListener("contextmenu", (e) => e.preventDefault()); // 手機長按不要跳選單
}

// ---------------- 小遊戲 ----------------
const GAME_MODULES = { blocks: blocksGame, hoops: hoopsGame, jump: jumpGame, stack: stackGame, simon: simonGame, memory: memoryGame, guess: guessGame, claw: clawGame, gacha: gachaGame };
const GAME_ICONS = { blocks: ic("blocks"), hoops: ic("ball"), jump: ic("jump"), stack: ic("stack"), simon: ic("simon"), memory: ic("cards"), guess: ic("question"), claw: ic("claw"), gacha: ic("gacha") };
const COLLECTION = { claw: CLAW_PRIZES, gacha: GACHA_PRIZES };
let gameRun = null, gameId = null, gameCoinsToday = 0;

async function loadGameCoins() {
  const roomId = state.roomId;
  let n = 0;
  try { n = await state.backend.getGameCoins(roomId); } catch {}
  if (state.roomId !== roomId) return;
  gameCoinsToday = n;
  renderGames();
}

function bestText(id, rec) {
  if (!rec) return "還沒有紀錄";
  return id === "guess" ? `${rec.score} 次猜中` : id === "jump" ? `${rec.score} 公尺` : id === "stack" ? `${rec.score} 層` : id === "simon" || id === "memory" ? `過了 ${rec.score} 關` : `${rec.score} 分`;
}

function renderGames() {
  if (!state.room) return;
  $("#game-cap").textContent = GAME_DAILY_CAP;
  $("#game-today-fill").style.width = Math.min(100, (gameCoinsToday / GAME_DAILY_CAP) * 100) + "%";
  $("#game-today-text").innerHTML = `${gameCoinsToday} / ${GAME_DAILY_CAP} ${COIN}`;
  const list = $("#game-list");
  if (!list.children.length) {
    Object.values(GAME_MODULES).forEach(({ info }) => {
      const card = document.createElement("div");
      card.className = "panel game-card" + (info.machine ? " machine" : "");
      card.dataset.id = info.id;
      card.innerHTML = `<div class="gicon">${GAME_ICONS[info.id]}</div>
        <div class="ginfo"><b></b><p></p><div class="grec">${ic("trophy")} <span></span></div><div class="tiny gmine"></div></div>
        <button class="btn primary">${info.machine ? "去玩" : "開始"}</button>`;
      card.querySelector("b").textContent = info.name;
      card.querySelector("p").textContent = info.desc;
      card.querySelector(".btn").onclick = () => openGame(info.id);
      list.append(card);
    });
  }
  list.querySelectorAll(".game-card").forEach((card) => {
    const id = card.dataset.id;
    const mod = GAME_MODULES[id].info;
    if (mod.machine) {
      const all = COLLECTION[id], have = all.filter((p) => state.room.collect?.[p]).length;
      card.querySelector(".grec").innerHTML = `${ic("star")} <span></span>`;
      card.querySelector(".grec span").textContent = `收集 ${have} / ${all.length} 種${have === all.length ? "　全收集！" : ""}`;
      card.querySelector(".gmine").innerHTML = `每次 ${COIN} ${mod.cost}（用房間的金幣）`;
      return;
    }
    const rec = state.room.games?.[id];
    card.querySelector(".grec span").textContent = `房間紀錄：${rec ? `${rec.name}・${bestText(id, rec)}` : "還沒有人玩過"}`;
    const mine = store("pp_best_" + id);
    card.querySelector(".gmine").textContent = mine ? `我的最佳：${bestText(id, { score: Number(mine) })}` : "";
  });
}

function makePetCanvas(size = 192) {
  const cv = document.createElement("canvas");
  cv.width = size; cv.height = size * 1.25; // 上面多 4 格放帽子
  cv.className = "pet-canvas";
  const r = state.room, h = healthOf(r).id;
  drawSprite(cv, h === "dead" ? "dead" : stageOf(r.level).id, { species: r.species, weak: h === "weak", wear: r.wear });
  return cv;
}

function openGame(id) {
  gameRun?.destroy();
  gameId = id;
  const mod = GAME_MODULES[id];
  $("#game-title").textContent = mod.info.name;
  $("#game-result").classList.remove("open");
  $("#game-overlay").classList.add("open");
  music(!mod.info.machine); // 機台有自己的聲音，小遊戲才放音樂
  const body = $("#game-body");
  body.innerHTML = "";
  body.classList.add("arcade-bg"); // 每個遊戲都用同一套街機背景
  if (mod.info.machine) {
    renderMachineCoins();
    gameRun = mod.start(body, {
      pay: () => payMachine(mod.info),
      win: (prize) => grantPrize(prize),
      petCanvas: makePetCanvas(64),
      petName: state.room.petName,
    });
    return;
  }
  const label = id === "guess" ? "猜了" : id === "jump" ? "高度" : id === "stack" ? "疊了" : id === "simon" || id === "memory" ? "過了" : "分數";
  const unit = id === "guess" ? " 次" : id === "jump" ? " 公尺" : id === "stack" ? " 層" : id === "simon" || id === "memory" ? " 關" : "";
  gameRun = mod.start(body, {
    onScore: (n) => ($(".game-score").innerHTML = `${label} <b id="game-score">${n}${unit}</b>`),
    onEnd: (r) => setTimeout(() => endGame(r), 500),
    petCanvas: makePetCanvas(64),
    petName: state.room.petName,
  });
}

async function endGame({ score, coins, text }) {
  if (!state.room) return;
  const id = gameId, meta = GAMES[id];
  let res = { coins: 0, record: false, earnedToday: gameCoinsToday, capped: false };
  try {
    res = await state.backend.claimGame(state.roomId, { gameId: id, score, coins, myName: state.profile.name });
    gameCoinsToday = res.earnedToday;
    track("game");
    track("gcoins", res.coins);
    if (score) track("score:" + id, score, true);
  } catch (e) { toastErr(e); }
  // 個人最佳（存在這台裝置）
  if (score) {
    const prev = Number(store("pp_best_" + id) || 0);
    if (!prev || (meta.better === "high" ? score > prev : score < prev)) store("pp_best_" + id, score);
  }
  const good = coins >= (GAME_MODULES[id].info.maxCoins / 2);
  const pet = makePetCanvas();
  $("#gr-pet").replaceWith(Object.assign(pet, { id: "gr-pet" }));
  pet.classList.add(good ? "bob" : "x");
  const voice = speciesOf(state.room.species).voice;
  $("#gr-bubble").textContent = good ? `好厲害！${voice[0]}` : coins > 1 ? "不錯喔～再一次！" : "下次加油～";
  $("#gr-title").innerHTML = res.record ? `${ic("trophy")} 新紀錄！ ${ic("trophy")}` : "遊戲結束";
  $("#gr-text").textContent = text;
  $("#gr-coins").innerHTML = res.coins ? `+${res.coins} ${COIN}（存進房間）` : "沒有賺到金幣";
  $("#gr-record").textContent = [
    res.record ? `刷新了房間的「${meta.name}」紀錄！` : "",
    res.capped ? `今天的小遊戲金幣已經到上限（${GAME_DAILY_CAP}）了，明天再來賺吧！` : `今天已賺 ${res.earnedToday} / ${GAME_DAILY_CAP}`,
  ].filter(Boolean).join("　");
  $("#game-result").classList.add("open");
  music(false);
  sfx(res.record ? "prize" : res.coins ? "coin" : "over");
  renderGames();
}

// ---------- 夾娃娃機 / 扭蛋機 ----------
function renderMachineCoins() {
  if (!state.room || !GAME_MODULES[gameId]?.info.machine || !$("#game-overlay").classList.contains("open")) return;
  $(".game-score").innerHTML = `${COIN} <b id="game-score">${state.room.coins}</b>`;
}

// 投幣不用等網路：先扣畫面上的金幣讓機台馬上動，真正扣款在背景跑，拿獎品前一定會等它完成
let pendingPay = null;
async function payMachine(info) {
  if (state.room.coins < info.cost) { toast(`金幣不夠，玩一次要 ${info.cost} 金幣（做任務、玩其他小遊戲可以賺）`); return false; }
  try { applySpend(state.room, info.cost); } catch (e) { toastErr(e); return false; }
  const p = optimistic({ coins: state.room.coins - info.cost }, () => state.backend.spendCoins(state.roomId, info.cost));
  pendingPay = p;
  p.catch(toastErr);
  p.then(() => track("machine"), () => {});
  return true;
}

let prizeDone = null, prizeItem = null;
async function grantPrize(prize) {
  let res;
  if (pendingPay) {
    const p = pendingPay; pendingPay = null;
    try { await p; } catch { return; } // 投幣沒成功（已經跳出錯誤訊息）就不給獎品
  }
  const info = prizeInfo(prize);
  try { res = await state.backend.grantPrize(state.roomId, prize, info.kind === "furni" ? xInView(info.id) : undefined); }
  catch (e) { toastErr(e); return; }
  const p = prizeInfo(res);
  const rar = RARITY[p.rarity] || RARITY.common;
  const box = $("#modal-prize .prize-box");
  box.dataset.rarity = p.rarity;
  $("#prize-rarity").textContent = rar.name;
  $("#prize-rarity").style.color = rar.color;
  $("#prize-title").textContent = p.rarity === "super" ? "大獎！！" : gameId === "claw" ? "夾到了！" : "轉到了！";
  $("#prize-name").textContent = p.name;
  const thumb = $("#prize-thumb");
  thumb.innerHTML = ""; thumb.style.background = "";
  if (p.kind === "decor") thumb.style.background = p.def.bg;
  else if (p.kind === "wear") {
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 80; cv.style.width = "80px"; cv.style.height = "100px";
    drawSprite(cv, wearStage(state.room, p.def.slot), { species: state.room.species, wear: { [p.def.slot]: p.id } });
    cv.dataset.go = "wear";
    thumb.append(cv);
  } else {
    const cv = document.createElement("canvas");
    drawFurniture(cv, p.id);
    const { w, h } = furniSize(p.id), k = Math.max(2, Math.floor(Math.min(140 / w, 96 / h)));
    cv.style.width = w * k + "px"; cv.style.height = h * k + "px";
    thumb.append(cv);
  }
  prizeItem = res.item || null;
  const first = !!res.first;
  const kindName = p.kind === "wear" ? "服裝" : p.def.kind === "wall" ? "壁紙" : "地板";
  $("#prize-note").textContent = p.dup ? `已經有這件${kindName}了，換成 ${p.refund} 金幣！`
    : p.full ? `家具滿了放不下，換成 ${p.refund} 金幣！`
    : p.kind === "decor" ? `到商店「壁紙地板」就可以換上！${first ? "（圖鑑新增！）" : ""}`
    : p.kind === "wear" ? `到商店「服裝」就可以幫 ${state.room.petName} 戴上！${first ? "（圖鑑新增！）" : ""}`
    : `已經擺進房間了！${first ? "（圖鑑新增！）" : ""}`;
  $("#btn-prize-room").classList.toggle("hidden", !!(p.dup || p.full));
  $("#btn-prize-room").textContent = p.kind === "decor" || p.kind === "wear" ? "去換上" : "去房間看看";
  $("#modal-prize").classList.add("open");
  sfx(p.dup || p.full ? "coin" : p.rarity === "super" ? "super" : "prize");
  return new Promise((resolve) => { prizeDone = resolve; });
}

function closePrize(goRoom) {
  $("#modal-prize").classList.remove("open");
  prizeDone?.(); prizeDone = null;
  if (goRoom) {
    closeGame();
    const cv = $("#prize-thumb canvas");
    if (cv && !cv.dataset.go) {
      switchView("view-pet");
      // 獎品可能已經被好友移動或收起來了，以現在的為準
      const f = furnitureOf(state.room).find((x) => x.id === prizeItem?.id) || prizeItem;
      if (f?.placed) showFurni(f);
    }
    else { switchView("view-shop"); $(`#shop-tabs [data-sec="${cv ? "wear" : "decor"}"]`).click(); }
  }
}

function closeGame() {
  if ($("#modal-prize").classList.contains("open")) closePrize(false);
  gameRun?.destroy();
  gameRun = null;
  music(false);
  $("#game-overlay").classList.remove("open");
  $("#game-result").classList.remove("open");
  $("#game-body").innerHTML = "";
}

// ---------------- 分頁 ----------------
function switchView(id) {
  if (id !== "view-pet") setEditing(false);
  roomViewPct(); // 離開房間前記下看到哪裡
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === id));
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === id));
  if (id === "view-feed") { markFeedSeen(); refreshTimes(); }
}

// ---------------- 提示訊息 ----------------
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

function toastErr(e) {
  console.error(e);
  sfx("error");
  const code = e?.code || "";
  const map = {
    "permission-denied": "權限不足：請確認 Firestore 規則有貼上並發布",
    "auth/unauthorized-domain": "這個網址還沒加到 Firebase「授權網域」",
    "auth/popup-closed-by-user": "登入視窗被關掉了",
    "auth/cancelled-popup-request": "登入視窗被關掉了",
    "auth/popup-blocked": "登入視窗被瀏覽器擋住了，請允許彈出視窗",
    "auth/operation-not-allowed": "Firebase 還沒啟用這種登入方式",
    "auth/admin-restricted-operation": "Firebase 還沒啟用「匿名」登入",
    "storage/unauthorized": "照片上傳被拒絕：請確認 Storage 規則",
    "unavailable": "網路不穩，請稍後再試",
  };
  toast(map[code] || map[code.replace("firestore/", "")] || e?.message || "發生錯誤");
}

async function run(btn, fn) {
  btn.disabled = true;
  try { await fn(); } catch (e) { toastErr(e); } finally { btn.disabled = false; }
}

// ---------------- 手機的返回鍵 ----------------
// 有東西開著（遊戲、相機、視窗、擺放模式）時，按返回只關掉最上面那一個，不會離開網頁
function bindBackButton() {
  const open = (s) => () => $(s).classList.contains("open");
  const shut = (s) => () => $(s).classList.remove("open");
  const layers = [ // 上面的排前面：[有沒有開著, 怎麼關]
    [open("#modal-ask"), () => $("#btn-ask-no").click()],
    [open("#modal-prize"), () => closePrize(false)],
    [open("#modal-level"), shut("#modal-level")],
    [open("#modal-checkin"), shut("#modal-checkin")],
    [open("#modal-storage"), shut("#modal-storage")],
    [open("#modal-rooms"), shut("#modal-rooms")],
    [open("#modal-likes"), shut("#modal-likes")],
    [open("#modal-install"), shut("#modal-install")],
    [open("#modal-book"), shut("#modal-book")],
    [open("#modal-snap"), shut("#modal-snap")],
    [open("#modal-feed"), shut("#modal-feed")],
    [open("#cam"), closeCamera],
    [open("#game-result"), closeGame],
    [open("#game-overlay"), () => $("#btn-game-close").click()],
    [() => editing, () => setEditing(false)],
    [() => state.adding, closeSetup],
  ];
  const top = () => layers.find(([isOpen]) => isOpen());
  let leaving = false; // 正在自己退回上一頁
  const sync = () => {
    if (leaving) return;
    const pushed = !!history.state?.layer;
    if (top() && !pushed) history.pushState({ layer: true }, "");
    else if (!top() && pushed) { leaving = true; history.back(); }
  };
  addEventListener("popstate", () => {
    if (leaving) leaving = false;
    else top()?.[1]();
    sync();
  });
  const watch = new MutationObserver(sync);
  $$(".modal, #cam, #game-overlay, #game-result, #room-scene, #screen-setup").forEach((el) => watch.observe(el, { attributes: true, attributeFilter: ["class"] }));
}

// ---------------- 按鈕綁定 ----------------
function bind() {
  // iPhone 的 Safari 要有 touchstart 監聽，按鈕按下去的效果（:active）才會馬上出現
  document.addEventListener("touchstart", () => {}, { passive: true });
  $("#btn-google").onclick = (e) => run(e.target, () => state.backend.signInGoogle());
  $("#btn-guest").onclick = (e) => run(e.target, () => state.backend.signInGuest());
  $$("[data-action=logout]").forEach((b) => (b.onclick = () => run(b, () => state.backend.signOut())));

  const myName = () => {
    const n = $("#setup-name").value.trim();
    if (!n) throw new Error("請先輸入你的暱稱");
    state.profile.name = n;
    return n;
  };
  $("#btn-book").onclick = () => { $("#modal-book").classList.add("open"); $(".book-scroll").scrollTop = 0; };
  $("#btn-book-close").onclick = () => $("#modal-book").classList.remove("open");
  $("#modal-book").addEventListener("click", (e) => { if (e.target.id === "modal-book") e.currentTarget.classList.remove("open"); });
  $("#btn-snap").onclick = (e) => run(e.currentTarget, openSnap);
  $$("#snap-modes .chip").forEach((b) => (b.onclick = () => showSnap(b.dataset.mode).catch(toastErr)));
  $("#btn-snap-save").onclick = saveSnap;
  $("#btn-snap-share").onclick = shareSnap;
  $("#btn-snap-close").onclick = () => $("#modal-snap").classList.remove("open");
  $("#modal-snap").addEventListener("click", (e) => { if (e.target.id === "modal-snap") e.currentTarget.classList.remove("open"); });
  $("#btn-rooms").onclick = openRooms;
  $("#btn-rooms2").onclick = openRooms;
  $("#btn-likes-close").onclick = () => $("#modal-likes").classList.remove("open");
  // 要在背景「按下又放開」才關：長按愛心放開手指時，不能把剛打開的名單關掉
  let likesBackdrop = false;
  $("#modal-likes").addEventListener("pointerdown", (e) => { likesBackdrop = e.target.id === "modal-likes"; });
  $("#modal-likes").addEventListener("click", (e) => { if (likesBackdrop && e.target.id === "modal-likes") e.currentTarget.classList.remove("open"); likesBackdrop = false; });
  $("#btn-rooms-close").onclick = () => $("#modal-rooms").classList.remove("open");
  $("#modal-rooms").addEventListener("click", (e) => { if (e.target.id === "modal-rooms") e.currentTarget.classList.remove("open"); });
  $("#btn-rooms-add").onclick = () => { $("#modal-rooms").classList.remove("open"); showSetup(true); };
  $("#setup-back").onclick = closeSetup;
  $("#btn-create").onclick = (e) => run(e.target, async () => {
    checkRoomLimit();
    const name = myName();
    const petName = $("#setup-pet").value.trim();
    if (!petName) throw new Error("幫寵物取個名字吧");
    await arrive(await state.backend.createRoom(petName, name, state.setupSpecies));
  });
  $("#btn-join").onclick = (e) => run(e.target, async () => {
    const name = myName();
    const code = $("#setup-code").value.trim().toUpperCase();
    if (code.length !== 6) throw new Error("房間代碼是 6 碼喔");
    if (myRooms().includes(code)) { toast("你已經在這個房間裡了"); return code === state.roomId ? closeSetup() : switchRoom(code); }
    checkRoomLimit();
    await arrive(await state.backend.joinRoom(code, name));
    history.replaceState(history.state, "", location.pathname);
  });

  $$(".tab").forEach((t) => (t.onclick = () => switchView(t.dataset.view)));
  $("#btn-feed").onclick = () => openCamera("");
  $("#photo-input").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; onPhotoChosen(f); };
  $("#btn-feed-cancel").onclick = () => $("#modal-feed").classList.remove("open");
  $("#cam-close").onclick = closeCamera;
  $("#cam-shutter").onclick = snapPhoto;
  $("#cam-gallery").onclick = pickFromGallery;
  $("#cam-msg-gallery").onclick = pickFromGallery;
  $("#cam-flip").onclick = () => { cam.facing = cam.facing === "user" ? "environment" : "user"; setZoom(1); startCamStream(); };
  $$("#cam-zoom button").forEach((b) => (b.onclick = () => setZoom(+b.dataset.z)));
  bindPinch();
  // 切到別的 App 時先關掉相機，回來再打開
  document.addEventListener("visibilitychange", () => {
    if (!cam.open || cam.snapping) return;
    if (document.hidden) stopCamStream(); else startCamStream();
  });
  $("#btn-feed-go").onclick = doFeed;
  $("#feed-status").onclick = retryPhotos;
  $("#btn-lv-ok").onclick = () => $("#modal-level").classList.remove("open");
  $("#btn-revive").onclick = (e) => run(e.target, async () => {
    if (state.room.coins < REVIVE_COST) throw new Error(`金幣不夠，需要 ${REVIVE_COST} 金幣（完成每日任務可以賺）`);
    if (!(await ask(`要花 ${REVIVE_COST} 金幣讓 ${state.room.petName} 復活嗎？牠會變回一顆蛋（Lv.1），經驗值歸零，服裝和家具都留著。`, "復活！"))) return;
    await state.backend.revive(state.roomId);
    toast(`${state.room.petName} 復活了，變回一顆蛋！餵牠就會孵出來`);
  });

  $("#btn-copy").onclick = async () => {
    try { await navigator.clipboard.writeText(state.roomId); toast("已複製房間代碼"); }
    catch { toast("房間代碼：" + state.roomId); }
  };
  $("#btn-share").onclick = async () => {
    const url = `${location.origin}${location.pathname}?join=${state.roomId}&openExternalBrowser=1`;
    const text = `來跟我一起養「${state.room.petName}」！房間代碼：${state.roomId}`;
    const copy = async () => {
      try { await navigator.clipboard.writeText(`${text}\n${url}`); toast("邀請連結已複製，貼給好友吧！"); }
      catch { toast("房間代碼：" + state.roomId); }
    };
    if (navigator.share) navigator.share({ title: "50元寵物機", text, url }).catch((e) => { if (e.name !== "AbortError") copy(); });
    else copy();
  };
  $("#btn-set-pet").onclick = (e) => run(e.target, async () => {
    const n = $("#set-pet").value.trim();
    if (!n) throw new Error("名字不能是空的");
    await state.backend.updateRoom(state.roomId, { petName: n });
    toast("改名成功！");
  });
  $("#btn-set-name").onclick = (e) => run(e.target, async () => {
    const n = $("#set-name").value.trim();
    if (!n) throw new Error("暱稱不能是空的");
    state.profile.name = n;
    await state.backend.setMyName(myRoomsHereFirst(), n);
    toast("暱稱已更新");
  });
  $("#btn-link-google").onclick = (e) => run(e.target, async () => {
    state.user = await state.backend.linkGoogle();
    if (state.roomId) await state.backend.setMyGuest(state.roomId, false).catch(() => {});
    renderAccount(); renderMembers();
    toast("綁定好了！之後在哪裡用 Google 登入都是同一個人");
  });
  $("#btn-avatar").onclick = () => { $("#avatar-input").value = ""; $("#avatar-input").click(); };
  $("#avatar-input").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; onAvatarChosen(f); };
  $("#btn-avatar-del").onclick = (e) => run(e.target, async () => {
    state.profile.avatar = null;
    await optimistic(withMyAvatar(null), () => state.backend.setMyAvatar(myRoomsHereFirst(), null));
    refreshAvatars();
    toast("頭像拿掉了");
  });
  $("#btn-leave").onclick = (e) => run(e.target, async () => {
    const id = state.roomId;
    if (!(await ask(`確定要離開「${state.room.petName}」的房間（代碼 ${id}）嗎？之後可以用代碼再加回來。`, "離開"))) return;
    if (state.roomId !== id) return;
    const next = dropRoom(id);
    cleanup();
    try { await state.backend.leaveRoom(id, next); }
    catch (err) { state.profile.rooms = [id, ...myRooms()]; state.profile.roomId = id; enterRoom(id); throw err; }
    if (next) { switchView("view-pet"); enterRoom(next); } else showSetup();
  });
  $("#btn-edit").onclick = () => setEditing(true);
  $("#btn-game-close").onclick = async () => {
    const busy = gameRun && !$("#game-result").classList.contains("open") && (gameRun.busy ? gameRun.busy() : true);
    if (busy && !(await ask(gameRun.leaveText || "要離開遊戲嗎？這局不會算分喔。", "離開"))) return;
    closeGame();
  };
  $("#btn-gr-back").onclick = closeGame;
  $("#btn-prize-ok").onclick = () => closePrize(false);
  $("#btn-prize-room").onclick = () => closePrize(true);
  $("#btn-gr-again").onclick = () => openGame(gameId);
  // 聲音：第一次碰螢幕時打開音訊（iPhone 規定），按鈕都有「嗶」一聲
  document.addEventListener("pointerdown", (e) => {
    unlockAudio();
    if (e.target.closest(".btn, .tab, .chip, .scene-btn, .species-opt") && !e.target.closest("#game-body")) sfx("tap");
  }, { capture: true, passive: true });
  const paintSound = () => {
    for (const [id, on] of [["#btn-sound", soundSettings.sound], ["#btn-music", soundSettings.music]]) {
      $(id).textContent = on ? "開" : "關";
      $(id).classList.toggle("primary", on);
    }
  };
  $("#btn-sound").onclick = () => { soundSettings.setSound(!soundSettings.sound); paintSound(); };
  $("#btn-music").onclick = () => { soundSettings.setMusic(!soundSettings.music); paintSound(); };
  paintSound();
  $$("#shop-tabs .chip").forEach((c) => (c.onclick = () => {
    $$("#shop-tabs .chip").forEach((x) => x.classList.toggle("sel", x === c));
    $$(".shop-sec").forEach((sec) => sec.classList.toggle("hidden", sec.id !== "sec-" + c.dataset.sec));
  }));
  $("#pet-wrap").classList.add("clickable");
  $("#pet-wrap").addEventListener("click", onPetTap);
  bindPetHold();
  petSchedule();
  $("#btn-edit-done").onclick = () => setEditing(false);
  $("#btn-storage").onclick = openStorage;
  // 簽到視窗：點旁邊空白處也可以關掉（之後到「任務」頁還能簽）
  $("#modal-checkin").addEventListener("click", (e) => { if (e.target.id === "modal-checkin") e.currentTarget.classList.remove("open"); });
  $("#btn-storage-close").onclick = () => $("#modal-storage").classList.remove("open");
  $("#btn-flip").onclick = (e) => run(e.target, async () => {
    const f = furnitureOf(state.room).find((x) => x.id === selectedId);
    if (f) await state.backend.updateFurniture(state.roomId, f.id, { flip: !f.flip });
  });
  $("#btn-store").onclick = (e) => run(e.target, async () => {
    const id = selectedId;
    if (!id) return;
    selectFurni(null);
    await state.backend.updateFurniture(state.roomId, id, { placed: false });
    toast("收進倉庫了，按「倉庫」就能再拿出來");
  });
  // 點房間空白處取消選取
  $("#room-scene").addEventListener("pointerdown", (e) => { if (editing && !e.target.classList.contains("furni")) selectFurni(null); });
  addEventListener("resize", () => { roomCentered = false; renderFurniture(); });
  bindRoomScroll();
  bindBackButton();

  $("#btn-more-pets").onclick = () => { switchView("view-shop"); $('#shop-tabs [data-sec="pets"]').click(); };
  $("#btn-timetravel").onclick = async () => {
    const h = await state.backend.timeTravel(state.roomId, 24);
    toast(`時間過了 1 天，現在距離上次餵食 ${Math.round(h.hours / 24)} 天`);
  };
}

bind();
boot();
