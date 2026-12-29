# Watch Paddock — 機械錶精準度紀錄 App 規劃書

> 狀態：第一階段已上線（2026-12-10）garyfan0526.github.io/watch-paddock，後端 Apps Script 在 beeckham03。操作與部署見 `README.md`。名稱定案 **Watch Paddock**。

## 1. 目標
- 4 隻（以後會再增加）機械錶的走時紀錄：對時量測、配戴、上鍊、調時間。
- 首頁做成**賽車儀表板風格**，每隻錶用 AI 生成的錶款外觀圖當儀表，一眼看出每隻錶的日差。
- 網頁＋iPhone（加入主畫面，全螢幕使用）。

## 2. 架構（沿用 GT7 戰績簿／鹿角蕨）
| 層 | 做法 |
|---|---|
| 前端 | GitHub Pages（garyfan0526），iPhone 加入主畫面 |
| 後端 | Apps Script（beeckham03） |
| 資料 | Google Sheet：錶款表、事件表 |
| 權限 | 通關密碼（讀寫都要） |

慣例：改 UI 先做 `_preview/` 多版本預覽讓 Gary 選；改前端遞增 `?v=N`；不用 emoji；署名放頁面右下角。

## 3. 目前錶款（規格已上網查證）
| # | 錶款 | 型號 | 機芯 | 動力儲存 | 官方精度 | 來源 |
|---|---|---|---|---|---|---|
| 1 | Seiko Prospex 1968 Heritage Diver's GMT | SPB381J1 | 6R54 | 約 72 小時 | +25 ~ −15 秒/天 | Seiko 官網 |
| 2 | Tissot PRX Powermatic 80（40mm） | T137.407.11.351.01 | Powermatic 80（3 Hz，Nivachron 游絲） | 最長 80 小時 | 官網未標示 | Tissot 官網 |
| 3 | Hamilton Khaki Field Expedition Auto 41mm 黑面 | H70315931 | H-10（Nivachron 游絲） | 80 小時 | 官網未標示 | Hamilton 官網 |
| 4 | Seiko 5 Sports（SKX 系列）百事圈 | SRPD53K1 | 4R36 | 約 41 小時 | 官網未標示 | Seiko 台灣官網 |
| 5 | Longines HydroConquest 44mm 石英 黑面 | L3.840.4.56.6 | L157（石英） | — | 未查到 | 浪琴墨西哥官網（台灣官網已下架）、Chrono24／PChome |
| 6 | CASIO G-SHOCK GM-2100-1A（八角金屬殼） | GM-2100-1A | 石英，電池 SR726W ×2 約 3 年 | — | ±15 秒/月 | CASIO 官網 |
| 7 | Apple Watch Series 5 GPS 44mm | A2093 | 智慧錶 | — | — | Apple 官方技術規格 |

- Hamilton：Gary 確認型號 H70315931（黑面、41mm、指南針設計、100m 防水）。先前給的 H6000001571 是另一款的錶帶型號。
- 錶盤外觀（生圖用）：SPB381 綠面＋綠陶瓷圈＋金色 GMT 針；PRX 冰藍漸層面（外緣較深）；SRPD53 藍面＋紅藍百事圈；Expedition 黑面。
- 官網未標示精度的錶款，App 裡先留白，由實測數據決定。
- 錶徑（錶圖等比例用）：浪琴 44mm、GM-2100 寬 44.4mm（長 49.3）、Apple Watch 高 44mm（寬 38）。
- 浪琴、GM-2100 錶圖用 Gemini 生成（Gary 12/11 提供）；Apple Watch 用 Gary 自己的錶面截圖，不畫指針。

## 4. 量測方法
1. 選錶 → 輸入錶上的「時:分」。
2. 秒針走到 12 的瞬間按「對時」，App 以手機時間（自動網路校時）為標準算偏差（約 ±0.3 秒）。
3. **調整時間**事件會把紀錄切段；日差只在同一段內計算。
4. 日差 = 同段偏差變化 ÷ 經過天數；總體日差 = 各段依時間長短加權平均；另顯示最近 7 天。
5. 偏差顯示「分＋秒」，例如 +1:12。

## 5. 事件類型
| 事件 | 欄位 |
|---|---|
| 對時量測 | 錶、時間戳、錶上時間、偏差（秒） |
| 調整時間 | 錶、時間戳（開新段） |
| 配戴 | 錶、開始、結束（或時數） |
| 手動上鍊 | 錶、時間、圈數（選填） |
| 放置姿勢 | 錶、開始、姿勢（面朝上／錶冠朝下等） |
| 錶款資料 | 名稱、型號、機芯、動力儲存、官方精度、購買日、保固到期、上次保養、AI 錶款圖 |

