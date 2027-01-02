# Tasker 設定：銀行短訊自動轉發至記帳簿

手機收到銀行／商戶的消費短訊後，Tasker 會把**短訊原文**送到記帳簿的 Apps Script（`action=inbox`）。之後的解析、商戶規則、按時段判斷早／午／晚餐、重複偵測及 Signal 通知，全部在 `Code.gs` 處理。所以手機上的設定只需做一次，日後銀行更改短訊格式，只需更新 `Code.gs`。

> 支援的格式：中銀信用卡、中銀戶口自動轉賬（AlipayHK）、花旗信用卡、安信信用卡、中國移動繳費。要新增銀行，在 `Code.gs` 的 `PARSERS` 加一條規則即可。

---

## 一、準備

1. 在 Play 商店安裝 **Tasker**（一次性付費）。
2. 系統設定 → 應用程式 → Tasker：
   - **電池** → 不受限制（「不最佳化」）。否則系統可能關閉 Tasker，看門狗會在 3 日沒有回報後經 Signal 提醒你。
   - 允許**短訊**權限。如果 Tasker 版本不提供「Received Text」事件，改用下面「方案 B：讀取通知」。
3. 記下兩個值，填入下面第二步的 Tasker 變數：
   - `/exec` 網址：與網頁設定頁所填的相同
   - TOKEN：Apps Script 指令碼屬性 `TOKEN` 的值

## 二、設定變數（只需一次）

Tasker → **VARS** 分頁 → ＋，新增兩個全域變數（名稱必須以大寫開頭）：

| 名稱 | 值 |
|---|---|
| `%EXP_URL` | `https://script.google.com/macros/s/……/exec` |
| `%EXP_TOKEN` | 你的 TOKEN |

## 三、方案 A：收到短訊時觸發（建議）

**PROFILES → ＋ → Event → Phone → Received Text**
- Type：`Any`
- Sender：留空
- Content：`*信用卡*/*自動轉賬*/*繳款*`（Tasker 的 `/` 表示「或」；只轉發消費短訊，宣傳短訊大多不符合，即使轉發了也會被伺服器略過）

**新增 Task，命名為「記帳轉發」，依次加入以下 3 個動作：**

1. **Variables → Variable Set**
   - Name：`%body`
   - To：`%SMSRB`
2. **Variables → Variable Convert**
   - Name：`%body`
   - Function：`URL Encode`
3. **Net → HTTP Request**
   - Method：`POST`
   - URL：`%EXP_URL`
   - Headers：`Content-Type:application/x-www-form-urlencoded`
   - Body：
     ```
     action=inbox&token=%EXP_TOKEN&text=%body&sender=%SMSRF&ts=%TIMES
     ```
   - Timeout：`30`
   - 勾選 **Follow Redirects**（Apps Script 會先回應 302 轉址，必須跟隨）
   - 勾選 **Continue Task After Error**（網絡不穩時不會彈出錯誤）

## 四、方案 B：讀取通知（短訊權限不可用時）

**PROFILES → ＋ → Event → UI → Notification**
- Owner Application：你的短訊 App（例如 Google 訊息）
- Text：`*信用卡*/*自動轉賬*/*繳款*`

Task 與方案 A 相同，只是第 1 步改為：
- To：`%evtprm3`（通知內文）

如果內文不完整，可改用 `%antext`。另外，部分短訊 App 會把多條短訊合併成一則通知，所以**方案 A 較可靠**。

## 四之二、方案 C：WeChat Pay 付款訊號（防止錢包餘額付款漏記）

WeChat Pay HK 付款後，微信會彈出「服務帳號｜WeChat Pay HK: WeChat Pay HK付款憑證」通知。這則通知**沒有金額**，但可以告訴記帳簿「剛剛有一筆付款」：
- 10 分鐘內收到對應的信用卡短訊（WECHAT PAY）→ 自動視為同一筆，不會多出卡片
- 10 分鐘內沒有短訊（即用錢包餘額付款）→ 待確認出現「WeChat Pay｜金額待填」卡，填上金額即可入帳

**PROFILES → ＋ → Event → UI → Notification**
- Owner Application：`WeChat`
- Title：留空（不同版本的微信標題不同）
- Text：`*付款*`（錢包餘額及信用卡付款都會出「WeChat…付款…」通知；退款／收款通知會被伺服器略過）

