// ============================================================
//  加到手機桌面
//  Android（Chrome）：直接跳出系統的安裝視窗
//  iPhone：蘋果不開放網頁自己加，所以顯示圖文教學
//  已經從桌面打開的話，按鈕（.install-entry）會自動藏起來
// ============================================================

import { ic } from "./icons.js";

const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);
const inApp = /Line\/|FBAN|FBAV|Instagram/i.test(ua); // LINE 這類 App 內建的瀏覽器加不了
const standalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

const APP_ICON = `<img src="img/icon-192.png" alt="" />`;
const STEPS = {
  ios: [
    [`<span class="ins-key">${ic("share")}</span>`, "用 Safari 打開遊戲，按「分享」。沒看到的話，先按「⋯」再找分享。"],
    [`<span class="ins-row">加入主畫面 ${ic("addbox")}</span>`, "往下滑，選「加入主畫面」。"],
    [`<span class="ins-ok">加入</span>`, "按右上角的「加入」。"],
    [APP_ICON, "桌面上就會出現寵物機，點它就能玩！"],
  ],
  android: [
    [`<span class="ins-key">${ic("dots")}</span>`, "用 Chrome 打開遊戲，按右上角的「⋮」。"],
    [`<span class="ins-row">${ic("addbox")} 加到主畫面</span>`, "選「加到主畫面」或「安裝應用程式」。"],
    [`<span class="ins-ok">安裝</span>`, "按「安裝」。"],
    [APP_ICON, "桌面上就會出現寵物機，點它就能玩！"],
  ],
};

let promptEvent = null; // Android 才有：可以直接跳安裝視窗
// 檔案一載入就要開始等，晚了會錯過
if (isAndroid) addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptEvent = e; });

// opts：toast(文字)、isGuest()、isDemo()
export function initInstall({ toast, isGuest, isDemo }) {
  const $ = (s) => document.querySelector(s);
  const entries = document.querySelectorAll(".install-entry");
  const refresh = (installed) => entries.forEach((el) => el.classList.toggle("hidden", installed || standalone()));
  refresh(false);

  addEventListener("appinstalled", () => { promptEvent = null; refresh(true); $("#modal-install").classList.remove("open"); toast("加好了！到手機桌面找找看"); });

  function showSteps(os) {
    document.querySelectorAll("#install-tabs .btn").forEach((b) => {
      b.classList.toggle("primary", b.dataset.os === os);
      b.setAttribute("aria-pressed", b.dataset.os === os);
    });
    $("#install-steps").innerHTML = STEPS[os].map(([pic, text], i) => `<li><div class="ins-pic">${pic}</div><p><b>${i + 1}.</b> ${text}</p></li>`).join("");
    $("#install-guest").classList.toggle("hidden", os !== "ios" || !isGuest());
  }

  function open() {
    if (promptEvent) {
      const e = promptEvent;
      promptEvent = null; // 一個事件只能用一次，取消的話下次改看教學
      e.prompt();
      return;
    }
    $("#install-inapp").classList.toggle("hidden", !inApp);
    $("#install-demo").classList.toggle("hidden", !isDemo());
    showSteps(isAndroid ? "android" : "ios");
    $("#modal-install").classList.add("open");
  }

  document.querySelectorAll(".btn-install").forEach((b) => { b.onclick = open; });
  document.querySelectorAll("#install-tabs .btn").forEach((b) => { b.onclick = () => showSteps(b.dataset.os); });
  $("#btn-install-close").onclick = () => $("#modal-install").classList.remove("open");
}
