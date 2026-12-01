/* ============ أقسام دينية ============ */
(function () {
  const { esc, NUM, today, days, hijri, vibrate, sod } = MW.util;
  const I = window.MWI;
  const AMBER = 'var(--amber)', SAND = 'var(--sand)', GOLD = 'var(--c-match)';

  // ---------- عداد التسبيح ----------
  const DHIKR = [['سبحان الله', 33], ['الحمد لله', 33], ['الله أكبر', 34]];
  const TBP = [['سبحان الله', 33], ['الحمد لله', 33], ['الله أكبر', 34], ['لا إله إلا الله', 100], ['أستغفر الله', 100], ['سبحان الله وبحمده', 100], ['لا حول ولا قوة إلا بالله', 33], ['اللهم صل وسلم على نبينا محمد', 10]];
  MW.register('tasbeeh', {
    cat: 'deen', name: 'عداد التسبيح', icon: 'beads', hue: AMBER, hint: 'اضغط وسبّح، ويهتز كل 33', title: 'التسبيح',
    init: w => { w.n = 0; w.mode = 'seq'; w.day = today(); w.total = 0; },
    render: w => {
      if (w.day !== today()) { (w.hist = w.hist || {})[w.day] = w.total || 0; w.day = today(); w.total = 0; }
      const seq = w.mode === 'seq';
      let label = 'سبحان الله وبحمده', goal = 100, inCycle = w.n;
      if (seq) { let k = w.n % 100, i = 0; while (i < 2 && k >= DHIKR[i][1]) { k -= DHIKR[i][1]; i++; } label = DHIKR[i][0]; goal = DHIKR[i][1]; inCycle = k; }
      else { goal = w.goal || 33; inCycle = w.n % goal; label = w.free || 'أستغفر الله'; if (w.n && w.n % goal === 0) inCycle = goal; }
      const R = 46, beads = 33, lit = Math.round(inCycle / goal * beads);
      let svg = '<svg viewBox="0 0 120 120" class="tb-ring" aria-hidden="true">';
      for (let i = 0; i < beads; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / beads; svg += '<circle cx="' + (60 + R * Math.cos(a)).toFixed(1) + '" cy="' + (60 + R * Math.sin(a)).toFixed(1) + '" r="3.4" class="' + (i < lit ? 'on' : '') + '"/>'; }
      svg += '</svg>';
      return {
        meta: 'اليوم ' + NUM(w.total),
        html: '<button type="button" class="tb-orb" data-a="tap" aria-label="سبّح">' + svg + '<span class="tb-n">' + NUM(inCycle) + '</span><span class="tb-l">' + esc(label) + '</span></button>' +
          '<div class="w-row sp"><div class="w-seg"><button type="button" data-a="mode" data-v="seq" class="' + (seq ? 'on' : '') + '">بعد الصلاة</button><button type="button" data-a="mode" data-v="free" class="' + (!seq ? 'on' : '') + '">حر</button></div>' +
          '<button type="button" class="wb ic" data-a="reset" aria-label="من جديد">' + I('reset') + '</button></div>' +
          (!seq ? '<div class="tb-pre">' + TBP.concat((w.mine || []).map(t => [t, 33])).map(([t, g]) => '<button type="button" data-a="pick" data-v="' + esc(t) + '" data-g="' + g + '" class="' + ((w.free || 'أستغفر الله') === t ? 'on' : '') + '">' + esc(t) + ' <small>' + g + '</small></button>').join('') + '<button type="button" data-a="mine" class="tb-add">+ ذكر</button></div>' : '') +
          (() => { const H = Object.assign({}, w.hist || {}, { [today()]: w.total || 0 }), wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = MW.util.ymd(d); return { n: H[k] || 0, l: 'حنثرخجس'[d.getDay()], t: i === 6 }; }), mx = Math.max(100, ...wk.map(x => x.n));
            return '<div class="tb-wk">' + wk.map(x => '<div class="' + (x.t ? 'now' : '') + '" title="' + x.n + '"><i style="--h:' + Math.round(x.n / mx * 100) + '"></i><small>' + x.l + '</small></div>').join('') + '</div>'; })()
      };
    },
    act: {
      tap: w => { w.n++; w.total = (w.total || 0) + 1; const g = w.goal || 33, done = w.mode === 'seq' ? [33, 66, 100].includes(w.n % 100 || 100) : w.n % g === 0; vibrate(done ? [60, 40, 60] : 12); if (done && w.mode !== 'seq') MW.util.toast('أتممت ' + g + ' ✓ ' + (w.free || 'أستغفر الله')); },
      pick: (w, el) => { w.free = el.dataset.v; w.goal = +el.dataset.g || 33; w.n = 0; },
      mine: w => { const t = (prompt('اكتب الذكر:') || '').trim(); if (!t) return false; (w.mine = w.mine || []).push(t.slice(0, 60)); w.free = t.slice(0, 60); w.goal = 33; w.n = 0; },
      mode: (w, el) => { w.mode = el.dataset.v; w.n = 0; },
      reset: w => { w.n = 0; }
    }
  });

  // ---------- ورد القرآن ----------
  const PAGES = 604;
  MW.register('wird', {
    cat: 'deen', name: 'ورد القرآن اليومي', icon: 'book', hue: GOLD, hint: 'خطة ختمة: يقول لك وش تقرأ اليوم', title: 'وردي',
    init: w => { w.days = 30; w.start = today(); w.done = {}; },
    render: w => {
      const ppd = Math.ceil(PAGES / w.days), idx = Math.max(0, days(w.start, new Date()));
      const from = Math.min(PAGES, idx * ppd + 1), to = Math.min(PAGES, from + ppd - 1);
      const readDays = Object.keys(w.done || {}).length, pct = Math.min(100, Math.round(readDays * ppd / PAGES * 100));
      const finished = idx * ppd >= PAGES, doneToday = !!(w.done || {})[today()];
      let streak = 0; for (let d = new Date(); (w.done || {})[MW.util.ymd(d)]; d.setDate(d.getDate() - 1)) streak++;
      return {
        meta: NUM(pct) + '% من الختمة',
        html: finished ? '<div class="w-big">ختمت 🤍</div><button type="button" class="wb pri" data-a="again">ختمة جديدة</button>' :
          '<div class="w-row sp"><div><div class="w-sub">ورد اليوم</div><div class="w-big" style="font-size:30px">' + NUM(from) + '<small>إلى ' + NUM(to) + '</small></div></div>' +
          '<a class="wb" href="https://quran.com/page/' + from + '" target="_blank" rel="noopener">' + I('book') + 'افتح المصحف</a></div>' +
          MW.util.bar(readDays * ppd, PAGES) + '<div class="w-src">صفحات مصحف المدينة النبوية (مجمع الملك فهد) · 604 صفحة</div>' +
          '<div class="w-row sp"><button type="button" class="wb' + (doneToday ? '' : ' pri') + '" data-a="read" aria-pressed="' + doneToday + '">' + I('check') + (doneToday ? 'قرأت ورد اليوم' : 'قرأته') + '</button><span class="w-sub">' + (streak > 1 ? NUM(streak) + ' أيام متتالية' : 'ختمة في ' + NUM(w.days) + ' يوم') + '</span></div>' +
          '<div class="w-seg">' + [[30, 'شهر'], [60, 'شهرين'], [120, '4 شهور']].map(([d, n]) => '<button type="button" data-a="plan" data-v="' + d + '" class="' + (w.days === d ? 'on' : '') + '">' + n + '</button>').join('') + '</div>'
      };
    },
    act: {
      read: w => { w.done = w.done || {}; if (w.done[today()]) delete w.done[today()]; else { w.done[today()] = 1; vibrate(30); } },
      plan: (w, el) => { w.days = +el.dataset.v; },
      again: w => { w.start = today(); w.done = {}; }
    }
  });

  // ---------- الأذكار حسب الوقت ----------
  const AZ = {
    am: [['آية الكرسي', 1], ['الإخلاص والمعوذتين', 3], ['أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له', 1], ['اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور', 1], ['سيد الاستغفار: اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك…', 1], ['بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم', 3], ['رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد ﷺ نبيًا', 3], ['حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم', 7], ['سبحان الله وبحمده', 100]],
    pm: [['آية الكرسي', 1], ['الإخلاص والمعوذتين', 3], ['أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له', 1], ['اللهم بك أمسينا وبك أصبحنا وبك نحيا وبك نموت وإليك المصير', 1], ['سيد الاستغفار: اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك…', 1], ['بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم', 3], ['أعوذ بكلمات الله التامات من شر ما خلق', 3], ['حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم', 7], ['سبحان الله وبحمده', 100]],
    sleep: [['آية الكرسي', 1], ['الإخلاص والمعوذتين', 3], ['آخر آيتين من سورة البقرة', 1], ['باسمك ربي وضعت جنبي وبك أرفعه', 1], ['سبحان الله', 33], ['الحمد لله', 33], ['الله أكبر', 34]]
  };
  function azKind() {
    const now = new Date(), h = now.getHours();
    let asr = 15.5; try { const p = Prayer.compute(now); asr = p.asr.getHours() + p.asr.getMinutes() / 60; } catch (e) { }
    const t = h + now.getMinutes() / 60;
    if (t >= 22 || t < 3) return 'sleep';
    return t >= asr ? 'pm' : 'am';
  }
  MW.register('azkar', {
    cat: 'deen', name: 'الأذكار حسب الوقت', icon: 'sunrise', hue: SAND, hint: 'الصباح والمساء والنوم، تتبدل لحالها', title: 'الأذكار',
    init: w => { w.c = {}; }, tick: 60,
    render: w => {
      const k = w.kind || azKind(), key = today() + ':' + k, c = (w.c && w.c[key]) || {}, list = AZ[k];
      const done = list.filter((x, i) => (c[i] || 0) >= x[1]).length;
      return {
        meta: NUM(done) + '/' + NUM(list.length),
        html: '<div class="w-seg">' + [['am', 'الصباح'], ['pm', 'المساء'], ['sleep', 'النوم']].map(([v, n]) => '<button type="button" data-a="kind" data-v="' + v + '" class="' + (k === v ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
          '<ul class="w-list az">' + list.map((x, i) => { const n = c[i] || 0, ok = n >= x[1]; return '<li class="' + (ok ? 'done' : '') + '"><button type="button" class="az-t" data-a="tap" data-i="' + i + '"><span>' + esc(x[0]) + '</span><b>' + (ok ? I('check') : NUM(x[1] - n)) + '</b></button></li>'; }).join('') + '</ul>' +
          (done === list.length ? '<div class="w-sub" style="color:var(--wc)">تقبّل الله 🤍</div>' : '') + '<div class="w-src">المصدر: حصن المسلم · <a href="https://dorar.net/adkar" target="_blank" rel="noopener">تحقق من الدرر السنية</a></div>'
      };
    },
    act: {
      tap: (w, el) => { const k = w.kind || azKind(), key = today() + ':' + k; w.c = w.c || {}; const c = w.c[key] = w.c[key] || {}; const i = +el.dataset.i; const max = AZ[k][i][1]; c[i] = Math.min(max, (c[i] || 0) + 1); vibrate(c[i] === max ? 40 : 8); for (const kk of Object.keys(w.c)) if (!kk.startsWith(today())) delete w.c[kk]; },
      kind: (w, el) => { w.kind = el.dataset.v === azKind() ? null : el.dataset.v; }
    }
  });

  // ---------- سورة الكهف ----------
  MW.register('kahf', {
    cat: 'deen', name: 'سورة الكهف', icon: 'cave', hue: GOLD, hint: 'تذكير يوم الجمعة وزر يفتحها', title: 'سورة الكهف', init: w => { w.read = {}; },
    render: w => {
      const d = new Date(), fri = d.getDay() === 5, left = (5 - d.getDay() + 7) % 7, done = (w.read || {})[today()];
      return {
        meta: '',
        html: fri ? '<div class="w-big" style="font-size:26px">اليوم الجمعة</div><div class="w-sub">«من قرأ سورة الكهف يوم الجمعة أضاء له من النور ما بين الجمعتين»</div>' +
          '<div class="w-row"><a class="wb pri" href="https://quran.com/18" target="_blank" rel="noopener">' + I('book') + 'اقرأها الحين</a><button type="button" class="wb" data-a="done" aria-pressed="' + !!done + '">' + I('check') + (done ? 'قرأتها' : 'خلصتها') + '</button></div>'
          : '<div class="w-big">' + NUM(left) + '<small>' + (left === 1 ? 'يوم على الجمعة' : 'أيام على الجمعة') + '</small></div><div class="w-sub">بذكرك يوم الجمعة إن شاء الله</div>'
      };
    },
    act: { done: w => { w.read = w.read || {}; w.read[today()] = !w.read[today()]; } }
  });

  // ---------- أيام الصيام ----------
  const HM = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  function nextFasts() {
    const out = [], d0 = sod(new Date());
    let ramadan = null;
    for (let i = 0; i < 400 && (out.length < 4 || !ramadan); i++) {
      const d = new Date(d0); d.setDate(d0.getDate() + i);
      const h = hijri(d); if (!h) break;
      if (h.m === 9 && h.d === 1 && !ramadan) ramadan = { d, i };
      if (out.length >= 4) continue;
      let why = null;
      if (h.m === 9) why = 'رمضان';
      else if (h.m === 12 && h.d === 9) why = 'يوم عرفة';
      else if (h.m === 1 && (h.d === 9 || h.d === 10)) why = h.d === 10 ? 'عاشوراء' : 'تاسوعاء';
      else if (h.m === 10 && h.d === 1) why = null;
      else if (h.m === 12 && h.d === 10) why = null;
      else if ([13, 14, 15].includes(h.d)) why = 'الأيام البيض';
      else if (d.getDay() === 1 || d.getDay() === 4) why = d.getDay() === 1 ? 'الاثنين' : 'الخميس';
      if (why) out.push({ d, i, why, h });
    }
    return { list: out, ramadan };
  }
  MW.register('fasting', {
    cat: 'deen', name: 'أيام الصيام', icon: 'crescent', hue: AMBER, hint: 'الاثنين والخميس والبيض وعداد رمضان', title: 'الصيام',
    render: () => {
      const { list, ramadan } = nextFasts();
      return {
        meta: ramadan ? 'رمضان بعد ' + NUM(ramadan.i) + ' يوم' : '',
        html: '<ul class="w-list fast">' + list.map(x => '<li><span><b>' + x.why + '</b>' + (x.i === 0 ? ' · اليوم' : x.i === 1 ? ' · بكرة' : /الاثنين|الخميس/.test(x.why) ? '' : ' · ' + ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][x.d.getDay()]) + ' <span class="w-sub">' + x.d.getDate() + '/' + (x.d.getMonth() + 1) + '</span></span><small>' + NUM(x.h.d) + ' ' + HM[x.h.m - 1] + '</small></li>').join('') + '</ul>' +
          '<div class="w-src">حسب تقويم أم القرى الرسمي. بداية رمضان والأعياد تعتمد على إعلان رؤية الهلال.</div>' + (ramadan ? '<div class="w-row sp fast-r"><span>' + I('crescent') + 'رمضان</span><div class="w-big" style="font-size:30px">' + NUM(ramadan.i) + '<small>يوم</small></div></div>' : '')
      };
    }
  });

  // ---------- القبلة ----------
  const KAABA = [21.4225, 39.8262];
  const bearing = (lat, lng) => { const r = Math.PI / 180, f1 = lat * r, f2 = KAABA[0] * r, dl = (KAABA[1] - lng) * r; const y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl); return (Math.atan2(y, x) / r + 360) % 360; };
  let heading = null, listening = false;
  function onOrient(e) { const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (h != null) { heading = h; document.querySelectorAll('.qb-dial').forEach(el => el.style.setProperty('--hd', (-h) + 'deg')); } }
  MW.register('qibla', {
    cat: 'deen', name: 'اتجاه القبلة', icon: 'compass', hue: GOLD, hint: 'بوصلة من جوالك', title: 'القبلة',
    render: w => {
      const b = w.lat != null ? bearing(w.lat, w.lng) : null;
      const near = w.lat != null && Math.abs(w.lat - KAABA[0]) < .02 && Math.abs(w.lng - KAABA[1]) < .02;
      return {
        meta: b != null ? NUM(Math.round(b)) + '°' : '',
        html: '<div class="qb"><div class="qb-dial" style="--qb:' + (b || 0) + 'deg;--hd:' + (heading != null ? -heading : 0) + 'deg"><span class="qb-n">ش</span><span class="qb-k">' + I('spark') + '</span><i class="qb-needle"></i></div>' +
          '<div class="w-sub">' + (near ? 'أنت في الحرم 🤍' : b == null ? 'نحتاج موقعك عشان نحسب الاتجاه' : heading == null ? 'الاتجاه ' + NUM(Math.round(b)) + '° من الشمال. على الجوال فعّل البوصلة.' : 'لف الجوال لين النجمة تكون فوق') + '</div>' +
          '<button type="button" class="wb" data-a="loc">' + I('compass') + (b == null ? 'حدد موقعي' : 'فعّل البوصلة') + '</button></div>'
      };
    },
    act: {
      loc: (w, el, ctx) => {
        const go = () => { if (!listening) { listening = true; addEventListener('deviceorientationabsolute', onOrient, true); addEventListener('deviceorientation', onOrient, true); } };
        if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then(s => { if (s === 'granted') go(); }).catch(() => { }); else go();
        if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { w.lat = +p.coords.latitude.toFixed(4); w.lng = +p.coords.longitude.toFixed(4); ctx.save(); ctx.rerender(); }, () => MW.util.toast('ما قدرت أعرف موقعك'), { timeout: 10000 });
        return false;
      }
    }
  });

  // ---------- دعاء اليوم (من مصادر رسمية) ----------
  // آيات القرآن: النص الرسمي من مصحف المدينة (Quran.com API — رسم عثماني)، ويتخزن بعد أول مرة.
  // أدعية السنة: مع رابط للتحقق من الدرر السنية.
  const DUA = [
    { k: '2:201', s: 'البقرة' }, { k: '20:25-26', s: 'طه' }, { k: '3:8', s: 'آل عمران' }, { k: '14:40', s: 'إبراهيم' }, { k: '25:74', s: 'الفرقان' },
    { k: '14:41', s: 'إبراهيم' }, { k: '21:87', s: 'الأنبياء' }, { k: '28:24', s: 'القصص' }, { k: '18:10', s: 'الكهف' }, { k: '17:24', s: 'الإسراء' }, { k: '2:127', s: 'البقرة' }, { k: '2:286', s: 'البقرة' },
    { t: 'اللهم إني أسألك العفو والعافية في الدنيا والآخرة', s: 'سنن أبي داود وابن ماجه' },
    { t: 'يا مقلب القلوب ثبت قلبي على دينك', s: 'سنن الترمذي' },
    { t: 'اللهم أعني على ذكرك وشكرك وحسن عبادتك', s: 'سنن أبي داود والنسائي' },
    { t: 'اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل', s: 'صحيح البخاري' },
    { t: 'اللهم إني أسألك الهدى والتقى والعفاف والغنى', s: 'صحيح مسلم' },
    { t: 'اللهم إني أسألك علمًا نافعًا، ورزقًا طيبًا، وعملًا متقبلًا', s: 'سنن ابن ماجه' }
  ];
  const qcache = (() => { try { return JSON.parse(localStorage.getItem('mw.quran')) || {}; } catch (e) { return {}; } })(), qfly = {};
  function verse(key, cb) {
    if (qcache[key]) return qcache[key];
    if (qfly[key]) return null; qfly[key] = 1;
    const [ch, rng] = key.split(':'), [a, b] = rng.split('-').map(Number), keys = []; for (let v = a; v <= (b || a); v++) keys.push(ch + ':' + v);
    Promise.all(keys.map(k => fetch('https://api.quran.com/api/v4/quran/verses/uthmani?verse_key=' + k).then(r => r.json()).then(j => j.verses[0].text_uthmani)))
      .then(t => { qcache[key] = t.join(' ۝ '); try { localStorage.setItem('mw.quran', JSON.stringify(qcache)); } catch (e) { } cb && cb(); })
      .catch(() => { qfly[key] = 0; });
    return null;
  }
  MW.register('dua', {
    cat: 'deen', name: 'دعاء اليوم', icon: 'hands', hue: SAND, hint: 'من القرآن (نص مصحف المدينة) والسنة الصحيحة', title: 'دعاء اليوم',
    render: (w, ctx) => {
      const n = Math.floor((sod(new Date()) - new Date(2026, 0, 1)) / 864e5) + (w.shift || 0), d = DUA[((n % DUA.length) + DUA.length) % DUA.length];
      if (d.k) {
        const txt = verse(d.k, () => ctx.rerender()), [ch, v] = d.k.split(':');
        return { meta: '', html: (txt ? '<blockquote class="dua quran">' + esc(txt) + '</blockquote>' : '<div class="w-empty">' + (navigator.onLine ? 'أجيب الآية من المصحف…' : 'يحتاج نت أول مرة') + '</div>') +
          '<div class="w-row sp"><span class="w-sub">سورة ' + d.s + ' · آية ' + NUM(v) + '</span><span class="w-row"><a class="wb" href="https://quran.com/' + ch + '/' + v.split('-')[0] + '" target="_blank" rel="noopener">المصدر</a><button type="button" class="wb ic" data-a="next" aria-label="دعاء ثاني">' + I('repeat') + '</button></span></div>' };
      }
      return { meta: '', html: '<blockquote class="dua">' + esc(d.t) + '</blockquote><div class="w-row sp"><span class="w-sub">' + d.s + '</span><span class="w-row"><a class="wb" href="https://dorar.net/hadith/search?q=' + encodeURIComponent(d.t.split('،')[0]) + '" target="_blank" rel="noopener">تحقق</a><button type="button" class="wb ic" data-a="next" aria-label="دعاء ثاني">' + I('repeat') + '</button></span></div>' };
    },
    act: { next: w => { w.shift = (w.shift || 0) + 1; } }
  });
})();