**新增 Task，命名為「付款訊號轉發」**（與「記帳轉發」相同，只改第 1 步及 Body）：
1. **Variable Set**：Name `%body`，To `%evtprm3`（通知內文）
2. **Variable Convert**：`%body` → `URL Encode`
3. **HTTP Request**：與方案 A 相同，Body 改為：
   ```
   action=inbox&token=%EXP_TOKEN&text=%body&sender=WeChat&ts=%TIMES
   ```

需要 Code.gs 版本 13。

## 四之三、方案 D：中銀香港 App 轉賬通知

中銀香港手機銀行 App 轉賬後會推送通知，例如：
`您已於2026/12/04 22:27透過手機銀行經轉賬從賬戶012...864轉出港元223.00給012...601。`

記帳簿會讀出日期、金額及收款方，以「轉賬給 012…601」作商戶列入待確認。同一收款方之後可以選擇「自動入帳」（例如每月交租），或者在商戶規則設為「略過」（例如轉去自己的另一個戶口或還信用卡數）。

**PROFILES → ＋ → Event → UI → Notification**
- Owner Application：`BOCHK`（中銀香港）
- Text：`*轉出*`

**Task**：直接選用方案 A 的「記帳轉發」，只把第 1 步改為 `%evtprm3`（通知內文）；或複製一份，把 Body 的 `sender` 改為 `BOCHK`：
```
action=inbox&token=%EXP_TOKEN&text=%body&sender=BOCHK&ts=%TIMES
```

如果通知內文被截短（只見「…」），改用 `%antext`。需要 Code.gs 版本 15。

## 四之四、快速記帳面板（主畫面 Widget，方案 C）

在主畫面放一個「＋ 記一筆」Widget，按下即從底部彈出記帳面板（類別、項目、數字鍵盤、備註、今天／昨天／前天），**毋須打開 App**。面板是 `quick.html`，由 Tasker 以浮動 Scene 顯示。

**1. 建立 Scene**（Tasker → **SCENES** 分頁 → ＋，命名為 `記帳面板`）
- 把 Scene 大小拉到**全螢幕闊、約 75% 高**
- 加入一個 **WebView** 元素，填滿整個 Scene：
  - Mode：`URI`
  - Source：`https://<你的 GitHub 帳號>.github.io/Expense-Record/quick.html`（即 App 網址最後的 `index.html` 改為 `quick.html`）
  - 勾選 **Allow Phone Access**（面板會讀取 `%EXP_URL`／`%EXP_TOKEN`，儲存後自動關閉面板）
  - 勾選 **Allow JavaScript**（如有此選項）

**2. 建立 Task「快速記帳」**
- **Scene → Show Scene**
  - Name：`記帳面板`
  - Display As：`Dialog, Dim Behind Heavy`（**不要用 Overlay**：Overlay 模式需要開啟 Tasker 無障礙服務，而且輸入備註時鍵盤可能無法輸入）
  - Vertical Position：`Bottom`
  - 勾選 **Show Exit Button** 取消（面板自帶「✕」）

**3. 加入主畫面 Widget**
- 長按主畫面 → 小工具 → **Tasker → Task Shortcut**（或 Widget v2）→ 選「快速記帳」→ 圖示可選 App 圖示，名稱「記一筆」

**說明**
- 只記港幣的「日常／其他」；旅遊（外幣、旅程）及固定項目請用 App
- 儲存即送出，提示「✅ 已記」，3 秒內可按「復原」，之後面板自動關閉；繼續按面板可連續記下一筆
- 沒有網絡時會暫存在面板內，下次打開面板自動補送
- 面板顯示「未連結記帳簿」（Tasker WebView 未必提供讀取變數的函數）：把 Source 改為 `https://<帳號>.github.io/Expense-Record/quick.html#u=%EXP_URL&t=%EXP_TOKEN`，Tasker 會代入兩個變數；# 後的內容不會送到伺服器，打開後即從網址列移除，並記在面板本機（`quickCfg`）
- 想先試用：在手機 Chrome（已登入 App 的同一瀏覽器）直接打開 `quick.html`

## 四之五、付款截圖自動記帳（WeChat Pay HK／AlipayHK）

在 WeChat「WeChat Pay HK」（付款憑證）或 AlipayHK「通知」頁**截圖**，Tasker 便會上傳到 Code.gs，存入 Google Drive「記帳簿備份／記帳簿截圖」並做 OCR（入帳後 Drive 截圖移到垃圾桶，讀不齊的會留下），抽出商戶、金額及時間後入帳；伺服器確認成功才刪除手機截圖。沒有網絡時截圖留在資料夾，下次自動補送。需要 Code.gs 版本 16。

