# 鼠量級

**你練，牠壯。** 記下每一組訓練，松鼠的那個部位就會長大；背景有幾隻小松鼠，就代表中大重訓室現在有幾個人。

手機和電腦都能用的網頁 app（PWA），不用伺服器、不用安裝套件、不用打包。

## 第一次上線

1. 在 GitHub 開一個 **public** repo（例如 `ncu-gym`），把這個資料夾推上去。
2. repo 的 Settings → Pages → Branch 選 `main`、資料夾選 `/docs`。網址會是 `https://你的帳號.github.io/ncu-gym/`。
3. Actions → 「收集重訓室人數」→ Run workflow。之後每天會自動收，資料在 `data` 分支。
4. 手機打開網址，加到主畫面。

## 本機看畫面、跑測試

```
python -m http.server 8000 -d docs     # 打開 http://localhost:8000
node --test                            # 經驗值、課表、預測、備份的邏輯
python collect.py --test               # 收集器
```

## 檔案

| 檔案 | 做什麼 |
|---|---|
| `docs/js/data.js` | 動作庫、器材、課表骨架、食物。**想加動作或改課表改這裡** |
| `docs/js/core.js` | 所有計算：經驗值、魔王、任務、課表、換動作、人潮預測、蛋白質、備份 |
| `docs/js/sprite.js` | 用程式畫的像素角色、健身房、魔王 |
| `docs/js/app.js`、`ui.js`、`docs/style.css` | 畫面 |
| `collect.py` | 抓即時人數、算平常曲線，寫成 `crowd.json` |
| `calendar.csv` | 考試週、寒暑假、閉館日。**每學期要更新** |
| `.github/workflows/collect.yml` | 開館時間每 5 分鐘跑一次收集器 |

## 資料怎麼流

- **使用者的紀錄**只存在自己手機的瀏覽器（localStorage），不會上傳。換手機用「設定 → 匯出備份」。
- **即時人數**由瀏覽器直接讀[體育室公開的試算表](https://pe.ncu.edu.tw/about/66.html)，該表大約每 5 分鐘更新。
- **平常曲線**由 GitHub Actions 收集。放在獨立的 `data` 分支，所以自動存資料不會跟 `main` 的 commit 混在一起。

## 人潮預測現在怎麼算

`平常這個時間的中位數 + 現在比平常多幾人 × 0.5^(小時)`。

同一種日子（學期／考試週／寒暑假 × 星期幾）滿 2 天才會畫曲線。這是基準；等學期資料夠了再訓練 LightGBM，要贏過它才換上。寒假和學期的人潮不同，不能混著訓練。

## 數字的依據

- 每部位每週 10 組以上增肌較好、器材種類差別不大：[ACSM 2026](https://doi.org/10.1249/MSS.0000000000003897)
- 組間休息超過 60 秒略好、超過 90 秒差別不大：[Singer 2024](https://doi.org/10.3389/fspor.2024.1429789)
- 蛋白質每公斤 1.6 g 以上沒有額外增肌效果：[Morton 2018](https://doi.org/10.1136/bjsports-2017-097608)

## 還沒做

推播、app 內 AI 對話、InBody 拍照辨識、好友與排行榜。這四個需要一個小後端。

字型：[俐方體11號](https://github.com/ACh-K/Cubic-11)（授權見 `docs/fonts/OFL.txt`）。這不是中央大學官方的 app。
