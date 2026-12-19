# 🐣 像素寵物屋：跟好友一起拍照養寵物

跟 2～5 位好友共養一隻像素寵物。每個人上傳照片就能餵牠，牠會從蛋長成幼年再長成成年。太久沒人餵牠會變虛弱，再久就變成墓碑了。

這是**最小可玩版本**，目前有：

- 🐾 **寵物**：拍照餵食，累積經驗值升級。外型會從蛋（Lv.1）變成幼年（Lv.3），再變成成年（Lv.6）
- 💀 **照顧狀態**：3 天沒人餵會變虛弱，7 天沒人餵會變成墓碑，要花 50 金幣才能復活
- 📋 **每日任務**：每天 3 個拍照任務，每完成一個，全房間 +10 金幣
- 📷 **動態牆**：所有人的照片按時間排序，可以按愛心（照片點兩下也可以）和留言
- 👥 **好友房間**：用 6 碼房間代碼或邀請連結加入，最多 6 人
- 🛋️ **房間與家具商店**：用金幣買家具（12 種），在房間裡拖曳擺放、左右翻轉、收進倉庫
- 🔄 **即時同步**：好友一餵食、一搬家具，你的畫面馬上會跟著變

---

## 📁 檔案說明

```
pixel-pet-pals/
├── index.html              ← 網頁本體（所有畫面）
├── css/style.css           ← 像素風樣式
├── js/
│   ├── config.js           ← ⭐ 你要修改的：Firebase 設定
│   ├── game.js             ← 遊戲數值（經驗值、金幣、天數），想調整平衡改這裡
│   ├── sprites.js          ← 寵物像素圖（用文字畫的，可以直接改造型）
│   ├── furniture.js        ← 家具目錄：名字、價格、像素圖
│   ├── app.js              ← 畫面邏輯
│   ├── backend-firebase.js ← Firebase 連線
│   └── backend-local.js    ← 本機試玩模式（還沒設定 Firebase 時使用）
├── firestore.rules         ← 資料庫安全規則（要貼到 Firebase）
└── storage.rules           ← 照片儲存安全規則（選用）
```

> 💡 **還沒設定 Firebase 也能先玩！** `config.js` 裡的 apiKey 還是預設文字時，遊戲會自動進入「本機試玩模式」，資料只存在你的瀏覽器。到「好友」分頁還有「時間快轉」按鈕，可以測試寵物變虛弱和變成墓碑的樣子。

---

## 🚀 一步一步設定教學

整個過程大約 20～30 分鐘，**完全免費**，不用綁信用卡。

### 第 1 步：先把網站放上 GitHub Pages

先上線，等一下 Firebase 才知道要允許哪個網址。

1. 到 <https://github.com> 登入，點右上角「**＋**」→「**New repository**」
2. Repository name 填 `pixel-pet`（名字隨你取），選 **Public**，按「**Create repository**」
3. 在新的 repo 頁面點「**uploading an existing file**」，把這個資料夾裡**所有檔案和資料夾**拖進去（要保留 `css/`、`js/` 資料夾結構），按「**Commit changes**」
4. 到 repo 的「**Settings**」→ 左邊選單「**Pages**」
5. Source 選「**Deploy from a branch**」，Branch 選「**main**」、資料夾選「**/ (root)**」，按「**Save**」
6. 等 1～2 分鐘重新整理，上方會出現網址，例如：
   `https://你的帳號.github.io/pixel-pet/`

打開這個網址，應該會看到遊戲（本機試玩模式）。

> ⚠️ 不能直接在電腦上雙擊 `index.html` 打開，瀏覽器會擋掉。要在電腦上測試的話，在資料夾裡執行 `python3 -m http.server`，然後打開 <http://localhost:8000>，或使用 VS Code 的「Live Server」擴充套件。

### 第 2 步：建立 Firebase 專案

1. 到 <https://console.firebase.google.com> 用 Google 帳號登入
2. 點「**建立專案**」（Create a project）
3. 專案名稱填 `pixel-pet`，按繼續
4. 問你要不要啟用 Google Analytics：**關掉**（用不到），按「建立專案」
5. 等它跑完，按「繼續」

### 第 3 步：註冊網頁應用程式，取得設定碼

