// ==UserScript==
// @name         momo 購物網 App user-agent
// @namespace    momo-app-ua
// @version      1.3.1
// @description  用 MOMOSHOP App 的 user-agent 重新向伺服器要頁面，讓 momo 回傳 App 版內容
// @homepageURL  https://github.com/kulaLin/momo-app-ua
// @updateURL    https://raw.githubusercontent.com/kulaLin/momo-app-ua/main/momo-app-ua.user.js
// @downloadURL  https://raw.githubusercontent.com/kulaLin/momo-app-ua/main/momo-app-ua.user.js
// 只在活動頁（ma.momoshop.com.tw，例如天天簽到）生效。
// 購物車、商品頁等其他頁面不處理，否則會壞掉（v1.3.0 購物車空白的原因）。
// 要在其他頁面啟用，照下面的格式多加一行 @match。
// @match        *://ma.momoshop.com.tw/*
// @run-at       document-start
// @sandbox      raw
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      momoshop.com.tw
// ==/UserScript==

(function () {
  'use strict';

  // 之後換版號只要改這一行
  const UA =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148[MOMOSHOP version:2612.1.14';

  // true：用 App 的 UA 標頭重新抓頁面並換掉內容（伺服器端判斷需要這個）
  // false：只改前端的 navigator.userAgent
  const REFETCH_WITH_APP_UA = true;

  const SKIP_KEY = 'momo-app-ua-skip';
  const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const log = (...args) => console.log('[momo-app-ua]', ...args);

  // ---- 1. 前端：讓頁面腳本讀到 App 的 UA ----
  const overrides = {
    userAgent: UA,
    appVersion: UA.replace(/^Mozilla\//, ''),
    platform: 'iPhone',
    vendor: 'Apple Computer, Inc.',
    maxTouchPoints: 5,
    // iPhone 的 WebKit 沒有 userAgentData，避免網站從這裡認出 Chrome
    userAgentData: undefined,
  };

  for (const [name, value] of Object.entries(overrides)) {
    try {
      page.Object.defineProperty(page.Navigator.prototype, name, {
        get: () => value,
        configurable: true,
        enumerable: true,
      });
    } catch (e) {
      console.warn('[momo-app-ua] 無法覆寫 navigator.' + name, e);
    }
  }

  // ---- 2. 伺服器端：帶 App 的 UA 標頭重新抓這一頁 ----
  if (!REFETCH_WITH_APP_UA) return;
  if (window.top !== window.self) return; // 只處理最上層頁面，不處理 iframe

  // 上一次重抓失敗時會設這個旗標，這次就照原樣載入
  if (sessionStorage.getItem(SKIP_KEY)) {
    sessionStorage.removeItem(SKIP_KEY);
    log('上次重抓失敗，這次顯示原本的頁面');
    return;
  }

  // 先把原本（電腦版）的畫面藏起來，避免換頁前閃一下。
  // 注意：不能用 window.stop()，它會讓之後換上去的頁面載不到 CSS 和 JS（v1.1 跑版的原因）。
  const hide = document.createElement('style');
  hide.textContent = 'html{visibility:hidden!important}';
  (document.head || document.documentElement).appendChild(hide);

  // 擋掉原本（電腦版）頁面的所有 <script>，不讓它的程式跑起來。
  // 否則電腦版的程式先啟動的話，換頁後它還活著，會把畫面畫回「APP限定」
  // （v1.2 第一次進去失敗、重新整理才成功的原因）。
  const blocker = new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeName === 'SCRIPT') node.type = 'javascript/blocked';
      }
    }
  });
  blocker.observe(document, { childList: true, subtree: true });

  // 原本頁面的程式已經被擋掉了，失敗時要重新載入才能看到原本的頁面
  const showOriginal = (reason) => {
    console.warn('[momo-app-ua] 重抓失敗：' + reason + '，重新載入原本的頁面');
    blocker.disconnect();
    sessionStorage.setItem(SKIP_KEY, '1');
    location.reload();
  };

  const replaceDocument = (html) => {
    blocker.disconnect();
    // 保險起見，清掉原本頁面可能留下的 Next.js / webpack 全域狀態
    try {
      delete page.__next_f;
      for (const key of Object.keys(page)) {
        if (key.startsWith('webpackChunk')) delete page[key];
      }
    } catch (e) {
      /* 不影響 */
    }
    document.open();
    document.write(html);
    document.close();
    log('已換成 App UA 取得的頁面');
  };

  GM_xmlhttpRequest({
    method: 'GET',
    url: location.href,
    headers: {
      'User-Agent': UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
    timeout: 20000,
    onload: (res) => {
      const type = (res.responseHeaders || '').match(/^content-type:\s*([^\r\n;]+)/im);
      if (res.status < 200 || res.status >= 400) return showOriginal('HTTP ' + res.status);
      if (type && !/html/i.test(type[1])) return showOriginal('不是 HTML（' + type[1] + '）');
      if (!res.responseText) return showOriginal('內容是空的');

      const html = res.responseText;
      log('已用 App UA 取得頁面，長度', html.length);

      // 等原本的頁面解析完再換，避免跟瀏覽器的解析器打架
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => replaceDocument(html), { once: true });
      } else {
        replaceDocument(html);
      }
    },
    onerror: () => showOriginal('連線錯誤'),
    ontimeout: () => showOriginal('逾時'),
  });
})();
