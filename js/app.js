// ============================================================
//  主程式：畫面切換、按鈕事件、把資料畫到畫面上
// ============================================================
import { firebaseConfig, PHOTO_MODE } from "./config.js";
import { drawSprite } from "./sprites.js";
import {
  xpToNext, stageOf, healthOf, missionsFor, todayKey, timeAgo, REVIVE_COST, MISSION_COINS,
  furnitureOf, clampPos as clampPosLocal,
} from "./game.js";
import { FURNITURE, FURNI_BY_ID, furniSize, drawFurniture } from "./furniture.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

// localStorage 有時候會被瀏覽器禁用，包起來比較安全
function store(key, val) {
  try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch { return null; }
}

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
  posts: [], missionDone: [], unsub: [], pendingPhoto: null, pendingMission: "",
  commentUnsub: new Map(), lastSeenPost: Number(store("pp_lastSeen") || 0),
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
  }
  const demo = state.backend.mode === "local";
  $("#demo-hint").classList.toggle("hidden", !demo);
  $("#demo-tools").classList.toggle("hidden", !demo);
  $("#mode-text").textContent = demo ? "本機試玩模式（資料只存在這台裝置）" : "已連線 Firebase ✓";
  if (demo) { $("#btn-google").classList.add("hidden"); $("#btn-guest").textContent = "開始試玩"; $("#guest-hint").classList.add("hidden"); }
  if (/Line\/|FBAN|FBAV|Instagram/i.test(navigator.userAgent)) $("#inapp-warning").classList.remove("hidden");

  const joinCode = new URLSearchParams(location.search).get("join");
  if (joinCode) $("#setup-code").value = joinCode.toUpperCase();

  drawSprite($("#login-pet"), "egg");
  state.backend.onAuth(onAuthChanged);
  setInterval(() => { if (state.room) { renderPet(); renderMissions(); } refreshTimes(); }, 60 * 1000);
}

async function onAuthChanged(user) {
  cleanup();
  state.user = user;
  if (!user) return show("screen-login");
  show("screen-loading");
  try {
    state.profile = (await state.backend.getProfile()) || {};
    if (!state.profile.name) state.profile.name = user.name || "玩家" + user.uid.slice(0, 4);
    $("#setup-name").value = state.profile.name;
    if (state.profile.roomId) enterRoom(state.profile.roomId);
    else show("screen-setup");
  } catch (e) { toastErr(e); show("screen-setup"); }
}

function cleanup() {
  state.unsub.forEach((f) => f && f());
  state.unsub = [];
  state.commentUnsub.forEach((f) => f());
  state.commentUnsub.clear();
  state.room = null; state.roomId = null; state.posts = [];
  $("#feed-list").innerHTML = "";
  postEls.clear();
  setEditing(false);
  $("#furni-layer").innerHTML = "";
  furniEls.clear();
}

function show(id) {
  $$(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
}

// ---------------- 房間 ----------------
function enterRoom(roomId) {
  cleanup();
  state.roomId = roomId;
  show("screen-loading");
  const onErr = (e) => { toastErr(e); };
  state.unsub.push(state.backend.watchRoom(roomId, (room) => {
    if (!room || !room.members.includes(state.user.uid)) {
      // 房間不見了或被移出
      state.backend.saveProfile({ roomId: null }).catch(() => {});
      cleanup();
      toast("找不到房間，請重新建立或加入");
      return show("screen-setup");
    }
    const prev = state.room;
    state.room = room;
    if (!$("#screen-main").classList.contains("active")) show("screen-main");
    renderRoom(prev);
  }, (e) => { onErr(e); show("screen-setup"); }));
  state.unsub.push(state.backend.watchPosts(roomId, (posts) => { state.posts = posts; renderFeed(); }, onErr));
  loadMissionDone();
}

async function loadMissionDone() {
  try { state.missionDone = await state.backend.getMissionDone(state.roomId); } catch { state.missionDone = []; }
  renderMissions();
}

function renderRoom(prev) {
  const r = state.room;
  $("#top-name").textContent = r.petName;
  $("#top-lv").textContent = "Lv." + r.level;
  $("#top-coins").textContent = r.coins;
  renderPet();
  renderMembers();
  renderFurniture();
  renderShop();
  if (document.activeElement !== $("#set-pet")) $("#set-pet").value = r.petName;
  $("#set-name").value = state.profile.name;
  $("#room-code").textContent = r.id;
  // 好友餵食時也播放一下吃東西動畫
  if (prev && r.lastFedAt !== prev.lastFedAt && r.lastFedBy !== state.user.uid) {
    playEat(`${r.memberInfo[r.lastFedBy]?.name || "好友"} 餵了我！`);
  }
}

function renderPet() {
  const r = state.room;
  const health = healthOf(r);
  const stage = stageOf(r.level);
  const dead = health.id === "dead", weak = health.id === "weak";
  const cv = $("#pet-canvas");
  drawSprite(cv, dead ? "dead" : stage.id, { weak });
  cv.classList.toggle("bob", !dead && !weak && !cv.classList.contains("eat"));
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
  $("#btn-revive").textContent = `✨ 花 ${REVIVE_COST} 金幣復活（目前 ${r.coins}）`;
  $("#feed-hint").textContent = dead
    ? "超過 7 天沒人餵…集滿金幣就能讓牠復活"
    : `每張照片 +10 經驗值，完成每日任務再 +5 經驗值、+${MISSION_COINS} 金幣`;

  const hour = new Date().getHours();
  $("#room-scene").classList.toggle("night", hour < 6 || hour >= 18);
  if (!cv.classList.contains("eat")) $("#pet-bubble").textContent = bubbleText(health, stage);
}

function bubbleText(health, stage) {
  if (health.id === "dead") return "R.I.P.";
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
    const posts = state.posts.filter((p) => p.uid === uid).length;
    const small = document.createElement("small");
    small.textContent = `餵了 ${posts} 次`;
    li.append(name, small);
    list.append(li);
  });
  $("#member-count").textContent = `${r.members.length} / 6`;
}

