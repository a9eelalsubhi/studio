/* ============ فهم الملفات: الوكيل يقرأ النص ويطلع منه محاضرات وجدول ومواعيد واختبارات ============
   كله داخل الجهاز، بدون ذكاء اصطناعي خارجي.
   Understand.read({ rows, hint, name, subjects, now })
     rows: [{ text, cells?: [{ text, x }] }]   — سطور الملف (والخلايا لو جدول)
   → { lectures, classes, events, tasks, module, kind }                                   */
(function (root) {
  'use strict';
  const AR_D = '٠١٢٣٤٥٦٧٨٩', FA_D = '۰۱۲۳۴۵۶۷۸۹';
  const norm = s => String(s || '').replace(/[٠-٩]/g, d => AR_D.indexOf(d)).replace(/[۰-۹]/g, d => FA_D.indexOf(d))
    .replace(/ـ/g, '').replace(/[ھہ]/g, 'ه').replace(/ی/g, 'ي').replace(/ک/g, 'ك').replace(/[‎‏‪-‮]/g, '').replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim();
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
  // قراءة الصور تغلط بحرف: «الثنين»، «الثلثاء». نقبلها بس لو الخانة كلها يوم
  const DAYN = ['الاحد', 'الاثنين', 'الثلاثاء', 'الاربعاء', 'الخميس', 'الجمعه', 'السبت'];
  const dist = (a, b) => { const p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let l = i - 1; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, l + (a[i - 1] === b[j - 1] ? 0 : 1)); l = t; } } return p[b.length]; };
  function fuzzyDay(t) { const n = String(t).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[^ء-ي]/g, '').replace(/^يوم/, ''); if (n.length < 4 || n.length > 9 || !/^ال|^لا/.test(n)) return null; let b = null; DAYN.forEach((d, i) => { const k = dist(n, d); if (k <= 1 && (!b || k < b.k)) b = { d: i, k, m: t }; }); return b; }
  const allDays = s => DAYS.filter(([, re]) => re.test(s)).map(([d]) => d);

  // ---------- الأوقات ----------
  const AMPM = '(am|pm|a\\.m\\.|p\\.m\\.|صباح[اًٌ]*|مساء[اًٌ]*|الصبح|العصر|الظهر|الليل|ص|م)';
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
    if (m) { const [, pre, h1, m1, a1, h2, m2, a2] = m; const a = to24(h1, m1, a1 || (a2 && +h1 <= +h2 ? a2 : ''), 'cls'), b = to24(h2, m2, a2, 'cls'); if (a && b === '00:00' && a > '11:59') return { start: a, end: '23:59', m: m[0].slice(pre.length) }; if (a && b && (m1 || m2 || a1 || a2)) return a <= b ? { start: a, end: b, m: m[0].slice(pre.length) } : { start: b, end: a, m: m[0].slice(pre.length) }; } // الجداول العربية أحياناً تنقلب «9:50 - 8:00»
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
    const hj = hijriOf(s, now); if (hj) return hj;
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

  // ---------- التاريخ الهجري (أم القرى) ----------
  const HMON = [/محرم/, /صفر/, /ربيع\s*(?:ال)?(?:[اأ]ول|1)/, /ربيع\s*(?:ال)?(?:ثاني|[اآ]خر|2)/, /جماد[ىي]\s*(?:ال)?(?:[اأ]ول[ىي]?|1)/, /جماد[ىي]\s*(?:ال)?(?:ثاني[ةه]?|[اآ]خر[ةه]?|2)/, /رجب/, /شعبان/, /رمضان/, /شوال/, /ذ[وي]\s*(?:ال)?قعد[ةه]/, /ذ[وي]\s*(?:ال)?حج[ةه]/];
  let hf; const hparts = d => { try { hf = hf || new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }); const o = {}; hf.formatToParts(d).forEach(p => { if (/year|month|day/.test(p.type)) o[p.type] = parseInt(p.value, 10); }); return o; } catch (e) { return null; } };
  function hijri(y, m, d) {
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 30)) return null;
    const t = new Date(2026, 5, 16, 12); t.setDate(t.getDate() + Math.round((y - 1448) * 354.367 + (m - 1) * 29.53 + d - 1)); // 1/1/1448 ≈ 16/6/2026
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { const x = new Date(t); x.setDate(x.getDate() + k); const p = hparts(x); if (p && p.year === y && p.month === m && p.day === d) return ymd(x); }
    return null;
  }
  function hijriOf(s, now) {
    let m = s.match(/(^|\D)(14\d{2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})(?!\d)/) || s.match(/(^|\D)(14\d{2})\s*[-/.]\s*(\d{1,2})\s*[-/.]?\s*(\d{2})(?!\d)/); if (m) { const v = hijri(+m[2], +m[3], +m[4]); if (v) return { date: v, m: m[0].slice(m[1].length), h: 1 }; }
    m = s.match(/(^|\D)(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(14\d{2})(?!\d)/); if (m) { const v = hijri(+m[4], +m[3], +m[2]); if (v) return { date: v, m: m[0].slice(m[1].length), h: 1 }; }
    for (let i = 0; i < 12; i++) {
      m = s.match(new RegExp('(^|\\D)(\\d{1,2})\\s*(?:من\\s*)?(?:شهر\\s*)?(?:' + HMON[i].source + ')(?:\\s*,?\\s*(14\\d{2}))?')); if (!m) continue;
      const p = hparts(now) || { year: 1448, month: 1 }; let v = hijri(m[3] ? +m[3] : p.year, i + 1, +m[2]);
      if (v && !m[3] && v < ymd(new Date(now.getTime() - 60 * 864e5))) v = hijri(p.year + 1, i + 1, +m[2]);
      if (v) return { date: v, m: m[0].slice(m[1].length), h: 1 };
    }
    return null;
  }

  // ---------- مبالغ ----------
  const CUR = '(?:ريالات|ريال|رياال|ريل|ر\\.?\\s?س\\.?|SAR|SR|\\uFDFC|\\u20C1)';
  function amountOf(s, loose) {
    s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/(\d)٫(\d)/g, '$1.$2').replace(/([^\d\s])\s*[:：]\s*(?=\d)/g, '$1 ');
    const m = s.match(new RegExp(CUR + '\\s*(\\d{1,7}(?:\\.\\d{1,2})?)(?![\\d/:])', 'i')) || s.match(new RegExp('(?:^|[^\\d/:.])(\\d{1,7}(?:\\.\\d{1,2})?)\\s*' + CUR, 'i')); if (m) return +m[1];
    if (loose) { const a = s.match(/(?:^|[^\d/:.-])\d{1,6}\.\d{2}(?![\d/:.])/g) || (loose > 1 ? s.match(/(?:^|[^\d/:.-])\d{1,6}(?:\.\d{1,2})?(?![\d/:.%])/g) : null); if (a) return +a[a.length - 1].replace(/[^\d.]/g, ''); }
    return null;
  }

  // ---------- كلمات ----------
  const EXAM = /اختبار|امتحان|كويز|كوز|\bquiz|\bexam|mid-?term|ميد\s?ترم|\bmid\b|\bfinal|فاينل|فاينال|\btest\b|osce|[اأ]وسكي|practical exam|اختبار عملي|تسليم|deadline|due\b|موعد التسليم|assignment|واجب/i;
  const TESTY = /اختبار|امتحان|كويز|\bquiz|\bexam|mid-?term|ميد\s?ترم|\bfinal|فاينل|\btest\b|osce/i;
  const DUE = /تسليم|deadline|due\b|assignment|واجب|submission/i;
  const HEALTH = /دكتور|طبيب|عياد[ةه]|مستشفى|مستوصف|مراجع[ةه]|[اأ]سنان|clinic|doctor|hospital|dental/i;
  const MEET = /اجتماع|موعد|meeting|appointment|زياره|زيارة|دكتور|عياد[ةه]|مستشفى/i;
  const LEC_MARK = /^(?:lecture|lect|lec|l|session|محاضر[ةه]|المحاضر[ةه]|درس|الدرس)\s*[#:.\-]?\s*(\d{1,3})\b\s*[:.\-–)]?\s*/i;
  const NUM_MARK = /^\s*(?:\(?\d{1,3}[.)\-:]|[-•▪●◦■□☐☑✅*✓✔︎➤►]|\[[ xX]?\]|\d{1,3}\s+-)\s*(?=\D|\d{3})/;
  const WEEK = /\b(?:week|wk|w)\s*[-.:#]?\s*(\d{1,2})\b|(?:ال)?[اأ]سبوع\s*(?:ال)?(\d{1,2})/i;
  const JUNK = /^(?:page|صفحة|صفحه)\s*\d+|^\d+$|copyright|all rights|www\.|https?:/i;
  const ROOM = /(?:^|[\s(·,|])((?:ال)?(?:قاع[ةه]|معمل|مبنى|مدرج|room|hall|lab|bldg|building)\s*[#:.]?\s*[A-Za-z]?\d[\w\-/]*(?:\s*[·,\-–|٠۰.]?\s*(?:قاع[ةه]|معمل|room|hall)\s*[#:.]?\s*[A-Za-z]?\d[\w\-/]*)?|(?:ال)?صال[ةه]\s+(?:ال)?\S+|\b[A-Z]{1,2}\d{0,2}-\d{2,4}\b)\)?/i;
  const FOOD = /حليب|لبن|زبادي|جبن|خبز|بيض|طماطم|خيار|بصل|بطاط|جزر|(?:^|\s)[اأ]?رز(?:\s|$)|دجاج|لحم|سمك|تون[ةه]|زيت|سكر|ملح|طحين|مكرون|معكرون|(?:^|\s)(?:ماء|مويه)(?:\s|$)|عصير|قهو[ةه]|شاي|شاهي|(?:^|\s)موز|تفاح|برتقال|فواك|خضار|(?:^|\s)تمر|عسل|زبد[ةه]|شوكولا|بسكو|شيبس|مناديل|صابون|شامبو|معجون|منظف|كلوركس|[اأ]كياس|حفاظ|فاصوليا|عدس|نوتيلا|كاتشب|مايونيز|\b(?:milk|bread|eggs?|tomato(?:es)?|onions?|rice|chicken|meat|cheese|sugar|tissues?|soap|coffee|bananas?|apples?|yogurt)\b/i;
  const SHOPT = /مقاضي|تسوق|مشتريات|shopping|grocer|سوبر\s?ماركت|البقال/i;
  const GOODBYE = /شكر[اً]|thank|زيارتكم|ضريب|vat|الرقم|رقم الفاتور|هاتف|\btel\b|cashier|كاشير/i;
  const hasWord = s => /[A-Za-z؀-ۿ]/.test(s);

  const clean = s => String(s || '').replace(/\s*[|·•,،:;\-–]+\s*$/g, '').replace(/^\s*[|·•,،:;\-–]+\s*/g, '').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim();
  const strip = (s, ...parts) => { parts.filter(Boolean).forEach(p => { s = s.replace(p, ' '); }); return clean(s); };
  const nz = s => String(s || '').toLowerCase().replace(/[ً-ْ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9؀-ۿ ]/g, ' ').replace(/\s+/g, ' ').trim();
  const roomOut = s => { const m = s.match(ROOM); if (!m) return { s: clean(s), room: '' }; const rest = clean(s.replace(m[0], ' ')); return rest.length >= 2 ? { s: rest, room: clean(m[1]) } : { s: clean(s), room: '' }; };

  function subjectIn(s, subjects) {
    const low = s.toLowerCase();
    for (const x of subjects || []) {
      const names = [x.name, x.ar, x.id].filter(Boolean).map(n => String(n).toLowerCase());
      for (const n of names) if (n.length >= 3 && new RegExp('(^|[^a-z\\u0600-\\u06FF])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z\\u0600-\\u06FF]|$)', 'i').test(low)) return { id: x.id, m: n };
    }
    return null;
  }
  // تصحيح أسماء المواد والكلمات المعروفة لو القراءة غلطت بحرف واحد
  const VOC = ['رياضيات', 'الرياضيات', 'فيزياء', 'الفيزياء', 'كيمياء', 'الكيمياء', 'إنجليزية', 'إسلامية', 'عربية', 'إحصاء', 'الإحصاء', 'برمجة', 'جغرافيا', 'مختبر', 'مهارات', 'اقتصاد', 'محاسبة', 'تشريح', 'الاختبارات', 'النهائية', 'الدراسي', 'الإجمالي', 'اجتماع', 'الكبرى', 'القاعة', 'التاريخ', 'المقرر', 'المادة', 'المجموع'];
  function mend(t) { return String(t).replace(/[\u0621-\u064a]{5,}/g, w => { if (VOC.includes(w)) return w; const c = VOC.filter(v => Math.abs(v.length - w.length) <= 1 && dist(v, w) === 1); return c.length === 1 && !VOC.some(v => v !== c[0] && v.replace(/^ال/, '') === w.replace(/^ال/, '')) && w.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه') !== c[0].replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه') ? c[0] : w; }); }
  const isHeader = s => { const w = s.split(' ').length; return w <= 4 && s.length <= 40 && !/\d/.test(s) && !/[.؟?!]$/.test(s); };

  // ---------- جدول سجلات: كل عمود له معنى (المقرر، اليوم، التاريخ، الوقت، المبلغ…) ----------
  const ROLES = [
    ['skip', /^(?:م|#|no|رقم|الرقم|ت|id|section|شعبه|الشعبه|sec|crn|رمز.*|كود.*|code|الحاله|status|هاتف.*|الجوال|phone|المسلسل|الرقم التسلسلي|ملاحظات|notes?|type|النوع|المستوي|level|الرصيد|balance|دائن|credit)$/],
    ['expiry', /انتهاء|الصلاحيه|expir|valid until/], ['week', /^(?:ال)?اسبوع$|^weeks?$/],
    ['credits', /عدد (?:ال)?(?:ساعات|وحدات)|^(?:ال)?(?:ساعات|وحدات)(?: المعتمده)?$|^credits?|^(?:cr|hrs|hours|units)$/], ['grade', /^(?:ال)?(?:تقدير|درجه|علامه|نتيجه)(?: النهائيه)?$|^(?:grade|mark|letter|score|result)s?$/],
    ['amount', /مبلغ|سعر|قيمه|تكلفه|مدين|المدفوع|^الاجمالي$|^المجموع$|amount|price|cost|debit|^total$|^sar$/],
    ['room', /قاعه|مكان|مبني|معمل|^الفصل$|موقع|room|hall|location|venue|building|place/],
    ['start', /^(?:من|البدايه|بدايه|وقت البدايه|بدايه المحاضره|start|from|begin|start time)$/], ['end', /^(?:الي|النهايه|نهايه|وقت النهايه|end|to|until|end time|finish)$/],
    ['date', /تاريخ|^(?:ال)?(?:تجديد|موعد التجديد)$|renew|^date|\bdate$|deadline|^due|الموعد النهائي/], ['time', /وقت|توقيت|^(?:ال)?ساعه$|الفتره|^الزمن$|^time|\btime$|period/], ['day', /^(?:ال)?(?:يوم|ايام)$|^days?$/],
    ['task', /^(?:ال)?(?:مهمه|مهام|واجب|واجبات|تكليف|تكليفات)$|^(?:tasks?|to ?do|assignments?|homework)$/], ['lecture', /^(?:عنوان )?(?:ال)?(?:محاضره|محاضرات|درس|دروس)$|^(?:lecture|lesson)s?(?: title| name)?$/],
    ['item', /^(?:ال)?(?:صنف|اصناف|منتج|سلعه|غرض|اغراض)$|^(?:item|product|grocery)s?$/],
    ['course', /مقرر|^(?:اسم )?(?:ال)?ماده$|^المواد$|كورس|course|subject|module/],
    ['title', /^(?:ال)?(?:عنوان|موضوع|حدث|مناسبه|فعاليه|بيان|وصف|نشاط|اسم|تفاصيل|خدمه|عياده|طبيب|وثيقه|مستند|اشتراك|بند|متجر|تاجر|جهه)$|^(?:title|event|name|description|activity|topic|details|merchant|service|subscription|document)$|^اسم /]
  ];
  const roleOf = t => { const n = nz(t); if (!n || n.length > 26) return null; for (const [r, re] of ROLES) if (re.test(n)) return r; return null; };
  const daysIn = s => {
    const a = allDays(s); if (a.length) return a; const n = norm(s).replace(/[\s,،\-/]+/g, ' ').trim();
    if (/^[1-7]( ?[1-7])*$/.test(n)) return [...new Set(n.replace(/ /g, ''))].map(x => +x - 1); // بوابات الجامعات: 1 = الأحد
    if (/^[UMTWRFS]{1,5}$/.test(n)) return [...new Set(n)].map(x => ({ U: 0, M: 1, T: 2, W: 3, R: 4, F: 5, S: 6 })[x]);
    const ar = { 'ح': 0, 'ن': 1, 'ث': 2, 'ر': 3, 'خ': 4 }; if (/^[حنثرخ]( ?[حنثرخ])*$/.test(n)) return [...n.replace(/ /g, '')].map(x => ar[x]);
    const f = fuzzyDay(n); return f ? [f.d] : [];
  };
  const GRADE = { 'a+': 5, 'أ+': 5, 'ا+': 5, a: 4.75, 'أ': 4.75, 'ا': 4.75, 'b+': 4.5, 'ب+': 4.5, b: 4, 'ب': 4, 'c+': 3.5, 'ج+': 3.5, c: 3, 'ج': 3, 'd+': 2.5, 'د+': 2.5, d: 2, 'د': 2, f: 1, 'ه': 1, 'ر': 1 };
  const gradeOf = s => { const n = norm(s).toLowerCase().replace(/\s/g, ''); if (GRADE[n] != null) return GRADE[n]; const v = parseFloat(n); if (!(v >= 0 && v <= 100) || /[a-z]/.test(n)) return null; return v >= 95 ? 5 : v >= 90 ? 4.75 : v >= 85 ? 4.5 : v >= 80 ? 4 : v >= 75 ? 3.5 : v >= 70 ? 3 : v >= 65 ? 2.5 : v >= 60 ? 2 : 1; };
  const near = (hs, c) => hs.reduce((a, b) => Math.abs(b.x - c.x) < Math.abs(a.x - c.x) ? b : a);
  const bare = s => { const m = norm(s).match(/^(\d{1,2})(?::?(\d{2}))?$/); if (!m) return null; const t = to24(m[1], m[2], '', 'cls'); return t ? { start: t, end: null } : null; };
  const when2 = rec => {
    if (rec.time) return timeOf(norm(rec.time)) || bare(rec.time);
    if (!rec.start) return null; const a = timeOf(norm(rec.start)) || bare(rec.start), b = rec.end ? timeOf(norm(rec.end)) || bare(rec.end) : null;
    return a ? { start: a.start, end: b && b.start > a.start ? b.start : null } : null;
  };

  function emit(rec, res, cx) { // سجل واحد → القسم الصح
    let tm = when2(rec); const g = k => clean(norm(rec[k] || '')); let name = g('course') || g('title') || g('task') || g('item') || g('lecture'); const raw = Object.keys(rec).filter(k => k[0] !== '_').map(k => rec[k]).join(' ');
    if (!name) return false; if (/^(?:ال)?(?:اجمالي|مجموع)|^(?:total|sum)\b/i.test(nz(name))) return true;
    const low = rec._c != null && rec._c < .8 ? { unsure: 1 } : {}, dt = rec.date ? dateOf(norm(rec.date), cx.now) : null, about = cx.title + ' ' + cx.hint;
    if (rec.expiry) { const e = dateOf(norm(rec.expiry), cx.now); if (e) { res.docs.push(Object.assign({ t: name, date: e.date }, low)); return true; } }
    if (rec.grade && (rec.credits || rec.course)) { const v = gradeOf(rec.grade), h = parseInt(norm(rec.credits || ''), 10); if (v != null) { res.grades.push(Object.assign({ t: name, h: h > 0 && h < 13 ? h : 3, g: v }, h ? low : { unsure: 1 })); return true; } }
    if (rec.item && rec.amount && !dt) { res.shopping.push({ t: g('item') }); return true; }
    if (rec.amount) {
      const a = amountOf(norm(rec.amount), 2); if (a > 0) {
        if (/اشتراك|subscri/i.test(about + ' ' + (cx.heads || ''))) res.subs.push(Object.assign({ t: name, p: a, date: dt ? dt.date : '', cyc: /سنوي|year|annual/i.test(raw + ' ' + (rec._t || '')) ? 'y' : 'm' }, low));
        else res.expenses.push(Object.assign({ title: name, amount: a, date: dt ? dt.date : '' }, low)); return true;
      }
    }
    if (dt && rec.week && !tm && !TESTY.test(raw) && !DUE.test(raw) && (rec.title || rec.lecture)) { res.lectures.push({ title: g('lecture') || g('title'), subject: null, week: 'W' + (norm(rec.week).match(/\d+/) || [''])[0], subjName: g('course') }); return true; }
    if (rec.lecture && !dt) { res.lectures.push({ title: g('lecture'), subject: null, week: rec.week ? 'W' + (norm(rec.week).match(/\d+/) || [''])[0] : '', subjName: g('course') }); return true; }
    if (dt) {
      if (!tm) { const k = [rec.date, name].map(x => timeOf(norm(x).replace(dt.m, ' '))).find(Boolean); if (k) { tm = k; name = strip(name, k.m) || name; } }
      if ((rec.task || DUE.test(about + ' ' + name)) && !tm && !TESTY.test(raw)) { res.tasks.push(Object.assign({ title: rec.course && rec.task ? g('task') + ' · ' + g('course') : name, date: dt.date, sure: 1 }, low)); return true; }
      const ex = TESTY.test(raw + ' ' + about) || (rec.course && !DUE.test(raw + cx.title)), title = ex && rec.course && !EXAM.test(name) ? 'اختبار ' + name : name;
      const ev = Object.assign({ title, date: dt.date, time: tm ? tm.start : null, end: tm ? tm.end : null, cat: ex || DUE.test(raw) ? 'exam' : HEALTH.test(raw + cx.title) ? 'health' : MEET.test(raw + cx.title) ? 'meeting' : 'personal' }, low); if (rec.room) ev.place = g('room'); { const ds = rec.day ? daysIn(rec.day) : []; if (ds.length === 1 && !dt.h) { const [y, m, d] = dt.date.split('-').map(Number); if (new Date(y, m - 1, d).getDay() !== ds[0]) ev.unsure = 1; } } // اليوم ما يطابق التاريخ؟ يتأكد منها
      res.events.push(ev); return true;
    }
    const ds = rec.day ? daysIn(rec.day) : [];
    if (ds.length && tm) { ds.slice(0, 6).forEach(d => { const o = Object.assign({ t: name, day: d, time: tm.start, end: tm.end }, low); if (rec.room) o.room = g('room'); res.classes.push(o); }); return true; }
    if (rec.task) { res.tasks.push({ title: g('task'), sure: 1 }); return true; }
    if (rec.item) { res.shopping.push({ t: g('item') }); return true; }
    return false;
  }

  function tables(rows, res, cx, used) {
    let i = 0;
    while (i < rows.length) {
      const r = rows[i]; if (!r.cells || r.cells.length < 2) { i++; continue; }
      const cols = r.cells.filter(c => c.text).map(c => ({ x: c.x, role: roleOf(c.text) })), hs = cols.filter(h => h.role), rs = new Set(hs.map(h => h.role).filter(x => x !== 'skip'));
      // العناوين لازم يكون أغلبها معروف، وفيها شي نبني عليه (تاريخ، وقت، مبلغ…)
      const keyedBy = ['date', 'time', 'start', 'day', 'amount', 'grade', 'expiry', 'task', 'lecture', 'credits'].some(k => rs.has(k));
      if (rs.size < 2 || !keyedBy || hs.length < cols.length * .45) { i++; continue; }
      cols.forEach(c => { c.role = c.role || 'skip'; }); cx.heads = r.text;
      let j = i + 1; const recs = [], key = ['date', 'time', 'start', 'amount', 'day', 'expiry', 'grade', 'credits', 'task'].filter(k => rs.has(k));
      for (; j < rows.length; j++) {
        const q = rows[j]; let cells = q.cells; if (!cells || !cells.length) { if (!cx.geo) break; cells = [{ text: q.text, x: .5 }]; }
        const hn = cells.filter(c => roleOf(c.text)).length; if (hn >= 2 && hn >= cells.filter(c => c.text).length * .6) break;
        const rec = { _n: [j], _t: q.text, _y: q.y, _c: 1, _k: 0, _r: 0 };
        cells.forEach(c => { if (!c.text) return; const h = near(cols, c); if (h.role === 'skip') return; rec[h.role] = rec[h.role] ? rec[h.role] + ' ' + c.text : c.text; if (c.conf != null && c.conf < rec._c) rec._c = c.conf; });
        rec._k = key.filter(k => rec[k]).length; rec._r = Object.keys(rec).filter(k => k[0] !== '_').length; if (rec._r) recs.push(rec);
      }
      let anchors = recs;
      if (cx.geo) { // خانة من سطرين في الصورة: نرجعها لأقرب صف
        const full = recs.reduce((m, z) => Math.max(m, z._k), 0); anchors = recs.filter(z => z._k >= Math.max(1, full * .6));
        recs.filter(z => !anchors.includes(z)).forEach(z => {
          if (!anchors.length) return; const a = anchors.reduce((p, q) => Math.abs(q._y - z._y) < Math.abs(p._y - z._y) ? q : p); if (Math.abs(a._y - z._y) > (rows[a._n[0]].h || .03) * 2.2) return;
          Object.keys(z).forEach(k => { if (k[0] !== '_') a[k] = a[k] ? (z._y < a._y ? z[k] + ' ' + a[k] : a[k] + ' ' + z[k]) : z[k]; }); a._n.push(...z._n);
        });
      } else { let pr = null; recs.forEach(z => { if (pr && z._r >= 1 && (z.time || z.start || z.amount || z.task)) ['course', 'day', 'date'].forEach(k => { if (!z[k] && pr[k] && !(k === 'course' && (z.title || z.task))) z[k] = pr[k]; }); if (z._r >= 2) pr = z; }); }
      let got = 0; anchors.forEach(z => { if (emit(z, res, cx)) { got++; z._n.forEach(n => used.add(n)); } });
      if (got) { used.add(i); for (let k = i + 1; k < j; k++) if (rows[k].cells && rows[k].cells.length > 1) used.add(k); i = j; } else i++;
    }
  }

  // ---------- جدول أسبوعي: أوقات على جهة وأيام على جهة (إكسل، وورد، أو صورة) ----------
  const ORD = [/^(?:الحصه )?(?:الاولي|الاول)$/, /^(?:الحصه )?(?:الثانيه|الثاني)$/, /^(?:الحصه )?(?:الثالثه|الثالث)$/, /^(?:الحصه )?(?:الرابعه|الرابع)$/, /^(?:الحصه )?(?:الخامسه|الخامس)$/, /^(?:الحصه )?(?:السادسه|السادس)$/, /^(?:الحصه )?(?:السابعه|السابع)$/, /^(?:الحصه )?(?:الثامنه|الثامن)$/];
  const periodOf = t => { const n = nz(t), i = ORD.findIndex(re => re.test(n)); if (i >= 0) return i; const m = n.match(/^(?:الحصه|حصه|period|p)?\s*([1-8])$/); return m ? +m[1] - 1 : -1; };
  // حصص مدرسة بدون أوقات: تقدير (7:00، كل حصة 45 دقيقة، فسحة بعد الثالثة) ونقول له يراجعها
  const periodTime = p => { const a = 420 + p * 45 + (p > 2 ? 30 : 0), f = v => pad(Math.floor(v / 60)) + ':' + pad(v % 60); return { start: f(a), end: f(a + 45) }; };
  const dayLabel = t => { const n = norm(t); return n.length <= 16 && !timeOf(n) ? dayOf(n) || fuzzyDay(n) : null; };
  function matrix(rows, res, cx, used) {
    const R = rows.map((r, n) => ({ n, cells: (r.cells && r.cells.length ? r.cells : [{ text: r.text, x: .5 }]).map(c => Object.assign({}, c, { n, y: c.y != null ? c.y : r.y, text: norm(c.text) })).filter(c => c.text) }));
    const cells = R.flatMap(z => z.cells), multi = R.filter(z => z.cells.length >= 2), out = []; if (multi.length < 2) return;
    const put = (c, day, tm) => out.push({ c, day, tm }), H = c => c.h || .02;
    // اسم يوم مكسّر من القراءة (حرفين غلط): نعرفه من مكانه بين الأيام اللي فوقه وتحته
    const lost = (list, labs) => {
      if (!cx.geo || labs.length < 2) return labs; const xs = labs.map(c => c.x).sort((p, q) => p - q), m = xs[xs.length >> 1], all = labs.slice();
      list.filter(c => !labs.includes(c) && Math.abs(c.x - m) < .05 && /^(?:ال|لا|ا)[ء-ي]{3,8}$/.test(c.text)).forEach(c => {
        const up = labs.filter(z => z.y < c.y).pop(), dn = labs.find(z => z.y > c.y), a = up ? dayLabel(up.text).d : -1, b = dn ? dayLabel(dn.text).d : 7, t = c.text.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');
        const k = DAYN.map((d, i) => [dist(t, d), i]).filter(z => z[1] > a && z[1] < b).sort((p, q) => p[0] - q[0])[0]; if (k && k[0] <= 3 && k[0] < t.length / 2) { c.text = DAYN[k[1]]; all.push(c); }
      });
      return all.sort((p, q) => p.y - q.y);
    };
    const labelsOf = (list, f) => { const a = list.filter(f); if (a.length < 2) return a; const xs = a.map(c => c.x).sort((p, q) => p - q), m = xs[xs.length >> 1]; return a.filter(c => Math.abs(c.x - m) < (cx.geo ? .12 : .6)); };
    // لأي صف (يوم أو وقت) تتبع هالخانة؟
    const owner = (labs, rest, xOf) => {
      if (!cx.geo) return c => labs.find(z => z.n === c.n) || labs.filter(z => z.n < c.n).pop();
      // الاسم بنص الصف أو فوقه؟ نجرب الاثنين ونشوف أي واحد يرتب الخانات أحسن
      const mid = c => labs.reduce((a, b) => Math.abs(b.y - c.y) < Math.abs(a.y - c.y) ? b : a), top = c => labs.filter(z => z.y <= c.y + H(c) * .5).pop();
      const cost = (f, ref) => { const g = new Map(); let bad = 0; rest.forEach(c => { const l = f(c); if (!l) { bad += .1; return; } const k = labs.indexOf(l) + '|' + xOf(c); if (!g.has(k)) g.set(k, { l, ys: [] }); g.get(k).ys.push(c.y); }); g.forEach(z => { bad += Math.abs((ref === 'mid' ? (Math.min.apply(null, z.ys) + Math.max.apply(null, z.ys)) / 2 : Math.min.apply(null, z.ys)) - z.l.y); }); return bad; };
      return cost(top, 'top') < cost(mid, 'mid') * .8 ? top : mid;
    };
    let hi = multi.find(z => z.cells.filter(c => timeOf(c.text)).length >= 2), guess = false;
    if (!hi) { hi = multi.find(z => z.cells.filter(c => periodOf(c.text) >= 0).length >= 4); guess = !!hi; }
    const dayRow = multi.find(z => z.cells.filter(c => dayLabel(c.text)).length >= 3);
    if (hi && !(dayRow && dayRow.n <= hi.n)) {
      const head = hi.cells.map(c => { const p = guess ? periodOf(c.text) : -1, t = guess ? p >= 0 && periodTime(p) : timeOf(c.text); return t ? { x: c.x, t } : null; }).filter(Boolean);
      const below = cells.filter(c => c.n > hi.n), labs = lost(below, labelsOf(below, c => !!dayLabel(c.text))); if (!labs.length || (guess && labs.length < 3)) return;
      const rest = below.filter(c => !labs.includes(c) && !timeOf(c.text) && c.text.length > 1), own = owner(labs, rest, c => head.indexOf(near(head, c)));
      rest.forEach(c => {
        const l = own(c); if (!l || (cx.geo && Math.abs(l.y - c.y) > .25)) return; let t = near(head, c).t;
        if (c.xb > c.xa) { const k = head.filter(q => q.x >= c.xa - .01 && q.x <= c.xb + .01).map(q => q.t).sort((a, b) => a.start < b.start ? -1 : 1); if (k.length > 1) t = { start: k[0].start, end: k[k.length - 1].end }; } // خانة مدموجة على أكثر من وقت
        put(c, dayLabel(l.text).d, t);
      });
    } else {
      if (!dayRow) return; hi = dayRow; guess = false;
      const head = hi.cells.map(c => ({ x: c.x, d: dayLabel(c.text) })).filter(h => h.d), below = cells.filter(c => c.n > hi.n);
      let labs = labelsOf(below, c => !!timeOf(c.text) && c.text.length <= 24); if (!labs.length) { labs = labelsOf(below, c => periodOf(c.text) >= 0); guess = true; if (labs.length < (labs.some(l => ORD.some(re => re.test(nz(l.text)))) ? 2 : 4)) return; }
      const tOf = l => guess ? periodTime(periodOf(l.text)) : timeOf(l.text), rest = below.filter(c => !labs.includes(c) && !timeOf(c.text) && c.text.length > 1), own = owner(labs, rest, c => head.indexOf(near(head, c)));
      rest.forEach(c => { const l = own(c); if (!l) return; let t = tOf(l); if (c.rows > 1) { const e = labs.find(z => z.n === c.n + c.rows - 1); if (e) t = { start: t.start, end: tOf(e).end }; } put(c, near(head, c).d.d, t); });
    }
    // كل الأسطر اللي في نفس الخانة = كلاس واحد (المادة ثم القاعة)
    const by = new Map(); out.forEach(z => { const k = z.day + '|' + z.tm.start; if (!by.has(k)) by.set(k, []); by.get(k).push(z); });
    by.forEach(zs => {
      zs.sort((a, b) => a.c.y - b.c.y); const f = roomOut(zs.map(z => z.c.text).join(' ')); f.s = clean(f.s.replace(/\s+(?:قاع[ةه]|معمل|مبنى|room)$/i, '')); if (/^(?:-+|x|فراغ|break|راح[ةه]|استراح[ةه]|(?:ال)?فسح[ةه]|(?:ال)?صلا[ةه]|lunch)$/i.test(f.s) || !hasWord(f.s)) return;
      const o = { t: f.s, day: zs[0].day, time: zs[0].tm.start, end: zs[0].tm.end }; if (f.room) o.room = f.room;
      if (guess || zs.some(z => z.c.conf != null && z.c.conf < .75)) o.unsure = 1; if (guess) res.guessed = true; res.classes.push(o);
    });
    if (out.length) { used.add(hi.n); out.forEach(z => used.add(z.c.n)); rows.forEach((r, n) => { if (r.cells && r.cells.length > 1) used.add(n); }); }
  }

  // ---------- بطاقات: سطر وقت، تحته المادة، تحتها القاعة (تطبيقات الجامعات) ----------
  const onlyTime = s => { const t = timeOf(s); return t && s.replace(t.m, '').replace(/الساع[هة]|الوقت|time|من/gi, '').replace(/[^A-Za-z؀-ۿ]/g, '').length < 2 ? t : null; };
  function cards(rows, res, cx, used) {
    const ts = rows.map((r, n) => [n, onlyTime(r.text)]).filter(z => z[1]); if (ts.filter(z => z[1].end).length < 2) return;
    const dayRows = rows.map((r, n) => { const d = r.text.length < 40 && !timeOf(r.text) && (dayOf(r.text) || (/اليوم|جدول|يوم/.test(r.text) || r.text.length < 12 ? r.text.replace(/اليوم/g, ' ').split(' ').map(fuzzyDay).find(Boolean) : null)); return [n, d ? d.d : null]; }).filter(z => z[1] != null);
    const txt = (a, b) => rows.slice(a, b).map((r, i) => [a + i, r.text.replace(/^[•·\s]+/, '')]).filter(z => hasWord(z[1]) && z[1].length > 1 && !dayRows.some(d => d[0] === z[0]));
    const before = txt(0, ts[0][0]).filter(z => !/جدول|schedule|اليوم|today/i.test(z[1])), after = !before.length || txt(ts[ts.length - 1][0] + 1, rows.length).length > 0; // الوقت قبل المادة أو بعدها؟
    ts.forEach(([n, t], i) => {
      const seg = after ? txt(n + 1, i + 1 < ts.length ? ts[i + 1][0] : rows.length) : txt(i ? ts[i - 1][0] + 1 : 0, n); if (!seg.length) return;
      const d = dayRows.filter(z => z[0] < n).pop(); let name = '', room = '';
      seg.slice(0, 4).forEach(z => { const m = z[1].match(ROOM); if (m && clean(z[1].replace(m[0], '').replace(/[٠۰·\d\s]/g, '')).length < 3) room = room || clean(z[1].replace(/\s*[٠۰·]\s*/g, ' · ')); else if (!name) name = z[1]; }); if (!name) return;
      const o = { t: clean(name), day: d ? d[1] : cx.now.getDay(), time: t.start, end: t.end }; if (room) o.room = room; if (!d || rows[n].conf < .75) o.unsure = 1; res.classes.push(o); used.add(n); seg.forEach(z => used.add(z[0]));
    });
  }

  // ---------- رسائل البنك، والفواتير ----------
  function bank(rows, res, cx, used) {
    const IN = /^(?:[اإ]يداع|حوال[ةه] وارد[ةه]|راتب|استرداد|deposit|salary|refund|incoming)/i, START = /^(?:عملي[ةه]\s+)?(?:شراء|سحب|حوال[ةه] صادر[ةه]|حوال[ةه] (?:محلي[ةه]|داخلي[ةه])|مدفوعات|سداد|خصم|purchase|pos\b|online purchase|payment)/i; let i = 0, n = 0;
    while (i < rows.length) {
      if (IN.test(rows[i].text) && /مبلغ|amount|sar|ر\.س|ريال/i.test((rows[i].text + ' ' + (rows[i + 1] || {}).text + ' ' + (rows[i + 2] || {}).text))) { do used.add(i++); while (i < rows.length && !START.test(rows[i].text) && !IN.test(rows[i].text)); continue; }
      if (!START.test(rows[i].text)) { i++; continue; }
      let j = i, amt = null, who = '', dt = null;
      do {
        const s = rows[j].text; if (amt == null && !/رصيد|balance/i.test(s)) amt = amountOf(s) || (/مبلغ|amount/i.test(s) ? amountOf(s, 2) : null);
        const w = s.match(/(?:^|\s)(?:لدى|من|[اإ]لى|في|at|from|المتجر|التاجر|merchant)\s*[:：]?\s*([A-Za-z؀-ۿ*][^\d:]{2,30})/i); if (!who && w && !/حساب|بطاق|account|card|رصيد|نقاط|البيع/i.test(w[1])) who = clean(w[1]);
        const m = s.match(/(^|\D)(\d{2})-(\d{1,2})-(\d{1,2})(?!\d)/); if (!dt && m && +m[2] > 23) { const v = mkDate(2000 + +m[2], +m[3], +m[4], cx.now); if (v) dt = { date: v }; } dt = dt || dateOf(s, cx.now); j++;
      } while (j < rows.length && !START.test(rows[j].text) && !IN.test(rows[j].text) && j - i < 9);
      if (amt > 0) { res.expenses.push({ title: who || (/سحب/.test(rows[i].text) ? 'سحب نقدي' : /حوال/.test(rows[i].text) ? 'حوالة' : 'شراء'), amount: amt, date: dt && dt.date <= ymd(cx.now) ? dt.date : '' }); n++; for (let k = i; k < j; k++) used.add(k); }
      i = j;
    }
    return n;
  }
  const TOTAL = /ال[اإ]جمالي|المجموع|المبلغ المستحق|الصافي|المطلوب|total|amount due|grand|net amount|balance due/i;
  function receipt(rows, res, cx, used) {
    const all = rows.map(r => r.text).join('\n'), looks = /فاتور|ضريب|receipt|invoice|\bvat\b|كاشير|\bmada\b|[إا]يصال|سند قبض/i.test(all) || /فاتور|مصروف|مصاريف|receipt|صرف/i.test(cx.hint);
    const priced = rows.filter(r => amountOf(r.text, 1) != null), num = n => rows[n] && (amountOf(rows[n].text, 1) || amountOf(rows[n].text, 2));
    const tot = rows.map((r, n) => [n, TOTAL.test(r.text) && !/فرعي|sub\s?total|قبل الضريب|غير شامل|الخصم|discount/i.test(r.text) ? num(n) || (rows[n + 1] && !hasWord(rows[n + 1].text.replace(new RegExp(CUR, 'gi'), '')) ? num(n + 1) : null) : null]).filter(z => z[1]);
    if (!tot.length || !(looks || priced.length >= 3)) return false;
    const amount = Math.max.apply(null, tot.map(z => z[1])), late = /استحقاق|due date|آخر موعد|السداد قبل|سدد قبل/i, dr = rows.find(r => dateOf(r.text, cx.now) && !late.test(r.text)), dt = dr && dateOf(dr.text, cx.now), due = rows.find(r => late.test(r.text) && dateOf(r.text, cx.now));
    const util = /كهرب/.test(all) ? 'فاتورة الكهرباء' : /المياه/.test(all) ? 'فاتورة الماء' : /اتصالات|موبايلي|\bstc\b|\bzain\b/i.test(all) ? 'فاتورة الجوال' : '';
    const who = (due && util) || rows.slice(0, 6).map(r => r.text).find(s => hasWord(s) && !/فاتور|ضريب|receipt|invoice|رقم|تاريخ|date|\btel\b|هاتف|^\W*\d/i.test(s) && s.length > 2 && s.length < 42) || util || 'فاتورة';
    if (due) res.tasks.push({ title: 'ادفع ' + clean(who) + ' · ' + amount + ' ريال', date: dateOf(due.text, cx.now).date, sure: 1 });
    else res.expenses.push(Object.assign({ title: clean(who), amount, date: dt && dt.date <= ymd(cx.now) ? dt.date : '' }, rows[tot[0][0]].conf < .75 ? { unsure: 1 } : {}));
    rows.forEach((r, n) => used.add(n)); return true;
  }

  // ---------- «المفتاح: القيمة» (رسالة حجز، بطاقة موعد، وثيقة) ----------
  const KEYS = [['expiry', /انتهاء|expir/], ['title', /^(?:ال)?(?:عياده|طبيب|دكتور|خدمه|موضوع|عنوان|مناسبه|فعاليه|حدث|نوع الموعد|اسم الفعاليه|اسم الموعد)$|^(?:clinic|doctor|service|subject|title|event|appointment|what)$/], ['date', /^(?:ال)?(?:تاريخ|موعد)(?: (?:الموعد|الحجز|الزياره))?$|^(?:date|when)$/], ['time', /^(?:ال)?(?:وقت|ساعه|اقلاع|مغادره)(?: (?:الموعد|الحضور|الاقلاع|المغادره))?$|^(?:time|departure|departs)$/], ['room', /^(?:ال)?(?:موقع|مكان|مستشفي|فرع|قاعه)$|^(?:location|venue|where|place|hospital|branch)$/], ['day', /^(?:ال)?يوم$|^day$/]];
  const DOCN = [[/جواز|passport/i, 'جواز السفر'], [/[اإ]قام[ةه]|iqama|resident/i, 'الإقامة'], [/رخص[ةه]\s*(?:ال)?قياد|driving/i, 'رخصة القيادة'], [/هوي[ةه]|national id/i, 'الهوية الوطنية'], [/استمار|رخص[ةه] سير|vehicle reg/i, 'تجديد الاستمارة'], [/ت[اأ]مين (?:ال)?(?:مركب|سيار)|motor insurance/i, 'تأمين السيارة'], [/فحص (?:ال)?دوري|mvpi/i, 'الفحص الدوري'], [/ت[اأ]مين|insurance/i, 'تأمين طبي']];
  function keyed(rows, res, cx, used) {
    const rec = { _c: 1 }, hit = [], all = rows.map(r => r.text).join(' ');
    rows.forEach((r, n) => {
      let m = r.text.match(/^([^:：]{2,24})\s*[:：]\s*(.+)$/), k = m && KEYS.find(z => z[1].test(nz(m[1])));
      if (!k) { const v = r.text.match(/^([^\d:]{2,24}?)\s+(\d.*)$/), q = v && KEYS.find(z => z[1].test(nz(v[1]))); if (q) { k = q; m = v; } }
      if (!k && r.cells && r.cells.length === 2) { const q = KEYS.find(z => z[1].test(nz(r.cells[0].text))); if (q) { k = q; m = [0, 0, r.cells[1].text]; } }
      if (k && !rec[k[0]]) { rec[k[0]] = clean(m[2]); hit.push(n); }
    });
    if (!rec.expiry || !dateOf(norm(rec.expiry), cx.now)) { const e = rows.findIndex((r, n) => /انتهاء|expir/i.test(r.text) && (dateOf(r.text, cx.now) || (rows[n + 1] && dateOf(rows[n + 1].text, cx.now)))); rec.expiry = e < 0 ? '' : dateOf(rows[e].text, cx.now) ? rows[e].text : rows[e + 1].text; }
    if (rec.expiry) { const d = DOCN.find(z => z[0].test(all)), e = dateOf(norm(rec.expiry), cx.now); if (e && (d || rec.title)) { res.docs.push({ t: d ? d[1] : rec.title, date: e.date }); rows.forEach((r, n) => used.add(n)); return true; } }
    if (hit.length < 2 || !rec.date) return false;
    if (!rec.title) { const t = rows.find((r, n) => !hit.includes(n) && hasWord(r.text) && r.text.length < 50 && !/عزيز|dear|مرحبا|تم |confirm/i.test(r.text)); const way = rows.find(r => /^(?:من|from)\s.+\s(?:[اإ]ل[ىي]|to)\s/i.test(r.text)); rec.title = t ? t.text + (way && way !== t && /رحل|flight/i.test(all) ? ' ' + way.text : '') : HEALTH.test(all) ? 'موعد طبي' : 'موعد'; }
    if (/عياد|موعد|clinic|appointment/i.test(all) && !/موعد|عياد|دكتور|اجتماع/.test(rec.title)) rec.title = 'موعد ' + rec.title;
    if (!emit(rec, res, Object.assign({}, cx, { title: cx.title + ' ' + all.slice(0, 200) }))) return false;
    rows.forEach((r, n) => used.add(n)); return true;
  }

  // ---------- كلام عادي (رسائل، ملاحظات): نفهمه مثل ما نفهم المحادثة ----------
  const NLU = () => root.MadarNLU || (typeof require !== 'undefined' ? (() => { try { return require('./nlu.js'); } catch (e) { return null; } })() : null);
  const FILL = ['يا شباب', 'يا بنات', 'شباب', 'بنات', 'السلام عليكم', 'لا تنسون', 'لا تنسى', 'لا تنسوا', 'تذكير', 'نذكركم', 'عندنا', 'عندي', 'موعدنا', 'اجتماعنا', 'ان شاء الله', 'باذن الله', 'الجاي', 'القادم', 'يوم', 'الموافق', 'لازم', 'راح يكون', 'بيكون', 'يكون', 'سيكون', 'اخر موعد', 'تم حجز', 'عزيزي العميل', 'الساعه', 'بتاريخ', 'تاريخ'];
  const EN = [[/\btomorrow\b/i, 'بكرة'], [/\b(?:today|tonight)\b/i, 'اليوم'], [/\bnext\s+(?=(?:sun|mon|tue|wed|thu|fri|sat))/i, ''], [/\bsun(?:day)?\b/i, 'الأحد'], [/\bmon(?:day)?\b/i, 'الاثنين'], [/\btue(?:s|sday)?\b/i, 'الثلاثاء'], [/\bwed(?:nesday)?\b/i, 'الأربعاء'], [/\bthu(?:rs|rsday)?\b/i, 'الخميس'], [/\bfri(?:day)?\b/i, 'الجمعة'], [/\bsat(?:urday)?\b/i, 'السبت'], [/\b(?:at\s+)?(\d{1,2}(?::\d{2})?)\s*pm\b/i, ' الساعة $1 م '], [/\b(?:at\s+)?(\d{1,2}(?::\d{2})?)\s*am\b/i, ' الساعة $1 ص '], [/\s+(?:on|at)\s+(?=[؀-ۿ])/gi, ' ']];
  function speech(s, cx) {
    const N = NLU(); if (!N) return null; if (!/[؀-ۿ]/.test(s)) s = EN.reduce((a, z) => a.replace(z[0], z[1]), s);
    const c = N.clean(s), sp = [], w = N.when(c, cx.base || cx.now, sp); if (w.bad || !(w.hasDate || (w.hasTime && MEET.test(s)))) return null;
    let t = N.strip(c, sp, FILL).replace(/^يا\s+/, ''); const n = nz(s);
    if (t.length < 3) t = /اجتماع/.test(n) ? 'اجتماع' : /موعد/.test(n) ? 'موعد' : ''; else if (/اجتماعنا/.test(n) && !/اجتماع/.test(t)) t = 'اجتماع ' + t; else if (/موعدنا/.test(n) && !/موعد/.test(t)) t = 'موعد ' + t;
    if (!t) return null; const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes()); return { title: t.slice(0, 80), date: ymd(w.start), time: w.allDay ? null : hm(w.start), end: w.end ? hm(w.end) : null };
  }

  function read(opt) {
    const now = opt.now || new Date(), hint = norm(opt.hint || ''), subjects = (opt.subjects || []).slice();
    let rows = (opt.rows || []).map((r, i) => Object.assign({ y: i }, r, { text: norm(r.text), cells: r.cells ? r.cells.map(c => Object.assign({}, c, { text: norm(c.text) })) : undefined }))
      .filter(r => r.text && (hasWord(r.text) || (r.cells && r.cells.length > 1) || /\d{1,2}[:.]\d{2}/.test(r.text)) && !JUNK.test(r.text));
    const res = { lectures: [], classes: [], events: [], tasks: [], expenses: [], shopping: [], grades: [], docs: [], subs: [], newSubjects: [], module: '', kind: '', subjects };
    const geo = rows.some(r => r.cells && r.cells.some(c => c.y != null));
    if (geo) rows.forEach(r => { // أغلاط القراءة المعروفة: حرف ناقص في اسم مادة، ووقتين بدون شرطة بينهم
      const fx = t => mend(t).replace(/ةة/g, 'ة').replace(/^ل?اs+(?=تنس)/, 'لا ').replace(/(^|\s)لغ(?=\s)/g, '$1لغة').replace(/([\u0621-\u064a]{3})(\d)$/, '$1 $2').replace(/(\d{1,2}:\d{2})(?=20\d{2}[-/])/g, '$1 ').replace(/^(\d{1,2}:\d{2}\s*[صم]?)\s+(\d{1,2}:\d{2}\s*[صم]?)$/, '$1 - $2').replace(/(\d{1,2}:\d{2}\s*(?:AM|PM))\s+(\d{1,2}:\d{2}\s*(?:AM|PM))/i, '$1 - $2');
      r.text = fx(r.text); (r.cells || []).forEach(c => { c.text = fx(c.text); });
    });

    // محادثة واتساب: تاريخ الرسالة ينشال، و«بكرة» تنحسب من يومها
    const WA = /^\[?(\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4})[,،]?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm|ص|م)?\]?\s*[-–]?\s*([^:]{1,40}):\s*(.*)$/i; let chat = 0;
    rows.forEach(r => { const m = r.text.match(WA); if (m) { chat++; const d = dateOf(m[1], now); r.text = m[3]; delete r.cells; if (d) { const [y, mo, da] = d.date.split('-').map(Number); r.base = new Date(y, mo - 1, da, 9); } } });
    if (chat) rows = rows.filter(r => r.text && !/الوسائط|media omitted|تم حذف|deleted|مشفر/i.test(r.text));
    // فقاعات محادثة في صورة: سطر الوقت الصغير ما له معنى، والسطر اللي كمّل تحته نلصقه
    const lone = rows.filter(r => { const t = onlyTime(r.text); return t && !t.end; }), ranged = rows.filter(r => { const t = onlyTime(r.text); return t && t.end; }).length, bubbles = geo && lone.length && !ranged && rows.some(r => r.text.length > 22) && !rows.some(r => r.cells && r.cells.length > 2);
    if (bubbles) rows = rows.filter(r => !lone.includes(r) && hasWord(r.text));
    if (geo) for (let i = rows.length - 1; i > 0; i--) {
      const a = rows[i - 1], b = rows[i]; if (!(a.cells && a.cells.length === 1 && b.cells && b.cells.length === 1) || a.text.length < 25 || NUM_MARK.test(b.text) || LEC_MARK.test(b.text)) continue;
      const p = a.cells[0], q = b.cells[0], ar = /[؀-ۿ]/.test(a.text); if (b.y - a.y > Math.max(a.h || 0, b.h || 0) * 1.5 || q.x1 - q.x0 > (p.x1 - p.x0) * .95 || Math.abs(ar ? q.x1 - p.x1 : q.x0 - p.x0) > .05) continue;
      a.text += ' ' + b.text; p.text = a.text; rows.splice(i, 1);
    }
    const title = rows.slice(0, 3).map(r => r.text).filter(s => s.length < 60 && !dateOf(s, now)).join(' '), cx = { now, hint, title, geo };

    // اسم الموديول: من كلامه، أو عنوان الملف، أو اسم الملف
    const mh = hint.match(/(?:موديول|مودل|module|مادة|ماده|كورس|course)\s+(.{2,40})/i);
    const fname = (opt.name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim(), dull = !fname || /^(?:img|image|photo|صور[هة]|screenshot|screen shot|whatsapp|لقطة|scan|doc|document|untitled|\d)/i.test(fname);
    const tt = title.match(/(?:^|\s)(?:مقرر|ماد[ةه]|كورس|موديول)\s+([^\d:|]{3,40})/);
    res.module = clean(mh ? mh[1] : tt ? tt[1].split(/\s(?:محاضر|المحاضر|جدول|قائم)/)[0] : dull ? '' : fname) || 'محاضرات جديدة';
    const want = /محاضر|lecture|منهج|curriculum|syllabus/i.test(hint) ? 'lectures' : /اختبار|امتحان|exam/i.test(hint) ? 'events' : /جدول|timetable|schedule|كلاس/i.test(hint) ? 'classes' : /مقاضي|تسوق|سوبر|بقال|shopping|grocer/i.test(hint) ? 'shopping' : /مهام|مهم[ةه]|to-?do|tasks?/i.test(hint) ? 'tasks' : /مصروف|مصاريف|صرف|فاتور|expense|receipt/i.test(hint) ? 'expenses' : '';
    const ALL = ['lectures', 'classes', 'events', 'tasks', 'expenses', 'shopping', 'grades', 'docs', 'subs'], used = new Set(), count = () => ALL.reduce((s, k) => s + res[k].length, 0);

    // ١) الأشكال الواضحة أول: رسائل بنك، جداول بعناوين، جدول أسبوعي، بطاقة موعد، فاتورة
    if (!chat && !bubbles && !bank(rows, res, cx, used)) {
      tables(rows, res, cx, used);
      if (!count()) matrix(rows, res, cx, used);
      if (!count() && !keyed(rows, res, cx, used)) receipt(rows, res, cx, used);
      if (!count() && want !== 'lectures') cards(rows, res, cx, used);
    }
    const done = used.size > 0;

    // ٢) قائمة مقاضي
    const body = rows.filter(r => !LEC_MARK.test(r.text) && !timeOf(r.text) && !dateOf(r.text, now) && r.text.length < 60), foods = body.filter(r => FOOD.test(r.text)).length;
    if (!done && !chat && (want === 'shopping' || (!want && body.length >= rows.length * .8 && ((SHOPT.test(title) && body.length >= 2) || (foods >= 2 && foods >= body.length * .5) || (rows.length <= 2 && body.some(r => r.text.split(/[،,]/).filter(x => FOOD.test(x)).length >= 2)))))) {
      body.forEach((r, i) => {
        if (SHOPT.test(r.text) && i < 3 && !FOOD.test(r.text)) return;
        r.text.replace(SHOPT, m => FOOD.test(m) ? m : '').replace(/^[^؀-ۿa-z]+|^\S (?=[؀-ۿ]{3})/i, '').split(/[،,]|\s+و(?=(?:خيار|بصل|خبز|حليب|جبن|بيض|رز|سكر|شاي|زيت|لبن|ماء|قهو|دجاج|لحم|ملح)\S*(?:\s|$))/).map(clean).filter(x => x.length > 1 && x.length < 40 && hasWord(x)).forEach(t => res.shopping.push(Object.assign({ t }, r.conf < .72 ? { unsure: 1 } : {})));
      });
      if (res.shopping.length) rows = [];
    }
    const todo = want === 'tasks' || (!want && /مهام|to-?do|checklist|لازم [اأ]سوي|\btasks\b/i.test(title)), box = rows.filter(r => /^\s*(?:[□☐☑✅]|\[[ xX]?\])/.test(r.text)).length >= 2;

    // ٣) سطر سطر
    let curSubject = null, curWeek = '', curDay = null;
    const PLAN = /^(?:يوم\s*)?\S{3,10}\s*[:\-]\s*(\D.+)$/, OFF = /^(?:إ|ا)?جاز[ةه]$|^راح[ةه]$|^off$/i, plan = !chat && rows.filter(r => dayOf(r.text) && !timeOf(r.text) && !dateOf(r.text, now) && PLAN.test(r.text)).length >= 2;
    const ensureSubject = name => {
      const n = clean(name).replace(/^(?:مقرر|ماد[ةه]|course|module)\s+(?=\S{2})/i, ''); if (!n) return null;
      const found = subjectIn(n, subjects); if (found) return found.id;
      const id = 's_' + n.toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, '_').slice(0, 24);
      if (!subjects.some(s => s.id === id)) { const s = { id, name: n, ar: n, c: ['#d4ab7e', '#8fbfa3', '#93b3d6', '#ab9dc9', '#cf8f8f', '#a7b98a', '#86b39e'][subjects.length % 7] }; subjects.push(s); res.newSubjects.push(s); }
      return id;
    };
    res.lectures.forEach(l => { if (l.subjName) l.subject = ensureSubject(l.subjName); delete l.subjName; });
    rows.forEach((r, i) => {
      if (done && (used.has(i) || (r.cells && r.cells.length >= 2 && count()) || (!LEC_MARK.test(r.text) && !dateOf(r.text, now)))) return;
      let s = r.text.replace(/^(?:عزيز(?:ي|تي|نا)|dear)\s+\S+\s*[،,:]?\s*/i, '').replace(/^(?:نود\s+)?(?:تذكيركم|نذكركم|نذكرك|تم تأكيد|تم حجز|تم تاكيد)\s+(?:ب|على\s+)?/, '').replace(/(^|\s)موعد(?:كم|ك)(?=\s)/, '$1موعد').replace(/(^|\s)ب?موعد في عياد[ةه]/, '$1موعد عيادة');
      // عنوان الملف نفسه (أول السطور): «Renal Module - Lecture List»، «الجدول الدراسي»
      if (i < 3 && !LEC_MARK.test(s) && !dateOf(s, now) && !timeOf(s) && /lecture\s*list|list of lectures|schedule|timetable|syllabus|curriculum|\bmodule\b|قائم[ةه]|جدول|منهج|موديول|الفصل الدراسي|الترم|^(?:ال)?مهام(?:ي)?(?:\s|$)|^to-?do/i.test(s)) {
        if (!mh && dull) res.module = clean(s.replace(/[-–:|]\s*(?:lecture\s*list|schedule|timetable|قائم[ةه].*|جدول.*)$/i, '')) || res.module;
        return;
      }
      const wk = s.match(WEEK); if (wk && s.replace(wk[0], '').trim().length < 3) { curWeek = 'W' + (wk[1] || wk[2]); return; }
      const dt = dateOf(s, r.base || now), tm = timeOf(s), dy = dayOf(s), low = r.conf < .75 ? { unsure: 1 } : {}, sx = Object.assign({}, cx, { base: r.base });
      if (todo || box) { // قائمة مهام
        if (/^\s*(?:[☑✅]|\[[xX]\])/.test(s)) return; const b = clean(s.replace(NUM_MARK, '')); if (b.length < 2) return;
        const sp = dt ? { date: dt.date, title: strip(b, dt.m, tm && tm.m, dy && dy.m), time: tm && tm.start } : speech(b, sx); res.tasks.push(Object.assign({ title: clean((sp && sp.title) || b), sure: 1 }, sp ? { date: sp.date } : {}, sp && sp.time ? { time: sp.time } : {}, low)); return;
      }
      // موعد/اختبار بتاريخ
      if (dt) {
        let t2 = strip(s, dt.m, tm && tm.m, dy && dy.m); const f = roomOut(t2), talk = chat || bubbles || /^(?:يا |لا تنس|تذكير|عزيز|نذكر|موعدنا|اجتماعنا|تم )/.test(t2); if (f.room) t2 = f.s;
        t2 = t2.replace(/^(?:يوم|بتاريخ|تاريخ|date)\s*/i, '');
        if (talk) { const sp = speech(s, sx); t2 = sp && sp.title && !f.room ? sp.title : t2; t2 = clean(t2.replace(/(?:^|\s)(?:قبل|الموافق|يوم)(?=\s|$)/g, ' ').replace(/^ل(?=تسليم|دفع|سداد|تقديم)/, '')); if (DUE.test(s) && !tm && !TESTY.test(s)) { res.tasks.push(Object.assign({ title: t2, date: dt.date, sure: 1 }, low)); return; } }
        t2 = clean(t2.replace(/(?:^|\s)(?:الساع[ةه]|ه|الموافق)(?=\s|$)/g, ' ').replace(/\s+يوم$/, ''));
        if (!t2 || t2.length < 2) t2 = EXAM.test(hint) ? 'اختبار' : 'موعد';
        const ev = Object.assign({ title: t2, date: dt.date, time: tm ? tm.start : null, end: tm ? tm.end : null, cat: EXAM.test(s) || /اختبار|امتحان|exam/i.test(hint) || (!chat && TESTY.test(title)) ? 'exam' : MEET.test(s) ? 'meeting' : 'study' }, low); if (f.room) ev.place = f.room;
        if (chat && ev.date < ymd(now)) return; if (DUE.test(s) && !TESTY.test(s) && !tm) { res.tasks.push(Object.assign({ title: t2, date: dt.date, sure: 1 }, low)); return; } res.events.push(ev); return;
      }
      // «موعدنا الخميس الجاي الساعة 8»: موعد مرة وحدة، مو كلاس كل أسبوع
      if ((MEET.test(s) || TESTY.test(s) || /الجاي|القادم|بكر[ةه]|باكر|عزيم|زواج|استراح|نتقابل|نلتقي|\bnext\b/i.test(s)) && !/كل\s/.test(s) && !LEC_MARK.test(s)) {
        const sp = speech(s, sx); if (sp && /الساع[ةه](?!\s*(?:\d|[ا-ي]*(?:واحد|ثنتين|ثلاث|اربع|أربع|خمس|ست|سبع|ثمان|تسع|عشر)))/.test(s)) low.unsure = 1;
        if (sp) { if (!(chat && sp.date < ymd(now))) res.events.push(Object.assign({ title: sp.title, date: sp.date, time: sp.time, end: sp.end, cat: TESTY.test(s) ? 'exam' : HEALTH.test(s) ? 'health' : MEET.test(s) ? 'meeting' : 'personal' }, low)); return; }
      }
      if (chat) return; // باقي سوالف المحادثة ما تهمنا
      // «الاثنين: واجب رياضيات» = خطة الأسبوع
      if (plan && dy && !tm) { const p = s.match(PLAN); if (p) { const d = new Date(now); d.setDate(d.getDate() + ((dy.d - d.getDay() + 7) % 7)); const t = clean(p[1]); if (t.length > 1 && !OFF.test(t)) { if (TESTY.test(t)) res.events.push({ title: t, date: ymd(d), time: null, end: null, cat: 'exam' }); else res.tasks.push(Object.assign({ title: t, date: ymd(d), sure: 1 }, low)); } return; } }
      if (dy && tm && strip(s, tm.m, dy.m).replace(/[^A-Za-z؀-ۿ]/g, '').length < 2) { res.classes.push(Object.assign({ t: 'دوام', day: dy.d, time: tm.start, end: tm.end }, low)); return; }
      if (dy && OFF.test(strip(s, dy.m))) return;
      // جدول أسبوعي: يوم + وقت
      if (dy && tm) {
        const t = strip(s, tm.m, dy.m).replace(/^(?:يوم)\s*/, ''), f = /[()]/.test(t) ? { s: t } : roomOut(t);
        if (f.s.length >= 2) { let nm = f.s; DAYS.forEach(([, re]) => { nm = nm.replace(re, ' '); }); nm = clean(nm.replace(/(?:^|\s)و(?=\s|$)/g, ' ')) || f.s; allDays(s).slice(0, 5).forEach(d => { const o = Object.assign({ t: nm, day: d, time: tm.start, end: tm.end }, low); if (f.room) o.room = f.room; res.classes.push(o); }); return; }
      }
      // «الأحد» لحالها، وتحتها «8:00 - 9:50 رياضيات»
      if (dy && !tm && s.replace(dy.m, '').replace(/يوم/, '').replace(/[^A-Za-z؀-ۿ]/g, '').length < 2) { curDay = dy.d; return; }
      if (tm && curDay != null && !LEC_MARK.test(s)) { const f = roomOut(strip(s, tm.m)); if (f.s.length >= 2) { const o = Object.assign({ t: f.s, day: curDay, time: tm.start, end: tm.end }, low); if (f.room) o.room = f.room; res.classes.push(o); return; } }
      // عنوان مادة (سطر قصير وبعده محاضرات)
      const next = rows[i + 1] && rows[i + 1].text;
      const subj = subjectIn(s, subjects);
      const subjOnly = subj && s.toLowerCase().replace(subj.m, '').replace(/[\s:|\-–()]+/g, '').length < 3;
      if ((subjOnly && !LEC_MARK.test(s)) || (isHeader(s) && !NUM_MARK.test(s) && next && (LEC_MARK.test(next) || NUM_MARK.test(next)) && !EXAM.test(s))) {
        curSubject = subj ? subj.id : ensureSubject(s); return;
      }
      // محاضرة
      const lm = s.match(LEC_MARK), nm = s.match(NUM_MARK), w2 = s.match(WEEK);
      if (lm || nm || curSubject || w2 || want === 'lectures') {
        let title = s, week = w2 ? 'W' + (w2[1] || w2[2]) : curWeek;
        if (lm) title = title.replace(LEC_MARK, ''); else if (nm) title = title.replace(NUM_MARK, '');
        if (w2) title = title.replace(w2[0], ' ');
        const sj = subjectIn(title, subjects), sid = sj ? sj.id : curSubject;
        // «Pathology: X» أو «Pathology - X»: نشيل اسم المادة من البداية بس (مو من وسط العنوان)
        if (sj) title = title.replace(new RegExp('^\\s*' + sj.m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:\\-–|]\\s*', 'i'), '');
        title = clean(title);
        if (title.length >= 3 && title.length <= 140 && !EXAM.test(title)) { res.lectures.push(Object.assign({ title, subject: sid || null, week }, low)); return; }
      }
      // باقي السطور: مهام محتملة
      if (s.length >= 3 && s.length <= 90 && !isHeader(s) && !GOODBYE.test(s)) res.tasks.push({ title: clean(s.replace(NUM_MARK, '')) });
    });

    // قائمة مرقمة أغلبها أفعال وما فيها شي دراسي: مهام مو محاضرات
    const study = /محاضر|lecture|\blec\b|module|موديول|منهج|syllabus|chapter|الفصل|وحد[ةه]|درس|course|مقرر|week|[اأ]سبوع/i;
    if (!want && res.lectures.length && res.lectures.length <= 25 && !res.lectures.some(l => l.week) && !study.test(rows.map(r => r.text).join(' ') + fname)) {
      const V = /^(?:[اأ]?دفع|[اأ]?تصل|[اأ]رتب|[اأ]نظف|[اأ]غسل|[اأ]سدد|[اأ]سلم|[اأ]خذ|[اأ]رسل|[اأ]حجز|[اأ]شتري|[اأ]جهز|[اأ]راجع|[اأ]كلم|[اأ]خلص|[اأ]كمل|جدد|سدد|نظف|رتب|كلم|راجع|اغسل|[اأ]ودي|[اأ]جيب|جيب|صلح|حجز|دفع|سداد|تجديد|[اإ]رسال|شراء|تنظيف|ترتيب|call|pay|buy|send|book|email|clean|finish|submit)(?:\s|$)/i;
      if (res.lectures.filter(l => V.test(l.title)).length >= res.lectures.length * .3) { res.tasks = res.lectures.map(l => Object.assign({ title: l.title, sure: 1 }, l.unsure ? { unsure: 1 } : {})).concat(res.tasks.filter(t => t.sure)); res.lectures = []; res.newSubjects = []; }
    }

    // تنظيف وتكرار
    const uniq = (a, k) => { const seen = new Set(); return a.filter(x => { const v = k(x); if (seen.has(v)) return false; seen.add(v); return true; }); };
    res.lectures = uniq(res.lectures, x => x.title.toLowerCase());
    res.classes = uniq(res.classes, x => x.t + x.day + x.time);
    res.events = uniq(res.events, x => x.title + x.date + x.time);
    res.tasks = uniq(res.tasks, x => x.title);
    res.shopping = uniq(res.shopping, x => nz(x.t)); res.docs = uniq(res.docs, x => x.t + x.date); res.grades = uniq(res.grades, x => x.t);
    // لو لقينا محاضرات كثيرة، السطور الباقية غالباً عناوين ثانية مو مهام
    if (res.lectures.length >= 3 && res.tasks.length <= res.lectures.length / 2) res.tasks = res.tasks.filter(t => t.sure);
    const K = ALL.filter(k => k !== 'tasks'); res.kind = K.slice().sort((a, b) => res[b].length - res[a].length)[0];
    if (!res[res.kind].length) res.kind = res.tasks.length ? 'tasks' : 'none';
    return res;
  }

  const api = { read, allDays, daysIn, hijriOf, FOOD, norm, timeOf, dateOf, dayOf, hijri, amountOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Understand = api;
})(typeof window !== 'undefined' ? window : globalThis);