## 6. 視覺風格（2026-12-10 定案）
- **風格 2「胡桃木工作台」**：木紋背景、深色皮墊卡片＋虛線縫線、黃銅色（#e3bf7f）、Playfair Display＋Noto Serif TC。預覽：`_preview/styles.html?s=2`。
- 否決：賽車／科技感（發光色帶、Orbitron）。
- 錶圖已去黑底（`assets/*.png` 透明背景），指針由程式畫。
- 錶款副標題格式統一為「系列 · 機芯」：Prospex GMT · 6R54／Classic · Powermatic 80／Khaki Field · H-10／5 Sports · 4R36。
- 排版（2026-12-10 定案）：首頁右上角「總覽／單錶」切換，記住上次選擇。
  - 總覽：橫向卡片 2×2（手機一列一張），**依精準度排序，日差絕對值最小的排最前**；點卡片進單錶。
  - 單錶：主角大錶居中，左邊日差／目前偏差，右邊剩餘動力／動力儲存，下方托盤縮圖切換（托盤順序同總覽）。
  - 手機版：時間在標題右邊，總覽／單錶切換鈕在第二行左右拉滿（12/10 選 A）。
  - 預覽：`_preview/home.html?v=1`／`?v=2`。
- 按鈕（12/10 定案）：**底部工具列** 對時／上鍊／配戴／調時間｜新增錶；總覽時預選最後配戴的錶，單錶時預選正在看的錶。

## 6-1. 首頁儀表板構想（原始）
- 每隻錶一個「儀表」，用 Gary 以 AI 生成的錶款正面圖當錶盤。
- 錶圈外加一圈弧形刻度當**日差表**（例如 −30 ~ +30 秒/天，指針指在實測值）。
- 另一個小弧形當**油表**＝剩餘動力儲存（從最後一次上鍊或配戴推算）。
- 數位讀數：日差、目前偏差、最近配戴。顏色分級：綠 ±10 以內、黃 ±20 以內、紅超過。
- 圖片規格建議：正面直視、置中、正方形、深色或透明背景、四隻錶光線角度一致、**不要指針**（App 自己畫即時指針）。

## 7. 建議功能（全部記下，分階段做）
**實用**
1. 停錶預估：最後上鍊或配戴時間＋動力儲存 → 剩餘時間，快停了就標示。
2. 異常提醒：日差突然暴增，例如 +5 變 +60 → 提示可能磁化，建議消磁。
3. ~~放置姿勢分析~~：不做（12/11，Gary 不戴時放上鍊盒）。
4. 保養與保固提醒：購買日、保固到期、保養週期。

**好玩**
5. 配戴日曆熱度圖：哪隻最常戴、哪隻被冷落。
6. 輪戴建議：放太久快停或很久沒戴的錶，提醒今天戴。
7. 拍照對時（後期）：拍錶面由 Gemini 讀時間＋照片時間戳，準度要實測。

