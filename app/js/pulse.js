/* ============ عدّادات مجهولة ============
   نعرف كم واحد زار وكم موقع انسوى وأي الأقسام مستخدمة، وبس.
   اللي يطلع من الجهاز كلمة من قائمة ثابتة («زيارة»، «استخدم: الماء»)، والسيرفر يزيد رقم واحد.
   ما يطلع اسم ولا رابط ولا رقم تعريف ولا أي شي مكتوب داخل الموقع.
   «هل انحسب هذا قبل؟» محفوظة عند صاحب الموقع نفسه (D.seen، ضمن بياناته المشفرة) عشان ما ينحسب مرتين من جهازين. */
(function (root) {
  'use strict';
  const API = 'https://iorqgtgszskthfsmizxo.supabase.co/rest/v1/rpc/studio_tick', APIKEY = 'sb_publishable_yZ_LEuSqMeaGrx6vIDwNDw_9G11enWg';
  const S = root.Store, LS = 'studio.pulse', NO = 'studio.nocount', D = () => S.data;
  const get = () => { try { const o = JSON.parse(localStorage.getItem(LS)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const set = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { } };
  const no = () => { try { return localStorage.getItem(NO); } catch (e) { return null; } };
  const today = () => Math.floor((Date.now() + 108e5) / 864e5); // يوم الرياض
  let top = null; try { top = root.top.location.hostname ? root.top : null; } catch (e) { }
  const framed = root.top !== root;
  const live = !!top && !(root.Store && root.Store.sample) && location.hostname === 'a9eelalsubhi.github.io' && !navigator.webdriver;

  // بصمة الموقع: {b: يوم انسوى، r: رجع (1 ثم 7)، d: كمّل، i: ثبّته، w: الأقسام اللي انحسبت، off: لا تحسبني}
  // تنبدأ في sync.js أول ما ينرفع موقع جديد. المواقع القديمة ما لها بصمة وما تنحسب.
  const mine = () => { const s = D().seen; return s && typeof s === 'object' && !Array.isArray(s) ? s : null; };
  const isOff = () => { const s = mine(); if (s && s.off != null) return !!s.off; const n = no(); return n === '1' || (n !== '0' && (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1')); };
  function mark(fn) { const s = mine() || (D().seen = {}); fn(s); D()._dirty = true; S.persist(); }

  let busy = false;
  function send(keys) {
    if (!live || isOff()) return;
    const o = get(); o.q = (o.q || []).concat(keys).slice(-150); set(o); flush();
  }
  async function flush() {
    if (busy || !live || !navigator.onLine) return; const o = get(), q = (o.q || []).slice(0, 150); if (!q.length) return;
    if (isOff()) { delete o.q; set(o); return; }
    busy = true; let ok = false;
    try { const r = await fetch(API, { method: 'POST', headers: { apikey: APIKEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: q }), keepalive: true }); ok = r.ok || r.status === 400; } catch (e) { }
    if (ok) { const n = get(); n.q = (n.q || []).slice(q.length); if (!n.q.length) delete n.q; set(n); }
    busy = false; if (ok && (get().q || []).length) flush();
  }

  // من وين جا وبأي جهاز: أسماء عامة بس
  const FROM = [['tiktok', /tiktok|musical_ly|bytedance/i], ['instagram', /instagram/i], ['snapchat', /snapchat/i], ['youtube', /youtube|youtu\.be/i], ['whatsapp', /whatsapp|wa\.me/i], ['telegram', /telegram|t\.me\b/i], ['x', /twitter|\/\/(?:www\.)?x\.com|\/\/t\.co\b/i], ['google', /google\./i]];
  const which = t => (FROM.find(x => x[1].test(t)) || [])[0];
  function source(ref, query, ua, host) {
    const q = (String(query).match(/[?&](?:from|utm_source)=([\w.-]+)/) || [])[1];
    if (q) return which(q) || (/^x$/i.test(q) ? 'x' : 'other');
    const out = ref && !ref.includes('//' + host) ? ref : '';
    return which(out) || which(String(ua).replace(/google/gi, '')) || (out ? 'other' : 'direct');
  }
  const device = ua => /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'desktop';
  const isApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  function visit() {
    const o = get(), t = today(), k = [];
    if (o.v !== t) { o.v = t; k.push('visit'); }
    if (!o.n) { o.n = 1; let ref = '', q = ''; try { ref = top.document.referrer; q = top.location.search; } catch (e) { } o.s = source(ref, q, navigator.userAgent, location.host); k.push('new', 'src:' + o.s, 'dev:' + device(navigator.userAgent)); }
    if (k.length) { set(o); send(k); }
  }
  function born() { const s = mine(); if (!s || s.b) return; mark(x => { x.b = today(); }); send(['site', 'mk:' + (get().s || 'direct')]); }

  // فتح موقعه: مرة باليوم لكل جهاز
  function opened() {
    const s = mine(), o = get(), t = today(); if (!s || !s.b || !root.Sync || root.Sync.state !== 'ok') return;
    if (s.off == null && no() === '1') mark(x => { x.off = 1; });
    const k = [], age = t - s.b;
    if (!framed && o.a !== t) { o.a = t; set(o); k.push('act'); }
    if (!framed && isApp() && !s.i) { mark(x => { x.i = 1; }); k.push('inst'); }
    const r = s.r || 0;
    if (age >= 1 && age < 100 && r < 1) k.push('r1@' + age);
    if (age >= 7 && age < 100 && r < 7) k.push('r7@' + age);
    if (age >= 1 && r < (age >= 7 ? 7 : 1)) mark(x => { x.r = age >= 7 ? 7 : 1; });
    if (k.length) send(k);
  }

  // ---------- الأقسام: استخدمه، حطه في الرئيسية، طفّاه. كل وحدة مرة لكل موقع ----------
  // الأقسام الأساسية تكتب في بيانات عامة، وهذي أماكنها
  const DATA = { tasks: 'tasks', habits: 'habitLog', cal: 'events', lec: 'lectures', pray: 'city' };
  const body = w => { const o = Object.assign({}, w); ['id', 'type', 'page', 'col', 'title'].forEach(k => delete o[k]); return JSON.stringify(o); };
  let was = null, local = false, tmr = 0, snapT = 0;
  function look() {
    const d = D(), done = new Set((mine() || {}).w || []), use = {}, pin = [], on = [];
    const blocks = root.MW && root.MW.blocks ? root.MW.blocks() : [], pinned = id => root.MW && root.MW.isPinned && root.MW.isPinned(id);
    (d.widgets || []).forEach(w => { const t = w.type; if (!root.MW || !root.MW.get(t)) return; on.push(t); if (pinned(w.id)) pin.push(t); if (!done.has('use:' + t)) use[t] = (use[t] || '') + body(w); });
    blocks.forEach(b => { if (b.on) on.push(b.id); if (pinned(b.id)) pin.push(b.id); if (DATA[b.id] && !done.has('use:' + b.id)) use[b.id] = JSON.stringify(d[DATA[b.id]]) || ''; });
    return { use, pin: [...new Set(pin)], on: [...new Set(on)] };
  }
  const snap = () => { was = look(); };
  const fresh = () => { const s = mine(); return !(s && s.b) && (!D()._rev || !!s) && !!root.Sync && root.Sync.trivial(); }; // ما بدأ يعدّل للحين
  function scan() {
    clearTimeout(tmr); tmr = 0; if (!live || !local) return; local = false;
    if (fresh()) { snap(); return; }
    if (!mine() && !D()._rev) mark(() => { });
    const s = mine(); if (!s || isOff()) return;
    born();
    const now = look(); if (!was) { was = now; return; }
    const got = new Set(s.w || []), k = [], add = x => { if (!got.has(x)) { got.add(x); k.push(x); } };
    Object.keys(now.use).forEach(t => { if (was.use[t] !== undefined && was.use[t] !== now.use[t]) add('use:' + t); });
    now.pin.forEach(t => { if (!was.pin.includes(t)) add('pin:' + t); });
    was.on.forEach(t => { if (!now.on.includes(t)) add('off:' + t); });
    was = now; if (k.length) { mark(x => { x.w = [...got]; }); send(k); }
  }

  // «موقعك جاهز»: وصل آخر خطوة في الاستوديو
  function done() {
    if (!live || isOff()) return; if (!mine() && !D()._rev) mark(() => { });
    const s = mine(); if (!s) return; born(); if (!s.d) { mark(x => { x.d = 1; }); send(['done']); }
  }
  const owner = !framed && !!(root.Sync && root.Sync.owner); // فاتح موقع موجود، مو زائر جديد
  function tick() {
    if (!live || document.hidden) return;
    if (!owner) visit();
    opened(); flush();
  }
  if (live) {
    S.beforeSave(() => { local = true; });
    S.onChange(() => {
      if (!local) { if (was) { clearTimeout(snapT); snapT = setTimeout(() => { if (!local) snap(); }, 800); } return; }
      if (fresh()) { clearTimeout(snapT); snapT = setTimeout(() => { if (fresh()) snap(); }, 60); }
      clearTimeout(tmr); tmr = setTimeout(scan, 6000);
    });
    setTimeout(() => { if (!was) snap(); tick(); }, 2500);
    if (root.Sync) root.Sync.onState(x => { if (x === 'ok') setTimeout(opened, 50); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) scan(); else tick(); });
    addEventListener('pagehide', scan); addEventListener('online', flush);
    setInterval(tick, 18e5);
  }
  root.Pulse = {
    done, source, device,
    get on() { return !isOff(); },
    toggle() { const off = !isOff(); try { localStorage.setItem(NO, off ? '1' : '0'); } catch (e) { } if (off) { const o = get(); delete o.q; set(o); } const s = mine(); if (s) mark(x => { x.off = off ? 1 : 0; }); return !off; }
  };
})(window);
