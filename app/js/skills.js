/* ============ مهارات المساعد على الأقسام ============
   «جوازي ينتهي 5/3» ← الوثائق · «سلفت محمد 200» ← الديون · «نبي حليب وخبز» ← المقاضي · «حط الصلاة بالرئيسية»
   Skills.run(text, now) → null (مو شغلنا) أو { reply, undo?, go?, ask? }
   كل مهارة: [الاسم، دالة(c, n, now)]. c = كلامه بعد التنظيف، n = نفسه بحروف موحدة (ا، ه، ي).           */
(function () {
  'use strict';
  const S = window.Store, D = () => S.data, N = window.MadarNLU, U = window.Understand, L = window.Links, P = window.Put;
  const pad = n => String(n).padStart(2, '0'), ymd = L.ymd, sod = L.sod, days = L.days, nz = L.norm, money = v => (Math.round(v * 100) / 100).toLocaleString('en-US') + ' ريال';
  const dn = n => MW.util.dn(n), inD = n => n === 0 ? 'اليوم' : n === 1 ? 'بكرة' : n === -1 ? 'أمس' : n > 0 ? 'بعد ' + dn(n) : 'من ' + dn(-n), DAY = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], fD = d => { d = typeof d === 'string' ? new Date(d + 'T00:00') : d; return d.getDate() + ' ' + MON[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); };
  const hm = t => MW.util.fmtTime(t), hmD = d => hm(pad(d.getHours()) + ':' + pad(d.getMinutes()));
  const NUMW = /(\d+(?:\.\d+)?)/, ASK = /^(?:كم|متي|وش|ايش|شنو|شو|وين|مين|منو|من\s+(?:يطلب|اطلب)|هل|كيف|اي\s)|\?|؟/;
  const when = (c, now) => { const sp = [], w = N.when(c, now, sp); return Object.assign(w, { sp, rest: f => N.strip(c, sp, f || []), day: w.hasDate ? ymd(w.start) : '' }); };
  const num = c => { const m = N.clean(c).replace(/(\d),(\d{3})/g, '$1$2').match(/(\d+(?:\.\d+)?)\s*(الف|آلاف|الاف|k)?/i); return m ? +m[1] * (m[2] ? 1000 : 1) : null; };
  const cut = (c, ...re) => { re.forEach(r => { c = c.replace(r, ' '); }); return c.replace(/\s+/g, ' ').replace(/^[\s:،,.\-؟?]+|[\s:،,.\-؟?]+$/g, '').trim(); };
  const ok = (a, reply) => ({ reply, undo: [a.undo], go: a.page });
  const like = (a, b) => { a = nz(a).replace(/^(?:ال|لل)/, ''); b = nz(b).replace(/^(?:ال|لل)/, ''); return !!a && !!b && (a === b || (a.length > 2 && b.includes(a)) || (b.length > 2 && a.includes(b))); };
  const best = (list, t, f) => { const k = nz(t).split(' ').map(x => x.replace(/^(?:ال|لل|ب|و)(?=\S{3})/, '')).filter(x => x.length > 1); if (!k.length) return null; return list.map(x => ({ x, s: k.filter(z => nz(f(x)).includes(z)).length / k.length })).filter(z => z.s >= .5).sort((a, b) => b.s - a.s).map(z => z.x)[0] || null; };
  const to = n => /^ال/.test(n) ? 'لل' + n.slice(2) : 'ل' + n; // أحمد ← لأحمد، الدكان ← للدكان
  // نكتب الكلمة زي ما كتبها هو («سارة» مو «ساره»)
  const og = (c, s) => { const m = {}; c.split(/\s+/).forEach(x => { m[nz(x)] = x; }); return String(s).split(' ').map(x => m[x] || x).join(' '); };
  const listAnd = a => a.length < 2 ? a.join('') : a.slice(0, -1).join('، ') + ' و' + a[a.length - 1];
  const one = (w, x, key) => { const id = x.id; return () => { const z = P.items(w).find(i => i.id === id); if (z) Object.assign(z, key); }; };

  // ---------- أسماء الأقسام زي ما الناس يقولونها ----------
  const ALIAS = {
    pray: 'الصلاه|صلاه|مواقيت الصلاه|اوقات الصلاه|الاذان', cal: 'التقويم|تقويم|الكالندر', tasks: 'المهام|مهام|مهامي|المهمات', habits: 'العادات|عادات|عاداتي', next: 'يومك|يومي|ملخص اليوم|ملخص يومي', day: 'جدول اليوم|جدول يومي|مواعيد اليوم|مواعيدي|المواعيد', hadith: 'الحديث|حديث اليوم|حديث', lec: 'المحاضرات|محاضراتي|محاضرات', exam: 'الامتحان',
    water: 'الماء|المويه|الماي|شرب الماء', sleep: 'النوم|نومي', steps: 'الخطوات|المشي|خطواتي', meds: 'الادويه|الدواء|ادويتي', weight: 'الوزن|وزني', ifast: 'الصيام المتقطع', expenses: 'المصاريف|مصاريفي|المصروفات|صرفياتي', budget: 'الميزانيه|ميزانيتي|ميزانيه', payday: 'الراتب|راتبي', subs: 'الاشتراكات|اشتراكاتي', savings: 'الادخار|التوفير|التحويشه', debts: 'الديون|ديوني|السلف',
    shopping: 'المقاضي|مقاضي|قائمه المقاضي|السوبرماركت|التسوق|البقاله', car: 'السياره|سيارتي|صيانه السياره', docs: 'الوثائق|وثائقي|الاوراق', weather: 'الطقس|الجو', classes: 'جدولي|جدول الكلاس|الجدول الدراسي|الكلاسات|كلاساتي|الحصص', examcd: 'الاختبارات|اختباراتي|الاختبار', gpa: 'المعدل|معدلي', focus: 'التركيز|المؤقت|مؤقت التركيز|البومودورو', goals: 'الاهداف|اهدافي', ideas: 'الافكار|افكاري', wins: 'الانجازات|انجازاتي', weekplan: 'خطه الاسبوع|خطتي', top3: 'اهم 3|اهم ثلاث', matrix: 'المصفوفه|ايزنهاور', reels: 'الريلز|التيك توك',
    matches: 'المباريات|مباريات|مباريات فريقي|الكوره', occasions: 'المناسبات|مناسباتي|اعياد الميلاد', reading: 'القراءه|الكتب|كتبي', memories: 'الذكريات|الالبوم|الصور', tasbeeh: 'التسبيح|السبحه|المسبحه', wird: 'الورد|وردي|القران|ورد القران', azkar: 'الاذكار|اذكاري|اذكار الصباح|اذكار المساء', kahf: 'الكهف|سوره الكهف', fasting: 'الصيام|ايام الصيام', qibla: 'القبله|اتجاه القبله', dua: 'الدعاء|دعاء اليوم', wheel: 'عجله القرار|العجله|عجله', lifedays: 'عمري|كم عمري', note: 'الملاحظه|الملاحظات|ملاحظاتي', countdown: 'العداد|عداداتي|العد التنازلي', followers: 'المتابعين|متابعيني', deals: 'الاعلانات|التعاونات', script: 'السكربت', cards: 'البطاقات|بطاقاتي|فلاش كاردز|الفلاش كاردز|فلاش كارد|انكي|بطاقات المذاكره', gym: 'التمارين|تماريني|النادي|الجيم|جدول النادي|التمرين', hifz: 'الحفظ|حفظي|حفظ القران|مراجعه الحفظ'
  };
  const PAGES = { home: 'الرئيسيه|البدايه|الصفحه الرئيسيه', deen: 'اذكاري|الدين|ديني|صفحه الاذكار', prod: 'الانتاجيه|انتاجيتي', health: 'صحتي|الصحه', money: 'فلوسي|الفلوس|الماليه', fun: 'هواياتي|الهوايات', life: 'حياتي|الحياه', study: 'دراستي|الدراسه', creator: 'صناع المحتوى|المحتوى', basic: 'اساسي' };
  function section(t) { // اسم → { id, type?, name }
    const q = nz(t).replace(/^(?:قسم|خانه|ويدجت|بطاقه)\s+/, '').trim(); if (q.length < 2) return null; const out = [];
    const add = (id, type, name, names, page) => { let s = 0; names.forEach(n => { n = nz(n); if (!n) return; const a = n.replace(/^ال/, ''), b = q.replace(/^ال/, ''); if (n === q || a === b) s = Math.max(s, 3); else if (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a))) s = Math.max(s, 2); }); if (s) out.push({ id, type, name, page, s }); };
    MW.blocks().forEach(b => add(b.id, null, b.name, [b.name].concat((ALIAS[b.id] || '').split('|')), b.page));
    Object.keys(MW.all()).forEach(k => { const w = P.widget(k), d = MW.get(k); add(w ? w.id : null, k, (w && w.title) || d.title, [(w && w.title) || '', d.title, d.name].concat((ALIAS[k] || '').split('|')), (w && w.page) || d.cat); });
    (D().widgets || []).forEach(w => add(w.id, w.type, w.title, [w.title || ''], w.page)); return out.sort((a, b) => b.s - a.s)[0] || null;
  }
  const sections = t => { const whole = section(t); if (whole && whole.s === 3) return { got: [whole], miss: [] }; const got = [], miss = []; cut(t).split(/\s*[،,]\s*|\s+و(?=\S{3})/).filter(Boolean).forEach(x => { const s = section(x); if (s) { if (!got.some(g => g.id === s.id && g.type === s.type)) got.push(s); } else miss.push(x); }); return { got, miss }; };
  const snapHome = () => { const a = JSON.stringify([D().pin || {}, D().layout || null]); return () => { const [p, l] = JSON.parse(a); D().pin = p; if (l) D().layout = l; }; };
  const snapW = () => { const a = JSON.stringify([D().widgets || [], D().offW || {}, D().pin || {}, D().layout || null, (D().theme || {}).hidden]); return () => { const [w, o, p, l, h] = JSON.parse(a), d = D(); w.forEach(x => { if (!(d.widgets || []).some(y => y.id === x.id)) (d.widgets = d.widgets || []).push(x); }); d.widgets = d.widgets.filter(x => w.some(y => y.id === x.id)); d.offW = o; d.pin = p; if (l) d.layout = l; if (d.theme) d.theme.hidden = h; }; };

  // ---------- المهارات ----------
  const FOODISH = t => U.FOOD.test(t) || U.FOOD.test(nz(t).replace(/^(?:ال|لل)/, '')) || /(?:^|\s)(?:ال)?(?:خس|ليمون|ثوم|بقدونس|كزبر[هة]|نعناع|كرتون|علب[هة]|معلبات|بهارات|صلص[هة]|زيتون|تونه|حلاو[هة]|ايسكريم|بيبسي|كولا|فحم|بخور|قريمبيري|كريم[هة]|شوفان|مكسرات|جح|بطيخ|عنب|فراول[هة]|مانجو|باذنجان|كوسا|ذر[هة]|فول|نسكافي[هة]|مقاضي)(?:\s|$)/.test(t);
  const splitItems = t => [...new Set(t.split(/[،,]|\s+و(?!رق|رد|جب|سا|ايت)\s*(?=\S{2})/).map(x => cut(x, /^(?:شوي[هة]?|بعض|كم)\s+/).replace(/^ال(?=\S{2,})/, '')).filter(x => x.length > 1))];
  const NOT_T = ['نبي', 'ابي', 'احتاج', 'نحتاج', 'ابغا', 'ابغى', 'نبغى', 'نبغا', 'لازم', 'يوم', 'من', 'لين', 'الى', 'كل', 'عندي', 'لي', 'في', 'الساعه', 'سجل', 'اضف', 'ضيف', 'حط'];
  const DOCS = [[/جواز/, 'جواز السفر'], [/رخص[هة] (?:ال)?سير|استمار/, 'تجديد الاستمارة'], [/رخص/, 'رخصة القيادة'], [/هوي[هة]|هويتي|بطاق[هة] (?:ال)?احوال/, 'الهوية الوطنية'], [/اقام/, 'الإقامة'], [/تامين (?:ال)?(?:سيار|مركب)/, 'تأمين السيارة'], [/(?:ال)?فحص (?:ال)?دوري/, 'الفحص الدوري'], [/تامين/, 'تأمين طبي'], [/زيت/, 'تغيير الزيت'], [/كفر/, 'تغيير الكفرات'], [/بطاري/, 'البطارية']];
  const docName = n => { const d = DOCS.find(z => z[0].test(n)); return d && d[1]; };
  // «جواز أبوي» غير جوازي: نحفظه باسم صاحبه
  const ownerDoc = t => { const a = cut(t).split(' '); if (a.length !== 2 || !docName(nz(a[0])) || /ي$/.test(a[0]) || /^ال/.test(a[1]) || /^(?:سفر|قياد|سيار|سياره|سيارتي|حقي|حقتي|طبي|صحي|سير|وطني|دوري|جديد|زيت)/.test(nz(a[1]))) return null; return a.join(' '); };
  const nextEid = now => { const h = MW.util.hijri(now); return h && (h.m < 10 || h.m === 12 && h.d > 13) ? 'عيد الفطر' : 'عيد الأضحى'; };
  const addMany = (list, f) => { const u = list.map(f); return { undo: u.map(a => a.undo), page: u[0].page }; };

  const SK = {
    // ===== الصفحات والرئيسية =====
    home(c, n) {
      let m = n.match(/^(?:فضي|فرغ|امسح|نظف|صفر)\s+(?:كل\s+)?(?:الصفحه\s+)?(?:الرئيسيه)(?:\s+كلها)?$/); if (m) { const u = snapHome(); D().pin = {}; return { reply: 'فضّيت الرئيسية. كل الأقسام باقية في صفحاتها.', undo: [u], go: 'home' }; }
      const H = '(?:في|ب|بال|على|علي|لل|الى|الي|من|ع)?\\s*(?:ال|لل|بال)?(?:صفحه\\s+)?(?:ال|لل|بال)?رئيسيه$';
      m = n.match(new RegExp('^(?:شيل|شل|احذف|امسح|ازل|ازيل|طلع|نزل|اخفي|خف)\\s+(.+?)\\s+' + H)) || n.match(new RegExp('^(?:ما ابي|ما ابغي|ما ابغا|ما اريد)\\s+(.+?)\\s+' + H));
      if (m) { const { got, miss } = sections(m[1]), on = got.filter(g => MW.isPinned(g.id)); if (!got.length) return { reply: 'ما عرفت أي قسم تقصد بـ«' + og(c, miss[0]) + '».' }; if (!on.length) return { reply: '«' + got[0].name + '» مو في الرئيسية أصلاً.' }; const u = snapHome(); on.forEach(g => MW.pin(g.id, false)); return { reply: 'شلت ' + listAnd(on.map(g => '«' + g.name + '»')) + ' من الرئيسية، و' + (on.length > 1 ? 'كل واحد باقي في صفحته.' : 'باقي في صفحته.'), undo: [u], go: 'home' }; }
      m = n.match(new RegExp('^(?:حط|ثبت|ضيف|اضف|خل|خلي|نزل|جيب|ابغا|ابغي|ابي|اريد|ودي|انقل|حطي|ضع)\\s+(?:لي\\s+)?(?:قسم\\s+)?(.+?)\\s+' + H.replace('|من|', '|'))) || n.match(/^(?:ثبت|ثبتي)\s+(?:قسم\s+)?(.+)$/);
      if (!m) return null; const { got, miss } = sections(m[1]); if (!got.length) return /رئيسيه/.test(n) ? { reply: 'ما لقيت قسم اسمه «' + og(c, miss[0]) + '». قل لي اسمه زي ما هو في صفحته.' } : null;
      const u = snapW(); got.forEach(g => { if (!g.id) g.id = P.need(g.type).w.id; MW.pin(g.id, true); }); return { reply: 'حطيت ' + listAnd(got.map(g => '«' + g.name + '»')) + ' في الرئيسية ✓' + (miss.length ? ' وما عرفت «' + miss.join('، ') + '».' : ''), undo: [u], go: 'home' };
    },
    onoff(c, n) {
      const m = n.match(/^(?:طفي|طف|اطفي|الغ|الغي|اخف|اخفي|احذف|شيل)\s+قسم\s+(.+)$/), k = !m && n.match(/^(?:شغل|رجع|فعل|ضيف|اضف|ابغا|ابغي|ابي|اظهر|افتح)\s+(?:لي\s+)?قسم\s+(.+)$/); if (!m && !k) return null;
      const s = section((m || k)[1]); if (!s) return { reply: 'ما لقيت قسم اسمه «' + og(c, (m || k)[1]) + '».' }; const u = snapW();
      if (s.type) { if (!!P.widget(s.type) === !!k) return { reply: k ? '«' + s.name + '» شغال أصلاً.' : '«' + s.name + '» مطفي أصلاً.', go: k ? s.page : null }; P.turn(s.type, !!k); }
      else { const t = D().theme = D().theme || {}, hid = (t.hidden || ['lec', 'exam']).filter(x => x !== s.id); if (m) hid.push(s.id); t.hidden = hid; }
      return { reply: k ? 'شغّلت «' + s.name + '» ✓' : 'طفّيت «' + s.name + '». لو رجّعته يرجع باللي فيه.', undo: [u], go: k ? (MW.get(s.type) || {}).cat || s.page : null };
    },
    open(c, n) {
      const m = n.match(/^(?:افتح|افتحي|وديني|روح|خذني|انتقل|ورني|وريني)\s+(?:لي\s+)?(?:(?:ل|الي|علي)\s*)?(?:لصفحه\s+|صفحه\s+|قسم\s+|لقسم\s+)?(.+)$/) || n.match(/^وين\s+(?:القي\s+|احصل\s+|الاقي\s+)?(?:قسم\s+|صفحه\s+)(.+?)\s*[؟?]*$/); if (!m) return null;
      if (/^(?:ال)?(?:اعدادات|تخصيص|ثيم|ثيمات|خلفيه|خلفيات|خط)$/.test(m[1].replace(/[؟?]/g, '').trim())) { MW.openDesigner && MW.openDesigner(/ثيم/.test(m[1]) ? 'theme' : /خلفي/.test(m[1]) ? 'bg' : /خط/.test(m[1]) ? 'font' : /تخصيص/.test(m[1]) ? 'secs' : 'general'); return { reply: 'فتحتها لك.' }; }
      const q = m[1].replace(/^لل?(?=\S{3})/, x => x === 'لل' ? 'ال' : '').replace(/[؟?]/g, '').trim(), pgs = MW.pages(), f = x => x.replace(/^ال/, '');
      const pg = pgs.find(p => f(nz(p.name)) === f(q)) || (k => k && pgs.find(p => p.id === k))(Object.keys(PAGES).find(k => PAGES[k].split('|').some(x => f(x) === f(q)))); if (pg) return { reply: 'هذي صفحة «' + pg.name + '».', go: pg.id };
      const s = section(q); if (!s) return null; if (s.type && !P.widget(s.type)) return { reply: '«' + s.name + '» مطفي عندك. قل «شغل قسم ' + s.name + '» وأشغله.' };
      return { reply: '«' + s.name + '» في صفحة «' + MW.pageName(s.page) + '».', go: s.page, flash: s.id };
    },

    // ===== المقاضي =====
    shopping(c, n) {
      if (/^(?:وش|ايش|شنو|شو|كم)\s.*(?:ناقص|مقاضي|نشتري|اشتري)|^(?:ورني|وريني|اعرض)\s+(?:ال)?مقاضي/.test(n)) { const L2 = P.items('shopping').filter(x => !x.done); return { reply: L2.length ? 'ناقصكم ' + L2.length + (L2.length <= 10 && L2.length > 2 ? ' أغراض' : ' غرض') + ': ' + L2.slice(0, 20).map(x => x.t).join('، ') + '.' : 'قائمة المقاضي فاضية. قل «نبي حليب وخبز» وأضيفها.', go: 'life' }; }
      let m = c.match(/^(?:(?:ضيف|[اأ]ضف|حط|سجل|زود)\s+(.+?)\s+(?:في|على|لل|ل|بال|ب)?\s*(?:ال|لل|بال)?(?:قائم[هة]\s+)?(?:ال|لل)?(?:مقاضي|سوبرماركت|بقال[هة])|(?:ال)?مقاضي\s*[:：]\s*(.+))$/), T = m && (m[1] || m[2]);
      if (!T) { m = c.match(/^(?:نبي|نبغى|نبغا|ناقصنا|ناقصني|يبيلنا|نحتاج|[اأ]حتاج|[اأ]بي|[اأ]بغى|[اأ]بغا|[اأ]شتري?|جيب|جيبوا|جيبي|خلص\s+(?:من\s+)?عندنا|خلص\s+علينا|خلصنا|خلص|انتهى)\s+(?:لنا\s+|لي\s+|معك\s+|من\s+(?:السوبرماركت|البقال[هة])\s+)?(.+)$/); if (m) { const it = splitItems(m[1]); if (it.length && !N.findAmount(c, []) && it.filter(FOODISH).length >= it.length / 2 && !when(c, new Date()).hasTime) T = m[1]; } }
      if (T) { const it = splitItems(cut(T, /(?:^|\s)من\s+(?:السوبرماركت|البقال[هة]).*$/)), add = it.filter(t => !P.find('shopping', { t })); if (!it.length) return null; if (!add.length) return { reply: listAnd(it.map(x => '«' + x + '»')) + ' موجودة في المقاضي.', go: 'life' }; const a = addMany(add, t => P.add('shopping', { t })); return { reply: 'ضفت للمقاضي: ' + add.join('، ') + ' 🛒', undo: a.undo, go: a.page }; }
      m = n.match(/^(?:شيل|احذف|امسح|شطب|اشطب|ما نبي|ما ابي)\s+(.+?)\s+(?:من\s+)?(?:ال)?(?:مقاضي|قائمه المقاضي)$/); if (m) { const w = P.widget('shopping'), hit = splitItems(m[1]).map(t => (w && w.items || []).find(x => !x.done && like(x.t, t))).filter(Boolean); if (!hit.length) return { reply: 'ما لقيت «' + og(c, m[1]) + '» في المقاضي.', go: 'life' }; const was = w.items.slice(), id = w.id; w.items = w.items.filter(x => !hit.includes(x)); return { reply: 'شلت ' + listAnd(hit.map(x => '«' + x.t + '»')) + ' من المقاضي.', undo: [() => { const z = D().widgets.find(q => q.id === id); if (z) hit.forEach(x => z.items.splice(Math.min(was.indexOf(x), z.items.length), 0, x)); }], go: 'life' }; }
      m = c.match(/^(?:[اأ]شتريت|شريت|جبت|خذيت|[اأ]خذت)\s+(.+)$/); if (!m || N.findAmount(c, []) || NUMW.test(c)) return null;
      if (/^كل|المقاضي/.test(nz(m[1]))) { const A = P.items('shopping').filter(x => !x.done); if (!A.length) return null; const ids = A.map(x => x.id); A.forEach(x => { x.done = true; }); return { reply: 'شطبت المقاضي كلها، يعطيك العافية 👏', undo: [() => P.items('shopping').forEach(x => { if (ids.includes(x.id)) x.done = false; })], go: 'life' }; }
      const hit = splitItems(m[1]).map(t => P.items('shopping').find(x => !x.done && like(x.t, t))).filter(Boolean); if (!hit.length) return null; hit.forEach(x => { x.done = true; });
      const left = P.items('shopping').filter(x => !x.done).length; return { reply: 'شطبت ' + listAnd(hit.map(x => '«' + x.t + '»')) + ' ✓ ' + (left ? 'باقي ' + left + '.' : 'خلصت المقاضي!'), undo: hit.map(x => one('shopping', x, { done: false })), go: 'life' };
    },

    // ===== الوثائق والسيارة =====
    docs(c, n, now) {
      const all = P.items('docs').concat(P.items('car'));
      if (/^متي\s.*(?:ينتهي|تنتهي|يخلص|تخلص|تجديد|اجدد|صلاحيه)/.test(n)) { const q = cut(n, /متي|ينتهي|تنتهي|يخلص|تخلص|تجديد|اجدد|صلاحيه|[؟?]/g), nm = docName(q), own = ownerDoc(q), x = own ? all.find(z => nz(z.t) === nz(own)) : all.find(z => nm && nz(z.t) === nz(nm)) || (nm ? null : best(all, q, z => z.t)); if (!nm && !x) return null; return x ? { reply: '«' + x.t + '» ' + (days(now, x.d + 'T00:00') < 0 ? 'منتهي ' : 'ينتهي ') + inD(days(now, x.d + 'T00:00')) + ' (' + fD(x.d) + ').', go: 'life' } : { reply: 'ما عندي تاريخ «' + (own || nm) + '»' + '. قل لي مثلاً «جوازي ينتهي 5/3/2028» وأذكرك قبلها.' }; }
      if (/^(?:وش|ايش|متي)\s.*(?:وثائق|اوراقي)/.test(n)) { const A = all.slice().sort((a, b) => a.d < b.d ? -1 : 1); return { reply: A.length ? A.slice(0, 8).map(x => '• ' + x.t + ': ' + inD(days(now, x.d + 'T00:00')) + ' (' + fD(x.d) + ')').join('\n') : 'ما سجلت وثائق للحين.', go: 'life' }; }
      const w = when(c, now); if (!w.hasDate || ASK.test(n)) return null; const exp = /ينتهي|تنتهي|انتهاء|تخلص|يخلص|صلاحي[هة]/.test(n), nm = docName(n), car = /زيت|كفر|بطاري/.test(n) && /جاي|بعد|موعد|لازم|غير/.test(n), renew = nm && /تجديد|جدد/.test(n);
      if ((!exp && !car && !renew) || /اشتراك|^(?:ذكرني|نبهني|لازم|موعد|ابي|ابغي|عندي موعد)(?:\s|$)/.test(n)) return null;
      const left = cut(w.rest(['ينتهي', 'تنتهي', 'تاريخ', 'انتهاء', 'تخلص', 'يخلص', 'صلاحيه', 'تجديد', 'حق'])); if (exp && !nm && !/عقد|ضمان|شهاد|بطاق|كرت|تصريح|تاشير|فيزا|ترخيص/.test(n)) return null; const t = ownerDoc(left) || nm || cut(w.rest(['ينتهي', 'تنتهي', 'تاريخ', 'انتهاء', 'تخلص', 'يخلص', 'صلاحيه', 'حق', 'حقي', 'حقتي'].concat(NOT_T))); if (!t) return null; const a = P.add('docs', { t, date: w.day });
      return ok(a, (a.upd ? 'عدّلت تاريخ «' : 'سجلت «') + t + '» ' + fD(w.day) + '، يعني ' + inD(days(now, w.start)) + '. أنبهك قبلها.');
    },

    // ===== الاشتراكات =====
    subs(c, n, now) {
      const A = P.items('subs');
      if (ASK.test(n) && /اشتراك/.test(n)) { if (!A.length) return { reply: 'ما سجلت اشتراكات. قل «اشتركت في ثمانية 29 كل شهر».' }; const y = A.reduce((s, x) => s + (x.cyc === 'y' ? +x.p : x.p * 12), 0); return { reply: 'عندك ' + (A.length === 1 ? 'اشتراك واحد' : A.length === 2 ? 'اشتراكين' : A.length + ' اشتراكات') + ' بـ' + money(y / 12) + ' بالشهر (' + money(y) + ' بالسنة):\n' + A.map(x => ({ x, r: L.nextRenewal(x, now) })).sort((a, b) => a.r - b.r).slice(0, 8).map(({ x, r }) => '• ' + x.t + ' ' + money(+x.p) + '، يتجدد ' + inD(days(now, r))).join('\n'), go: 'money' }; }
      let m = n.match(/^(?:الغيت|لغيت|الغ|كنسلت|وقفت|احذف)\s+(?:ال)?اشتراك(?:ي)?\s+(?:في\s+|ب)?(.+)$/); if (m) { const x = best(A, m[1], z => z.t); if (!x) return { reply: 'ما لقيت اشتراك باسم «' + og(c, m[1]) + '».' }; const w = D().widgets.find(z => (z.items || []).includes(x)), i = w.items.indexOf(x), id = w.id; w.items.splice(i, 1); return { reply: 'شلت اشتراك «' + x.t + '». توفر ' + money(x.cyc === 'y' ? +x.p : x.p * 12) + ' بالسنة.', undo: [() => { const z = D().widgets.find(q => q.id === id); if (z) z.items.splice(Math.min(i, z.items.length), 0, x); }], go: 'money' }; }
      if (!/اشترك(?:ت)?(?:\s|$)|اشتراك/.test(n) || /الغ|كنسل/.test(n)) return null; const w = when(c, now), p = N.findAmount(c, []) || num(c.split('').map((ch, i) => w.sp.some(([a, b]) => i >= a && i < b) ? ' ' : ch).join('')); if (!(p > 0)) return null;
      const y = /سن[هة]|سنوي|عام/.test(n), t = cut(w.rest([]), /(?:اشتركت|اشتراكي|اشتراك|مشترك)/g, /\d+(?:\.\d+)?/g, /(?:^|\s)(?:ريالات|ريال|رس|ر\.س|كل|بال|بالشهر|بالسن[هة]|شهريا|سنويا|شهر|شهري|سن[هة]|سنوي|يتجدد|تتجدد|تجديده?|عندي|عند|ب|في|ال)(?=\s|$)/g, /(?:^|\s)(?:ريالات|ريال|كل|شهر|سن[هة]|في|ب)(?=\s|$)/g); if (!t) return null;
      const old = P.find('subs', { t }); if (old) { const was = { p: old.p, cyc: old.cyc, d: old.d }; Object.assign(old, { p, cyc: y ? 'y' : 'm' }, w.day ? { d: w.day } : {}); return { reply: 'عدّلت اشتراك «' + old.t + '» إلى ' + money(p) + (y ? ' بالسنة' : ' بالشهر') + '.', undo: [one('subs', old, was)], go: 'money' }; }
      const a = P.add('subs', { t, p, cyc: y ? 'y' : 'm', date: w.day }); return ok(a, 'سجلت اشتراك «' + t + '» ' + money(p) + (y ? ' بالسنة' : ' بالشهر') + '، يتجدد ' + fD(L.nextRenewal(a.item, now)) + '.');
    },

    // ===== الديون =====
    debts(c, n) {
      const A = P.items('debts').filter(x => !x.done), sum = k => A.filter(x => x.k === k).reduce((s, x) => s + +x.v, 0), li = k => A.filter(x => x.k === k).map(x => x.n + ' ' + money(+x.v)).join('، ');
      if (/^(?:مين|من|منو|كم|وش|ايش)\s/.test(n) && /يطلبني|اطلبه|اطلبهم|ديون|سلف|لي عند|علي دين|مسلف/.test(n)) return { reply: !A.length ? 'ما عليك ولا لك ديون مسجلة 🤍' : [sum('them') ? 'لك عند الناس ' + money(sum('them')) + ': ' + li('them') + '.' : '', sum('me') ? 'وعليك ' + money(sum('me')) + ': ' + li('me') + '.' : ''].filter(Boolean).join('\n').replace(/^و/, ''), go: 'money' };
      let q1 = n.match(/^كم\s+(?:اطلب|لي عند|يطلبني|تطلبني|علي ل)\s*(.+?)؟?$/); if (q1) { const y = A.filter(x => like(x.n, q1[1])); return { reply: y.length ? y.map(x => x.k === 'them' ? 'لك عند ' + x.n + ' ' + money(+x.v) + '.' : 'عليك ' + to(x.n) + ' ' + money(+x.v) + '.').join('\n') : 'ما فيه دين مسجل باسم «' + og(c, q1[1]) + '».', go: 'money' }; }
      q1 = n.match(/^(.+?)\s+(?:سدد|سددني|سددت|رجع لي|رد لي|دفع لي|عطاني حقي)$/); if (q1) { const x = best(A.filter(z => z.k === 'them'), q1[1], z => z.n); if (x) { x.done = true; return { reply: 'تسدد ✓ ما لك عند ' + x.n + ' شي من هالدين (' + money(+x.v) + ').', undo: [one('debts', x, { done: false })], go: 'money' }; } }
      let m = n.match(/^(.+?)\s+(?:رجع|رد|سدد|عطاني|دفع|رجعت|سددت)\s*(?:لي\s+|ني\s+)?(?:ال)?(?:فلوس|فلوسي|دين|دينه|سلف|سلفه|مبلغ|اللي عليه).*$/) || n.match(/^(?:سددت|رجعت|رديت|دفعت)\s+(?:ل)?(.+?)\s+(?:ال)?(?:فلوسه|فلوسها|دينه|دين|سلف|سلفه|سلفته|فلوس)$/);
      if (m) { const me = /^(?:سددت|رجعت|رديت|دفعت)/.test(n), x = best(A.filter(z => z.k === (me ? 'me' : 'them')), m[1], z => z.n) || best(A, m[1], z => z.n); if (!x) return { reply: 'ما لقيت دين مسجل باسم «' + og(c, m[1]) + '».' }; x.done = true; return { reply: 'تسدد ✓ ' + (x.k === 'me' ? 'ما عليك ' + to(x.n) : 'ما لك عند ' + x.n) + ' شي من هالدين (' + money(+x.v) + ').', undo: [one('debts', x, { done: false })], go: 'money' }; }
      const v = num(c); if (!(v > 0) || ASK.test(n)) return null; const nm = s => cut(s, /\d+(?:\.\d+)?/g, /(?:^|\s)(?:ريالات|ريال|رس|الاف|الف|مبلغ|سلف[هة]?|دين|اليوم|امس)(?=\s|$)/g, /^(?:ل|من|على|عند)\s+/, /(?:^|\s)(?:ب|مبلغ)$/);
      const put = (k, who) => { who = nm(who); if (!who || who.length > 30) return null; return ok(P.add('debts', { n: who, v, k }), k === 'them' ? 'سجلت: لك عند ' + who + ' ' + money(v) + '.' : 'سجلت: عليك ' + to(who) + ' ' + money(v) + '.'); };
      if ((m = c.match(/^(?:سلفت|[اأ]قرضت|دينت|استلف مني|تسلف مني)\s+(.+)$/)) || (m = c.match(/^(?:[اأ]طلب|لي عند|لي على)\s+(.+)$/)) || (m = c.match(/^(.+?)\s+(?:تسلف|استلف|[اأ]خذ سلف[هة])\s+مني(.*)$/))) return put('them', m[1] + ' ' + (m[2] || ''));
      if ((m = c.match(/^(?:تسلفت|استلفت|[اأ]قترضت|سلفني|سلفتني|[اأ]خذت سلف[هة]|علي ل|علي دين ل)\s*(.+)$/)) || (m = c.match(/^(.+?)\s+(?:يطلبني|تطلبني|سلفني|سلفتني|له عندي|لها عندي)\s+(.+)$/))) return put('me', m[1]); return null;
    },

    // ===== الصحة =====
    health(c, n, now) {
      const T = ymd(now);
      if (/^كم\s+(?:صار\s+)?وزني|وزني كم/.test(n)) { const g = ((P.widget('weight') || {}).log || []).slice().sort((a, b) => a.d < b.d ? -1 : 1), x = g[g.length - 1], y = g[g.length - 2]; return { reply: x ? 'آخر وزن سجلته ' + x.v + ' كيلو (' + inD(days(now, x.d + 'T00:00')) + ')' + (y ? '، ' + (x.v < y.v ? 'أقل من قبله بـ' + Math.round((y.v - x.v) * 10) / 10 : x.v > y.v ? 'أكثر من قبله بـ' + Math.round((x.v - y.v) * 10) / 10 : 'نفس اللي قبله') : '') + '.' : 'ما سجلت وزنك للحين. قل «وزني 78».', go: 'health' }; }
      let m = n.match(/^(?:صار\s+|وصل\s+|نزل\s+|زاد\s+)?(?:وزني|وزنت|الوزن)\s+(?:اليوم\s+|صار\s+|وصل\s+|الحين\s+|=\s*)?(\d{2,3}(?:\.\d+)?)(?:\s*(?:كيلو|كغ|كجم|kg))?(?:\s+اليوم)?$/);
      if (m && +m[1] > 20 && +m[1] < 350) { const { w, made } = P.need('weight'), g = w.log = w.log || [], old = g.find(x => x.d === T), was = old && old.v, id = w.id; if (old) old.v = +m[1]; else g.push({ d: T, v: +m[1] }); const pr = g.filter(x => x.d < T).sort((a, b) => a.d < b.d ? 1 : -1)[0]; return { reply: 'سجلت وزنك ' + m[1] + ' كيلو' + (pr ? (pr.v > +m[1] ? '، نزلت ' + Math.round((pr.v - m[1]) * 10) / 10 + ' عن آخر مرة 👏' : pr.v < +m[1] ? '، زايد ' + Math.round((m[1] - pr.v) * 10) / 10 + ' عن آخر مرة' : '') : '') + '.', undo: [() => { const z = D().widgets.find(q => q.id === id); if (!z) return; if (old) { const o = z.log.find(q => q.d === T); if (o) o.v = was; } else z.log = z.log.filter(q => q.d !== T); }], go: 'health' }; }
      if (/^كم\s.*(?:خطوه|خطوات|خطواتي|مشيت)/.test(n)) { const w = P.widget('steps') || {}, k = /امس/.test(n) ? ymd(new Date(now.getTime() - 864e5)) : T, v = (w.log || {})[k] || 0; return { reply: v ? 'مشيت ' + v.toLocaleString('en-US') + ' خطوة ' + (k === T ? 'اليوم' : 'أمس') + ' من ' + (w.goal || 8000).toLocaleString('en-US') + '.' : 'ما سجلت خطوات ' + (k === T ? 'اليوم' : 'أمس') + '. قل «مشيت 6000 خطوة».', go: 'health' }; }
      if (/خطوه|خطوات/.test(n) && !ASK.test(n) && /مشيت|خطواتي|سجل|اليوم|امس|^\d/.test(n)) { const v = Math.round(num(c) || 0); if (v > 0 && v < 2e5) { const k = /امس/.test(n) ? ymd(new Date(now.getTime() - 864e5)) : T, { w } = P.need('steps'), was = (w.log = w.log || {})[k], id = w.id; w.log[k] = v; const g = w.goal || 8000; return { reply: 'سجلت ' + v.toLocaleString('en-US') + ' خطوة' + (v >= g ? '، وصلت هدفك 🎉' : '، باقي ' + (g - v).toLocaleString('en-US') + ' لهدفك.'), undo: [() => { const z = D().widgets.find(q => q.id === id); if (z) { if (was == null) delete z.log[k]; else z.log[k] = was; } }], go: 'health' }; } }
      if (/^كم\s.*(?:نمت|نومي)/.test(n)) { const g = (P.widget('sleep') || {}).log || {}, H = x => { const f = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; }; return (f(x.b) - f(x.a) + 1440) % 1440 / 60; }, v = Object.keys(g).sort().slice(-7).map(k => H(g[k])); return { reply: v.length ? (g[T] ? 'نمت اليوم ' + Math.round(H(g[T]) * 10) / 10 + ' ساعة. ' : '') + 'معدل آخر ' + dn(v.length) + ': ' + Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 + ' ساعة.' : 'ما سجلت نومك. قل «نمت 11 وصحيت 6».', go: 'health' }; }
      if (/^(?:انا\s+)?(?:نمت|رقدت)\s/.test(n)) {
        const FR = { 'نص': 30, 'ربع': 15, 'ثلث': 20 }, WN = { 'وحده': 1, 'واحده': 1, 'ثنتين': 2, 'ثلاث': 3, 'ثلاثه': 3, 'اربع': 4, 'اربعه': 4, 'خمس': 5, 'خمسه': 5, 'ست': 6, 'سته': 6, 'سبع': 7, 'سبعه': 7, 'ثمان': 8, 'ثمانيه': 8, 'تسع': 9, 'تسعه': 9, 'عشر': 10, 'عشره': 10, '11': 11, '12': 12 }, t = s => { const x = s.match(/(?:الساعه\s*)?(\d{1,2}|[ء-ي]+)(?::(\d{2}))?(?:\s*و\s*(نص|ربع|ثلث)|\s+الا\s+(ربع|ثلث))?/); if (!x) return null; const h = +x[1] || WN[x[1]]; return h ? { h: h % 24, m: x[2] ? +x[2] : x[3] ? FR[x[3]] : x[4] ? -FR[x[4]] : 0 } : null; };
        const D1 = (a, b) => { const v = ((a * 60 + b) % 1440 + 1440) % 1440; return pad(Math.floor(v / 60)) + ':' + pad(v % 60); }; let a, b, f = n.match(/(?:نمت|رقدت)\s+(.+?)\s+و?\s*(?:صحيت|قمت|صاحي)\s+(.+)$/);
        if (f) { const x = t(f[1]), y = t(f[2]); if (!x || !y) return null; if (x.h >= 6 && x.h < 12 && !/صبح|الفجر|صباح/.test(f[1])) x.h += 12; else if (x.h === 12) x.h = 0; if (/عصر|مساء|ليل|مغرب|ظهر/.test(f[2]) && y.h < 12) y.h += 12; a = D1(x.h, x.m); b = D1(y.h, y.m); }
        else { f = n.match(/(?:نمت|رقدت)\s+(?:امس\s+|اليوم\s+|البارح\s+)?(\d{1,2}(?:\.\d)?|[ء-ي]+)\s*(?:ساعات|ساعه)(\s+و\s*نص)?/); const h = f && (+f[1] || WN[f[1]]); if (!h || h > 18) return null; const w = P.widget('sleep'), lg = (w && w.log) || {}, lk = Object.keys(lg).sort().pop(); b = lk ? lg[lk].b : '07:00'; const [bh, bm] = b.split(':').map(Number); a = D1(bh, bm - (h + (f[2] ? .5 : 0)) * 60); }
        const { w } = P.need('sleep'), id = w.id, was = (w.log = w.log || {})[T]; w.log[T] = { a, b }; const mn = ((+b.slice(0, 2) * 60 + +b.slice(3)) - (+a.slice(0, 2) * 60 + +a.slice(3)) + 1440) % 1440; return { reply: 'سجلت نومك من ' + hm(a) + ' إلى ' + hm(b) + '، يعني ' + Math.round(mn / 6) / 10 + ' ساعات' + (mn < 360 ? '. حاول تنام بدري الليلة 🌙' : '.'), undo: [() => { const z = D().widgets.find(q => q.id === id); if (z) { if (was) z.log[T] = was; else delete z.log[T]; } }], go: 'health' };
      }
      return null;
    },

    // ===== المناسبات =====
    occasions(c, n, now) {
      const A = P.items('occasions'), K = /ميلاد|ذكري|يوم زواج/;
      if (ASK.test(n) && (K.test(n) || /مناسب/.test(n))) { if (!A.length) return /مناسب|ميلاد/.test(n) ? { reply: 'ما سجلت مناسبات. قل «ميلاد أمي 5 يونيو» وأذكرك كل سنة.' } : null; const q = cut(n, /متي|كم|باقي|علي|وش|ايش|مناسباتي|المناسبات|مناسبه|عيد ميلاد|ميلاد|عيد|[؟?]/g), me = /ميلادي/.test(n), x = me ? A.find(z => nz(z.t) === 'ميلادي') : q && best(A, q, z => z.t); if ((me || q) && !x) return { reply: 'ما سجلتها للحين. قل «ميلاد ' + (me ? 'ي' : og(c, q)) + ' 5 يونيو» وأذكرك كل سنة.'.replace('ميلاد ي', 'ميلادي') }; const L2 = (x ? [x] : A).map(z => ({ z, d: MW.util.yearly(z.d, now) })).sort((a, b) => a.d - b.d).slice(0, 6); return { reply: L2.map(({ z, d }) => (x ? '' : '• ') + '«' + z.t + '» ' + inD(days(now, d)) + ' (' + fD(d) + ')').join('\n'), go: 'fun' }; }
      if (!K.test(n) || /حفل|هديه|كيك|ذكرني/.test(n)) return null; const yr = c.match(/(19\d{2}|20\d{2})/), c2 = yr ? c.replace(/([\/\-.]\s*)?(19\d{2}|20\d{2})/, '') : c, w = when(c2, now); if (!w.hasDate || w.hasTime) return null;
      let t = cut(w.rest(['يوم', 'عيد ميلاد'].concat(NOT_T))); const ml = /ميلاد/.test(n); t = ml ? (/ميلادي/.test(nz(t)) ? 'ميلادي' : 'ميلاد ' + cut(t, /^(?:عيد\s+)?ميلاد\s*/)) : t; if (nz(t) === 'ميلاد') t = 'ميلادي'; if (t.length < 3) return null;
      const d = (yr ? yr[1] : w.start.getFullYear()) + w.day.slice(4), old = P.find('occasions', { t }); if (old) { const was = { d: old.d, y: old.y }; old.d = d; if (yr) old.y = +yr[1]; return { reply: 'عدّلت «' + old.t + '» إلى ' + w.start.getDate() + ' ' + MON[w.start.getMonth()] + '.', undo: [one('occasions', old, was)], go: 'fun' }; }
      return ok(P.add('occasions', { t, date: d, y: ml && yr ? +yr[1] : null }), 'سجلت «' + t + '» ' + w.start.getDate() + ' ' + MON[w.start.getMonth()] + ' من كل سنة، وأذكرك قبلها بيومين 🎂');
    },

    // ===== الدراسة =====
    exams(c, n, now) {
      const X = /(?:^|\s)(?:ال|لل|بال)?(?:اختبار|امتحان|كويز|ميد ?ترم|فاينل|اختباراتي|امتحاناتي|اختبارات|امتحانات)(?:\s|$|[؟?])/; if (!X.test(n)) return null;
      if (ASK.test(n)) { const A = L.exams(D(), now); if (!A.length) return { reply: 'ما عندك اختبارات مسجلة. قل «عندي اختبار فيزياء الخميس 10» أو ارفع صورة الجدول.' }; const q = cut(n, /كم|متي|وش|ايش|باقي|علي|عن|اختباراتي|امتحاناتي|اختبارات|امتحانات|اختبار|امتحان|كويز|الجايه?|القادمه?|عندي|حقي|حق|[؟?]/g).replace(/(^|\s)(?:ال|لل)(?=\s|$)/g, '').trim(), x = q.length > 1 ? best(A, q, e => e.title) : null;
        if (q.length > 1 && !x && !/جاي|قريب/.test(n)) return { reply: 'ما لقيت اختبار «' + og(c, q) + '». أقرب اختبار عندك «' + A[0].title + '» ' + inD(days(now, A[0].start)) + '.', go: 'study' }; const say = e => '«' + e.title + '» ' + inD(days(now, e.start)) + '، ' + DAY[new Date(e.start).getDay()] + ' ' + fD(new Date(e.start)) + (e.allDay ? '' : ' الساعة ' + hmD(new Date(e.start)));
        return { reply: /^(?:وش|ايش|كم)\s+(?:عندي\s+)?(?:اختباراتي|امتحاناتي|الاختبارات|اختبارات)/.test(n) ? A.slice(0, 8).map(e => '• ' + say(e)).join('\n') : say(x || A[0]) + '.', go: 'study' }; }
      if (/^(?:ذكرني|لازم|اذاكر|ابي اذاكر|خلصت|احذف|امسح|الغ|اجل|قدم|انقل|غير)/.test(n)) return null; const w = when(c, now); if (!w.hasDate) return null; const room = c.match(/(?:قاع[هة]|معمل|مبنى)\s*\S+/);
      let t = cut(N.strip(room ? c.replace(room[0], ' '.repeat(room[0].length)) : c, w.sp, NOT_T.concat(['يوم']))); if (!t) return null; const o = { title: t, date: w.day, time: w.allDay ? null : pad(w.start.getHours()) + ':' + pad(w.start.getMinutes()), end: w.end && !w.allDay ? pad(w.end.getHours()) + ':' + pad(w.end.getMinutes()) : null, cat: 'exam', place: room ? room[0] : '' };
      if (P.find('events', o)) return { reply: '«' + t + '» مسجل عندك في نفس اليوم.', go: 'study' }; return ok(P.add('events', o), 'سجلت «' + t + '» ' + DAY[w.start.getDay()] + ' ' + fD(w.day) + (o.time ? ' الساعة ' + hm(o.time) : '') + '، ' + inD(days(now, w.start)) + '. بالتوفيق 🤍');
    },
    classes(c, n, now) {
      const K = /(?:^|\s)(?:ال)?(?:كلاس|كلاسي|كلاسات|كلاساتي|محاضره|محاضرات|محاضراتي|حصه|حصص|حصصي)(?:\s|$|[؟?])/, any = P.items('classes');
      if (ASK.test(n) && (K.test(n) || /جدولي/.test(n)) && !/اختبار/.test(n)) {
        if (!any.length) return { reply: 'ما عندي جدولك. ارفع صورته من 📎 أو قل «عندي رياضيات كل أحد 8 الصبح».' }; if (/جاي|التالي|الحين|بعدين/.test(n)) { const x = L.nextClass(D(), now); return { reply: x ? (x.start <= now ? 'عندك الحين' : 'الجاي') + ' «' + x.title + '» ' + (days(now, x.start) ? DAY[x.start.getDay()] + ' ' : 'اليوم ') + hmD(x.start) + (x.room ? ' في ' + x.room : '') + '.' : 'ما فيه كلاس جاي هالأسبوع.', go: 'study' }; }
        const w = when(c, now), d = w.hasDate ? w.start : now, A = L.classesOn(D(), d); return { reply: A.length ? DAY[d.getDay()] + ' عندك ' + (A.length === 1 ? 'كلاس واحد' : A.length === 2 ? 'كلاسين' : A.length + ' كلاسات') + ':\n' + A.map(x => '• ' + hmD(x.start) + ' ' + x.title + (x.room ? ' · ' + x.room : '')).join('\n') : 'ما عندك كلاسات ' + DAY[d.getDay()] + ' 🎉', go: 'study' };
      }
      const ds = [...new Set(U.allDays(c.replace(/(^|\s)و?(?:كل\s+)?(?=(?:[اأ]حد|[اأ]ثنين|ثلاث|[اأ]ربع|خميس|سبت|جمع))/g, '$1ال').replace(/الال/g, 'ال')))]; if (!ds.length) return null; const every = /(?:^|\s)كل(?:\s|$)/.test(n), known = L.subjects(D()).some(s => L.norm(n).includes(L.norm(s))), AC = /رياضيات|فيزياء|كيمياء|احياء|انجليزي|عربي|اسلامي|قران|علوم|لغتي|تاريخ|جغراف|حاسب|برمج|احصاء|محاسب|اقتصاد|قانون|تشريح|تفاضل|هندس|math|physics|chem|bio|english/i;
      if (!(every || K.test(n)) || /جاي|القادم|بكره/.test(n)) return null; let s = c.replace(/(?:^|\s)من\s+(?:الساع[هة]\s*)?(\d{1,2}(?::\d{2})?)\s*(?:[اإ]لى|لين|ل|حتى)\s*(?:الساع[هة]\s*)?(\d{1,2})(?::(\d{2}))?/, (z, a, b, q) => ' ' + (a.includes(':') ? a : a + ':00') + ' - ' + b + ':' + (q || '00') + ' '); let tm = U.timeOf(s), sp = tm && tm.m;
      if (!tm) { const w = when(c, now); if (!w.hasTime) return null; tm = { start: pad(w.start.getHours()) + ':' + pad(w.start.getMinutes()), end: w.end ? pad(w.end.getHours()) + ':' + pad(w.end.getMinutes()) : '' }; s = N.strip(c, w.sp, []); } else if (sp) s = s.replace(sp, ' ');
      const room = s.match(/(?:قاع[هة]|معمل|مبنى|مدرج)\s*\S+/); if (room) s = s.replace(room[0], ' '); const school = K.test(n) || known || AC.test(n) || !!room; if (!school && ds.length < 2) return null; // «نادي كل أحد» يسويه الوكيل كموعد متكرر
      s = cut(s, /(?:^|\s)و?(?:كل\s+)?(?:ال)?(?:[اأ]حد|[اأ]ثنين|ثلاثاء|ثلاثا|ثلوث|[اأ]ربعاء|[اأ]ربعا|ربوع|خميس|جمع[هة]|سبت)(?=\s|$)/g, /(?:^|\s)و?(?:كل\s+)?(?:ال)?(?:[اأ]حد|[اأ]ثنين|ثلاثاء|ثلاثا|[اأ]ربعاء|[اأ]ربعا|خميس|جمع[هة]|سبت)(?=\s|$)/g, /(?:^|\s)(?:عندي|كلاس|محاضر[هة]|حص[هة]|ماد[هة]|كل|يوم|الساع[هة]|من|الصبح|العصر|الظهر|المغرب|بالليل|في|ضيف|سجل|[اأ]ضف|و)(?=\s|$)/g, /(?:^|\s)(?:عندي|كل|يوم|الساع[هة]|من|الصبح|العصر|في|و)(?=\s|$)/g); if (s.length < 2) return null;
      const D2 = ds.map(d => DAY[d]), tt = hm(tm.start) + (tm.end ? ' إلى ' + hm(tm.end) : '');
      if (school) { const a = addMany(ds.filter(day => !P.find('classes', { t: s, day, time: tm.start })).concat([]), day => P.add('classes', { t: s, day, time: tm.start, end: tm.end || '', room: room ? cut(room[0], /^قاع[هة]\s*/) : '' })); return { reply: 'ضفت «' + s + '» لجدولك: ' + listAnd(D2) + ' ' + tt + (room ? ' في ' + room[0] : '') + '.', undo: a.undo, go: 'study' }; }
      const a = addMany(ds, d => { const x = sod(now); x.setDate(x.getDate() + ((d - x.getDay() + 7) % 7)); return P.add('events', { title: s, date: ymd(x), time: tm.start, end: tm.end || null, cat: /نادي|تمرين|رياض|كور/.test(nz(s)) ? 'sport' : 'personal', repeat: { every: 'week' } }); }); return { reply: 'سجلت «' + s + '» كل ' + listAnd(D2.map(x => x.slice(2))) + ' ' + tt + '.', undo: a.undo, go: 'prod' };
    },
    gpa(c, n) {
      if (/^(?:كم\s+)?معدلي(?:\s+كم)?\s*[؟?]?$/.test(n)) { const w = P.widget('gpa') || {}, A = w.items || [], h = A.reduce((s, x) => s + x.h, 0), q = A.reduce((s, x) => s + x.h * x.g, 0), H = h + (+w.prevH || 0); return { reply: H ? 'معدلك ' + ((q + (+w.prevG || 0) * (+w.prevH || 0)) / H).toFixed(2) + ' من 5' + (h && w.prevH ? ' (هالفصل ' + (q / h).toFixed(2) + ')' : '') + '.' : 'ما سجلت موادك. قل «جبت A في الرياضيات 3 ساعات».', go: 'study' }; }
      const m = c.match(/^(?:جبت|[اأ]خذت|حصلت|طلعت)\s+(?:على\s+)?([A-Da-dFf]\+?)\s+(?:في|ب)\s*(.+)$/i); if (!m) return null; const G = { 'A+': 5, A: 4.75, 'B+': 4.5, B: 4, 'C+': 3.5, C: 3, 'D+': 2.5, D: 2, F: 1 }, g = G[m[1].toUpperCase()], h = (m[2].match(/(\d{1,2})\s*(?:ساع|وحد)/) || [])[1], t = cut(m[2], /\d{1,2}\s*(?:ساعات|ساع[هة]|وحدات|وحد[هة])/).replace(/^ال(?=\S{4})/, 'ال'); if (!t) return null;
      return ok(P.add('grades', { t, h: h || 3, g }), 'مبروك 🎉 سجلت «' + t + '» ' + m[1].toUpperCase() + (h ? '' : ' على 3 ساعات، عدّلها لو غير كذا') + '.');
    },

    // ===== الفلوس =====
    money(c, n, now) {
      const E = D().expenses || [], M = D().money || {};
      if (/ميزاني/.test(n)) {
        if (ASK.test(n) || /باقي/.test(n)) { if (!M.budget) return { reply: 'ما حددت ميزانية. قل «ميزانيتي 3000».', go: 'money' }; const b = MW.money.bud(D()), left = Math.round(b.left); return { reply: left >= 0 ? 'باقي لك ' + money(left) + ' لين الراتب (' + dn(Math.max(1, MW.money.cycle(D()).left)) + ')، يعني ' + money(Math.floor(left / Math.max(1, MW.money.cycle(D()).left))) + ' باليوم.' : 'تجاوزت ميزانيتك بـ' + money(-left) + '.', go: 'money' }; }
        const v = num(c); if (v >= 50) { const was = M.budget; (D().money = D().money || {}).budget = v; P.need('budget'); return { reply: 'ميزانيتك الشهرية صارت ' + money(v) + '.', undo: [() => { if (was == null) delete D().money.budget; else D().money.budget = was; }], go: 'money' }; }
      }
      let m = n.match(/راتب(?:ي)?\s+(?:ينزل\s+|يجي\s+)?(?:يوم\s+)?(\d{1,2})(?:\s|$)/); if (m && !ASK.test(n) && +m[1] >= 1 && +m[1] <= 28) { const was = M.payday; (D().money = D().money || {}).payday = +m[1]; return { reply: 'تمام، راتبك يوم ' + m[1] + ' من كل شهر.', undo: [() => { if (was == null) delete D().money.payday; else D().money.payday = was; }], go: 'money' }; }
      if (/راتب/.test(n) && /متي|كم باقي|باقي/.test(n)) { const y = MW.money.cycle(D()); return { reply: 'الراتب ' + inD(y.left) + ' (' + fD(y.next) + ')' + (M.payday ? '' : '. حسبتها على يوم 27، لو غيره قل «راتبي يوم 25»') + '.', go: 'money' }; }
      const spentQ = /(?:كم|وش|ايش|وين).*(?:صرفت|صرفنا|مصاريفي|مصروفي|صرفي|راحت فلوسي)/.test(n);
      if (spentQ) {
        let a = new Date(now.getFullYear(), now.getMonth(), 1), b = new Date(now.getFullYear(), now.getMonth() + 1, 1), lb = 'هالشهر'; const t0 = sod(now), sh = k => { const d = new Date(t0); d.setDate(d.getDate() + k); return d; };
        if (/اليوم/.test(n)) { a = t0; b = sh(1); lb = 'اليوم'; } else if (/امس|البارح/.test(n)) { a = sh(-1); b = t0; lb = 'أمس'; } else if (/الاسبوع (?:الماضي|اللي فات|اللي راح)/.test(n)) { a = sh(-now.getDay() - 7); b = sh(-now.getDay()); lb = 'الأسبوع الماضي'; } else if (/اسبوع/.test(n)) { a = sh(-now.getDay()); b = sh(1); lb = 'هالأسبوع'; } else if (/الشهر (?:الماضي|اللي فات|اللي راح)/.test(n)) { b = a; a = new Date(now.getFullYear(), now.getMonth() - 1, 1); lb = 'الشهر الماضي'; } else if (/السنه/.test(n)) { a = new Date(now.getFullYear(), 0, 1); lb = 'هالسنة'; }
        let A = E.filter(x => x.at && new Date(x.at) >= a && new Date(x.at) < b); const on = n.match(/(?:علي|في|ع)\s+(?:ال)?(?!اليوم|امس|الشهر|الاسبوع|هال)([^؟?]+?)(?:\s+(?:هالشهر|اليوم|امس|هالاسبوع|الشهر|الاسبوع|هالسنه).*)?[؟?]*$/), S1 = z => z.reduce((s, x) => s + (+x.amount || 0), 0);
        if (on && !/شي/.test(on[1])) { const k = on[1].trim(), kc = MW.money.ecat(k)[0]; let B2 = A.filter(x => nz(x.title).includes(nz(k).replace(/^ال/, ''))); const or = c.split(' ').filter(z => k.split(' ').includes(nz(z))).join(' '); let nm = '«' + (or || k) + '»'; if (!B2.length && kc !== 'أخرى') { B2 = A.filter(x => MW.money.ecat(x.title || '')[0] === kc); nm = kc; } return { reply: B2.length ? 'صرفت ' + money(S1(B2)) + ' على ' + nm + ' ' + lb + ' (' + (B2.length === 1 ? 'مرة وحدة' : B2.length === 2 ? 'مرتين' : B2.length + ' مرات') + ').' : 'ما سجلت شي على ' + nm + ' ' + lb + '.', go: 'money' }; }
        if (!A.length) return { reply: 'ما سجلت مصاريف ' + lb + '. قل «صرفت 25 على قهوة» وأسجلها.', go: 'money' }; const by = {}; A.forEach(x => { const k = MW.money.ecat(x.title || '')[0]; by[k] = (by[k] || 0) + +x.amount; }); const R = Object.entries(by).sort((x, y) => y[1] - x[1]), top = A.slice().sort((x, y) => y.amount - x.amount)[0];
        return { reply: 'صرفت ' + money(S1(A)) + ' ' + lb + '.' + (R.length > 1 ? '\n' + R.slice(0, 4).map(([k, v]) => '• ' + k + ': ' + money(v)).join('\n') : '') + (A.length > 1 ? '\nأكبر مصروف: ' + top.title + ' ' + money(+top.amount) + '.' : ''), go: 'money' };
      }
      if (/^(?:عندي|معي)\s+\d+(?:\.\d+)?\s*(?:الف\s*)?ريال$/.test(n)) return { reply: 'ما سجلتها مصروف. لو تبيها ميزانيتك قل «ميزانيتي ' + num(c) + '».' };
      if (/^راتبي\s+(?:صار\s+)?\d{3,}/.test(n)) return { reply: 'قل لي «ميزانيتي ' + num(c) + '» و«راتبي يوم 27»، وأحسب لك كم باقي وكم تقدر تصرف باليوم.', go: 'money' };
      if (ASK.test(n)) return null;
      // «قهوة 15 وغداء 45»: كل واحد لحاله
      const many = c.replace(/^(?:صرفت|دفعت|شريت|[اأ]شتريت)\s+/, '').match(/^([^\d]{2,30}?)\s+(?:ب\s*)?(\d+(?:\.\d+)?)(?:\s*ريال)?\s*(?:،|,)?\s*و\s*([^\d]{2,30}?)\s+(?:ب\s*)?(\d+(?:\.\d+)?)(?:\s*ريال)?$/); if (many && !when(c, now).hasDate && !/ميزاني|راتب|ساع|دقيق|صفح|وزن/.test(n) && (/^(?:صرفت|دفعت|شريت|اشتريت)/.test(n) || MW.money.ecat(many[1])[0] !== 'أخرى')) { const L2 = [[many[1], +many[2]], [cut(many[3], /^(?:غديت|تغديت)$/) || 'غداء', +many[4]]], a = addMany(L2, ([title, amount]) => P.add('expenses', { title, amount })); return { reply: 'سجلت ' + L2.map(([t, v]) => money(v) + ' «' + t + '»').join(' و') + '.', undo: a.undo, go: 'money' }; }
      const w = when(c, now), V = /^(?:صرفت|دفعت|شريت|اشتريت|حاسبت|كلفني|كلفتني|عبيت|حولت)\s/.test(n), amt = N.findAmount(c, []), simple = c.match(/^(.{2,40}?)\s+(?:ب\s*)?(\d+(?:\.\d{1,2})?)(?:\s*(?:ريالات|ريال|رس))?$/); let v = null, t = '';
      if (V && (amt || NUMW.test(c))) { const body = c.split('').map((ch, i) => w.hasDate && w.sp.some(([a, b]) => i >= a && i < b) ? ' ' : ch).join(''); v = amt || num(body); t = cut(body.replace(/^حولت\s+/, 'تحويل ').replace(new RegExp('(?:^|\\s)(?:ب\\s*)?' + String(v).replace('.', '\\.') + '(?=\\s|$)'), ' '), /^(?:صرفت|دفعت|شريت|[اأ]شتريت|حاسبت|كلفني|كلفتني|عبيت)\s+/, /(?:^|\s)(?:ريالات|ريال|رس|ر\.س)(?=\s|$)/g, /^\s*(?:على|في|حق|ل|قيم[هة])\s+/, /\s+(?:على|في|ب)$/).replace(/^(?:على|في|حق)\s+/, ''); }
      else if (simple && !w.hasDate && !/اشتراك|وزن|معدل|قاع|صفح|دقيق|ساع|خطو/.test(n) && (/\sب\s*\d/.test(c) || MW.money.ecat(simple[1])[0] !== 'أخرى')) { v = +simple[2]; t = simple[1]; }
      if (!(v > 0) || /^\d/.test(t)) return null; const past = w.hasDate && w.start < sod(now), o = { title: t || 'مصروف', amount: v, date: past ? w.day : '' }, a = P.add('expenses', o), k = past ? w.day : ymd(now), tot = D().expenses.filter(x => ymd(new Date(x.at)) === k).reduce((s, x) => s + +x.amount, 0);
      return ok(a, 'سجلت ' + money(v) + ' «' + o.title + '»' + (past ? ' ' + inD(days(now, w.start)) : '') + '. مجموع ' + (past ? 'ذاك اليوم ' : 'اليوم ') + money(tot) + '.');
    },
    fx(c, n) { // عملات سعرها ثابت مقابل الريال
      if (/^كم\s+(?:سعر|صرف|يساوي)?\s*(?:ال)?دولار/.test(n)) return { reply: 'الدولار = 3.75 ريال (سعر ثابت رسمياً، والبنك يزيد عليه رسوم).' }; const R = [[/دولار|\$|usd/i, 3.75, 'دولار'], [/درهم/, 1.0211, 'درهم إماراتي'], [/دينار بحريني/, 9.9734, 'دينار بحريني'], [/ريال قطري/, 1.0302, 'ريال قطري'], [/ريال عماني/, 9.7531, 'ريال عماني']], v = num(c); if (!(v > 0) || !/كم|تساوي|يساوي|بكم|حول/.test(n)) return null; const r = R.find(x => x[0].test(n)); if (!r || !/ريال|سعودي/.test(n)) return null;
      const rev = new RegExp(v + '\\s*(?:ريال(?! قطري| عماني))').test(n), f = x => (Math.round(x * 100) / 100).toLocaleString('en-US'); return { reply: rev ? f(v) + ' ريال = ' + f(v / r[1]) + ' ' + r[2] + '.' : f(v) + ' ' + r[2] + ' = ' + f(v * r[1]) + ' ريال سعودي (السعر الرسمي، والبنك يزيد عليه رسوم).' };
    },

    // ===== الأهداف والأفكار والإنجازات =====
    goals(c, n, now) {
      if (/^(?:وش|ايش|ورني|وريني|كم)\s+(?:هي\s+)?(?:اهدافي|هدفي)/.test(n)) { const G = P.items('goals'); return { reply: G.length ? G.slice(0, 8).map(g => '• ' + g.t + ': ' + (g.cur || 0).toLocaleString('en-US') + ' من ' + (+g.target).toLocaleString('en-US') + ' ' + (g.unit || '')).join('\n') : 'ما كتبت أهدافك للحين. قل «هدفي أقرأ 12 كتاب».', go: 'prod' }; }
      const m = c.match(/^(?:هدفي|هدف(?:ي)?\s*[:：]|حط هدف|ضيف هدف|[اأ]ضف هدف|سجل هدف|هدف جديد)\s*[:：]?\s*(.+)$/); if (!m || ASK.test(n)) return null; const w = when(m[1], now), body = w.hasDate ? w.rest([]) : m[1], x = body.match(/(\d+(?:\.\d+)?)\s*(الف|[اأآ]لاف)?\s*([ء-يa-zA-Z]+)?/), t = cut(body, /\s+(?:قبل|خلال|لين|في)$/); if (!t) return null;
      const g = P.need('goals').w, id = S.uid(), it = { id, t, target: x ? +x[1] * (x[2] ? 1000 : 1) : 100, cur: 0, unit: x ? (x[3] && !/^(?:قبل|في|خلال|لين|هال|هذ)/.test(x[3]) ? x[3] : /وفر|ادخر|اجمع|فلوس|راتب/.test(nz(t)) ? 'ريال' : '') : '%', by: w.day || now.getFullYear() + '-12-31', start: ymd(now) }; (g.items = g.items || []).push(it);
      return { reply: 'حطيت هدفك «' + t + '» لين ' + fD(it.by) + '. حدّث تقدمك من «إنتاجيتي» وأقولك متقدم ولا متأخر 💪', undo: [() => { const z = P.widget('goals'); if (z) z.items = z.items.filter(q => q.id !== id); }], go: 'prod' };
    },
    ideas(c) { const m = c.match(/^(?:فكر[هة]|عندي فكر[هة]|سجل فكر[هة]|جتني فكر[هة])\s*[:：]?\s+(.{3,})$/) || c.match(/^فكر[هة]\s*[:：]\s*(.{3,})$/); return m ? ok(P.add('ideas', { t: cut(m[1]) }), 'حفظتها في أفكارك 💡') : null; },
    wins(c, n) { const m = c.match(/^(?:[اأ]نجزت|حققت)\s+(.{3,})$/); if (!m || D().tasks.some(t => !t.done && like(t.title, m[1]))) return null; const t = cut(m[1], /\s+اليوم$/); return ok(P.add('wins', { t }), 'كفو 👏 سجلتها في إنجازاتك.'); },

    // ===== وش عندي اليوم؟ كل شي مع بعض =====
    today(c, n, now) {
      if (/سبوع|شهر|مهام|مواعيد|اختبار|كلاس/.test(n)) return null; const m = n.match(/^(?:وش|ايش|شنو|شو)\s+(?:عندي|وراي|علي|فيه|جدولي|يومي|برنامجي)(?:\s+(.+?))?\s*[؟?]*$/); if (!m) return null; const w = when(c, now); if (m[1] && !(w.hasDate && !cut(w.rest(['وش', 'ايش', 'شنو', 'شو', 'عندي', 'وراي', 'علي', 'فيه', 'يوم', 'جدولي', 'يومي', 'برنامجي'])))) return null; const d = sod(w.hasDate ? w.start : now), e = new Date(d); e.setDate(e.getDate() + 1); const isT = !days(now, d), R = [];
      S.expand(D().events, d, e).filter(x => new Date(x.start) < e && L.evEnd(x) > (isT ? now : d)).forEach(x => R.push([x.allDay ? d : new Date(x.start), (x.allDay ? 'طول اليوم' : hmD(new Date(x.start))) + ' · ' + x.title])); L.classesOn(D(), d).filter(x => !isT || (x.end || x.start) > now).forEach(x => R.push([x.start, hmD(x.start) + ' · ' + x.title + (x.room ? ' (' + x.room + ')' : '')]));
      const k = ymd(d), T = D().tasks.filter(t => !t.done && (t.date ? (isT ? t.date <= k : t.date === k) : isT)), lb = isT ? 'اليوم' : days(now, d) === 1 ? 'بكرة' : DAY[d.getDay()] + ' ' + fD(d);
      if (!R.length && !T.length) return { reply: 'ما عندك شي ' + lb + ' 🌿' }; R.sort((a, b) => a[0] - b[0]);
      return { reply: (R.length ? 'عندك ' + lb + ':\n' + R.slice(0, 12).map(x => '• ' + x[1]).join('\n') : 'ما عندك مواعيد ' + lb + '.') + (T.length ? '\nومهامك: ' + T.slice(0, 6).map(t => t.title).join('، ') + (T.length > 6 ? ' و' + (T.length - 6) + ' غيرها' : '') + '.' : '') };
    },
    count(c, n, now) {
      if (/^كم\s+(?:مهمه|مهام)\s*(?:عندي|باقي|علي|عندنا)?/.test(n)) { const T = D().tasks.filter(t => !t.done); return { reply: T.length ? 'باقي عليك ' + (T.length === 1 ? 'مهمة وحدة' : T.length === 2 ? 'مهمتين' : T.length + (T.length < 11 ? ' مهام' : ' مهمة')) + ': ' + T.slice(0, 6).map(t => t.title).join('، ') + (T.length > 6 ? '…' : '.') : 'ولا مهمة، كل شي خالص 👏' }; }
      if (/^(?:كم)\s+موعد/.test(n)) { const A = S.expand(D().events, now, new Date(now.getTime() + 7 * 864e5)); return { reply: A.length ? 'عندك ' + (A.length === 1 ? 'موعد واحد' : A.length === 2 ? 'موعدين' : A.length + ' مواعيد') + ' في السبع أيام الجاية.' : 'ما عندك مواعيد في السبع أيام الجاية.' }; }
      return null;
    },
    reading(c, n) {
      const m = n.match(/^(?:قريت|قرات)\s+(\d+)\s*(?:صفحه|صفحات)(?:\s+(?:من\s+)?(?:كتاب\s+)?(.+))?$/); if (!m || /قران|سوره|مصحف|ورد/.test(n)) return null; const A = P.items('reading').filter(x => x.p < x.total), x = m[2] ? best(A, m[2], z => z.t) : A[0]; if (!x) return { reply: m[2] ? 'ما لقيت كتاب «' + og(c, m[2]) + '» في كتبك. ضيفه في «هواياتي» وأتابع لك كم باقي.' : 'أي كتاب؟ ضيفه في «كتبي» بصفحة «هواياتي» وأتابع لك كم باقي. ولو تقصد القرآن قل «قريت وردي».', go: 'fun' };
      const was = x.p; x.p = Math.min(x.total, (+x.p || 0) + +m[1]); return { reply: x.p >= x.total ? 'خلصت «' + x.t + '» 📚 عاش!' : 'وصلت صفحة ' + x.p + ' من ' + x.total + ' في «' + x.t + '» 📖', undo: [one('reading', x, { p: was })], go: 'fun' };
    },
    cancelled(c, n, now) { // «محاضرة الفيزياء اتلغت»
      const m = n.match(/^(.+?)\s+(?:اتلغ[يت]ت?|انلغ[يت]ت?|تلغ[يت]ت?|التغ[يت]ت?|تكنسل(?:ت)?|تاجل(?:ت)?)(?:\s+.*)?$/); if (!m) return null; const x = D().events.filter(e => new Date(e.start) > now).find(e => { const k = nz(m[1]).split(' ').filter(z => z.length > 2); return k.length && k.every(z => nz(e.title).includes(z.replace(/^ال/, ''))); }); if (!x) return { reply: 'تمام. ما لقيت «' + og(c, m[1]) + '» في مواعيدك الجاية، فما غيرت شي.' };
      if (/تاجل/.test(n)) return { reply: '«' + x.title + '» تأجل لمتى؟ قل مثلاً «أجّل ' + x.title + ' للخميس 5 العصر».' }; if (x.repeat) return { reply: '«' + x.title + '» يتكرر، فما حذفته كله. افتحه من التقويم لو تبي تشيله.' };
      const it = JSON.parse(JSON.stringify(x)); D().events = D().events.filter(e => e !== x); return { reply: 'شلت «' + x.title + '» من مواعيدك.', undo: [() => { D().events.push(it); }], go: 'prod' };
    },
    english(c, n, now) { // جملة إنجليزي: نفس فهم الملفات
      if (/[\u0600-\u06ff]/.test(c) || !/[a-z]{3}/i.test(c)) return null; const o = n.match(/^(?:open|go to|show)\s+(?:my\s+)?(.+)$/), E2 = { tasks: 'tasks', calendar: 'cal', prayer: 'pray', habits: 'habits', money: 'money', health: 'health', home: 'home', study: 'study' }; if (o && E2[o[1]]) { const k = E2[o[1]], b = MW.blocks().find(x => x.id === k); return { skill: 'open', reply: 'تفضل.', go: b ? b.page : k, flash: b && k }; }
      const t = c.replace(/^(?:i have|i've got|there is|remind me (?:to|about)|add|please)\s+(?:an?\s+)?/i, ''), r = U.read({ rows: [{ text: t }], now }), ev = (r.events || [])[0], tk = (r.tasks || [])[0]; if (!ev && !tk) return null; const a = ev ? P.add('events', ev) : P.add('tasks', tk); return ok(a, 'سجلت «' + (ev || tk).title + '» ' + ((ev || tk).date ? inD(days(now, (ev || tk).date + 'T00:00')) : '') + ((ev || tk).time ? ' الساعة ' + hm((ev || tk).time) : '') + '.');
    },
    // ===== كم باقي على أي شي؟ =====
    until(c, n, now) {
      const h = n.match(/^(?:بعد كم(?: يوم)?|كم يوم (?:باقي )?(?:علي|ل)?|باقي كم(?: يوم)? (?:علي|ل)?)\s*((?:ال)?عيد.*|رمضان)/); if (h) return { ask: 'كم باقي على ' + (/^(?:ال)?عيد$/.test(h[1]) ? nextEid(now) : h[1]), reply: '' };
      if (/^(?:كم باقي علي|متي) (?:ال)?عيد؟?$/.test(n)) return { ask: 'كم باقي على ' + nextEid(now), reply: '' };
      const m = n.match(/^(?:كم (?:يوم )?باقي|بعد كم يوم|باقي كم)\s+(?:علي\s+|ل|عن\s+)?(.+?)\s*[؟?]*$/); if (!m || /رمضان|عيد|اذان|صلاه|فجر|ظهر|عصر|مغرب|عشاء|ميزاني|راتب|اختبار|امتحان|مؤقت|وقت/.test(m[1])) return null; const q = m[1].replace(/^(?:ال|لل)(?=\S{3})/, ''), hit = best(D().events.filter(x => new Date(x.start) > now), q, x => x.title); if (hit) return { reply: 'باقي ' + dn(Math.max(0, days(now, hit.start))).replace('0 يوم', 'أقل من يوم') + ' على «' + hit.title + '» (' + DAY[new Date(hit.start).getDay()] + ' ' + fD(new Date(hit.start)) + ').' };
      const o = best(P.items('occasions'), q, x => x.t); if (o) return { reply: 'باقي ' + dn(days(now, MW.util.yearly(o.d, now))) + ' على «' + o.t + '».' }; const w = when(N.clean(m[1]), now); return w.hasDate && days(now, w.start) > 0 ? { reply: 'باقي ' + dn(days(now, w.start)) + ' على ' + DAY[w.start.getDay()] + ' ' + fD(w.start) + '.' } : null;
    }
  };
  // ---------- بطاقاتي · تماريني · حفظي ----------
  Object.assign(SK, {
    cards(c, n) {
      const m = c.match(/^(?:ضيف|أضف|اضف|سجل)?\s*(?:بطاق[ةه]|فلاش\s*كارد)\s*[:：]?\s+(.+?)\s*(?:=|←|→|\s[-–]\s|[:؟]\s)\s*(.+)$/); if (m && !/صرف|بنك|ائتمان/.test(m[1])) { const a = MWCards.add(m[1].trim(), m[2].trim()); return { reply: 'ضفت بطاقة في «' + a.where + '»: ' + m[1].trim() + ' ← ' + m[2].trim(), undo: [a.undo], go: a.page }; }
      if (/^(?:ابغي |ابي |كيف )?(?:استورد|ارفع|ادخل)\s+(?:ال)?(?:بطاقات|بطاقاتي|فلاش ?كارد\S*|انكي)|(?:ملف|بطاقات) انكي$/.test(n)) { setTimeout(() => MWCards.import(), 50); return { reply: 'فتحت لك الاستيراد. اختر ملف CSV أو ملف Anki.' }; }
      if (/^(?:كم|باقي كم)\s+(?:ال)?بطاق(?:ه|ات)(?:\s+(?:عندي|علي|باقي\S*|اليوم|لي))*\s*؟?$/.test(n)) { const x = MWCards.left(); return { reply: !x || !x.all ? 'ما عندك بطاقات للحين. قل «بطاقة: apple = تفاحة» أو ارفع ملف Anki من 📎.' : x.n ? 'عليك اليوم ' + x.n + ' من ' + x.all + ' بطاقة. قل «ابدأ البطاقات».' : 'خلصت بطاقات اليوم ✓ وعندك ' + x.all + ' بطاقة.', go: x && 'study' }; }
      if (/^(?:ابدا|راجع|ذاكر|يلا|خلني اراجع|ابغي اراجع|ابي اراجع)\s+(?:ال|مراجعه ال|مراجعه )?(?:بطاقات|بطاقاتي|فلاش ?كارد\S*)\s*$/.test(n)) return MWCards.start() ? { reply: 'يلا نبدأ 💪' } : { reply: (MWCards.left() || {}).all ? 'خلصت بطاقات اليوم ✓' : 'ما عندك بطاقات للحين. ارفع ملف Anki أو CSV من 📎.' };
      return null;
    },
    hifz(c, n) {
      const Q = window.Quran, m = n.match(/^(?:اليوم\s+)?(?:حفظت|خلصت حفظ|كملت حفظ|ختمت حفظ)\s+(?:سوره\s+)?(.+?)(?:\s+(?:كامله|كلها))?(?:\s+(?:من\s+(?:ايه\s+)?(\d+)\s+)?(?:الي|لين|ل|حتي|اول)\s*(?:ايه\s+)?(\d+)(?:\s+اي(?:ات|ه))?)?\s*$/);
      if (m) { const s = Q.surah(m[1].replace(/\s+اليوم$/, '')); if (!s) return null; const v = Q.V[s - 1], a = Math.min(v, +m[3] || v), x = MWHifz.set(s, a), nm = Q.NAMES[s - 1]; return x.old ? { reply: nm + ' مسجلة عندك من قبل ✓', go: x.page } : { reply: (a === v ? 'ما شاء الله، سجلت حفظ سورة ' + nm : 'سجلت حفظك في ' + nm + ' إلى آية ' + a) + ' 🤍 نراجعها بكرة.', undo: [x.undo], go: x.page }; }
      if (/^(?:كم|وش|ايش)\s+(?:انا\s+)?(?:حافظ|حفظت)(?:\s+من)?(?:\s+(?:ال)?قران)?\s*؟?$/.test(n)) { const x = MWHifz.left(); return { reply: x && x.have ? 'حافظ ' + x.txt + ' من 604، ما شاء الله.' : 'ما سجلت حفظك للحين. قل «حفظت سورة الملك» أو افتح «حفظي».', go: x ? x.page : null }; }
      if (/^(?:وش|ايش|شنو|كم)\s+(?:علي\s+)?(?:مراجعه|اراجع|مراجعتي|احفظ|حفظي)(?:\s+(?:اليوم|القران|من القران))*\s*؟?$/.test(n)) { const x = MWHifz.left(), k = MWCards.left(), out = []; if (x && (x.have || x.next)) { if (!/احفظ|حفظي/.test(n) && x.have) out.push(x.list.length ? 'راجع من حفظك: ' + x.list.join('، ') + '.' : 'ما عليك مراجعة حفظ اليوم 🤍'); if (x.next && !x.did) out.push('والحفظ الجديد: ' + x.next + '.'); } if (k && k.n && !/احفظ|حفظي/.test(n)) out.push('وعليك ' + k.n + ' بطاقة مذاكرة.'); return out.length ? { reply: out.join('\n').replace(/^و/, ''), go: x ? x.page : 'study' } : null; }
      return null;
    },
    gym(c, n) {
      const b = n.match(/^(?:كم|وش|ايش)\s+(?:رقمي|اعلي وزن|اقصي وزن|اعلي رقم)(?:\s+القياسي)?(?:\s+(?:في|ب|بال|لي في|رفعته في))?\s*(.+?)\s*؟?$/); if (b) { const x = MWGym.name(b[1].replace(/^(?:في|ب)\s*/, '')); if (!x) return null; const r = MWGym.best(x); return { reply: r ? 'رقمك في ' + x + ': ' + (r.w ? r.w + ' كيلو × ' + r.r : r.r + ' مرة') + ' (' + fD(r.d) + ').' : 'ما سجلت ' + x + ' للحين. قل «' + x + ' 60 كيلو 8 مرات».', go: 'health' }; }
      if (/^(?:وش|ايش|شنو)\s+(?:تمريني|تمرين|اتمرن|العب)(?:\s+(?:اليوم|الجاي|بالنادي))*\s*؟?$/.test(n)) { const p = MWGym.next(), d = MWGym.did(); return { reply: !p ? 'ما عندك جدول تمارين. افتح «تماريني» واختر جدول جاهز.' : (d ? 'تمرنت اليوم ✓ والجاي: ' : 'تمرينك: ') + p.n + '\n' + p.ex.map(e => '• ' + e.n + ' \u2066' + e.s + '×' + e.r.replace('ث', '') + '\u2069' + (/ث/.test(e.r) ? ' ث' : '')).join('\n'), go: p ? 'health' : null }; }
      if (/^(?:اليوم )?(?:تمرنت|رحت (?:ال)?(?:نادي|جيم)|خلصت تمريني)(?: اليوم)?$/.test(n) && (D().habits || []).some(h => h.id === 'sport')) { const k = ymd(now), L = D().habitLog = D().habitLog || {}, was = (L[k] || {}).sport; (L[k] = L[k] || {}).sport = 1; return { reply: 'عاش! علّمت على الرياضة اليوم ✓ لو تبي تسجل أوزانك قل «بنش 60 كيلو 8 مرات».', undo: [() => { const x = D().habitLog[k]; if (x) { if (was) x.sport = was; else delete x.sport; } }] }; }
      if (/^(?:ابدا|يلا)\s+(?:ال)?(?:تمرين|تمريني)$/.test(n) && MWGym.next()) { MWGym.start(); return { reply: 'بدأ التمرين 💪 علّم على كل مجموعة تخلصها.', go: 'health' }; }
      const t = n.replace(/(\d)\s*[x×*]\s*(\d)/g, '$1 كيلو $2 مرات').match(/^(?:اليوم\s+)?(?:سويت|لعبت|رفعت|سجل|جبت)?\s*(.+?)\s+(?:(\d+(?:\.\d+)?)\s*(?:كيلو\S*|كجم|كغم?|kg)(?:\s+(?:في|ب)?\s*(\d+)\s*(?:مرات|مره|عدات|عده|تكرار\S*|reps)?)?|(\d+)\s*(?:مرات|مره|عدات|عده|تكرار\S*))(?:\s+(?:و?ب?)?(\d+)\s*(?:مجموعات|مجموعه|جلسات|جوله|جولات|sets))?\s*$/);
      if (t) { const x = MWGym.name(t[1]); if (!x) return null; const kg = +t[2] || 0, r = +(t[3] || t[4]) || 1, a = MWGym.add(x, kg, r, +t[5] || 1); return { reply: (a.pr ? 'رقم جديد! 🏆 ' : 'سجلت ') + x + ' ' + (kg ? kg + ' كيلو × ' + r : r + ' مرة') + (+t[5] > 1 ? '، ' + t[5] + ' مجموعات' : '') + '.', undo: [a.undo], go: a.page }; }
      return null;
    }
  });
  const ORDER = ['cards', 'hifz', 'gym', 'home', 'onoff', 'open', 'today', 'exams', 'classes', 'docs', 'subs', 'debts', 'health', 'occasions', 'shopping', 'gpa', 'fx', 'goals', 'ideas', 'wins', 'money', 'reading', 'cancelled', 'count', 'until', 'english'];

  function oneCmd(text, now) {
    const c = N.clean(text), n = nz(c).replace(/[؟?]+$/, '؟'); if (!c || c.length > 300) return null;
    for (const k of ORDER) { let r = null; try { r = SK[k](c, n, now); } catch (e) { console.error('skill ' + k, e); } if (r) return Object.assign({ skill: k }, r); } return null;
  }
  // جملة وحدة فيها أكثر من طلب: كل جزء يروح لمهارته، والباقي يرجع للوكيل
  function run(text, now) {
    now = now || new Date(); const whole = oneCmd(text, now), parts = String(text).split(/\s*(?:\n|;|؛|\s+وبعدين\s+|\s+وكمان\s+|\s+و(?=(?:راتبي|ميزانيتي|وزني|صرفت|دفعت|سلفت|ذكرني|اشتركت|مشيت|شربت)\s)|[،,]\s*و?(?=(?:و?(?:صرفت|دفعت|سلفت|وزني|نمت|مشيت|نبي|عندي|عيد|ميلاد|جوازي|اشتركت|ذكرني|حط|افتح|سجل|خلصت|شربت))\s))\s*/).map(x => x.trim()).filter(Boolean);
    if (parts.length < 2) return whole; const got = [], rest = []; parts.forEach(p => { const r = oneCmd(p, now); if (r) got.push(r); else rest.push(p); }); if (got.length < 2 && whole && !rest.length) return whole; if (!got.length) return null;
    return { reply: got.map(r => r.reply).join('\n'), undo: got.flatMap(r => r.undo || []), go: got.length === 1 ? got[0].go : null, rest: rest.join('، '), skill: got.map(r => r.skill).join('+') };
  }
  window.Skills = { run, section, SK };
})();