function avatar(uid, name) {
  const el = document.createElement("div");
  el.className = "avatar";
  const colors = ["#ff8fb1", "#ffd84d", "#7cdc8c", "#6fc3ff", "#c79bff", "#ffab6b"];
  let h = 0; for (const c of uid) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  el.style.background = colors[h % colors.length];
  el.textContent = (name || "?").slice(0, 1);
  return el;
}

// ---------------- 餵食 ----------------
function openCamera(missionId = "") {
  if (!state.room) return;
  if (healthOf(state.room).id === "dead") return toast("寵物變成墓碑了，要先復活");
  state.pendingMission = missionId;
  $("#photo-input").value = "";
  $("#photo-input").click();
}

async function onPhotoChosen(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("請選擇圖片檔");
  try {
    const maxSide = state.backend.mode === "local" ? 600 : PHOTO_MODE === "storage" ? 1280 : 900;
    state.pendingPhoto = await compressImage(file, maxSide);
  } catch (e) { return toast("這張照片讀不到，換一張試試"); }
  $("#feed-preview").src = state.pendingPhoto.dataUrl;
  $("#feed-caption").value = "";
  renderMissionChips();
  $("#modal-feed").classList.add("open");
}

function renderMissionChips() {
  const box = $("#feed-missions");
  box.innerHTML = "";
  const opts = [{ id: "", icon: "🍽️", text: "一般餵食" }, ...missionsFor(state.roomId, todayKey())];
  opts.forEach((m) => {
    const b = document.createElement("button");
    b.className = "chip" + (m.id === state.pendingMission ? " sel" : "");
    b.textContent = `${m.icon} ${m.text}`;
    if (m.id && state.missionDone.includes(m.id)) { b.disabled = true; b.title = "今天已完成"; }
    b.onclick = () => { state.pendingMission = m.id; renderMissionChips(); };
    box.append(b);
  });
}

async function doFeed() {
  const btn = $("#btn-feed-go");
  btn.disabled = true; btn.textContent = "上傳中…";
  try {
    const { blob, dataUrl } = state.pendingPhoto;
    const missionId = state.pendingMission;
    const result = await state.backend.feed(state.roomId, {
      blob, dataUrl, caption: $("#feed-caption").value.trim(), missionId, myName: state.profile.name,
    });
    $("#modal-feed").classList.remove("open");
    switchView("view-pet");
    playEat("好好吃！", result);
    if (result.coins) { state.missionDone = [...state.missionDone, missionId]; renderMissions(); }
    if (result.leveledUp) setTimeout(() => showLevelUp(result), 1300);
  } catch (e) { toastErr(e); }
  finally { btn.disabled = false; btn.textContent = "餵食！"; }
}

