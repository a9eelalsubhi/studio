/* ============ الربط بين الأقسام ============
   كل معلومة لها مكان واحد، والأقسام الثانية تقرأ منه:
   - الاختبارات: مواعيد التقويم اللي تصنيفها «امتحان»
   - الاشتراكات: أيام التجديد تنخصم من الميزانية
   - الكلاسات والمواد: من «جدولي» والمحاضرات
   حساب بس، بدون رسم (عشان نقدر نختبره لحاله). */
(function (root) {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const days = (a, b) => Math.round((sod(b) - sod(a)) / 864e5);
  const norm = t => String(t || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْـ]/g, '').replace(/\s+/g, ' ').trim();
  const of = (D, type) => (D.widgets || []).filter(w => w.type === type);

  // ---------- الاختبارات ----------
  // اختبار «طول اليوم» يبقى ظاهر لين آخر اليوم
  const evEnd = e => { if (e.allDay) { const x = sod(e.start); x.setDate(x.getDate() + 1); return x; } return e.end ? new Date(e.end) : new Date(new Date(e.start).getTime() + 3600000); };
  const exams = (D, now) => (D.events || []).filter(e => e.cat === 'exam' && evEnd(e) > (now || new Date())).sort((a, b) => new Date(a.start) - new Date(b.start));
  function addExam(D, o) {
    const s = new Date(o.date + 'T' + (o.time || '00:00')), day = ymd(s), t = (o.title || '').trim() || 'اختبار';
    const same = (D.events || []).find(e => e.cat === 'exam' && ymd(new Date(e.start)) === day && norm(e.title) === norm(t));
    if (same) { if (o.left) same.left = o.left; return same; }
    const ev = { id: o.id, title: t, cat: 'exam', start: s.toISOString(), end: o.time ? new Date(s.getTime() + 3600000).toISOString() : null, allDay: !o.time, remind: 1440, notes: '' };
    if (o.left) ev.left = o.left;
    (D.events = D.events || []).push(ev); return ev;
  }
  // المواد: من جدول الكلاس ومن المحاضرات
  function subjects(D) {
    const S = [], add = t => { t = String(t || '').trim(); if (t && !S.some(x => norm(x) === norm(t))) S.push(t); };
    of(D, 'classes').forEach(w => (w.items || []).forEach(x => add(x.t)));
    (D.lectures || []).forEach(l => { const s = (D.subjects || []).find(x => x.id === l.subject); add(s ? s.ar || s.name : ''); });
    return S;
  }
  const inTitle = (title, s) => { const a = ' ' + norm(title) + ' ', b = norm(s); return b.length > 1 && (a.includes(' ' + b + ' ') || a.includes(' ال' + b + ' ') || (/^ال/.test(b) && a.includes(' ' + b.slice(2) + ' '))); };
  // كم محاضرة باقية لهذا الاختبار؟ { left, man } · man = رقم كتبه بنفسه · null = ما عندنا محاضرات نحسب منها
  function study(D, ex) {
    if (ex.left != null) return { left: ex.left, man: true };
    const L = D.lectures || [], nameOf = l => { const s = (D.subjects || []).find(x => x.id === l.subject); return s ? [s.ar, s.name] : []; };
    const mine = ex.id != null ? L.filter(l => l.exam === ex.id) : []; if (mine.length) return { left: mine.filter(l => !l.study).length, man: false }; // اختار محاضرات هالاختبار بنفسه
    const bySub = L.filter(l => [l.module].concat(nameOf(l)).some(n => n && inTitle(ex.title, n)));
    const mods = [...new Set(L.map(l => l.module || ''))], dm = /^ex:/.test(D.module || '') ? (L.find(l => 'ex:' + l.exam === D.module) || {}).module || '' : D.module, cm = mods.includes(dm) ? dm : mods[0];
    const pool = bySub.length ? bySub : L.filter(l => (l.module || '') === cm), ws = of(D, 'lectures').flatMap(w => w.items || []);
    const all = pool.length + (bySub.length ? 0 : ws.length); if (!all) return null;
    return { left: pool.filter(l => !l.study).length + (bySub.length ? 0 : ws.filter(x => !x.s).length), man: false };
  }
  // دقايق التركيز هالأسبوع على مادة مذكورة في اسم الاختبار
  function focused(D, title, now) {
    const from = new Date(now || Date.now()); from.setDate(from.getDate() - 6); const k0 = ymd(from); let m = 0;
    of(D, 'focus').forEach(w => Object.entries(w.subj || {}).forEach(([s, log]) => { if (inTitle(title, s)) for (const k in log) if (k >= k0) m += log[k]; }));
    return m;
  }

  // ---------- الكلاسات ----------
  const at = (day, t) => { const [h, m] = t.split(':').map(Number), d = new Date(day); d.setHours(h, m, 0, 0); return d; };
  const classesOn = (D, day) => of(D, 'classes').flatMap(w => (w.items || []).filter(x => x.day === day.getDay()).map(x => ({ w: w.id, title: x.t, room: x.room || '', start: at(day, x.time), end: x.end ? at(day, x.end) : null }))).sort((a, b) => a.start - b.start);
  // الحين أو الجاي، خلال أسبوع (كلاس بدون نهاية نعتبره مضى أول ما يبدأ، ما نخمّن)
  function nextClass(D, now) {
    for (let i = 0; i < 8; i++) { const d = sod(now); d.setDate(d.getDate() + i); const c = classesOn(D, d).find(x => (x.end || x.start) > now); if (c) return c; }
    return null;
  }

  // ---------- الاشتراكات ----------
  // التجديد رقم n. لو الشهر أقصر (يوم 31) ناخذ آخر يوم فيه
  function renew(x, n) {
    const [y, m, d] = x.d.split('-').map(Number), k = x.cyc === 'y' ? n * 12 : n;
    return new Date(y, m - 1 + k, Math.min(d, new Date(y, m + k, 0).getDate()));
  }
  // أيام التجديد من from (داخل) إلى to (برا)
  function renewals(x, from, to) {
    const out = []; if (!x.d) return out;
    const a = new Date(x.d + 'T00:00'), per = x.cyc === 'y' ? 12 : 1;
    let n = Math.max(0, Math.floor(((from.getFullYear() - a.getFullYear()) * 12 + from.getMonth() - a.getMonth()) / per) - 1);
    for (; ; n++) { const r = renew(x, n); if (r >= to) break; if (r >= from) out.push(r); }
    return out;
  }
  const nextRenewal = (x, now) => { const f = sod(now || new Date()), t = new Date(f); t.setFullYear(t.getFullYear() + 100); let n = Math.max(0, (f.getFullYear() - +x.d.slice(0, 4)) * (x.cyc === 'y' ? 1 : 12) - 13); for (; ; n++) { const r = renew(x, n); if (r >= f || r > t) return r; } };
  // اشتراكات هالدورة اللي لازم ننقصها من الميزانية. اللي سجله المستخدم كمصروف ما ينخصم مرتين
  function subsDue(D, from, to) {
    const used = new Set(), L = (D.expenses || []).filter(x => x.at && new Date(x.at) >= from && new Date(x.at) < to), list = [];
    of(D, 'subs').forEach(w => (w.items || []).forEach(x => renewals(x, from, to).forEach(d => {
      const paid = L.find(e => !used.has(e) && Math.abs((+e.amount || 0) - +x.p) < 1 && (norm(e.title).includes(norm(x.t)) || (norm(e.title).length > 2 && norm(x.t).includes(norm(e.title)))));
      if (paid) used.add(paid); else list.push({ t: x.t, p: +x.p || 0, d });
    })));
    return { list, sum: list.reduce((s, x) => s + x.p, 0) };
  }

  // ---------- التركيز ----------
  const isHour = u => /ساع|hour|hr/i.test(u || ''), isMin = u => /دقيق|دقايق|min/i.test(u || '');
  // جلسة خلصت: ننسبها للمهمة أو الهدف أو المادة. يرجع نص قصير
  function addFocus(D, w, mins, day) {
    const k = w.task || '';
    if (k.startsWith('s:')) { const s = k.slice(2), S = w.subj = w.subj || {}, L = S[s] = S[s] || {}; L[day] = (L[day] || 0) + mins; return s; }
    if (k.startsWith('g:')) {
      const g = of(D, 'goals').flatMap(x => x.items || []).find(x => x.id === k.slice(2)); if (!g) return '';
      g.spent = (g.spent || 0) + mins;
      if (g.target && (isHour(g.unit) || isMin(g.unit))) { let c = (+g.cur || 0) + (isHour(g.unit) ? mins / 60 : mins); if (Math.abs(c - Math.round(c)) < 1e-6) c = Math.round(c); g.cur = c; }
      return g.t;
    }
    const t = (D.tasks || []).find(x => x.id === k); if (t) { t.spent = (t.spent || 0) + mins; return t.title; }
    return '';
  }

  const api = { ymd, sod, days, norm, evEnd, exams, addExam, subjects, study, focused, classesOn, nextClass, renewals, nextRenewal, subsDue, addFocus, isHour, isMin };
  root.Links = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
