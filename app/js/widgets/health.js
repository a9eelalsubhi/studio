/* ============ أقسام الصحة ============ */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate, bar } = MW.util;
  const I = window.MWI;
  const MINT = 'var(--mint)', CYAN = 'var(--cyan)';
  const lastDays = n => [...Array(n)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return d; });
  const DN = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  // ---------- الماء (مربوط بعادة الماء عشان الوكيل يسجل فيها) ----------
  function waterGet(D) { const h = (D.habits || []).find(x => x.id === 'water'); const k = today(); return { n: ((D.habitLog || {})[k] || {}).water || 0, target: (h && h.target) || 8 }; }
  function waterSet(D, n) { D.habitLog = D.habitLog || {}; const k = today(); D.habitLog[k] = D.habitLog[k] || {}; D.habitLog[k].water = Math.max(0, n); }
  MW.register('water', {
    cat: 'health', name: 'الماء', icon: 'glass', hue: CYAN, hint: 'كاسات تتعبى قدامك', title: 'الماء',
    render: (w, ctx) => {
      const s = waterGet(ctx.D);
      const glass = i => '<button type="button" class="wt-g' + (i < s.n ? ' full' : '') + '" data-a="set" data-v="' + (i < s.n ? i : i + 1) + '" aria-label="كاس ' + (i + 1) + '"><svg viewBox="0 0 24 32"><defs><clipPath id="wc' + w.id + i + '"><path d="M3 2h18l-2.2 26a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z"/></clipPath></defs>' +
        '<g clip-path="url(#wc' + w.id + i + ')"><rect class="wt-w" x="0" y="' + (i < s.n ? 9 : 32) + '" width="24" height="24"/></g><path class="wt-o" d="M3 2h18l-2.2 26a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8z"/></svg></button>';
      return {
        meta: NUM(s.n) + '/' + NUM(s.target),
        html: '<div class="wt">' + [...Array(s.target)].map((_, i) => glass(i)).join('') + '</div>' +
          '<div class="w-row sp"><span class="w-sub">' + (s.n >= s.target ? 'خلصت هدفك اليوم 💧' : 'باقي ' + NUM(s.target - s.n) + ' كاسات · ' + NUM((s.target - s.n) * 250) + ' مل') + '</span><span class="w-row"><button type="button" class="wb ic" data-a="dec" aria-label="نقص">' + I('minus') + '</button><button type="button" class="wb pri" data-a="inc">' + I('plus') + 'كاس</button></span></div>'
      };
    },
    act: {
      inc: (w, el, ctx) => { const s = waterGet(ctx.D); waterSet(ctx.D, s.n + 1); vibrate(15); },
      dec: (w, el, ctx) => { waterSet(ctx.D, waterGet(ctx.D).n - 1); },
      set: (w, el, ctx) => { waterSet(ctx.D, +el.dataset.v); vibrate(10); }
    }
  });

  // ---------- النوم ----------
  const hrs = (a, b) => { const [h1, m1] = a.split(':').map(Number), [h2, m2] = b.split(':').map(Number); let d = (h2 * 60 + m2) - (h1 * 60 + m1); if (d <= 0) d += 1440; return d / 60; };
  MW.register('sleep', {
    cat: 'health', name: 'النوم', icon: 'moon', hue: 'var(--violet)', hint: 'متى نمت ومتى صحيت، ومعدل الأسبوع', title: 'النوم',
    init: w => { w.log = {}; w.goal = 7.5; },
    render: w => {
      const L = w.log || {}, ds = lastDays(7), vals = ds.map(d => L[ymd(d)] ? hrs(L[ymd(d)].a, L[ymd(d)].b) : 0);
      const got = vals.filter(Boolean), avg = got.length ? got.reduce((a, b) => a + b, 0) / got.length : 0;
      const t = L[today()] || { a: '23:30', b: '06:30' };
      const fh = h => NUM(Math.floor(h)) + (h % 1 >= .25 ? (h % 1 >= .75 ? '¾' : '½') : '');
      return {
        meta: avg ? 'المعدل ' + fh(avg) + ' ساعة' : '',
        html: '<div class="sl">' + ds.map((d, i) => '<div class="sl-c' + (i === 6 ? ' now' : '') + '"><i style="--h:' + Math.min(100, vals[i] / 10 * 100) + '%" class="' + (vals[i] && vals[i] < (w.goal || 7) - 1 ? 'low' : '') + '"></i><small>' + DN[d.getDay()].slice(0, 2) + '</small></div>').join('') + '<span class="sl-goal" style="--g:' + ((w.goal || 7.5) / 10 * 100) + '%"></span></div>' +
          '<form class="w-row sl-f" data-a="log"><label class="w-sub">نمت<input type="time" class="w-in" name="a" value="' + t.a + '"></label><label class="w-sub">صحيت<input type="time" class="w-in" name="b" value="' + t.b + '"></label><button class="wb pri">سجّل</button></form>'
      };
    },
    act: { log: (w, f) => { (w.log = w.log || {})[today()] = { a: f.a.value, b: f.b.value }; vibrate(20); } }
  });

  // ---------- الخطوات ----------
  MW.register('steps', {
    cat: 'health', name: 'الخطوات والمشي', icon: 'steps', hue: MINT, hint: 'هدف يومي للمشي', title: 'الخطوات',
    init: w => { w.log = {}; w.goal = 8000; },
    render: w => {
      const n = (w.log || {})[today()] || 0, g = w.goal || 8000;
      let streak = 0; for (let d = new Date(); ((w.log || {})[ymd(d)] || 0) >= g; d.setDate(d.getDate() - 1)) streak++;
      return {
        meta: streak > 1 ? NUM(streak) + ' أيام متتالية 🔥' : '',
        html: '<div class="w-big">' + NUM(n.toLocaleString('en-US')) + '<small>من ' + NUM(g.toLocaleString('en-US')) + ' خطوة</small></div>' + bar(n, g) +
          '<div class="w-sub">' + (n >= g ? 'وصلت هدفك 👏' : '≈ ' + NUM(Math.round((g - n) * 0.75 / 100) / 10) + ' كم باقية') + '</div>' +
          '<div class="w-row">' + [1000, 2000, 5000].map(v => '<button type="button" class="wb" data-a="add" data-v="' + v + '">+' + NUM(v / 1000) + ' ألف</button>').join('') + '<button type="button" class="wb" data-a="edit">' + I('edit') + 'العدد</button></div>'
      };
    },
    act: {
      add: (w, el) => { (w.log = w.log || {})[today()] = ((w.log || {})[today()] || 0) + +el.dataset.v; },
      edit: w => { const v = prompt('عدد خطواتك اليوم:', (w.log || {})[today()] || 0); if (v != null && !isNaN(+v)) (w.log = w.log || {})[today()] = Math.max(0, +v); const g = prompt('هدفك اليومي:', w.goal); if (g && !isNaN(+g)) w.goal = +g; }
    }
  });

  // ---------- الأدوية ----------
  const fmtT = t => { const [h, m] = t.split(':').map(Number); return NUM((h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '')) + ' ' + (h < 12 ? 'الصبح' : h < 17 ? 'الظهر' : 'بالليل'); };
  MW.register('meds', {
    cat: 'health', name: 'الأدوية', icon: 'pill', hue: 'var(--c-sport)', hint: 'مواعيد الأدوية وتذكير', title: 'أدويتي', tick: 60,
    init: w => { w.items = []; w.taken = {}; },
    render: w => {
      const now = new Date(), cur = now.getHours() * 60 + now.getMinutes(), tk = (w.taken || {})[today()] || {};
      const its = (w.items || []).slice().sort((a, b) => a.time.localeCompare(b.time));
      const next = its.find(x => !tk[x.id]);
      return {
        meta: next ? 'التالي ' + fmtT(next.time) : its.length ? 'خلصت أدوية اليوم ✓' : '',
        html: '<ul class="w-list">' + its.map(x => { const [h, m] = x.time.split(':').map(Number), late = !tk[x.id] && h * 60 + m < cur; return '<li class="' + (tk[x.id] ? 'done' : '') + '"><button type="button" class="w-tick' + (tk[x.id] ? ' on' : '') + '" data-a="take" data-id="' + x.id + '">' + I('check') + '</button><span>' + esc(x.t) + '</span><small' + (late ? ' style="color:var(--bad,#ff7a7a)"' : '') + '>' + fmtT(x.time) + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>'; }).join('') + '</ul>' +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="اسم الدواء"><input type="time" class="w-in" name="time" value="09:00" style="flex:0 0 auto"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: {
      take: (w, el) => { w.taken = w.taken || {}; const d = w.taken[today()] = w.taken[today()] || {}; d[el.dataset.id] = !d[el.dataset.id]; for (const k of Object.keys(w.taken)) if (k < ymd(new Date(Date.now() - 7 * 864e5))) delete w.taken[k]; },
      del: MW.listAct.del,
      add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, time: f.time.value || '09:00' }); if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }
    }
  });

  // ---------- المزاج ----------
  const MOODS = [['😄', 'رايق', '#7be0a6'], ['🙂', 'زين', '#9fd3ff'], ['😐', 'عادي', '#d8c3a5'], ['😔', 'متضايق', '#b4a0e6'], ['😣', 'تعبان', '#ff8a8a']];
  MW.register('mood', {
    cat: 'health', name: 'المزاج', icon: 'smile', hue: 'var(--c-social)', hint: 'إيموجي يومي، وشهرك ملون', title: 'مزاجي',
    init: w => { w.log = {}; },
    render: w => {
      const L = w.log || {}, now = new Date(), y = now.getFullYear(), m = now.getMonth(), dim = new Date(y, m + 1, 0).getDate(), first = new Date(y, m, 1).getDay();
      const cur = L[today()];
      const counts = MOODS.map((_, i) => Object.entries(L).filter(([k, v]) => k.startsWith(y + '-' + String(m + 1).padStart(2, '0')) && v === i).length);
      const top = counts.indexOf(Math.max(...counts));
      return {
        meta: Math.max(...counts) ? 'أغلب شهرك ' + MOODS[top][1] : '',
        html: '<div class="md-pick">' + MOODS.map((x, i) => '<button type="button" data-a="set" data-v="' + i + '" class="' + (cur === i ? 'on' : '') + '" style="--mc:' + x[2] + '" aria-label="' + x[1] + '"><span>' + x[0] + '</span><small>' + x[1] + '</small></button>').join('') + '</div>' +
          '<div class="md-cal">' + [...Array(first)].map(() => '<i class="pad"></i>').join('') + [...Array(dim)].map((_, i) => { const k = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(i + 1).padStart(2, '0'), v = L[k]; return '<i' + (v != null ? ' style="--mc:' + MOODS[v][2] + '" class="on"' : (i + 1 === now.getDate() ? ' class="now"' : '')) + ' title="' + (i + 1) + '"></i>'; }).join('') + '</div>'
      };
    },
    act: { set: (w, el) => { (w.log = w.log || {})[today()] = +el.dataset.v; vibrate(15); } }
  });

  // ---------- الوزن ----------
  MW.register('weight', {
    cat: 'health', name: 'الوزن', icon: 'scale', hue: 'var(--blue)', hint: 'سجل وزنك وشوف الرسم', title: 'الوزن',
    init: w => { w.log = []; w.goal = 0; },
    render: w => {
      const L = (w.log || []).slice(-30), last = L[L.length - 1], first = L[0];
      let chart = '<div class="w-empty">سجل وزنك أول مرة 👇</div>';
      if (L.length > 1) {
        const vs = L.map(x => x.v).concat(w.goal ? [w.goal] : []), mn = Math.min(...vs) - .5, mx = Math.max(...vs) + .5, W = 300, H = 90;
        const X = i => (W - (i / (L.length - 1)) * W).toFixed(1), Y = v => (H - (v - mn) / (mx - mn) * H).toFixed(1);
        const pts = L.map((x, i) => X(i) + ',' + Y(x.v)).join(' ');
        chart = '<svg class="wg" viewBox="0 0 300 96" preserveAspectRatio="none"><defs><linearGradient id="wgf' + w.id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
          (w.goal ? '<line x1="0" x2="300" y1="' + Y(w.goal) + '" y2="' + Y(w.goal) + '" class="wg-goal"/>' : '') +
          '<polygon points="' + pts + ' ' + X(L.length - 1) + ',96 0,96" fill="url(#wgf' + w.id + ')"/><polyline points="' + pts + '" class="wg-l"/><circle cx="' + X(L.length - 1) + '" cy="' + Y(last.v) + '" r="4" class="wg-d"/></svg>';
      }
      const diff = last && first ? last.v - first.v : 0;
      return {
        meta: L.length > 1 ? (diff <= 0 ? 'نزلت ' : 'زدت ') + NUM(Math.abs(diff).toFixed(1)) + ' كجم' : '',
        html: (last ? '<div class="w-big">' + NUM(last.v) + '<small>كجم' + (w.goal ? ' · الهدف ' + NUM(w.goal) : '') + '</small></div>' : '') + chart +
          '<form class="w-form" data-a="add"><input type="number" step="0.1" class="w-in" name="v" placeholder="وزن اليوم"><input type="number" step="0.5" class="w-in" name="g" placeholder="الهدف" value="' + (w.goal || '') + '"><button class="wb pri">سجّل</button></form>'
      };
    },
    act: { add: (w, f) => { const v = +f.v.value; if (f.g.value) w.goal = +f.g.value; if (!v) return; w.log = (w.log || []).filter(x => x.d !== today()); w.log.push({ d: today(), v }); } }
  });

  // ---------- الصيام المتقطع ----------
  MW.register('ifast', {
    cat: 'health', name: 'الصيام المتقطع', icon: 'fast', hue: 'var(--amber)', hint: 'عداد ١٦:٨', title: 'الصيام المتقطع', tick: 30,
    init: w => { w.h = 16; w.start = null; },
    render: w => {
      const on = !!w.start, el = on ? (Date.now() - w.start) / 3600000 : 0, p = Math.min(1, el / w.h), R = 50, C = 2 * Math.PI * R;
      const end = on ? new Date(w.start + w.h * 3600000) : null;
      const hm = h => NUM(Math.floor(h)) + ':' + NUM(String(Math.floor((h % 1) * 60)).padStart(2, '0'));
      return {
        meta: NUM(w.h) + ':' + NUM(24 - w.h),
        html: '<div class="if"><div class="fc-dial" style="width:120px;height:120px"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="' + R + '" class="fc-bg"/><circle cx="60" cy="60" r="' + R + '" class="fc-fg" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - p)).toFixed(1) + '"/></svg><b style="font-size:26px">' + (on ? hm(el) : '—') + '</b></div>' +
          '<div class="w-sub" style="text-align:center">' + (!on ? 'ابدأ الصيام بعد آخر وجبة' : p >= 1 ? 'خلص صيامك 👏 تقدر تاكل' : 'يخلص ' + (end.getHours() % 12 || 12) + ':' + String(end.getMinutes()).padStart(2, '0') + (end.getHours() < 12 ? ' الصبح' : ' المسا') + ' · باقي ' + hm(w.h - el)) + '</div>' +
          '<div class="w-row" style="justify-content:center">' + (on ? '<button type="button" class="wb" data-a="stop">أنهِ الصيام</button>' : '<button type="button" class="wb pri" data-a="go">' + I('play') + 'ابدأ</button>') +
          '<div class="w-seg">' + [14, 16, 18].map(h => '<button type="button" data-a="h" data-v="' + h + '" class="' + (w.h === h ? 'on' : '') + '">' + NUM(h) + '</button>').join('') + '</div></div></div>'
      };
    },
    act: { go: w => { w.start = Date.now(); }, stop: w => { w.start = null; }, h: (w, el) => { w.h = +el.dataset.v; } }
  });
})();