function playEat(text, result) {
  const cv = $("#pet-canvas");
  cv.classList.remove("bob", "eat"); void cv.offsetWidth; cv.classList.add("eat");
  $("#pet-bubble").textContent = text;
  setTimeout(() => { cv.classList.remove("eat"); renderPet(); }, 1100);
  const fx = $("#fx-layer");
  const items = result ? [`+${result.gained} XP`, ...(result.coins ? [`+${result.coins} 🪙`] : []), "♥"] : ["♥", "♥"];
  items.forEach((t, i) => {
    const s = document.createElement("div");
    s.className = "float";
    s.textContent = t;
    s.style.left = 40 + (i % 2 ? 18 : -12) + Math.random() * 10 + "%";
    s.style.top = 140 + i * 22 + "px";
    s.style.animationDelay = i * 0.15 + "s";
    fx.append(s);
    setTimeout(() => s.remove(), 1800);
  });
}

function showLevelUp(result) {
  drawSprite($("#lv-canvas"), result.stage.id);
  $("#lv-title").textContent = result.evolved ? "✨ 進化了！✨" : "⬆ 升級了！";
  $("#lv-text").textContent = result.evolved
    ? `${state.room.petName} 長成「${result.stage.name}」了！（Lv.${result.level}）`
    : `${state.room.petName} 升到 Lv.${result.level} 了！`;
  $("#modal-level").classList.add("open");
}

// 把照片縮小壓縮成 JPEG，省流量也省空間
function compressImage(file, maxSide) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      let q = 0.8, dataUrl;
      do { dataUrl = c.toDataURL("image/jpeg", q); q -= 0.1; } while (dataUrl.length > 700000 && q > 0.3);
      c.toBlob((blob) => resolve({ blob, dataUrl }), "image/jpeg", q + 0.1);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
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
}

