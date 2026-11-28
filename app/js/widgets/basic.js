/* أقسام أساسية: قائمة، ملاحظة، روابط، عد تنازلي، عدّاد */
(function () {
  const { esc, NUM, uid, days } = MW.util;
  const I = window.MWI;
  const tickBtn = (on, a, id) => '<button type="button" class="w-tick' + (on ? ' on' : '') + '" data-a="' + a + '" data-id="' + id + '" aria-label="تم">' + I('check') + '</button>';
  const xBtn = (a, id) => '<button type="button" class="w-x" data-a="' + a + '" data-id="' + id + '" aria-label="حذف">' + I('x') + '</button>';
  MW.listUI = function (items, opts) {
    opts = opts || {};
    return '<ul class="w-list">' + items.map(x => '<li class="' + (x.done ? 'done' : '') + '">' + (opts.noTick ? '' : tickBtn(x.done, 'tog', x.id)) + '<span>' + esc(x.t) + '</span>' + (x.note ? '<small>' + esc(x.note) + '</small>' : '') + xBtn('del', x.id) + '</li>').join('') + '</ul>' +
      (opts.noAdd ? '' : '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="' + (opts.ph || 'أضف…') + '" aria-label="إضافة"><button class="wb ic" aria-label="إضافة">' + I('plus') + '</button></form>');
  };
  MW.listAct = {
    tog: (w, el) => { const it = (w.items || []).find(x => x.id === el.dataset.id); if (it) it.done = !it.done; },
    del: (w, el) => { w.items = (w.items || []).filter(x => x.id !== el.dataset.id); },
    add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, done: false }); setTimeout(() => { const i = document.querySelector('[data-blk="' + w.id + '"] [data-a="add"] input'); i && i.focus(); }, 30); }
  };

  MW.register('list', { cat: 'basic', name: 'قائمة', icon: 'check', hue: 'var(--blue)', hint: 'أي شي تشطب عليه', title: 'قائمتي', init: w => { w.items = []; },
    render: w => { const left = (w.items || []).filter(x => !x.done).length; return { meta: (w.items || []).length ? NUM(left) + ' باقي' : '', html: MW.listUI(w.items || []) }; }, act: MW.listAct });

  MW.register('note', { cat: 'basic', name: 'ملاحظة', icon: 'note', hue: 'var(--sand)', hint: 'نص حر', title: 'ملاحظات', init: w => { w.text = ''; },
    render: w => ({ meta: '', html: '<textarea class="w-in" rows="5" data-a="txt" data-on="input" placeholder="اكتب أي شي…">' + esc(w.text || '') + '</textarea>' }),
    act: { txt: (w, el) => { w.text = el.value; return 'quiet'; } } });

  MW.register('links', { cat: 'basic', name: 'روابط', icon: 'link', hue: 'var(--cyan)', hint: 'مواقع تفتحها بضغطة', title: 'روابط',
    init: w => { w.items = []; },
    render: w => ({ meta: '', html: '<div class="w-row">' + (w.items || []).map(x => '<span class="w-chip"><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + I('link') + esc(x.t) + '</a>' + xBtn('del', x.id) + '</span>').join('') + '</div>' +
      '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="الاسم"><input class="w-in" name="u" placeholder="الرابط" dir="ltr"><button class="wb ic" aria-label="إضافة">' + I('plus') + '</button></form>' }),
    act: { del: MW.listAct.del, add: (w, f) => { let t = f.t.value.trim(), u = f.u.value.trim(); if (!u) return false; if (!/^[a-z]+:/i.test(u)) u = 'https://' + u; if (!/^(https?|mailto|tel):/i.test(u)) return false; if (!t) { try { t = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { t = u; } } (w.items = w.items || []).push({ id: uid(), t, url: u }); } } });

  // أقرب تاريخ ميلادي لشهر ويوم هجري
  function nextHijri(m, d) { const t = new Date(); t.setHours(0, 0, 0, 0); for (let i = 0; i < 400; i++) { const x = new Date(t); x.setDate(t.getDate() + i); const h = MW.util.hijri(x); if (h && h.m === m && h.d === d) return MW.util.ymd(x); } return ''; }
  MW.register('countdown', { cat: 'fun', name: 'عداد لأي شي', icon: 'hourglass', hue: 'var(--c-social)', hint: 'الإجازة، العيد، رمضان، زواج صديقك…', title: 'باقي على',
    init: w => { w.date = ''; w.mode = 'to'; w.label = ''; },
    render: w => {
      const since = w.mode === 'since';
      const seg = '<div class="w-seg"><button type="button" data-a="mode" data-v="to" class="' + (!since ? 'on' : '') + '">باقي على</button><button type="button" data-a="mode" data-v="since" class="' + (since ? 'on' : '') + '">صار لي</button></div>';
      if (!w.date) {
        const y = new Date().getFullYear();
        const Q = since ? [] : [['رمضان', () => nextHijri(9, 1)], ['عيد الفطر', () => nextHijri(10, 1)], ['عيد الأضحى', () => nextHijri(12, 10)], ['نهاية السنة', () => y + '-12-31']];
        return { meta: '', html: seg + '<div class="cd-empty"><b>' + (since ? 'من متى؟' : 'على وش تعد؟') + '</b>' +
          (Q.length ? '<div class="w-row cd-q">' + Q.map(([n, f]) => '<button type="button" class="wb sm" data-a="q" data-n="' + n + '" data-d="' + f() + '">' + n + '</button>').join('') + '</div><small class="w-sub">أو اختر بنفسك:</small>' : '') +
          '<input class="w-in" data-a="lbl" data-on="input" maxlength="30" placeholder="' + (since ? 'مثلاً: بديت النادي' : 'مثلاً: الإجازة') + '" value="' + esc(w.label || '') + '">' +
          MW.util.dateIn('data-a="date"', '', since ? 'من أي تاريخ؟' : 'اختر التاريخ') + '</div>' };
      }
      const d = days(new Date(), w.date + 'T00:00'), passed = !since && d < 0, n = since ? -d : d;
      const lab = n === 0 ? 'اليوم! 🎉' : since || passed ? 'يوم' + (w.label ? ' من ' + esc(w.label) : '') : 'يوم' + (w.label ? ' على ' + esc(w.label) : '');
      return { meta: passed ? 'خلص' : '', html: seg +
        '<div class="w-big cd-big">' + (n === 0 ? '' : NUM(Math.abs(n))) + '<small>' + (passed ? 'صار له ' : '') + lab + '</small></div>' +
        (!since && n > 0 && n <= 60 ? MW.util.bar(60 - n, 60, 'var(--wc)') : '') +
        '<div class="w-row sp">' + MW.util.dateIn('data-a="date"', w.date, 'التاريخ') + '<button type="button" class="wb sm ghost" data-a="reset">عداد جديد</button></div>' };
    },
    act: { date: (w, el) => { w.date = el.value; }, mode: (w, el) => { w.mode = el.dataset.v; }, lbl: (w, el) => { w.label = el.value; return 'quiet'; },
      q: (w, el) => { if (!el.dataset.d) return false; w.date = el.dataset.d; w.label = el.dataset.n; if (w.title === 'باقي على') w.title = 'باقي على ' + el.dataset.n; },
      reset: w => { w.date = ''; w.label = ''; } } });

  MW.register('counter', { cat: 'basic', name: 'عدّاد', icon: 'plus', hue: 'var(--violet)', hint: 'رقم تزيده وتنقصه', title: 'عدّاد', init: w => { w.n = 0; w.target = 0; },
    render: w => ({ meta: w.target ? NUM(Math.round(w.n / w.target * 100)) + '٪' : '', html: '<div class="w-row sp"><button type="button" class="wb ic" data-a="dec" aria-label="نقص">' + I('minus') + '</button><div class="w-big">' + NUM(w.n) + (w.target ? '<small>من ' + NUM(w.target) + '</small>' : '') + '</div><button type="button" class="wb ic" data-a="inc" aria-label="زيد">' + I('plus') + '</button></div>' +
      (w.target ? MW.util.bar(w.n, w.target) : '') + '<label class="w-row w-sub">الهدف<input type="number" min="0" class="w-in" style="width:90px" data-a="tg" value="' + (w.target || '') + '" placeholder="بدون"></label>' }),
    act: { inc: w => { w.n++; }, dec: w => { w.n = Math.max(0, w.n - 1); }, tg: (w, el) => { w.target = Math.max(0, +el.value || 0); } } });
})();
