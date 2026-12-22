# momo-app-ua

Tampermonkey 腳本：用 momo 購物 App 的 user-agent 瀏覽 momo 購物網，
取得 App 版頁面（例如 App 限定的天天簽到）。
個人專案，公開 repo：kulaLin/momo-app-ua。我平常用 Edge。

## 溝通
- 一律用繁體中文回答。
- 推送前先問我。

## 運作方式
- momo 在伺服器端檢查 User-Agent 標頭是否含 `MOMOSHOP`。
- 腳本改寫 navigator.userAgent，並用 GM_xmlhttpRequest 帶 App 的 UA 重抓本頁。
- UA 與 App 版號寫在腳本開頭的 `UA` 常數；頁面又顯示「APP限定」時先更新版號。

## 踩過的坑（不要重蹈）
- 不要用 window.stop()，會讓版面壞掉。
- 要擋下原本桌面版的 script，否則會搶先執行，造成第一次載入失敗。
- @match 只限 ma.momoshop.com.tw。範圍放太寬曾經讓購物車變空。
  要擴大範圍時一次加一個路徑，並先確認購物車正常。

## 發佈
- 推 main；升 @version；README 同步更新。
- 檔案一律 LF 換行，commit 信箱用 kulaLin@users.noreply.github.com。

## 待辦
- v1.3.1 之後的天天簽到頁尚未複驗。
- 下一階段目標：讓 App 限定商品能在電腦上使用。先做到在電腦下單，再做到瀏覽商品頁。
  已決定的方向是接 momo App 自己的 API，不是在電腦上跑 App。
  已知現象：在 App 加入的商品不會出現在桌面版購物車。
