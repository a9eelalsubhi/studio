/* =========================================================
   فريق الوكلاء — الوكيل الرئيسي يوزع المهمة على وكلاء متخصصين،
   كل وكيل يفحص منطقته ويرجع: نتائج (حرج / تنبيه / معلومة) + اقتراحات تنتظر موافقتك.
   ما يتنفذ شي إلا بعد موافقتك. يشتغل محلياً بالكامل.
   ========================================================= */
(function (root) {
  'use strict';
  const N = root.MadarNLU || require('./nlu.js');
  const { sod, addDays, describeDay, fmtTime, fmtMin, norm, clean, when } = N;

  const AGENTS = {
    main: { name: 'الوكيل الرئيسي', icon: 'star', role: 'ينسق الخطة' },
    cal: { name: 'وكيل المواعيد', icon: 'cal', role: 'التعارضات والتذكيرات والضغط' },
    pray: { name: 'وكيل الصلاة', icon: 'moon', role: 'المواعيد مع أوقات الصلاة' },
    tasks: { name: 'وكيل المهام', icon: 'check', role: 'المتأخر والقريب' },
    habits: { name: 'وكيل العادات', icon: 'leaf', role: 'عاداتك اليوم' },
    focus: { name: 'وكيل التركيز والجوال', icon: 'target', role: 'التركيز ووقت الريلز' },
    money: { name: 'وكيل المصاريف', icon: 'wallet', role: 'صرفك' },
    travel: { name: 'وكيل السفر', icon: 'plane', role: 'تجهيز السفر' }
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const S = e => new Date(e.start), E = e => e.end ? new Date(e.end) : new Date(new Date(e.start).getTime() + 3600000);
  const overlap = (a, b) => S(a) < E(b) && E(a) > S(b);
  const DAY_START = 8, DAY_END = 23;

  // يحدد الهدف من كلام المستخدم
  function goalOf(text, now) {
    const t = norm(text);
    if (/(?:^|\s)(?:بسافر|مسافر|ساسافر|راح اسافر|سفري|سفرتي|رحلتي|طالع سفر|بطلع سفر|اسافر)(?:\s|$)/.test(t)) {
      const spans = [], w = when(clean(text), now, spans);
      let from = w.hasDate ? sod(w.start) : null;
      if (!from && /الاسبوع الجاي|الاسبوع القادم/.test(t)) from = addDays(sod(now), ((7 - now.getDay()) % 7) || 7);
      if (!from) from = addDays(sod(now), 1);
      let days = 3; const m = /(\d+|يومين|اسبوع|اسبوعين|ثلاث|اربع|خمس)\s*(?:ايام|يوم)?/.exec(t.slice(t.search(/لمد|مده|لين|حتى|ل\s/) + 1 || 0));
      if (/اسبوعين/.test(t)) days = 14; else if (/اسبوع/.test(t) && /لمد|مده/.test(t)) days = 7; else if (/يومين/.test(t)) days = 2; else if (m && /^\d+$/.test(m[1])) days = +m[1];
      if (/الاسبوع الجاي/.test(t) && !/لمد|مده/.test(t)) days = 5;
      return { kind: 'travel', from, to: addDays(from, days), label: 'سفرك ' + describeDay(from, now) };
    }
    if (/(?:رتب|نظم|خطط)\s+(?:لي\s+)?(?:يومي|يوم بكره|بكره)/.test(t)) {
      const day = /بكره/.test(t) ? addDays(sod(now), 1) : sod(now);
      return { kind: 'plan', from: day, to: addDays(day, 1), label: describeDay(day, now) };
    }
    if (/(?:^|\s)(?:شيك|تشيك|افحص|راجع|راجعلي|تاكد|طمني|وش وضعي|كيف وضعي|وضعي|ملخص|لخص|كل شي|كل شيء|اموري)(?:\s|$)/.test(t)) {
      const range = N.findRange(t, now);
      if (range) return { kind: 'check', from: range.from, to: range.to, label: range.label };
      if (/بكره/.test(t)) return { kind: 'check', from: addDays(sod(now), 1), to: addDays(sod(now), 2), label: 'بكرة' };
      if (/اليوم/.test(t)) return { kind: 'check', from: now, to: addDays(sod(now), 1), label: 'اليوم' };
      return { kind: 'check', from: now, to: addDays(sod(now), 7), label: 'الأيام الجاية' };
    }
    return null;
  }

  function create(opts) {
    const store = opts.store, nowFn = opts.now || (() => new Date());
    const P = opts.prayer || root.Prayer || null;
    const get = k => store.get(k) || [];

    // وقت فاضي في يوم
    function freeSlots(day, mins, avoid) {
      const out = [], evs = get('events').filter(e => !e.allDay && sod(S(e)).getTime() === sod(day).getTime() && (!avoid || e.id !== avoid)).sort((a, b) => S(a) - S(b));
      let cur = new Date(day); cur.setHours(DAY_START, 0, 0, 0);
      const now = nowFn(); if (cur < now) { cur = new Date(now); cur.setMinutes(Math.ceil(cur.getMinutes() / 15) * 15, 0, 0); }
      const end = new Date(day); end.setHours(DAY_END, 0, 0, 0);
      const blocks = evs.map(e => [S(e), E(e)]);
      if (P) { const pt = P.compute(day); for (const k of P.ORDER) { const s = pt[k]; blocks.push([new Date(s.getTime() - 5 * 60000), new Date(s.getTime() + 20 * 60000)]); } }
      blocks.sort((a, b) => a[0] - b[0]);
      for (const [bs, be] of blocks) {
        if (bs - cur >= mins * 60000) out.push(new Date(cur));
        if (be > cur) { cur = new Date(be); const q = 15 * 60000; cur = new Date(Math.ceil(cur.getTime() / q) * q); }
        if (out.length >= 4) break;
      }
      if (out.length < 4 && end - cur >= mins * 60000) out.push(new Date(cur));
      return out;
    }

    function run(goal) {
      const now = nowFn(), t0 = Date.now();
      const findings = [], proposals = [], trace = [];
      let calls = 0;
      const tool = name => { calls++; return name; };
      const finding = (agent, sev, title, detail) => findings.push({ id: uid(), agent, sev, title, detail: detail || '' });
      const propose = (agent, title, detail, options) => { const PRI = { travel: 1, cal: 2, pray: 3, tasks: 4, focus: 8, money: 9 }; const p = { id: uid(), agent, title, detail: detail || '', options, status: 'pending', pri: (PRI[agent] || 5) + (/تذكير/.test(title) ? 4 : 0) + (/تركيز/.test(title) ? 2 : 0) }; proposals.push(p); return p; };
      const evsIn = (a, b) => get('events').filter(e => E(e) > a && S(e) < b).sort((x, y) => S(x) - S(y));
      const team = ['cal', 'pray', 'tasks', 'habits', 'focus', 'money'].concat(goal.kind === 'travel' ? ['travel'] : []);
      const step = (agent, fn) => { const s = { agent, calls0: calls }; fn(); s.calls = calls - s.calls0; s.found = findings.filter(f => f.agent === agent).length + proposals.filter(p => p.agent === agent).length; trace.push(s); };

      // ---------- المواعيد ----------
      step('cal', () => {
        const evs = evsIn(goal.from, goal.to).filter(e => E(e) >= now); tool('get_events');
        for (let i = 0; i < evs.length; i++) for (let j = i + 1; j < evs.length; j++) {
          const a = evs[i], b = evs[j];
          if (!a.allDay && !b.allDay && overlap(a, b)) {
            finding('cal', 'critical', 'تعارض: «' + a.title + '» مع «' + b.title + '»', describeDay(S(a), now) + ' ' + fmtTime(S(a)));
            const dur = (E(b) - S(b)) / 60000, slots = freeSlots(S(b), dur, b.id).filter(s => s >= E(a)).slice(0, 3); tool('find_free_time');
            if (slots.length) propose('cal', 'انقل «' + b.title + '» لوقت فاضي', 'عشان ما يتعارض مع «' + a.title + '»',
              slots.map(s => ({ label: describeDay(s, now) + ' ' + fmtTime(s), actions: [{ type: 'event.update', id: b.id, patch: { start: s.toISOString(), end: new Date(s.getTime() + dur * 60000).toISOString() } }] })));
          }
        }
        const days = {}; evs.filter(e => !e.allDay).forEach(e => { const k = sod(S(e)).getTime(); days[k] = (days[k] || 0) + (E(e) - S(e)) / 60000; });
        Object.entries(days).forEach(([k, m]) => { if (m >= 360) finding('cal', 'warning', 'يوم مضغوط: ' + describeDay(new Date(+k), now), fmtMin(Math.round(m)) + ' مواعيد. خذ لك استراحات.'); });
        const noRem = evs.filter(e => !e.allDay && !e.remind && S(e) > now);
        if (noRem.length) propose('cal', 'تذكير لـ' + noRem.length + (noRem.length === 1 ? ' موعد' : ' مواعيد') + ' بدون تنبيه', noRem.slice(0, 3).map(e => e.title).join('، '),
          [{ label: 'قبل 30 دقيقة', actions: noRem.map(e => ({ type: 'event.update', id: e.id, patch: { remind: 30 } })) }, { label: 'قبل ساعة', actions: noRem.map(e => ({ type: 'event.update', id: e.id, patch: { remind: 60 } })) }]);
        if (!evs.length && goal.kind !== 'travel') finding('cal', 'info', 'ما عندك مواعيد ' + goal.label, '');
      });

      // ---------- الصلاة ----------
      step('pray', () => {
        if (!P) return;
        const evs = evsIn(goal.from, goal.to).filter(e => !e.allDay && S(e) >= addDays(sod(now), 0));
        for (const e of evs) {
          const pt = P.compute(S(e)); tool('prayer_times');
          for (const k of P.ORDER) {
            const at = pt[k];
            if (at > S(e) && at < E(e) && (E(e) - S(e)) <= 4 * 3600000) {
              finding('pray', 'warning', '«' + e.title + '» وقت صلاة ' + P.NAMES[k], 'الأذان ' + fmtTime(at) + ' والموعد ' + fmtTime(S(e)) + '–' + fmtTime(E(e)));
              const dur = E(e) - S(e), q = 15 * 60000;
              let after = new Date(Math.ceil((at.getTime() + 20 * 60000) / q) * q);
              // لو بعد الصلاة يدخل في الصلاة اللي بعدها، نأخره بعدها
              for (const k2 of P.ORDER) { const a2 = pt[k2]; if (a2 > after && a2 < new Date(after.getTime() + dur)) after = new Date(Math.ceil((a2.getTime() + 20 * 60000) / q) * q); }
              const before = new Date(Math.floor((at.getTime() - dur - 5 * 60000) / q) * q);
              propose('pray', 'خلّ «' + e.title + '» ما يتعارض مع ' + P.NAMES[k], '',
                [{ label: 'بعد الصلاة ' + fmtTime(after), actions: [{ type: 'event.update', id: e.id, patch: { start: after.toISOString(), end: new Date(after.getTime() + dur).toISOString() } }] },
                 { label: 'قبل الأذان ' + fmtTime(before), actions: [{ type: 'event.update', id: e.id, patch: { start: before.toISOString(), end: new Date(before.getTime() + dur).toISOString() } }] }]);
              break;
            }
          }
        }
      });

      // ---------- المهام ----------
      step('tasks', () => {
        const open = get('tasks').filter(t => !t.done); tool('get_tasks');
        const overdue = open.filter(t => t.due && new Date(t.due) < sod(now));
        if (overdue.length) {
          finding('tasks', 'warning', overdue.length + (overdue.length === 1 ? ' مهمة متأخرة' : ' مهام متأخرة'), overdue.slice(0, 3).map(t => t.title).join('، '));
          propose('tasks', 'رتّب المهام المتأخرة', overdue.map(t => t.title).slice(0, 3).join('، '),
            [{ label: 'خلها اليوم', actions: overdue.map(t => ({ type: 'task.update', id: t.id, patch: { due: sod(now).toISOString() } })) },
             { label: 'خلها بكرة', actions: overdue.map(t => ({ type: 'task.update', id: t.id, patch: { due: addDays(sod(now), 1).toISOString() } })) }]);
        }
        const dueIn = open.filter(t => t.due && new Date(t.due) >= goal.from && new Date(t.due) < goal.to);
        if (dueIn.length) finding('tasks', 'info', dueIn.length + ' مهام مطلوبة ' + goal.label, dueIn.slice(0, 4).map(t => t.title).join('، '));
        const week = open.filter(t => t.scope === 'week');
        if (week.length && [4, 5].includes(now.getDay())) finding('tasks', 'warning', 'باقي ' + week.length + ' من مهام الأسبوع والأسبوع قرب يخلص', week.slice(0, 3).map(t => t.title).join('، '));
        // اقتراح وقت تركيز لأهم مهمة اليوم
        if (goal.kind !== 'travel' && open.length) {
          const top = (open.find(t => t.due && sod(new Date(t.due)) <= sod(now)) || open[0]);
          const day = goal.kind === 'plan' ? goal.from : sod(now);
          const slots = freeSlots(day, 50).slice(0, 3); tool('find_free_time');
          if (slots.length) propose('tasks', 'احجز وقت تركيز لـ«' + top.title + '»', '50 دقيقة بدون جوال',
            slots.map(s => ({ label: describeDay(s, now) + ' ' + fmtTime(s), actions: [{ type: 'event.add', ev: { id: uid(), title: 'تركيز: ' + top.title, cat: 'work', start: s.toISOString(), end: new Date(s.getTime() + 50 * 60000).toISOString(), allDay: false, remind: 5, taskId: top.id, focus: true } }] })));
        }
      });

      // ---------- العادات ----------
      step('habits', () => {
        const hs = get('habits'); tool('get_habits');
        if (!hs.length || !store.habitStatus) return;
        const h = now.getHours();
        const missing = hs.filter(x => { const s = store.habitStatus(x.id); return s && s.done < (s.target || 1); });
        const am = missing.find(x => /الصباح/.test(x.name)); if (am && h >= 11 && h < 15) finding('habits', 'info', 'أذكار الصباح لسا', 'باقي على وقتها شوي');
        const pm = missing.find(x => /المساء/.test(x.name)); if (pm && h >= 16) finding('habits', 'info', 'لا تنسى أذكار المساء', '');
        const water = hs.find(x => x.type === 'count'); if (water) { const s = store.habitStatus(water.id), expect = Math.round((s.target || 8) * Math.min(1, Math.max(0, (h - 8) / 14))); if (s.done < expect - 1) finding('habits', 'info', 'الماء أقل من المفروض', s.done + ' من ' + s.target + '، المفروض حول ' + expect + ' الحين'); }
        if (missing.length && h >= 20) finding('habits', 'warning', 'باقي ' + missing.length + ' عادات اليوم', missing.map(x => x.name).join('، '));
        if (!missing.length) finding('habits', 'info', 'خلصت كل عاداتك اليوم 👏', '');
      });

      // ---------- التركيز والجوال ----------
      step('focus', () => {
        if (!store.screenStatus) return; const s = store.screenStatus(); tool('screen_time');
        if (s.budget && s.used >= s.budget) finding('focus', 'warning', 'تعديت حد الترفيه', 'استخدمت ' + fmtMin(s.used) + ' من ' + fmtMin(s.budget));
        else if (s.budget && s.used >= s.budget * 0.8) finding('focus', 'info', 'قربت من حد الترفيه', 'باقي ' + fmtMin(s.budget - s.used));
        else if (!s.budget) propose('focus', 'حط حد يومي للريلز', 'يساعدك تنتبه لوقتك', [{ label: '30 دقيقة', actions: [{ type: 'screen.budget', minutes: 30 }] }, { label: 'ساعة', actions: [{ type: 'screen.budget', minutes: 60 }] }]);
      });

      // ---------- المصاريف ----------
      step('money', () => {
        const xs = get('expenses'); tool('get_expenses'); if (!xs.length) return;
        const wk = xs.filter(x => new Date(x.at) >= addDays(sod(now), -6)).reduce((a, x) => a + (+x.amount || 0), 0);
        const td = xs.filter(x => sod(new Date(x.at)).getTime() === sod(now).getTime()).reduce((a, x) => a + (+x.amount || 0), 0);
        finding('money', 'info', 'صرفك: اليوم ' + td + ' ريال · آخر 7 أيام ' + wk + ' ريال', '');
      });

      // ---------- السفر ----------
      if (goal.kind === 'travel') step('travel', () => {
        const evs = evsIn(goal.from, goal.to).filter(e => !e.travel); tool('get_events');
        finding('travel', 'info', 'افترضت السفر من ' + describeDay(goal.from, now) + ' لين ' + describeDay(addDays(goal.to, -1), now), 'لو التاريخ غير قل لي «السفر من … لين …»');
        for (const e of evs) {
          finding('travel', 'critical', '«' + e.title + '» وقت سفرك', describeDay(S(e), now) + (e.allDay ? '' : ' ' + fmtTime(S(e))));
          const back = new Date(goal.to); back.setHours(S(e).getHours() || 10, S(e).getMinutes(), 0, 0); const dur = E(e) - S(e);
          const pre = addDays(sod(goal.from), -1); pre.setHours(S(e).getHours() || 10, S(e).getMinutes(), 0, 0);
          const opts = [{ label: 'بعد ما ترجع: ' + describeDay(back, now), actions: [{ type: 'event.update', id: e.id, patch: { start: back.toISOString(), end: new Date(back.getTime() + dur).toISOString() } }] }];
          if (pre > now) opts.push({ label: 'قبل السفر: ' + describeDay(pre, now), actions: [{ type: 'event.update', id: e.id, patch: { start: pre.toISOString(), end: new Date(pre.getTime() + dur).toISOString() } }] });
          opts.push({ label: 'الغه', actions: [{ type: 'event.remove', id: e.id }] });
          propose('travel', 'وش نسوي بـ«' + e.title + '»؟', 'يصادف وقت السفر', opts);
        }
        const tasksDue = get('tasks').filter(t => !t.done && t.due && new Date(t.due) >= goal.from && new Date(t.due) < goal.to);
        if (tasksDue.length) { finding('travel', 'warning', tasksDue.length + ' مهام موعدها وقت السفر', tasksDue.map(t => t.title).slice(0, 3).join('، ')); propose('travel', 'خلّص المهام قبل السفر', '', [{ label: 'خلها ' + describeDay(addDays(goal.from, -1), now), actions: tasksDue.map(t => ({ type: 'task.update', id: t.id, patch: { due: addDays(goal.from, -1).toISOString() } })) }]); }
        const prep = ['تأكد من الهوية/الجواز وصلاحيتها', 'تأكد من الحجوزات وتذاكر الطيران', 'جهز الشنطة', 'اشحن الباور بانك والشواحن', 'رتب من يهتم بالبيت'];
        const existing = new Set(get('tasks').map(t => norm(t.title)));
        const todo = prep.filter(p => !existing.has(norm(p)));
        if (todo.length) propose('travel', 'قائمة تجهيز السفر (' + todo.length + ' مهام)', todo.join(' · '), [{ label: 'أضفها', actions: todo.map(p => ({ type: 'task.add', task: { id: uid(), title: p, done: false, scope: 'day', due: addDays(goal.from, -1).toISOString(), created: now.toISOString() } })) }]);
        if (!get('events').some(e => e.travel && sod(S(e)).getTime() === goal.from.getTime()))
          propose('travel', 'حط السفر في التقويم', describeDay(goal.from, now) + ' → ' + describeDay(addDays(goal.to, -1), now), [{ label: 'أضفه', actions: [{ type: 'event.add', ev: { id: uid(), title: '✈️ سفر', cat: 'travel', travel: true, allDay: true, start: goal.from.toISOString(), end: goal.to.toISOString(), remind: 1440 } }] }]);
      });

      // ---------- خطة اليوم ----------
      if (goal.kind === 'plan') {
        const evs = evsIn(goal.from, goal.to); const free = freeSlots(goal.from, 30);
        finding('main', 'info', 'يومك ' + goal.label + ': ' + evs.length + ' مواعيد', free.length ? 'أول وقت فاضي ' + fmtTime(free[0]) : 'اليوم مليان');
      }

      proposals.sort((x, y) => x.pri - y.pri);
      const sevOrder = { critical: 0, warning: 1, info: 2 }; findings.sort((x, y) => sevOrder[x.sev] - sevOrder[y.sev]);
      const crit = findings.filter(f => f.sev === 'critical'), warn = findings.filter(f => f.sev === 'warning');
      let reply = 'راجعت ' + (goal.kind === 'travel' ? 'كل شي لسفرك' : goal.kind === 'plan' ? 'يومك ' + goal.label : goal.label) + ' مع ' + team.length + ' وكلاء. ';
      if (crit.length) reply += 'فيه ' + (crit.length === 1 ? 'شي مهم: ' + crit[0].title + '. ' : crit.length + ' أشياء مهمة، أولها: ' + crit[0].title + '. ');
      if (warn.length) reply += 'و' + (warn.length === 1 ? 'تنبيه: ' + warn[0].title + '. ' : warn.length + ' تنبيهات. ');
      if (!crit.length && !warn.length) reply += 'أمورك سليمة 👌 ';
      if (proposals.length) reply += 'جهزت لك ' + (proposals.length === 1 ? 'إجراء: ' + proposals[0].title : proposals.length + ' إجراءات، أولها: ' + proposals[0].title) + '. تبيني أعتمده؟';
      return { goal, team: ['main'].concat(team), trace, findings, proposals, reply, stats: { agents: team.length + 1, calls, ms: Date.now() - t0 } };
    }

    function execute(p, optionIndex) {
      const opt = p.options[optionIndex || 0]; if (!opt) return [];
      const undo = [];
      for (const a of opt.actions) {
        if (a.type === 'event.update') { const e = get('events').find(x => x.id === a.id); if (e) undo.push({ type: 'event.update', id: e.id, patch: Object.fromEntries(Object.keys(a.patch).map(k => [k, e[k]])) }); }
        if (a.type === 'event.add') undo.push({ type: 'event.remove', id: a.ev.id });
        if (a.type === 'event.remove') { const e = get('events').find(x => x.id === a.id); if (e) undo.push({ type: 'event.add', ev: e }); }
        if (a.type === 'task.add') undo.push({ type: 'task.remove', id: a.task.id });
        if (a.type === 'task.update') { const t = get('tasks').find(x => x.id === a.id); if (t) undo.push({ type: 'task.update', id: t.id, patch: Object.fromEntries(Object.keys(a.patch).map(k => [k, t[k]])) }); }
        store.apply(a);
      }
      p.status = 'done'; p.chosen = optionIndex || 0;
      return undo;
    }
    return { run, execute, goalOf: t => goalOf(t, nowFn()), freeSlots };
  }

  const api = { create, AGENTS, goalOf };
  root.MadarCrew = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
