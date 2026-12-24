/* ==========================================================================
   ahmetarici.tr — service worker (PWA, çevrimdışı çalışma)

   ÖNEMLİ: Yeni bir sayfa eklediğinde PRECACHE listesine ekle ve VERSION'ı
   artır. VERSION değişmezse kullanıcıların tarayıcısı eski önbelleği tutar.

   Strateji:
   - Sayfalar (HTML): önce ağ, ağ yoksa önbellek  → çevrimiçiyken hep güncel
   - CSS/JS/görsel:   önbellekten hemen ver, arkada güncelle (stale-while-revalidate)
   - Google Fonts ve CDN kütüphaneleri: ilk kullanımda önbelleğe alınır
   ========================================================================== */
const VERSION = 'v18-2026-12-24';
const PRECACHE = 'precache-' + VERSION;
const RUNTIME = 'runtime-' + VERSION;
const EXTERNAL = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com'];

const FILES = [
  './',
  'favicon.svg',
  'og-image.png',
  'manifest.webmanifest',
  'assets/style.css',
  'assets/site.js',
  'assets/vendor/qrcode.js',
  'assets/sudoku/style.css',
  'assets/sudoku/js/app.js',
  'assets/sudoku/js/engine.js',
  'assets/sudoku/js/hints.js',
  'assets/sudoku/js/motif.js',
  'assets/sudoku/js/print.js',
  'assets/sudoku/js/storage.js',
  'assets/sudoku/js/worker.js',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',
  '2048.html',
  '404.html',
  'adam-asmaca.html',
  'atbash.html',
  'baglantilar.html',
  'beck-testleri.html',
  'bioritm.html',
  'birim-cevirici.html',
  'dama.html',
  'tavla.html',
  'destek-bilgisi.html',
  'dogum-haritasi.html',
  'donanim-testi.html',
  'hafiza.html',
  'index.html',
  'gorsel-araclari.html',
  'iq-test.html',
  'kdv-hesaplayici.html',
  'maas-hesaplama.html',
  'karsilastir.html',
  'klavye-hiz.html',
  'komut-kilavuzu.html',
  'metin-araclari.html',
  'minesweeper.html',
  'pdf-araclari.html',
  'pomodoro.html',
  'qr-kod.html',
  'renk-paleti.html',
  'satranc.html',
  'sayi-oyunlari.html',
  'ses-yazi.html',
  'sifre-uretici.html',
  'solitaire.html',
  'subnet-hesaplayici.html',
  'sudoku.html',
  'tarih-hesaplayici.html',
  'tetris.html',
  'wordle.html',
  'xox.html',
  'yilan.html'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    // Tek bir dosya hata verse bile kurulum devam etsin
    await Promise.all(FILES.map(f => cache.add(new Request(f, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = [PRECACHE, RUNTIME];
    for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

const OFFLINE_HTML = `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Çevrimdışı</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0e0e0e;color:#f0ece4;font:15px system-ui;text-align:center;padding:1rem">
<div><div style="font:700 48px monospace;color:#c8f35a">⚡ çevrimdışı</div><p style="color:#888">Bu sayfa henüz cihazına kaydedilmemiş. İnternete bağlanınca tekrar dene.</p>
<a href="./" style="color:#c8f35a">← Ana sayfa</a></div></body></html>`;

async function networkFirst(req) {
  const cache = await caches.open(RUNTIME);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    return new Response(OFFLINE_HTML, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

async function staleWhileRevalidate(req, event) {
  const cache = await caches.open(RUNTIME);
  const hit = await caches.match(req);
  const update = fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
    return res;
  }).catch(() => hit);
  if (hit) { event.waitUntil(update.catch(() => {})); return hit; }
  return update;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') { event.respondWith(networkFirst(req)); return; }
  if (url.origin === self.location.origin || EXTERNAL.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req, event));
  }
});
