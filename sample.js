/* بيانات تجريبية لمعاينة موقع لسا فاضي: عشان الواحد يشوف ثيمه وخطه على صفحة فيها شي.
   تعيش في ذاكرة إطار المعاينة بس: ما تنحفظ، وما تتزامن، وما تختلط ببيانات الشخص. */
window.MadarSample = function () {
  'use strict';
  const pad = n => String(n).padStart(2, '0'), D = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const k = n => { const d = D(n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }, at = (n, h, m) => { const d = D(n); d.setHours(h, m || 0); return d.toISOString(); };
  const h = new Date().getHours(), next = Math.min(22, h + 2);
  const ev = (id, title, cat, n, a, b) => ({ id, title, cat, start: at(n, a), end: at(n, b), allDay: false, remind: 30, notes: '' });
  const tk = (id, title, done) => ({ id, title, done: !!done, date: k(0), due: null, remindAt: null, scope: 'day', created: at(-1, 13), doneAt: done ? at(0, 0, 5) : null });
  const habitLog = {}; for (let n = -20; n < 0; n++) habitLog[k(n)] = { 'azkar-am': 1, quran: n % 5 ? 1 : 0, sport: n % 2 ? 1 : 0, water: 5 + (-n * 3) % 4 };
  habitLog[k(0)] = { 'azkar-am': 1, water: 5 };
  const expenses = [['قهوة', 17, 0], ['بنزين', 60, -1], ['مقاضي البيت', 87, -2], ['غدا', 32, -3], ['كتاب', 45, -5]].map((x, i) => ({ id: 'x' + i, title: x[0], amount: x[1], at: at(x[2], 0, 10) }));
  const layout = [['next', 'habits'], ['pray', 'w-countdown'], ['tasks', 'w-expenses'], ['w-water', 'cal']];
  return {
    v: 2, subj2: true, seeded: 1, homeV: 1, name: '', lectures: [], subjects: [], notes: [], notified: {}, expenses, habitLog, waterGoal: 8, seen: { off: 1 },
    events: [ev('e1', 'اجتماع الفريق', 'project', 0, next, Math.min(23, next + 1)), ev('e2', 'موعد الأسنان', 'health', 1, 17, 18), ev('e3', 'عشاء مع الأهل', 'social', 2, 20, 22), ev('e4', 'بادل', 'sport', 4, 21, 22)],
    tasks: [tk('t1', 'أرسل التقرير'), tk('t2', 'أحجز موعد السيارة'), tk('t3', 'أشتري هدية لأمي'), tk('t4', 'أدفع فاتورة النت', 1)],
    habits: [['azkar-am', 'أذكار الصباح', 'h-sun'], ['quran', 'قراءة القرآن', 'h-quran'], ['sport', 'الرياضة', 'c-sport']].map(x => ({ id: x[0], name: x[1], icon: x[2], type: 'check' })).concat({ id: 'water', name: 'شرب الماء', icon: 'h-drop', type: 'count', target: 8 }),
    widgets: [{ id: 'w-water', type: 'water' }, { id: 'w-expenses', type: 'expenses' }, { id: 'w-countdown', type: 'countdown', view: 'f', items: [{ id: 'c1', t: 'السفر', d: k(12), c: '#24a9a6', ic: '✈️' }, { id: 'c2', t: 'زواج أخوي', d: k(26), c: '#d9468f', ic: '💍' }, { id: 'c3', t: 'إجازة', d: k(48), c: '#5b5bd6', ic: '🌙' }] }],
    pin: Object.fromEntries(layout.flat().map(x => [x, 1])), layout, theme: { hidden: ['lec', 'exam'] }
  };
};
