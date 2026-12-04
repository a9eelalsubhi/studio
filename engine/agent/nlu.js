/* =========================================================
   فهم الكلام العربي (لهجة سعودية + فصحى) — بدون نت
   يستخرج: التاريخ، الوقت، المدة، التذكير، الأرقام، المبالغ، التكرار
   ويعلّم أماكنها في الجملة (spans) عشان نطلع العنوان نظيف.
   ========================================================= */
(function (root) {
  'use strict';

  const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
  function clean(text) {
    return String(text || '')
      .replace(/[٠-٩]/g, d => AR.indexOf(d)).replace(/[۰-۹]/g, d => FA.indexOf(d))
      .replace(/[ً-ْـ]/g, '').replace(/[؟?!]/g, ' ').replace(/٫/g, '.')
      .replace(/\s+/g, ' ').trim();
  }
  // للمقارنة فقط: يوحّد الهمزات والتاء والياء
  function norm(text) {
    return clean(text).toLowerCase()
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\p{L}\p{N}\s:\/.\-]/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function w(word) {
    return word.replace(/[اأإآ]/g, '[اأإآ]').replace(/[هة](?=$|\s|\))/g, '[هة]').replace(/[يى](?=$|\s|\))/g, '[يى]');
  }
  const B = '(?:^|(?<=[\\s،,.:]))', E = '(?=$|[\\s،,.:])';
  function rx(words, flags) { return new RegExp(B + '(?:' + words.map(w).join('|') + ')' + E, flags || 'i'); }
  function has(text, words) { return rx(words).test(text); }

  const DAYS = [
    { i: 0, w: ['الاحد', 'احد'] }, { i: 1, w: ['الاثنين', 'الاثنينن', 'الثنين', 'اثنين'] },
    { i: 2, w: ['الثلاثاء', 'الثلاثا', 'الثلوث', 'ثلاثاء'] }, { i: 3, w: ['الاربعاء', 'الاربعا', 'الربوع', 'اربعاء'] },
    { i: 4, w: ['الخميس', 'خميس'] }, { i: 5, w: ['الجمعه', 'جمعه'] }, { i: 6, w: ['السبت', 'سبت'] }
  ];
  const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MONTHS = [['يناير', 'جنوري'], ['فبراير'], ['مارس'], ['ابريل'], ['مايو'], ['يونيو'], ['يوليو'], ['اغسطس'], ['سبتمبر'], ['اكتوبر'], ['نوفمبر'], ['ديسمبر']];
  const NUM_WORDS = {
    'واحد': 1, 'واحده': 1, 'وحده': 1, 'ثنتين': 2, 'اثنين': 2, 'اتنين': 2, 'ثنين': 2, 'ثلاث': 3, 'ثلاثه': 3, 'تلات': 3,
    'اربع': 4, 'اربعه': 4, 'خمس': 5, 'خمسه': 5, 'ست': 6, 'سته': 6, 'سبع': 7, 'سبعه': 7, 'ثمان': 8, 'ثمانيه': 8, 'ثمنيه': 8,
    'تمانيه': 8, 'تسع': 9, 'تسعه': 9, 'عشر': 10, 'عشره': 10, 'احدعش': 11, 'حدعش': 11, 'احد عشر': 11, 'اثنعش': 12, 'اطنعش': 12, 'اثنا عشر': 12, 'ثنعش': 12,
    'عشرين': 20, 'ثلاثين': 30, 'اربعين': 40, 'خمسين': 50, 'ستين': 60, 'مية': 100, 'ميه': 100, 'مئه': 100
  };
  const NUM_RE = Object.keys(NUM_WORDS).sort((a, b) => b.length - a.length).map(w).join('|');
  function numTok(tok) {
    if (tok == null) return null;
    if (/^\d+(\.\d+)?$/.test(tok)) return +tok;
    const k = tok.replace(/[ةه]$/, 'ه').replace(/[أإآ]/g, 'ا');
    return NUM_WORDS[k] != null ? NUM_WORDS[k] : null;
  }
  const PERIODS = [
    { k: 'am', def: [5, 30], w: ['الفجر', 'فجرا', 'بعد الفجر', 'بعد صلاه الفجر'] },
    { k: 'am', def: [9, 0], w: ['الصبح', 'الصباح', 'صباحا', 'صباح', 'الضحى', 'ص'] },
    { k: 'noon', def: [12, 30], w: ['الظهر', 'ظهرا', 'بعد الظهر', 'بعد صلاه الظهر', 'الضهر'] },
    { k: 'pm', def: [16, 0], w: ['العصر', 'عصرا', 'بعد العصر', 'بعد صلاه العصر'] },
    { k: 'pm', def: [18, 0], w: ['المغرب', 'بعد المغرب', 'بعد صلاه المغرب'] },
    { k: 'pm', def: [20, 0], w: ['العشاء', 'بعد العشاء', 'بعد صلاه العشاء', 'العشا'] },
    { k: 'pm', def: [19, 0], w: ['المسا', 'المساء', 'مساء', 'مساءا', 'مسا', 'م'] },
    { k: 'night', def: [21, 0], w: ['الليل', 'بالليل', 'الليله', 'ليلا', 'في الليل'] }
  ];

  const pad = n => String(n).padStart(2, '0');
  const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  // يوم/شهر موجود فعلاً؟ (31/02 ما يقفز لمارس)
  const dim = (y, m) => new Date(y, m, 0).getDate();
  function mkDate(d, m, y, today) {
    if (m < 1 || m > 12 || d < 1) return null;
    if (y) return d <= dim(y, m) ? new Date(y, m - 1, d) : null;
    for (let i = 0; i < 5; i++) { const Y = today.getFullYear() + i; if (d <= dim(Y, m)) { const x = new Date(Y, m - 1, d); if (x >= today) return x; } }
    return null;
  }
  // ---------- التاريخ ----------
  function findDate(text, now, spans) {
    const today = sod(now); let m;
    const mark = mm => spans.push([mm.index, mm.index + mm[0].length]);
    const TOM = ['بكره', 'بكرة', 'باكر', 'غدا', 'بكرا', 'الغد'];
    m = new RegExp(B + w('بعد') + '\\s+(?:' + TOM.map(w).join('|') + ')' + E, 'i').exec(text);
    if (m) { mark(m); return { date: addDays(today, 2), explicit: true }; }
    m = new RegExp(B + '(?:بعد|خلال)\\s+(\\d+|' + NUM_RE + ')\\s*(?:يوم|ايام|أيام)' + E).exec(text);
    if (m) { mark(m); return { date: addDays(today, numTok(m[1])), explicit: true }; }
    m = new RegExp(B + 'بعد\\s+يومين' + E).exec(text); if (m) { mark(m); return { date: addDays(today, 2), explicit: true }; }
    m = new RegExp(B + 'بعد\\s+[اأ]سبوعين' + E).exec(text); if (m) { mark(m); return { date: addDays(today, 14), explicit: true }; }
    m = new RegExp(B + 'بعد\\s+(?:[اأ]سبوع|جمع[هة])' + E).exec(text); if (m) { mark(m); return { date: addDays(today, 7), explicit: true }; }
    m = new RegExp(B + '(?:بعد|خلال)\\s+(?:(\\d+|' + NUM_RE + ')\\s*([اأ]سابيع|[اأ]سبوع|[اأ]شهر|شهور|شهر|سنوات|سنين|سن[هة])|(شهرين|سنتين|سن[هة]))' + E).exec(text);
    if (m) { mark(m); const u = m[2] || m[3], k = m[1] ? numTok(m[1]) : /ين$/.test(u) ? 2 : 1, d = new Date(today); if (/سبوع|سابيع/.test(u)) d.setDate(d.getDate() + 7 * k); else { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + (/سن/.test(u) ? 12 : 1) * k); d.setDate(Math.min(day, dim(d.getFullYear(), d.getMonth() + 1))); } return { date: d, explicit: true }; }
    m = new RegExp(B + '(?:في\\s+|قبل\\s+|مع\\s+|ل)?(?:نهاي[هة]|[اآ]خر)\\s+(الشهر|السن[هة]|هالشهر|هالسن[هة])' + E).exec(text);
    if (m) { mark(m); return { date: /شهر/.test(m[1]) ? new Date(today.getFullYear(), today.getMonth() + 1, 0) : new Date(today.getFullYear(), 11, 31), explicit: true }; }
    m = /(?:^|\s)(20\d{2})[-\/](\d{1,2})[-\/](\d{1,2})(?=$|\s)/.exec(text); if (m) { const d = mkDate(+m[3], +m[2], +m[1], today); if (d) { mark(m); return { date: d, explicit: true }; } }
    // التاريخ الهجري: «15 رجب»، «12/7/1448»
    const H = root.Understand || (typeof require !== 'undefined' ? (() => { try { return require('./understand.js'); } catch (e) { return null; } })() : null), hj = H && H.hijriOf && H.hijriOf(text, now);
    if (hj && hj.date) { const at = text.indexOf(hj.m), pre = /(?:^|\s)يوم\s+$/.exec(text.slice(0, at)); spans.push([pre ? pre.index : at, at + hj.m.length]); const [y, mo, d] = hj.date.split('-').map(Number); return { date: new Date(y, mo - 1, d), explicit: true }; }
    m = new RegExp(B + 'بعد\\s+شهر' + E).exec(text); if (m) { mark(m); const d = new Date(today); d.setMonth(d.getMonth() + 1); return { date: d, explicit: true }; }

    m = /(?:^|\s)(?:يوم\s+)?(\d{1,2})\s*[\/\-.]\s*(\d{1,2})(?:\s*[\/\-.]\s*(\d{2,4}))?(?=$|\s)/.exec(text);
    if (m) {
      let y = m[3] ? +m[3] : 0; if (y && y < 100) y += 2000;
      const d = mkDate(+m[1], +m[2], y, today);
      if (d) { mark(m); return { date: d, explicit: true }; }
      if (m[0].includes('/')) { mark(m); return { date: today, explicit: false, bad: m[0].replace(/يوم/, '').trim() }; }
    }
    for (let mi = 0; mi < 12; mi++) {
      m = new RegExp('(?:^|\\s)(?:يوم\\s+)?(\\d{1,2})\\s+(?:' + MONTHS[mi].map(w).join('|') + ')(?:\\s+(\\d{4}))?' + E).exec(text);
      if (m) { mark(m); const d = mkDate(+m[1], mi + 1, m[2] ? +m[2] : 0, today); return d ? { date: d, explicit: true } : { date: today, explicit: false, bad: m[0].replace(/يوم/, '').trim() }; }
    }
    for (const day of DAYS) {
      const stems = day.w.map(x => x.replace(/^ال/, ''));
      const re = new RegExp(B + '(?:(?:يوم|في|ب)\\s*)?(?:(?:' + day.w.map(w).join('|') + ')|(?:لل|بال|ل|ب)(?:' + stems.map(w).join('|') + '))' +
        '(?:\\s+(' + ['الجاي', 'الجايه', 'القادم', 'القادمه', 'اللي جاي', 'هذا', 'ذا'].map(w).join('|') + '))?' +
        '(?:\\s+(?:(?:من|في|ب)\\s*)?(?:ال)?([اأ]سبوع|الاسبوع)\\s+(?:الجاي|القادم|اللي بعده|الي بعده))?' + E, 'i');
      m = re.exec(text);
      if (m) {
        if (day.i === 5 && /صلا[هة]\s+$/.test(text.slice(0, m.index))) continue;
        mark(m);
        let diff = (day.i - today.getDay() + 7) % 7;
        if (diff === 0) diff = m[1] ? 7 : 0;
        if (m[2] || new RegExp(w('الاسبوع') + '\\s+(?:الجاي|القادم)').test(text)) {
          diff = ((7 - today.getDay()) % 7 || 7) + day.i;
          const wk = new RegExp(B + '(?:في\\s+|ب)?' + w('الاسبوع') + '\\s+(?:الجاي|القادم)' + E).exec(text);
          if (wk) spans.push([wk.index, wk.index + wk[0].length]);
        }
        return { date: addDays(today, diff), explicit: true, weekday: day.i };
      }
    }
    m = /(?:^|\s)يوم\s+(\d{1,2})(?=$|\s)/.exec(text);
    if (m && +m[1] && +m[1] <= 31) { mark(m); let d = null; for (let i = 0; i < 4 && (!d || d < today); i++) { const f = new Date(now.getFullYear(), now.getMonth() + i, 1); if (+m[1] <= dim(f.getFullYear(), f.getMonth() + 1)) d = new Date(f.getFullYear(), f.getMonth(), +m[1]); } return { date: d, explicit: true }; }
    m = new RegExp(B + '(?:ل|ب|لين)?(?:' + TOM.map(w).join('|') + ')' + E, 'i').exec(text); if (m) { mark(m); return { date: addDays(today, 1), explicit: true }; }
    m = rx(['اليوم', 'هاليوم', 'الحين', 'الليله']).exec(text); if (m) { if (!/الليل/.test(m[0])) mark(m); return { date: today, explicit: true }; }
    m = rx(['امس', 'البارح']).exec(text); if (m) { mark(m); return { date: addDays(today, -1), explicit: true }; }
    m = /(?:^|\s)(?:في\s+|خلال\s+)?(?:ال)?([أا]سبوع|شهر)\s+(?:ال)?(?:جاي|جايه|جاية|قادم|مقبل)(?=$|\s)/.exec(text);
    if (m) { mark(m); return { date: /شهر/.test(m[1]) ? new Date(today.getFullYear(), today.getMonth() + 1, 1) : addDays(today, 7 - today.getDay()), explicit: true }; }
    return { date: today, explicit: false };
  }

  // ---------- مدى زمني (للأسئلة: هالأسبوع، الشهر الجاي) ----------
  function findRange(text, now) {
    const today = sod(now), dow = today.getDay();
    if (has(text, ['الاسبوع الجاي', 'الاسبوع القادم', 'الاسبوع اللي جاي'])) { const s = addDays(today, (7 - dow) % 7 || 7); return { from: s, to: addDays(s, 7), label: 'الأسبوع الجاي' }; }
    if (has(text, ['هالاسبوع', 'هذا الاسبوع', 'الاسبوع', 'ذا الاسبوع'])) return { from: today, to: addDays(today, 7 - dow), label: 'هالأسبوع' };
    if (has(text, ['الشهر الجاي', 'الشهر القادم'])) { const s = new Date(today.getFullYear(), today.getMonth() + 1, 1); return { from: s, to: new Date(s.getFullYear(), s.getMonth() + 1, 1), label: 'الشهر الجاي' }; }
    if (has(text, ['هالشهر', 'هذا الشهر', 'الشهر'])) return { from: today, to: new Date(today.getFullYear(), today.getMonth() + 1, 1), label: 'هالشهر' };
    if (has(text, ['الويكند', 'الويك اند', 'نهايه الاسبوع', 'الاجازه'])) { const fri = addDays(today, (5 - dow + 7) % 7); return { from: fri, to: addDays(fri, 2), label: 'الويكند' }; }
    return null;
  }

  // ---------- الوقت ----------
  function detectPeriod(text, spans) {
    for (const p of PERIODS) {
      const m = rx(p.w).exec(text);
      if (m) {
        if (/^\s*[مص]\s*$/.test(m[0]) && !/\d\s*[مص](?=$|\s)/.test(text)) continue;
        spans.push([m.index, m.index + m[0].length]); return p;
      }
    }
    return null;
  }
  function applyPeriod(h, p) {
    if (!p) return (h >= 1 && h <= 6) ? h + 12 : h;
    if (p.k === 'am') return h === 12 ? 0 : h;
    if (p.k === 'noon') return h < 6 ? h + 12 : h;
    if (p.k === 'pm') return h < 12 ? h + 12 : h;
    if (p.k === 'night') { if (h === 12) return 24; // ١٢ بالليل = آخر اليوم نفسه
      return h < 5 ? h + 24 : (h < 12 ? h + 12 : h); }
    return h;
  }
  const MIN_RE = '(?:\\s*(?:و\\s*)?(نص|النص|ربع|الربع|ثلث|الثلث|عشر|خمس)|\\s*[اإ]لا\\s*(ربع|ثلث|عشر|خمس)|\\s*و\\s*(\\d{1,2})\\s*(?:دقيقه|دقيقة|د)?)?';
  const FRAC = { 'نص': 30, 'النص': 30, 'ربع': 15, 'الربع': 15, 'ثلث': 20, 'الثلث': 20, 'عشر': 10, 'خمس': 5 };
  function findTime(text, now, spans) {
    let m; const mark = mm => spans.push([mm.index, mm.index + mm[0].length]);
    m = new RegExp(B + '(?:بعد|خلال)\\s+(?:(\\d+)\\s*(دقيقه|دقيقة|دقايق|دقائق|ساعه|ساعة|ساعات)|(ساعه|ساعة|ساعتين|نص ساعه|نص ساعة|نصف ساعه|ربع ساعه|ربع ساعة|دقيقتين))' + E).exec(text);
    if (m) {
      mark(m); let mins;
      if (m[1]) mins = /دق/.test(m[2]) ? +m[1] : +m[1] * 60;
      else mins = { 'ساعه': 60, 'ساعة': 60, 'ساعتين': 120, 'نص ساعه': 30, 'نص ساعة': 30, 'نصف ساعه': 30, 'ربع ساعه': 15, 'ربع ساعة': 15, 'دقيقتين': 2 }[m[3]] || 60;
      return { relative: new Date(now.getTime() + mins * 60000) };
    }
    const period = detectPeriod(text, spans);
    m = /(?:^|\s)(?:(?:على|ع)\s*)?(?:الساع[هة]\s*)?(\d{1,2})[:.](\d{2})(?:\s*([مص])(?=$|\s))?/.exec(text);
    if (m && (+m[2] > 59 || +m[1] > 24)) { if (m[0].includes(':')) { mark(m); return { h: 0, mi: 0, bad: m[1] + ':' + m[2] }; } m = null; }
    if (m) { mark(m); let h = +m[1]; let p = period; if (m[3]) p = { k: m[3] === 'م' ? 'pm' : 'am' }; if (h <= 12 && (p || !/^0/.test(m[1]))) h = applyPeriod(h, p); return { h, mi: +m[2] }; }
    m = new RegExp('(?:^|\\s)(?:(?:على|عل|ع)\\s*)?(?:ال)?(?:ساع[هة])\\s*(\\d{1,2}|' + NUM_RE + ')' + MIN_RE + '(?:\\s*([مص])(?=$|\\s))?' + E).exec(text);
    if (!m && period) m = new RegExp('(?:^|\\s)(?:(?:على|ع)\\s*)?(\\d{1,2}|' + NUM_RE + ')' + MIN_RE + '(?:\\s*([مص])(?=$|\\s))?\\s+(?=' + period.w.map(w).join('|') + ')').exec(text);
    if (!m) m = new RegExp('(?:^|\\s)(\\d{1,2})' + MIN_RE + '\\s*([مص])' + E).exec(text);
    if (!m) m = new RegExp('(?:^|\\s)من\\s*(?:الساع[هة]\\s*)?(\\d{1,2}|' + NUM_RE + ')' + MIN_RE + '(?:\\s*([مص]))?(?=\\s+(?:[اإ]لى|الين|لين|حتى|ل))').exec(text);
    if (!m) m = new RegExp('(?:^|\\s)(?:على|ع)\\s*(\\d{1,2})' + MIN_RE + E).exec(text);
    if (m) {
      const h0 = numTok(m[1]);
      if (h0 != null && h0 <= 24) {
        mark(m); let mi = 0, h = h0;
        if (m[2]) mi = FRAC[m[2]] || 0;
        if (m[3]) { mi = 60 - (FRAC[m[3]] || 0); h = h - 1; if (h === 0) h = 12; }
        if (m[4]) mi = +m[4];
        let p = period; if (m[5]) p = { k: m[5] === 'م' ? 'pm' : 'am' };
        if (h <= 12) h = applyPeriod(h, p);
        return { h, mi };
      }
    }
    if (period) return { h: period.def[0], mi: period.def[1], fromPeriod: true };
    // رقم لحاله بعد يوم: «الأحد ١١» «بكرة ٤ ونص»
    m = new RegExp('(?:' + ['احد', 'اثنين', 'ثلاثاء', 'ثلاثا', 'اربعاء', 'اربعا', 'خميس', 'جمعه', 'سبت', 'بكره', 'بكرا', 'باكر', 'اليوم', 'الليله'].map(w).join('|') + ')\\s+(\\d{1,2})' + MIN_RE + '(?!\\s*(?:يوم|ايام|أيام|دقيق|ساع|ريال|كاس|صفح|مر|/|\\d))' + E).exec(text);
    if (m && +m[1] > 0 && +m[1] <= 12) {
      const at = m.index + m[0].indexOf(m[1], m[0].search(/\s/));
      spans.push([at, m.index + m[0].length]);
      return { h: applyPeriod(+m[1], null), mi: m[2] ? (FRAC[m[2]] || 0) : m[4] ? +m[4] : 0 };
    }
    return null;
  }

  function minutesFrom(n, unit, word) {
    if (n != null) return /دق/.test(unit) ? n : /يوم|ايام/.test(unit) ? n * 1440 : n * 60;
    return { 'ساعه': 60, 'ساعة': 60, 'ساعتين': 120, 'نص ساعه': 30, 'نص ساعة': 30, 'نصف ساعه': 30, 'ساعه ونص': 90, 'ساعة ونص': 90, 'ربع ساعه': 15, 'ربع ساعة': 15, 'دقيقتين': 2, 'يوم': 1440, 'يومين': 2880, 'اسبوع': 10080, 'أسبوع': 10080 }[word] || null;
  }
  const DUR_WORDS = '(?:(\\d+|' + NUM_RE + ')\\s*(دقيقه|دقيقة|دقايق|دقائق|د|ساعه|ساعة|ساعات)|(ساعه ونص|ساعة ونص|ساعتين|ساعه|ساعة|نص ساعه|نص ساعة|نصف ساعه|ربع ساعه|ربع ساعة|دقيقتين))';
  function findDuration(text, spans, loose) {
    let m = new RegExp(B + '(?:لمد[هة]|مدته|مدتها|تطول|تاخذ|ياخذ)\\s+' + DUR_WORDS + E).exec(text);
    if (!m && loose) m = new RegExp(B + DUR_WORDS + E).exec(text);
    if (!m) return null;
    spans.push([m.index, m.index + m[0].length]);
    return m[1] ? minutesFrom(numTok(m[1]), m[2]) : minutesFrom(null, null, m[3]);
  }
  function findEndHour(text, spans) {
    const m = new RegExp('(?:^|\\s)(?:[اإ]لى|الين|لين|حتى|ل)\\s*(?:الساع[هة]\\s*)?(\\d{1,2}|' + NUM_RE + ')(?:\\s*(?:و\\s*)?(نص|ربع))?' + E).exec(text);
    if (!m) return null; const h = numTok(m[1]); if (h == null || h > 24) return null;
    spans.push([m.index, m.index + m[0].length]);
    return { h, mi: m[2] === 'نص' ? 30 : m[2] === 'ربع' ? 15 : 0 };
  }
  function findReminder(text, spans) {
    const m = new RegExp('(?:ذكرني|نبهني|تذكير|وذكرني)\\s*(?:قبل(?:ه|ها)?)\\s*(?:ب)?\\s*(?:(\\d+|' + NUM_RE + ')\\s*(دقيقه|دقيقة|دقايق|ساعه|ساعة|ساعات|يوم|ايام)|(ساعه|ساعة|ساعتين|نص ساعه|نص ساعة|نصف ساعه|يومين|يوم|ربع ساعه|ربع ساعة|اسبوع|أسبوع))' + E).exec(text);
    if (!m) return null; spans.push([m.index, m.index + m[0].length]);
    return m[1] ? minutesFrom(numTok(m[1]), m[2]) : minutesFrom(null, null, m[3]);
  }
  // تكرار: كل يوم / كل خميس / كل أسبوع / كل شهر
  function findRepeat(text, spans) {
    let m = new RegExp(B + '(?:كل|يوميا|اسبوعيا|شهريا)(?:\\s+(يوم|اسبوع|أسبوع|شهر|سنه|سنة|' + DAYS.map(d => d.w.map(x => w(x.replace(/^ال/, ''))).join('|')).join('|') + '))?' + E).exec(text);
    if (!m) return null;
    const t = m[0];
    let r = null;
    if (/يومي|كل\s+يوم/.test(t)) r = { every: 'day' };
    else if (/اسبوع|أسبوع/.test(t)) r = { every: 'week' };
    else if (/شهر/.test(t)) r = { every: 'month' };
    else if (/سن/.test(t)) r = { every: 'year' };
    else { for (const d of DAYS) if (d.w.some(x => new RegExp(w(x.replace(/^ال/, ''))).test(t))) { r = { every: 'week', day: d.i }; break; } }
    if (r) spans.push([m.index, m.index + m[0].length]);
    return r;
  }
  // مبلغ: ٣٠ ريال / 30 ر.س
  function findAmount(text, spans) {
    const m = new RegExp('(?:^|\\s)(\\d+(?:\\.\\d+)?|' + NUM_RE + ')\\s*(?:ريال|ريالات|رس|ر\\.س|sar|دولار|\\$)' + E, 'i').exec(text);
    if (!m) return null; spans.push([m.index, m.index + m[0].length]); return numTok(m[1]);
  }
  // عدد مع وحدة: كاستين، ٣ كاسات، ١٠ صفحات
  function findCount(text) {
    if (/(?:^|\s)(?:كاستين|كوبين|قلاصين|صفحتين|مرتين|ركعتين)(?=$|\s)/.test(text)) return 2;
    const m = new RegExp('(?:^|\\s)(\\d+|' + NUM_RE + ')\\s*(?:كاس|كاسات|كوب|اكواب|قلاص|صفح|صفحات|مر|مرات|ركع|جزء|اجزاء|دقيق|ساع|كيلو|خطو|الف)').exec(text);
    return m ? numTok(m[1]) : null;
  }

  // يجمع كل شي: يرجع البداية والنهاية والتذكير
  function when(text, now, spans) {
    const remind = findReminder(text, spans);
    const duration = findDuration(text, spans);
    const repeat = findRepeat(text, spans);
    const dateInfo = findDate(text, now, spans);
    // أرقام التاريخ والتذكير ما تنقرأ كوقت («14.12 الساعة 9»)
    const used = text.split(''); spans.forEach(([a, b]) => { for (let i = a; i < b; i++) if (/\d/.test(used[i])) used[i] = '·'; });
    const time = findTime(used.join(''), now, spans);
    const endT = time ? findEndHour(text, spans) : null;
    let start = new Date(dateInfo.date), allDay = false;
    if (time && time.relative) start = time.relative;
    else if (time) {
      let h = time.h, shift = 0; if (h >= 24) { h -= 24; shift = 1; }
      start.setHours(h, time.mi, 0, 0); if (shift) start = addDays(start, 1);
      if (!dateInfo.explicit && start < now) start = addDays(start, 1);
    } else allDay = true;
    let end = null;
    if (!allDay && endT) {
      end = new Date(start); let eh = endT.h;
      if (eh <= start.getHours() % 12 + (start.getHours() >= 12 ? 12 : 0) && eh < 12) eh += 12;
      if (eh <= start.getHours() && eh + 12 < 24) eh += 12;
      end.setHours(eh, endT.mi, 0, 0);
      if (end <= start && start.getHours() >= 18 && endT.h <= 12) { end = addDays(sod(start), 1); end.setHours(endT.h % 12, endT.mi, 0, 0); } // من 11 بالليل إلى 1
      if (end <= start) end = null;
    }
    return {
      start, end, allDay, duration, remind, repeat, bad: dateInfo.bad || (time && time.bad) || null,
      hasDate: dateInfo.explicit, hasTime: !!time, fromPeriod: !!(time && time.fromPeriod), weekday: dateInfo.weekday
    };
  }

  function strip(text, spans, fillers) {
    const chars = text.split('');
    for (const [a, b] of spans) for (let i = a; i < b && i < chars.length; i++) chars[i] = ' ';
    let t = chars.join('').replace(/\s+/g, ' ').trim(), prev;
    const fl = (fillers || []).slice().sort((a, b) => b.length - a.length);
    do {
      prev = t;
      for (const f of fl) t = t.replace(new RegExp(B + w(f) + E, 'gi'), ' ').replace(/\s+/g, ' ').trim();
      t = t.replace(/^(?:و|في|على|عن|من|مع|الساع[هة]|يوم|ب|ل|عشان|اني|إني|ان|إن|انه|:)\s+/, '')
        .replace(/\s+(?:و|في|على|عن|من|مع|الساع[هة]|يوم|ب|ل|عشان|قبل|بعد|الساعه)$/, '').trim();
    } while (t !== prev);
    return t.replace(/^[،,.:\-\s]+|[،,.:\-\s]+$/g, '');
  }

  function describeDay(d, now) {
    const diff = Math.round((sod(d) - sod(now)) / 864e5);
    if (diff === 0) return 'اليوم'; if (diff === 1) return 'بكرة'; if (diff === 2) return 'بعد بكرة'; if (diff === -1) return 'أمس';
    if (diff > 0 && diff < 7) return DAY_NAMES[d.getDay()];
    return DAY_NAMES[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  function fmtTime(d) { let h = d.getHours(); const m = d.getMinutes(); const s = h < 4 ? 'بالليل' : h < 6 ? 'الفجر' : h < 12 ? 'الصبح' : h < 15 ? 'الظهر' : h < 18 ? 'العصر' : h < 19 ? 'المغرب' : 'بالليل'; h = h % 12 || 12; return h + (m ? ':' + pad(m) : '') + ' ' + s; }
  function fmtMin(n) { if (n < 60) return n + ' دقيقة'; const h = Math.floor(n / 60), m = n % 60; return (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + ' ساعات') + (m ? ' و' + m + ' دقيقة' : ''); }

  const api = { clean, norm, w, rx, has, B, E, when, findDate, findTime, findRange, findDuration, findAmount, findCount, findRepeat, strip, describeDay, fmtTime, fmtMin, sod, addDays, numTok, NUM_RE, DAY_NAMES };
  root.MadarNLU = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
