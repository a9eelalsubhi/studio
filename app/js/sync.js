/* ============ مزامنة بدون كلمة سر: الرابط هو المفتاح ============
   - أول ما تفتح مدار يتولد مفتاح سري عشوائي ويدخل في رابطك: …/#/home&k=مفتاح
   - أي جهاز يفتح نفس الرابط = نفس بياناتك، تلقائيًا. بدون حساب وبدون كلمة سر.
   - البيانات تتشفر في جهازك (AES-GCM) قبل ما تطلع، والسيرفر يشوف نص مشفر بس.
     لا أصيل ولا غيره يقدر يقرأها. المفتاح ما ينرسل أبدًا (يبقى بعد # في الرابط).
   - كل تعديل له نسخة أساس: لو عدّلت من جهازين مع بعض ندمج التعديلين وما يضيع واحد.
   - لو فتحت رابط موقع ثاني ما نخلط بياناتك فيه أبدًا: نسألك، وموقعك يبقى محفوظ وترجع له. */
(function (root) {
  'use strict';
  const URL_ = 'https://iorqgtgszskthfsmizxo.supabase.co/rest/v1/rpc/';
  const APIKEY = 'sb_publishable_yZ_LEuSqMeaGrx6vIDwNDw_9G11enWg';
  const S = root.Store;
  const K_LS = 'studio.linkkey', JOINED = 'studio.linkjoined';
  let secret = null, id = null, aes = null, applying = false, pushTimer = null, state = 'idle', started = false, changes = 0;
  const listeners = [];
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const b64u = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  function setState(s) { state = s; listeners.forEach(f => f(s)); }
  async function rpc(fn, body) {
    const r = await fetch(URL_ + fn, { method: 'POST', headers: { apikey: APIKEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: !!(body.p_data && body.p_data.ct.length < 55000) });
    if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch (e) { } throw new Error('sync ' + r.status + ' ' + m); }
    return r.json();
  }
  const enc = new TextEncoder(), dec = new TextDecoder();
  async function derive(sec) {
    const h = await crypto.subtle.digest('SHA-256', enc.encode('madar-id:' + sec));
    id = 'k_' + b64u(h).slice(0, 32);
    const kb = await crypto.subtle.digest('SHA-256', enc.encode('madar-enc:' + sec));
    aes = await crypto.subtle.importKey('raw', kb, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function seal(text) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, enc.encode(text)); return { e: 1, iv: b64u(iv), ct: b64u(ct) }; }
  async function open(box) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, aes, unb64(box.ct)); return JSON.parse(dec.decode(pt), (k, v) => k === '__proto__' ? undefined : v); }

  // المفتاح في الرابط (بعد #) — نرجّعه دايمًا لو انشال
  const keyFromHash = () => (location.hash.match(/[&#?]k=([A-Za-z0-9_-]{16,})/) || [])[1] || null;
  function ensureHash() {
    if (!secret) return;
    const q = location.search.replace(/([?&])u=\d+&?/, '$1').replace(/[?&]$/, ''); // «?u=» حق التحديث بس، ما يدخل في رابطه
    if (keyFromHash() !== secret || q !== location.search) {
      const base = location.hash.replace(/[&?]?k=[A-Za-z0-9_-]*/, '') || '#/home';
      history.replaceState(history.state, '', location.pathname + q + base + '&k=' + secret);
    }
    updateManifest();
  }
  // التطبيق المثبت لازم يفتح على نفس الرابط، لأن الآيفون يفصل تخزين التطبيق عن سفاري.
  // الآيفون: نشيل ملف manifest (في index.html) فيحفظ الرابط الحالي كامل بمفتاحه. أندرويد والكمبيوتر: manifest فيه الرابط.
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  let manUrl = '', manSig = '';
  function updateManifest() {
    try {
      const abs = p => new URL(p, location.href).href;
      const nm = (S.data.name || '').trim(), first = (/^(عبد|أبو|ابو|أم|ام)$/.test(nm.split(/\s+/)[0]) ? nm.split(/\s+/).slice(0, 2).join(' ') : nm.split(/\s+/)[0]) || 'مدار';
      const ti = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (ti) ti.content = first;
      const link = document.querySelector('link[rel="manifest"]'); if (!link) return;
      if (IOS) { link.remove(); return; }
      const m = { name: nm ? 'مدار ' + nm : 'مدار', short_name: first, lang: 'ar', dir: 'rtl', display: 'standalone', start_url: location.href.replace(/#\/\w+/, '#/home'), scope: abs('./'), background_color: '#0a1330', theme_color: '#0a1330',
        icons: [192, 512].map(s => ({ src: (window.__brandIcons && window.__brandIcons[s]) || abs('assets/img/icon-' + s + '.png'), sizes: s + 'x' + s, type: 'image/png', purpose: 'any' })) };
      const js = JSON.stringify(m); if (js === manSig) return; manSig = js;
      const u = URL.createObjectURL(new Blob([js], { type: 'application/manifest+json' }));
      link.href = u; if (manUrl) URL.revokeObjectURL(manUrl); manUrl = u;
    } catch (e) { }
  }

  // ---------- الدمج: b = آخر نسخة اتفقنا عليها، m = هذا الجهاز، t = السحابة ----------
  const isO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  function same(a, b) {
    if (a === b) return true; if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
    const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
    return ka.length === kb.length && ka.every(k => same(a[k], b[k]));
  }
  const ids = a => Array.isArray(a) && a.every(x => isO(x) && x.id != null);
  function m3(b, m, t, o, path) {
    if (same(m, t)) return m; if (same(b, m)) return t; if (same(b, t)) return m;
    if (m === undefined) return t; if (t === undefined) return m; // التعديل أقوى من الحذف
    if (Array.isArray(m) && Array.isArray(t)) {
      const B = Array.isArray(b) ? b : [];
      if (ids(m) && ids(t)) {
        const ix = a => new Map(a.map(x => [x.id, x])), mb = ix(ids(B) ? B : []), mm = ix(m), mt = ix(t), got = new Map();
        new Set([...mm.keys(), ...mt.keys()]).forEach(k => { const r = m3(mb.get(k), mm.get(k), mt.get(k), o, path + '/' + k); if (r !== undefined) got.set(k, r); });
        // الترتيب: اللي تغيّر ترتيبه عن الأساس يكسب، والجديد من الثاني يدخل بعد جاره
        const com = [...mb.keys()].filter(k => mm.has(k) && mt.has(k)), ord = a => a.map(x => x.id).filter(k => com.includes(k)).join();
        const [A, Z] = ord(m) !== com.join() ? [m, t] : [t, m], out = A.map(x => x.id).filter(k => got.has(k));
        Z.forEach((x, i) => { if (!got.has(x.id) || out.includes(x.id)) return; const p = i ? out.indexOf(Z[i - 1].id) : -1; out.splice(i && p < 0 ? out.length : p + 1, 0, x.id); });
        return out.map(k => got.get(k));
      }
      // مجموعات التمرين «80x8»: كل خانة لحالها، والتكرار فيها مقصود
      if ([...m, ...t].every(x => typeof x === 'string' && /^[\d.]+x[\d.]+/.test(x))) return Array.from({ length: Math.max(m.length, t.length) }, (_, i) => m[i] === undefined || m[i] === B[i] ? t[i] === undefined ? m[i] : t[i] : m[i]);
      if ([...m, ...t].every(x => typeof x === 'string')) return [...new Set([...m.filter(x => t.includes(x) || !B.includes(x)), ...t.filter(x => !B.includes(x))])];
      if (m.length === t.length && m.length === B.length) return m.map((x, i) => m3(B[i], x, t[i], o, path + '/' + i));
      return o.theirs ? t : m;
    }
    if (isO(m) && isO(t)) {
      const B = isO(b) ? b : {}, out = {};
      new Set([...Object.keys(t), ...Object.keys(m)]).forEach(k => { const r = m3(B[k], m[k], t[k], o, path + '/' + k); if (r !== undefined) out[k] = r; });
      return out;
    }
    // عداد العادات (كاسات الماء): زيادة الجهازين تنجمع
    if (/^\/habitLog\//.test(path) && typeof m === 'number' && typeof t === 'number') return b === undefined ? Math.max(m, t) : Math.max(0, m + t - (+b || 0));
    // عدّادات البطاقات والحفظ: «كم سوى اليوم» من الجهازين تنجمع
    if (/\/day\/[nr]\//.test(path) && typeof m === 'number' && typeof t === 'number') return o.nob ? Math.max(m, t) : m + t - (+b || 0);
    if (/\/log\/[\d-]+$/.test(path) && [m, t].every(x => /^[\d.]+(?:\|[\d.]+)+$/.test(x))) { const A = m.split('|'), Z = t.split('|'), O = String(b || '').split('|'); return A.map((x, i) => Math.round((o.nob ? Math.max(+x, +Z[i] || 0) : Math.max(0, +x + (+Z[i] || 0) - (+O[i] || 0))) * 1000) / 1000).join('|'); }
    return o.theirs ? t : m;
  }
  const merge = (b, m, t, o) => m3(b || undefined, m, t, Object.assign({ nob: !b }, o), '');
  const strip = d => { const o = Object.assign({}, d); S.META.concat('_w').forEach(k => delete o[k]); return o; };

  // آخر نسخة اتفقنا عليها مع السحابة (نص). تنحفظ في ذاكرة الملفات عشان ما تاخذ من مساحة المتصفح
  let base = null, tried = null, mixAt = 0;
  function setBase(text, rev) { base = { k: id, rev, s: text }; S.putFile('sync-base', base).catch(() => { }); }
  async function loadBase() { let b = null, tr = null; try { tr = await S.getFile('sync-tried'); } catch (e) { } if (tr && tr.k === S.data._k && !tried) tried = { w: tr.w, text: tr.text }; try { b = await S.getFile('sync-base'); } catch (e) { } base = b && b.k === S.data._k && b.rev === S.data._rev ? b : null; }
  const mine = () => !!id && S.data._k === id;
  function take(next, meta) { applying = true; try { S.replace(Object.assign({}, next, { _k: id }, meta), { raw: true }); } finally { applying = false; } }

  // موقع ما لمسه صاحبه: فاضي، أو فيه الأقسام الجاهزة بس
  const noId = (k, v) => k === 'id' ? undefined : v;
  function trivial() {
    const d = S.data, n = x => x && (Array.isArray(x) ? x.length : typeof x === 'object' ? Object.keys(x).length : 1);
    if ((d.name || '').trim() || ['events', 'tasks', 'lectures', 'subjects', 'notes', 'expenses', 'money', 'brand', 'titles', 'myThemes', 'offW', 'city', 'waterGoal', 'pin', 'pgOrd', 'blkPg'].some(k => n(d[k]))) return false;
    if (Object.values(d.habitLog || {}).some(n) || !same(d.habits, S.DEFAULT_HABITS)) return false;
    if (d.theme && Object.keys(d.theme).some(k => k === 'hidden' ? (d.theme.hidden || []).some(x => x !== 'exam') : d.theme[k] != null)) return false;
    const CT = (root.MW && root.MW.CATS) || [];
    if ((d.pages || []).some(p => p.hidden || (p.id !== 'home' && !CT.some(c => c[0] === p.id && c[1] === p.name)))) return false;
    return (d.widgets || []).every(w => {
      const def = root.MW && root.MW.get(w.type); if (!def) return false;
      const f = { id: 'x', type: w.type }; try { def.init && def.init(f, { D: d }); } catch (e) { return false; }
      const c = x => { const o = JSON.parse(JSON.stringify(x, noId)); ['page', 'col', 'title', 'type'].forEach(k => delete o[k]); Object.keys(o).forEach(k => { if (o[k] == null || (typeof o[k] === 'object' && !Object.keys(o[k]).length)) delete o[k]; }); return o; };
      return same(c(f), c(w));
    });
  }

  // ---------- جولة مزامنة وحدة: نجيب الجديد، ندمج، ونرفع ----------
  let running = null, again = false, wait = 0, nextAt = 0, wanted = root.top === root;
  function pull() { if (running) { again = true; return running; } running = cycle().finally(() => { running = null; if (again) { again = false; pull(); } }); return running; }
  async function cycle() {
    if (!id) return; const forId = id;
    if (!navigator.onLine) { setState('offline'); return; }
    try {
      if (!mine()) { await join(forId); cover(false); if (!mine()) return; }
      for (let i = 0; i < 5; i++) {
        const row = (await rpc('studio_get', { p_code: forId, p_since: S.data._rev || null }) || [])[0];
        if (id !== forId || !mine()) return;
        if (row && row.updated_at !== S.data._rev) {
          const remote = await open(row.data); if (id !== forId || !mine()) return;
          fold(remote, row.updated_at);
        }
        if (!S.data._dirty && row) break;
        if (!wanted && trivial()) break; // زائر يتفرج على الاستوديو بس: ما نرفع شي لين يعدّل أو ياخذ رابطه
        if (!row && !S.data.seen) S.data.seen = {}; // موقع جديد: بصمته لعدّادات pulse.js
        setState('syncing');
        const at = changes, w = b64u(crypto.getRandomValues(new Uint8Array(9))), text = JSON.stringify(strip(S.data));
        tried = { w, text }; S.putFile('sync-tried', { k: id, w, text }).catch(() => { }); // لو تقفلت الصفحة قبل ما يوصل الرد نعرف إنها رفعتنا
        const r = (await rpc('studio_put', { p_code: forId, p_data: await seal(JSON.stringify(Object.assign(JSON.parse(text), { _w: w }))), p_base: S.data._rev || null }))[0];
        if (id !== forId || !mine()) return;
        if (!r.ok) continue; // جهاز ثاني سبقنا: نجيب تعديله وندمج
        S.data._rev = r.updated_at; if (changes === at) S.data._dirty = false; S.persist(); setBase(text, r.updated_at); tried = null;
        if (!S.data._dirty) break;
      }
      wait = 0; setState('ok');
    } catch (e) {
      applying = false; wait = Math.min(120000, (wait || 7500) * 2); nextAt = Date.now() + wait; setState('error');
      if (/too large/.test(e.message) && !cycle.big) { cycle.big = 1; root.MW && root.MW.util.toast('موقعك صار أكبر من حد المزامنة. محفوظ في جهازك، بس ما يوصل لأجهزتك الثانية.'); }
    }
  }
  function fold(remote, rev) {
    const ack = tried && remote._w === tried.w, d = S.data, was = d._updated, t = strip(remote), m = strip(d), text = JSON.stringify(t);
    let next = t;
    if (ack) next = merge(JSON.parse(tried.text), m, t); // رفعتنا وصلت بس الرد ضاع
    else if (!d._rev && was && d._dirty === undefined) { if (new Date(was) > new Date(rev)) next = m; } // نسخة قديمة من الموقع: آخر تعديل يكسب
    else if (d._dirty) next = merge(base && base.rev === d._rev ? JSON.parse(base.s) : null, m, t);
    tried = null;
    if (same(next, m)) { d._rev = rev; d._dirty = !same(next, t); S.persist(); }
    else take(next, { _rev: rev, _dirty: !same(next, t), _updated: new Date().toISOString() });
    setBase(text, rev);
  }
  // جهاز ما عنده موقع الرابط للحين
  async function join(forId) {
    const row = (await rpc('studio_get', { p_code: forId }) || [])[0], remote = row ? strip(await open(row.data)) : null;
    if (id !== forId) return;
    const foreign = S.data._k && S.data._k !== forId;
    if (!remote) { if (foreign) throw new Error('no site'); S.data._k = id; S.data._dirty = true; delete S.data._rev; S.persist(); return; }
    const m = strip(S.data), next = foreign || trivial() ? remote : merge(null, m, remote, { theirs: true });
    take(next, { _rev: row.updated_at, _dirty: !same(next, remote) }); setBase(JSON.stringify(remote), row.updated_at);
  }
  function push(now) { clearTimeout(pushTimer); if (now) return pull(); pushTimer = setTimeout(pull, 1000); }

  // ---------- موقعي والمواقع الثانية ----------
  const PREV = 'studio.prev', SWAP = 'studio.swap', ICON = 'studio.icon';
  // أيقونة التطبيق المثبت مربوطة برابط قديم: نتذكر الرابط الجديد
  const swap = to => { const ic = ls.get(ICON) || secret; if (ic) ls.set(SWAP, ic === to ? '' : ic + '>' + to); };
  async function bind(sec) { const o = [secret, id, aes]; secret = sec; await derive(sec); return () => { [secret, id, aes] = o; }; }
  const keep = isNew => { ls.set(K_LS, secret); ensureHash(); if (!isNew && !isApp()) remember(secret); };
  // نفتح موقع رابط ثاني. موقعنا الحالي ينحفظ كامل قبلها، وما ينخلط مع الثاني
  async function openSite(sec) {
    if (sec === secret) return true;
    const oldSec = secret, hasOwn = mine() && !trivial();
    if (running) await Promise.race([running, new Promise(r => setTimeout(r, 4000))]);
    let shelf = null; try { shelf = await S.getFile('site:' + sec.slice(0, 12)); } catch (e) { }
    const old = JSON.parse(JSON.stringify(S.data)), oldBase = base;
    const undo = await bind(sec); cover(true);
    try {
      if (shelf && shelf.data._k === id) { if (hasOwn) await S.putFile('site:' + oldSec.slice(0, 12), { data: old, base: oldBase }); const d = shelf.data; take(strip(d), { _rev: d._rev, _dirty: d._dirty }); base = shelf.base; if (base) setBase(base.s, base.rev); }
      else {
        const row = (await rpc('studio_get', { p_code: id }) || [])[0]; if (!row) throw new Error('no site');
        const remote = strip(await open(row.data));
        if (hasOwn) await S.putFile('site:' + oldSec.slice(0, 12), { data: old, base: oldBase });
        take(remote, { _rev: row.updated_at, _dirty: false }); setBase(JSON.stringify(remote), row.updated_at);
      }
      if (isApp()) swap(sec);
      if (hasOwn) ls.set(PREV, oldSec); else if (ls.get(PREV) === sec) ls.set(PREV, '');
      keep(); cover(false); pull(); return true;
    } catch (e) {
      undo(); const c = document.getElementById('lkCover'); c && c.remove(); ensureHash();
      root.MW && root.MW.util.toast(/no site/.test(e.message) ? 'الرابط هذا ما فيه موقع' : 'ما قدرنا نفتح الرابط. شيّك على النت وجرب مرة ثانية'); return false;
    }
  }
  function offer(sec) {
    if (document.getElementById('lkOther')) return;
    if (trivial()) return openSite(sec);
    const c = document.getElementById('lkCover'); c && c.remove();
    const d = document.createElement('dialog'); d.id = 'lkOther'; d.className = 'sheet';
    d.innerHTML = '<form method="dialog"><header class="sheet-h"><h2>هذا رابط موقع ثاني</h2></header><p class="muted" style="margin:0 0 14px">عندك موقع على هذا الجهاز. لو فتحت الثاني يبقى موقعك محفوظ، وترجع له من «تخصيص» ثم «جوالك».</p><button type="button" class="btn lk-w" data-lk="stay">خلني على موقعي</button><button type="button" class="btn ghost lk-w" data-lk="open">افتح الموقع الثاني</button></form>';
    document.body.appendChild(d);
    d.onclick = e => { const b = e.target.closest('[data-lk]'); if (!b) return; d.close(b.dataset.lk); };
    d.addEventListener('close', () => { const go = d.returnValue === 'open'; d.remove(); if (go) openSite(sec); else ensureHash(); });
    d.showModal();
  }
  async function newLink() {
    const nk = b64u(crypto.getRandomValues(new Uint8Array(16)));
    if (running) await running; if (isApp()) swap(nk);
    await bind(nk); S.data._k = id; S.data._dirty = true; delete S.data._rev; base = null; S.persist(); keep(); await pull();
  }
  // نسخة من المفتاح في ذاكرة الجهاز نفسه (ما تطلع منه): بعض الأجهزة تشاركها مع التطبيق المثبت
  const BOX = 'mylink', BOXU = () => new URL('./__link', location.href.split('#')[0]).href;
  function remember(sec) { try { caches.open(BOX).then(c => c.put(BOXU(), new Response(sec))).catch(() => { }); } catch (e) { } }
  async function recall() { try { const r = await (await caches.open(BOX)).match(BOXU()); const t = r && await r.text(); return /^[A-Za-z0-9_-]{16,}$/.test(t || '') ? t : null; } catch (e) { return null; } }

  // أول فتح للرابط على جهاز جديد: «نجيب موقعك» بدل ما يشوف موقع فاضي
  function cover(on) {
    let c = document.getElementById('lkCover');
    if (on) {
      if (!c) { c = document.createElement('div'); c.id = 'lkCover'; c.className = 'lk-cover'; c.setAttribute('role', 'status'); document.body.appendChild(c); }
      c.innerHTML = '<i></i><b>نجيب موقعك…</b>';
      return;
    }
    if (!c) return;
    if (mine()) { c.remove(); return; }
    c.innerHTML = '<b>ما قدرنا نجيب موقعك</b><p>' + (navigator.onLine ? 'جرب مرة ثانية بعد شوي.' : 'شكل النت مقطوع. شبك النت وجرب مرة ثانية.') + '</p><button type="button" class="btn" data-lk="again">جرب مرة ثانية</button><button type="button" class="btn ghost" data-lk="skip">افتحه كذا</button>';
    c.onclick = async e => { const b = e.target.closest('[data-lk]'); if (!b) return; if (b.dataset.lk === 'skip') return c.remove(); cover(true); await pull(); cover(false); };
  }

  // التطبيق انفتح بدون رابطه (فاضي): نخليه يلصق رابطه بدل ما يبدأ من الصفر
  const blank = () => { const d = S.data; return !(d.name || '').trim() && !(d.widgets || []).length && !d.events.length && !d.tasks.length && !d.brand && !d.theme; };
  const keyIn = t => (String(t || '').match(/[&#?]k=([A-Za-z0-9_-]{16,})/) || [])[1] || null;
  function askLink() {
    if (document.getElementById('lkAsk')) return;
    const d = document.createElement('dialog'); d.id = 'lkAsk'; d.className = 'sheet';
    d.innerHTML = '<form method="dialog"><header class="sheet-h"><h2>وصّل موقعك</h2></header><p class="muted" style="margin:0 0 12px">لو صممت موقعك قبل، وصّله هنا مرة وحدة:</p><ol class="lk-ol"><li>افتح موقعك في المتصفح اللي صممته فيه</li><li>اضغط «تخصيص»، بعدها «جوالك»، وانسخ رابطك</li><li>ارجع هنا واضغط «الصق رابطي»</li></ol>' +
      '<button type="button" class="btn lk-w" data-lk="paste">الصق رابطي</button><div class="lk-row" hidden><input class="mini-input" dir="ltr" placeholder="الصق الرابط هنا" aria-label="رابط موقعك" inputmode="url" autocapitalize="off" autocomplete="off"></div><p class="lk-err" role="alert"></p><button value="new" class="btn ghost lk-w">ما عندي موقع، أبدأ جديد</button></form>';
    document.body.appendChild(d);
    const inp = d.querySelector('input'), err = d.querySelector('.lk-err');
    const use = async t => { const k = keyIn(t); if (!k) { err.textContent = 'هذا مو رابط موقعك. الرابط الصح فيه ‎#/home&k='; return false; } d.close(); await openSite(k); return true; };
    d.querySelector('[data-lk=paste]').onclick = async () => {
      let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { }
      if (t && await use(t)) return;
      d.querySelector('.lk-row').hidden = false; inp.focus();
    };
    inp.addEventListener('input', () => { if (keyIn(inp.value)) use(inp.value); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); use(inp.value); } });
    d.addEventListener('close', () => { ls.set('studio.asked', '1'); d.remove(); });
    d.showModal();
  }
  async function start() {
    if (started || S.sample) return true; started = true;
    S.beforeSave(() => {
      if (applying) return; changes++;
      // تبويب ثاني حفظ قبلنا بلحظة: ندمج بدل ما نكتب فوقه
      const o = S.outside(); if (o) try { const L = JSON.parse(o.last), C = JSON.parse(o.cur); if (C._k === S.data._k) { const meta = {}; S.META.forEach(k => { if (C[k] !== undefined) meta[k] = C[k]; }); S.blend(Object.assign(merge(strip(L), strip(S.data), strip(C)), meta)); } } catch (e) { } S.data._dirty = true; S.data._updated = new Date().toISOString(); });
    S.onChange(() => { if (!applying && id) push(); });
    if (!(root.crypto && crypto.subtle)) { setState('error'); return true; }
    const fromLink = keyFromHash(); root.Sync.owner = !!(fromLink || S.data._rev); let saved = ls.get(K_LS);
    // بيانات في الجهاز بدون مفتاح، والرابط لشخص ثاني: نعطيها مفتاحها عشان ما تنخلط
    if (!saved && fromLink && !S.data._k && !ls.get(JOINED) && !trivial()) { saved = b64u(crypto.getRandomValues(new Uint8Array(16))); ls.set(K_LS, saved); await bind(saved); S.data._k = id; S.data._dirty = true; S.persist(); }
    if (isApp() && fromLink) ls.set(ICON, fromLink);
    const sw = (isApp() && ls.get(SWAP) || '').split('>'), asked = fromLink && sw[0] === fromLink && sw[1] ? sw[1] : fromLink;
    const other = asked && saved && asked !== saved ? asked : null; // الرابط غير الموقع اللي على هذا الجهاز
    let sec = saved || asked || (isApp() && blank() ? await recall() : null);
    const isNew = !sec; if (!sec) sec = b64u(crypto.getRandomValues(new Uint8Array(16)));
    await bind(sec);
    if (!S.data._k && (ls.get(JOINED) === id || isNew)) { S.data._k = id; if (isNew) S.data._dirty = true; S.persist(); }
    await loadBase();
    if (other) { cover(true); if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r, { once: true })); await offer(other); }
    else { keep(isNew); if (!mine()) cover(true); const first = pull(); if (isApp() && !fromLink) first.then(() => { if (blank() && !ls.get('studio.asked')) askLink(); }); }
    addEventListener('hashchange', () => { const k = keyFromHash(); if (k && k !== secret) offer(k); else ensureHash(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); else if (S.data._dirty) push(true); });
    addEventListener('pagehide', () => { if (S.data._dirty) push(true); });
    addEventListener('online', () => pull());
    // نفس الموقع مفتوح في تبويبين: كل واحد يمشي على آخر حفظ
    addEventListener('storage', e => {
      if (e.key !== S.KEY || !e.newValue) return; let o; try { o = JSON.parse(e.newValue); } catch (x) { return; }
      if (o._k && S.data._k && o._k !== S.data._k) { const k = ls.get(K_LS); if (k) history.replaceState(null, '', location.pathname + location.search + '#/home&k=' + k); location.reload(); return; }
      const was = S.seen(e.newValue);
      // التبويبين حفظوا بنفس اللحظة: ندمج الحفظين
      if (e.oldValue && e.oldValue !== was && Date.now() - mixAt > 2000) try {
        const nx = merge(strip(JSON.parse(e.oldValue)), strip(S.data), strip(o));
        if (!same(nx, strip(o))) { mixAt = Date.now(); changes++; applying = true; try { S.replace(Object.assign(nx, { _k: o._k, _rev: o._rev, _dirty: true, _updated: new Date().toISOString() }), { raw: true }); } finally { applying = false; } push(); return; }
      } catch (x) { }
      if (!same(strip(o), strip(S.data))) changes++; // رفعة ماشية الحين ما فيها هذا التعديل
      applying = true; try { if (same(strip(o), strip(S.data))) S.META.forEach(k => { if (o[k] === undefined) delete S.data[k]; else S.data[k] = o[k]; }); else S.replace(o, { raw: true, quiet: true }); } finally { applying = false; }
      loadBase();
    });
    setInterval(() => { if (!document.hidden && Date.now() >= nextAt) pull(); }, 15000);
    return true;
  }

  // ---------- ربط جهاز ثاني: رابط + QR ----------
  // أول ما يطلب رابطه نتأكد إن موقعه مرفوع
  const link = () => { if (!wanted) { wanted = true; if (id) setTimeout(pull, 0); } return location.href.replace(/#\/\w+/, '#/home'); };
  function loadQR() { return window.qrcode ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  async function openShare() {
    let d = document.getElementById('linkDlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'linkDlg'; d.className = 'sheet';
      d.innerHTML = '<form method="dialog"><header class="sheet-h"><h2>افتح مدار في جهاز ثاني</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>' +
        '<p class="muted" style="margin:0 0 12px">صوّر الرمز بكاميرا جوالك، أو انسخ الرابط وافتحه. أي جهاز يفتح رابطك يتزامن معك تلقائيًا، بدون كلمة سر.</p>' +
        '<div class="lk-qr" id="lkQr"></div><div class="lk-row"><input class="mini-input" id="lkUrl" readonly dir="ltr"><button type="button" class="btn sm" id="lkCopy">نسخ</button></div>' +
        '<p class="muted small" style="margin:10px 0 0">بياناتك مشفرة بمفتاح داخل رابطك. لا تشاركه إلا مع أجهزتك.</p>' +
        '<details class="lk-adv"><summary>متقدم</summary><button type="button" class="btn sm ghost" id="lkNew">رابط جديد (يفصل هذا الجهاز عن الباقي)</button></details></form>';
      document.body.appendChild(d);
      d.querySelector('#lkCopy').onclick = async () => { try { await navigator.clipboard.writeText(link()); d.querySelector('#lkCopy').textContent = 'انتسخ ✓'; } catch (e) { d.querySelector('#lkUrl').select(); } };
      d.querySelector('#lkNew').onclick = async () => { if (!confirm('تسوي رابط جديد؟ الأجهزة الثانية تبقى على الرابط القديم وما تتزامن مع هذا الجهاز.')) return; await newLink(); openShare(); };
    }
    d.querySelector('#lkUrl').value = link(); d.querySelector('#lkCopy').textContent = 'نسخ';
    if (!d.open) d.showModal();
    try { await loadQR(); const q = qrcode(0, 'M'); q.addData(link()); q.make(); d.querySelector('#lkQr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { d.querySelector('#lkQr').textContent = ''; }
  }

  root.Sync = {
    start, pull, push, openShare, link, updateManifest, merge, trivial, openSite,
    get prev() { const p = ls.get(PREV); return p && p !== secret ? p : null; }, back() { const p = ls.get(PREV); return p ? openSite(p) : false; },
    login: async () => true, logout: () => { },
    get code() { return id; }, get signedIn() { return !!id; }, get state() { return state; },
    onState(fn) { listeners.push(fn); fn(state); }
  };
  document.addEventListener('click', e => { if (e.target.closest('#syncState')) openShare(); });
  // نبدأ على طول
  start();
})(window);
