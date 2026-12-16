/* ==========================================================================
   ahmet-arici.github.io — ortak script
   Tüm sayfalarda <script src="assets/site.js" defer></script> ile yüklenir.
   - Ana sayfa dışındaki sayfalara "← ana sayfa" butonu ekler
   - <html data-theme="..."> olan sayfalara tema düğmesi ekler
   - PWA için service worker'ı kaydeder
   - Site.copy(text) ve Site.toast(msg) yardımcılarını sağlar
   ========================================================================== */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var THEME_KEY = 'tema';
  // Sitenin kök adresi: bu dosya /assets/site.js olduğu için bir üst klasör.
  // (404 sayfası /a/b/c gibi derin adreslerde de açılabildiği için göreli yol kullanılmaz.)
  var ROOT = new URL('../', (d.currentScript && d.currentScript.src) || location.href).href;

  // ---- Ana sayfa butonu ----
  var here = location.href.split(/[?#]/)[0];
  var isHome = here === ROOT || here === ROOT + 'index.html';
  if (!isHome && !d.querySelector('.ahm-home')) {
    var st = d.createElement('style');
    st.textContent =
      ".ahm-home{position:fixed;top:12px;left:12px;z-index:2147483000;font:700 11px/1 'Space Mono','Courier New',monospace;" +
      "letter-spacing:.04em;color:#f0ece4;background:rgba(14,14,14,.82);border:1px solid #2a2a2a;border-radius:6px;" +
      "padding:7px 11px;text-decoration:none;opacity:.7;transition:opacity .15s,border-color .15s,color .15s;" +
      "-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}" +
      ".ahm-home:hover,.ahm-home:focus-visible{opacity:1;border-color:#c8f35a;color:#c8f35a}" +
      "@media print{.ahm-home{display:none}}";
    d.head.appendChild(st);
    var a = d.createElement('a');
    a.href = ROOT; a.className = 'ahm-home';
    a.setAttribute('aria-label', 'Ana sayfaya dön');
    a.innerHTML = '&larr; ana sayfa';
    d.body.appendChild(a);
  }

  // ---- Tema ----
  // Sayfa açılırken titreme olmasın diye tema, <head> içindeki küçük bir
  // satır içi script ile önceden ayarlanır. Burada sadece düğme eklenir.
  if (root.hasAttribute('data-theme')) {
    var btn = d.createElement('button');
    btn.className = 'theme-toggle';
    var sync = function () {
      var dark = root.dataset.theme !== 'light';
      btn.textContent = dark ? '☀' : '☾';
      btn.title = dark ? 'Açık temaya geç' : 'Koyu temaya geç';
      btn.setAttribute('aria-label', btn.title);
      var m = d.querySelector('meta[name="theme-color"]');
      if (m) m.content = dark ? '#0e0e0e' : '#f4f2ec';
    };
    btn.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (e) {}
      sync();
      d.dispatchEvent(new CustomEvent('themechange', { detail: root.dataset.theme }));
    });
    sync();
    // Sayfa isterse düğmeyi kendi yerine koyar: <span data-theme-slot></span>
    (d.querySelector('[data-theme-slot]') || d.body).appendChild(btn);
  }

  // ---- Kopyalama ve bildirim ----
  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = d.querySelector('.toast') || d.createElement('div');
      if (!toastEl.parentNode) {
        toastEl.className = 'toast';
        d.body.appendChild(toastEl);
      }
      toastEl.setAttribute('role', 'status');
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1500);
  }
  function copy(text, msg) {
    if (text == null || text === '') return Promise.resolve(false);
    var done = function () { toast(msg || 'Kopyalandı'); return true; };
    var fallback = function () {
      var ta = d.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      d.body.appendChild(ta); ta.select();
      var ok = false; try { ok = d.execCommand('copy'); } catch (e) {}
      ta.remove();
      return ok ? done() : (toast('Kopyalanamadı'), false);
    };
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(done, fallback);
    }
    return Promise.resolve(fallback());
  }
  window.Site = { copy: copy, toast: toast };

  // ---- PWA: service worker ----
  if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(ROOT + 'sw.js', { scope: ROOT }).catch(function () {});
    });
  }
})();
