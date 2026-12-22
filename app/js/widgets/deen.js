/* ============ أقسام دينية ============ */
(function () {
  const { esc, NUM, today, days, hijri, vibrate, sod } = MW.util;
  const I = window.MWI;
  const AMBER = 'var(--amber)', SAND = 'var(--sand)', GOLD = 'var(--c-match)';

  // ---------- عداد التسبيح ----------
  const DHIKR = [['سبحان الله', 33], ['الحمد لله', 33], ['الله أكبر', 34]];
  const TBP = [['سبحان الله', 33], ['الحمد لله', 33], ['الله أكبر', 34], ['لا إله إلا الله', 100], ['أستغفر الله', 100], ['سبحان الله وبحمده', 100], ['لا حول ولا قوة إلا بالله', 33], ['اللهم صل وسلم على نبينا محمد', 10]];
  const tbDay = w => { if (w.day === today()) return; const H = w.hist = w.hist || {}; if (w.day) H[w.day] = w.total || 0; w.day = today(); w.total = 0; const old = MW.util.ymd(new Date(Date.now() - 60 * 864e5)); for (const k of Object.keys(H)) if (k < old) delete H[k]; };
  MW.register('tasbeeh', {
    cat: 'deen', name: 'عداد التسبيح', icon: 'beads', hue: AMBER, hint: 'اضغط وسبّح، ويهتز كل 33', title: 'التسبيح',
    init: w => { w.n = 0; w.mode = 'seq'; w.day = today(); w.total = 0; },
    render: w => {
      tbDay(w);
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
      tap: w => { tbDay(w); w.n++; w.total = (w.total || 0) + 1; const g = w.goal || 33, done = w.mode === 'seq' ? [33, 66, 100].includes(w.n % 100 || 100) : w.n % g === 0; vibrate(done ? [60, 40, 60] : 12); if (done && w.mode !== 'seq') MW.util.toast('أتممت ' + g + ' ✓ ' + (w.free || 'أستغفر الله')); },
      pick: (w, el) => { w.free = el.dataset.v; w.goal = +el.dataset.g || 33; w.n = 0; },
      mine: w => { const t = (prompt('اكتب الذكر:') || '').trim(); if (!t) return false; w.mine = w.mine || []; if (!w.mine.includes(t.slice(0, 60)) && !TBP.some(x => x[0] === t)) w.mine.push(t.slice(0, 60)); w.free = t.slice(0, 60); w.goal = 33; w.n = 0; },
      mode: (w, el) => { w.mode = el.dataset.v; w.n = 0; },
      reset: w => { w.n = 0; }
    }
  });

  // ---------- ورد القرآن ----------
  const PAGES = 604;
  // بداية كل جزء في مصحف المدينة
  const JUZ = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582, 605];
  const juzOf = p => { let j = 0; while (j < 29 && p >= JUZ[j + 1]) j++; return j + 1; };
  const plusDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return MW.util.ymd(x); };
  const pgs = n => n === 1 ? 'صفحة' : n === 2 ? 'صفحتين' : n + (n <= 10 ? ' صفحات' : ' صفحة');
  // الخطة تنحسب من اللي باقي فعلاً: لو فاته يوم يتوزع على الأيام الباقية
  function wirdPlan(w) {
    const ppd = Math.ceil(PAGES / (w.days || 30)), T = today();
    if (w.pg == null) { // من النسخة القديمة (كانت تحسب أيام مو صفحات)
      const ds = Object.keys(w.done || {}).sort(); w.log = {}; w.pg = 0;
      ds.forEach(k => { const n = Math.min(ppd, PAGES - w.pg); if (n > 0) { w.log[k] = n; w.pg += n; } });
      w.end = plusDays(w.start || T, (w.days || 30) - 1);
    }
    w.log = w.log || {};
    const read = w.log[T] || 0, base = Math.max(0, w.pg - read);
    if (!w.end || w.end < T) w.end = plusDays(T, Math.max(0, Math.ceil((PAGES - base) / ppd) - 1));
    const left = Math.max(1, days(T, w.end + 'T12:00') + 1), need = Math.ceil((PAGES - base) / left);
    return { ppd, read, base, left, need, to: Math.min(PAGES, base + need) };
  }
  MW.register('wird', {
    today: w => { const p = wirdPlan(w); return w.pg >= PAGES || p.read >= p.need ? [] : [{ t: 'ورد القرآن', s: 'من صفحة ' + (w.pg + 1) + ' إلى ' + p.to, act: 'read', lbl: 'قرأت الورد' }]; },
    cat: 'deen', name: 'ورد القرآن اليومي', icon: 'book', hue: GOLD, hint: 'خطة ختمة تتعدل لحالها لو فاتك يوم', title: 'وردي',
    init: w => { w.days = 30; w.start = today(); w.pg = 0; w.log = {}; w.end = plusDays(today(), 29); },
    render: w => {
      const p = wirdPlan(w), pct = Math.round(w.pg / PAGES * 100), ok = p.read >= p.need, next = Math.min(PAGES, w.pg + 1);
      let streak = 0; const d = new Date(); if (!w.log[today()]) d.setDate(d.getDate() - 1); for (; w.log[MW.util.ymd(d)] > 0; d.setDate(d.getDate() - 1)) streak++;
      const juz = '<div class="wd-j" aria-label="الأجزاء">' + [...Array(30)].map((_, i) => { const f = Math.max(0, Math.min(1, (w.pg - JUZ[i] + 1) / (JUZ[i + 1] - JUZ[i]))); return '<i class="' + (f >= 1 ? 'ok' : f > 0 ? 'cur' : '') + '" style="--f:' + Math.round(f * 100) + '%" title="الجزء ' + (i + 1) + '">' + (i + 1) + '</i>'; }).join('') + '</div>';
      if (w.pg >= PAGES) return { meta: 'ختمة كاملة', html: '<div class="w-big">ختمت</div><div class="w-sub">تقبّل الله منك' + (w.khatm ? ' · ختمتك رقم ' + (w.khatm + 1) : '') + '</div>' + juz + '<div class="w-row"><button type="button" class="wb pri" data-a="again">ختمة جديدة</button><button type="button" class="wb" data-a="undo">تراجع</button></div>' };
      const per = Math.ceil(p.need / 5), shift = p.need - p.ppd;
      return {
        meta: pct + '% من الختمة',
        html: '<div class="wd-t"><div><small>' + (ok ? 'خلصت ورد اليوم' : 'ورد اليوم · الجزء ' + juzOf(next)) + '</small><b>' + (ok ? 'قرأت ' + pgs(p.read) : 'من ' + next + ' إلى ' + p.to) + '</b><span>' + (ok ? 'بكرة تبدأ من صفحة ' + next : 'باقي لك ' + pgs(p.to - w.pg) + (p.need >= 5 && !p.read ? ' · ' + pgs(per) + ' بعد كل صلاة' : '')) + '</span></div>' +
          '<a class="wb" href="https://quran.com/page/' + next + '" target="_blank" rel="noopener">' + I('book') + 'افتح المصحف</a></div>' +
          (shift > 0 && !ok ? '<div class="w-tip">فاتك شوي، فوزعنا الباقي على الأيام الجاية: ' + pgs(p.need) + ' بدل ' + p.ppd + ' باليوم</div>' : '') + juz +
          '<div class="w-row">' + (ok ? '' : '<button type="button" class="wb pri" data-a="read">' + I('check') + 'قرأت الورد</button>') + '<button type="button" class="wb" data-a="one">+ صفحة</button>' + (p.read ? '<button type="button" class="wb ghost" data-a="undo">تراجع</button>' : '') +
          '<form class="wd-f" data-a="at"><input type="number" inputmode="numeric" min="0" max="604" class="w-in" name="p" placeholder="وصلت صفحة" aria-label="وقفت عند صفحة"><button class="wb ic" aria-label="احفظ">' + I('check') + '</button></form></div>' +
          '<div class="w-row sp w-sub"><span>تختم ' + MW.util.fmtDay(w.end) + '</span><span>' + (streak > 1 ? I('flame') + (streak === 2 ? 'يومين متتاليين' : streak + (streak <= 10 ? ' أيام' : ' يوم') + ' متتالية') : '') + '</span></div>' +
          '<div class="w-row"><div class="w-seg">' + [[30, 'شهر'], [60, 'شهرين'], [120, '4 شهور']].map(([n, t]) => '<button type="button" data-a="plan" data-v="' + n + '" class="' + (w.days === n ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' + MW.util.dateIn('data-a="end" data-on="change"', w.days === 0 || ![30, 60, 120].includes(w.days) ? w.end : '', 'أختم بتاريخ') + '</div>' +
          '<div class="w-src">صفحات مصحف المدينة النبوية (مجمع الملك فهد) · 604 صفحة</div>'
      };
    },
    act: {
      read: w => { const p = wirdPlan(w); w.log[today()] = p.read + (p.to - w.pg); w.pg = p.to; vibrate(30); },
      one: w => { wirdPlan(w); if (w.pg >= PAGES) return false; w.pg++; w.log[today()] = (w.log[today()] || 0) + 1; vibrate(12); },
      undo: w => { const r = (w.log || {})[today()] || 0; if (!r) { w.pg = Math.max(0, w.pg - 1); return; } w.pg -= r; delete w.log[today()]; },
      at: (w, f) => { if (f.p.value === '') return false; const v = Math.max(0, Math.min(PAGES, Math.round(+f.p.value))), p = wirdPlan(w); const r = v - p.base; if (r > 0) w.log[today()] = r; else delete w.log[today()]; w.pg = v; vibrate(15); },
      plan: (w, el) => { wirdPlan(w); w.days = +el.dataset.v; w.end = plusDays(today(), w.days - 1); },
      end: (w, el) => { if (!el.value) return false; if (el.value < today()) { MW.util.toast('اختر تاريخ جاي'); return; } const p = wirdPlan(w); w.end = el.value; const n = days(today(), w.end + 'T12:00') + 1; w.days = Math.max(1, Math.round(PAGES * n / Math.max(1, PAGES - p.base))); },
      again: w => { w.khatm = (w.khatm || 0) + 1; w.start = today(); w.pg = 0; w.log = {}; w.done = {}; w.days = w.days || 30; w.end = plusDays(today(), w.days - 1); }
    }
  });

  // ---------- الأذكار حسب الوقت ----------
  const AZ = {
    am: [['آية الكرسي', 1], ['الإخلاص والمعوذتين', 3], ['أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له', 1], ['اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور', 1], ['اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك علي، وأبوء لك بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت', 1], ['بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم', 3], ['رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد ﷺ نبيًا', 3], ['حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم', 7], ['سبحان الله وبحمده', 100]],
    pm: [['آية الكرسي', 1], ['الإخلاص والمعوذتين', 3], ['أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له', 1], ['اللهم بك أمسينا وبك أصبحنا وبك نحيا وبك نموت وإليك المصير', 1], ['اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك علي، وأبوء لك بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت', 1], ['بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم', 3], ['أعوذ بكلمات الله التامات من شر ما خلق', 3], ['حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم', 7], ['سبحان الله وبحمده', 100]],
    sleep: [['آية الكرسي', 1], ['الإخلاص والمعوذتين', 3], ['آخر آيتين من سورة البقرة', 1], ['باسمك ربي وضعت جنبي وبك أرفعه', 1], ['سبحان الله', 33], ['الحمد لله', 33], ['الله أكبر', 34]]
  };
  function azKind() {
    const now = new Date(), h = now.getHours();
    let asr = 15.5; try { const p = Prayer.compute(now); asr = p.asr.getHours() + p.asr.getMinutes() / 60; } catch (e) { }
    const t = h + now.getMinutes() / 60;
    if (t >= 22 || t < 3) return 'sleep';
    return t >= asr ? 'pm' : 'am';
  }
  // السور والآيات نصها من مصحف المدينة (Quran.com)، ما نكتبها من عندنا
  const AZQ = { 'آية الكرسي': ['2:255'], 'الإخلاص والمعوذتين': ['112:1-4', '113:1-5', '114:1-6'], 'آخر آيتين من سورة البقرة': ['2:285-286'] };
  const azView = {}; // العرض المفتوح على هذا الجهاز بس
  // يوم الأذكار يبدأ 3 الفجر، عشان أذكار النوم ما تنصفر الساعة 12
  const aday = () => MW.util.ymd(new Date(Date.now() - 3 * 36e5));
  const azState = w => { const k = (w.kindDay === aday() && w.kind) || azKind(), key = aday() + ':' + k; return { k, key, list: AZ[k], c: (w.c && w.c[key]) || {} }; };
  MW.register('azkar', {
    cat: 'deen', name: 'الأذكار حسب الوقت', icon: 'sunrise', hue: SAND, hint: 'ذكر ذكر بعدّاد، وتتبدل حسب الوقت', title: 'الأذكار',
    init: w => { w.c = {}; }, tick: 60,
    render: (w, ctx) => {
      const { k, list, c } = azState(w), done = list.filter((x, i) => (c[i] || 0) >= x[1]).length, all = done === list.length;
      const H = w.hist || {}; let streak = 0; const d = new Date(Date.now() - 3 * 36e5); if (!H[aday()]) d.setDate(d.getDate() - 1); for (; H[MW.util.ymd(d)]; d.setDate(d.getDate() - 1)) streak++;
      const seg = '<div class="w-seg">' + [['am', 'الصباح'], ['pm', 'المساء'], ['sleep', 'النوم']].map(([v, n]) => '<button type="button" data-a="kind" data-v="' + v + '" class="' + (k === v ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
      const src = '<div class="w-src">المصدر: حصن المسلم · <a href="https://dorar.net/adkar" target="_blank" rel="noopener">تحقق من الدرر السنية</a></div>';
      const v = azView[w.id], meta = done + '/' + list.length + (streak > 1 ? ' · ' + I('flame') + streak : '');
      if (v && v.k === k) {
        const i = Math.max(0, Math.min(list.length - 1, v.i)), [t, max] = list[i], n = Math.min(max, c[i] || 0), q = AZQ[t], C = 2 * Math.PI * 24;
        let body = '<p class="az-tx">' + esc(t) + '</p>';
        if (q) { const vs = q.map(key => verse(key, () => ctx.rerender())); body = '<p class="az-nm">' + esc(t) + '</p>' + (vs.every(Boolean) ? vs.map(x => '<p class="az-tx quran">' + esc(x) + '</p>').join('') : '<p class="w-sub">' + (navigator.onLine ? 'أجيب الآيات من المصحف…' : 'النص يحتاج نت أول مرة، وبعدها ينحفظ عندك') + '</p>') + '<a class="w-src" href="https://quran.com/' + q[0].replace(':', '/').split('-')[0] + '" target="_blank" rel="noopener">افتحها في المصحف</a>'; }
        return {
          meta,
          html: '<div class="az-d">' + list.map((x, j) => '<i class="' + ((c[j] || 0) >= x[1] ? 'ok' : '') + (j === i ? ' cur' : '') + '"></i>').join('') + '</div>' +
            '<div class="az-c">' + body + '</div>' +
            '<div class="az-b"><button type="button" class="wb" data-a="go" data-v="' + (i - 1) + '"' + (i ? '' : ' disabled') + '>السابق</button>' +
            '<button type="button" class="az-n' + (n >= max ? ' ok' : '') + '" data-a="tap" data-k="' + k + '" data-i="' + i + '" aria-label="عدّ"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24"/><circle cx="28" cy="28" r="24" class="fg" style="stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + (C * (1 - n / max)).toFixed(1) + '"/></svg><b>' + (n >= max ? I('check') : max - n) + '</b></button>' +
            '<button type="button" class="wb" data-a="go" data-v="' + (i + 1) + '"' + (i < list.length - 1 ? '' : ' disabled') + '>التالي</button></div>' +
            '<button type="button" class="wb sm ghost az-q" data-a="list">ارجع للقائمة</button>'
        };
      }
      return {
        meta,
        html: '<div class="w-row sp">' + seg + '<button type="button" class="wb pri" data-a="start">' + (all ? 'اقرأها مرة ثانية' : done ? 'كمّل' : 'ابدأ') + '</button></div>' +
          (all ? '<div class="w-sub" style="color:var(--wc)">تقبّل الله</div>' : '') +
          '<ul class="w-list az">' + list.map((x, i) => { const n = c[i] || 0, ok = n >= x[1]; return '<li class="' + (ok ? 'done' : '') + '"><button type="button" class="az-t" data-a="tap" data-k="' + k + '" data-i="' + i + '"><span>' + esc(x[0]) + '</span><b>' + (ok ? I('check') : x[1] - n) + '</b></button></li>'; }).join('') + '</ul>' + src
      };
    },
    act: {
      tap: (w, el) => {
        const { k, key, list } = azState(w), i = +el.dataset.i; if (el.dataset.k !== k || !list[i]) return; const max = list[i][1]; w.c = w.c || {}; const c = w.c[key] = w.c[key] || {}, was = c[i] || 0;
        if (was >= max) return false;
        c[i] = was + 1; const fin = c[i] >= max; vibrate(fin ? 40 : 8);
        for (const kk of Object.keys(w.c)) if (!kk.startsWith(aday())) delete w.c[kk];
        if (!fin) return;
        const v = azView[w.id], nx = list.findIndex((x, j) => j > i && (c[j] || 0) < x[1]), any = nx >= 0 ? nx : list.findIndex((x, j) => (c[j] || 0) < x[1]);
        if (any < 0) { (w.hist = w.hist || {})[aday()] = 1; const old = MW.util.ymd(new Date(Date.now() - 60 * 864e5)); for (const kk of Object.keys(w.hist)) if (kk < old) delete w.hist[kk]; delete azView[w.id]; vibrate([60, 40, 60]); MW.util.toast('خلصت أذكار ' + { am: 'الصباح', pm: 'المساء', sleep: 'النوم' }[k] + ''); }
        else if (v) v.i = any;
      },
      start: w => { const { k, key, list, c } = azState(w); let i = list.findIndex((x, j) => (c[j] || 0) < x[1]); if (i < 0) { (w.c = w.c || {})[key] = {}; i = 0; } azView[w.id] = { k, i }; },
      go: (w, el) => { const v = azView[w.id]; if (v) v.i = +el.dataset.v; },
      list: w => { delete azView[w.id]; },
      kind: (w, el) => { delete azView[w.id]; w.kind = el.dataset.v === azKind() ? null : el.dataset.v; w.kindDay = aday(); }
    }
  });

  // ---------- سورة الكهف ----------
  MW.register('kahf', {
    today: w => new Date().getDay() === 5 && !(w.read || {})[today()] ? [{ t: 'سورة الكهف', s: 'اليوم الجمعة', act: 'done', lbl: 'قرأتها' }] : [],
    cat: 'deen', name: 'سورة الكهف', icon: 'cave', hue: GOLD, hint: 'تذكير يوم الجمعة وزر يفتحها', title: 'سورة الكهف', init: w => { w.read = {}; },
    render: w => {
      const d = new Date(), fri = d.getDay() === 5, left = (5 - d.getDay() + 7) % 7, done = (w.read || {})[today()];
      return {
        meta: '',
        html: fri ? '<div class="w-big" style="font-size:26px">اليوم الجمعة</div><div class="w-sub">«من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين»</div><a class="w-src" href="https://dorar.net/hadith/sharh/146478" target="_blank" rel="noopener">رواه الحاكم والبيهقي، وصححه الألباني · الدرر السنية</a>' +
          '<div class="w-row"><a class="wb pri" href="https://quran.com/18" target="_blank" rel="noopener">' + I('book') + 'اقرأها الحين</a><button type="button" class="wb" data-a="done" aria-pressed="' + !!done + '">' + I('check') + (done ? 'قرأتها' : 'خلصتها') + '</button></div>'
          : (left <= 2 ? '<div class="w-big" style="font-size:26px">' + (left === 1 ? 'بكرة الجمعة' : 'يومين على الجمعة') + '</div>' : '<div class="w-big">' + left + '<small>أيام على الجمعة</small></div>') + '<div class="w-sub">بذكرك يوم الجمعة إن شاء الله</div>'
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
      if (h.m === 9 && !ramadan) ramadan = { d, i, now: i === 0 };
      if (out.length >= 4) continue;
      let why = null;
      if (h.m === 9) why = 'رمضان';
      else if (h.m === 12 && h.d === 9) why = 'يوم عرفة';
      else if (h.m === 1 && (h.d === 9 || h.d === 10)) why = h.d === 10 ? 'عاشوراء' : 'تاسوعاء';
      else if (h.m === 10 && h.d === 1) why = null;
      else if (h.m === 12 && h.d >= 10 && h.d <= 13) why = null; // العيد وأيام التشريق
      else if ([13, 14, 15].includes(h.d)) why = 'الأيام البيض';
      else if (d.getDay() === 1 || d.getDay() === 4) why = d.getDay() === 1 ? 'الاثنين' : 'الخميس';
      if (why) out.push({ d, i, why, h });
    }
    if (ramadan && ramadan.now) for (let i = 1; i < 32; i++) { const d = new Date(d0); d.setDate(d0.getDate() + i); const h = hijri(d); if (h && h.m === 10) { ramadan.eid = i; break; } }
    return { list: out, ramadan };
  }
  MW.register('fasting', {
    cat: 'deen', name: 'أيام الصيام', icon: 'crescent', hue: AMBER, hint: 'الاثنين والخميس والبيض وعداد رمضان', title: 'الصيام',
    render: () => {
      const { list, ramadan } = nextFasts();
      return {
        meta: !ramadan ? '' : ramadan.now ? 'رمضان مبارك' : 'رمضان بعد ' + MW.util.dn(ramadan.i),
        html: '<ul class="w-list fast">' + list.map(x => '<li><span><b>' + x.why + '</b>' + (x.i === 0 ? ' · اليوم' : x.i === 1 ? ' · بكرة' : /الاثنين|الخميس/.test(x.why) ? '' : ' · ' + ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][x.d.getDay()]) + ' <span class="w-sub">' + x.d.getDate() + '/' + (x.d.getMonth() + 1) + '</span></span><small>' + NUM(x.h.d) + ' ' + HM[x.h.m - 1] + '</small></li>').join('') + '</ul>' +
          '<div class="w-src">حسب تقويم أم القرى الرسمي. بداية رمضان والأعياد تعتمد على إعلان رؤية الهلال.</div>' + (ramadan ? '<div class="w-row sp fast-r"><span>' + I('crescent') + (ramadan.now ? 'على العيد' : 'على رمضان') + '</span><div class="w-big" style="font-size:30px">' + (ramadan.now ? ramadan.eid : ramadan.i) + '<small>' + ((n => n >= 3 && n <= 10 ? 'أيام' : 'يوم')(ramadan.now ? ramadan.eid : ramadan.i)) + '</small></div></div>' : '')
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
          '<div class="w-sub">' + (near ? 'أنت في الحرم' : b == null ? 'نحتاج موقعك عشان نحسب الاتجاه' : heading == null ? 'الاتجاه ' + NUM(Math.round(b)) + '° من الشمال. على الجوال فعّل البوصلة.' : 'لف الجوال لين النجمة تكون فوق') + '</div>' +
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
