/* يخلي مدار يشتغل بدون نت: يحفظ ملفات التطبيق في الجهاز */
const CACHE = 'studio-v35';
const FILES = ["./", "index.html", "manifest.webmanifest", "css/calendar.css", "css/layout.css", "css/scenes.css", "css/sky.css", "css/style.css", "css/theme.css", "css/widgets.css", "css/designer.css", "css/signature.css", "css/phone.css", "js/app.js", "js/phone.js", "js/brain.js", "js/brand.js", "js/custom.js", "js/links.js", "js/parser.js", "js/pulse.js", "js/prayer.js", "js/prayloc.js", "js/sky.js", "js/store.js", "js/sync.js", "js/plan.js", "js/theme.js", "js/widgets/basic.js", "js/widgets/creator.js", "js/widgets/cards.js", "js/widgets/gym.js", "js/widgets/hifz.js", "../engine/study/cards.js", "../engine/study/quran.js", "js/widgets/deen.js", "js/widgets/fun.js", "js/widgets/health.js", "js/widgets/icons.js", "js/widgets/art.js", "js/widgets/life.js", "js/widgets/money.js", "js/widgets/prod.js", "js/put.js", "js/skills.js", "js/files.js", "js/reader.js", "../engine/ocr/ocr.js", "../engine/agent/understand.js", "js/designer.js", "js/dz-app.js", "assets/img/icon-180.png", "assets/img/icon-192.png", "assets/img/icon-512.png", "../engine/agent/agent.js", "../engine/agent/crew.js", "../engine/agent/talk.js", "../engine/agent/nlu.js", "../engine/prayer.js"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('studio-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // شعارات الفرق: تنحفظ أول مرة وبعدها تطلع بدون نت
  if (url.hostname === 'a.espncdn.com') {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res;
    })));
    return;
  }
  // المكتبات وقارئ الصور: نسختها ثابتة، تنحفظ مرة وحدة وما تتمسح مع التحديثات
  // نجيبها دايماً بـ cors: نفس الملف يطلبه وسم script ثم العامل، والنسخة المبهمة ما يقبلها العامل
  if (url.hostname === 'cdnjs.cloudflare.com' || (url.hostname === 'cdn.jsdelivr.net' && url.pathname.startsWith('/npm/onnxruntime-web@'))) {
    e.respondWith(caches.open('madar-lib-1').then(c => c.match(url.href).then(r => r || fetch(url.href, { mode: 'cors', credentials: 'omit' }).then(res => { if (res.ok) c.put(url.href, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== location.origin || /\/ocr\/.*\.(onnx|txt)$/.test(url.pathname)) return; // النماذج يحفظها js/files.js بنفسه
  // النت أولاً (عشان التحديثات توصلك)، وإذا ما فيه نت → النسخة المحفوظة
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus() : self.clients.openWindow('./')));
});
