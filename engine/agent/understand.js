/* ============ فهم الملفات: الوكيل يقرأ النص ويطلع منه محاضرات وجدول ومواعيد واختبارات ============
   كله داخل الجهاز، بدون ذكاء اصطناعي خارجي.
   Understand.read({ rows, hint, name, subjects, now })
     rows: [{ text, cells?: [{ text, x }] }]   — سطور الملف (والخلايا لو جدول)
   → { lectures, classes, events, tasks, module, kind }                                   */
(function (root) {
  'use strict';
  const AR_D = '٠١٢٣٤٥٦٧٨٩', FA_D = '۰۱۲۳۴۵۶۷۸۹';
  const norm = s => String(s || '').replace(/[٠-٩]/g, d => AR_D.indexOf(d)).replace(/[۰-۹]/g, d => FA_D.indexOf(d))
    .replace(/ـ/g, '').replace(/[‎‏‪-‮]/g, '').replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim();
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  // ---------- الأيام ----------
  const DAYS = [
    [0, /ال[اأإ]حد|يوم\s*[اأإ]حد|\bsun(?:day)?\b/i], [1, /ال[اأإ]ثنين|يوم\s*[اأإ]ثنين|\bmon(?:day)?\b/i], [2, /(?:ال)?ثلاثاء|الثلاثا|\btue(?:s|sday)?\b/i],
    [3, /(?:ال)?[اأ]ربعاء|ال[اأ]ربعا|\bwed(?:nesday)?\b/i], [4, /(?:ال)?خميس|\bthu(?:r|rs|rsday)?\b/i], [5, /(?:ال)?جمع[ةه](?![ا-ي])|\bfri(?:day)?\b/i], [6, /(?:ال)?سبت|\bsat(?:urday)?\b/i]
  ];
  function dayOf(s) {
    for (const [d, re] of DAYS) { const m = s.match(re); if (m) return { d, m: m[0] }; }
    // قراءة الصور أحياناً تفصل الحروف: «لأر بعاء» → نجرب بدون فراغات في الخانات القصيرة
    if (s.length <= 20) { const c = s.replace(/[\s|]+/g, ''); for (const [d, re] of DAYS) { const m = c.match(re); if (m) return { d, m: s }; } }
    return null;
  }
  const allDays = s => DAYS.filter(([, re]) => re.test(s)).map(([d]) => d);

  // ---------- الأوقات ----------
  const AMPM = '(am|pm|a\\.m\\.|p\\.m\\.|ص|م|صباح[اًا]?|مساء[ًا]?|الصبح|العصر|الظهر|الليل)';
  const T1 = '(\\d{1,2})(?:[:.](\\d{2}))?\\s*' + AMPM + '?';
  // بدون lookbehind عشان الآيفونات القديمة: أول مجموعة هي الحرف اللي قبل الرقم
  const RANGE = new RegExp('(^|[^\\d/])' + T1 + '\\s*(?:-|to|الى|إلى|لين|حتى|–)\\s*' + T1 + '(?![\\d/])', 'i');
  const SINGLE = new RegExp('(^|[^\\d/])(\\d{1,2})[:.](\\d{2})\\s*' + AMPM + '?(?![\\d/])|(^|[^\\d/])(\\d{1,2})\\s*' + AMPM + '(?![\\w\\u0600-\\u06FF])', 'i');
  function to24(h, mi, ap, ctx) {
    h = +h; mi = +(mi || 0); if (h > 23 || mi > 59) return null;
    const p = (ap || '').toLowerCase();
    if (/^(pm|p\.m\.|م|مساء|العصر|الليل)/.test(p) && h < 12) h += 12;
    else if (/^(am|a\.m\.|ص|صباح|الصبح)/.test(p) && h === 12) h = 0;
    else if (/^الظهر/.test(p) && h < 6) h += 12;
    else if (!p && ctx !== 'raw' && h >= 1 && h <= 6) h += 12; // جداول الكلاس: 1:00 يعني الظهر
    return pad(h) + ':' + pad(mi);
  }
  function timeOf(s) {
    let m = s.match(RANGE);
    if (m) { const [, pre, h1, m1, a1, h2, m2, a2] = m; const a = to24(h1, m1, a1 || (a2 && +h1 <= +h2 ? a2 : ''), 'cls'), b = to24(h2, m2, a2, 'cls'); if (a && b && (m1 || m2 || a1 || a2)) return a <= b ? { start: a, end: b, m: m[0].slice(pre.length) } : { start: b, end: a, m: m[0].slice(pre.length) }; } // الجداول العربية أحياناً تنقلب «9:50 - 8:00»
    m = s.match(SINGLE);
    if (m) { const pre = m[1] != null ? m[1] : m[5]; const t = m[2] ? to24(m[2], m[3], m[4], 'cls') : to24(m[6], 0, m[7], 'cls'); if (t) return { start: t, end: null, m: m[0].slice((pre || '').length) }; }
    return null;
  }

  // ---------- التواريخ ----------
  const MON = [[/يناير|جانفي|كانون الثاني|\bjan(?:uary)?\b/i, 1], [/فبراير|شباط|\bfeb(?:ruary)?\b/i, 2], [/مارس|آذار|\bmar(?:ch)?\b/i, 3], [/[اأإ]بريل|نيسان|\bapr(?:il)?\b/i, 4], [/مايو|ايار|أيار|\bmay\b/i, 5], [/يونيو|يونيه|حزيران|\bjun(?:e)?\b/i, 6],
    [/يوليو|يوليه|تموز|\bjul(?:y)?\b/i, 7], [/[اأ]غسطس|آب|\baug(?:ust)?\b/i, 8], [/سبتمبر|[اأ]يلول|\bsep(?:t|tember)?\b/i, 9], [/[اأ]كتوبر|تشرين الأول|\boct(?:ober)?\b/i, 10], [/نوفمبر|تشرين الثاني|\bnov(?:ember)?\b/i, 11], [/ديسمبر|كانون الأول|\bdec(?:ember)?\b/i, 12]];
  const MONSRC = MON.map(([re]) => re.source.replace(/\\b/g, '')).join('|');
  function mkDate(y, mo, d, now) {
    if (!(mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return null;
    if (!y) { y = now.getFullYear(); const t = new Date(y, mo - 1, d); if (t < new Date(now.getTime() - 60 * 864e5)) y++; }
    else if (y < 100) y += 2000;
    if (y < 2000 || y > 2100) return null;
    const t = new Date(y, mo - 1, d); return t.getMonth() === mo - 1 ? ymd(t) : null;
  }
  function dateOf(s, now) {
    const cut = (m, i) => m[0].slice((m[i] || '').length);
    let m = s.match(/(^|\D)(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/);
    if (m) { const v = mkDate(+m[2], +m[3], +m[4], now); if (v) return { date: v, m: cut(m, 1) }; }
    m = s.match(/(^|[^\d:])(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?(?![\d:])/);
    if (m && (m[4] || /[/]/.test(m[0]))) {
      const a = +m[2], b = +m[3], y = m[4] ? +m[4] : 0;
      // السعودية: يوم/شهر، إلا لو الثاني أكبر من 12
      let d = a, mo = b; if (b > 12 && a <= 12) { d = b; mo = a; }
      const v = mkDate(y, mo, d, now); if (v) return { date: v, m: cut(m, 1) };
    }
    // «Dec 7» بالإنجليزي: الشهر قبل اليوم
    const me = s.match(new RegExp('\\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,?\\s*(20\\d{2}))?(?!\\d)', 'i'));
    if (me) { const mo = MON.find(([re]) => re.test(me[1]))[1]; const v = mkDate(me[3] ? +me[3] : 0, mo, +me[2], now); if (v) return { date: v, m: me[0] }; }
    m = s.match(new RegExp('(^|\\D)(\\d{1,2})\\s*(?:من\\s*)?(' + MONSRC + ')(?:\\s*,?\\s*(20\\d{2}))?', 'i'));
    if (m) { const mo = MON.find(([re]) => re.test(m[3]))[1]; const v = mkDate(m[4] ? +m[4] : 0, mo, +m[2], now); if (v) return { date: v, m: cut(m, 1) }; }
    m = s.match(new RegExp('(' + MONSRC + ')\\s*(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,?\\s*(20\\d{2}))?(?!\\d)', 'i'));
    if (m) { const mo = MON.find(([re]) => re.test(m[1]))[1]; const v = mkDate(m[3] ? +m[3] : 0, mo, +m[2], now); if (v) return { date: v, m: m[0] }; }
    return null;
  }

  // ---------- كلمات ----------
  const EXAM = /اختبار|امتحان|كويز|كوز|\bquiz|\bexam|mid-?term|ميد\s?ترم|\bmid\b|\bfinal|فاينل|فاينال|\btest\b|osce|[اأ]وسكي|practical exam|اختبار عملي|تسليم|deadline|due\b|موعد التسليم|assignment|واجب/i;
  const MEET = /اجتماع|موعد|meeting|appointment|زياره|زيارة|دكتور|عياد[ةه]|مستشفى/i;
  const LEC_MARK = /^(?:lecture|lect|lec|l|session|محاضر[ةه]|المحاضر[ةه]|درس|الدرس)\s*[#:.\-]?\s*(\d{1,3})\b\s*[:.\-–)]?\s*/i;
  const NUM_MARK = /^\s*(?:\(?\d{1,3}[.)\-:]|[-•▪●◦■□*✓✔︎➤►]|\d{1,3}\s+-)\s+/;
  const WEEK = /\b(?:week|wk|w)\s*[-.:#]?\s*(\d{1,2})\b|(?:ال)?[اأ]سبوع\s*(?:ال)?(\d{1,2})/i;
  const JUNK = /^(?:page|صفحة|صفحه)\s*\d+|^\d+$|copyright|all rights|www\.|https?:/i;
  const hasWord = s => /[A-Za-z؀-ۿ]/.test(s);

  const clean = s => String(s || '').replace(/\s*[|·•,،:;\-–]+\s*$/g, '').replace(/^\s*[|·•,،:;\-–]+\s*/g, '').replace(/\s{2,}/g, ' ').trim();
  const strip = (s, ...parts) => { parts.filter(Boolean).forEach(p => { s = s.replace(p, ' '); }); return clean(s); };

  function subjectIn(s, subjects) {
    const low = s.toLowerCase();
    for (const x of subjects || []) {
      const names = [x.name, x.ar, x.id].filter(Boolean).map(n => String(n).toLowerCase());
      for (const n of names) if (n.length >= 3 && new RegExp('(^|[^a-z\\u0600-\\u06FF])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z\\u0600-\\u06FF]|$)', 'i').test(low)) return { id: x.id, m: n };
    }
    return null;
  }
  const isHeader = s => { const w = s.split(' ').length; return w <= 4 && s.length <= 40 && !/\d/.test(s) && !/[.؟?!]$/.test(s); };

  // ---------- جدول بخلايا (إكسل، أو صورة بأعمدة) ----------
  function grid(rows, now) {
    const out = [];
    const withCells = rows.filter(r => r.cells && r.cells.length >= 2);
    if (withCells.length < 2) return out;
    // ١) صف عناوين فيه أوقات، وكل صف يبدأ بيوم
    const hi = withCells.findIndex(r => r.cells.filter(c => timeOf(norm(c.text))).length >= 2);
    if (hi >= 0) {
      const head = withCells[hi].cells.map(c => ({ x: c.x, t: timeOf(norm(c.text)) })).filter(c => c.t);
      withCells.slice(hi + 1).forEach(r => {
        const dc = r.cells.find(c => dayOf(norm(c.text)) && norm(c.text).length <= 14); if (!dc) return;
        const day = dayOf(norm(dc.text)).d;
        r.cells.forEach(c => {
          if (c === dc) return; const t = clean(norm(c.text)); if (!t || timeOf(t) || t.length < 2) return;
          const h = head.reduce((a, b) => Math.abs(b.x - c.x) < Math.abs(a.x - c.x) ? b : a);
          out.push({ t, day, time: h.t.start, end: h.t.end });
        });
      });
      if (out.length) return out;
    }
    // ٢) صف عناوين فيه أيام، وكل صف يبدأ بوقت
    const di = withCells.findIndex(r => r.cells.filter(c => dayOf(norm(c.text)) && norm(c.text).length <= 14).length >= 3);
    if (di >= 0) {
      const head = withCells[di].cells.map(c => ({ x: c.x, d: dayOf(norm(c.text)) })).filter(c => c.d);
      withCells.slice(di + 1).forEach(r => {
        const tc = r.cells.find(c => timeOf(norm(c.text)) && norm(c.text).length <= 20); if (!tc) return;
        const tm = timeOf(norm(tc.text));
        r.cells.forEach(c => {
          if (c === tc) return; const t = clean(norm(c.text)); if (!t || t.length < 2 || timeOf(t)) return;
          const h = head.reduce((a, b) => Math.abs(b.x - c.x) < Math.abs(a.x - c.x) ? b : a);
          out.push({ t, day: h.d.d, time: tm.start, end: tm.end });
        });
      });
    }
    return out;
  }

  function read(opt) {
    const now = opt.now || new Date(), hint = norm(opt.hint || ''), subjects = (opt.subjects || []).slice();
    const rows = (opt.rows || []).map(r => Object.assign({}, r, { text: norm(r.text) })).filter(r => r.text && (hasWord(r.text) || (r.cells && r.cells.length > 1) || /\d{1,2}[:.]\d{2}/.test(r.text)) && !JUNK.test(r.text));
    const res = { lectures: [], classes: [], events: [], tasks: [], newSubjects: [], module: '', kind: '' };

    // اسم الموديول: من كلامه، أو عنوان الملف، أو اسم الملف
    const mh = hint.match(/(?:موديول|مودل|module|مادة|ماده|كورس|course)\s+(.{2,40})/i);
    res.module = clean(mh ? mh[1] : (opt.name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ')) || 'محاضرات جديدة';
    const want = /محاضر|lecture|منهج|curriculum|syllabus/i.test(hint) ? 'lectures' : /جدول|timetable|schedule|كلاس/i.test(hint) ? 'classes' : /اختبار|امتحان|exam/i.test(hint) ? 'events' : '';

    // ١) جدول بخلايا
    res.classes.push(...grid(rows, now));
    const usedInGrid = res.classes.length > 0;

    // ٢) سطر سطر
    let curSubject = null, curWeek = '';
    const ensureSubject = name => {
      const n = clean(name); if (!n) return null;
      const found = subjectIn(n, subjects); if (found) return found.id;
      const id = 's_' + n.toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, '_').slice(0, 24);
      if (!subjects.some(s => s.id === id)) { const s = { id, name: n, ar: n, c: ['#d4ab7e', '#8fbfa3', '#93b3d6', '#ab9dc9', '#cf8f8f', '#a7b98a', '#86b39e'][subjects.length % 7] }; subjects.push(s); res.newSubjects.push(s); }
      return id;
    };
    rows.forEach((r, i) => {
      if (usedInGrid && r.cells && r.cells.length >= 2) return;
      let s = r.text;
      // عنوان الملف نفسه (أول السطور): «Renal Module - Lecture List»، «الجدول الدراسي»
      if (i < 3 && !LEC_MARK.test(s) && !dateOf(s, now) && /lecture\s*list|list of lectures|schedule|timetable|syllabus|curriculum|\bmodule\b|قائم[ةه]|جدول|منهج|موديول|الفصل الدراسي|الترم/i.test(s)) {
        if (!mh && !opt.name) res.module = clean(s.replace(/[-–:|]\s*(?:lecture\s*list|schedule|timetable|قائم[ةه].*|جدول.*)$/i, '')) || res.module;
        return;
      }
      const wk = s.match(WEEK); if (wk && s.replace(wk[0], '').trim().length < 3) { curWeek = 'W' + (wk[1] || wk[2]); return; }
      const dt = dateOf(s, now), tm = timeOf(s), dy = dayOf(s);
      // موعد/اختبار بتاريخ
      if (dt) {
        let title = strip(s, dt.m, tm && tm.m, dy && dy.m);
        title = title.replace(/^(?:يوم|بتاريخ|تاريخ|date)\s*/i, '');
        if (!title || title.length < 2) title = EXAM.test(hint) ? 'اختبار' : 'موعد';
        res.events.push({ title, date: dt.date, time: tm ? tm.start : null, end: tm ? tm.end : null, cat: EXAM.test(s) || /اختبار|امتحان|exam/i.test(hint) ? 'exam' : MEET.test(s) ? 'meeting' : 'study' });
        return;
      }
      // جدول أسبوعي: يوم + وقت
      if (dy && tm) {
        const t = strip(s, tm.m, dy.m).replace(/^(?:يوم)\s*/, '');
        if (t.length >= 2) { allDays(s).slice(0, 5).forEach(d => res.classes.push({ t, day: d, time: tm.start, end: tm.end })); return; }
      }
      // عنوان مادة (سطر قصير وبعده محاضرات)
      const next = rows[i + 1] && rows[i + 1].text;
      const subj = subjectIn(s, subjects);
      const subjOnly = subj && s.toLowerCase().replace(subj.m, '').replace(/[\s:|\-–()]+/g, '').length < 3;
      if ((subjOnly && !LEC_MARK.test(s)) || (isHeader(s) && next && (LEC_MARK.test(next) || NUM_MARK.test(next)) && !EXAM.test(s))) {
        curSubject = subj ? subj.id : ensureSubject(s); return;
      }
      // محاضرة
      const lm = s.match(LEC_MARK), nm = s.match(NUM_MARK), w2 = s.match(WEEK);
      if (lm || nm || curSubject || w2 || want === 'lectures') {
        let title = s, week = w2 ? 'W' + (w2[1] || w2[2]) : curWeek;
        if (lm) title = title.replace(LEC_MARK, ''); else if (nm) title = title.replace(NUM_MARK, '');
        if (w2) title = title.replace(w2[0], ' ');
        const sj = subjectIn(title, subjects);
        let sid = sj ? sj.id : curSubject;
        // «Pathology: X» أو «Pathology - X»: نشيل اسم المادة من البداية بس (مو من وسط العنوان)
        if (sj) title = title.replace(new RegExp('^\\s*' + sj.m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:\\-–|]\\s*', 'i'), '');
        title = clean(title);
        if (title.length >= 3 && title.length <= 140 && !EXAM.test(title)) { res.lectures.push({ title, subject: sid || null, week }); return; }
      }
      // باقي السطور: مهام محتملة
      if (s.length >= 3 && s.length <= 90 && !isHeader(s)) res.tasks.push({ title: clean(s.replace(NUM_MARK, '')) });
    });

    // تنظيف وتكرار
    const uniq = (a, k) => { const seen = new Set(); return a.filter(x => { const v = k(x); if (seen.has(v)) return false; seen.add(v); return true; }); };
    res.lectures = uniq(res.lectures, x => x.title.toLowerCase());
    res.classes = uniq(res.classes, x => x.t + x.day + x.time);
    res.events = uniq(res.events, x => x.title + x.date + x.time);
    res.tasks = uniq(res.tasks, x => x.title);
    // لو لقينا محاضرات كثيرة، السطور الباقية غالباً عناوين ثانية مو مهام
    if (res.lectures.length >= 3 && res.tasks.length <= res.lectures.length / 2) res.tasks = [];
    res.subjects = subjects;
    const n = { lectures: res.lectures.length, classes: res.classes.length, events: res.events.length };
    res.kind = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    if (!n.lectures && !n.classes && !n.events) res.kind = res.tasks.length ? 'tasks' : 'none';
    return res;
  }

  const api = { read, norm, timeOf, dateOf, dayOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Understand = api;
})(typeof window !== 'undefined' ? window : globalThis);
