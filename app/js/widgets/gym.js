/* ============ تماريني: جدول النادي والأوزان والأرقام القياسية ============
   البيانات: w.plan=[{id,n,ex:[{id,n,s,r}]}]   r = التكرار («8-12» أو «30ث» للتمارين بالوقت)
             w.log=[{id,d,n,m,x:[{id,n,s:["80x8",…]}]}]   الوزن × التكرار، ووزن الجسم "0x12"
             w.live = التمرين الشغال الحين: {p,n,at,rest,x:[{id,n,r,s:["80x8x1",…]}]}  آخر رقم = خلصها   */
(function () {
  'use strict';
  const S = window.Store, { esc, uid, today, ymd, vibrate, dn } = MW.util, I = window.MWI, sheet = MW.util.sheet, HUE = () => (MW.get('gym') || {}).hue;
  const find = id => (S.data.widgets || []).find(w => w.id === id), clean = t => String(t || '').replace(/["'<>]/g, '').trim().slice(0, 50), norm = t => clean(t).replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').toLowerCase();
  const LIB = ['بنش برس', 'بنش مائل', 'بنش دمبل', 'تفتيح صدر', 'ضغط', 'متوازي', 'ضغط كتف', 'رفرفة جانبي', 'رفرفة خلفي', 'عقلة', 'سحب أمامي', 'تجديف بار', 'تجديف جالس', 'ديدلفت', 'ديدلفت روماني', 'سكوات', 'سكوات بوزن الجسم', 'ليق برس', 'رفرفة أمامي للرجل', 'رفرفة خلفي للرجل', 'طعن', 'هيب ثرست', 'جسر الحوض', 'سمانة', 'بايسبس بار', 'بايسبس دمبل', 'ترايسبس حبل', 'ترايسبس فوق الرأس', 'بلانك', 'كرنش', 'رفع الرجل للبطن', 'متسلق الجبل'];
  const T = {
    full: ['كامل الجسم', '3 أيام، تناسب المبتدئ', [['يوم أ', 'سكوات|3|8-10;بنش برس|3|8-10;تجديف بار|3|8-10;ضغط كتف|3|10-12;بلانك|3|30ث'], ['يوم ب', 'ديدلفت روماني|3|8-10;سحب أمامي|3|8-12;بنش مائل|3|8-10;طعن|3|10-12;بايسبس دمبل|3|10-12'], ['يوم ج', 'ليق برس|3|10-12;بنش دمبل|3|8-12;تجديف جالس|3|10-12;رفرفة جانبي|3|12-15;ترايسبس حبل|3|10-12']]],
    ppl: ['دفع، سحب، أرجل', '3 أو 6 أيام', [['دفع', 'بنش برس|4|6-8;بنش مائل|3|8-10;ضغط كتف|3|8-10;رفرفة جانبي|3|12-15;ترايسبس حبل|3|10-12'], ['سحب', 'سحب أمامي|4|8-10;تجديف بار|3|8-10;تجديف جالس|3|10-12;رفرفة خلفي|3|12-15;بايسبس بار|3|10-12'], ['أرجل', 'سكوات|4|6-8;ديدلفت روماني|3|8-10;ليق برس|3|10-12;رفرفة خلفي للرجل|3|10-12;سمانة|4|12-15']]],
    ul: ['علوي وسفلي', '4 أيام', [['علوي 1', 'بنش برس|4|6-8;تجديف بار|4|6-8;ضغط كتف|3|8-10;سحب أمامي|3|8-10;بايسبس بار|3|10-12'], ['سفلي 1', 'سكوات|4|6-8;ديدلفت روماني|3|8-10;ليق برس|3|10-12;سمانة|4|12-15'], ['علوي 2', 'بنش مائل|4|8-10;تجديف جالس|4|8-10;رفرفة جانبي|3|12-15;ترايسبس حبل|3|10-12;بايسبس دمبل|3|10-12'], ['سفلي 2', 'ديدلفت|3|5-6;طعن|3|10-12;هيب ثرست|3|8-10;بلانك|3|45ث']]],
    home: ['بيت بدون أدوات', '3 أيام', [['يوم أ', 'ضغط|3|8-12;سكوات بوزن الجسم|3|15-20;بلانك|3|30ث;جسر الحوض|3|12-15'], ['يوم ب', 'طعن|3|10-12;ضغط|3|8-12;متسلق الجبل|3|30ث;رفع الرجل للبطن|3|10-12'], ['يوم ج', 'سكوات بوزن الجسم|4|15-20;ضغط|4|8-12;كرنش|3|15-20;بلانك|3|45ث']]]
  };
  const make = k => T[k][2].map(([n, L]) => ({ id: 'p' + uid(), n, ex: L.split(';').map(x => { const [n, s, r] = x.split('|'); return { id: 'e' + uid(), n, s: +s, r }; }) }));
  const set = t => { const a = String(t).split('x').map(Number); return { w: a[0] || 0, r: a[1] || 0, ok: !!a[2] }; }, num = v => { const n = parseFloat(String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g, '.')); return Number.isFinite(n) && n > 0 ? Math.min(2000, Math.round(n * 100) / 100) : 0; };
  const timed = r => /ث/.test(r || ''), top = r => Math.max(0, ...(String(r).match(/\d+/g) || [0]).map(Number)), low = r => +(String(r).match(/\d+/) || [0])[0];
  const LTR = t => '\u2066' + t + '\u2069', BW = /^ضغط$|عقلة|متوازي|بوزن الجسم|جسر|كرنش|رفع الرجل|متسلق|طعن/; // الأرقام ما تنقلب داخل العربي
  const show = (x, r) => { const s = set(x); return s.w ? LTR(s.w + '×' + s.r) : s.r + (timed(r) ? ' ث' : ''); }, e1 = x => { const s = set(x); return s.w ? s.w * (s.r > 1 ? 1 + Math.min(s.r, 15) / 30 : 1) : 0; };
  const last = (w, n) => { for (let i = (w.log || []).length - 1; i >= 0; i--) { const x = (w.log[i].x || []).find(z => norm(z.n) === norm(n)); if (x && x.s.length) return x; } return null; };
  // الرقم القياسي: أعلى وزن، ولو بدون وزن أكثر تكرار
  const best = (w, n, skip) => { let b = null; (w.log || []).forEach(l => l.id !== skip && (l.x || []).forEach(x => norm(x.n) === norm(n) && x.s.forEach(t => { const s = set(t); if (!b || s.w > b.w || (s.w === b.w && s.r > b.r)) b = { w: s.w, r: s.r, d: l.d }; }))); return b; };
  // الاقتراح: لو جاب أعلى تكرار في كل المجموعات نزيد الوزن
  const plus = (w, e) => { const l = last(w, e.n); if (!l || timed(e.r)) return 0; const t = top(e.r); return l.s.length >= (e.s || 3) && l.s.every(x => set(x).w > 0 && set(x).r >= t) ? 2.5 : 0; };
  const next = w => { const L = w.plan || []; if (!L.length) return null; if (w.pick && L.some(p => p.id === w.pick)) return L.find(p => p.id === w.pick); const l = (w.log || []).slice().reverse().find(x => L.some(p => p.id === x.p)), i = l ? L.findIndex(p => p.id === l.p) : -1; return L[(i + 1) % L.length]; };
  const vol = l => Math.round((l.x || []).reduce((n, x) => n + x.s.reduce((m, t) => m + set(t).w * set(t).r, 0), 0));
  const sunday = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - x.getDay()); return ymd(x); };
  const weeks = w => { const W = new Set((w.log || []).map(l => sunday(l.d + 'T12:00'))); let n = 0; const d = new Date(); if (!W.has(sunday(d))) d.setDate(d.getDate() - 7); while (W.has(sunday(d)) && n < 500) { n++; d.setDate(d.getDate() - 7); } return n; };
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), mins = m => m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m + (m <= 10 ? ' دقايق' : ' دقيقة');
  const kg = n => n.toLocaleString('en-US') + ' كجم', exn = n => n === 1 ? 'تمرين' : n === 2 ? 'تمرينين' : n + (n <= 10 ? ' تمارين' : ' تمرين');
  const row = e => ({ id: e.id, n: e.n, r: e.r, s: Array.from({ length: Math.max(1, Math.min(10, +e.s || 3)) }, () => '0x0x0') });

  // الأرقام اللي نقترحها في الخانة: نفس المرة اللي فاتت
  const hint = (w, x, i) => { const l = last(w, x.n), s = l && set(l.s[Math.min(i, l.s.length - 1)]), up = plus(w, { n: x.n, r: x.r, s: x.s.length }); const b = x.s.slice(0, i).map(set).reverse().find(z => z.ok) || {}; return { w: b.ok ? b.w : s ? s.w + (s.w ? up : 0) : 0, r: s && !up ? s.r : b.ok ? b.r : low(x.r) || 10, up, was: s }; };
  function live(w) {
    const L = w.live, done = L.x.reduce((n, x) => n + x.s.filter(t => set(t).ok).length, 0), all = L.x.reduce((n, x) => n + x.s.length, 0), cur = L.x.findIndex(x => x.s.some(t => !set(t).ok));
    return {
      meta: '<span data-gyt>' + mmss(Math.max(0, Math.round((Date.now() - L.at) / 1000))) + '</span>',
      html: '<div class="gym-top"><div><b>' + esc(L.n) + '</b><small>' + done + ' من ' + all + '</small></div>' + MW.util.bar(done, all) + '</div>' +
        '<div class="gym-rest" data-gyr' + (L.rest > Date.now() ? '' : ' hidden') + '>' + I('timer') + '<span>راحة</span><b></b><button type="button" class="wb ghost" data-a="rest" data-v="30">+30 ث</button><button type="button" class="wb ghost" data-a="rest" data-v="0">تخطاها</button></div>' +
        L.x.map((x, k) => {
          const ok = x.s.every(t => set(t).ok), open = w.op ? w.op === x.id : k === cur, h0 = hint(w, x, 0), t = timed(x.r);
          return '<section class="gym-x' + (ok ? ' ok' : '') + (open ? ' open' : '') + '"><button type="button" class="gym-xh" data-a="open" data-id="' + esc(x.id) + '" aria-expanded="' + open + '"><b>' + esc(x.n) + '</b><small>' + (ok ? I('check') : x.s.filter(z => set(z).ok).length + '/' + x.s.length) + '</small></button>' +
            (open ? '<p class="w-sub">' + (h0.was ? 'المرة اللي فاتت ' + last(w, x.n).s.map(z => '<span dir="ltr">' + show(z, x.r) + '</span>').join('، ') : 'الهدف ' + x.s.length + ' مجموعات × ' + esc(x.r).replace('ث', ' ثانية')) + (h0.up ? ' · <b class="gym-up">زد 2.5 كجم</b>' : '') + '</p><div class="gym-g"><i></i><i>' + (t ? '' : 'الوزن') + '</i><i>' + (t ? 'ثواني' : 'التكرار') + '</i><i></i></div>' +
              x.s.map((z, i) => { const s = set(z), h = hint(w, x, i), at = ' data-a="val" data-on="change" data-id="' + esc(x.id) + '" data-i="' + i + '"'; return '<div class="gym-s' + (s.ok ? ' ok' : '') + '"><em>' + (i + 1) + '</em><input class="w-in" data-num inputmode="decimal" autocomplete="off" data-f="w"' + at + ' value="' + (s.w || '') + '" placeholder="' + (h.w || (t ? '—' : BW.test(x.n) ? 'جسمك' : 'كجم')) + '" aria-label="وزن المجموعة ' + (i + 1) + '"' + (t ? ' hidden' : '') + '>' + (t ? '<span></span>' : '') + '<input class="w-in" data-num inputmode="numeric" autocomplete="off" data-f="r"' + at + ' value="' + (s.r || '') + '" placeholder="' + h.r + '" aria-label="' + (t ? 'ثواني' : 'تكرار') + ' المجموعة ' + (i + 1) + '"><button type="button" class="w-tick' + (s.ok ? ' on' : '') + '" data-a="tick" data-id="' + esc(x.id) + '" data-i="' + i + '" aria-label="خلصت المجموعة ' + (i + 1) + '" aria-pressed="' + s.ok + '">' + I('check') + '</button></div>'; }).join('') +
              '<div class="w-row"><button type="button" class="wb ghost" data-a="more" data-id="' + esc(x.id) + '">+ مجموعة</button>' + (x.s.length > 1 ? '<button type="button" class="wb ghost" data-a="less" data-id="' + esc(x.id) + '">- مجموعة</button>' : '') + '</div>' : '') + '</section>';
        }).join('') +
        '<form class="w-form" data-a="addx"><input class="w-in" name="n" list="gymLib" maxlength="50" placeholder="تمرين زيادة" aria-label="تمرين زيادة"><button class="wb ic" aria-label="أضف التمرين">' + I('plus') + '</button></form>' +
        '<div class="w-row sp"><button type="button" class="wb pri" data-a="end">' + I('check') + 'خلصت التمرين</button><button type="button" class="wb ghost" data-a="quit">الغِه</button></div>' + lib()
    };
  }
  const lib = () => '<datalist id="gymLib">' + LIB.map(x => '<option value="' + x + '">').join('') + '</datalist>';
  const recs = (w, l) => (l.x || []).map(x => { const b = best(w, x.n, l.id), m = x.s.reduce((a, t) => { const s = set(t); return !a || s.w > a.w || (s.w === a.w && s.r > a.r) ? s : a; }, null); return b && m && (m.w > b.w || (m.w === b.w && m.r > b.r)) ? x.n + ' ' + (m.w ? LTR(m.w + '×' + m.r) : m.r) : null; }).filter(Boolean);

  MW.register('gym', {
    cat: 'health', name: 'تماريني', icon: 'dumb', hint: 'جدول النادي وأوزانك وأرقامك القياسية', title: 'تماريني',
    init: w => { w.plan = []; w.log = []; },
    today: w => { const p = next(w); return !p || w.live || (w.log || []).some(l => l.d === today()) || !w.log.length || MW.util.days(w.log[w.log.length - 1].d, today()) < 2 ? [] : [{ t: 'تمرينك: ' + p.n, s: exn(p.ex.length), act: 'start', lbl: 'ابدأ التمرين' }]; },
    render: w => {
      w.plan = w.plan || []; w.log = w.log || []; if (w.live && Array.isArray(w.live.x)) return live(w);
      if (!w.plan.length) return { meta: '', html: MW.util.empty('وش جدولك؟', 'اختر جدول جاهز وعدّله على كيفك، ونتذكر أوزانك كل مرة') + '<div class="gym-t">' + Object.entries(T).map(([k, [n, h]]) => '<button type="button" data-a="tpl" data-v="' + k + '"><b>' + n + '</b><small>' + h + '</small></button>').join('') + '</div><div class="w-row"><button type="button" class="wb" data-a="plan">' + I('edit') + 'أسوي جدولي بنفسي</button>' + (w.log.length ? '<button type="button" class="wb" data-a="hist">' + I('trophy') + 'تقدمي</button>' : '') + '</div>' };
      const p = next(w), wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + i); const k = ymd(d); return { l: 'حنثرخجس'[i], on: w.log.some(l => l.d === k), t: k === today() }; }), st = weeks(w), f = w.fin && w.log.find(l => l.id === w.fin && l.d === today());
      const tops = []; w.log.slice().reverse().forEach(l => l.x.forEach(x => { if (tops.length < 3 && !tops.some(t => norm(t.n) === norm(x.n)) && x.s.some(t => set(t).w)) tops.push({ n: x.n, b: best(w, x.n) }); }));
      const pr = f ? recs(w, f) : [];
      return {
        meta: st > 1 ? I('flame') + st + (st <= 10 ? ' أسابيع' : ' أسبوع') + ' ورا بعض' : w.log.length ? (z => z ? exn(z) + ' هالأسبوع' : '')(wk.filter(x => x.on).length) : '',
        html: (f ? '<div class="gym-fin"><b>عاش! خلصت ' + esc(f.n) + '</b><span>' + mins(Math.max(1, f.m)) + (vol(f) ? ' · رفعت ' + kg(vol(f)) : '') + '</span>' + (pr.length ? '<span class="gym-pr">' + I('trophy') + 'رقم جديد: ' + pr.map(x => '<bdi>' + esc(x) + '</bdi>').join('، ') + '</span>' : '') + '</div>' : '') +
          '<div class="gym-wk">' + wk.map(x => '<i class="' + (x.on ? 'on' : '') + (x.t ? ' now' : '') + '">' + (x.on ? I('check') : x.l) + '</i>').join('') + '</div>' +
          (w.plan.length > 1 ? '<div class="w-seg gym-p">' + w.plan.map(x => '<button type="button" data-a="pick" data-id="' + esc(x.id) + '" class="' + (x === p ? 'on' : '') + '">' + esc(x.n) + '</button>').join('') + '</div>' : '') +
          '<ul class="gym-e">' + p.ex.map(e => { const l = last(w, e.n), up = plus(w, e), m = l && l.s.reduce((a, t) => e1(t) > e1(a) ? t : a, l.s[0]); return '<li><span>' + esc(e.n) + '</span><small>' + LTR(e.s + '×' + esc(e.r).replace('ث', '')) + (timed(e.r) ? ' ث' : '') + '</small><em>' + (m ? '<span dir="ltr">' + show(m, e.r) + '</span>' : '') + (up ? ' <b class="gym-up" title="جبت كل التكرارات، زد 2.5 كجم">↑</b>' : '') + '</em></li>'; }).join('') + '</ul>' +
          '<div class="w-row"><button type="button" class="wb pri" data-a="start">' + I('play') + 'ابدأ ' + esc(p.n) + '</button><button type="button" class="wb" data-a="plan">' + I('edit') + 'الجدول</button>' + (w.log.length ? '<button type="button" class="wb" data-a="hist">' + I('trophy') + 'تقدمي</button>' : '') + '</div>' +
          (tops.length ? '<div class="gym-b">' + tops.map(t => '<div><small>' + esc(t.n) + '</small><b>' + t.b.w + '<i>كجم</i></b></div>').join('') + '</div>' : '')
      };
    },
    act: {
      tpl: (w, el) => { w.plan = make(el.dataset.v); },
      pick: (w, el) => { w.pick = el.dataset.id; },
      plan: w => { planDlg(w.id); return false; },
      hist: w => { histDlg(w.id); return false; },
      start: w => { if (w.live) { MW.open(w.id); return false; } const p = next(w); if (!p || !p.ex.length) { planDlg(w.id); return false; } delete w.op; delete w.fin; w.live = { p: p.id, n: p.n, at: Date.now(), x: p.ex.map(row) }; setTimeout(() => MW.open(w.id), 60); },
      open: (w, el) => { const x = w.live.x.find(z => z.id === el.dataset.id), on = el.getAttribute('aria-expanded') === 'true'; w.op = on ? '-' : x.id; },
      val: (w, el) => { const x = w.live.x.find(z => z.id === el.dataset.id), i = +el.dataset.i, s = set(x.s[i]), v = num(el.value); s[el.dataset.f] = v; el.value = v || ''; x.s[i] = s.w + 'x' + s.r + 'x' + (s.ok ? 1 : 0); return 'quiet'; },
      tick: (w, el) => {
        const x = w.live.x.find(z => z.id === el.dataset.id), i = +el.dataset.i, s = set(x.s[i]), h = hint(w, x, i); if (s.ok) { x.s[i] = s.w + 'x' + s.r + 'x0'; return; }
        // ما كتب؟ نأخذ رقم المجموعة اللي قبلها، أو اقتراحنا
        if (!s.w) s.w = h.w; if (!s.r) s.r = h.r; if (timed(x.r)) s.w = 0; x.s[i] = s.w + 'x' + s.r + 'x1'; if (x.s.every(t => set(t).ok)) delete w.op; else w.op = x.id;
        if (w.live.x.some(z => z.s.some(t => !set(t).ok))) { w.live.rest = Date.now() + (w.rest || 90) * 1000; ding(true); } else delete w.live.rest; vibrate(15); setTimeout(beat, 0);
      },
      rest: (w, el) => { const v = +el.dataset.v; if (v) w.live.rest = Math.max(Date.now(), w.live.rest || 0) + v * 1000; else delete w.live.rest; setTimeout(beat, 0); },
      more: (w, el) => { const x = w.live.x.find(z => z.id === el.dataset.id); if (x.s.length < 12) x.s.push('0x0x0'); w.op = x.id; },
      less: (w, el) => { const x = w.live.x.find(z => z.id === el.dataset.id); if (x.s.length > 1) x.s.pop(); w.op = x.id; },
      addx: (w, f) => { const n = clean(f.n.value); if (!n) return false; const x = row({ id: 'e' + uid(), n, r: /بلانك|متسلق/.test(n) ? '30ث' : '8-12', s: 3 }); w.live.x.push(x); w.op = x.id; },
      end: w => {
        const L = w.live, x = L.x.map(z => ({ id: z.id, n: z.n, s: z.s.filter(t => set(t).ok).map(t => set(t).w + 'x' + set(t).r) })).filter(z => z.s.length); if (!x.length) { MW.util.toast('علّم على مجموعة وحدة على الأقل'); return false; }
        const l = { id: 'l' + uid(), p: L.p, d: ymd(new Date(L.at)), n: L.n, m: Math.max(1, Math.min(300, Math.round((Date.now() - L.at) / 6e4))), x }, D = S.data, k = today(); w.log.push(l); if (w.log.length > 400) w.log.splice(0, w.log.length - 400); w.fin = l.id; delete w.live; delete w.op; delete w.pick;
        if ((D.habits || []).some(h => h.id === 'sport')) { D.habitLog = D.habitLog || {}; (D.habitLog[k] = D.habitLog[k] || {}).sport = 1; } vibrate([60, 40, 60]);
      },
      quit: w => { const keep = JSON.parse(JSON.stringify(w.live)), id = w.id; delete w.live; delete w.op; MW.util.toast('انلغى التمرين', () => { const z = find(id); if (z && !z.live) { z.live = keep; S.save(); MW.refresh(); } }); }
    }
  });

  // مؤقت الراحة: يحدّث أرقامه بس، وما يعيد رسم القسم وأنت تكتب
  let ac = null, rang = 0;
  function ding(prep) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); if (prep) return; [0, .18, .36].forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.22, ac.currentTime + t + .01); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + .14); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .16); }); } catch (e) { } }
  function beat() {
    (S.data.widgets || []).forEach(w => {
      if (w.type !== 'gym' || !w.live) return; const el = document.querySelector('[data-blk="' + CSS.escape(w.id) + '"]'); if (!el) return; const t = el.querySelector('[data-gyt]'), r = el.querySelector('[data-gyr]'); if (t) t.textContent = mmss(Math.max(0, Math.round((Date.now() - w.live.at) / 1000)));
      if (!r) return; const left = Math.ceil(((w.live.rest || 0) - Date.now()) / 1000); if (r.hidden !== left <= 0) r.hidden = left <= 0; if (left > 0) r.querySelector('b').textContent = mmss(left); else if (w.live.rest && left > -5 && rang !== w.live.rest) { rang = w.live.rest; ding(); vibrate([120, 80, 120]); }
    });
  }
  setInterval(beat, 1000);

  // ---------- الجدول ----------
  function planDlg(wid) {
    const d = sheet('gymPlan', 'wide', HUE()), w0 = find(wid); let P = JSON.parse(JSON.stringify(w0.plan || [])), R = w0.rest || 90; if (!P.length) P = [{ id: 'p' + uid(), n: 'اليوم 1', ex: [] }];
    const pull = () => { d.querySelectorAll('[data-p]').forEach(s => { const p = P.find(x => x.id === s.dataset.p); if (!p) return; p.n = clean(s.querySelector('[name=pn]').value) || p.n; p.ex = [...s.querySelectorAll('[data-e]')].map(r => ({ id: r.dataset.e, n: clean(r.querySelector('[name=n]').value), s: Math.max(1, Math.min(10, Math.round(num(r.querySelector('[name=s]').value)) || 3)), r: reps(r.querySelector('[name=r]').value) })); }); const z = d.querySelector('[name=rest]'); if (z) R = +z.value; };
    const reps = t => { t = String(t).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)); const n = (t.match(/\d+/g) || []).slice(0, 2).map(Number).filter(x => x > 0 && x < 1000), s = /ث|s/i.test(t); return (n.length ? n.sort((a, b) => a - b).join('-') : '8-12') + (s ? 'ث' : ''); };
    const draw = foc => {
      d.innerHTML = '<form><header class="sheet-h"><h2>جدول تماريني</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header><div class="gym-pl">' +
        P.map(p => '<section data-p="' + esc(p.id) + '"><div class="gym-ph"><input name="pn" value="' + esc(p.n) + '" maxlength="30" aria-label="اسم اليوم">' + (P.length > 1 ? '<button type="button" class="icon-btn" data-rp="' + esc(p.id) + '" aria-label="احذف ' + esc(p.n) + '">' + I('trash') + '</button>' : '') + '</div>' +
          (p.ex.length ? '<div class="gym-pe hd"><span>التمرين</span><span>مجموعات</span><span>تكرار</span><i></i></div>' : '') + p.ex.map(e => '<div class="gym-pe" data-e="' + esc(e.id) + '"><input name="n" list="gymLib2" value="' + esc(e.n) + '" maxlength="50" aria-label="اسم التمرين" placeholder="بنش برس"><input name="s" data-num inputmode="numeric" value="' + e.s + '" aria-label="كم مجموعة"><input name="r" value="' + esc(e.r) + '" maxlength="8" aria-label="كم تكرار" placeholder="8-12" dir="auto"><button type="button" class="icon-btn" data-re="' + esc(e.id) + '" aria-label="احذف التمرين">' + I('x') + '</button></div>').join('') + '<button type="button" class="btn ghost sm" data-ae="' + esc(p.id) + '">' + I('plus') + 'تمرين</button></section>').join('') +
        '</div><div class="crd-nx"><button type="button" class="btn ghost" data-ap>' + I('plus') + 'يوم ثاني</button></div><label>راحة بين المجموعات<select name="rest">' + [45, 60, 90, 120, 180].map(x => '<option value="' + x + '"' + (x === R ? ' selected' : '') + '>' + (x < 60 ? x + ' ثانية' : x === 60 ? 'دقيقة' : x === 90 ? 'دقيقة ونص' : x === 120 ? 'دقيقتين' : '3 دقايق') + '</option>').join('') + '</select></label><details class="crd-set"><summary>بدّله بجدول جاهز</summary><div class="gym-t">' + Object.entries(T).map(([k, [n, h]]) => '<button type="button" data-tp="' + k + '"><b>' + n + '</b><small>' + h + '</small></button>').join('') + '</div></details><datalist id="gymLib2">' + LIB.map(x => '<option value="' + x + '">').join('') + '</datalist><footer class="sheet-f"><button class="btn" value="save">احفظ الجدول</button></footer></form>';
      d.querySelector('form').onsubmit = e => { e.preventDefault(); pull(); const w = find(wid); if (!w) return d.close(); P.forEach(p => { p.ex = p.ex.filter(x => x.n); }); w.plan = P.filter(p => p.ex.length); w.rest = R; S.save(); d.close(); MW.refresh(); MW.util.toast(w.plan.length ? 'انحفظ جدولك ✓' : 'الجدول فاضي'); };
      if (foc) { const i = d.querySelector(foc); if (i) { i.focus(); i.scrollIntoView({ block: 'nearest' }); } }
    };
    d.onclose = null; d.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const z = b.dataset, f = d.querySelector('form'), y = f.scrollTop, y2 = d.scrollTop; if (!('ap' in z || z.ae || z.re || z.rp || z.tp)) return; pull(); let foc = '';
      if ('ap' in z) { const id = 'p' + uid(); P.push({ id, n: 'اليوم ' + (P.length + 1), ex: [{ id: 'e' + uid(), n: '', s: 3, r: '8-12' }] }); foc = '[data-p="' + id + '"] [name=pn]'; } if (z.ae) { const id = 'e' + uid(); P.find(p => p.id === z.ae).ex.push({ id, n: '', s: 3, r: '8-12' }); foc = '[data-e="' + id + '"] [name=n]'; }
      if (z.re) P.forEach(p => { p.ex = p.ex.filter(x => x.id !== z.re); }); if (z.rp) P = P.filter(p => p.id !== z.rp); if (z.tp) P = make(z.tp); draw(foc); d.scrollTop = y2; d.querySelector('form').scrollTop = y;
    };
    draw(); d.showModal();
  }

  // ---------- التقدم ----------
  function histDlg(wid) {
    const d = sheet('gymHist', 'wide', HUE()); let cur = '', lim = 12;
    const draw = () => {
      const w = find(wid); if (!w) return d.close(); const N = []; w.log.slice().reverse().forEach(l => l.x.forEach(x => { if (!N.some(n => norm(n) === norm(x.n))) N.push(x.n); })); if (!N.length) return d.close(); if (!N.includes(cur)) cur = N[0];
      const pts = w.log.filter(l => l.x.some(x => norm(x.n) === norm(cur))).map(l => { const x = l.x.find(z => norm(z.n) === norm(cur)); const wt = x.s.some(t => set(t).w); return { d: l.d, v: Math.max(...x.s.map(t => wt ? set(t).w : set(t).r)), wt }; }).slice(-20), b = best(w, cur), hi = Math.max(...pts.map(p => p.v)), lo = Math.min(...pts.map(p => p.v)), px = i => pts.length > 1 ? 12 + i * 296 / (pts.length - 1) : 160, py = v => hi === lo ? 50 : 84 - (v - lo) / (hi - lo) * 64, mx = b.w ? Math.round(Math.max(...w.log.flatMap(l => l.x.filter(x => norm(x.n) === norm(cur)).flatMap(x => x.s.map(e1))))) : 0, fd = k => MW.util.fmtDay(k);
      d.innerHTML = '<form><header class="sheet-h"><h2>تقدمي</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header><label>التمرين<select name="x">' + N.map(n => '<option' + (n === cur ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></label>' +
        '<div class="gym-b"><div><small>رقمك القياسي</small><b>' + (b.w ? b.w + '<i>كجم × ' + b.r + '</i>' : b.r + '<i>مرة</i>') + '</b></div>' + (mx ? '<div><small>أقصى وزن لمرة وحدة (تقدير)</small><b>' + mx + '<i>كجم</i></b></div>' : '') + '</div>' +
        '<svg class="gym-c" viewBox="0 0 320 100" role="img" aria-label="' + esc(cur) + ': من ' + pts[0].v + ' إلى ' + pts[pts.length - 1].v + '">' + (pts.length > 1 ? '<path d="M' + pts.map((p, i) => px(i).toFixed(1) + ' ' + py(p.v).toFixed(1)).join('L') + '"/>' : '') + pts.map((p, i) => '<circle cx="' + px(i).toFixed(1) + '" cy="' + py(p.v).toFixed(1) + '" r="' + (i === pts.length - 1 ? 5 : 3.5) + '"><title>' + p.v + (p.wt ? ' كجم' : '') + ' · ' + p.d + '</title></circle>').join('') + '</svg><div class="gym-cx" dir="ltr"><span dir="rtl">' + fd(pts[0].d) + ' · ' + pts[0].v + '</span>' + (pts.length > 1 ? '<span dir="rtl">' + fd(pts[pts.length - 1].d) + ' · ' + pts[pts.length - 1].v + '</span>' : '') + '</div>' +
        '<ul class="gym-h">' + w.log.slice().reverse().slice(0, lim).map(l => '<li><div><b>' + esc(l.n) + '</b><small>' + fd(l.d) + ' · ' + mins(l.m) + (vol(l) ? ' · ' + kg(vol(l)) : '') + '</small><p>' + l.x.map(x => esc(x.n) + ' <span dir="ltr">' + x.s.map(t => show(t)).join(' · ') + '</span>').join('<br>') + '</p></div><button type="button" class="icon-btn" data-dl="' + esc(l.id) + '" aria-label="احذف تمرين ' + esc(l.n) + '">' + I('trash') + '</button></li>').join('') + '</ul>' + (w.log.length > lim ? '<button type="button" class="btn ghost" data-more>اعرض أكثر</button>' : '') + '<footer class="sheet-f"><button class="btn" value="ok">تم</button></footer></form>';
      const f = d.querySelector('form'); f.onsubmit = e => { e.preventDefault(); d.close(); }; f.x.onchange = () => { cur = f.x.value; draw(); };
    };
    d.onclose = () => MW.refresh(); d.onclick = e => { const b = e.target.closest('[data-dl]'); if (e.target.closest('[data-more]')) { lim += 30; return draw(); } if (!b) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.classList.add('warn'); b.textContent = 'احذف؟'; setTimeout(() => { if (b.isConnected) draw(); }, 3500); return; } const w = find(wid); w.log = w.log.filter(l => l.id !== b.dataset.dl); S.save(); draw(); };
    draw(); d.showModal();
  }

  // للمساعد: «بنش 80 كيلو 8 مرات»
  const SYN = { 'بنش': 'بنش برس', 'البنش': 'بنش برس', 'سكوات': 'سكوات', 'السكوات': 'سكوات', 'ديدلفت': 'ديدلفت', 'الديدلفت': 'ديدلفت', 'بايسبس': 'بايسبس بار', 'ترايسبس': 'ترايسبس حبل', 'كتف': 'ضغط كتف', 'لات': 'سحب أمامي' };
  const name = t => { const n = norm(t).replace(/^تمرين /, ''), w = Put.widget('gym') || {}, mine = [].concat(...(w.plan || []).map(p => p.ex.map(e => e.n)), ...(w.log || []).map(l => l.x.map(x => x.n))), L = [...new Set(mine.concat(LIB))], k = n.replace(/^ال/, ''); if (!n) return ''; return L.find(x => norm(x) === n || norm(x) === k) || (SYN[n] || SYN[k]) || L.find(x => k.length > 2 && norm(x).startsWith(k)) || ''; };
  window.MWGym = {
    name, best: n => { const w = Put.widget('gym'); return w && best(w, n); }, next: () => { const w = Put.widget('gym'); return w && next(w); }, did: () => { const w = Put.widget('gym'); return w && (w.log || []).find(l => l.d === today()); },
    start: () => { const w = Put.widget('gym'); if (w) MW.run(w.id, 'start', document.createElement('i')); },
    add: (n, kg, reps, sets) => {
      const { w } = Put.need('gym'), was = JSON.stringify([w.log, w.live || null]), b = best(w, n), s = Array.from({ length: Math.max(1, Math.min(10, sets || 1)) }, () => kg + 'x' + reps); w.log = w.log || [];
      if (w.live) { let x = w.live.x.find(z => norm(z.n) === norm(n)); if (!x) w.live.x.push(x = { id: 'e' + uid(), n, r: '8-12', s: [] }); s.forEach(t => { const i = x.s.findIndex(z => !set(z).ok); if (i < 0) x.s.push(t + 'x1'); else x.s[i] = t + 'x1'; }); }
      else { let l = w.log.find(z => z.d === today()); if (!l) w.log.push(l = { id: 'l' + uid(), d: today(), n: 'تمرين', m: 1, x: [] }); const x = l.x.find(z => norm(z.n) === norm(n)); if (x) x.s.push(...s); else l.x.push({ id: 'e' + uid(), n, s }); }
      return { pr: !!b && (kg > b.w || (kg === b.w && reps > b.r)), page: w.page || 'health', undo: () => { const z = find(w.id); if (!z) return; const [l, v] = JSON.parse(was); z.log = l || []; if (v) z.live = v; else delete z.live; } };
    }
  };
})();