1. 在專案首頁中間找到「**</>**」圖示（網頁），點下去
2. 應用程式暱稱填 `pixel-pet-web`。**不要**勾選 Firebase Hosting，按「**註冊應用程式**」
3. 畫面會出現一段程式碼，找到這一段：
   ```js
   const firebaseConfig = {
     apiKey: "AIzaSy......",
     authDomain: "pixel-pet-xxxxx.firebaseapp.com",
     projectId: "pixel-pet-xxxxx",
     storageBucket: "pixel-pet-xxxxx.firebasestorage.app",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcdef..."
   };
   ```
4. 打開 `js/config.js`，把裡面的 `firebaseConfig = { ... }` **整段換成你的**
5. 按「前往主控台」

> 🔒 apiKey 放在公開網頁上是正常的，Firebase 設計上就是這樣用。真正保護資料的是第 6 步的「安全規則」。

忘記設定碼的話，可以到 ⚙️ **專案設定** → **一般** → 往下捲到「你的應用程式」找回來。

### 第 4 步：開啟登入功能

1. 左邊選單：**建構（Build）** → **Authentication** → 按「**開始使用**」
2. 選「**登入方式（Sign-in method）**」分頁
3. 點「**Google**」→ 右上角開關打開 → 「專案的公開名稱」隨意填，「專案支援電子郵件」選你的信箱 → **儲存**
4. 再按「**新增供應商**」→ 選「**匿名（Anonymous）**」→ 打開 → **儲存**（這是給「訪客快速開始」按鈕用的）
5. 切到「**設定（Settings）**」分頁 → 「**授權網域（Authorized domains）**」→ 按「**新增網域**」
6. 輸入 `你的帳號.github.io`（**不用**加 `https://`，也**不用**加 `/pixel-pet`）→ 新增

### 第 5 步：建立 Firestore 資料庫

1. 左邊選單：**建構** → **Firestore Database** → 「**建立資料庫**」
2. 版本選 **Standard**（如果有問的話）
3. 位置選 `asia-east1 (Taiwan)`（離台灣最近，比較快）。**位置建立後就不能改了。**
4. 選「**以正式版模式啟動（Start in production mode）**」→ 建立

### 第 6 步：貼上資料庫安全規則

1. 在 Firestore Database 頁面切到「**規則（Rules）**」分頁
2. 把編輯器裡原本的內容**全部刪掉**
3. 打開這個專案的 `firestore.rules`，**整份複製貼上**
4. 按「**發布（Publish）**」

這些規則確保只有房間成員才能看到房間裡的照片和留言，而且一個房間最多 6 人。

### 第 7 步：把改好的 config.js 上傳到 GitHub

1. 到你的 GitHub repo → 點進 `js` 資料夾 → 點 `config.js` → 右上角鉛筆圖示 ✏️
2. 把內容換成你改好的版本 → **Commit changes**
3. 等 1～2 分鐘，重新整理你的遊戲網址（手機上可能要清快取）

如果「好友」分頁最下面寫「**已連線 Firebase ✓**」，就代表設定成功了 🎉

### 第 8 步：邀請好友

1. 登入後，幫寵物取名，按「建立房間」
2. 到「**好友**」分頁，按「**分享邀請連結**」傳到 LINE 群組
3. 好友點連結、登入、輸入暱稱，按「加入」就完成了（代碼會自動帶入）

> 📱 在 LINE 裡點連結時，邀請連結有加上 `openExternalBrowser=1`，會自動用手機的瀏覽器打開，因為 Google 登入在 LINE 內建瀏覽器裡會被擋掉。如果還是被擋，可以改用「訪客快速開始」。

---

## 📸 照片存在哪裡？（PHOTO_MODE）

`js/config.js` 最下面有一個設定：

| 設定 | 說明 | 費用 |
|---|---|---|
| `"firestore"`（預設） | 照片壓縮成約 900px 後直接存進 Firestore 資料庫 | **免費**（Spark 方案，1GB 大約可以放 5000～8000 張照片） |
| `"storage"` | 存到 Firebase Storage（專門放檔案的地方，畫質較高，1280px） | 要升級成 **Blaze 方案**（要綁信用卡，但每月有免費額度，小團體幾乎不會被收費） |

Google 從 2024 年底開始，新專案要用 Firebase Storage 就必須升級 Blaze 方案，所以預設改用免費的 `"firestore"` 模式。好友不多的話，這個模式就很夠用了。

### 想改用 Firebase Storage 的話

