/* ==========================================================================
   ahmetarici.tr — ortak script
   Tüm sayfalarda <script src="assets/site.js" defer></script> ile yüklenir.
   - Ana sayfa dışındaki sayfalara "← ana sayfa" butonu ekler
   - <html data-theme="..."> olan sayfalara tema düğmesi ekler
   - PWA için service worker'ı kaydeder
   - Site.copy(text) ve Site.toast(msg) yardımcılarını sağlar
   - GOATCOUNTER doluysa gizliliğe saygılı ziyaretçi sayacını yükler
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
      ".ahm-home{position:fixed;top:14px;left:14px;z-index:2147483000;display:inline-flex;align-items:center;gap:6px;" +
      "font:700 13.5px/1 'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',sans-serif;color:#0f172a;background:#fff;" +
      "border:1px solid #e3e8f0;border-radius:12px;padding:0 14px;height:40px;text-decoration:none;" +
      "box-shadow:0 1px 2px rgba(15,23,42,.04),0 10px 30px -14px rgba(15,23,42,.18);transition:color .15s,border-color .15s}" +
      ".ahm-home:hover,.ahm-home:focus-visible{color:#2563eb;border-color:#c7d7fe}" +
      "@media (max-width:600px){.ahm-home{width:40px;padding:0;justify-content:center}.ahm-home .tx{display:none}.ahm-home .ar{font-size:17px}}" +
      "@media print{.ahm-home{display:none}}" +
      ":where([data-theme=dark]) .ahm-home{background:#111a2c;color:#e8ecf4;border-color:#22304d}" +
      ":where([data-theme=dark]) .ahm-home:hover{color:#6ea8ff;border-color:rgba(110,168,255,.38)}";
    d.head.appendChild(st);
    var a = d.createElement('a');
    a.href = ROOT; a.className = 'ahm-home';
    a.setAttribute('aria-label', 'Ana sayfaya dön');
    a.innerHTML = '<span class="ar" aria-hidden="true">&larr;</span><span class="tx">Ana sayfa</span>';
    d.body.appendChild(a);
  }

  // ---- Tema ----
  // Sayfa açılırken titreme olmasın diye tema, <head> içindeki küçük bir
  // satır içi script ile önceden ayarlanır. Burada sadece düğme eklenir.
  if (root.hasAttribute('data-theme')) {
    // Temel görünüm (sıfır özgüllük): style.css kullanan sayfalarda onun kuralları geçerli olur,
    // kendi CSS'i olan eski oyun sayfalarında da düğme düzgün görünür.
    var ts = d.createElement('style');
    ts.textContent =
      ":where(.theme-toggle){position:fixed;top:14px;right:14px;z-index:2147483000;width:40px;height:40px;border-radius:12px;" +
      "border:1px solid #e3e8f0;background:#fff;color:#0f172a;cursor:pointer;font-size:15px;line-height:1;" +
      "display:grid;place-items:center;padding:0;box-shadow:0 1px 2px rgba(15,23,42,.04),0 10px 30px -14px rgba(15,23,42,.18);" +
      "transition:color .15s,border-color .15s}" +
      ":where(.theme-toggle):hover{color:#2563eb;border-color:#c7d7fe}" +
      ":where([data-theme=dark]) :where(.theme-toggle){background:#111a2c;color:#e8ecf4;border-color:#22304d}" +
      ":where([data-theme=dark]) :where(.theme-toggle):hover{color:#6ea8ff}" +
      "@media print{.theme-toggle{display:none}}";
    d.head.insertBefore(ts, d.head.firstChild);
    var btn = d.createElement('button');
    btn.className = 'theme-toggle';
    var sync = function () {
      var dark = root.dataset.theme !== 'light';
      btn.textContent = dark ? '☀' : '☾';
      btn.title = dark ? 'Açık temaya geç' : 'Koyu temaya geç';
      btn.setAttribute('aria-label', btn.title);
      var m = d.querySelector('meta[name="theme-color"]');
      if (m) m.content = dark ? '#0b1020' : '#f6f7fb';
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

  // ---- Son kullanılanlar ----
  // Ana sayfadaki "Son kullandıkların" bölümü için açılan sayfaları hatırlar (sadece bu tarayıcıda).
  if (!isHome && here.indexOf(ROOT) === 0 && /\.html$/.test(here) && !/404\.html$/.test(here)) {
    try {
      var page = here.slice(ROOT.length), RK = 'sonKullanilan';
      var list = JSON.parse(localStorage.getItem(RK) || '[]').filter(function (x) { return x && x.p !== page; });
      list.unshift({ p: page, t: Date.now() });
      localStorage.setItem(RK, JSON.stringify(list.slice(0, 8)));
    } catch (e) {}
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

  // ---- Taşan sekme çubukları: kaydırma okları ----
  // Sekmeler satıra sığmazsa iki uca ‹ › düğmesi eklenir, fare tekerleği yatay kaydırır,
  // seçili sekme görünür alana getirilir.
  function scrollTabs(bar) {
    if (bar._st) return; bar._st = true;
    var mk = function (dir) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = 'tabs-arrow ' + (dir < 0 ? 'l' : 'r');
      b.textContent = dir < 0 ? '‹' : '›'; b.tabIndex = -1;
      b.setAttribute('aria-label', dir < 0 ? 'Sola kaydır' : 'Sağa kaydır');
      b.addEventListener('click', function (e) { e.stopPropagation(); bar.scrollBy({ left: dir * bar.clientWidth * .7, behavior: 'smooth' }); });
      return b;
    };
    var L = mk(-1), R = mk(1);
    var upd = function () {
      var over = bar.scrollWidth - bar.clientWidth > 2;
      if (over && !L.parentNode) { bar.insertBefore(L, bar.firstChild); bar.appendChild(R); }
      if (!over && L.parentNode) { L.remove(); R.remove(); }
      bar.classList.toggle('tabs-scroll', over);
      L.classList.toggle('off', bar.scrollLeft < 4);
      R.classList.toggle('off', bar.scrollLeft > bar.scrollWidth - bar.clientWidth - 4);
    };
    bar.addEventListener('scroll', upd, { passive: true });
    bar.addEventListener('wheel', function (e) {
      if (!bar.classList.contains('tabs-scroll') || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault(); bar.scrollBy({ left: e.deltaY });
    }, { passive: false });
    bar.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.tab');
      if (t && bar.classList.contains('tabs-scroll')) {
        var tr = t.getBoundingClientRect(), br = bar.getBoundingClientRect(), pad = 36;
        if (tr.left < br.left + pad) bar.scrollBy({ left: tr.left - br.left - pad, behavior: 'smooth' });
        else if (tr.right > br.right - pad) bar.scrollBy({ left: tr.right - br.right + pad, behavior: 'smooth' });
      }
    });
    if (window.ResizeObserver) new ResizeObserver(upd).observe(bar); else window.addEventListener('resize', upd);
    upd();
    var act = bar.querySelector('.tab.active');
    if (act && bar.classList.contains('tabs-scroll')) bar.scrollLeft = Math.max(0, act.offsetLeft - bar.clientWidth / 2 + act.offsetWidth / 2);
  }
  var initTabs = function () { Array.prototype.forEach.call(d.querySelectorAll('.tabs'), scrollTabs); };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', initTabs); else initTabs();
  window.addEventListener('load', initTabs);

  // ---- Ziyaretçi sayacı (GoatCounter) ----
  // goatcounter.com'da ücretsiz hesap açınca aldığın kodu yaz. Örnek:
  //   https://ahmetarici.goatcounter.com  ->  GOATCOUNTER = 'ahmetarici'
  // Boş bırakılırsa hiçbir şey yüklenmez. GoatCounter çerez kullanmaz ve
  // kişisel veri toplamaz; sadece sayfa görüntülenme sayısını tutar.
  var GOATCOUNTER = 'ahmet-arici';
  var localHost = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
  if (GOATCOUNTER && !localHost && location.protocol === 'https:') {
    var gc = d.createElement('script');
    gc.async = true;
    gc.src = 'https://gc.zgo.at/count.js';
    gc.setAttribute('data-goatcounter', 'https://' + GOATCOUNTER + '.goatcounter.com/count');
    d.head.appendChild(gc);
  }

  // ---- PWA: service worker ----
  if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(ROOT + 'sw.js', { scope: ROOT }).catch(function () {});
    });
  }
})();
