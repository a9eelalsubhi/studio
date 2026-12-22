/* ============ التخزين: كل شي في جهازك ============
   البيانات (مواعيد، مهام، محاضرات) → localStorage
   ملفات المحاضرات (PDF، فيديو…) → IndexedDB                  */
(function (root) {
  'use strict';
  const KEY = 'studio.aseel.v1';

  // مواد نعرفها لو جات في ملف مرفوع. كل واحد يكتب مواده بنفسه
  const DEFAULT_SUBJECTS = [
    { id: 'anatomy', name: 'Anatomy', ar: 'تشريح', c: '#d4ab7e' },
    { id: 'embryo', name: 'Embryology', ar: 'أجنة', c: '#d29d9d' },
    { id: 'histo', name: 'Histology', ar: 'أنسجة', c: '#cf8f8f' },
    { id: 'biochem', name: 'Biochemistry', ar: 'كيمياء حيوية', c: '#d39c74' },
    { id: 'physio', name: 'Physiology', ar: 'فسيولوجي', c: '#8fbfa3' },
    { id: 'patho', name: 'Pathology', ar: 'باثولوجي', c: '#8299b8' },
    { id: 'pharma', name: 'Pharmacology', ar: 'أدوية', c: '#93b3d6' },
    { id: 'radio', name: 'Radiology', ar: 'أشعة', c: '#86b39e' },
    { id: 'micro', name: 'Microbiology', ar: 'مايكرو', c: '#a7b98a' },
    { id: 'immuno', name: 'Immunology', ar: 'مناعة', c: '#ab9dc9' }
  ];

  // العادات اليومية
  const DEFAULT_HABITS = [
    { id: 'azkar-am', name: 'أذكار الصباح', icon: 'h-sun', type: 'check' },
    { id: 'azkar-pm', name: 'أذكار المساء', icon: 'c-deen', type: 'check' },
    { id: 'quran', name: 'قراءة القرآن', icon: 'h-quran', type: 'check' },
    { id: 'sport', name: 'الرياضة', icon: 'c-sport', type: 'check' },
    { id: 'water', name: 'شرب الماء', icon: 'h-drop', type: 'count', target: 8 }
  ];

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const empty = () => ({ v: 2, name: '', events: [], tasks: [], lectures: [], subjects: [], notified: {} });

  let data, raw = null;
  const isO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  try { raw = localStorage.getItem(KEY); } catch (e) { }
  try { data = JSON.parse(raw, (k, v) => k === '__proto__' ? undefined : v); } catch (e) { try { localStorage.setItem(KEY + '.broken', raw); } catch (_) { } } // نسخة خربانة: نحتفظ بها وما نمسحها
  let sample = false; // معاينة الاستوديو لموقع لسا فاضي: بيانات تجريبية في الذاكرة بس
  try { if (/[?&]sample\b/.test(location.search) && root.parent !== root && root.parent.MadarSample) { data = root.parent.MadarSample(); sample = true; } } catch (e) { }
  if (!isO(data)) data = empty();

  // معرّفات وألوان ندخلها داخل الصفحة: ما نقبل فيها رموز تكسر الصفحة (ملف أو رابط من شخص ثاني)
  const RAW = new Set(['id', 'c', 'ic', 'type', 'page', 'cat', 'w', 'p', 'lg', 'team', 'icon', 'subject', 'fileId', 'day', 'd', 'time', 'date', 'by', 'start', 'end', 'on', 'unit', 'z', 'task', 'league', 'every', 'remindAt', 'due', 'target', 'cur', 'n', 'v', 'amount', 'remind', 'accent', 'bg', 'preset', 'font', 'color', 'scene', 'cyc', 'k']);
  function scrub(o, deep) {
    if (!o || typeof o !== 'object' || deep > 12) return;
    Object.keys(o).forEach(k => {
      const v = o[k];
      if (/["'<>]/.test(k)) { delete o[k]; return; }
      if (typeof v === 'string') { if (RAW.has(k) && /["'<>]/.test(v)) o[k] = v.replace(/["'<>]/g, ''); if ((k === 'ic' || k === 'emoji') && v.length > 24) o[k] = ''; } else scrub(v, (deep || 0) + 1);
    });
  }
  const safe = (k, v) => k === '__proto__' ? undefined : v;

  function migrate() {
    ['events', 'tasks', 'lectures'].forEach(k => { data[k] = Array.isArray(data[k]) ? data[k].filter(isO) : []; });
    if (data.widgets != null) data.widgets = Array.isArray(data.widgets) ? data.widgets.filter(w => isO(w) && w.type && w.id) : [];
    if (data.expenses != null && !Array.isArray(data.expenses)) data.expenses = [];
    if (!isO(data.notified)) data.notified = {};
    // v1 → v2: مواد جديدة، وحالة المحاضرة صارت 3 خانات مثل جدولك
    if ((data.v || 1) < 2) {
      data.lectures.forEach(l => {
        if (l.study == null) { l.study = l.status === 'done'; l.rev = false; l.mcq = false; }
        delete l.status; delete l.star;
      });
      data.v = 2;
    }
    data.subjects = Array.isArray(data.subjects) ? data.subjects.filter(isO) : [];
    // النسخ الأولى كانت تبدأ بمواد طب جاهزة: نشيل اللي ما استخدمها صاحب الموقع
    if (!data.subj2) { data.subjects = data.subjects.filter(s => !DEFAULT_SUBJECTS.some(d => d.id === s.id && d.name === s.name) || data.lectures.some(l => l.subject === s.id)); data.subj2 = true; }
    if (!Array.isArray(data.habits) || !data.habits.length) data.habits = DEFAULT_HABITS.map(h => Object.assign({}, h));
    if (!isO(data.habitLog)) data.habitLog = {};
    if (!Array.isArray(data.notes)) data.notes = [];
  }
  migrate();

  const listeners = [], before = [];
  let failed = false, last = raw; // آخر نص كتبناه أو شفناه في الجهاز
  // يكتب في الجهاز بس (بدون ما يعتبره تعديل جديد)
  function persist() {
    if (sample) return true;
    try { const t = JSON.stringify(data); localStorage.setItem(KEY, t); last = t; failed = false; return true; }
    catch (e) {
      if (!failed) { failed = true; const t = 'مساحة المتصفح ممتلية، وآخر تعديل ما انحفظ في جهازك. من الإعدادات نزّل نسخة احتياطية.'; if (root.MW && root.MW.util) root.MW.util.toast(t); else console.warn(t); }
      return false;
    }
  }
  function tell() { listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }
  function save() { before.forEach(fn => fn()); persist(); tell(); }

  // نحدّث نفس العناصر في مكانها (بدل نسخ جديدة)، عشان أي نافذة أو مؤقت مفتوح ما يكتب في نسخة قديمة
  function adopt(cur, src) {
    if (Array.isArray(cur) && Array.isArray(src)) {
      const by = new Map(); cur.forEach(x => { if (isO(x) && x.id != null) by.set(x.id, x); });
      const out = src.map(x => { const o = isO(x) && x.id != null && by.get(x.id); if (!o) return x; by.delete(x.id); return adopt(o, x); });
      cur.length = 0; out.forEach(x => cur.push(x)); return cur;
    }
    if (isO(cur) && isO(src)) {
      Object.keys(cur).forEach(k => { if (!(k in src)) delete cur[k]; });
      Object.keys(src).forEach(k => { cur[k] = adopt(cur[k], src[k]); }); return cur;
    }
    return src;
  }
  // بيانات المزامنة تخص هذا الجهاز: التراجع أو النسخة الاحتياطية ما تغيرها
  const META = ['_k', '_rev', '_dirty', '_updated'];
  function replace(next, o) {
    o = o || {}; const n = Object.assign(empty(), JSON.parse(JSON.stringify(next), safe)); scrub(n);
    if (!o.raw) META.forEach(k => { delete n[k]; if (data[k] !== undefined) n[k] = data[k]; });
    adopt(data, n); migrate();
    if (o.quiet) tell(); else if (o.raw) { persist(); tell(); } else save();
  }

  // ---------- ملفات المحاضرات ----------
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open('studio-files', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function putFile(id, blob) {
    const d = await db();
    return new Promise((res, rej) => { const t = d.transaction('files', 'readwrite'); t.objectStore('files').put(blob, id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  }
  async function getFile(id) {
    const d = await db();
    return new Promise((res, rej) => { const q = d.transaction('files').objectStore('files').get(id); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  }
  async function delFile(id) {
    const d = await db();
    return new Promise(res => { const t = d.transaction('files', 'readwrite'); t.objectStore('files').delete(id); t.oncomplete = res; t.onerror = res; });
  }

  // ---------- التكرار: كل يوم / أسبوع / شهر / سنة ----------
  const DAY0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  function hits(rep, first, day) {
    const a = DAY0(first), d = DAY0(day); if (d < a) return false; if (+d === +a) return true;
    if (rep.every === 'day') return true; if (rep.every === 'week') return a.getDay() === d.getDay();
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), on = d.getDate() === Math.min(a.getDate(), last);
    return rep.every === 'month' ? on : rep.every === 'year' ? on && a.getMonth() === d.getMonth() : false;
  }
  // نسخة الموعد في يوم معين (أو null)
  const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function occ(e, day) {
    const s = new Date(e.start); if (isNaN(s)) return null;
    if (e.repeat && Array.isArray(e.skip) && e.skip.includes(dkey(new Date(day)))) return null; // حذف هذا اليوم بس
    if (!e.repeat || !e.repeat.every) return +DAY0(s) === +DAY0(day) ? e : null;
    if (!hits(e.repeat, s, day)) return null; if (+DAY0(s) === +DAY0(day)) return e;
    const n = DAY0(day); n.setHours(s.getHours(), s.getMinutes());
    return Object.assign({}, e, { start: n.toISOString(), end: e.end ? new Date(+n + (new Date(e.end) - s)).toISOString() : null });
  }
  function expand(evs, from, to) {
    const out = [], a = DAY0(from), z = Math.min(+new Date(to), +a + 400 * 864e5);
    evs.forEach(e => { if (!e.repeat || !e.repeat.every) return out.push(e); for (let d = new Date(a), n = 0; +d <= z && n < 62; d.setDate(d.getDate() + 1)) { const o = occ(e, d); if (o) { out.push(o); n++; } } });
    return out;
  }
  // مهمة متكررة خلصت؟ ننزّل الجاية لحالها، ولو رجع عنها نشيلها
  function rollTasks() {
    (data.tasks || []).slice().forEach(t => {
      if (!t.repeat || !t.repeat.every) return; const nid = t.id + '+';
      if (t.done && !t.rolled) {
        t.rolled = 1; if (data.tasks.some(x => x.id === nid)) return;
        const base = t.due || (t.date ? t.date + 'T00:00' : t.created), d = DAY0(new Date()); let k = 0; do d.setDate(d.getDate() + 1); while (!hits(t.repeat, base, d) && ++k < 400);
        const b = new Date(base), timed = !!t.remindAt; if (timed) d.setHours(b.getHours(), b.getMinutes());
        data.tasks.push({ id: nid, title: t.title, done: false, scope: t.scope, repeat: t.repeat, created: new Date().toISOString(), date: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), due: d.toISOString(), remindAt: timed ? d.toISOString() : undefined });
      } else if (!t.done && t.rolled) { delete t.rolled; data.tasks = data.tasks.filter(x => x.id !== nid || x.done); }
    });
  }
  before.push(rollTasks);

  root.Store = {
    occ, expand,
    get data() { return data; },
    sample, uid, save, persist, replace, empty, KEY, META,
    onChange(fn) { listeners.push(fn); },
    beforeSave(fn) { before.push(fn); },
    putFile, getFile, delFile,
    // تبويب ثاني حفظ شي ما شفناه؟
    outside() { let cur = null; try { cur = localStorage.getItem(KEY); } catch (e) { } return cur && last && cur !== last ? { last, cur } : null; },
    seen(t) { const was = last; last = t; return was; },
    blend(next) { const n = JSON.parse(JSON.stringify(next), safe); adopt(data, n); },
    DEFAULT_SUBJECTS, DEFAULT_HABITS
  };
})(window);
