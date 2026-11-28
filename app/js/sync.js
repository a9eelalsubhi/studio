/* ============ مزامنة بدون كلمة سر: الرابط هو المفتاح ============
   - أول ما تفتح مدار يتولد مفتاح سري عشوائي ويدخل في رابطك: …/#/home&k=مفتاح
   - أي جهاز يفتح نفس الرابط = نفس بياناتك، تلقائياً. بدون حساب وبدون كلمة سر.
   - البيانات تتشفر في جهازك (AES-GCM) قبل ما تطلع، والسيرفر يشوف نص مشفر بس.
     لا أصيل ولا غيره يقدر يقرأها. المفتاح ما ينرسل أبداً (يبقى بعد # في الرابط).
   - أول ربط جهاز فيه بيانات: ندمج. بعدها آخر تعديل يكسب.                        */
(function (root) {
  'use strict';
  const URL_ = 'https://iorqgtgszskthfsmizxo.supabase.co/rest/v1/rpc/';
  const APIKEY = 'sb_publishable_yZ_LEuSqMeaGrx6vIDwNDw_9G11enWg';
  const S = root.Store;
  const K_LS = 'studio.linkkey', JOINED = 'studio.linkjoined';
  let secret = null, id = null, aes = null, applying = false, pushTimer = null, state = 'idle', started = false;
  const listeners = [];
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const b64u = buf => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  function setState(s) { state = s; listeners.forEach(f => f(s)); }
  async function rpc(fn, body) {
    const r = await fetch(URL_ + fn, { method: 'POST', headers: { apikey: APIKEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('sync ' + r.status); return r.json();
  }
  const enc = new TextEncoder(), dec = new TextDecoder();
  async function derive(sec) {
    const h = await crypto.subtle.digest('SHA-256', enc.encode('madar-id:' + sec));
    id = 'k_' + b64u(h).slice(0, 32);
    const kb = await crypto.subtle.digest('SHA-256', enc.encode('madar-enc:' + sec));
    aes = await crypto.subtle.importKey('raw', kb, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function seal(obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, enc.encode(JSON.stringify(obj))); return { e: 1, iv: b64u(iv), ct: b64u(ct) }; }
  async function open(box) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, aes, unb64(box.ct)); return JSON.parse(dec.decode(pt)); }

  // المفتاح في الرابط (بعد #) — نرجّعه دايماً لو انشال
  const keyFromHash = () => (location.hash.match(/[&#?]k=([A-Za-z0-9_-]{16,})/) || [])[1] || null;
  function ensureHash() {
    if (!secret || keyFromHash() === secret) return;
    const base = location.hash.replace(/[&?]?k=[A-Za-z0-9_-]*/, '') || '#/home';
    history.replaceState(null, '', location.pathname + location.search + base + '&k=' + secret);
    updateManifest();
  }
  // التطبيق المثبت يفتح على نفس الرابط (عشان الآيفون يفصل تخزين التطبيق عن سفاري)
  function updateManifest() {
    try {
      const link = document.querySelector('link[rel="manifest"]'); if (!link) return;
      const abs = p => new URL(p, location.href).href;
      const nm = (S.data.name || '').trim(); const m = { name: nm ? 'مدار ' + nm : 'مدار', short_name: (/^(عبد|أبو|ابو|أم|ام)$/.test(nm.split(/\s+/)[0]) ? nm.split(/\s+/).slice(0, 2).join(' ') : nm.split(/\s+/)[0]) || 'مدار', lang: 'ar', dir: 'rtl', display: 'standalone', start_url: location.href.replace(/#\/\w+/, '#/home'), scope: abs('./'), background_color: '#0a1330', theme_color: '#0a1330',
        icons: [192, 512].map(s => ({ src: (window.__brandIcons && window.__brandIcons[s]) || abs('assets/img/icon-' + s + '.png'), sizes: s + 'x' + s, type: 'image/png', purpose: 'any' })) };
      const u = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' }));
      link.href = u;
    } catch (e) { }
  }

  function mergeData(a, b) {
    // a = السحابة، b = هذا الجهاز
    const out = JSON.parse(JSON.stringify(a));
    const byKey = (arrA, arrB, key) => {
      const m = new Map(); (arrA || []).forEach(x => m.set(key(x), x));
      (arrB || []).forEach(x => { const k = key(x), y = m.get(k); if (!y) m.set(k, x); else m.set(k, mergeItem(y, x)); });
      return [...m.values()];
    };
    const mergeItem = (x, y) => {
      const z = Object.assign({}, x, y);
      // المحاضرات: أي ✓ في أي جهاز تبقى
      ['study', 'rev', 'mcq', 'done'].forEach(k => { if (k in x || k in y) z[k] = !!(x[k] || y[k]); });
      if (x.at || y.at) z.at = Object.assign({}, x.at, y.at);
      return z;
    };
    out.events = byKey(a.events, b.events, x => x.id);
    out.tasks = byKey(a.tasks, b.tasks, x => x.id);
    out.notes = byKey(a.notes, b.notes, x => x.id);
    out.widgets = byKey(a.widgets, b.widgets, x => x.id);
    out.removedLectures = [...new Set([...(a.removedLectures || []), ...(b.removedLectures || [])])];
    const gone = new Set(out.removedLectures);
    out.lectures = byKey(a.lectures, b.lectures, x => (x.module || '') + '|' + (x.title || '').toLowerCase().trim()).filter(x => !gone.has((x.module || '') + '|' + (x.title || '').toLowerCase().trim()));
    const hl = Object.assign({}, a.habitLog);
    Object.entries(b.habitLog || {}).forEach(([d, v]) => {
      hl[d] = Object.assign({}, hl[d]);
      Object.entries(v).forEach(([h, n]) => { hl[d][h] = Math.max(+hl[d][h] || 0, +n || 0); });
    });
    out.habitLog = hl;
    out.notified = Object.assign({}, a.notified, b.notified);
    return out;
  }

  async function pull() {
    if (!id) return;
    if (!navigator.onLine) { setState('offline'); return; }
    try {
      const rows = await rpc('madar_get', { p_code: id }), remote = rows && rows[0];
      const local = S.data._updated || '1970-01-01T00:00:00Z';
      if (!remote) { await push(true); return; }
      if (new Date(remote.updated_at) > new Date(local)) {
        const data = await open(remote.data);
        applying = true;
        S.replace(Object.assign({}, data, { _updated: remote.updated_at, notified: Object.assign({}, data.notified, S.data.notified) }));
        applying = false;
      } else if (new Date(local) > new Date(remote.updated_at)) { await push(true); return; }
      setState('ok');
    } catch (e) { applying = false; setState('error'); }
  }
  async function push(now) {
    if (!id) return;
    clearTimeout(pushTimer);
    const go = async () => {
      if (!navigator.onLine) { setState('offline'); return; }
      try { setState('syncing'); const t = S.data._updated || new Date().toISOString(); await rpc('madar_put', { p_code: id, p_data: await seal(S.data), p_updated: t }); setState('ok'); }
      catch (e) { setState('error'); }
    };
    if (now) return go(); pushTimer = setTimeout(go, 1000);
  }
  // أول ربط: لو الجهاز فيه بيانات والسحابة فيها بيانات، ندمجها
  async function join() {
    try {
      const rows = await rpc('madar_get', { p_code: id }), remote = rows && rows[0];
      if (remote) { const data = await open(remote.data); const now = new Date().toISOString(); applying = true; S.replace(Object.assign(mergeData(data, S.data), { _updated: now })); applying = false; }
      else S.data._updated = new Date().toISOString();
      ls.set(JOINED, id); await push(true);
    } catch (e) { applying = false; setState('error'); }
  }
  async function useSecret(sec, isNew) {
    secret = sec; ls.set(K_LS, sec); await derive(sec); ensureHash();
    if (ls.get(JOINED) !== id) await join(); else await pull();
  }
  async function start() {
    if (started) return true; started = true;
    if (!(root.crypto && crypto.subtle)) { setState('error'); return true; }
    const fromLink = keyFromHash(), saved = ls.get(K_LS);
    let sec = fromLink || saved;
    if (!sec) sec = b64u(crypto.getRandomValues(new Uint8Array(16)));
    await useSecret(sec);
    S.onChange(() => { if (applying || !id) return; S.data._updated = new Date().toISOString(); push(); });
    addEventListener('hashchange', ensureHash);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
    addEventListener('online', () => pull());
    setInterval(() => { if (!document.hidden) pull(); }, 10000);
    return true;
  }

  // ---------- ربط جهاز ثاني: رابط + QR ----------
  const link = () => location.href.replace(/#\/\w+/, '#/home');
  function loadQR() { return window.qrcode ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  async function openShare() {
    let d = document.getElementById('linkDlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'linkDlg'; d.className = 'sheet';
      d.innerHTML = '<form method="dialog"><header class="sheet-h"><h2>افتح مدار في جهاز ثاني</h2><button value="cancel" class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>' +
        '<p class="muted" style="margin:0 0 12px">صوّر الرمز بكاميرا جوالك، أو انسخ الرابط وافتحه. أي جهاز يفتح رابطك يتزامن معك تلقائياً، بدون كلمة سر.</p>' +
        '<div class="lk-qr" id="lkQr"></div><div class="lk-row"><input class="mini-input" id="lkUrl" readonly dir="ltr"><button type="button" class="btn sm" id="lkCopy">نسخ</button></div>' +
        '<p class="muted small" style="margin:10px 0 0">🔒 بياناتك مشفرة بمفتاح داخل رابطك. لا تشاركه إلا مع أجهزتك.</p>' +
        '<details class="lk-adv"><summary>متقدم</summary><button type="button" class="btn sm ghost" id="lkNew">رابط جديد (يفصل هذا الجهاز عن الباقي)</button></details></form>';
      document.body.appendChild(d);
      d.querySelector('#lkCopy').onclick = async () => { try { await navigator.clipboard.writeText(link()); d.querySelector('#lkCopy').textContent = 'انتسخ ✓'; } catch (e) { d.querySelector('#lkUrl').select(); } };
      d.querySelector('#lkNew').onclick = async () => { if (!confirm('تسوي رابط جديد؟ الأجهزة الثانية تبقى على الرابط القديم وما تتزامن مع هذا الجهاز.')) return; await useSecret(b64u(crypto.getRandomValues(new Uint8Array(16)))); openShare(); };
    }
    d.querySelector('#lkUrl').value = link(); d.querySelector('#lkCopy').textContent = 'نسخ';
    if (!d.open) d.showModal();
    try { await loadQR(); const q = qrcode(0, 'M'); q.addData(link()); q.make(); d.querySelector('#lkQr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { d.querySelector('#lkQr').textContent = ''; }
  }

  root.Sync = {
    start, pull, push, openShare, link, updateManifest,
    login: async () => true, logout: () => { },
    get code() { return id; }, get signedIn() { return !!id; }, get state() { return state; },
    onState(fn) { listeners.push(fn); fn(state); }
  };
  document.addEventListener('click', e => { if (e.target.closest('#syncState')) openShare(); });
  // نبدأ على طول
  start();
})(window);