**1. Apps Script**
- 貼上新 Code.gs；左邊「**服務**」→ ＋ → **Drive API** → 新增（版本 v3，名稱保留 `Drive`）
- 執行 `testOcr`（先把付款截圖上傳到 Google Drive，檔名保留原樣）並授權，記錄會顯示讀到的商戶及金額，不會入帳
- 管理部署作業 → 編輯 → **新版本** → 部署

**2. Task「截圖記帳」**
1. **Task → Wait**：3 秒（等截圖儲存完成）
2. **File → List Files**：Dir `Pictures/Screenshots`；Match `*e39d2c7de19156b0683cd93e8735f348*/*c86e6650b4a7e3cf40ab079235b0ef99*`；Variable `%files`
3. **Task → For**：Variable `%fname`（Tasker 變數名稱最少 3 個字元）；Items `%files()`
4. **File → Read Binary**：File `%fname`；To Var `%img`
5. **Net → HTTP Request**：Method `POST`；URL `%EXP_URL`；Headers `Content-Type:text/plain`（`-` 兩邊不可有空格，否則帶圖片時回 400）；Timeout `60`；勾選 Follow Redirects 及 Continue Task After Error；Body：
   ```
   {"action":"shot","token":"%EXP_TOKEN","name":"%fname","data":"%img"}
   ```
6. **Variables → Variable Set**：`%SHOTLOG` ＝ `%TIME｜%http_data`（供檢查）
7. **File → Delete File**：File `%fname`；If `%http_data` **~** `*"act":"delete"*`
8. **File → Move**：From `%fname`；To `Pictures/ShotKeep`；If `%http_data` **~** `*"act":"keep"*`（不是付款或讀不齊：保留但不再上傳；先建立此資料夾）
9. **Variables → Variable Clear**：`%http_data`（避免下一張圖誤用上一張的結果）
10. **Task → End For**

第一次測試時先停用第 7 步（長按 → Disable），確認入帳正確才啟用。

**3. Profile**
- **Event → File → File Modified**：File `Pictures/Screenshots` → Task「截圖記帳」
- **Time**：From `00:00` To `23:59`，Every `30` 分鐘 → 同一 Task（沒有網絡時的補送）

**規則**
- 信用卡付款：與同平台、同金額的銀行短訊（24 小時內）合併，只補上商戶名稱；先後次序不限
- 熟悉的商戶自動入帳；新商戶入待確認，確認時選「自動入帳」即記住
- 同日同金額已有手動紀錄：標示可能重複，不會自動入帳
- 「收款成功通知」、退款不記；只認 HK$ 金額
- 同一筆付款重複截圖不會重複記帳；不是付款的截圖（例如聊天）只用作一次 OCR，不儲存內容

## 五、測試

1. 在 Task 編輯畫面按 ▶ 執行一次。因為沒有短訊內容，伺服器會回覆 `skip`，這是正常的，代表連線成功。
2. 打開記帳簿 → 設定 → 同步狀態，看門狗會開始追蹤轉發器的回報時間。
3. 用信用卡做一筆小額消費。大約 1 分鐘內：
   - Signal 收到「🔔 待確認｜……」
   - 記帳簿頂部出現「🔔 1 筆消費通知待確認」
4. 確認入帳時選擇「以後自動入帳」，之後同一商戶會直接入帳，並發出「✅ 已入帳」通知。

## 六、注意事項

- **TOKEN 存在 Tasker 內**：手機遺失時，立即在 Apps Script 更改指令碼屬性 `TOKEN`，網頁設定頁和 Tasker 的 `%EXP_TOKEN` 也要一併更新。
- **支付平台**（AlipayHK、WeChat Pay HK、PayMe 等）的短訊只顯示平台名稱，無法得知真正商戶，所以**每筆都要確認**，也不會建立規則。項目預設為「按時間」，系統會按交易時間建議早餐、午餐或晚餐。
- **重複**：例如同時收到中國移動的繳費短訊和信用卡短訊，兩者金額相同且相隔不到 15 分鐘，第二則會標示「可能重複」，並且不會自動入帳。
- **已由固定項目入帳的支出**（例如電話費、保險）：待確認時按「略過」，並選擇「以後也略過」，可避免重複記帳。
- 手動記帳和自動記帳可以並存，但同一筆消費不要兩邊都記。建議只手動記**現金**支出。