1. Firebase 主控台左下角「**升級**」→ 選 **Blaze**，綁定付款帳戶。建議順便到 Google Cloud 設定「**預算快訊**」，例如每月 1 美元就寄信通知
2. 左邊選單：**建構** → **Storage** → 「開始使用」→ 位置選 `ASIA-EAST1` → 以正式版模式啟動
3. 到 Storage 的「**規則**」分頁，貼上 `storage.rules` 的全部內容 → 發布。如果它問你要不要允許 Storage 讀取 Firestore，按「**允許**」
4. 把 `config.js` 改成 `export const PHOTO_MODE = "storage";`

切換後，舊照片還是會正常顯示，新照片會存到 Storage。

---

## 🎮 調整遊戲數值

全部集中在 `js/game.js` 最上面：

```js
export const FEED_XP = 10;        // 每張照片的經驗值
export const MISSION_COINS = 10;  // 完成任務的金幣
export const REVIVE_COST = 50;    // 復活費用
export const WEAK_AFTER_H = 72;   // 幾小時沒餵會虛弱
export const DEAD_AFTER_H = 168;  // 幾小時沒餵會變墓碑
```

- **升級所需經驗值**：改 `xpToNext()`
- **進化等級**：改 `STAGES`
- **任務題目**：在 `MISSION_POOL` 裡加減

寵物造型在 `js/sprites.js`，每個字母代表一種顏色，直接改字元畫就能換造型。

### 新增家具

打開 `js/furniture.js`，在 `FURNITURE` 清單裡照格式多加一筆：

```js
{ id: "cactus", name: "仙人掌", price: 25, layer: "floor", rows: [
  "..KK..",
  ".KLLK.",
  "KLLLLK",
  ".KLLK.",
  ".KTTK.",
  ".KKKK.",
]},
```

- `id`：英文代號，**不能跟別的重複，上線後也不要改**（房間裡存的是這個代號）
- `layer`：`"wall"` 掛在牆上、`"floor"` 放地上、`"rug"` 鋪在最底層
- `rows`：每一行字數要一樣長，字母對應的顏色在最上面的 `FURNI_PALETTE`，`.` 是透明

存檔、上傳 GitHub 之後，商店就會出現新家具。

---

## ❓ 常見問題

| 畫面上的訊息 | 解決方法 |
|---|---|
| 這個網址還沒加到 Firebase「授權網域」 | 回到第 4 步的第 5～6 點，加入 `你的帳號.github.io` |
| 權限不足：請確認 Firestore 規則… | 第 6 步的規則沒有貼上，或者沒有按「發布」 |
| Firebase 還沒啟用這種登入方式 | 第 4 步沒有打開 Google 或匿名登入 |
| 登入視窗被瀏覽器擋住了 | 允許這個網站跳出視窗，或改用「訪客快速開始」 |
| 一直顯示「本機試玩模式」 | `config.js` 還沒更新到 GitHub，或手機還在用舊的快取（重新整理或清快取） |
| 找不到這個房間代碼 | 確認代碼的 6 個字元都正確。代碼不會用到 0/O、1/I 這些容易看錯的字 |

**訪客帳號要注意**：訪客帳號只存在那支手機的瀏覽器裡，清除瀏覽資料或換手機後就回不去了，只能重新用房間代碼加入（會變成一個新成員）。長期玩建議用 Google 登入。

---

## 🛋️ 房間怎麼布置

1. 到「**商店**」分頁買家具（金幣是全房間共用的）
2. 買完會自動回到房間，進入「**擺放模式**」，直接用手指拖曳家具
3. 點選家具之後可以「**↔ 翻轉**」或「**📦 收起來**」，收起來的家具會放到商店頁下方的「**倉庫**」
4. 布置好了按「**完成**」。平常也可以按房間右上角的「**🛠 擺放**」重新布置

牆上的東西（掛畫、時鐘、燈串）只能掛在牆上，地上的東西只能放在地板上。越靠近畫面下方的家具會擋在寵物前面。

> 家具資料存在房間資料裡，**不用改 Firebase 規則**。如果你是從上一版更新的，只要把新的檔案上傳到 GitHub 就好。

---

## 🗺️ 下一步可以做的

- [ ] 更多進化分支（依照照片類型長成不同樣子）
- [ ] 推播通知（「麻糬肚子餓了！」）
- [ ] 限定家具、季節活動（例如聖誕樹）
- [ ] 寵物會走到家具旁邊互動（坐懶骨頭、睡床）
