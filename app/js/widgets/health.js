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
      const fh = h => { const r = Math.round(h * 4) / 4; return String(Number.isInteger(r) ? r : r.toFixed(r * 4 % 2 ? 2 : 1)); };
      const goal = w.goal || 7.5, debt = got.reduce((s, v) => s + Math.max(0, goal - v), 0);
      const beds = ds.map(d => L[ymd(d)]).filter(Boolean).map(x => { const [h, m] = x.a.split(':').map(Number); let v = h * 60 + m; if (v < 12 * 60) v += 1440; return v; });
      const mb = beds.length ? beds.reduce((a, b) => a + b, 0) / beds.length : 0, cons = beds.length ? Math.round(beds.filter(v => Math.abs(v - mb) <= 30).length / beds.length * 100) : 0;
      const score = got.length ? Math.round(Math.min(100, avg / goal * 70 + cons * .3)) : 0;
      // متى أنام؟ دورات 90 دقيقة + 15 دقيقة لين تغفى (تقديري)
      const wake = w.wake || '06:30', [wh, wm] = wake.split(':').map(Number), wmin = wh * 60 + wm;
      const bedFor = c => { let v = wmin - c * 90 - 15; while (v < 0) v += 1440; return String(Math.floor(v / 60) % 24).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };
      return {
        meta: avg ? 'المعدل ' + fh(avg) + ' ساعة' : '',
        html: (got.length ? '<div class="sl-top"><div class="sl-sc" style="--s:' + score + '"><b>' + score + '</b><small>تقييم نومك</small></div><div class="sl-kp"><span><small>دين النوم هالأسبوع</small><b class="' + (debt > 3 ? 'late' : '') + '">' + (debt ? fh(debt) + ' ساعة' : 'ما عليك شي 👌') + '</b></span><span><small>انتظام وقت النوم</small><b>' + cons + '%</b></span></div></div>' : '') +
          '<div class="sl">' + ds.map((d, i) => '<div class="sl-c' + (i === 6 ? ' now' : '') + '"><i style="--h:' + Math.min(100, vals[i] / 10 * 100) + '%" class="' + (vals[i] && vals[i] < (w.goal || 7) - 1 ? 'low' : '') + '"></i><small>' + DN[d.getDay()].slice(0, 2) + '</small></div>').join('') + '<span class="sl-goal" style="--g:' + ((w.goal || 7.5) / 10 * 100) + '%"></span></div>' +
          '<div class="sl-cyc"><small>تبي تصحى ' + MW.util.timeIn('data-a="wake" data-on="change"', wake, 'وقت الصحيان') + ' مرتاح؟ نام الساعة:</small><div>' + [6, 5, 4].map(c => '<span' + (c === 5 ? ' class="best"' : '') + '><b>' + MW.util.fmtTime(bedFor(c)) + '</b><small>' + c + ' دورات · ' + (c * 1.5) + ' س</small></span>').join('') + '</div><small class="w-src">تقدير بدورات 90 دقيقة، والنوم يختلف من شخص لشخص.</small></div>' +
          '<form class="w-row sl-f" data-a="log"><span class="w-sub w-row">نمت ' + MW.util.timeIn('name="a"', t.a, 'نمت') + '</span><span class="w-sub w-row">صحيت ' + MW.util.timeIn('name="b"', t.b, 'صحيت') + '</span><button class="wb pri">سجّل</button></form>'
      };
    },
    act: { wake: (w, el) => { if (el.value) w.wake = el.value; }, log: (w, f) => { (w.log = w.log || {})[today()] = { a: f.a.value, b: f.b.value }; vibrate(20); } }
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
