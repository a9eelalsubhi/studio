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
    cat: 'health', name: 'الماء', icon: 'glass', hue: CYAN, hint: 'حلقة تتعبى، كاس وقارورة، وهدف على وزنك', title: 'الماء',
    render: (w, ctx) => {
      const s = waterGet(ctx.D), pct = Math.min(1, s.n / s.target), R = 34, C = 2 * Math.PI * R;
      const wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = ymd(d); return { n: (((ctx.D.habitLog || {})[k]) || {}).water || 0, l: 'حنثرخجس'[d.getDay()], t: i === 6 }; });
      let streak = 0; for (let i = 1; i < 60; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (((((ctx.D.habitLog || {})[ymd(d)]) || {}).water || 0) >= s.target) streak++; else break; }
      if (s.n >= s.target) streak++;
      const ml = s.n * 250, goalMl = s.target * 250;
      return {
        meta: streak > 1 ? '🔥 ' + streak + ' أيام' : '',
        html: '<div class="wt2"><div class="wt2-ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="' + R + '" class="bg"/><circle cx="40" cy="40" r="' + R + '" class="fg" style="stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + (C * (1 - pct)).toFixed(1) + '"/></svg>' +
          '<div class="wt2-c"><b>' + Math.round(pct * 100) + '%</b><small>' + (ml >= 1000 ? (ml / 1000).toFixed(ml % 1000 ? 2 : 0) + ' لتر' : ml + ' مل') + '</small></div></div>' +
          '<div class="wt2-side"><div class="wt2-btns"><button type="button" class="wt2-b" data-a="add" data-v="1"><span>🥛</span><b>كاس</b><small>250 مل</small></button><button type="button" class="wt2-b" data-a="add" data-v="2"><span>🧴</span><b>قارورة</b><small>500 مل</small></button></div>' +
          '<div class="w-row sp w-sub"><span>' + (s.n >= s.target ? 'خلّصت هدفك 💧 كفو' : 'باقي ' + (goalMl - ml >= 1000 ? ((goalMl - ml) / 1000).toFixed(2) + ' لتر' : (goalMl - ml) + ' مل')) + '</span><button type="button" class="wb sm ghost" data-a="add" data-v="-1" aria-label="تراجع">' + I('minus') + '</button></span></div></div></div>' +
          '<div class="wt2-wk">' + wk.map(x => '<div class="' + (x.t ? 'now' : '') + '"><i style="--h:' + Math.min(100, x.n / s.target * 100) + '%" class="' + (x.n >= s.target ? 'ok' : '') + '"></i><small>' + x.l + '</small></div>').join('') + '</div>' +
          (w.setGoal ? '<form class="w-form w-stack" data-a="goal"><label class="w-fl">وزنك (كيلو)<input type="number" inputmode="numeric" class="w-in" name="kg" placeholder="70"></label><label class="w-fl">أو الهدف بالكاسات<input type="number" class="w-in" name="g" value="' + s.target + '"></label><button class="wb pri">احفظ</button></form>'
            : '<button type="button" class="wb sm ghost" data-a="sg" style="align-self:flex-start">🎯 هدفي ' + s.target + ' كاسات (' + (goalMl / 1000).toFixed(1) + ' لتر)</button>')
      };
    },
    act: {
      add: (w, el, ctx) => { const s = waterGet(ctx.D); waterSet(ctx.D, s.n + +el.dataset.v); vibrate(15); if (s.n < s.target && s.n + +el.dataset.v >= s.target) MW.util.toast('خلّصت هدف الماء اليوم 💧'); },
      sg: w => { w.setGoal = true; },
      goal: (w, f, ctx) => { const kg = +f.kg.value, g = kg ? Math.round(kg * 35 / 250) : +f.g.value; if (!g) return false; const h = (ctx.D.habits || []).find(x => x.id === 'water'); if (h) h.target = Math.min(20, Math.max(4, g)); w.setGoal = false; MW.util.toast('هدفك ' + Math.min(20, Math.max(4, g)) + ' كاسات باليوم'); },
      // توافق مع الأزرار القديمة
      inc: (w, el, ctx) => { waterSet(ctx.D, waterGet(ctx.D).n + 1); }, dec: (w, el, ctx) => { waterSet(ctx.D, waterGet(ctx.D).n - 1); }, set: (w, el, ctx) => { waterSet(ctx.D, +el.dataset.v); }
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
          '<form class="w-row sl-f" data-a="log"><span class="w-sub w-row">نمت ' + MW.util.timeIn('name="a"', t.a, 'نمت') + '</span><span class="w-sub w-row">صحيت ' + MW.util.timeIn('name="b"', t.b, 'صحيت') + '</span><button class="wb pri">سجّل</button></form>'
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
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="اسم الدواء">' + MW.util.timeIn('name="time"', '09:00', 'الوقت') + '<button class="wb ic">' + I('plus') + '</button></form>'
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
  const ACTS = [['رياضة', '🏃'], ['عائلة', '👨‍👩‍👧'], ['ربع', '🧑‍🤝‍🧑'], ['نوم زين', '😴'], ['شغل', '💼'], ['دراسة', '📚'], ['صلاة بوقتها', '🕌'], ['قهوة', '☕'], ['طلعة', '🚗'], ['جوال كثير', '📱'], ['أكل صحي', '🥗'], ['قراءة', '📖']];
  MW.register('mood', {
    cat: 'health', name: 'المزاج', icon: 'smile', hue: 'var(--c-social)', hint: 'مزاجك ونشاطاتك، ونكتشف وش يسعدك', title: 'مزاجي',
    init: w => { w.log = {}; w.acts = {}; },
    render: w => {
      const L = w.log || {}, A = w.acts || {}, now = new Date(), y = now.getFullYear(), m = now.getMonth(), dim = new Date(y, m + 1, 0).getDate(), first = new Date(y, m, 1).getDay();
      const k0 = today(), cur = L[k0], view = w.view || 'm';
      // الاكتشاف: وش النشاط اللي يجي مع أحسن أيامك؟
      const days = Object.keys(L), avg = days.length ? days.reduce((s, k) => s + (4 - L[k]), 0) / days.length : 0;
      const by = {}; days.forEach(k => (A[k] || []).forEach(a => { by[a] = by[a] || [0, 0]; by[a][0] += 4 - L[k]; by[a][1]++; }));
      const best = Object.entries(by).filter(([, v]) => v[1] >= 3).map(([a, v]) => [a, v[0] / v[1]]).sort((p, q) => q[1] - p[1])[0];
      const insight = best && best[1] > avg + .3 ? 'أيامك أحلى لما: ' + (ACTS.find(x => x[0] === best[0]) || ['', ''])[1] + ' ' + best[0] : '';
      const cell = (k, label) => { const v = L[k]; return '<i' + (v != null ? ' style="--mc:' + MOODS[v][2] + '" class="on"' : k === k0 ? ' class="now"' : '') + ' title="' + label + (v != null ? ' · ' + MOODS[v][1] : '') + '"></i>'; };
      const month = '<div class="md-cal">' + [...Array(first)].map(() => '<i class="pad"></i>').join('') + [...Array(dim)].map((_, i) => cell(y + '-' + String(m + 1).padStart(2, '0') + '-' + String(i + 1).padStart(2, '0'), String(i + 1))).join('') + '</div>';
      const year = '<div class="md-yr">' + [...Array(12)].map((_, mo) => '<div><small>' + 'يفمأمييأسأند'[mo] + '</small>' + [...Array(new Date(y, mo + 1, 0).getDate())].map((_, d) => cell(y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(d + 1).padStart(2, '0'), (d + 1) + '/' + (mo + 1))).join('') + '</div>').join('') + '</div>';
      return {
        meta: days.length ? 'معدلك ' + MOODS[Math.max(0, Math.min(4, Math.round(4 - avg)))][0] : '',
        html: '<div class="md-pick">' + MOODS.map((x, i) => '<button type="button" data-a="set" data-v="' + i + '" class="' + (cur === i ? 'on' : '') + '" style="--mc:' + x[2] + '" aria-label="' + x[1] + '"><span>' + x[0] + '</span><small>' + x[1] + '</small></button>').join('') + '</div>' +
          (cur != null ? '<div class="md-acts"><small class="w-sub">وش سويت اليوم؟</small><div>' + ACTS.map(([a, ic]) => '<button type="button" data-a="act" data-v="' + a + '" class="' + ((A[k0] || []).includes(a) ? 'on' : '') + '">' + ic + ' ' + a + '</button>').join('') + '</div></div>' : '') +
          (insight ? '<div class="md-ins">💡 ' + esc(insight) + '</div>' : '') +
          '<div class="w-seg md-tabs"><button type="button" data-a="view" data-v="m" class="' + (view === 'm' ? 'on' : '') + '">الشهر</button><button type="button" data-a="view" data-v="y" class="' + (view === 'y' ? 'on' : '') + '">السنة بالبكسل</button></div>' +
          (view === 'y' ? year : month)
      };
    },
    act: {
      set: (w, el) => { (w.log = w.log || {})[today()] = +el.dataset.v; vibrate(15); },
      act: (w, el) => { w.acts = w.acts || {}; const a = w.acts[today()] = w.acts[today()] || [], v = el.dataset.v, i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); },
      view: (w, el) => { w.view = el.dataset.v; }
    }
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
    cat: 'health', name: 'الصيام المتقطع', icon: 'fast', hue: 'var(--amber)', hint: 'عداد 16:8', title: 'الصيام المتقطع', tick: 30,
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
