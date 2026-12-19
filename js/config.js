// ============================================================
//  Firebase 設定檔
//  到 Firebase 主控台 → 專案設定 → 你的應用程式 → 複製 firebaseConfig
//  把下面的內容整個換掉（README 第 4 步有圖文教學）
//
//  ※ 只要 apiKey 還是 "請貼上..."，遊戲就會以「本機試玩模式」執行，
//    資料只存在這台手機/電腦裡，不會跟好友同步。
// ============================================================
export const firebaseConfig = {
  apiKey: "請貼上你的apiKey",
  authDomain: "你的專案.firebaseapp.com",
  projectId: "你的專案",
  storageBucket: "你的專案.firebasestorage.app",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000",
};

// 照片要存在哪裡？
//  "storage"   → Firebase Storage（原生照片儲存，需要 Blaze 方案，有免費額度但要綁信用卡）
//  "firestore" → 壓縮後直接存在 Firestore 資料庫（完全免費的 Spark 方案就能用）
// 不確定的話先用 "firestore"，之後隨時可以改。
export const PHOTO_MODE = "firestore";