## 7-1. 第二批討論結果（2026-12-10）
- 走勢圖：單錶點「日差 ›」打開，樣式 C（每兩次對時間的日差落點＋官方精準度範圍帶＋總日差橫線，下列各段日差）— **已上線**。
- 提醒：只在 App 裡標示，放錶名第一排右側、虛線外框小字；已停＞快停（剩不到 8 小時，Gary 12/29 改，原本 25%）＞日差異常（超出官方範圍或跟平常差 10 秒以上）＞該保養（上次保養或購入日起 Seiko 3 年、Tissot 4 年、其他 5 年）；編輯錶款加「上次保養」— **已上線**。
- 單錶記錄視窗顯示「今天已記錄／今天已上鍊」；「配戴」按鈕同一支同一天再記會取代舊的；錶圖照官網錶徑等比例 — **已上線**（12/11）。
- 該對時提醒：上次對時超過 3 天且之後有戴過（從沒對時也提醒），用錶名旁標示「該對時 N天」，排在日差異常後、該保養前 — **已上線**（12/11 選 A）。
- 配色：提醒、日差數字、低動力條改黃銅皮革色系，越急越亮 — **已上線**（12/11）。
- 配戴統計：日曆頁「今天戴」下方，近 30 天點陣（每支一列、有戴的日子亮一格、右邊天數），主題色照錶盒順序 — **已上線**（12/11 選 C）。
- 上鍊盒：Gary 不一定開，剩餘動力／快停提醒先維持原算法（12/11）。→ 12/29 改掉，見下方。
- 手機日曆頁版面：日期格 50px（42px 時 iPhone 錶面會壓到框外）、配戴統計列放大，用掉下方空白 — **已上線**（12/11 v21）。
- 錶盒擴充到 7 支（12/11 v22）— **已上線**：
  - 機芯類型（錶款新欄位 `mv`）：自動上鍊（空白）／手上鍊 `manual`／石英 `quartz`／智慧錶 `smart`；編輯錶款可選，選石英時「上次保養」變「上次換電池」。後端 Apps Script 第 4 版、試算表「錶款」加 W 欄 mv。
  - 一頁 4 支、往右滑換頁（總覽、單錶下方選錶列、配戴統計），下方小圓點標頁數；排序機械錶在前、石英其次、智慧錶最後（同組內照精準度）。Gary 否決「機械大卡＋其他小卡」，選分頁；配戴統計選 A（往右滑），不選 7 列壓扁。
  - 石英：日差與刻度環改 s/月、沒有剩餘動力／上鍊、單錶右側顯示「電池 N 年」（從上次換電池，沒填用購入日）、提醒「該換電池」（CASIO 官方 3 年，其他品牌先 3 年）、該對時改 30 天。
  - 智慧錶（Apple Watch）：只記配戴；不顯示日差、不提醒、「今天戴」不建議它；上鍊／對時／調時間的選錶列不列它；刻度環照畫但沒有指針（12/11 v23 Gary 要求加回）。
  - 日曆點日期選錶：超過 4 支改一排 4 個小格；配戴統計顏色加到 7 色（同黃銅皮革色系）。
  - 指針：浪琴 `lghc`（細桿＋菱形夜光時針、長夜光條分針、紅尖秒針＋圓匙尾）、GM-2100 `gsk`（深藍寬身＋灰白夜光、寬配重尾、沒有秒針），照官網大圖畫；第一版套用 Hamilton 指針被 Gary 指出不對後重做。
- 手機總覽錶名：固定佔 2 行，提醒標示固定在第 1 行最右邊；錶名只有 1 行的，「系列 · 機芯」補到第 2 行、空白移到它下面，同排的錶名、提醒、日差都對齊 — **已上線**（12/11 v23）。
- 記錄視窗的對時／上鍊／調時間：最上面一行顯示今天已記的；今天沒記就顯示上一次（日期時間＋偏差／圈數）；配戴維持只顯示今天 — **已上線**（12/11 v24）。
- 已停的錶：指針和「目前偏差」都停在推算停錶那一刻（最後一次上鍊或配戴結束＋動力儲存），記上鍊／配戴後恢復 — **已上線**（12/14 v25）。
- 該對時提醒：記「調時間」也算對過時（剛調準不再叫他對時）— **已上線**（12/16 v26）。
- GM-2100 錶圖：Gemini 原圖畫成黑面，改成官網 GM-2100-1A 的銀色直向髮絲紋面（程式重新上色，原圖留在 `_preview/ref/gshock_black_orig.png`，重做用 `python -I _preview/ref/make_gshock.py`）；12/18 v29 修星期小錶盤：外框弧線整圈畫成同色亮面銀（沒有髮絲紋）、中心保留同心圓紋；內建錶圖網址加 `?v=IMG_V`，換圖時遞增 — **已上線**（12/18 v27）。
- 配戴記錄：「開始戴」預設打開當下的時間（原本 9 點前填往前 1 小時、之後填 8:00）、「戴了幾小時」預設 8，跟日曆點選一致 — **已上線**（12/23 v30）。
- 錶面日期（Gary 12/24）：六支錶的日期窗跟著錶上時間走，已停的錶停在推算停錶那天；Hamilton 沒有日期 — **已上線**（12/24 v31）。
  - `gauge.js` 的 `DATEWIN`：蓋掉錶圖畫死的日期再重寫，座標是 1024 錶圖像素；只對 `assets/` 內建錶圖有效，換錶圖要重量。
  - 款式照官網原圖逐支比對：SPB381 黑底斜 44 度、一位數拉寬；SRPD53 週六藍、週日紅；GM-2100 液晶上排 3×5 點陣「月.日」；Apple Watch 照 Gary 的錶面截圖。
  - 日曆、記錄視窗的小錶圖沒有改（字太小）。GM-2100 液晶窗的黑塊、SIG 缺角、DST HND 褪色（12/18 上色範圍抓錯）已修正 — **已上線**（12/24 v32）；秒數 36 仍固定。
