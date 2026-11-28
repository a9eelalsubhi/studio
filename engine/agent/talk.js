/* ============ سوالف المساعد: يسولف ويجاوب الأسئلة العامة ============
   كله محلي (بدون ذكاء اصطناعي خارجي)، ما عدا الأسئلة المعرفية «مين/وش هو» نجيب ملخصها من ويكيبيديا.
   MadarTalk.create({ now, name, prayer, stats, fetch, rand })
     .quick(text)   → رد فوري للأشياء الواضحة (تحية، حال، وقت، حساب…) أو null
     .reply(text)   → Promise: رد لأي شي ما فهمه الوكيل (ويكيبيديا، اقتراحات)               */
(function (root) {
  'use strict';
  const AR_D = '٠١٢٣٤٥٦٧٨٩', FA_D = '۰۱۲۳۴۵۶۷۸۹';
  const N = s => String(s || '').replace(/[٠-٩]/g, d => AR_D.indexOf(d)).replace(/[۰-۹]/g, d => FA_D.indexOf(d))
    .replace(/[ً-ٰٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[×✕]/g, '*').replace(/(\d)\s*[xX]\s*(?=\d)/g, '$1*').replace(/÷/g, '/').replace(/[؟?!.،,]+$/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const pad = n => String(n).padStart(2, '0');
  const t12 = d => { let h = d.getHours(); const m = d.getMinutes(), s = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return h + ':' + pad(m) + ' ' + s; };
  const fmtNum = n => { const r = Math.round(n * 100) / 100; return Math.abs(r) >= 1000 ? r.toLocaleString('en-US') : String(r); };
  const inMin = m => m < 60 ? m + ' دقيقة' : Math.floor(m / 60) + ' ساعة' + (m % 60 ? ' و' + (m % 60) + ' دقيقة' : '');
  const DAYN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  // ---------- محتوى ----------
  const JOKES = [
    'واحد سأل صاحبه: ليش تحط الساعة تحت المخدة؟ قال: عشان أنام على الوقت ⏰😄',
    'مرة واحد بخيل حلم إنه عزم ناس… صحى وهو يتحمد ربه إنه حلم 😂',
    'واحد يقول لأبوه: يبه أبي جوال جديد. قال أبوه: وش فيه القديم؟ قال: ما فيه شي… وهذي المشكلة 📱',
    'المذاكرة مثل الرجيم: نبدأ بكرة إن شاء الله… من سنة 😅',
    'سألوا الكسلان: وش هوايتك؟ قال: أرتاح من الراحة 😴',
    'واحد دخل امتحان وكتب اسمه وطلع… قالوا ليش؟ قال: خلاص، هذا الشي الوحيد اللي متأكد منه 😂',
    'مرة قهوة سألت الشاي: ليش أنت دايم هادي؟ قال: لأني ما أنغلي على أحد ☕'
  ];
  const MOTIV = [
    'خطوة صغيرة اليوم أحسن من خطة كبيرة بكرة. ابدأ بشي بسيط الحين 💪',
    'ما عليك تكون مثالي، عليك تكون مستمر. كل يوم شوي 🌱',
    'تذكّر ليش بديت. اللي وصلته اليوم كان حلمك قبل سنة ✨',
    '«وأن ليس للإنسان إلا ما سعى» (النجم 39). اسعَ والتوفيق من الله 🤍',
    'التعب يروح والإنجاز يبقى. خلّص اللي قدامك وكافئ نفسك بعدها 🎯',
    'ركّز على الشي الجاي بس، مو على كل الطريق. خطوة وحدة 👣'
  ];
  const DUAS = [
    ['﴿رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ﴾', 'البقرة 201'],
    ['﴿رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي﴾', 'طه 25–26'],
    ['﴿رَبِّ زِدْنِي عِلْمًا﴾', 'طه 114'],
    ['﴿حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ﴾', 'آل عمران 173'],
    ['﴿رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً﴾', 'آل عمران 8'],
    ['﴿لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ﴾', 'الأنبياء 87']
  ];
  const IDEAS = ['امشِ 15 دقيقة برا، يفرق في المزاج 🚶', 'اقرأ 10 صفحات من كتاب 📖', 'رتّب مكتبك أو غرفتك 10 دقايق 🧹', 'كلّم أحد من أهلك أو ربعك ما كلمته من زمان 📞',
    'تعلّم شي صغير جديد: مقطع 10 دقايق في شي يهمك 🎓', 'سوّ قائمة بثلاث أشياء ممتن لها اليوم 🤍', 'جرّب وصفة أكل جديدة 🍳', 'شغّل مؤقت تركيز 25 دقيقة وخلّص مهمة معلقة ⏱️'];
  const FOOD = ['شاورما 🌯', 'برجر 🍔', 'كبسة 🍛', 'بيتزا 🍕', 'مندي 🍗', 'سوشي 🍣', 'مشويات 🍢', 'باستا 🍝', 'فول وتميس 🫓', 'سلطة وشوربة 🥗'];

  // ---------- الحاسبة (آمنة: أرقام وعمليات بس) ----------
  function calc(expr) {
    const s = expr.replace(/\s+/g, '');
    if (!/^[\d+\-*/().%^]+$/.test(s) || !/\d[+\-*/^%]\(?-?\d|^\(?-?\d+(?:\.\d+)?\)?\^/.test(s)) return null;
    let i = 0;
    const peek = () => s[i], eat = c => s[i] === c && ++i;
    function num() { const m = /^\d+(?:\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; }
    function atom() { if (eat('-')) return -atom(); if (eat('(')) { const v = add(); if (!eat(')')) throw 0; return v; } let v = num(); if (eat('%')) v /= 100; return v; }
    function pow() { let v = atom(); while (eat('^')) v = Math.pow(v, atom()); return v; }
    function mul() { let v = pow(); for (;;) { if (eat('*')) v *= pow(); else if (eat('/')) { const d = pow(); if (!d) throw 0; v /= d; } else return v; } }
    function add() { let v = mul(); for (;;) { if (eat('+')) v += mul(); else if (eat('-')) v -= mul(); else return v; } }
    try { const v = add(); return i === s.length && isFinite(v) ? v : null; } catch (e) { return null; }
  }
  const WORD_OPS = [[/\s*(?:زائد|زايد|\+|plus)\s*/g, '+'], [/\s*(?:ناقص|minus)\s*/g, '-'], [/\s*(?:ضرب|في|times)\s*(?=\d|\()/g, '*'], [/\s*(?:تقسيم|قسمه|علي|divided by)\s*(?=\d|\()/g, '/'], [/\s*(?:اس|أس|\*\*)\s*/g, '^']];

  // ---------- التحويلات ----------
  const UNITS = [
    [/(?:كيلو ?متر|كيلومتر|كم|km)/, 'km', 'كم'], [/(?:ميل|mile|miles)/, 'mi', 'ميل'], [/(?:متر|m\b)/, 'm', 'متر'], [/(?:قدم|feet|ft)/, 'ft', 'قدم'], [/(?:سم|سنتي|cm)/, 'cm', 'سم'], [/(?:انش|بوصه|inch|in\b)/, 'in', 'انش'],
    [/(?:كيلو ?جرام|كيلوجرام|كيلو|كجم|kg)/, 'kg', 'كيلو'], [/(?:باوند|رطل|lb|lbs|pound)/, 'lb', 'باوند'], [/(?:جرام|غرام|g\b)/, 'g', 'جرام'],
    [/(?:ميوي|مئوي|سيلزيوس|درجه|celsius|°c|^c$)/, 'c', '°م'], [/(?:فهرنهايت|فهرنهيت|fahrenheit|°f|^f$)/, 'f', '°ف'], [/(?:لتر|liter|l\b)/, 'l', 'لتر'], [/(?:جالون|gallon)/, 'gal', 'جالون']
  ];
  const TO = { km: { mi: v => v * 0.621371, m: v => v * 1000 }, mi: { km: v => v * 1.609344 }, m: { ft: v => v * 3.28084, km: v => v / 1000, cm: v => v * 100 }, ft: { m: v => v / 3.28084, cm: v => v * 30.48 },
    cm: { in: v => v / 2.54, m: v => v / 100 }, in: { cm: v => v * 2.54 }, kg: { lb: v => v * 2.20462, g: v => v * 1000 }, lb: { kg: v => v / 2.20462 }, g: { kg: v => v / 1000 },
    c: { f: v => v * 9 / 5 + 32 }, f: { c: v => (v - 32) * 5 / 9 }, l: { gal: v => v / 3.78541 }, gal: { l: v => v * 3.78541 } };
  const DEF_TO = { km: 'mi', mi: 'km', m: 'ft', ft: 'm', cm: 'in', in: 'cm', kg: 'lb', lb: 'kg', g: 'kg', c: 'f', f: 'c', l: 'gal', gal: 'l' };
  function unitOf(s) { for (const [re, id, n] of UNITS) if (re.test(s)) return { id, n }; return null; }

  // ---------- الهجري ----------
  function hijri(d) { try { const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d); const g = t => parseInt(p.find(x => x.type === t).value); return { d: g('day'), m: g('month'), y: g('year') }; } catch (e) { return null; } }
  function nextHijri(now, m, d) { const t = new Date(now); t.setHours(0, 0, 0, 0); for (let i = 0; i < 400; i++) { const x = new Date(t); x.setDate(t.getDate() + i); const h = hijri(x); if (h && h.m === m && h.d === d) return { date: x, days: i }; } return null; }
  const HMON = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  const GMON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function create(o) {
    o = o || {};
    const now = () => (o.now ? o.now() : new Date());
    const rand = o.rand || Math.random;
    const pick = a => a[Math.floor(rand() * a.length) % a.length];
    const nm = () => { const n = (o.name && o.name()) || ''; return n ? n.split(' ')[0] === 'عبد' ? n.split(' ').slice(0, 2).join(' ') : n.split(' ')[0] : ''; };
    const ya = () => nm() ? ' يا ' + nm() : '';
    let lastTopic = null;

    function quick(raw) {
      const t = N(raw); if (!t) return null;
      const n = now();
      // ---- الحال ----
      if (/^(?:و?كيف ?(?:حالك|الحال|حالكم|انت|انتي|صحتك|امورك|الامور|يومك)|كيفك|كيفكم|شلونك|شلونكم|وشلونك|علومك|وش علومك|وش اخبارك|ايش اخبارك|شخبارك|عساك طيب|عساك بخير|اخبارك|how are you|how r u)(?:\s|$)/.test(t)) {
        lastTopic = 'hal';
        return pick(['الحمد لله بخير وعافية' + ya() + '، وأنت عساك بخير؟ 🤍', 'بخير دامك بخير' + ya() + ' 😄 وأنت كيفك؟ عساك مرتاح؟', 'الحمد لله تمام' + ya() + '! وش أخبارك أنت؟ يومك ماشي زين؟']) + hint();
      }
      // ---- رد على سؤالي عن حاله ----
      if (/^(?:الحمد ?لله|الحمدلله|بخير|تمام|زين|طيب|ماشي الحال|كويس|تمام الحمدلله|بخير الحمدلله|good|fine|اموري طيبه)(?:\s|$)/.test(t) && t.split(' ').length <= 4) {
        lastTopic = null; return pick(['الحمد لله، دوم يا رب 🤍 وش أقدر أسوي لك اليوم؟', 'الله يديمها عليك 🌿 تبي أرتب لك شي؟', 'يا رب دايم 😄 إذا تبي شي أنا هنا.']);
      }
      // ---- المزاج ----
      if (/(?:تعبان|مرهق|منهك|ما نمت|نعسان)/.test(t)) return pick(['الله يعطيك العافية' + ya() + ' 🤍 خذ لك استراحة قصيرة: موية، ونَفَس عميق، وإذا تقدر 20 دقيقة نوم تعدّل يومك.', 'سلامتك من التعب 🤍 وش رايك تخفف جدول اليوم؟ قل لي «وش عندي اليوم» ونشوف وش نأجل.']);
      if (/(?:زهقان|طفشان|طفش|ملل|مليت|زهق|فاضي)/.test(t)) return 'خلنا نكسر الطفش 😄 جرّب: ' + pick(IDEAS) + '\nأو قل «اقترح علي شي» وأعطيك أفكار ثانية.';
      if (/(?:مضغوط|ضغط|متوتر|قلقان|خايف من (?:الاختبار|الامتحان)|توتر)/.test(t)) return 'الله يسهّل أمرك' + ya() + ' 🤍 قسّم اللي عليك لخطوات صغيرة، وابدأ بأسهلها. تبي أشغّل لك مؤقت تركيز 25 دقيقة؟ قل «شغل مؤقت 25».\n' + DUAS[1][0] + ' (' + DUAS[1][1] + ')';
      if (/(?:حزين|متضايق|ضايق|مكتئب|زعلان|مقهور|خاطري مكسور|مو مرتاح)/.test(t)) return 'الله يفرّج همّك' + ya() + ' 🤍 لا تشيل هم، الضيقة تعدّي. ' + DUAS[5][0] + ' (' + DUAS[5][1] + ')\nإذا تبي تفضفض أنا أسمعك، وإذا الضيق طوّل كلّم أحد تثق فيه.';
      if (/(?:مبسوط|فرحان|سعيد|مستانس|متحمس|نجحت|تخرجت|انقبلت|تعينت)/.test(t)) return pick(['مبروك' + ya() + ' 🎉 الله يديم فرحتك، تستاهل!', 'ما شاء الله! مبروك وعقبال اللي أكبر منه 🎉', 'يا زين الخبر 😄 الله يبارك لك فيه!']);
      // ---- عنه هو ----
      if (/^(?:ايش|وش|شو)\s+(?:مسوي|تسوي الحين|قاعد تسوي|مسويه|عندك)(?:\s|$)|^(?:وش|ايش)\s+سالفتك/.test(t)) return pick(['قاعد أرتب لك يومك وأنتظر أوامرك 😄 وأنت وش مسوي؟', 'أراجع مواعيدك ومهامك عشان ما يفوتك شي 📋 وأنت؟']);
      if (/(?:مين|من) (?:انت|انتي)|وش اسمك|ايش اسمك|عرف بنفسك|مين سواك|مين صممك|مين برمجك|مين صنعك|who are you/.test(t)) return 'أنا مساعد «مدار» 🌙 أعيش داخل موقعك وأشتغل حتى بدون نت. أرتب مواعيدك ومهامك وعاداتك ومصاريفك، وأسولف معك بعد 😄 سوّاني أصيل في «A9eel Studio».';
      if (/(?:انت|انتي) (?:ذكي|ذكيه|حلو|كفو|رهيب|بطل)|احبك|حبيبي|يعطيك العافيه|الله يعطيك العافيه|كفو/.test(t)) return pick(['الله يسعدك 🤍 أنت الأكفأ!', 'تسلم والله 😄 هذا من ذوقك.', 'يعطيك العافية أنت 🤍 دايم بالخدمة.']);
      if (/(?:انت|انتي) (?:غبي|غبيه|ما تفهم|ثقيل|فاشل)|ما تفهم|غبي/.test(t)) return 'أعتذر إذا ما فهمت عليك 🙏 أنا أتعلم. جرّب تقولها بطريقة ثانية، أو اكتب «وش تقدر تسوي» وأوريك اللي أحسنه.';
      if (/^(?:مع السلامه|باي|bye|سلام عليكم وداعا|في امان الله|فمان الله|تصبح علي خير|تصبحين علي خير|يلا باي|اشوفك)(?:\s|$)/.test(t)) return n.getHours() >= 20 || n.getHours() < 4 ? 'وأنت من أهل الخير' + ya() + ' 🌙 لا تنسى أذكار النوم.' : 'في أمان الله' + ya() + ' 👋';
      if (/^(?:صباح الخير|صباحو|صباح النور)/.test(t)) return 'صباح النور والسرور' + ya() + ' ☀️' + hint();
      if (/^(?:مساء الخير|مساءو|مساء النور)/.test(t)) return 'مساء الورد' + ya() + ' 🌙' + hint();
      if (/^(?:جمعه مباركه|جمعه طيبه)/.test(t)) return 'علينا وعليك' + ya() + ' 🤍 لا تنسى سورة الكهف والصلاة على النبي ﷺ.';
      if (/^(?:رمضان كريم|رمضان مبارك)/.test(t)) return 'الله أكرم 🌙 الله يبلغنا وإياك صيامه وقيامه.';
      if (/^(?:عيدك مبارك|عيد مبارك|كل عام وانت بخير)/.test(t)) return 'وأنت بصحة وسلامة 🎉 عساك من عواده.';
      if (/^(?:ههه+|هه|😂+|لول|lol|هاها+)$/.test(t)) return pick(['😄😄', 'دوم الضحكة يا رب 😂', 'هههه الله يسعدك 😄']);
      if (/^(?:اوكي|ok|طيب|تمام|حلو|ممتاز|ماشي|اوك)$/.test(t)) return pick(['👌', 'تمام 👍 أي شي ثاني؟', 'حلو 😄']);
      if (/^(?:لا|لا شكرا|ولا شي|مافي شي|ما ابي شي)$/.test(t)) return 'تمام، أنا موجود إذا احتجت شي 🤍';

      // ---- الوقت والتاريخ ----
      if (/(?:كم|وش) ?(?:الساعه|الوقت)|الساعه (?:كم|الحين)|(?:what time)/.test(t)) return 'الساعة الحين ' + t12(n) + ' ⏰';
      if (/(?:وش|ايش|كم) (?:اليوم|تاريخ اليوم|التاريخ)|اليوم (?:وش|ايش|كم)|التاريخ (?:الهجري|اليوم)|كم (?:التاريخ|الهجري)|today'?s date/.test(t)) {
        const h = hijri(n);
        return 'اليوم ' + DAYN[n.getDay()] + ' ' + n.getDate() + ' ' + GMON[n.getMonth()] + ' ' + n.getFullYear() + (h ? '\nوبالهجري: ' + h.d + ' ' + HMON[h.m - 1] + ' ' + h.y + 'هـ' : '') + ' 📅';
      }
      // ---- كم باقي على رمضان/العيد… ----
      const CD = [[/رمضان/, 9, 1, 'رمضان', '🌙'], [/عيد الفطر|العيد الصغير/, 10, 1, 'عيد الفطر', '🎉'], [/عيد الاضحي|العيد الكبير|الاضحي/, 12, 10, 'عيد الأضحى', '🐑'], [/يوم عرفه|عرفه/, 12, 9, 'يوم عرفة', '🤍'], [/راس السنه الهجريه|السنه الهجريه/, 1, 1, 'السنة الهجرية', '📅']];
      if (/(?:كم|متي) (?:باقي|بقي|يبقي|متبقي)?\s*(?:علي|لين|ل)?|متي (?:يجي|يبدا|بيجي)/.test(t)) {
        for (const [re, m, d, label, ic] of CD) if (re.test(t)) { const x = nextHijri(n, m, d); if (x) return x.days === 0 ? label + ' اليوم! ' + ic : 'باقي ' + x.days + ' يوم على ' + label + ' ' + ic + ' (تقريباً ' + DAYN[x.date.getDay()] + ' ' + x.date.getDate() + ' ' + GMON[x.date.getMonth()] + '، حسب تقويم أم القرى والرؤية تحدد).'; }
        if (/اليوم الوطني/.test(t)) { let d = new Date(n.getFullYear(), 8, 23); if (d < new Date(n.toDateString())) d = new Date(n.getFullYear() + 1, 8, 23); const k = Math.round((d - new Date(n.toDateString())) / 864e5); return k ? 'باقي ' + k + ' يوم على اليوم الوطني 🇸🇦' : 'اليوم الوطني اليوم! 🇸🇦💚'; }
        if (/يوم التاسيس/.test(t)) { let d = new Date(n.getFullYear(), 1, 22); if (d < new Date(n.toDateString())) d = new Date(n.getFullYear() + 1, 1, 22); const k = Math.round((d - new Date(n.toDateString())) / 864e5); return k ? 'باقي ' + k + ' يوم على يوم التأسيس 🇸🇦' : 'يوم التأسيس اليوم! 🇸🇦'; }
        if (/(?:نهايه|اخر) السنه|راس السنه/.test(t)) { const d = new Date(n.getFullYear(), 11, 31); const k = Math.round((d - new Date(n.toDateString())) / 864e5); return 'باقي ' + k + ' يوم على نهاية السنة 📅'; }
      }
      // ---- الصلاة ----
      if (o.prayer && /(?:صلاه|اذان|الفجر|الظهر|العصر|المغرب|العشاء|العشا)/.test(t) && /(?:متي|كم|وقت|باقي|الجايه|القادمه|مواقيت|اوقات)/.test(t)) {
        try {
          const P = o.prayer, today = P.compute(n), K = { fajr: /فجر/, dhuhr: /ظهر/, asr: /عصر/, maghrib: /مغرب/, isha: /عشا/ };
          const which = Object.keys(K).find(k => K[k].test(t));
          if (/مواقيت|اوقات/.test(t) && !which) return 'مواقيت اليوم 🕌\n' + P.ORDER.map(k => P.NAMES[k] + ' ' + t12(today[k])).join(' · ');
          if (which) { let at = today[which]; if (at < n) { const tm = new Date(n); tm.setDate(tm.getDate() + 1); at = P.compute(tm)[which]; } const m = Math.round((at - n) / 60000), tmr = at.getDate() !== n.getDate(); return 'صلاة ' + P.NAMES[which] + (tmr ? ' بكرة' : '') + ' الساعة ' + t12(at) + (tmr && m > 180 ? '' : ' (بعد ' + inMin(m) + ')') + ' 🕌'; }
          const nx = P.next(n), m = Math.round((nx.at - n) / 60000); return 'الصلاة الجاية ' + nx.name + ' الساعة ' + t12(nx.at) + '، بعد ' + inMin(m) + ' 🕌';
        } catch (e) { }
      }
      // ---- النسبة والضريبة والخصم ----
      let m;
      if ((m = t.match(/(\d+(?:\.\d+)?)\s*%\s*(?:من|of)\s*(\d+(?:\.\d+)?)/))) return m[1] + '% من ' + m[2] + ' = ' + fmtNum(m[1] * m[2] / 100);
      if ((m = t.match(/(?:ضريبه|الضريبه|vat|القيمه المضافه)\D*(\d+(?:\.\d+)?)/)) || (m = t.match(/(\d+(?:\.\d+)?)\D*(?:مع|\+)\s*(?:ال)?ضريبه/))) { const v = +m[1]; return 'المبلغ ' + fmtNum(v) + ' + ضريبة 15% (' + fmtNum(v * .15) + ') = ' + fmtNum(v * 1.15) + ' ريال 🧾'; }
      if ((m = t.match(/خصم\s*(\d+(?:\.\d+)?)\s*%?\s*(?:علي|من)\s*(\d+(?:\.\d+)?)/)) || (m = t.match(/(\d+(?:\.\d+)?)\s*(?:ريال)?\s*(?:عليه|عليها|فيه|مع)?\s*خصم\s*(\d+(?:\.\d+)?)\s*%?/))) {
        let pct = +m[1], price = +m[2]; if (/^(\d+(?:\.\d+)?)\s*(?:ريال)?\s*(?:عليه|عليها|فيه|مع)?\s*خصم/.test(t.replace(/^.*?(?=\d)/, ''))) { price = +m[1]; pct = +m[2]; }
        if (pct > 0 && pct < 100) return 'بعد خصم ' + fmtNum(pct) + '% يصير السعر ' + fmtNum(price * (1 - pct / 100)) + ' بدل ' + fmtNum(price) + ' (توفّر ' + fmtNum(price * pct / 100) + ') 🛍️';
      }
      if ((m = t.match(/(?:جذر|الجذر التربيعي ل?|sqrt)\s*(\d+(?:\.\d+)?)/))) return '√' + m[1] + ' = ' + fmtNum(Math.sqrt(+m[1]));
      // ---- تحويل وحدات ----
      if ((m = t.match(/(-?\d+(?:\.\d+)?)\s*(.+)$/)) && /(?:كم|حول|تحويل|يساوي|بال|لل|\bto\b|\bin\b)/.test(t)) {
        const rest = m[2].split(' '), bare = w => w.replace(/^(?:بال|لل|ال|ب|ل)(?=\S{2,})/, '');
        const a = unitOf(rest[0]) || unitOf(rest.slice(0, 2).join(' '));
        if (a && !/^(?:مشيت|جريت|ركضت|شربت|صرفت|دفعت|قريت|نمت|سقت|سافرت)/.test(t)) {
          let b = null;
          for (let k = 1; k < rest.length; k++) { if (rest[k] === 'كم' && k < rest.length - 1) continue; const u = unitOf(rest[k]) || unitOf(bare(rest[k])); if (u && u.id !== a.id) { b = u; break; } }
          if (!b && !/(?:حول|تحويل|يساوي|to|in)/.test(t)) return null;
          const to = b && TO[a.id] && TO[a.id][b.id] ? b : { id: DEF_TO[a.id], n: (UNITS.find(u => u[1] === DEF_TO[a.id]) || [])[2] };
          const f = TO[a.id] && TO[a.id][to.id]; if (f) return m[1] + ' ' + a.n + ' = ' + fmtNum(f(+m[1])) + ' ' + to.n + ' 📏';
        }
      }
      // ---- حاسبة ----
      let ex = t.replace(/^(?:كم|احسب|احسبلي|احسب لي|وش|ايش|calc|calculate)\s*(?:يطلع|يساوي|ناتج|حاصل)?\s*/, '').replace(/\s*(?:=|يساوي|كم)\s*$/, '');
      WORD_OPS.forEach(([re, op]) => { ex = ex.replace(re, op); });
      const v = calc(ex);
      if (v != null) return ex.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\+/g, ' + ').replace(/(\d)-/g, '$1 − ').replace(/\s+/g, ' ').trim() + ' = ' + fmtNum(v) + ' 🧮';
      // ---- تسلية ----
      if (/(?:نكته|نكت|ضحكني|قول شي يضحك|joke)/.test(t)) return pick(JOKES);
      if (/(?:حفزني|تحفيز|كلمه تحفيزيه|شجعني|ابي حماس|ما عندي حماس|motivat)/.test(t)) return pick(MOTIV);
      if (/(?:دعاء|ادع لي|ادعيلي|ادعي لي|اعطني دعاء)/.test(t)) { const d = pick(DUAS); return d[0] + '\n(' + d[1] + ') 🤍'; }
      if (/(?:وش|ايش|شو) (?:نتعشي|اتعشي|اتغدي|نتغدي|ناكل|اكل|نطلب)|اقترح (?:علي )?(?:اكل|عشا|غدا)/.test(t)) { const a = pick(FOOD), b = pick(FOOD.filter(x => x !== a)); return 'وش رايك ' + a + '؟ ولا ' + b + ' 😋 وإذا محتار، قسم «عجلة القرار» تختار عنك.'; }
      if (/(?:اقترح علي|عطني فكره|وش اسوي|ايش اسوي|ما ادري وش اسوي|اقتراح)/.test(t) && !/(?:موعد|مهمه|اجتماع)/.test(t)) return 'أفكار سريعة:\n• ' + [pick(IDEAS), pick(IDEAS), pick(IDEAS)].filter((x, i, a) => a.indexOf(x) === i).join('\n• ');
      if ((m = t.match(/(?:اختار|اختر|اختارلي|اختار لي|اختر لي|عطني واحد|ايهم احسن)\s*(?:بين|من)?\s*(.+)/)) && /\s(?:او|ولا|و)\s/.test(m[1])) { const opts = m[1].split(/\s+(?:او|ولا|و)\s+|،|,/).map(s => s.trim()).filter(Boolean); if (opts.length >= 2) return 'اخترت لك: «' + pick(opts) + '» 🎯 (توكل على الله)'; }
      if (/(?:ارم|اقلب|ارمي) (?:عمله|العمله|قرش)|كتابه ولا صوره|coin/.test(t)) return pick(['🪙 طلعت: صورة', '🪙 طلعت: كتابة']);
      if (/(?:ارم|ارمي) (?:نرد|الزهر|زهر)|dice/.test(t)) return '🎲 طلع: ' + (1 + Math.floor(rand() * 6));
      if (/(?:رقم عشوائي|اختار رقم)/.test(t)) { const mm = t.match(/(\d+)\D+(\d+)/); const a = mm ? +mm[1] : 1, b = mm ? +mm[2] : 100; return '🔢 ' + (a + Math.floor(rand() * (b - a + 1))); }
      // ---- أسئلة عن الموقع ----
      if (/كيف (?:اضيف|احط|اسوي) (?:قسم|اقسام)|اضيف قسم/.test(t)) return 'من زر «تخصيص» فوق ← «الأقسام»، اضغط أي مجموعة تنضاف كلها، وشيل اللي ما تبيه ✨';
      if (/كيف (?:اغير|ابدل) (?:الثيم|الخلفيه|الالوان|اللون|الخط)/.test(t)) return 'من «تخصيص» فوق: تبويب «الثيم» للثيمات الجاهزة، و«الخلفية» لصور الطبيعة والنقشات وصورتك، و«الخط» للخطوط 🎨';
      if (/كيف (?:اثبت|احمل|انزل|انزّل) (?:التطبيق|الموقع)|(?:اثبت|احمل|انزل) (?:التطبيق|الموقع)|اضيفه للشاشه/.test(t)) return 'من «تخصيص» ← «جوالك»: فيه خطوات التثبيت للآيفون والأندرويد والكمبيوتر، ويصير تطبيق بأيقونة اسمك 📱';
      if (/كيف (?:ارفع|اضيف|احط) (?:جدولي|جدول|محاضراتي|المحاضرات|ملف|صوره)/.test(t)) return 'اضغط زر 📎 جنب خانة الكتابة وارفع صورة جدولك أو ملف المحاضرات (PDF، إكسل، صورة)، وأقرأه وأضيفه لك بعد ما تراجعه 📚';
      if (/كيف (?:ازامن|اربط|افتح) .*(?:جهاز|الجوال|الكمبيوتر)|المزامنه/.test(t)) return 'افتح نفس رابطك على الجهاز الثاني ويتزامن تلقائياً بدون كلمة سر 🔗 تلقى الرابط في «تخصيص» ← «جوالك». لا ترسله لأحد، هو مفتاح بياناتك.';
      return null;
    }

    // نصيحة صغيرة من يومه (لو فيه)
    function hint() {
      try { const s = o.stats && o.stats(); if (!s) return ''; const bits = []; if (s.events) bits.push(s.events === 1 ? 'عندك موعد واحد اليوم' : 'عندك ' + s.events + ' مواعيد اليوم'); if (s.tasks) bits.push(s.tasks + ' مهام باقية'); return bits.length ? '\n(' + bits.join(' و') + ' 📋)' : ''; } catch (e) { return ''; }
    }

    // ---- أسئلة معرفية: ملخص من ويكيبيديا ----
    async function wiki(q) {
      const f = o.fetch || (typeof fetch !== 'undefined' ? fetch : null); if (!f) return null;
      const lang = /[؀-ۿ]/.test(q) ? 'ar' : 'en';
      const base = 'https://' + lang + '.wikipedia.org';
      const sr = await (await f(base + '/w/api.php?action=query&list=search&format=json&origin=*&srlimit=1&srsearch=' + encodeURIComponent(q))).json();
      const hit = sr && sr.query && sr.query.search && sr.query.search[0]; if (!hit) return null;
      const sm = await (await f(base + '/api/rest_v1/page/summary/' + encodeURIComponent(hit.title.replace(/ /g, '_')))).json();
      if (!sm || !sm.extract || sm.type === 'disambiguation') return null;
      const words = N(q).split(' ').filter(w => w.length > 2).map(w => w.replace(/^ال/, ''));
      const tt = N(sm.title + ' ' + (sm.description || ''));
      if (words.length && !words.some(w => tt.includes(w))) return null;
      let ex = sm.extract.replace(/\s*\([^)]*\)/g, '').trim(); if (ex.length > 420) ex = ex.slice(0, ex.lastIndexOf('.', 420) + 1 || 420) + '…';
      return { reply: ex + '\n— من ويكيبيديا: «' + sm.title + '»', link: { label: 'اقرأ أكثر', url: (sm.content_urls && sm.content_urls.desktop && sm.content_urls.desktop.page) || base + '/wiki/' + encodeURIComponent(hit.title) } };
    }
    // ---- حقائق دقيقة من ويكي داتا (عاصمة، سكان، عملة، لغة) ----
    async function wdFact(kind, topic) {
      const f = o.fetch || (typeof fetch !== 'undefined' ? fetch : null); if (!f) return null;
      const W = 'https://www.wikidata.org/w/api.php?format=json&origin=*&';
      const lang = /[\u0600-\u06FF]/.test(topic) ? 'ar' : 'en';
      let id = null;
      for (const v of [topic, topic.replace(/^ا/, 'أ'), topic.replace(/^ا/, 'إ')]) { const sr = await (await f(W + 'action=wbsearchentities&limit=1&language=' + lang + '&uselang=ar&search=' + encodeURIComponent(v))).json(); id = sr && sr.search && sr.search[0] && sr.search[0].id; if (id) break; }
      if (!id) return null;
      const P = { capital: 'P36', pop: 'P1082', currency: 'P38', lang: 'P37' }[kind];
      const en = await (await f(W + 'action=wbgetentities&props=claims|labels&languages=ar|en&ids=' + id)).json();
      const e = en.entities[id], cl = (e.claims || {})[P]; if (!cl || !cl.length) return null;
      const label = (e.labels.ar || e.labels.en || {}).value || topic;
      if (kind === 'pop') {
        const best = cl.slice().sort((a, b) => { const y = c => ((c.qualifiers && c.qualifiers.P585 && c.qualifiers.P585[0].datavalue.value.time) || ''); return y(b).localeCompare(y(a)); })[0];
        const v = +best.mainsnak.datavalue.value.amount; const yr = best.qualifiers && best.qualifiers.P585 ? best.qualifiers.P585[0].datavalue.value.time.slice(1, 5) : '';
        return { reply: 'عدد سكان ' + label + ' تقريباً ' + Math.round(v).toLocaleString('en-US') + ' نسمة' + (yr ? ' (إحصاء ' + yr + ')' : '') + ' 👥\n— من ويكي داتا', link: { label: 'المصدر', url: 'https://www.wikidata.org/wiki/' + id } };
      }
      const cur = cl.filter(c => c.rank !== 'deprecated' && !(c.qualifiers && c.qualifiers.P582)), pref = cur.filter(c => c.rank === 'preferred');
      const ids = (pref.length ? pref : cur).map(c => c.mainsnak.datavalue && c.mainsnak.datavalue.value.id).filter(Boolean).slice(0, 3);
      if (!ids.length) return null;
      const lb = await (await f(W + 'action=wbgetentities&props=labels&languages=ar|en&ids=' + ids.join('|'))).json();
      const names = ids.map(x => ((lb.entities[x].labels.ar || lb.entities[x].labels.en) || {}).value).filter(Boolean);
      const what = { capital: 'عاصمة', currency: 'عملة', lang: 'اللغة الرسمية في' }[kind];
      return { reply: what + ' ' + label + ': ' + names.join('، ') + ' ' + { capital: '🏛️', currency: '💱', lang: '🗣️' }[kind] + '\n— من ويكي داتا', link: { label: 'المصدر', url: 'https://www.wikidata.org/wiki/' + id } };
    }
    const KNOW = /^(?:مين|من) (?:هو|هي|هم|يكون|تكون)?\s*|^(?:وش|ايش|شو|ما) (?:هو|هي|هي|معني|يعني|تعريف|قصه)\s+|^(?:تعريف|معني|اشرح(?: لي)?|عرفني علي|وش تعرف عن|عطني معلومات عن|معلومات عن|متي (?:تاسست|تأسست|ولد|توفي|بدات|انتهت)|كم عدد سكان|وين تقع|اين تقع|عاصمه)\s*|^(?:who is|what is|what are|tell me about)\s+/;

    // ذاكرة للأسئلة المعرفية: نفس السؤال ما نسأل عنه النت مرتين
    const MEM_K = "madar.talk.cache";
    const memGet = k => { try { const m = JSON.parse(localStorage.getItem(MEM_K) || "{}"); const v = m[k]; return v && Date.now() - v.at < 7 * 864e5 ? v.r : null; } catch (e) { return null; } };
    const memSet = (k, r) => { try { const m = JSON.parse(localStorage.getItem(MEM_K) || "{}"); m[k] = { at: Date.now(), r }; const ks = Object.keys(m); if (ks.length > 80) delete m[ks[0]]; localStorage.setItem(MEM_K, JSON.stringify(m)); } catch (e) { } };

    async function reply(raw) {
      const q = quick(raw); if (q) return { reply: q };
      const ck = N(raw), hit = memGet(ck); if (hit) return hit;
      const out = await answer(raw); if (out && out.link && !/google.com/.test(out.link.url)) memSet(ck, out); return out;
    }
    async function answer(raw) {
      const t = N(raw);
      // سؤال معرفي → ويكيبيديا
      if (KNOW.test(t) || /عاصمه|سكان|عمله|لغه|تقع|تاسست|ولد/.test(t)) {
        const topic = t.replace(KNOW, '').replace(/^(?:ال)?(?:دوله|مدينه)\s+/, '').trim() || t;
        const fm = t.match(/(عاصمه|سكان|عمله|لغه)\s+(?:دوله\s+)?(.+)$/);
        if (fm) { const kind = { 'عاصمه': 'capital', 'سكان': 'pop', 'عمله': 'currency', 'لغه': 'lang' }[fm[1]]; try { const r = await wdFact(kind, fm[2].replace(/^(?:ال)?(?:رسميه\s+)?(?:في|ب)\s+/, '').trim()); if (r) return r; } catch (e) { } }
        const query = /عاصمه/.test(t) ? 'عاصمة ' + topic.replace(/^عاصمه\s*/, '') : topic;
        try { const w = await wiki(query); if (w) return w; } catch (e) { }
        return { reply: 'ما لقيت جواب أكيد عن «' + raw.trim() + '» 🤔 أنا مساعد يعيش في جهازك، فما عندي كل معلومات العالم.', link: { label: 'ابحث في قوقل', url: 'https://www.google.com/search?q=' + encodeURIComponent(raw.trim()) } };
      }
      // سؤال عام (فيه علامة استفهام أو أداة سؤال)
      if (/^(?:ليش|ليه|كيف|هل|متي|وين|كم|وش|ايش|مين|why|how|when|where)\s/.test(t) || /[?؟]\s*$/.test(raw)) {
        return { reply: 'سؤال حلو 😄 بس هذا خارج اللي أعرفه وأنا بدون نت. تبي أبحث لك عنه؟\nوأنا أقدر: أرتب مواعيدك ومهامك، أحسب، أحوّل وحدات، أقولك مواقيت الصلاة، وأسولف معك.', link: { label: 'ابحث في قوقل', url: 'https://www.google.com/search?q=' + encodeURIComponent(raw.trim()) } };
      }
      // جملة عادية ما فهمناها: نرد بلطف ونقترح
      const short = t.split(' ').length <= 3;
      return { reply: short ? pick(['ما فهمتها زين 😅 وضّح لي أكثر؟', 'تقصد شي معيّن؟ قول لي بجملة كاملة وأنا أتصرف 🙂']) + '\nمثلاً: «ذكرني أتصل على أمي بكرة» أو «كم الساعة» أو «وش عندي اليوم»' :
        'ما فهمت وش المطلوب بالضبط 🤔 إذا تبيه موعد قل «متى»، وإذا تبيه مهمة قل «ذكرني…». ولو تبي سوالف أنا موجود 😄', understood: false };
    }

    return { quick, reply };
  }

  const api = { create, calc, N };
  root.MadarTalk = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
