/* ============ أقسام الفلوس ============ */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate, bar, money, days } = MW.util;
  const I = window.MWI;
  const GOLD = 'var(--c-match)', MINT = 'var(--mint)';
  const ECAT = [['أكل وقهوة', /قهو|كوفي|مطعم|غدا|عشا|فطور|اكل|أكل|برجر|بيتزا|شاورما|كافيه|حلا|ماك|ستاربكس|بقاله|سوبر/, '#e9b56c'], ['مواصلات', /بنزين|اوبر|كريم|تاكسي|موقف|سياره|غسيل/, '#7eafe5'], ['فواتير', /فاتور|كهرب|ماء|نت|جوال|اتصالات|موبايلي|زين|ايجار/, '#b4a0e6'], ['تسوق', /ملابس|نون|امازون|شي ان|عطر|جزم|هديه|هدية/, '#e58fb3'], ['صحة', /صيدلي|دوا|دكتور|مستشفى|عياده/, '#82c8b5']];
  const ecat = t => { for (const [n, re, c] of ECAT) if (re.test(t)) return [n, c]; return ['أخرى', '#8aa0c8']; };
  const monthKey = d => d.toISOString().slice(0, 7);
  const exps = D => D.expenses || (D.expenses = []);
  // دورة الراتب: من يوم الراتب لين الراتب الجاي
  function cycle(D) {
    const pd = (D.money && D.money.payday) || 27, now = new Date();
    let start = new Date(now.getFullYear(), now.getMonth(), Math.min(pd, 28)); if (start > now) start = new Date(now.getFullYear(), now.getMonth() - 1, Math.min(pd, 28));
    const next = new Date(start.getFullYear(), start.getMonth() + 1, Math.min(pd, 28));
    return { start, next, left: days(now, next), total: days(start, next) };
  }

  MW.register('expenses', {
    cat: 'money', name: 'المصاريف', icon: 'receipt', hue: GOLD, hint: 'سجل بالكلام أو هنا، وشوف وين راحت فلوسك', title: 'مصاريفي',
    render: (w, ctx) => {
      const L = exps(ctx.D), mk = monthKey(new Date()), mon = L.filter(x => (x.at || '').slice(0, 7) === mk), td = L.filter(x => (x.at || '').slice(0, 10) === today());
      const sum = a => a.reduce((s, x) => s + (+x.amount || 0), 0), total = sum(mon);
      const by = {}; mon.forEach(x => { const [n, c] = ecat(x.title || ''); by[n] = by[n] || { v: 0, c }; by[n].v += +x.amount || 0; });
      const cats = Object.entries(by).sort((a, b) => b[1].v - a[1].v);
      return {
        meta: L.length ? 'اليوم ' + money(sum(td)) : '',
        html: (!L.length ? MW.util.empty('وين تروح فلوسك؟', 'سجّل مصروفك هنا، أو قل للمساعد: «صرفت 25 على قهوة»') : '<div class="w-big">' + money(total) + '<small>هالشهر</small></div>') +
          (cats.length ? '<div class="ex-bar">' + cats.map(([n, o]) => '<i style="flex:' + o.v + ';background:' + o.c + '" title="' + n + '"></i>').join('') + '</div><div class="ex-leg">' + cats.map(([n, o]) => '<span><i style="background:' + o.c + '"></i>' + n + ' ' + NUM(Math.round(o.v / total * 100)) + '%</span>').join('') + '</div>' : '') +
          '<ul class="w-list">' + L.slice(-5).reverse().map(x => '<li><span>' + esc(x.title || 'مصروف') + '</span><small>' + money(+x.amount) + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>').join('') + '</ul>' +
          '<div class="ex-q">' + [['☕', 'قهوة'], ['🍔', 'أكل'], ['⛽', 'بنزين'], ['🛒', 'مقاضي'], ['🛍️', 'تسوق'], ['🧾', 'فاتورة'], ['🚕', 'مواصلات'], ['🎁', 'هدية']].map(([ic, n]) => '<button type="button" data-a="qc" data-v="' + n + '">' + ic + ' ' + n + '</button>').join('') + '</div>' +
          '<form class="w-form" data-a="add"><input type="number" step="0.01" inputmode="decimal" class="w-in" name="a" placeholder="المبلغ" style="max-width:90px"><input class="w-in" name="t" placeholder="على وش؟ قهوة، بنزين…"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: {
      del: (w, el, ctx) => { ctx.D.expenses = exps(ctx.D).filter(x => x.id !== el.dataset.id); },
      qc: (w, el) => { const f = el.closest('.wdg').querySelector('form[data-a="add"]'); if (!f) return false; f.t.value = el.dataset.v; el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); f.a.focus(); return false; },
      add: (w, f, ctx) => { const a = +f.a.value; if (!a) return false; exps(ctx.D).push({ id: uid(), amount: a, title: f.t.value.trim() || 'مصروف', at: new Date().toISOString() }); vibrate(15); }
    }
  });

  MW.register('budget', {
    cat: 'money', name: 'ميزانية الشهر', icon: 'wallet', hue: MINT, hint: '«باقي لك 1200 ريال لين الراتب»', title: 'ميزانيتي',
    render: (w, ctx) => {
      const M = ctx.D.money = ctx.D.money || {}, c = cycle(ctx.D), budget = M.budget || 0;
      const spent = exps(ctx.D).filter(x => new Date(x.at) >= c.start).reduce((s, x) => s + (+x.amount || 0), 0), left = budget - spent;
      const perDay = c.left > 0 ? left / c.left : left;
      return {
        meta: budget ? 'من ' + money(budget) : '',
        html: !budget ? MW.util.empty('كم تبي تصرف لين الراتب؟', 'حط ميزانيتك ونقولك كم تقدر تصرف كل يوم') + '<form class="w-form w-stack" data-a="set"><label class="w-fl">الميزانية (ريال)<input type="number" inputmode="numeric" class="w-in" name="b" placeholder="مثلاً 3000"></label><label class="w-fl">يوم نزول الراتب<input type="number" inputmode="numeric" min="1" max="31" class="w-in" name="p" value="' + (M.payday || 27) + '"></label><button class="wb pri">احفظ</button></form>' :
          '<div class="w-sub">باقي لك لين الراتب</div><div class="w-big"' + (left < 0 ? ' style="color:var(--bad,#ff7a7a)"' : '') + '>' + money(left) + '</div>' + bar(Math.max(0, spent), budget, spent > budget ? 'var(--bad,#ff7a7a)' : null) +
          '<div class="w-row sp w-sub"><span>صرفت ' + money(spent) + '</span><span>' + (left > 0 ? 'تقدر تصرف ' + money(Math.floor(perDay)) + ' باليوم' : 'تعديت الميزانية') + '</span></div><button type="button" class="wb" data-a="reset" style="align-self:flex-start">' + I('edit') + 'غيّر الميزانية</button>'
      };
    },
    act: { set: (w, f, ctx) => { const b = +f.b.value; if (!b) return false; const M = ctx.D.money = ctx.D.money || {}; M.budget = b; M.payday = Math.min(31, Math.max(1, +f.p.value || 27)); }, reset: (w, el, ctx) => { ctx.D.money.budget = 0; } }
  });

  MW.register('payday', {
    cat: 'money', name: 'عداد الراتب', icon: 'payday', hue: GOLD, hint: '«باقي 8 أيام على الراتب» 😄', title: 'الراتب',
    render: (w, ctx) => {
      const M = ctx.D.money = ctx.D.money || {}, c = cycle(ctx.D);
      const msg = c.left === 0 ? 'اليوم الراتب 🎉' : c.left === 1 ? 'بكرة الراتب 🤑' : c.left <= 3 ? 'شد حيلك، قربت 😅' : c.left > c.total - 3 ? 'توّه نازل، الله يبارك فيه' : 'صبر جميل';
      const R = 8, cols = Math.min(c.total, 31);
      return {
        meta: 'يوم ' + NUM(M.payday || 27),
        html: '<div class="w-big">' + NUM(c.left) + '<small>' + (c.left === 1 ? 'يوم' : 'يوم على الراتب') + '</small></div>' +
          '<div class="pd">' + [...Array(cols)].map((_, i) => '<i class="' + (i < c.total - c.left ? 'gone' : '') + '"></i>').join('') + '</div>' +
          '<div class="w-row sp"><span class="w-sub">' + msg + '</span><label class="w-sub w-row">يوم الراتب<input type="number" min="1" max="28" class="w-in" data-a="pd" value="' + (M.payday || 27) + '" style="width:60px"></label></div>'
      };
    },
    act: { pd: (w, el, ctx) => { (ctx.D.money = ctx.D.money || {}).payday = Math.min(28, Math.max(1, +el.value || 27)); } }
  });

  const BRANDS = [[/نتفل|netflix/i, '#e50914', 'N'], [/شاهد|shahid/i, '#00b26b', 'ش'], [/سبوتي|spotify/i, '#1db954', 'S'], [/يوتيوب|youtube/i, '#ff0000', '▶'], [/أمازون|امازون|برايم|prime|amazon/i, '#00a8e1', 'a'], [/آبل|ابل|apple|icloud|آيكلاود/i, '#a2aaad', ''], [/ديزني|disney/i, '#113ccf', 'D'],
    [/أنغامي|انغامي|anghami/i, '#a020f0', 'A'], [/ستارز|starz/i, '#111', 'S'], [/osn/i, '#e2001a', 'O'], [/chatgpt|شات|openai/i, '#10a37f', 'G'], [/claude|كلود/i, '#d97757', 'C'], [/جيم|نادي|gym|فتنس/i, '#ff9a3c', '💪'], [/جوال|stc|موبايلي|زين|نت/i, '#6a3df0', '📶']];
  const brandOf = t => { for (const [re, c, l] of BRANDS) if (re.test(t)) return [c, l || [...t.trim()][0]]; return ['#5b6b8c', [...String(t).trim()][0] || '•']; };
  MW.register('subs', {
    cat: 'money', name: 'الاشتراكات', icon: 'repeat', hue: 'var(--violet)', hint: 'نتفلكس وشاهد… متى تتجدد وكم تكلفك', title: 'اشتراكاتي',
    init: w => { w.items = []; },
    render: w => {
      const now = new Date();
      const nextOf = x => { let d = new Date(x.d + 'T00:00'); while (d < new Date(now.toDateString())) { if (x.cyc === 'y') d.setFullYear(d.getFullYear() + 1); else d.setMonth(d.getMonth() + 1); } return d; };
      const its = (w.items || []).map(x => Object.assign({ n: nextOf(x) }, x)).sort((a, b) => a.n - b.n);
      const yearly = its.reduce((s, x) => s + (x.cyc === 'y' ? +x.p : +x.p * 12), 0);
      return {
        meta: its.length ? its.length + ' اشتراكات' : '',
        html: (its.length ? (() => { const per = w.per === 'y' ? 'y' : 'm', tot = per === 'y' ? yearly : yearly / 12, nx = its[0], dl0 = days(now, nx.n), [bc0] = brandOf(nx.t);
          return '<div class="sb-top"><button type="button" class="sb-tot" data-a="per" title="بدّل شهري/سنوي"><small>تدفع ' + (per === 'y' ? 'بالسنة' : 'بالشهر') + ' ⇅</small><b>' + money(tot) + '</b></button>' +
            '<div class="sb-nx" style="--bc:' + bc0 + '"><small>أقرب تجديد</small><b>' + esc(nx.t) + '</b><span>' + (dl0 === 0 ? 'اليوم' : dl0 === 1 ? 'بكرة' : 'بعد ' + dl0 + ' يوم') + ' · ' + money(+nx.p) + '</span></div></div>'; })() : '') +
          '<ul class="w-list">' + its.map(x => { const dl = days(now, x.n); const [bc, bl] = brandOf(x.t); return '<li class="sb-i' + (dl <= 3 ? ' soon' : '') + '"><span class="sb-b" style="background:' + bc + '">' + esc(bl) + '</span><span>' + esc(x.t) + ' <small>' + money(+x.p) + (x.cyc === 'y' ? '/سنة' : '/شهر') + '</small></span><small' + (dl <= 3 ? ' style="color:var(--wc)"' : '') + '>' + (dl === 0 ? 'يتجدد اليوم' : dl === 1 ? 'بكرة' : 'بعد ' + NUM(dl) + ' يوم') + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>'; }).join('') + '</ul>' +
          '<form class="w-form sub-f" data-a="add"><input class="w-in" name="t" placeholder="نتفلكس"><input type="number" class="w-in" name="p" placeholder="السعر" style="max-width:70px"><select class="w-in" name="c"><option value="m">شهري</option><option value="y">سنوي</option></select>' + MW.util.dateIn('name="d"', today(), 'التاريخ') + '<button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { per: w => { w.per = w.per === 'y' ? 'm' : 'y'; }, del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(), p = +f.p.value; if (!t || !p) return false; (w.items = w.items || []).push({ id: uid(), t, p, cyc: f.c.value, d: f.d.value || today() }); } }
  });

  MW.register('savings', {
    cat: 'money', name: 'هدف ادخار', icon: 'jar', hue: MINT, hint: 'حصالة تتعبى لين توصل هدفك', title: 'حصالتي',
    init: w => { w.goal = 0; w.saved = 0; w.name = ''; },
    render: w => {
      if (!w.goal) return { meta: '', html: MW.util.empty('وش تجمع له؟', 'سيارة، سفرة، جوال جديد… وكل ما تحط فيها تتعبى الحصالة') + '<form class="w-form w-stack" data-a="setup"><label class="w-fl">الهدف<input class="w-in" name="n" placeholder="سفرة الصيف"></label><label class="w-fl">المبلغ (ريال)<input type="number" inputmode="numeric" class="w-in" name="g" placeholder="5000"></label><button class="wb pri">ابدأ</button></form>' };
      const p = Math.min(1, w.saved / w.goal), y = 12 + 78 * (1 - p);
      return {
        meta: NUM(Math.round(p * 100)) + '%',
        html: '<div class="sv"><svg viewBox="0 0 80 100" class="sv-jar"><defs><clipPath id="sj' + w.id + '"><path d="M18 18h44c6 6 8 12 8 22v44a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10V40c0-10 2-16 8-22z"/></clipPath></defs>' +
          '<g clip-path="url(#sj' + w.id + ')"><path class="sv-liq" d="M0 ' + y + ' Q 20 ' + (y - 4) + ' 40 ' + y + ' T 80 ' + y + ' V100 H0Z"/></g>' +
          '<path class="sv-o" d="M18 18h44c6 6 8 12 8 22v44a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10V40c0-10 2-16 8-22zM16 8h48v10H16z"/></svg>' +
          '<div><div class="w-sub">' + esc(w.name || 'هدفي') + '</div><div class="w-big" style="font-size:30px">' + money(w.saved) + '</div><div class="w-sub">من ' + money(w.goal) + (p >= 1 ? ' · وصلت! 🎉' : ' · باقي ' + money(w.goal - w.saved)) + '</div></div></div>' +
          '<form class="w-form" data-a="add"><input type="number" class="w-in" name="v" placeholder="حطيت كم؟"><button class="wb pri">' + I('plus') + 'أضف</button><button type="button" class="wb ic" data-a="sub" aria-label="سحبت">' + I('minus') + '</button></form>'
      };
    },
    act: {
      setup: (w, f) => { const g = +f.g.value; if (!g) return false; w.goal = g; w.name = f.n.value.trim(); },
      add: (w, f) => { const v = +f.v.value; if (!v) return false; w.saved += v; vibrate(w.saved >= w.goal ? [60, 40, 60, 40, 120] : 25); },
      sub: (w, el) => { const f = el.closest('form'), v = +f.v.value; if (!v) return false; w.saved = Math.max(0, w.saved - v); }
    }
  });

  MW.register('debts', {
    cat: 'money', name: 'الديون', icon: 'handshake', hue: 'var(--c-sport)', hint: 'لك وعليك. «فلان مطلوب لي 200» 😂', title: 'الديون',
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
    act: { del: MW.listAct.del, paid: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) { x.done = true; vibrate(30); MW.util.toast('تسدد ✓'); } }, add: (w, f) => { const n = f.n.value.trim(), v = +f.v.value; if (!n || !v) return false; (w.items = w.items || []).push({ id: uid(), n, v, k: f.k.value }); } }
  });
})();