function markFeedSeen() {
  state.lastSeenPost = state.posts[0]?.createdAt || state.lastSeenPost;
  store("pp_lastSeen", state.lastSeenPost);
  $("#feed-dot").classList.add("hidden");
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
      <button class="act like">♡ <span>0</span></button>
      <button class="act cmt">💬 <span>0</span></button>
      ${p.uid === state.user.uid ? '<button class="act del">🗑</button>' : ""}
    </div>
    <div class="comments hidden">
      <div class="comment-list"></div>
      <form class="comment-form"><input maxlength="100" placeholder="留言…" /><button class="btn primary">送出</button></form>
    </div>`;
  el.querySelector(".post-head").prepend(avatar(p.uid, p.name));
  el.querySelector(".post-meta b").textContent = p.name;
  if (mission) {
    const tag = document.createElement("span");
    tag.className = "tag"; tag.textContent = `${mission.icon} ${mission.text}`;
    el.querySelector(".post-meta").append(tag);
  }
  const cap = el.querySelector(".post-cap");
  if (p.caption) cap.textContent = p.caption; else cap.remove();
  state.backend.getImage(state.roomId, p).then((src) => { el.querySelector(".post-img").src = src; }).catch(() => {});

  el.querySelector(".like").onclick = (e) => {
    const cur = state.posts.find((x) => x.id === p.id);
    state.backend.toggleLike(state.roomId, cur).catch(toastErr);
    e.currentTarget.classList.remove("heart-pop"); void e.currentTarget.offsetWidth; e.currentTarget.classList.add("heart-pop");
  };
  el.querySelector(".post-img").ondblclick = () => {
    const cur = state.posts.find((x) => x.id === p.id);
    if (!cur.likes?.includes(state.user.uid)) state.backend.toggleLike(state.roomId, cur).catch(toastErr);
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
    try { await state.backend.addComment(state.roomId, p.id, text, state.profile.name); }
    catch (err) { input.value = text; toastErr(err); }
  };
  refreshTimes(el);
  return el;
}

function updatePost(el, p) {
  const liked = (p.likes || []).includes(state.user.uid);
  const like = el.querySelector(".like");
  like.classList.toggle("liked", liked);
  like.firstChild.textContent = liked ? "♥ " : "♡ ";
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
function renderMissions() {
  if (!state.roomId) return;
  const list = $("#mission-list");
  list.innerHTML = "";
  const missions = missionsFor(state.roomId, todayKey());
  let left = 0;
  missions.forEach((m) => {
    const done = state.missionDone.includes(m.id);
    if (!done) left++;
    const el = document.createElement("div");
    el.className = "panel mission" + (done ? " done" : "");
    el.innerHTML = `<div class="icon">${m.icon}</div>
      <div class="info"><b></b><br><small>+${MISSION_COINS} 🪙　+5 XP</small></div>`;
    el.querySelector("b").textContent = m.text;
    if (done) {
      const c = document.createElement("span"); c.className = "check"; c.textContent = "✔ 完成"; el.append(c);
    } else {
      const b = document.createElement("button"); b.className = "btn primary"; b.textContent = "去拍照";
      b.onclick = () => openCamera(m.id);
      el.append(b);
    }
    list.append(el);
  });
  const badge = $("#mission-badge");
  badge.textContent = left;
  badge.classList.toggle("hidden", left === 0);
  const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
  const mins = Math.ceil((mid - now) / 60000);
  $("#mission-reset").textContent = `${todayKey()}・還有 ${Math.floor(mins / 60)} 小時 ${mins % 60} 分鐘換新任務（每人各自完成）`;
  // 跨日了就重新讀取完成紀錄
  if (state.missionDay && state.missionDay !== todayKey()) { state.missionDay = todayKey(); loadMissionDone(); }
  state.missionDay = todayKey();
}


// ---------------- 房間家具 ----------------
const furniEls = new Map();
let editing = false, selectedId = null, drag = null;

// 依房間寬度決定 1 個像素格 = 幾 px（寵物和家具用同一個比例）
function pixelUnit() {
  const w = $("#room-scene").clientWidth || 390;
  return Math.max(5, Math.min(8, Math.floor(w / 56)));
}

function renderFurniture() {
  if (!state.room) return;
  const u = pixelUnit();
  $("#room-scene").style.setProperty("--u", u + "px");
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
  $("#edit-bar").classList.toggle("hidden", !on);
  if (!on) selectFurni(null);
  else if (!furnitureOf(state.room || {}).some((f) => f.placed)) $("#edit-hint").textContent = "房間還沒有家具，去商店逛逛吧！";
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
  if (!editing) return;
  e.preventDefault();
  const el = e.currentTarget;
  const id = el.dataset.id;
  const f = furnitureOf(state.room).find((x) => x.id === id);
  if (!f) return;
  selectFurni(id);
  const rect = $("#room-scene").getBoundingClientRect();
  drag = { id, el, type: f.type, rect, startX: e.clientX, startY: e.clientY, x0: f.x, y0: f.y, x: f.x, y: f.y, moved: false };
  el.setPointerCapture(e.pointerId);
  el.classList.add("dragging");
  el.onpointermove = (ev) => {
    const dx = ((ev.clientX - drag.startX) / drag.rect.width) * 100;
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
    try { await state.backend.updateFurniture(state.roomId, d.id, { x: d.x, y: d.y }); }
    catch (err) { toastErr(err); renderFurniture(); }
  };
}

async function buyFurni(type, btn) {
  const f = FURNI_BY_ID[type];
  if (state.room.coins < f.price) return toast(`金幣不夠，還差 ${f.price - state.room.coins} 金幣`);
  if (!(await ask(`要花 ${f.price} 金幣買「${f.name}」嗎？`, "買！"))) return;
  btn.disabled = true;
  try {
    const item = await state.backend.buyFurniture(state.roomId, type);
    switchView("view-pet");
    setEditing(true);
    renderFurniture();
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
  const grid = $("#shop-grid");
  if (!grid.children.length) {
    FURNITURE.forEach((f) => {
      const card = document.createElement("div");
      card.className = "shop-item";
      card.dataset.type = f.id;
      card.innerHTML = `<div class="shop-thumb"></div><b></b><div class="price">🪙 ${f.price}</div><div class="owned"></div><button class="btn primary">購買</button>`;
      const cv = document.createElement("canvas");
      drawFurniture(cv, f.id);
      const { w, h } = furniSize(f.id);
      const scale = Math.max(1, Math.floor(Math.min(120 / w, 80 / h)));
      cv.style.width = w * scale + "px"; cv.style.height = h * scale + "px";
      card.querySelector(".shop-thumb").append(cv);
      card.querySelector("b").textContent = f.name;
      const btn = card.querySelector(".btn");
      btn.onclick = () => buyFurni(f.id, btn);
      grid.append(card);
    });
  }
  grid.querySelectorAll(".shop-item").forEach((card) => {
    const f = FURNI_BY_ID[card.dataset.type];
    const n = owned[f.id] || 0;
    card.querySelector(".owned").textContent = n ? `已擁有 ${n} 個` : "";
    const btn = card.querySelector(".btn");
    btn.classList.toggle("primary", room.coins >= f.price);
    btn.textContent = room.coins >= f.price ? "購買" : `還差 ${f.price - room.coins}`;
  });

  const list = $("#storage-list");
  list.innerHTML = "";
  const stored = furnitureOf(room).filter((f) => !f.placed && FURNI_BY_ID[f.type]);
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
      await state.backend.updateFurniture(state.roomId, f.id, { placed: true });
      switchView("view-pet"); setEditing(true); selectFurni(f.id);
    });
    row.append(cv, name, btn);
    list.append(row);
  });
}

// ---------------- 分頁 ----------------
function switchView(id) {
  if (id !== "view-pet") setEditing(false);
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

// ---------------- 按鈕綁定 ----------------
function bind() {
  $("#btn-google").onclick = (e) => run(e.target, () => state.backend.signInGoogle());
  $("#btn-guest").onclick = (e) => run(e.target, () => state.backend.signInGuest());
  $$("[data-action=logout]").forEach((b) => (b.onclick = () => run(b, () => state.backend.signOut())));

  const myName = () => {
    const n = $("#setup-name").value.trim();
    if (!n) throw new Error("請先輸入你的暱稱");
    state.profile.name = n;
    return n;
  };
  $("#btn-create").onclick = (e) => run(e.target, async () => {
    const name = myName();
    const pet = $("#setup-pet").value.trim();
    if (!pet) throw new Error("幫寵物取個名字吧");
    enterRoom(await state.backend.createRoom(pet, name));
  });
  $("#btn-join").onclick = (e) => run(e.target, async () => {
    const name = myName();
    const code = $("#setup-code").value.trim().toUpperCase();
    if (code.length !== 6) throw new Error("房間代碼是 6 碼喔");
    enterRoom(await state.backend.joinRoom(code, name));
    history.replaceState(null, "", location.pathname);
  });

  $$(".tab").forEach((t) => (t.onclick = () => switchView(t.dataset.view)));
  $("#btn-feed").onclick = () => openCamera("");
  $("#photo-input").onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; onPhotoChosen(f); };
  $("#btn-feed-cancel").onclick = () => $("#modal-feed").classList.remove("open");
  $("#btn-feed-go").onclick = doFeed;
  $("#btn-lv-ok").onclick = () => $("#modal-level").classList.remove("open");
  $("#btn-revive").onclick = (e) => run(e.target, async () => {
    if (state.room.coins < REVIVE_COST) throw new Error(`金幣不夠，需要 ${REVIVE_COST} 金幣（完成每日任務可以賺）`);
    if (!(await ask(`要花 ${REVIVE_COST} 金幣讓 ${state.room.petName} 復活嗎？（等級保留，經驗值歸零）`, "復活！"))) return;
    await state.backend.revive(state.roomId);
    toast(`${state.room.petName} 復活了！`);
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
    if (navigator.share) navigator.share({ title: "像素寵物屋", text, url }).catch((e) => { if (e.name !== "AbortError") copy(); });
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
    await state.backend.setMyName(state.roomId, n);
    toast("暱稱已更新");
  });
  $("#btn-leave").onclick = (e) => run(e.target, async () => {
    if (!(await ask("確定要離開這個房間嗎？之後可以用代碼再加回來。", "離開"))) return;
    const id = state.roomId;
    cleanup();
    await state.backend.leaveRoom(id);
    show("screen-setup");
  });
  $("#btn-edit").onclick = () => setEditing(true);
  $("#btn-edit-done").onclick = () => setEditing(false);
  $("#btn-flip").onclick = (e) => run(e.target, async () => {
    const f = furnitureOf(state.room).find((x) => x.id === selectedId);
    if (f) await state.backend.updateFurniture(state.roomId, f.id, { flip: !f.flip });
  });
  $("#btn-store").onclick = (e) => run(e.target, async () => {
    const id = selectedId;
    if (!id) return;
    selectFurni(null);
    await state.backend.updateFurniture(state.roomId, id, { placed: false });
    toast("收進倉庫了，可以到商店頁再擺出來");
  });
  // 點房間空白處取消選取
  $("#room-scene").addEventListener("pointerdown", (e) => { if (editing && !e.target.classList.contains("furni")) selectFurni(null); });
  addEventListener("resize", () => renderFurniture());

  $("#btn-timetravel").onclick = async () => {
    const h = await state.backend.timeTravel(state.roomId, 24);
    toast(`時間過了 1 天，現在距離上次餵食 ${Math.round(h.hours / 24)} 天`);
  };
}

bind();
boot();
