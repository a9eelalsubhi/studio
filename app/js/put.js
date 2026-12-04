/* ============ كل شي في مكانه ============
   مكان واحد يعرف وين ينحط كل نوع: الملفات والمحادثة يضيفون من هنا.
   Put.find(kind, o)  → موجود عنده من قبل؟
   Put.add(kind, o)   → { undo, page, where, item }   (يجيب القسم لو مو موجود)                    */
(function () {
  'use strict';
  const S = window.Store, D = () => S.data, nz = t => Links.norm(t), pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), same = (a, b) => nz(a) === nz(b);
  const at = (date, time) => { const [y, m, d] = date.split('-').map(Number), x = new Date(y, m - 1, d); if (time) { const [h, i] = time.split(':').map(Number); x.setHours(h, i, 0, 0); } return x; };
  const CAR = /سيار|مركب|استمار|زيت|كفر|بطاري[ةه]|فحص دوري|الفحص الدوري/;

  const widget = type => (D().widgets || []).find(w => w.type === type);
  function create(type) {
    const def = MW.get(type); if (!def) return null; const w = { id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type, title: def.title, col: 2, page: def.cat };
    if (def.init) def.init(w, Object.assign({}, MW.util, { D: D() })); (D().widgets = D().widgets || []).push(w); return w;
  }
  // القسم اللي ينطفي ينحفظ باللي فيه، ولو رجّعه يرجع زي ما كان
  function turn(type, on) {
    const d = D(), box = d.offW = d.offW || {}, live = (d.widgets || []).filter(w => w.type === type); if (on === live.length > 0) return null;
    if (!on) { box[type] = live.concat((box[type] || []).filter(x => !live.some(w => w.id === x.id))); d.widgets = d.widgets.filter(w => w.type !== type); return null; }
    const back = (box[type] || []).filter(x => !(d.widgets || []).some(w => w.id === x.id)); delete box[type];
    if (back.length) { d.widgets = (d.widgets || []).concat(back); return back[0]; } return create(type);
  }
  const need = type => { const w = widget(type); return w ? { w, made: false } : { w: turn(type, true), made: true }; };
  const listUndo = (key, id) => () => { D()[key] = (D()[key] || []).filter(x => x.id !== id); };
  function intoWidget(type, o) {
    const { w, made } = need(type), id = S.uid(), it = Object.assign({ id }, o); (w.items = w.items || []).push(it);
    return { item: it, page: w.page === 'home' ? MW.get(type).cat : w.page || MW.get(type).cat, where: w.title || MW.get(type).title, undo: () => { const x = (D().widgets || []).find(z => z.id === w.id); if (!x) return; x.items = (x.items || []).filter(z => z.id !== id); if (made && !x.items.length) D().widgets = D().widgets.filter(z => z !== x); } };
  }
  const items = type => (D().widgets || []).filter(w => w.type === type).reduce((a, w) => a.concat(w.items || []), []);
  const show = blk => { const t = D().theme; if (t && Array.isArray(t.hidden)) t.hidden = t.hidden.filter(x => x !== blk); else if (['lec', 'exam'].includes(blk)) (D().theme = D().theme || {}).hidden = ['lec', 'exam'].filter(x => x !== blk); };
  const docType = t => CAR.test(t) && !/رخص[ةه] (?:ال)?قياد/.test(t) ? 'car' : 'docs';

  const K = {
    classes: {
      find: o => items('classes').find(x => +x.day === +o.day && x.time === o.time && same(x.t, o.t)),
      add: o => intoWidget('classes', { t: o.t, day: +o.day, time: o.time || '08:00', end: o.end && o.end > (o.time || '08:00') ? o.end : '', room: o.room || '' })
    },
    events: {
      find: o => D().events.find(e => ymd(new Date(e.start)) === o.date && same(e.title, o.title)),
      add: o => {
        const s = at(o.date, o.time), allDay = !o.time; let en = allDay ? null : o.end ? at(o.date, o.end) : new Date(s.getTime() + 36e5); if (en && en <= s) en.setDate(en.getDate() + 1);
        const it = { id: S.uid(), title: o.title, cat: o.cat || 'personal', start: s.toISOString(), end: en ? en.toISOString() : null, allDay, remind: o.remind != null ? o.remind : o.cat === 'exam' ? 1440 : allDay ? 0 : 60, notes: o.place ? '📍 ' + o.place : o.notes || '' };
        if (o.repeat) it.repeat = o.repeat; D().events.push(it); return { item: it, page: o.cat === 'exam' ? 'study' : 'prod', where: 'التقويم', undo: listUndo('events', it.id) };
      }
    },
    tasks: {
      find: o => D().tasks.find(t => !t.done && same(t.title, o.title)),
      add: o => { const due = o.date ? at(o.date, o.time) : null, it = { id: S.uid(), title: o.title, done: false, date: o.date || null, due: due ? due.toISOString() : null, scope: 'day', created: new Date().toISOString() }; D().tasks.push(it); return { item: it, page: 'prod', where: 'المهام', undo: listUndo('tasks', it.id) }; }
    },
    expenses: {
      find: o => (D().expenses || []).find(x => Math.abs(+x.amount - o.amount) < .01 && same(x.title, o.title) && ymd(new Date(x.at)) === (o.date || ymd(new Date()))),
      add: o => { need('expenses'); const t = o.date && o.date !== ymd(new Date()) ? at(o.date, '12:00') : new Date(), it = { id: S.uid(), amount: +o.amount, title: o.title || 'مصروف', at: t.toISOString() }; (D().expenses = D().expenses || []).push(it); return { item: it, page: 'money', where: 'المصاريف', undo: listUndo('expenses', it.id) }; }
    },
    shopping: {
      find: o => items('shopping').find(x => !x.done && same(x.t, o.t)),
      add: o => { const old = items('shopping').find(x => x.done && same(x.t, o.t)); if (old) { const id = old.id; old.done = false; return { item: old, page: 'life', where: 'المقاضي', undo: () => { const x = items('shopping').find(z => z.id === id); if (x) x.done = true; } }; } return intoWidget('shopping', { t: o.t, done: false }); }
    },
    grades: { find: o => items('gpa').find(x => same(x.t, o.t)), add: o => intoWidget('gpa', { t: o.t, h: Math.max(1, Math.min(12, +o.h || 3)), g: +o.g }) },
    docs: {
      find: o => items('docs').concat(items('car')).find(x => same(x.t, o.t) && x.d === o.date),
      add: o => { // تجدد الجواز؟ نعدل تاريخه بدل ما نكرره
        const old = items('docs').concat(items('car')).find(x => same(x.t, o.t)); if (!old) return intoWidget(docType(o.t), { t: o.t, d: o.date });
        const was = old.d, id = old.id; old.d = o.date; return { item: old, page: 'life', where: 'الوثائق', upd: true, undo: () => { const x = items('docs').concat(items('car')).find(z => z.id === id); if (x) x.d = was; } };
      }
    },
    subs: {
      find: o => items('subs').find(x => same(x.t, o.t)),
      add: o => intoWidget('subs', { t: o.t, p: +o.p || 0, cyc: o.cyc === 'y' ? 'y' : 'm', d: o.date || ymd(new Date()) })
    },
    lectures: {
      find: o => D().lectures.find(l => same(l.title, o.title)),
      add: o => { const it = { id: S.uid(), module: o.module || 'محاضرات جديدة', subject: o.subject || '', week: o.week || '', title: o.title, study: false, rev: false, mcq: false, notes: '' }; D().lectures.push(it); show('lec'); return { item: it, page: 'study', where: 'المحاضرات', undo: listUndo('lectures', it.id) }; }
    },
    // من المحادثة
    debts: { add: o => intoWidget('debts', { n: o.n, v: +o.v, k: o.k }) },
    occasions: { find: o => items('occasions').find(x => same(x.t, o.t)), add: o => intoWidget('occasions', { t: o.t, d: o.date, y: o.y }) },
    ideas: { add: o => intoWidget('ideas', { t: o.t, at: new Date().toISOString() }) },
    wins: { add: o => intoWidget('wins', { t: o.t, d: ymd(new Date()) }) }
  };
  const api = { find: (k, o) => K[k].find ? K[k].find(o) : null, add: (k, o) => K[k].add(o), widget, need, create, turn, items, ymd, same, nz, show };
  window.Put = api;
})();
