/* ============ أقسام الصحة ============ */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate, bar } = MW.util;
  const I = window.MWI;
  const MINT = 'var(--mint)', CYAN = 'var(--cyan)';
  const lastDays = n => [...Array(n)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i)); return d; });
  const DN = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  // ---------- الماء (مربوط بعادة الماء عشان الوكيل يسجل فيها) ----------
  function waterGet(D) { const h = (D.habits || []).find(x => x.id === 'water'); const k = today(); return { n: ((D.habitLog || {})[k] || {}).water || 0, target: (h && h.target) || D.waterGoal || 8 }; }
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
        meta: streak > 1 ? I('flame') + MW.util.dn(streak) : '',
        html: '<div class="wt2"><div class="wt2-ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="' + R + '" class="bg"/><circle cx="40" cy="40" r="' + R + '" class="fg" style="stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + (C * (1 - pct)).toFixed(1) + '"/></svg>' +
          '<div class="wt2-c"><b>' + Math.round(pct * 100) + '%</b><small>' + (ml >= 1000 ? (ml / 1000).toFixed(ml % 1000 ? 2 : 0) + ' لتر' : ml + ' مل') + '</small></div></div>' +
          '<div class="wt2-side"><div class="wt2-btns"><button type="button" class="wt2-b" data-a="add" data-v="1"><span>' + I('glass') + '</span><b>كاس</b><small>250 مل</small></button><button type="button" class="wt2-b" data-a="add" data-v="2"><span>' + I('bottle') + '</span><b>قارورة</b><small>500 مل</small></button></div>' +
          '<div class="w-row sp w-sub"><span>' + (s.n >= s.target ? 'خلّصت هدفك، كفو' : 'باقي ' + (goalMl - ml >= 1000 ? ((goalMl - ml) / 1000).toFixed(2) + ' لتر' : (goalMl - ml) + ' مل')) + '</span><button type="button" class="wb sm ghost" data-a="add" data-v="-1" aria-label="تراجع">' + I('minus') + '</button></div></div></div>' +
          '<div class="wt2-wk">' + wk.map(x => '<div class="' + (x.t ? 'now' : '') + '"><i style="--h:' + Math.min(100, x.n / s.target * 100) + '%" class="' + (x.n >= s.target ? 'ok' : '') + '"></i><small>' + x.l + '</small></div>').join('') + '</div>' +
          (w.setGoal ? '<form class="w-form w-stack" data-a="goal"><label class="w-fl">وزنك (كيلو)<input type="number" inputmode="numeric" class="w-in" name="kg" placeholder="70"></label><label class="w-fl">أو الهدف بالكاسات<input type="number" class="w-in" name="g" value="' + s.target + '"></label><button class="wb pri">احفظ</button></form>'
            : '<button type="button" class="wb sm ghost" data-a="sg" style="align-self:flex-start">' + I('flag') + 'هدفي ' + s.target + ' كاسات (' + (goalMl / 1000).toFixed(1) + ' لتر)</button>')
      };
    },
    act: {
      add: (w, el, ctx) => { const s = waterGet(ctx.D); waterSet(ctx.D, s.n + +el.dataset.v); vibrate(15); if (s.n < s.target && s.n + +el.dataset.v >= s.target) MW.util.toast('خلّصت هدف الماء اليوم 💧'); },
      sg: w => { w.setGoal = true; },
      goal: (w, f, ctx) => { const kg = +f.kg.value, g = kg ? Math.round(kg * 35 / 250) : +f.g.value; if (!(g > 0)) { MW.util.toast('اكتب وزنك أو عدد الكاسات'); return false; } const h = (ctx.D.habits || []).find(x => x.id === 'water'); ctx.D.waterGoal = Math.min(20, Math.max(4, g)); if (h) h.target = ctx.D.waterGoal; w.setGoal = false; MW.util.toast('هدفك ' + Math.min(20, Math.max(4, g)) + ' كاسات باليوم'); },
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
        html: (got.length ? '<div class="sl-top"><div class="sl-sc" style="--s:' + score + '"><b>' + score + '</b><small>تقييم نومك</small></div><div class="sl-kp"><span><small>دين النوم هالأسبوع</small><b class="' + (debt > 3 ? 'late' : '') + '">' + (debt ? fh(debt) + ' ساعة' : 'ما عليك شي') + '</b></span><span><small>انتظام وقت النوم</small><b>' + cons + '%</b></span></div></div>' : '') +
          '<div class="sl">' + ds.map((d, i) => '<div class="sl-c' + (i === 6 ? ' now' : '') + '"><i style="--h:' + Math.min(100, vals[i] / 10 * 100) + '%" class="' + (vals[i] && vals[i] < (w.goal || 7) - 1 ? 'low' : '') + '"></i><small>' + 'حنثرخجس'[d.getDay()] + '</small></div>').join('') + '<span class="sl-goal" style="--g:' + ((w.goal || 7.5) / 10 * 100) + '%"></span></div>' +
          '<div class="sl-cyc"><small>تبي تصحى ' + MW.util.timeIn('data-a="wake" data-on="change"', wake, 'وقت الصحيان') + ' مرتاح؟ نام الساعة:</small><div>' + [6, 5, 4].map(c => '<span' + (c === 5 ? ' class="best"' : '') + '><b>' + MW.util.fmtTime(bedFor(c)) + '</b><small>' + c + ' دورات · ' + (c * 1.5) + ' س</small></span>').join('') + '</div><small class="w-src">تقدير بدورات 90 دقيقة، والنوم يختلف من شخص لشخص.</small></div>' +
          '<form class="w-row sl-f" data-a="log"><span class="w-sub w-row">نمت ' + MW.util.timeIn('name="a"', t.a, 'نمت') + '</span><span class="w-sub w-row">صحيت ' + MW.util.timeIn('name="b"', t.b, 'صحيت') + '</span><button class="wb pri">سجّل</button></form>'
      };
    },
    act: { wake: (w, el) => { if (el.value) w.wake = el.value; }, log: (w, f) => { (w.log = w.log || {})[today()] = { a: f.a.value, b: f.b.value }; vibrate(20); } }
  });

  // ---------- الخطوات ----------
  const ui = {}; // نماذج مفتوحة على هذا الجهاز بس
  MW.register('steps', {
    cat: 'health', name: 'الخطوات والمشي', icon: 'steps', hue: MINT, hint: 'هدف يومي، وأسبوعك بالرسم', title: 'الخطوات',
    init: w => { w.log = {}; w.goal = 8000; },
    render: w => {
      const L = w.log || {}, n = L[today()] || 0, g = w.goal || 8000, f = x => x.toLocaleString('en-US');
      const wk = lastDays(7).map(d => ({ n: L[ymd(d)] || 0, l: 'حنثرخجس'[d.getDay()] })), mx = Math.max(g * 1.15, ...wk.map(x => x.n)), had = wk.filter(x => x.n);
      let streak = 0; const d = new Date(); if (n < g) d.setDate(d.getDate() - 1); for (; (L[ymd(d)] || 0) >= g; d.setDate(d.getDate() - 1)) streak++;
      const avg = had.length ? Math.round(had.reduce((s, x) => s + x.n, 0) / had.length) : 0, best = Math.max(0, ...Object.values(L));
      return {
        meta: streak > 1 ? I('flame') + (streak === 2 ? 'يومين متتاليين' : streak + (streak <= 10 ? ' أيام' : ' يوم') + ' متتالية') : '',
        html: '<div class="w-big">' + f(n) + '<small>من ' + f(g) + ' خطوة</small></div>' +
          '<div class="w-sub">' + (n >= g ? 'وصلت هدفك' : 'باقي ' + f(g - n) + ' خطوة، تقريباً ' + Math.max(.1, Math.round((g - n) * 0.75 / 100) / 10) + ' كم') + '</div>' +
          '<div class="wkb" style="--g:' + (g / mx * 100).toFixed(1) + '%"><span class="wkb-g"></span>' + wk.map((x, i) => '<div class="' + (i === 6 ? 'now' : '') + '" title="' + f(x.n) + '"><i style="--h:' + (x.n / mx * 100).toFixed(1) + '%" class="' + (x.n >= g ? 'ok' : '') + '"></i></div>').join('') + '</div><div class="wkb-l">' + wk.map((x, i) => '<small class="' + (i === 6 ? 'now' : '') + '">' + x.l + '</small>').join('') + '</div>' +
          (had.length > 1 ? '<div class="w-row sp w-sub"><span>معدل أسبوعك ' + f(avg) + '</span><span>أعلى يوم ' + f(best) + '</span></div>' : '') +
          (ui[w.id] ? '<form class="w-form w-stack" data-a="save"><label class="w-fl">خطواتك اليوم<input type="number" inputmode="numeric" min="0" class="w-in" name="n" value="' + (n || '') + '" placeholder="من ساعتك أو جوالك"></label><label class="w-fl">هدفك اليومي<input type="number" inputmode="numeric" min="500" class="w-in" name="g" value="' + g + '"></label><button class="wb pri">احفظ</button></form>'
            : '<div class="w-row">' + [1000, 2000, 5000].map(v => '<button type="button" class="wb" data-a="add" data-v="' + v + '">+' + v / 1000 + ' ألف</button>').join('') + '<button type="button" class="wb" data-a="edit">' + I('edit') + 'العدد والهدف</button></div>')
      };
    },
    act: {
      add: (w, el) => { const L = w.log = w.log || {}, was = L[today()] || 0; L[today()] = was + +el.dataset.v; vibrate(15); if (was < w.goal && L[today()] >= w.goal) MW.util.toast('وصلت هدف الخطوات'); },
      edit: w => { ui[w.id] = 1; },
      save: (w, f) => { if (f.n.value !== '') (w.log = w.log || {})[today()] = Math.max(0, Math.round(+f.n.value)); if (+f.g.value >= 500) w.goal = Math.round(+f.g.value); delete ui[w.id]; }
    }
  });

  // ---------- الأدوية ----------
  // الدواء: { id, t, time | times:[], per, stock, on, ot } · ot = ساعة الإضافة، عشان جرعات قبلها ما تنحسب فايتة
  const medTimes = x => x.times && x.times.length ? x.times : [x.time || '09:00'];
  const medKey = (x, t) => x.times && x.times.length ? x.id + '@' + t : x.id;
  const doses = (w, day) => (w.items || []).filter(x => !x.on || x.on <= day).flatMap(x => medTimes(x).filter(t => x.on !== day || !x.ot || t >= x.ot).map(t => ({ x, t, k: medKey(x, t) }))).sort((a, b) => a.t.localeCompare(b.t));
  const medPart = t => { const h = +t.slice(0, 2); return h >= 4 && h < 12 ? 'الصبح' : h >= 12 && h < 17 ? 'الظهر والعصر' : h >= 17 && h < 21 ? 'المغرب والعشاء' : 'الليل'; };
  const dayN = n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n + (n <= 10 ? ' أيام' : ' يوم');
  const pills = n => n === 1 ? 'حبة وحدة' : n === 2 ? 'حبتين' : n + (n <= 10 && Number.isInteger(n) ? ' حبات' : ' حبة');
  const runOut = x => x.stock == null ? null : Math.floor(x.stock / ((x.per || 1) * medTimes(x).length));
  MW.register('meds', {
    today: w => {
      const T = today(), tk = (w.taken || {})[T] || {}, now = new Date();
      return doses(w, T).filter(d => !tk[d.k]).map(d => { const [a, b] = d.t.split(':').map(Number), at = new Date(); at.setHours(a, b, 0, 0); return { at, t: d.x.t, s: d.x.per && d.x.per !== 1 ? pills(d.x.per) : '', late: now - at > 60000, act: 'take', data: { k: d.k, id: d.x.id }, lbl: 'أخذت ' + d.x.t }; });
    },
    cat: 'health', name: 'الأدوية', icon: 'pill', hue: 'var(--c-sport)', hint: 'جرعات اليوم، وكم باقي بالعلبة', title: 'أدويتي', tick: 60,
    init: w => { w.items = []; w.taken = {}; },
    render: w => {
      const T = today(), now = new Date(), cur = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      const tk = (w.taken || {})[T] || {}, ds = doses(w, T), next = ds.find(d => !tk[d.k]), dn = ds.filter(d => tk[d.k]).length;
      const groups = []; ds.forEach(d => { const p = medPart(d.t), g = groups.find(z => z[0] === p); if (g) g[1].push(d); else groups.push([p, [d]]); });
      const low = (w.items || []).filter(x => runOut(x) != null && runOut(x) <= 3);
      const wk = lastDays(7).map(d => { const k = ymd(d), a = doses(w, k), t = (w.taken || {})[k] || {}, n = a.filter(z => t[z.k]).length; return { l: 'حنثرخجس'[d.getDay()], s: !a.length ? 'na' : n >= a.length ? 'ok' : n ? 'half' : 'no' }; });
      return {
        meta: next ? dn + '/' + ds.length + ' · التالي ' + MW.util.fmtTime(next.t) : ds.length ? 'خلصت أدوية اليوم ✓' : '',
        html: low.map(x => '<div class="w-tip warn">' + (x.stock <= 0 ? '«' + esc(x.t) + '» خلص من عندك' : '«' + esc(x.t) + '» باقي له ' + pills(x.stock) + (runOut(x) ? '، تكفي ' + dayN(runOut(x)) : '، ما تكفي يوم كامل')) + '</div>').join('') +
          groups.map(([p, a]) => '<div class="md-g"><small>' + p + '</small>' + a.map(d => { const on = !!tk[d.k], late = !on && d.t < cur; return '<button type="button" class="md-d' + (on ? ' on' : '') + (late ? ' late' : '') + '" data-a="take" data-k="' + esc(d.k) + '" data-id="' + d.x.id + '" aria-pressed="' + on + '"><span class="md-c">' + I(on ? 'check' : 'pill') + '</span><b>' + esc(d.x.t) + (d.x.per > 1 || d.x.per < 1 ? ' <em>' + pills(d.x.per) + '</em>' : '') + '</b><small>' + (late ? 'فات · ' : '') + MW.util.fmtTime(d.t) + '</small></button>'; }).join('') + '</div>').join('') +
          ((w.items || []).length ? '<div class="md-w">' + wk.map((x, i) => '<span class="' + x.s + (i === 6 ? ' now' : '') + '"><i></i><small>' + x.l + '</small></span>').join('') + '</div>' +
            '<ul class="w-list md-l">' + w.items.map(x => '<li><span>' + esc(x.t) + '</span><small>' + (x.stock == null ? 'ما كتبت كم باقي' : 'باقي ' + pills(x.stock)) + '</small><button type="button" class="wb sm" data-a="fill" data-id="' + x.id + '">' + (x.stock == null ? 'كم عندك؟' : '+ علبة') + '</button><button type="button" class="w-x" data-a="del" data-id="' + x.id + '" aria-label="احذف">' + I('x') + '</button></li>').join('') + '</ul>' : '') +
          (ui[w.id] && ui[w.id] !== '+' ? '<form class="w-form w-stack" data-a="stock"><label class="w-fl">كم حبة تزيد من «' + esc((w.items.find(x => x.id === ui[w.id]) || {}).t || '') + '»؟<input type="number" inputmode="numeric" min="1" step="any" class="w-in" name="n" placeholder="30"></label><button class="wb pri">أضف</button><button type="button" class="wb" data-a="nofill">إلغاء</button></form>' :
            (w.items || []).length && !ui[w.id] ? '<button type="button" class="wb" data-a="open" style="align-self:flex-start">' + I('plus') + 'دواء ثاني</button>' :
            '<form class="w-form w-stack md-f" data-a="add"><label class="w-fl" style="flex-basis:100%">الدواء<input class="w-in" name="t" placeholder="اسم الدواء"></label><div class="md-ts">' + MW.util.timeIn('name="time"', '09:00', 'الوقت') + '<button type="button" class="wb sm" data-a="more">+ وقت ثاني</button></div><label class="w-fl">كم حبة كل مرة<input type="number" inputmode="decimal" min="0.25" step="any" class="w-in" name="per" value="1"></label><label class="w-fl">كم باقي بالعلبة<input type="number" inputmode="numeric" min="0" step="any" class="w-in" name="stock" placeholder="اختياري"></label><button class="wb pri">' + I('plus') + 'أضف</button>' + ((w.items || []).length ? '<button type="button" class="wb" data-a="nofill">إلغاء</button>' : '') + '</form>') +
          '<div class="w-src">نذكرك وقت الجرعة لما يكون التطبيق مفتوح. لا تعتمد عليه لحاله في دواء ما ينفع يتأخر.</div>'
      };
    },
    act: {
      take: (w, el) => {
        w.taken = w.taken || {}; const d = w.taken[today()] = w.taken[today()] || {}, k = el.dataset.k, x = w.items.find(i => i.id === el.dataset.id), was = d[k];
        if (was) { delete d[k]; if (x && x.stock != null) x.stock = +(x.stock + (+was.u || 0)).toFixed(2); } // نرجّع اللي انخصم بالضبط
        else { const u = x && x.stock != null ? Math.min(x.stock, x.per || 1) : 0; d[k] = { u }; if (u) x.stock = +(x.stock - u).toFixed(2); }
        vibrate(was ? 8 : 25);
        for (const kk of Object.keys(w.taken)) if (kk < ymd(new Date(Date.now() - 7 * 864e5))) delete w.taken[kk];
      },
      del: (w, el, ctx) => { const x = w.items.find(i => i.id === el.dataset.id); if (!x || !confirm('تحذف «' + x.t + '»؟')) return false; return MW.listAct.del(w, el, ctx); },
      more: (w, el) => { const n = el.parentElement.querySelectorAll('input').length; if (n >= 6) return false; el.insertAdjacentHTML('beforebegin', MW.util.timeIn('name="time"', ['09:00', '21:00', '15:00', '12:00', '18:00', '06:00'][n], 'الوقت')); return false; },
      fill: (w, el) => { ui[w.id] = el.dataset.id; },
      open: w => { ui[w.id] = '+'; },
      nofill: w => { delete ui[w.id]; },
      stock: (w, f) => { const x = w.items.find(i => i.id === ui[w.id]), n = +f.n.value; if (!x || !(n > 0)) return false; x.stock = +((x.stock || 0) + n).toFixed(2); delete ui[w.id]; },
      add: (w, f) => {
        const t = f.t.value.trim(); if (!t) return false;
        const ts = [...new Set([...f.querySelectorAll('[name="time"]')].map(i => i.value).filter(Boolean))].sort();
        const x = { id: uid(), t, time: ts[0] || '09:00', per: +f.per.value > 0 ? +f.per.value : 1, on: today(), ot: new Date().toTimeString().slice(0, 5) };
        if (ts.length > 1) x.times = ts; if (f.stock.value !== '') x.stock = Math.max(0, +f.stock.value);
        (w.items = w.items || []).push(x); delete ui[w.id];
        if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
      }
    }
  });
  // تذكير وقت الجرعة (التطبيق مفتوح)، مرة وحدة لكل جهاز
  const medSeen = (() => { try { return JSON.parse(localStorage.getItem('mw.meds')) || {}; } catch (e) { return {}; } })();
  function medRemind() {
    if (window !== window.top || !window.Store || !Store.data) return;
    const T = today(), n = new Date(), m = n.getHours() * 60 + n.getMinutes(); let hit = false;
    (Store.data.widgets || []).filter(w => w.type === 'meds').forEach(w => doses(w, T).forEach(d => {
      const [h, mm] = d.t.split(':').map(Number), late = m - h * 60 - mm, key = T + d.k;
      if (late < 0 || late > 10 || medSeen[key] || ((w.taken || {})[T] || {})[d.k]) return;
      medSeen[key] = 1; hit = true;
      const ti = 'وقت دواك: ' + d.x.t, o = { body: pills(d.x.per || 1) + ' · ' + MW.util.fmtTime(d.t), icon: 'assets/img/icon-192.png', tag: 'med' + key };
      MW.util.toast(ti); vibrate([200, 100, 200]);
      if ('Notification' in window && Notification.permission === 'granted') { try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(ti, o)); else new Notification(ti, o); } catch (e) { } }
    }));
    if (hit) { for (const k of Object.keys(medSeen)) if (!k.startsWith(T)) delete medSeen[k]; try { localStorage.setItem('mw.meds', JSON.stringify(medSeen)); } catch (e) { } }
  }
  setInterval(medRemind, 30000);

  // ---------- الوزن ----------
  // الاتجاه: متوسط متحرك يخفف طلعات ونزلات الماء والأكل اليومية
  const gap = (a, b) => Math.max(1, MW.util.days(a + 'T12:00', b + 'T12:00'));
  function wtTrend(L) { let t = null, p = null; return L.map(x => { t = t == null ? x.v : t + (1 - Math.pow(.9, gap(p.d, x.d))) * (x.v - t); p = x; return { d: x.d, v: x.v, t }; }); }
  MW.register('weight', {
    cat: 'health', name: 'الوزن', icon: 'scale', hue: 'var(--blue)', hint: 'يوريك الاتجاه، مو تقلبات كل يوم', title: 'الوزن',
    init: w => { w.log = []; w.goal = 0; },
    render: w => {
      const A = wtTrend((w.log || []).slice().sort((a, b) => a.d.localeCompare(b.d))), last = A[A.length - 1], rng = w.rng || 30;
      const cut = ymd(new Date(Date.now() - rng * 864e5)); let L = rng >= 9999 ? A : A.filter(x => x.d >= cut); if (L.length < 2) L = A.slice(-2);
      const n1 = v => String(Math.round(v * 10) / 10);
      let chart = '', info = '';
      if (L.length > 1) {
        const vs = L.flatMap(x => [x.v, x.t]).concat(w.goal ? [w.goal] : []), mn = Math.min(...vs) - .4, mx = Math.max(...vs) + .4, span = gap(L[0].d, last.d);
        const X = x => (294 - MW.util.days(L[0].d + 'T12:00', x.d + 'T12:00') / span * 288).toFixed(1), Y = v => (92 - (v - mn) / (mx - mn) * 88).toFixed(1), pts = L.map(x => X(x) + ',' + Y(x.t)).join(' ');
        chart = '<svg class="wg" viewBox="0 0 300 96" role="img" aria-label="رسم الوزن"><defs><linearGradient id="wgf' + w.id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".3"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
          (w.goal ? '<line x1="0" x2="300" y1="' + Y(w.goal) + '" y2="' + Y(w.goal) + '" class="wg-goal"/>' : '') + '<polygon points="' + pts + ' ' + X(last) + ',96 ' + X(L[0]) + ',96" fill="url(#wgf' + w.id + ')"/>' +
          L.map(x => '<circle cx="' + X(x) + '" cy="' + Y(x.v) + '" r="2.2" class="wg-r"/>').join('') + '<polyline points="' + pts + '" class="wg-l"/><circle cx="' + X(last) + '" cy="' + Y(last.t) + '" r="4" class="wg-d"/></svg>' +
          '<div class="w-row sp"><div class="w-seg">' + [[30, 'شهر'], [90, '3 شهور'], [9999, 'الكل']].map(([v, t]) => '<button type="button" data-a="rng" data-v="' + v + '" class="' + (rng === v ? 'on' : '') + '">' + t + '</button>').join('') + '</div><span class="w-sub wg-k"><i></i>الاتجاه <u></u>قياساتك</span></div>';
        // الوتيرة من آخر 4 أسابيع، وما نطلعها إلا بعد أسبوع من القياسات
        const f = A.find(x => gap(x.d, last.d) <= 28 && x !== last), sp = f ? gap(f.d, last.d) : 0;
        if (sp >= 7) {
          const r = (last.t - f.t) / sp * 7, to = w.goal ? w.goal - last.t : 0, wks = to && r && Math.sign(to) === Math.sign(r) && Math.abs(r) >= .05 ? Math.ceil(Math.abs(to / r)) : 0;
          info = '<div class="wg-i"><span><small>وتيرتك</small><b>' + (Math.abs(r) < .05 ? 'ثابت' : (r < 0 ? 'تنزل ' : 'تزيد ') + (Math.round(Math.abs(r) * 100) / 100) + ' كجم بالأسبوع') + '</b></span>' + (w.goal ? '<span><small>هدفك ' + n1(w.goal) + '</small><b>' + (Math.abs(to) < .3 ? 'وصلته' : wks && wks <= 104 ? 'تقريباً ' + (wks === 1 ? 'أسبوع' : wks === 2 ? 'أسبوعين' : wks + (wks <= 10 ? ' أسابيع' : ' أسبوع')) : 'باقي ' + n1(Math.abs(to)) + ' كجم') + '</b></span>' : '') + '</div>';
        } else info = '<div class="w-sub">بعد أسبوع من القياسات نطلع لك وتيرتك</div>';
      }
      return {
        meta: last ? 'آخر قياس ' + n1(last.v) : '',
        html: (last ? '<div class="w-big">' + n1(last.t) + '<small>كجم' + (A.length > 1 ? ' · وزنك بالاتجاه' : '') + '</small></div>' : MW.util.empty('سجّل وزنك', 'الوزن يطلع وينزل كل يوم بسبب الماء والأكل، فنوريك الاتجاه الحقيقي')) + chart + info +
          '<form class="w-form" data-a="add"><input type="number" inputmode="decimal" step="0.1" min="20" max="400" class="w-in" name="v" placeholder="وزن اليوم" aria-label="وزن اليوم"><input type="number" inputmode="decimal" step="0.5" min="20" max="400" class="w-in" name="g" placeholder="الهدف" aria-label="الهدف" value="' + (w.goal || '') + '"><button class="wb pri">سجّل</button></form>' + (A.some(x => x.d === today()) ? '<button type="button" class="wb sm ghost" data-a="undo" style="align-self:flex-start">احذف قياس اليوم</button>' : '')
      };
    },
    act: {
      rng: (w, el) => { w.rng = +el.dataset.v; },
      undo: w => { w.log = (w.log || []).filter(x => x.d !== today()); },
      add: (w, f) => { const v = +f.v.value; w.goal = +f.g.value || 0; if (!v) return; w.log = (w.log || []).filter(x => x.d !== today()); w.log.push({ d: today(), v }); vibrate(15); }
    }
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
          '<div class="w-sub" style="text-align:center">' + (!on ? 'ابدأ الصيام بعد آخر وجبة' : p >= 1 ? 'خلص صيامك تقدر تاكل' : 'يخلص ' + (end.getHours() % 12 || 12) + ':' + String(end.getMinutes()).padStart(2, '0') + (end.getHours() < 12 ? ' الصبح' : ' المسا') + ' · باقي ' + hm(w.h - el)) + '</div>' +
          '<div class="w-row" style="justify-content:center">' + (on ? '<button type="button" class="wb" data-a="stop">أنهِ الصيام</button>' : '<button type="button" class="wb pri" data-a="go">' + I('play') + 'ابدأ</button>') +
          '<div class="w-seg">' + [14, 16, 18].map(h => '<button type="button" data-a="h" data-v="' + h + '" class="' + (w.h === h ? 'on' : '') + '">' + NUM(h) + '</button>').join('') + '</div></div></div>'
      };
    },
    act: { go: w => { w.start = Date.now(); }, stop: w => { w.start = null; }, h: (w, el) => { w.h = +el.dataset.v; } }
  });
})();
