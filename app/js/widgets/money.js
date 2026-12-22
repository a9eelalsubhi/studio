/* ============ أقسام الفلوس ============ */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate, bar, money, days } = MW.util;
  const I = window.MWI;
  const GOLD = 'var(--c-match)', MINT = 'var(--mint)';
  const ECAT = [['أكل وقهوة', /قهو|كوفي|مطعم|غدا|عشا(?!ن)|فطور|(^| )(ال)?اكل|برجر|بيتزا|شاورما|كافيه|حلا(?!ق)|(^| )ماك( |$)|ستاربكس|بقال|سوبر|مقاضي/, '#e9b56c'], ['مواصلات', /بنزين|اوبر|(^| )كريم( |$)|تاكسي|موقف|سيار|غسيل|مواصلات|قطار|مترو/, '#7eafe5'], ['فواتير', /فاتور|فواتير|كهرب|(^| )(ال)?(ماء|مويه|نت|انترنت|زين)( |$)|جوال|اتصالات|موبايلي|ايجار/, '#b4a0e6'], ['تسوق', /تسوق|ملابس|(^| )نون( |$)|امازون|شي ان|عطر|جزم|هديه/, '#e58fb3'], ['صحة', /صيدلي|(^| )(ال)?(دوا|دواء|ادويه)( |$)|دكتور|مستشفي|عياده/, '#82c8b5']];
  const ecat = t => { t = window.Links.norm(t); for (const [n, re, c] of ECAT) if (re.test(t)) return [n, c]; return ['أخرى', '#8aa0c8']; };
  const dayOf = x => x.at ? ymd(new Date(x.at)) : '';
  const monthKey = d => ymd(d).slice(0, 7);
  const exps = D => D.expenses || (D.expenses = []);
  // دورة الراتب: من يوم الراتب لين الراتب الجاي
  function cycle(D) {
    const pd = (D.money && D.money.payday) || 27, now = new Date();
    let start = new Date(now.getFullYear(), now.getMonth(), Math.min(pd, 28)); if (start > now) start = new Date(now.getFullYear(), now.getMonth() - 1, Math.min(pd, 28));
    const next = new Date(start.getFullYear(), start.getMonth() + 1, Math.min(pd, 28));
    return { start, next, left: days(now, next), total: days(start, next) };
  }

  // كم تقدر تصرف اليوم؟ الميزانية − الالتزامات − اشتراكات هالدورة
  function bud(D) {
    const M = D.money || {}, c = cycle(D), T = today(), st = ymd(c.start), by = {};
    const sub = window.Links.subsDue(D, c.start, c.next), subOn = M.subs !== false;
    exps(D).forEach(x => { const k = dayOf(x); by[k] = (by[k] || 0) + (+x.amount || 0); });
    const eff = M.budget - (M.fixed || 0) - (subOn ? sub.sum : 0);
    const before = Object.entries(by).reduce((s, [k, v]) => s + (k >= st && k < T ? v : 0), 0), td = by[T] || 0, spent = before + td, left = eff - spent, dl = Math.max(1, c.left);
    const lim = Math.max(0, (eff - before) / dl);
    return { M, c, by, sub, subOn, eff, before, td, spent, left, dl, lim, can: lim - td };
  }

  MW.money = { bud, cycle, ecat };
  MW.register('expenses', {
    feeds: ['budget'],
    cat: 'money', name: 'المصاريف', icon: 'receipt', hue: GOLD, hint: 'سجل بالكلام أو هنا، وشوف وين راحت فلوسك', title: 'مصاريفي',
    render: (w, ctx) => {
      const L = exps(ctx.D), mk = monthKey(new Date()), mon = L.filter(x => dayOf(x).slice(0, 7) === mk), td = L.filter(x => dayOf(x) === today());
      const sum = a => a.reduce((s, x) => s + (+x.amount || 0), 0), total = sum(mon);
      const by = {}; mon.forEach(x => { const [n, c] = ecat(x.title || ''); by[n] = by[n] || { v: 0, c }; by[n].v += +x.amount || 0; });
      const cats = Object.entries(by).sort((a, b) => b[1].v - a[1].v);
      return {
        meta: L.length ? 'اليوم ' + money(sum(td)) : '',
        html: (!L.length ? MW.util.empty('وين تروح فلوسك؟', 'سجّل مصروفك هنا، أو قل للمساعد: «صرفت 25 على قهوة»') : '<div class="w-big">' + money(total) + '<small>هالشهر</small></div>') +
          (cats.length ? '<div class="ex-bar">' + cats.map(([n, o]) => '<i style="flex:' + o.v + ';background:' + o.c + '" title="' + n + '"></i>').join('') + '</div><div class="ex-leg">' + cats.map(([n, o]) => '<span><i style="background:' + o.c + '"></i>' + n + ' ' + NUM(Math.round(o.v / total * 100)) + '%</span>').join('') + '</div>' : '') +
          '<ul class="w-list">' + L.slice(-5).reverse().map(x => '<li><span>' + esc(x.title || 'مصروف') + '</span><small>' + money(+x.amount) + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>').join('') + '</ul>' +
          '<div class="ex-q">' + [['cup', 'قهوة'], ['food', 'أكل'], ['fuel', 'بنزين'], ['cart', 'مقاضي'], ['bag', 'تسوق'], ['receipt', 'فاتورة'], ['car', 'مواصلات'], ['gift', 'هدية']].map(([ic, n]) => '<button type="button" data-a="qc" data-v="' + n + '">' + I(ic) + n + '</button>').join('') + '</div>' +
          '<form class="w-form" data-a="add"><input type="number" step="0.01" inputmode="decimal" class="w-in" name="a" placeholder="المبلغ" style="max-width:90px"><input class="w-in" name="t" placeholder="على وش؟"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: {
      del: (w, el, ctx) => { ctx.D.expenses = exps(ctx.D).filter(x => x.id !== el.dataset.id); },
      qc: (w, el) => { const f = el.closest('.wdg').querySelector('form[data-a="add"]'); if (!f) return false; MW.unfold(f); f.t.value = el.dataset.v; el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); f.a.focus(); return false; },
      add: (w, f, ctx) => { const a = +f.a.value; if (!(a > 0)) { MW.util.toast('اكتب المبلغ'); return false; } exps(ctx.D).push({ id: uid(), amount: a, title: f.t.value.trim() || 'مصروف', at: new Date().toISOString() }); vibrate(15); }
    }
  });

  const mui = {}; // نماذج مفتوحة على هذا الجهاز بس
  MW.register('budget', {
    feeds: ['expenses', 'payday'],
    today: (w, ctx) => {
      if (!(ctx.D.money && ctx.D.money.budget)) return []; const b = bud(ctx.D);
      return [{ t: b.left <= 0 ? 'خلصت ميزانيتك' : b.can < 0 ? 'تعديت حد اليوم بـ' + money(Math.floor(-b.can)) : 'تقدر تصرف ' + money(Math.floor(b.can)), s: b.td ? 'صرفت اليوم ' + money(b.td) : '' }];
    },
    cat: 'money', name: 'ميزانية الشهر', icon: 'wallet', hue: MINT, hint: 'رقم واحد: كم تقدر تصرف اليوم', title: 'ميزانيتي',
    render: (w, ctx) => {
      const M = ctx.D.money = ctx.D.money || {}, c = cycle(ctx.D), RED = 'var(--bad,#ff7a7a)';
      if (!M.budget || mui[w.id]) return {
        meta: '', html: (M.budget ? '' : MW.util.empty('كم تقدر تصرف اليوم؟', 'حط ميزانيتك، ونعطيك رقم واحد كل يوم لين الراتب')) +
          '<form class="w-form w-stack" data-a="set"><label class="w-fl">الميزانية لين الراتب (ريال)<input type="number" inputmode="numeric" min="1" class="w-in" name="b" placeholder="مثلاً 3000" value="' + (M.budget || M.lastBudget || '') + '"></label><label class="w-fl">منها التزامات ثابتة<input type="number" inputmode="numeric" min="0" class="w-in" name="x" placeholder="إيجار، قسط…" value="' + (M.fixed || '') + '"></label><label class="w-fl">يوم نزول الراتب<input type="number" inputmode="numeric" min="1" max="28" class="w-in" name="p" value="' + Math.min(28, M.payday || 27) + '"></label><button class="wb pri">احفظ</button>' + (M.budget ? '<button type="button" class="wb" data-a="cancel">إلغاء</button>' : '') + '</form>'
      };
      const { by, sub, subOn, eff, td, spent, left, dl, lim, can } = bud(ctx.D);
      const tmr = dl > 1 ? Math.max(0, left / (dl - 1)) : 0, el = (c.total - c.left) / c.total, pace = eff > 0 ? spent / eff : 1;
      const col = can < 0 || left <= 0 ? RED : can < lim * .25 ? 'var(--warn,#ffc857)' : 'var(--wc)';
      const wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { v: by[ymd(d)] || 0, l: 'حنثرخجس'[d.getDay()] }; }), mx = Math.max(lim * 1.2, ...wk.map(x => x.v), 1);
      const dTx = dl === 1 ? 'آخر يوم قبل الراتب' : dl === 2 ? 'يومين على الراتب' : dl + (dl <= 10 ? ' أيام' : ' يوم') + ' على الراتب';
      return {
        meta: dTx,
        html: '<div class="bd-t" style="--bc:' + col + '"><small>' + (left <= 0 ? 'خلصت ميزانيتك' : can < 0 ? 'تعديت حد اليوم بـ' : 'تقدر تصرف اليوم') + '</small><b>' + money(Math.floor(Math.abs(left <= 0 ? left : can))) + '</b><span>' + (left <= 0 ? (left < 0 ? 'فوق الميزانية' : 'ما بقى شي لين الراتب') : can < 0 ? (dl > 1 ? 'عادي، بكرة حدك ' + money(Math.floor(tmr)) : '') : td ? 'صرفت اليوم ' + money(td) + ' من ' + money(Math.floor(lim)) : 'ما صرفت شي اليوم') + '</span></div>' +
          '<div class="bd-p" style="--t:' + (el * 100).toFixed(1) + '%"><i style="width:' + Math.min(100, Math.max(0, pace * 100)).toFixed(1) + '%;background:' + (pace > 1 ? RED : pace > el + .08 ? 'var(--warn,#ffc857)' : 'var(--wc)') + '"></i><u title="المفروض توصل هنا اليوم"></u></div>' +
          '<div class="w-row sp w-sub"><span>صرفت ' + money(spent) + ' من ' + money(eff) + '</span><span>' + (left <= 0 ? '' : pace > el + .08 ? 'تصرف أسرع من اللازم' : 'ماشي تمام') + '</span></div>' +
          '<div class="wkb" style="--g:' + (lim / mx * 100).toFixed(1) + '%"><span class="wkb-g"></span>' + wk.map((x, i) => '<div class="' + (i === 6 ? 'now' : '') + '" title="' + money(x.v) + '"><i style="--h:' + (x.v / mx * 100).toFixed(1) + '%" class="' + (x.v > lim ? 'over' : 'ok') + '"></i></div>').join('') + '</div><div class="wkb-l">' + wk.map((x, i) => '<small class="' + (i === 6 ? 'now' : '') + '">' + x.l + '</small>').join('') + '</div>' +
          (sub.sum ? '<div class="bd-s' + (subOn ? '' : ' off') + '"><span>' + (subOn ? 'نقصنا ' + money(sub.sum) + ' لاشتراكاتك' : 'اشتراكاتك ' + money(sub.sum) + ' ما انحسبت') + '<small>' + [...new Set(sub.list.map(x => esc(x.t)))].slice(0, 4).join('، ') + (subOn && M.fixed ? ' · لو كاتبها ضمن التزاماتك الثابتة لا تحسبها هنا' : '') + '</small></span><button type="button" class="wb sm" data-a="subs">' + (subOn ? 'لا تحسبها' : 'احسبها') + '</button></div>' : '') +
          '<form class="w-form" data-a="spend"><input type="number" step="0.01" min="0" inputmode="decimal" class="w-in" name="a" placeholder="صرفت كم؟" aria-label="المبلغ"><input class="w-in" name="t" placeholder="على وش؟" aria-label="على وش"><button class="wb ic" aria-label="أضف">' + I('plus') + '</button></form>' +
          '<button type="button" class="wb sm ghost" data-a="reset" style="align-self:flex-start">' + I('edit') + 'غيّر الميزانية</button>'
      };
    },
    act: {
      set: (w, f, ctx) => { const b = +f.b.value, x = Math.max(0, +f.x.value || 0); if (!(b > 0)) { MW.util.toast('اكتب ميزانيتك'); return false; } if (x >= b) { MW.util.toast('الالتزامات أكثر من الميزانية'); return false; } const M = ctx.D.money = ctx.D.money || {}; M.budget = b; M.fixed = x; M.payday = Math.min(28, Math.max(1, +f.p.value || 27)); delete mui[w.id]; },
      subs: (w, el, ctx) => { const M = ctx.D.money; M.subs = M.subs === false; },
      spend: (w, f, ctx) => { const a = +f.a.value; if (!(a > 0)) return false; exps(ctx.D).push({ id: uid(), amount: a, title: f.t.value.trim() || 'مصروف', at: new Date().toISOString() }); vibrate(15); },
      reset: w => { mui[w.id] = 1; }, cancel: w => { delete mui[w.id]; }
    }
  });

  MW.register('payday', {
    feeds: ['budget'],
    cat: 'money', name: 'عداد الراتب', icon: 'payday', hue: GOLD, hint: '«باقي 8 أيام على الراتب»', title: 'الراتب',
    render: (w, ctx) => {
      const M = ctx.D.money = ctx.D.money || {}, c = cycle(ctx.D);
      const msg = c.left === c.total ? 'الله يبارك لك فيه' : c.left === 1 ? 'بكرة الراتب' : c.left <= 3 ? 'شد حيلك، قربت' : c.left > c.total - 3 ? 'توّه نازل، الله يبارك فيه' : 'صبر جميل';
      const R = 8, cols = Math.min(c.total, 31);
      return {
        meta: 'يوم ' + NUM(M.payday || 27),
        html: (c.left === c.total ? '<div class="w-big" style="font-size:26px">اليوم الراتب</div>' : '<div class="w-big">' + c.left + '<small>' + (c.left >= 3 && c.left <= 10 ? 'أيام' : 'يوم') + ' على الراتب</small></div>') +
          '<div class="pd">' + [...Array(cols)].map((_, i) => '<i class="' + (i < c.total - c.left ? 'gone' : '') + '"></i>').join('') + '</div>' +
          '<div class="w-row sp"><span class="w-sub">' + msg + '</span><label class="w-sub w-row">يوم الراتب<input type="number" min="1" max="28" class="w-in" data-a="pd" value="' + (M.payday || 27) + '" style="width:60px"></label></div>'
      };
    },
    act: { pd: (w, el, ctx) => { (ctx.D.money = ctx.D.money || {}).payday = Math.min(28, Math.max(1, +el.value || 27)); } }
  });

  const BRANDS = [[/ثماني|thmanyah/i, '#1b1b1b', '8'], [/نتفل|netflix/i, '#e50914', 'N'], [/شاهد|shahid/i, '#00b26b', 'ش'], [/سبوتي|spotify/i, '#1db954', 'S'], [/يوتيوب|youtube/i, '#ff0000', '▶'], [/أمازون|امازون|برايم|prime|amazon/i, '#00a8e1', 'a'], [/آبل|ابل|apple|icloud|آيكلاود/i, '#a2aaad', ''], [/ديزني|disney/i, '#113ccf', 'D'],
    [/أنغامي|انغامي|anghami/i, '#a020f0', 'A'], [/ستارز|starz/i, '#111', 'S'], [/osn/i, '#e2001a', 'O'], [/chatgpt|شات|openai/i, '#10a37f', 'G'], [/claude|كلود/i, '#d97757', 'C'], [/جيم|نادي|gym|فتنس/i, '#c4621a', ''], [/جوال|stc|موبايلي|(^|\s)(ال)?(زين|نت|انترنت)(\s|$)/i, '#6a3df0', '']];
  const brandOf = t => { for (const [re, c, l] of BRANDS) if (re.test(t)) return [c, l || [...t.trim()][0]]; return ['#5b6b8c', [...String(t).trim()][0] || '•']; };
  MW.register('subs', {
    feeds: ['budget'],
    today: w => (w.items || []).map(x => ({ x, dl: days(new Date(), window.Links.nextRenewal(x)) })).filter(o => o.dl <= 2).map(({ x, dl }) => ({ t: x.t, s: (dl === 0 ? 'يتجدد اليوم' : dl === 1 ? 'يتجدد بكرة' : 'يتجدد بعد يومين') + ' · ' + money(+x.p) })),
    cat: 'money', name: 'الاشتراكات', icon: 'repeat', hue: 'var(--violet)', hint: 'ثمانية وأمازون ويوتيوب… متى تتجدد وكم تكلفك', title: 'اشتراكاتي',
    init: w => { w.items = []; },
    render: w => {
      const now = new Date();
      const nextOf = x => window.Links.nextRenewal(x, now);
      const its = (w.items || []).map(x => Object.assign({ n: nextOf(x) }, x)).sort((a, b) => a.n - b.n);
      const yearly = its.reduce((s, x) => s + (x.cyc === 'y' ? +x.p : +x.p * 12), 0);
      return {
        meta: !its.length ? '' : its.length === 1 ? 'اشتراك واحد' : its.length === 2 ? 'اشتراكين' : its.length + (its.length <= 10 ? ' اشتراكات' : ' اشتراك'),
        html: (its.length ? (() => { const per = w.per === 'y' ? 'y' : 'm', tot = per === 'y' ? yearly : yearly / 12, nx = its[0], dl0 = days(now, nx.n), [bc0] = brandOf(nx.t);
          return '<div class="sb-top"><button type="button" class="sb-tot" data-a="per" title="بدّل شهري/سنوي"><small>تدفع ' + (per === 'y' ? 'بالسنة' : 'بالشهر') + ' ⇅</small><b>' + money(tot) + '</b></button>' +
            '<div class="sb-nx" style="--bc:' + bc0 + '"><small>أقرب تجديد</small><b>' + esc(nx.t) + '</b><span>' + (dl0 === 0 ? 'اليوم' : dl0 === 1 ? 'بكرة' : 'بعد ' + MW.util.dn(dl0)) + ' · ' + money(+nx.p) + '</span></div></div>'; })() : '') +
          '<ul class="w-list">' + its.map(x => { const dl = days(now, x.n); const [bc, bl] = brandOf(x.t); return '<li class="sb-i' + (dl <= 3 ? ' soon' : '') + '"><span class="sb-b" style="background:' + bc + '">' + esc(bl) + '</span><span>' + esc(x.t) + ' <small>' + money(+x.p) + (x.cyc === 'y' ? '/سنة' : '/شهر') + '</small></span><small' + (dl <= 3 ? ' style="color:var(--wc)"' : '') + '>' + (dl === 0 ? 'يتجدد اليوم' : dl === 1 ? 'بكرة' : 'بعد ' + MW.util.dn(dl)) + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>'; }).join('') + '</ul>' +
          '<form class="w-form sub-f" data-a="add"><input class="w-in" name="t" placeholder="ثمانية"><input type="number" class="w-in" name="p" placeholder="السعر" style="max-width:70px"><select class="w-in" name="c"><option value="m">شهري</option><option value="y">سنوي</option></select>' + MW.util.dateIn('name="d"', today(), 'التاريخ') + '<button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { per: w => { w.per = w.per === 'y' ? 'm' : 'y'; }, del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(), p = +f.p.value; if (!t || !(p > 0)) { MW.util.toast('اكتب الاشتراك وسعره'); return false; } (w.items = w.items || []).push({ id: uid(), t, p, cyc: f.c.value, d: f.d.value || today() }); } }
  });

  MW.register('savings', {
    cat: 'money', name: 'هدف ادخار', icon: 'jar', hue: MINT, hint: 'حصالة تتعبى، وتقولك كم تحط كل أسبوع', title: 'حصالتي',
    init: w => { w.goal = 0; w.saved = 0; w.name = ''; },
    render: w => {
      if (!w.goal || mui[w.id]) return { meta: '', html: (w.goal ? '' : MW.util.empty('وش تجمع له؟', 'سيارة، سفرة، جوال جديد… وكل ما تحط فيها تتعبى الحصالة')) + '<form class="w-form w-stack" data-a="setup"><label class="w-fl">الهدف<input class="w-in" name="n" placeholder="سفرة الصيف" value="' + esc(w.name || '') + '"></label><label class="w-fl">المبلغ (ريال)<input type="number" inputmode="numeric" min="1" class="w-in" name="g" placeholder="5000" value="' + (w.goal || '') + '"></label><div class="w-fl">متى تبيه؟ (اختياري)' + MW.util.dateIn('name="by"', w.by || '', 'بدون موعد') + '</div><button class="wb pri">' + (w.goal ? 'احفظ' : 'ابدأ') + '</button>' + (w.goal ? '<button type="button" class="wb" data-a="cancel">إلغاء</button>' : '') + '</form>' };
      const p = Math.min(1, w.saved / w.goal), y = 12 + 78 * (1 - p), rest = Math.max(0, w.goal - w.saved), L = w.log || [], T = today();
      let plan = '';
      if (rest) {
        const dl = w.by ? days(T, w.by + 'T12:00') : 0;
        if (w.by && dl <= 0) plan = 'فات موعدك، عدّل الهدف وحط موعد جديد';
        else if (w.by) plan = dl < 14 ? 'حط ' + money(Math.ceil(rest / dl)) + ' كل يوم وتوصل بموعدك' : 'حط ' + money(Math.ceil(rest / (dl / 7))) + ' كل أسبوع وتوصل بموعدك';
        else if (L.length > 1) { const sp = days(L[0].d + 'T12:00', T), net = L.slice(1).reduce((s, x) => s + x.v, 0); if (sp >= 7 && net > 0) { const e = new Date(); e.setDate(e.getDate() + Math.ceil(rest / (net / sp))); if (rest / (net / sp) < 3650) plan = 'على وتيرتك توصل ' + e.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' }); } }
      }
      const step = w.goal >= 20000 ? [100, 500, 1000] : w.goal >= 3000 ? [50, 100, 500] : [10, 50, 100];
      return {
        meta: Math.round(p * 100) + '%',
        html: '<div class="sv"><svg viewBox="0 0 80 100" class="sv-jar" aria-hidden="true"><defs><clipPath id="sj' + w.id + '"><path d="M18 18h44c6 6 8 12 8 22v44a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10V40c0-10 2-16 8-22z"/></clipPath></defs>' +
          '<g clip-path="url(#sj' + w.id + ')"><path class="sv-liq" d="M0 ' + y + ' Q 20 ' + (y - 4) + ' 40 ' + y + ' T 80 ' + y + ' V100 H0Z"/></g>' +
          '<path class="sv-o" d="M18 18h44c6 6 8 12 8 22v44a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10V40c0-10 2-16 8-22zM16 8h48v10H16z"/></svg>' +
          '<div><div class="w-sub">' + esc(w.name || 'هدفي') + '</div><div class="w-big" style="font-size:30px">' + money(w.saved) + '</div><div class="w-sub">من ' + money(w.goal) + (p >= 1 ? ' · وصلت!' : ' · باقي ' + money(rest)) + '</div></div></div>' +
          (plan ? '<div class="w-tip">' + plan + '</div>' : '') +
          '<div class="w-row">' + step.map(v => '<button type="button" class="wb" data-a="quick" data-v="' + v + '">+' + v + '</button>').join('') + '</div>' +
          '<form class="w-form" data-a="add"><input type="number" inputmode="decimal" step="any" min="0" class="w-in" name="v" placeholder="مبلغ ثاني" aria-label="المبلغ"><button class="wb pri">' + I('plus') + 'أضف</button><button type="button" class="wb" data-a="sub">' + I('minus') + 'سحبت</button></form>' +
          (L.length ? '<ul class="w-list sv-l">' + L.slice(-3).reverse().map(x => '<li><span>' + MW.util.fmtDay(x.d) + '</span><small class="' + (x.v < 0 ? 'neg' : 'pos') + '">' + (x.v < 0 ? 'سحبت ' : 'حطيت ') + money(Math.abs(x.v)) + '</small></li>').join('') + '</ul>' : '') +
          '<button type="button" class="wb sm ghost" data-a="edit" style="align-self:flex-start">' + I('edit') + 'عدّل الهدف</button>'
      };
    },
    act: (() => {
      const put = (w, v) => { if (!v) return false; const was = w.saved || 0; v = Math.max(-was, v); if (!v) return false; w.saved = Math.round((was + v) * 100) / 100; w.log = (w.log || []).concat({ d: today(), v }).slice(-60); const hit = was < w.goal && w.saved >= w.goal; vibrate(hit ? [60, 40, 60, 40, 120] : 25); if (hit) MW.util.toast('وصلت هدفك مبروك'); };
      return {
        setup: (w, f) => { const g = +f.g.value; if (!(g > 0)) { MW.util.toast('اكتب المبلغ'); return false; } w.goal = g; w.name = f.n.value.trim(); w.by = f.by.value || ''; delete mui[w.id]; },
        edit: w => { mui[w.id] = 1; }, cancel: w => { delete mui[w.id]; },
        quick: (w, el) => put(w, +el.dataset.v), add: (w, f) => put(w, Math.abs(+f.v.value)), sub: (w, el) => put(w, -Math.abs(+el.closest('form').v.value))
      };
    })()
  });

  MW.register('debts', {
    cat: 'money', name: 'الديون', icon: 'handshake', hue: 'var(--c-sport)', hint: 'لك وعليك. «فلان مطلوب لي 200»', title: 'الديون',
    init: w => { w.items = []; },
    render: w => {
      const its = w.items || [], mine = its.filter(x => x.k === 'me' && !x.done), theirs = its.filter(x => x.k === 'them' && !x.done);
      const s = a => a.reduce((t, x) => t + (+x.v || 0), 0);
      const li = x => '<li><button type="button" class="w-tick" data-a="paid" data-id="' + x.id + '" aria-label="تسدد">' + I('check') + '</button><span>' + esc(x.n) + '</span><small>' + money(+x.v) + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>';
      return {
        meta: '',
        html: '<div class="db2"><div><div class="db-h" style="--dc:var(--mint)">لي<b>' + money(s(theirs)) + '</b></div><ul class="w-list">' + theirs.map(li).join('') + '</ul></div><div><div class="db-h" style="--dc:var(--bad,#ff7a7a)">علي<b>' + money(s(mine)) + '</b></div><ul class="w-list">' + mine.map(li).join('') + '</ul></div></div>' +
          '<form class="w-form" data-a="add"><input class="w-in" name="n" placeholder="الاسم"><input type="number" class="w-in" name="v" placeholder="المبلغ" style="max-width:80px"><select class="w-in" name="k"><option value="them">لي</option><option value="me">علي</option></select><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { del: MW.listAct.del, paid: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) { x.done = true; vibrate(30); MW.util.toast('تسدد ✓'); } }, add: (w, f) => { const n = f.n.value.trim(), v = +f.v.value; if (!n || !(v > 0)) { MW.util.toast('اكتب الاسم والمبلغ'); return false; } (w.items = w.items || []).push({ id: uid(), n, v, k: f.k.value }); } }
  });
})();
