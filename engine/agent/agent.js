/* =========================================================
   وكيل مدار — مساعد يفهم ويسوي
   - يفهم العربي محلياً (بدون نت، مجاني، خاص)
   - ينفذ أدوات: مواعيد، مهام، عادات، مؤقت تركيز، وقت الجوال، مصاريف، ملاحظات
   - يتذكر السياق ("خلها الساعة 5")، يسأل لو ناقصه شي، ويقدر يتراجع
   - لو ما فهم وفيه ذكاء سحابي متاح → يحوّل له بنفس الأدوات

   الاستخدام:
     const agent = MadarAgent.create({ store, now: () => new Date(), llm })
     const r = await agent.handle('اجتماع الأحد 10 الصبح')  // { reply, actions, ask }
   store: { get(kind) → [], apply(action) → result, profile?() → {name} }
   ========================================================= */
(function (root) {
  'use strict';
  const N = root.MadarNLU || (typeof require !== 'undefined' ? require('./nlu.js') : null);
  const { clean, norm, w, has, B, E, when, findRange, findDuration, findAmount, findCount, strip, describeDay, fmtTime, fmtMin, sod, addDays, numTok, NUM_RE } = N;

  // ---------- التصنيفات ----------
  const CATS = [
    { id: 'meeting', name: 'اجتماع', w: ['اجتماع', 'ميتنق', 'ميتنج', 'meeting', 'مقابله', 'زوم', 'zoom', 'تيمز', 'teams', 'كول', 'call', 'لجنه'] },
    { id: 'work', name: 'عمل', w: ['دوام', 'الدوام', 'شغل', 'الشغل', 'عمل', 'العمل', 'تقرير', 'عرض', 'برزنتيشن', 'عميل', 'العميل', 'مدير', 'المدير', 'تسليم', 'ديدلاين'] },
    { id: 'health', name: 'صحة', w: ['اسنان', 'الاسنان', 'دكتور', 'الدكتور', 'طبيب', 'مستشفى', 'المستشفى', 'عياده', 'العياده', 'تحليل', 'تحاليل', 'صيدليه', 'تطعيم', 'علاج', 'دواء', 'الدواء'] },
    { id: 'study', name: 'دراسة', w: ['محاضره', 'محاضرات', 'كلاس', 'درس', 'مذاكره', 'اذاكر', 'ذاكر', 'امتحان', 'اختبار', 'كويز', 'quiz', 'exam', 'واجب', 'الواجب', 'مشروع التخرج', 'الجامعه', 'المدرسه'] },
    { id: 'deen', name: 'عبادة', w: ['صلاه', 'مسجد', 'المسجد', 'قران', 'القران', 'عمره', 'العمره', 'حلقه', 'تراويح', 'درس ديني', 'محاضره دينيه'] },
    { id: 'sport', name: 'رياضة', w: ['جيم', 'الجيم', 'نادي', 'النادي', 'رياضه', 'مشي', 'تمرين', 'كوره', 'بادل', 'سباحه', 'جري', 'يوقا'] },
    { id: 'match', name: 'مباراة', w: ['مباراه', 'ماتش', 'الماتش', 'الدوري', 'ديربي', 'الديربي', 'كلاسيكو', 'نهائي'] },
    { id: 'family', name: 'عائلة', w: ['عزيمه', 'زواج', 'عرس', 'ملكه', 'الاهل', 'اهلي', 'امي', 'ابوي', 'جدتي', 'جدي', 'خالي', 'عمي', 'اخوي', 'اختي', 'العيال', 'عيد ميلاد'] },
    { id: 'social', name: 'طلعة', w: ['طلعه', 'الربع', 'الشباب', 'البنات', 'قهوه', 'كافيه', 'عشاء مع', 'غداء مع', 'فطور مع', 'زياره', 'استراحه'] },
    { id: 'travel', name: 'سفر', w: ['سفر', 'سفره', 'رحله', 'طياره', 'الطياره', 'رحلتي', 'المطار', 'فندق', 'حجز'] },
    { id: 'errand', name: 'مشوار', w: ['مشوار', 'بنك', 'البنك', 'الجوازات', 'ابشر', 'معامله', 'سوبرماركت', 'بقاله', 'اشتري', 'شراء', 'تسوق', 'مغسله', 'ورشه', 'السياره'] },
    { id: 'personal', name: 'شخصي', w: [] }
  ];
  const catName = id => (CATS.find(c => c.id === id) || CATS[CATS.length - 1]).name;
  function findCategory(text) { for (const c of CATS) if (c.w.length && has(text, c.w)) return c.id; return 'personal'; }

  // كلمات حشو تنشال من العنوان
  const FILLERS = ['ترى', 'تراه', 'تراني', 'يا', 'اقول لك', 'اقولك', 'ابغاك', 'ابيك', 'ابغى', 'ابي', 'ودي', 'ابغاك تضيف', 'لو سمحت', 'الله يخليك', 'تكفى', 'يعني', 'طيب', 'اوكي', 'بس',
    'اضف', 'أضف', 'ضيف', 'حط', 'سجل', 'سجلي', 'ذكرني', 'ذكرني ب', 'نبهني', 'عندي', 'عندنا', 'فيه', 'لي', 'انا', 'وعندي', 'وبعدين', 'كمان', 'لازم', 'لازم اني',
    'في التقويم', 'بالتقويم', 'على التقويم', 'الجاي', 'الجايه', 'القادم', 'القادمه', 'اللي جاي', 'موعد', 'مهمه', 'مهمة', 'تاسك', 'task', 'اسبوعيه', 'يوميه'];

  const VERB = {
    query: /(?:^|\s)(?:وش|ايش|شو|إيش|ويش|شنو)\s+(?:عندي|عندنا|ورا[يى]|جدولي|مواعيدي|برنامجي)|(?:^|\s)(?:جدولي|مواعيدي|برنامجي|اجندتي)(?:\s|$)|(?:^|\s)(?:عندي|فيه)\s+(?:شي|ش[يى]ء|مواعيد|موعد|اجتماع)\s*(?:بكر|اليوم|الحين|الليل|هال|الاسبوع|الخميس|الجمع|السبت|الاحد|الاثنين|الثلاث|الاربع)|(?:^|\s)(?:متى|كم)\s+(?:موعد|اجتماع|مواعيد|موعدي|اجتماعي)/,
    tasksQuery: /(?:^|\s)(?:وش|ايش|شو)\s+(?:مهامي|باقي علي|باقي عليا|لازم اسوي|المهام|علي اليوم)|(?:^|\s)(?:مهامي|المهام اللي باقيه)(?:\s|$)/,
    del: /(?:^|\s)(?:احذف|احذفي|امسح|الغ|الغي|ألغ|ألغي|كنسل|شيل|نسيه|انسى)(?:\s|$)/,
    move: /(?:^|\s)(?:اجل|أجل|اجّل|أجّل|اخر|أخر|أخّر|قدم|قدّم|غير|غيّر|انقل|حول|حوّل|بدل|خل|خلي|خليه|خليها|خله|خلها|عدل|عدّل)(?:\s|$)/,
    done: /(?:^|\s)(?:خلصت|خلّصت|انهيت|أنهيت|سويت|سوّيت|انجزت|أنجزت|تم|خلاص سويت|خلصنا|اخلصت)(?:\s|$)/,
    habit: /(?:^|\s)(?:شربت|قريت|قرأت|قرات|صليت|مشيت|تمرنت|تمشيت|رحت النادي|رحت الجيم|نمت|صحيت|قلت|ختمت|سبحت|حفظت)(?:\s|$)/,
    timer: /(?:^|\s)(?:مؤقت|موقت|تايمر|timer|بومودورو|pomodoro|ركز|بركز|اركز|تركيز|فوكس|focus)(?:\s|$)/,
    timerStop: /(?:^|\s)(?:وقف|اوقف|أوقف|طف|سكر|الغ|انهي)\s+(?:المؤقت|الموقت|التايمر|التركيز)|(?:^|\s)(?:وقف التايمر|خلاص التركيز)/,
    screen: /(?:^|\s)(?:ال)?(?:ريلز|reels|تيك ?توك|tiktok|سناب|انستا|انستقرام|يوتيوب|youtube|تويتر|اكس|سوشل|السوشل|الجوال|جوالي|نتفلكس|netflix|شاشه|الشاشه)(?:\s|$)/,
    expense: /(?:^|\s)(?:صرفت|دفعت|شريت|اشتريت|حاسبت|كلفني|كلفتني|مصروف|مصاريف)(?:\s|$)|\d\s*(?:ريال|رس)(?:\s|$)/,
    note: /^(?:ملاحظ[هة]|فكر[هة]|نوت|note|اكتب|دون|سجل ملاحظ[هة]|سجل فكر[هة])\s*[:،\-]?\s+/,
    taskish: /(?:^|\s)(?:ذكرني|لازم|مهم[هة]|تاسك|task|علي|عليا|ابي اسوي|ودي اسوي|اشتري|ارسل|اتصل|ادفع|اجهز|احجز|اراجع|اكلم|ارد)(?:\s|$)/,
    eventish: /(?:^|\s)(?:موعد|اجتماع|ميتنق|مقابل[هة]|عزيم[هة]|زواج|رحل[هة]|سفر|حجز|محاضر[هة]|امتحان|اختبار|كلاس|دكتور|مباراة|ماتش|طلع[هة]|حفل[هة]|ملك[هة]|عرس)(?:\s|$)/,
    undo: /^(?:تراجع|ارجع|رجعه|رجعها|الغ اللي سويته|لا لا|لا ل[اأ] غلط|غلط|undo)(?:\s|$)/,
    greet: /^(?:السلام عليكم|سلام عليكم|السلام|هلا|اهلا|أهلا|مرحبا|هاي|hi|hello|صباح الخير|مساء الخير|صباحو|مساءو|هلا والله)(?:\s|$)/,
    thanks: /^(?:شكرا|شكراً|مشكور|يعطيك العافيه|يعطيك العافية|تسلم|جزاك الله خير|thanks|ثانكس|الله يجزاك خير)(?:\s|$)/,
    help: /(?:^|\s)(?:وش تقدر تسوي|وش تسوي|ساعدني|كيف استخدمك|كيف استعمل|help|مساعده|وش تعرف)(?:\s|$)/
  };
  const HABIT_HINTS = [
    { k: ['ماء', 'مويه', 'موية', 'كاس', 'كاسات', 'كوب', 'قلاص'], v: ['شربت'], h: ['ماء', 'water', 'مويه'] },
    { k: ['قران', 'القران', 'ورد', 'وردي', 'جزء', 'صفحات', 'صفحه'], v: ['قريت', 'قرأت', 'قرات', 'ختمت', 'حفظت'], h: ['قران', 'quran', 'ورد'] },
    { k: ['اذكار الصباح', 'اذكار الصبح', 'اذكار الصباحيه'], v: ['قلت', 'قريت', 'قرات'], h: ['اذكار الصباح', 'azkar-am'] },
    { k: ['اذكار المساء', 'اذكار المسا'], v: ['قلت', 'قريت', 'قرات'], h: ['اذكار المساء', 'azkar-pm'] },
    { k: ['مشي', 'خطوات', 'خطوه'], v: ['مشيت', 'تمشيت'], h: ['مشي', 'walk', 'رياضه'] },
    { k: ['تمرين', 'جيم', 'النادي', 'رياضه'], v: ['تمرنت', 'رحت النادي', 'رحت الجيم'], h: ['رياضه', 'sport', 'تمرين', 'جيم'] },
    { k: ['كتاب', 'قراءه', 'صفحات'], v: ['قريت', 'قرأت', 'قرات'], h: ['قراءه', 'كتاب', 'read'] },
    { k: ['نوم', 'بدري'], v: ['نمت'], h: ['نوم', 'sleep'] }
  ];

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const evStart = e => new Date(e.start);
  const evEnd = e => e.end ? new Date(e.end) : new Date(new Date(e.start).getTime() + 3600000);
  const pretty = t => t.replace(/اسنان/g, 'أسنان').replace(/صلاه/g, 'صلاة').replace(/رياضه/g, 'رياضة').replace(/عياده/g, 'عيادة').replace(/مقابله/g, 'مقابلة').replace(/محاضره/g, 'محاضرة');
  const ORD = { 'الاول': 0, 'الأول': 0, 'اول': 0, '1': 0, 'الثاني': 1, 'ثاني': 1, '2': 1, 'الثالث': 2, 'ثالث': 2, '3': 2, 'الرابع': 3, '4': 3, 'الاخير': -1, 'الأخير': -1 };

  // تشابه بين نص وعنوان (كلمات مشتركة بعد التوحيد)
  const STOP = new Set(['ال', 'في', 'من', 'على', 'الى', 'مع', 'و', 'عن', 'اللي', 'حق', 'حقي', 'موعد', 'مهمه', 'اجتماع', 'خلصت', 'احذف', 'امسح', 'الغ', 'اجل', 'غير', 'خل', 'خلي', 'خليه', 'خليها', 'الساعه', 'يوم', 'عندي', 'سويت', 'انهيت', 'شيل', 'كنسل']);
  const toks = s => norm(s).split(' ').map(t => t.replace(/^(?:وال|بال|لل|فال|ال|و|ب)(?=\S{2,})/, '')).filter(t => t.length > 1 && !STOP.has(t));
  function sim(text, title) {
    const a = toks(text), b = toks(title); if (!a.length || !b.length) return 0;
    let hit = 0; for (const x of b) if (a.some(y => y === x || (x.length > 3 && (y.startsWith(x) || x.startsWith(y))))) hit++;
    // نغطي الطرفين: «خلصت الفاتورة» تطابق «ادفع فاتورة الكهرباء»
    return 0.5 * (hit / b.length) + 0.5 * Math.min(1, hit / a.length);
  }

  function create(opts) {
    const store = opts.store;
    const nowFn = opts.now || (() => new Date());
    const st = { last: null, pending: null, undo: [], history: [], proposals: [] };
    const CrewLib = root.MadarCrew || (typeof require !== 'undefined' ? (() => { try { return require('./crew.js'); } catch (e) { return null; } })() : null);
    const crew = CrewLib ? CrewLib.create({ store, now: nowFn, prayer: opts.prayer }) : null;
    // السوالف والأسئلة العامة
    const TalkLib = root.MadarTalk || (typeof require !== 'undefined' ? (() => { try { return require('./talk.js'); } catch (e) { return null; } })() : null);
    const talk = TalkLib && opts.talk !== false ? TalkLib.create({
      now: nowFn, prayer: opts.prayer || root.Prayer, fetch: opts.fetch, rand: opts.rand,
      name: () => { try { return (store.profile && store.profile().name) || ''; } catch (e) { return ''; } },
      stats: () => { const n = nowFn(), a = new Date(n); a.setHours(0, 0, 0, 0); const b = new Date(a.getTime() + 864e5); return { events: store.get('events').filter(e => new Date(e.start) >= n && new Date(e.start) < b).length, tasks: store.get('tasks').filter(t => !t.done).length }; }
    }) : null;
    let lastCrew = null;
    const pendingProps = () => st.proposals.filter(p => p.status === 'pending');
    function approve(p, opt) {
      if (!p || p.status !== 'pending') return { reply: 'ما فيه إجراء ينتظر.', actions: [] };
      const undo = crew.execute(p, opt);
      st.undo.push({ action: { type: 'proposal', id: p.id }, inverse: { type: 'batch', actions: undo.reverse() } });
      const chosen = p.options[p.chosen];
      const next = pendingProps()[0];
      return { reply: 'تم ✓ ' + p.title + (p.options.length > 1 ? ' (' + chosen.label + ')' : '') + '.' + (next ? '\nالإجراء الجاي: ' + next.title + (next.options.length > 1 ? ' — ' + next.options.map((o, i) => (i + 1) + ') ' + o.label).join(' ') : '') + '. أعتمده؟' : ''), actions: chosen.actions, executed: p.id, ask: !!next };
    }
    function reject(p) { if (!p) return { reply: 'تمام.', actions: [] }; p.status = 'rejected'; const next = pendingProps()[0]; return { reply: 'تمام، تركته.' + (next ? ' والجاي: ' + next.title + '. أعتمده؟' : ''), actions: [], ask: !!next }; }

    const get = k => (store.get(k) || []);
    const span = (a, b) => store.expand ? store.expand(a, b) : get('events'); // المواعيد المتكررة بأيامها
    function apply(action, undoAction) {
      const r = store.apply(action);
      if (undoAction !== false) st.undo.push({ action, inverse: undoAction || null, result: r });
      if (st.undo.length > 20) st.undo.shift();
      return r;
    }
    const name = () => (store.profile && store.profile().name) || '';

    // ---------- المواعيد ----------
    function draftEvent(text, now) {
      const spans = [];
      const t = when(text, now, spans);
      const category = findCategory(text);
      let title = pretty(strip(text, spans, FILLERS)); title = title.replace(/^(?:سوي|سو|حط لي|ابي|ابغى|أبغى|أبي|نبي|نبغى)\s+(?=\S{3})/, '').replace(/\s+(?:ينتهي|تنتهي)$/, '');if (/^اشتراك/.test(title) && /[يت]نتهي/.test(text)) title = 'نهاية ' + title;
      if (title && title.split(' ').length === 1 && /(?:^|\s)موعد(?:\s|$)/.test(text) && !/^موعد/.test(title)) title = 'موعد ' + title;
      if (!title) title = { meeting: 'اجتماع', health: 'موعد طبي', study: 'دراسة', sport: 'رياضة', family: 'مناسبة عائلية', social: 'طلعة', travel: 'سفر', match: 'مباراة' }[category] || 'موعد';
      const durDef = { meeting: 60, health: 45, study: 60, sport: 60, family: 120, social: 120, match: 120, travel: 180 }[category] || 60;
      const ev = { id: uid(), title, cat: category, start: t.start.toISOString(), allDay: t.allDay, notes: '' };
      ev.end = t.allDay ? null : (t.end || new Date(t.start.getTime() + (t.duration || durDef) * 60000)).toISOString();
      ev.remind = t.remind != null ? t.remind : (t.allDay ? 0 : ({ health: 60, meeting: 15, travel: 180 }[category] || 30));
      if (t.repeat) ev.repeat = t.repeat;
      return { ev, t };
    }
    function sayEvent(ev, now) {
      const s = evStart(ev);
      const mid = !ev.allDay && !s.getHours() && !s.getMinutes(); // ١٢ بالليل تنحسب على اليوم اللي قبلها، زي ما نقولها
      return '«' + ev.title + '» ' + describeDay(mid ? addDays(s, -1) : s, now) + (ev.allDay ? ' (طول اليوم)' : ' الساعة ' + fmtTime(s)) + (ev.repeat ? ' ويتكرر ' + ({ day: 'كل يوم', week: 'كل أسبوع', month: 'كل شهر', year: 'كل سنة' }[ev.repeat.every]) : '');
    }
    function addEvent(text, now) {
      const { ev, t } = draftEvent(text, now);
      // موعد بدون وقت؟ نسأل (إلا لو واضح إنه طول اليوم)
      if (!t.hasTime && !/طول اليوم|كامل اليوم|اليوم كله/.test(text) && VERB.eventish.test(text) && !['travel', 'family'].includes(ev.cat)) {
        st.pending = { kind: 'event-time', ev };
        return { reply: 'تمام، ' + sayEvent(ev, now).replace(' (طول اليوم)', '') + '. أي ساعة؟', ask: true, actions: [] };
      }
      apply({ type: 'event.add', ev }, { type: 'event.remove', id: ev.id });
      st.last = { kind: 'event', id: ev.id };
      const clash = get('events').filter(e => e.id !== ev.id && !e.allDay && !ev.allDay && evStart(e) < evEnd(ev) && evEnd(e) > evStart(ev));
      return { reply: 'سجلت ' + sayEvent(ev, now) + (t.fromPeriod ? ' (حطيته على وقت تقريبي، قل لي لو تبي أغيره)' : '') + '.' + (clash.length ? ' ⚠️ يتعارض مع «' + clash[0].title + '».' : ''), actions: [{ type: 'event.add', id: ev.id }] };
    }

    function queryEvents(text, now) {
      let from, to, label;
      const range = findRange(norm(text), now);
      if (range) ({ from, to, label } = range);
      else {
        const spans = [], t = when(text, now, spans);
        if (t.hasDate) { from = sod(t.start); to = addDays(from, 1); label = describeDay(t.start, now); }
        else if (/الحين|هالحين|بعدين|الجاي|القادم/.test(text)) { from = now; to = addDays(sod(now), 2); label = 'الجاي'; }
        else { from = now; to = addDays(sod(now), 1); label = 'اليوم'; }
      }
      // "متى اجتماع X"
      const m = /(?:^|\s)متى\s+(.+)/.exec(text);
      if (m) {
        const hit = bestMatch(span(now, addDays(now, 60)).filter(e => evEnd(e) >= now), m[1], e => e.title);
        if (hit) { st.last = { kind: 'event', id: hit.id }; return { reply: sayEvent(hit, now) + '.', actions: [] }; }
        return { reply: 'ما لقيت موعد اسمه «' + m[1].trim() + '».', actions: [] };
      }
      const evs = span(from, to).filter(e => evEnd(e) > from && evStart(e) < to && evEnd(e) >= now).sort((a, b) => evStart(a) - evStart(b));
      if (!evs.length) return { reply: 'ما عندك شي ' + label + ' 🌿', actions: [] };
      const multiDay = to - from > 864e5 * 1.5;
      const lines = evs.slice(0, 12).map(e => '• ' + (multiDay ? describeDay(evStart(e), now) + ' ' : '') + (e.allDay ? 'طول اليوم' : fmtTime(evStart(e))) + ' — ' + e.title);
      return { reply: 'عندك ' + (evs.length === 1 ? 'موعد واحد' : evs.length === 2 ? 'موعدين' : evs.length + ' مواعيد') + ' ' + label + ':\n' + lines.join('\n') + (evs.length > 12 ? '\n…و' + (evs.length - 12) + ' غيرها' : ''), actions: [], list: evs.map(e => e.id) };
    }

    // ---------- البحث عن عنصر مذكور ----------
    function bestMatch(list, text, titleOf) {
      let best = null, score = 0;
      for (const x of list) { const s = sim(text, titleOf(x)); if (s > score) { score = s; best = x; } }
      return score >= 0.5 ? best : null;
    }
    // يرجع عناصر مرشحة: { kind, item }
    function resolve(text, now, kinds) {
      const nt = norm(text);
      const pron = /(?:^|\s)(?:خله|خلها|خليه|خليها|هذا|هذي|اياه|اياها|الموعد|المهمه|نفسه|نفسها)(?:\s|$)/.test(nt) || /(?:ه|ها)\s/.test(nt.split(' ').slice(0, 2).join(' ') + ' ');
      const out = [];
      if (kinds.includes('event')) {
        const spans = [], t = when(text, now, spans);
        let evs = get('events').filter(e => e.repeat || evEnd(e) >= addDays(now, -1));
        let scored = evs.map(e => ({ kind: 'event', item: e, s: sim(text, e.title) }));
        if (t.hasDate) scored.forEach(x => { if (sod(evStart(x.item)).getTime() === sod(t.start).getTime()) x.s += 0.6; });
        scored.forEach(x => { if (has(norm(text), [norm(catName(x.item.cat))]) || (x.item.cat === 'meeting' && /اجتماع|ميتنق/.test(nt)) || /موعد/.test(nt) && x.item.cat !== 'meeting') x.s += 0.15; });
        out.push(...scored.filter(x => x.s >= 0.5));
      }
      if (kinds.includes('task')) out.push(...get('tasks').filter(t => !t.done || kinds.includes('task-any')).map(t => ({ kind: 'task', item: t, s: sim(text, t.title) })).filter(x => x.s >= 0.5));
      if (kinds.includes('habit')) out.push(...get('habits').map(h => ({ kind: 'habit', item: h, s: sim(text, h.name) })).filter(x => x.s >= 0.5));
      out.sort((a, b) => b.s - a.s);
      // «احذف الاجتماع» بدون اسم: كل الاجتماعات الجاية مرشحة
      if (!out.length && kinds.includes('event') && /(?:^|\s)(?:ال)?(?:اجتماع|موعد|ميتنق)(?:\s|$)/.test(nt) && !toks(text).length) {
        const isMeet = /اجتماع|ميتنق/.test(nt);
        const ups = get('events').filter(e => (e.repeat || evEnd(e) >= now) && (!isMeet || e.cat === 'meeting')).sort((a, b) => evStart(a) - evStart(b));
        if (ups.length) return ups.slice(0, 5).map(e => ({ kind: 'event', item: e, s: 0.5 }));
      }
      if (!out.length && pron && st.last) {
        const k = st.last.kind, item = get(k === 'event' ? 'events' : k === 'task' ? 'tasks' : 'habits').find(x => x.id === st.last.id);
        if (item && kinds.includes(k)) return [{ kind: k, item, s: 1 }];
      }
      // لو الأعلى واضح نرجعه بس
      if (out.length > 1 && out[0].s - out[1].s >= 0.3) return [out[0]];
      return out;
    }
    function askChoice(cands, then, now) {
      st.pending = { kind: 'choose', cands: cands.slice(0, 5).map(c => ({ kind: c.kind, id: c.item.id })), then };
      return { reply: 'قصدك أي واحد؟\n' + cands.slice(0, 5).map((c, i) => (i + 1) + '. ' + (c.kind === 'event' ? sayEvent(c.item, now) : c.item.title || c.item.name)).join('\n'), ask: true, actions: [] };
    }

    // ---------- تأجيل / تعديل ----------
    function moveEvent(text, now, target) {
      // الجزء بعد "لـ / الى / على" هو الموعد الجديد، واللي قبله يحدد أي موعد
      const m = /(?:^|\s)(?:ل|لل|الى|إلى|على|ع|بدال)\s*(?=\S)(.*)$/.exec(text);
      const part = m ? m[0] : text;
      const ref = m && m.index > 0 ? text.slice(0, m.index) : text;
      const cands = target ? [target] : resolve(ref, now, ['event']);
      if (!cands.length) return null;
      if (cands.length > 1) return askChoice(cands, { op: 'move', text }, now);
      const ev = cands[0].item, s0 = evStart(ev), dur = evEnd(ev) - s0;
      const spans = [], t = when(part, now, spans);
      let ns = new Date(s0);
      const rel = /(?:^|\s)(?:اجل|أجل|اخر|أخر|أخّر|اجّل)\s+(?:ه|ها|\S+\s+)?(?:(?:ب|لمد[هة])\s*)?((?:\d+|[؀-ۿ]+)\s*(?:دقيقه|دقيقة|دقايق|ساعه|ساعة|ساعات|يوم|ايام)|ساعتين|نص ساع[هة]|ساع[هة]|يومين|يوم|[اأ]سبوع)/.exec(text);
      if (rel && !t.hasTime && !t.hasDate) {
        const r = rel[1]; let mins;
        if (/يومين/.test(r)) mins = 2880; else if (/[اأ]سبوع/.test(r)) mins = 10080; else if (/^يوم$/.test(r)) mins = 1440; else if (/ساعتين/.test(r)) mins = 120; else if (/نص/.test(r)) mins = 30; else if (/^ساع/.test(r)) mins = 60;
        else { const mm = /(\d+|[؀-ۿ]+)\s*(\S+)/.exec(r); const n = numTok(mm[1]) || 1; mins = /دق/.test(mm[2]) ? n : /يوم|ايام/.test(mm[2]) ? n * 1440 : n * 60; }
        if (/قدم|قدّم/.test(text)) mins = -mins;
        ns = new Date(s0.getTime() + mins * 60000);
      } else if (t.hasDate || t.hasTime) {
        if (t.hasDate) ns = new Date(sod(t.start).getTime() + (s0 - sod(s0)));
        if (t.hasTime) { const tt = new Date(t.start); ns.setHours(tt.getHours(), tt.getMinutes(), 0, 0); if (!t.hasDate && ns < now && sod(ns).getTime() === sod(now).getTime()) { /* اليوم ووقت فات: خله كذا */ } }
      } else return { reply: 'لوين أأجل «' + ev.title + '»؟ قل مثلاً: «للخميس 5 العصر» أو «ساعة».', ask: true, actions: [], _pend: st.pending = { kind: 'move-to', id: ev.id } };
      const prev = { start: ev.start, end: ev.end, allDay: ev.allDay };
      const patch = { start: ns.toISOString(), end: ev.allDay ? null : new Date(ns.getTime() + dur).toISOString() };
      if (t.hasTime && ev.allDay) { patch.allDay = false; patch.end = new Date(ns.getTime() + 3600000).toISOString(); }
      apply({ type: 'event.update', id: ev.id, patch }, { type: 'event.update', id: ev.id, patch: prev });
      st.last = { kind: 'event', id: ev.id };
      return { reply: 'تم، صار ' + sayEvent(Object.assign({}, ev, patch), now) + '.', actions: [{ type: 'event.update', id: ev.id }] };
    }

    // ---------- حذف ----------
    function remove(text, now, target) {
      const cands = target ? [target] : resolve(text, now, ['event', 'task']);
      if (!cands.length) return { reply: 'ما لقيت شي بهالاسم أحذفه. قل اسم الموعد أو المهمة زي ما هو.', actions: [] };
      if (cands.length > 1) return askChoice(cands, { op: 'del' }, now);
      const c = cands[0];
      if (c.kind === 'event') { apply({ type: 'event.remove', id: c.item.id }, { type: 'event.add', ev: c.item }); return { reply: 'حذفت «' + c.item.title + '». لو غلط قل «تراجع».', actions: [{ type: 'event.remove', id: c.item.id }] }; }
      apply({ type: 'task.remove', id: c.item.id }, { type: 'task.add', task: c.item });
      return { reply: 'شلت مهمة «' + c.item.title + '».', actions: [{ type: 'task.remove', id: c.item.id }] };
    }

    // ---------- عادات ----------
    function logHabit(text, now) {
      const habits = get('habits'); if (!habits.length) return null;
      const nt = norm(text);
      let h = null;
      for (const hint of HABIT_HINTS) {
        if (hint.k.some(k => nt.includes(norm(k))) || (hint.v.some(v => nt.includes(norm(v))) && !hint.k.length)) {
          h = habits.find(x => hint.h.some(n => norm(x.name).includes(norm(n)) || x.id === n));
          if (h) break;
        }
      }
      if (!h) { const r = resolve(text, now, ['habit']); if (r.length) h = r[0].item; }
      if (!h) return null;
      const n = h.type === 'count' ? (findCount(clean(text)) || 1) : 1;
      apply({ type: 'habit.log', id: h.id, n }, { type: 'habit.log', id: h.id, n: -n });
      st.last = { kind: 'habit', id: h.id };
      const after = store.habitStatus ? store.habitStatus(h.id) : null;
      return { reply: h.type === 'count' ? 'سجلت ' + n + ' لـ«' + h.name + '»' + (after ? ' (' + after.done + ' من ' + after.target + ')' : '') + ' 💧' : 'عاش! سجلت «' + h.name + '» اليوم ✓', actions: [{ type: 'habit.log', id: h.id, n }] };
    }

    // ---------- مهام ----------
    function addTask(text, now) {
      const spans = [];
      const t = when(text, now, spans);
      const scope = /اسبوعي|هالاسبوع|هذا الاسبوع|خلال الاسبوع/.test(norm(text)) ? 'week' : 'day';
      let title = pretty(strip(text, spans, FILLERS.concat(['هالاسبوع', 'هذا الاسبوع', 'خلال الاسبوع', 'اسبوعيه', 'اسبوعي'])));
      title = title.replace(/^علي[اّ]?\s+/, ''); if (/ذكرني\s+ب(?:ال|[أا])?\S/.test(text)) title = title.replace(/^بال(?=\S{3})/, 'ال').replace(/^ب(?=(?:موعد|اختبار|اجتماع|دواء|فاتور|تسليم|مذاكر|شراء|دفع|سداد|تجديد|زيار|اتصال)\S*)/, '');
      if (!title) return { reply: 'وش المهمة؟', ask: true, actions: [], _p: (st.pending = { kind: 'task-title' }) };
      const task = { id: uid(), title, done: false, scope, created: now.toISOString() };
      if (t.hasDate) task.due = sod(t.start).toISOString();
      if (t.hasTime) { task.due = t.start.toISOString(); task.remindAt = t.start.toISOString(); }
      if (t.repeat) task.repeat = t.repeat;
      apply({ type: 'task.add', task }, { type: 'task.remove', id: task.id });
      st.last = { kind: 'task', id: task.id };
      return { reply: 'ضفت مهمة «' + title + '»' + (task.due ? ' ' + describeDay(new Date(task.due), now) + (t.hasTime ? ' الساعة ' + fmtTime(t.start) : '') : scope === 'week' ? ' لهالأسبوع' : '') + (task.repeat ? '، ' + ({ day: 'كل يوم', week: 'كل أسبوع', month: 'كل شهر', year: 'كل سنة' }[task.repeat.every]) : '') + (t.hasTime ? ' وبذكرك فيها' : '') + '.', actions: [{ type: 'task.add', id: task.id }] };
    }
    function doneItem(text, now) {
      const cands = resolve(text, now, ['task', 'habit']);
      if (!cands.length) { const h = logHabit(text, now); if (h) return h; return null; }
      if (cands.length > 1 && cands[0].kind !== cands[1].kind) cands.length = 1;
      if (cands.length > 1) return askChoice(cands, { op: 'done' }, now);
      const c = cands[0];
      if (c.kind === 'habit') return logHabit(c.item.name, now);
      apply({ type: 'task.update', id: c.item.id, patch: { done: true, doneAt: now.toISOString() } }, { type: 'task.update', id: c.item.id, patch: { done: false, doneAt: null } });
      const left = get('tasks').filter(t => !t.done).length;
      return { reply: 'عاش! ✓ «' + c.item.title + '»' + (left ? '، باقي ' + left : '، خلصت كل مهامك 🎉'), actions: [{ type: 'task.update', id: c.item.id }] };
    }
    function listTasks() {
      const open = get('tasks').filter(t => !t.done);
      if (!open.length) return { reply: 'ما عليك شي، كل مهامك خالصة 🎉', actions: [] };
      const day = open.filter(t => t.scope !== 'week'), week = open.filter(t => t.scope === 'week');
      return { reply: (day.length ? 'مهام اليوم:\n' + day.slice(0, 10).map(t => '• ' + t.title).join('\n') : '') + (week.length ? (day.length ? '\n\n' : '') + 'مهام الأسبوع:\n' + week.slice(0, 10).map(t => '• ' + t.title).join('\n') : ''), actions: [] };
    }

    // ---------- مؤقت التركيز ----------
    function timer(text, now) {
      if (VERB.timerStop.test(text)) { apply({ type: 'timer.stop' }, false); return { reply: 'وقفت المؤقت.', actions: [{ type: 'timer.stop' }] }; }
      if (/كم باقي|باقي كم/.test(text) && store.timerStatus) { const s = store.timerStatus(); return { reply: s && s.running ? 'باقي ' + fmtMin(Math.ceil(s.leftMin)) + (s.label ? ' على «' + s.label + '»' : '') : 'ما فيه مؤقت شغال.', actions: [] }; }
      const spans = [];
      let minutes = findDuration(clean(text), spans, true) || 25;
      const pom = /بومودورو|pomodoro/.test(text);
      if (pom && !spans.length) minutes = 25;
      // مربوط بمهمة؟
      let label = strip(clean(text), spans, FILLERS.concat(['شغل', 'شغلي', 'ابدا', 'ابدأ', 'مؤقت', 'موقت', 'تايمر', 'بومودورو', 'ركز', 'بركز', 'اركز', 'تركيز', 'فوكس', 'focus', 'على', 'جلسه', 'جلسة']));
      let taskId = null;
      if (label) { const hit = bestMatch(get('tasks').filter(t => !t.done), label, t => t.title); if (hit) { taskId = hit.id; label = hit.title; } }
      apply({ type: 'timer.start', minutes, label, taskId }, false);
      return { reply: 'بدأ مؤقت التركيز ' + fmtMin(minutes) + (label ? ' على «' + label + '»' : '') + '. بالتوفيق 🎯', actions: [{ type: 'timer.start', minutes }] };
    }

    // ---------- وقت الجوال / الريلز ----------
    function screen(text, now) {
      const nt = norm(text);
      if (/(?:حدد|خل|خلي|حط|ابي)\s.*(?:حد|وقت|ميزانيه|ساعه|دقيقه)/.test(nt) || /حدي|ميزانيتي/.test(nt)) {
        const mins = findDuration(clean(text), [], true);
        if (mins) { apply({ type: 'screen.budget', minutes: mins }, false); return { reply: 'تمام، حدك اليومي للترفيه ' + fmtMin(mins) + '. بنبهك لما تقرب.', actions: [{ type: 'screen.budget', minutes: mins }] }; }
      }
      if (/كم باقي|باقي لي|كم استخدمت|كم ضيعت/.test(nt) && store.screenStatus) {
        const s = store.screenStatus(); if (!s) return null;
        return { reply: 'استخدمت ' + fmtMin(s.used) + (s.budget ? ' من ' + fmtMin(s.budget) + (s.used >= s.budget ? '. خلص حدك اليوم، يكفي 😅' : '. باقي لك ' + fmtMin(s.budget - s.used) + '.') : '.'), actions: [] };
      }
      const mins = findDuration(clean(text), [], true);
      if (!mins) return null;
      apply({ type: 'screen.log', minutes: mins }, { type: 'screen.log', minutes: -mins });
      const s = store.screenStatus ? store.screenStatus() : null;
      return { reply: 'سجلت ' + fmtMin(mins) + ' ترفيه.' + (s && s.budget ? (s.used >= s.budget ? ' ⚠️ وصلت حدك اليوم (' + fmtMin(s.budget) + ').' : ' باقي لك ' + fmtMin(s.budget - s.used) + '.') : ''), actions: [{ type: 'screen.log', minutes: mins }] };
    }

    // ---------- مصاريف ----------
    function expense(text, now) {
      const spans = [], amount = findAmount(clean(text), spans) || (() => { const m = /(\d+(?:\.\d+)?)/.exec(clean(text)); if (m) { spans.push([m.index, m.index + m[0].length]); return +m[1]; } return null; })();
      if (!amount) return null;
      const title = strip(clean(text), spans, FILLERS.concat(['صرفت', 'دفعت', 'شريت', 'اشتريت', 'حاسبت', 'كلفني', 'كلفتني', 'مصروف', 'على', 'في', 'حق'])) || 'مصروف';
      const exp = { id: uid(), amount, title, at: now.toISOString() };
      apply({ type: 'expense.add', exp }, { type: 'expense.remove', id: exp.id });
      const today = get('expenses').filter(x => sod(new Date(x.at)).getTime() === sod(now).getTime()).reduce((s, x) => s + (+x.amount || 0), 0);
      return { reply: 'سجلت ' + amount + ' ريال «' + title + '». مجموع اليوم ' + today + ' ريال.', actions: [{ type: 'expense.add', id: exp.id }] };
    }

    function note(text, now) {
      const body = clean(text).replace(VERB.note, '').trim(); if (!body) return { reply: 'وش أكتب؟', ask: true, actions: [] };
      const n = { id: uid(), text: body, created: now.toISOString() };
      apply({ type: 'note.add', note: n }, { type: 'note.remove', id: n.id });
      return { reply: 'كتبتها ✍️', actions: [{ type: 'note.add', id: n.id }] };
    }

    function undo() {
      const u = st.undo.pop();
      if (!u || !u.inverse) return { reply: 'ما فيه شي أتراجع عنه.', actions: [] };
      if (u.inverse.type === 'batch') { u.inverse.actions.forEach(x => store.apply(x)); const p = st.proposals.find(x => x.id === u.action.id); if (p) p.status = 'pending'; }
      else store.apply(u.inverse);
      return { reply: 'تراجعت ↩️', actions: [u.inverse] };
    }

    const HELP = 'كلّمني عادي، وأنا أحط كل شي في قسمه:\n• مواعيد ومهام: «اجتماع الأحد 10 الصبح» · «ذكرني أدفع الفاتورة بكرة» · «وش عندي اليوم؟»\n• الدراسة: «عندي رياضيات كل أحد 8 الصبح» · «اختبار فيزياء الخميس الجاي»\n• فلوسك: «قهوة بـ 18» · «سلفت محمد 200» · «ميزانيتي 3000» · «كم صرفت هالشهر؟»\n• البيت: «نبي حليب وخبز» · «جوازي ينتهي 5/3/2028» · «عيد ميلاد سارة 14 مارس»\n• صحتك: «شربت كاستين ماء» · «وزني 78» · «نمت 7 ساعات» · «بنش 60 كيلو 8 مرات»\n• المذاكرة والحفظ: «بطاقة: apple = تفاحة» · «حفظت سورة الملك» · «وش علي مراجعة؟»\n• التركيز والجوال: «ركز 25 دقيقة» · «حدد وقت الريلز ساعة»\n• شكل موقعك: «حط الصلاة بالرئيسية» · «شغل قسم المباريات» · «افتح فلوسي»\n• وارفع لي صورة أو ملف: جدول، فاتورة، أو محادثة، وأطلع لك اللي فيه.\n• أي شي غلط قل «تراجع».';

    // سؤال: ما نضيف ولا نحذف بسببه شي
    const isAsk = nt => /^(?:كم|متي|وش|ايش|شو|شنو|ويش|مين|منو|وين|كيف|ليش|ليه|هل|اي)\s/.test(nt);
    // طلب جديد كامل، مو جواب على سؤالنا اللي قبل
    const isFresh = nt => isAsk(nt) || (nt.split(' ').length > 1 && /^(?:احذف|احذفي|امسح|الغ|الغي|كنسل|شيل|اجل|اخر|قدم|انقل|ذكرني|نبهني|سجل|ضيف|اضف|حط|عندي|عندنا|افتح|صرفت|دفعت|اشتريت|خلصت|شربت|قريت|اجتماع|موعد)\s/.test(nt));
    const PAST = /^(?:صليت|نمت|صحيت|رحت|جيت|رجعت|اكلت|تعشيت|تغديت|فطرت|افطرت|تسحرت|طلعت|شفت|لعبت|سافرت|قابلت|كلمت|زرت|حضرت|داومت|درست|ذاكرت|تعبت|زعلت|كنت|كان)\s/;

    // ---------- الرد على سؤال معلّق ----------
    function resume(text, now) {
      const p = st.pending; st.pending = null;
      const ct = clean(text);
      if (p.kind === 'event-time') {
        if (/^(?:لا|طول اليوم|كامل اليوم|اليوم كله|بدون وقت|مو مهم|ما يهم|اي وقت)(?:\s|$)/.test(ct)) { p.ev.allDay = true; p.ev.end = null; p.ev.remind = 0; }
        else {
          const spans = [], t = when(ct, now, spans);
          if (!t.hasTime) { const bare = /^(?:الساع[هة]\s*)?(\d{1,2})(?:\s*(?:و\s*)?(نص|ربع))?$/.exec(ct); if (bare) { const t2 = when('الساعه ' + ct.replace(/^الساع[هة]\s*/, ''), now, []); if (t2.hasTime) Object.assign(t, t2); } if (!t.hasTime) return null; }
          if (strip(ct, spans, FILLERS).split(' ').filter(x => x.length > 2).length > 1) return null; // موعد ثاني بوقته
          const s = new Date(p.ev.start); const tt = t.start; s.setHours(tt.getHours(), tt.getMinutes(), 0, 0);
          const dur = 60 * 60000; p.ev.allDay = false; p.ev.start = s.toISOString(); p.ev.end = new Date(s.getTime() + dur).toISOString(); p.ev.remind = p.ev.remind || 30;
        }
        apply({ type: 'event.add', ev: p.ev }, { type: 'event.remove', id: p.ev.id });
        st.last = { kind: 'event', id: p.ev.id };
        return { reply: 'سجلت ' + sayEvent(p.ev, now) + '.', actions: [{ type: 'event.add', id: p.ev.id }] };
      }
      if (p.kind === 'choose') {
        const k = norm(ct).split(' ')[0]; let i = ORD[k] != null ? ORD[k] : (numTok(k) ? numTok(k) - 1 : null);
        if (i === -1) i = p.cands.length - 1;
        let c = i != null ? p.cands[i] : null;
        if (!c) { // يمكن كتب الاسم
          const items = p.cands.map(c => ({ c, item: get(c.kind === 'event' ? 'events' : c.kind === 'task' ? 'tasks' : 'habits').find(x => x.id === c.id) })).filter(x => x.item);
          const hit = items.map(x => ({ x, s: sim(ct, x.item.title || x.item.name) })).sort((a, b) => b.s - a.s)[0];
          if (hit && hit.s >= 0.5) c = hit.x.c;
        }
        if (!c) return null; // نعامله كطلب جديد
        const item = get(c.kind === 'event' ? 'events' : c.kind === 'task' ? 'tasks' : 'habits').find(x => x.id === c.id);
        if (!item) return { reply: 'ما لقيته، يمكن انحذف.', actions: [] };
        const target = { kind: c.kind, item, s: 1 };
        if (p.then.op === 'del') return remove('', now, target);
        if (p.then.op === 'move') return moveEvent(p.then.text, now, target);
        if (p.then.op === 'done') { if (c.kind === 'habit') return logHabit(item.name, now); return doneItem(item.title, now); }
      }
      if (p.kind === 'move-to') {
        const ev = get('events').find(e => e.id === p.id); if (!ev) return null;
        return moveEvent('اجل ل' + ct, now, { kind: 'event', item: ev, s: 1 });
      }
      if (p.kind === 'task-title') return addTask(ct, now);
      return null;
    }

    // ---------- اختيار المهارة ----------
    function route(text, now) {
      const ct = clean(text), nt = norm(text);
      const T = re => re.test(nt) || re.test(ct);
      if (!ct) return { reply: '', actions: [] };
      if (st.pending) { if (isFresh(nt)) st.pending = null; else { const r = resume(ct, now); if (r) return r; } }
      // موافقة / رفض على اقتراحات الفريق
      if (pendingProps().length) {
        const p0 = pendingProps()[0];
        if (/^(?:اعتمد|نفذ|وافق)\s*(?:ال)?(?:كل|جميع|كلها|الكل)(?:\s|$)/.test(nt)) { const rs = pendingProps().map(p => approve(p, 0)); return { reply: 'تم ✓ نفذت ' + rs.length + (rs.length === 1 ? ' إجراء' : ' إجراءات') + '.', actions: rs.flatMap(r => r.actions) }; }
        const ordm = /^(?:(?:الخيار|خيار|رقم)\s*)?(الاول|الثاني|الثالث|الرابع|1|2|3|4)(?:\s|$)/.exec(nt);
        if (ordm) { const i = { 'الاول': 0, '1': 0, 'الثاني': 1, '2': 1, 'الثالث': 2, '3': 2, 'الرابع': 3, '4': 3 }[ordm[1]]; if (p0.options[i]) return approve(p0, i); }
        if (/^(?:اي|ايه|ايوه|ايوا|اكيد|اوكي|ok|تمام|موافق|اعتمد|اعتمده|اعتمدها|نفذ|نفذه|نفذها|احجز|احجزه|يلا|طيب|سوه|سويه|ابشر)(?:\s|$)/.test(nt)) return approve(p0, 0);
        if (/^(?:لا|لاء|ارفض|بلاش|خلاص لا|لا شكرا|مو لازم|اتركه|اتركها|تجاهل|التالي|الجاي)(?:\s|$)/.test(nt)) return reject(p0);
      }
      if (T(VERB.undo)) return undo();
      if (crew) {
        const goal = crew.goalOf(ct);
        if (goal) {
          const r = crew.run(goal); lastCrew = r;
          st.proposals = r.proposals.slice();
          return { reply: r.reply, actions: [], crew: r, ask: r.proposals.length > 0 };
        }
      }
      // سوالف وأسئلة عامة واضحة (الحال، الوقت، الحساب، التحويل، الصلاة…) قبل ما نحاول نفسرها كموعد
      if (talk) { const q = talk.quick(text); if (q) return { reply: q, actions: [] }; }
      if (T(VERB.greet) && ct.split(' ').length <= 4) { const h = now.getHours(); return { reply: (/السلام|سلام/.test(nt) ? 'وعليكم السلام' : h < 12 ? 'صباح النور' : 'مساء النور') + (name() ? ' يا ' + name() : '') + ' 👋 وش أسوي لك؟', actions: [] }; }
      if (T(VERB.thanks)) return { reply: 'العفو، بالخدمة دايماً 🤍', actions: [] };
      if (T(VERB.help)) return { reply: HELP, actions: [] };
      if (VERB.note.test(ct)) return note(ct, now);
      if (T(VERB.timerStop) || (T(VERB.timer) && !T(VERB.eventish))) return timer(ct, now);
      if (T(VERB.screen) && (findDuration(ct, [], true) || /كم باقي|حدد|حدي|كم استخدمت/.test(nt))) { const r = screen(ct, now); if (r) return r; }
      if (T(VERB.tasksQuery)) return listTasks();
      if (T(VERB.query) || /^(?:وش|ايش)\s+(?:عندي|ورا[يى])/.test(nt)) return queryEvents(ct, now);
      if (T(VERB.del)) return remove(ct, now);
      if (T(VERB.move)) { const r = moveEvent(ct, now); if (r) return r; }
      if (T(VERB.done)) { const r = doneItem(ct, now); if (r) return r; }
      if (T(VERB.habit)) { const r = logHabit(ct, now); if (r) return r; }
      if (T(VERB.expense) && findAmount(ct, []) != null && !/^(?:عندي|معي|باقي|احتاج|ابي|ابغي|ابغا|راتبي)\s/.test(nt) && !isAsk(nt) || /^(?:صرفت|دفعت)\s/.test(nt)) { const r = expense(ct, now); if (r) return r; }
      // إضافة: موعد ولا مهمة؟
      const spans = [], t = when(ct, now, spans);
      if (isAsk(nt) || (PAST.test(nt) && !(t.hasDate && t.start > addDays(sod(now), 1)))) return null;
      const taskFirst = T(VERB.taskish) && !T(VERB.eventish);
      if (taskFirst) return addTask(ct, now);
      const isEvent = T(VERB.eventish) || (t.hasTime && !/^(?:ذكرني|لازم)\s/.test(nt)) || (t.hasDate && !T(VERB.taskish) && toks(ct).length >= 1);
      if (isEvent && (t.hasDate || t.hasTime || T(VERB.eventish))) return addEvent(ct, now);
      if (T(VERB.taskish) || t.hasDate) return addTask(ct, now);
      return null; // ما فهمت
    }

    function splitCommands(text) {
      return clean(text).split(/\s*(?:\n|،|؛|;|\s+وبعدين\s+|\s+ثم\s+|\s+وكمان\s+)\s*|\s+و(?=(?:ذكرني|عندي|ضيف|سجل|احذف|امسح|خلصت|شربت|صرفت|شغل|اجل|أجل|قريت|مشيت)\s)/).map(s => s.trim()).filter(Boolean);
    }

    async function handle(text) {
      const now = nowFn();
      st.history.push({ role: 'user', text });
      const parts = (st.pending || (crew && crew.goalOf(clean(text)))) ? [clean(text)] : splitCommands(text);
      const replies = [], actions = [], executed = []; let ask = false, unknown = [], crewOut = null;
      for (const p of parts) {
        let r;
        // تاريخ أو وقت ما له وجود: نسأل بدل ما نحجز يوم غلط
        const bad = !findAmount(p, []) && when(p, now, []).bad;
        if (bad) { replies.push('«' + bad + '» ما له وجود. اكتب ' + (bad.includes(':') ? 'الوقت مثل 9:30' : 'اليوم والشهر مثل 14/12') + ' وأنا أسجله.'); ask = true; continue; }
        try { r = route(p, now); } catch (e) { r = null; if (opts.debug) console.error(e); }
        if (!r) { unknown.push(p); continue; }
        if (r.reply) replies.push(r.reply);
        actions.push(...(r.actions || [])); if (r.ask) ask = true; if (r.crew) crewOut = r.crew; if (r.executed) executed.push(r.executed);
      }
      if (unknown.length && opts.llm) {
        try {
          const r = await opts.llm({ text: unknown.join('، '), now, history: st.history.slice(-8), context: snapshot(now), toolSpec: TOOL_SPEC });
          if (r && r.actions) for (const a of r.actions) { const inv = inverseOf(a); apply(normalizeLLMAction(a), inv); actions.push(a); }
          if (r && r.reply) replies.push(r.reply);
          unknown = [];
        } catch (e) { /* نكمل بالرد المحلي */ }
      }
      // ما فهمها كأمر؟ نسولف ونجاوب بدل «ما فهمت»
      let link = null, vague = false;
      if (unknown.length && talk) {
        try { const tr = await talk.reply(unknown.join(' ')); if (tr && tr.reply) { replies.push(tr.reply); link = tr.link || null; vague = tr.understood === false; unknown = []; } } catch (e) { if (opts.debug) console.error(e); }
      }
      if (unknown.length) replies.push(replies.length ? 'وما فهمت: «' + unknown.join('، ') + '»' : 'ما فهمت عليك 🤔 جرّب مثلاً: «اجتماع الأحد 10 الصبح» أو «وش عندي بكرة؟» أو «ذكرني أدفع الفاتورة». اكتب «وش تقدر تسوي» للمزيد.');
      const out = { reply: replies.join('\n'), actions, ask, understood: !unknown.length && !vague, crew: crewOut, executed, link };
      st.history.push({ role: 'agent', text: out.reply });
      if (st.history.length > 30) st.history.splice(0, st.history.length - 30);
      return out;
    }

    // ملخص للذكاء السحابي
    function snapshot(now) {
      return {
        now: now.toISOString(), name: name(),
        events: get('events').filter(e => evEnd(e) >= now).sort((a, b) => evStart(a) - evStart(b)).slice(0, 30).map(e => ({ id: e.id, title: e.title, start: e.start, end: e.end, allDay: e.allDay, cat: e.cat })),
        tasks: get('tasks').filter(t => !t.done).slice(0, 30).map(t => ({ id: t.id, title: t.title, scope: t.scope, due: t.due })),
        habits: get('habits').map(h => ({ id: h.id, name: h.name, type: h.type }))
      };
    }
    function normalizeLLMAction(a) {
      if (a.type === 'event.add') { const ev = Object.assign({ id: uid(), cat: 'personal', allDay: false, remind: 30, notes: '' }, a.ev || a); delete ev.type; return { type: 'event.add', ev }; }
      if (a.type === 'task.add') { const task = Object.assign({ id: uid(), done: false, scope: 'day', created: new Date().toISOString() }, a.task || a); delete task.type; return { type: 'task.add', task }; }
      return a;
    }
    function inverseOf(a) {
      const n = normalizeLLMAction(a);
      if (n.type === 'event.add') { a.ev = n.ev; return { type: 'event.remove', id: n.ev.id }; }
      if (n.type === 'task.add') { a.task = n.task; return { type: 'task.remove', id: n.task.id }; }
      if (n.type === 'event.update') { const e = get('events').find(x => x.id === n.id); return e ? { type: 'event.update', id: n.id, patch: { start: e.start, end: e.end, allDay: e.allDay, title: e.title } } : null; }
      if (n.type === 'event.remove') { const e = get('events').find(x => x.id === n.id); return e ? { type: 'event.add', ev: e } : null; }
      return null;
    }

    return {
      busy: t => !!st.pending && !isFresh(norm(t || '')),
      handle, state: st, snapshot, HELP,
      proposals: () => st.proposals,
      approve: (id, opt) => approve(st.proposals.find(p => p.id === id), opt),
      reject: id => reject(st.proposals.find(p => p.id === id)),
      lastCrew: () => lastCrew
    };
  }

  // وصف الأدوات للذكاء السحابي (نفس الأدوات المحلية)
  const TOOL_SPEC = `أنت مساعد تنظيم وقت داخل داشبورد شخصي. ترد بلهجة سعودية مختصرة وودودة.
ارجع JSON فقط بالشكل: {"reply":"...","actions":[...]}
الأدوات المتاحة (actions):
- {"type":"event.add","ev":{"title":"","start":"ISO","end":"ISO|null","allDay":false,"cat":"meeting|work|health|study|deen|sport|match|family|social|travel|errand|personal","remind":30}}
- {"type":"event.update","id":"...","patch":{"start":"ISO","end":"ISO","title":""}}
- {"type":"event.remove","id":"..."}
- {"type":"task.add","task":{"title":"","scope":"day|week","due":"ISO|null"}}
- {"type":"task.update","id":"...","patch":{"done":true}}
- {"type":"habit.log","id":"...","n":1}
- {"type":"timer.start","minutes":25,"label":""}
- {"type":"note.add","note":{"text":""}}
استخدم الوقت الحالي والمواعيد الموجودة في السياق. لا تخترع معرفات؛ استخدم الموجودة.`;

  const api = { create, CATS, TOOL_SPEC, catName };
  root.MadarAgent = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
