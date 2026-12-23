![健好就瘦](docs/icons/logo.svg)

**你練瘦，牠練壯。** 記下每一組訓練，松鼠的那個部位就會長大；背景有幾隻小松鼠，就代表中大重訓室現在有幾個人。

手機和電腦都能用的網頁 app（PWA），不用自己的伺服器、不用安裝套件、不用打包。

## 第一次上線

1. 在 GitHub 開一個 **public** repo（例如 `ncu-gym`），把這個資料夾推上去。
2. repo 的 Settings → Pages → Branch 選 `main`、資料夾選 `/docs`。網址會是 `https://你的帳號.github.io/ncu-gym/`。
3. Actions → 「收集重訓室人數」→ Run workflow。之後每天會自動收，資料在 `data` 分支。
4. 手機打開網址，加到主畫面。

## 開通好友圈

好友、組隊、現場回報需要資料庫，用 Google 的 Firebase 免費方案（不用信用卡）。做一次就好：

1. 到 <https://console.firebase.google.com>，用自己的 Gmail 登入 → 建立專案 → 名稱填 `ncu-gym` → Gemini 和 Google Analytics 都關掉 → Create project。
2. **登入**：左邊選單 Security → Authentication → Get started → Sign-in method 分頁 → Google → 打開 Enable，公開名稱填「健好就瘦」、選支援信箱 → Save。
3. **允許你的網址**：同一頁的 Settings 分頁 → Authorized domains → Add domain → `mingwei174.github.io`。
4. **資料庫**：左邊選單 Databases & Storage → Firestore → Create database → Standard → Database ID 保持 `(default)` → 位置選 `asia-east1`（台灣，之後不能改）→ production mode（正式版）→ Create。不要選 test mode，那會讓任何人都能讀寫。
5. **安全規則**：Firestore 的 Rules 分頁 → 全部刪掉，貼上 [`firestore.rules`](firestore.rules) 的內容 → Publish。最多等 10 分鐘完全生效。
6. **拿設定**：左上角 Project Overview → 網頁圖示 `</>` → 隨便取暱稱，不要勾 Firebase Hosting → Register app，畫面上會有一段 `const firebaseConfig = { … }`。
7. 打開 `docs/js/config.js`，把 `null` 換成那個 `{ … }`，像下面這樣，存檔後先跑一次 `node --test` 確認沒貼錯，再 commit、push：

   ```js
   export const FIREBASE = {
     apiKey: "AIza……",
     authDomain: "你的專案.firebaseapp.com",
     projectId: "你的專案",
     // 其餘幾行照貼
   };
   ```

設定裡的 `apiKey` 是公開的識別碼，不是密碼，[官方說可以放進程式碼](https://firebase.google.com/docs/projects/api-keys)，所以 GitHub 或 Google 寄信提醒時不用緊張。真正保護資料的是第 5 步的規則，那步不能跳過。

## 本機看畫面、跑測試

```
python -m http.server 8000 -d docs     # 打開 http://localhost:8000
node --test                            # 經驗值、課表、空堂、預測、備份、安全規則
python collect.py --test               # 收集器和行事曆
```

## 檔案

| 檔案 | 做什麼 |
|---|---|
| `docs/js/data.js` | 動作庫、器材、課表骨架、節次、食物。**想加動作或改課表改這裡** |
| `docs/js/core.js` | 所有計算：經驗值、魔王、任務、課表、停滯、空堂、人潮預測、蛋白質、好友名片、備份 |
| `docs/js/sprite.js` | 用程式畫的像素角色、健身房、魔王 |
| `docs/js/app.js`、`ui.js`、`docs/style.css` | 畫面 |
| `docs/js/social.js`、`config.js` | 登入、好友、隊伍、現場回報；Firebase 設定 |
| `firestore.rules` | 誰能讀寫什麼。**改了要重新貼到 Firebase 發布** |
| `test/rules.mjs` | 小型規則檢查器，讓 `node --test` 不用裝模擬器也能測上面那個檔 |
| `collect.py` | 抓即時人數、算平常曲線，寫成 `crowd.json` |
| `calendar.csv` | 考試週、寒暑假、放假、閉館日，照學校行事曆。同一天有兩種時，寫在上面的優先。**每學期要更新** |
| `.github/workflows/collect.yml` | 開館時間每 5 分鐘跑一次收集器 |
| `logo/` | Logo 原始檔、1024 圖示、兩個備選 |

## 資料怎麼流

- **訓練紀錄、InBody、飲食、課表**只存在自己手機的瀏覽器（localStorage），不會上傳。換手機用「設定 → 匯出備份」。
- **好友圈**只上傳 `core.js` 的 `card()` 算出來的名片：名字、等級、松鼠的樣子、這週練幾天、最近一次練什麼。沒有體重、InBody、重量、飲食。
- **即時人數**由瀏覽器直接讀[體育室公開的試算表](https://pe.ncu.edu.tw/about/66.html)，該表大約每 5 分鐘更新。
- **平常曲線**由 GitHub Actions 收集。放在獨立的 `data` 分支，所以自動存資料不會跟 `main` 的 commit 混在一起。

## 人潮預測現在怎麼算

`平常這個時間的中位數 + 現在比平常多幾人 × 0.5^(小時)`。

「平常」照行事曆分開算：學期、考試週、寒假、暑假各自一組，再分星期幾，滿 2 天才會畫曲線，不會拿考試週的人數去猜學期中。這是基準；等學期資料夠了再訓練 LightGBM，要贏過它才換上。

## 數字的依據

- 每部位每週 10 組以上增肌較好、器材種類差別不大：[ACSM 2026](https://doi.org/10.1249/MSS.0000000000003897)
- 組間休息超過 60 秒略好、超過 90 秒差別不大：[Singer 2024](https://doi.org/10.3389/fspor.2024.1429789)
- 蛋白質每公斤 1.6 g 以上沒有額外增肌效果：[Morton 2018](https://doi.org/10.1136/bjsports-2017-097608)

## 還沒做

推播、app 內 AI 對話、InBody 拍照辨識、訓練紀錄雲端備份、上架 App Store／Google Play。

字型：[俐方體11號](https://github.com/ACh-K/Cubic-11)（授權見 `docs/fonts/OFL.txt`）；Logo 的字改自思源黑體（SIL OFL 1.1）。這不是中央大學官方的 app。