- 日差走勢（Gary 12/28 選 A）：折線、每點標秒數和日期（每段結束那天），間距固定、可左右滑，打開停在最新；刻度照全部紀錄自動縮放，不再畫官方精準度範圍；石英錶改 s/月 — **已上線**（12/28 v33）。
- 選錯分鐘（Gary 12/29）：對時跟推算差 40～80 秒、且離上次 14 天內，列出最接近推算的那一分和前後各一分，點了才能存 — **已上線**（12/29 v34）。
- 上鍊盒（Gary 12/29）：「上鍊」裡分手動（圈數）／上鍊盒（開始時間＋小時，預設 8），預設停在那支錶上次用的那種；存成 `wind`＋`hours`，後端不用改 — **已上線**（12/29 v35）。
- 剩餘動力改按小時加減（`stats.js` 的 `reserve`）：平放 −1、配戴 +6、上鍊盒 +4，最多補到滿；手動 40 圈或沒填算滿、不到按比例；對時／調時間代表還在走，至少留 12 小時 — **已上線**（12/29 v35）。
  - 配戴 6 是用 SPB381 12/8–12/28 沒停過反推的下限；上鍊盒 4、至少 12 小時、40 圈都是暫定值。校正：錶停了先別調，記指針停的時間，2～3 次後改 `BOX`。
- 配戴日曆：上方第三頁「日曆」，樣式 A（月曆格放當天戴的錶圖）；點日期選那天戴哪支（記 08:00 起 8 小時；每支各自點選，同一天可兩支、錶面左右各半；點已選的取消；可補過去日期）；下方「今天戴」建議最久沒戴的錶 — **已上線**。

## 8. 分階段
| 階段 | 內容 |
|---|---|
| 一 | 錶款管理、對時量測、調時間、日差計算、儀表板首頁 |
| 二 | 配戴／上鍊紀錄、停錶預估、走勢圖、配戴日曆 |
| 三 | 異常／保養提醒、配戴統計、拍照 AI 對時 |

## 9. 名稱
定案：**Watch Paddock**（2026-12-10，Gary 選）。規則是 Watch 開頭再接一個英文字。
12/11 改顯示名稱為 **Watchomatic**（Watch ＋ -matic，呼應 Automatic）；只改網頁標題、主畫面名稱、頁首字樣，網址與 repo 維持 watch-paddock。

## 10. 錶款圖生成提示詞
做法：把自己拍的錶面照片當參考圖一起上傳，再貼提示詞，外觀最準。四張共用同一段「共同規格」。

**共同規格（每張都接在最後）**
```
Photorealistic studio product shot. Perfectly front-facing, straight top-down view of the watch head only: case, bezel, crown and lugs, with the strap or bracelet cut off right at the lugs. Watch centered and filling about 80% of the frame. Square 1:1, 2048x2048. Pure black background (#000000). Soft, even studio lighting from the upper left, no glare or reflections on the crystal. IMPORTANT: remove all hands from the dial (no hour, minute, second or GMT hand); keep every index, marker, number, logo and date window. Sharp focus, high detail, no text added, no props, no shadow on the background.
```

**1. Seiko SPB381**
```
Seiko Prospex SPB381 dive watch, 42mm polished and brushed stainless steel case with crown at 4 o'clock, green ceramic unidirectional bezel insert with white 60-minute dive scale numerals and a lumed triangle at 12, glossy dark green sunburst dial, applied round and rectangular lume-filled indices, double index at 12, inner rehaut ring with a 24-hour scale, date window at 4:30, small gold "GMT" text on the dial.
```

**2. Tissot PRX Powermatic 80 (40mm)**
```
Tissot PRX Powermatic 80 40mm, 1970s-style integrated stainless steel case with a flat brushed tonneau-shaped bezel and polished edges, ice-blue gradient dial that is lighter in the center and deepens toward the edge, applied polished baton hour markers with lume, date window at 3 o'clock, TISSOT logo under 12.
```

**3. Hamilton Khaki Field Expedition Auto 41mm (H70315931)**
```
Hamilton Khaki Field Expedition Auto 41mm field watch, brushed stainless steel case with screw-down crown, matte black dial with white luminous markers and compass-style design, HAMILTON logo under 12, rugged outdoor explorer look.
```

**4. Seiko 5 Sports SRPD53K1**
```
Seiko 5 Sports SRPD53 dive-style watch, 42.5mm stainless steel case with crown at 4 o'clock, unidirectional bezel with a red and blue "Pepsi" aluminum insert and white numerals, blue dial with applied lume-filled indices, day-date window at 3 o'clock, SEIKO logo and "5" emblem.
```

生成後檢查：指針有沒有真的拿掉、錶面文字有沒有變形、四張大小位置是否一致。Expedition 的錶面細節以 Gary 上傳的實拍照為準。

<div align="right">Generated by Gary Fan</div>
