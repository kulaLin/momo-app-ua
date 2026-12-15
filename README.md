# momo-app-ua

Tampermonkey 腳本：用 momo 購物 App 的 user-agent 瀏覽 momo 購物網，讓網站回傳 App 版頁面（例如 App 限定的天天簽到）。

腳本只在活動頁（`ma.momoshop.com.tw`）生效，購物車、商品頁等其他頁面不處理。要在其他頁面啟用，在腳本開頭多加一行 `@match`。

## 安裝

1. 瀏覽器先裝好 [Tampermonkey](https://www.tampermonkey.net/)。
2. 開啟 [momo-app-ua.user.js](https://raw.githubusercontent.com/kulaLin/momo-app-ua/main/momo-app-ua.user.js)，在 Tampermonkey 的畫面按「安裝」。
3. 第一次開 momo 時，Tampermonkey 會詢問是否允許連線到 `momoshop.com.tw`，選「一律允許此網域」。

## 運作方式

momo 是在伺服器端看 `User-Agent` 標頭裡有沒有 `MOMOSHOP` 字串來判斷是不是 App。腳本做兩件事：

- 把頁面裡的 `navigator.userAgent` 等值換成 iPhone 上 momo App 的值。
- 用 `GM_xmlhttpRequest` 帶 App 的 `User-Agent` 標頭重新抓目前這一頁，再把內容換上去。重抓失敗時會顯示原本的頁面。

## 設定

都在腳本開頭：

- `UA`：送出的 user-agent。頁面又變回「APP限定」時，把 `MOMOSHOP version:` 後面的版號換成 App Store 上的最新版。
- `REFETCH_WITH_APP_UA`：設成 `false` 就只改前端的 `navigator.userAgent`，不重抓頁面。

## 限制

- 只有頁面本身是用 App 的標頭抓的；頁面之後自己發出的 API 請求仍是瀏覽器原本的 user-agent。
- 需要 App 原生功能（例如推播、相機）的頁面在電腦瀏覽器上不會運作。
