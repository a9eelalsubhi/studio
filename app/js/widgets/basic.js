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

  MW.register('countdown', { cat: 'fun', name: 'عداد لأي شي', icon: 'hourglass', hue: 'var(--c-social)', hint: 'الإجازة، العيد، زواج صديقك…', title: 'باقي على',
    init: w => { w.date = ''; w.mode = 'to'; },
    render: w => {
      const d = w.date ? days(new Date(), w.date + 'T00:00') : null, since = w.mode === 'since';
      const n = d == null ? null : since ? -d : d;
      const big = n == null ? '—' : NUM(Math.abs(n));
      return { meta: '', html: '<div class="w-seg"><button type="button" data-a="mode" data-v="to" class="' + (!since ? 'on' : '') + '">باقي على</button><button type="button" data-a="mode" data-v="since" class="' + (since ? 'on' : '') + '">صار لي</button></div>' +
        '<div class="w-big">' + big + '<small>' + (n == null ? 'اختر التاريخ' : n === 0 ? 'اليوم!' : 'يوم') + '</small></div>' +
        '<label class="w-row w-sub">' + (since ? 'من تاريخ' : 'التاريخ') + '<input type="date" class="w-in" data-a="date" value="' + esc(w.date || '') + '"></label>' };
    },
    act: { date: (w, el) => { w.date = el.value; }, mode: (w, el) => { w.mode = el.dataset.v; } } });

  MW.register('counter', { cat: 'basic', name: 'عدّاد', icon: 'plus', hue: 'var(--violet)', hint: 'رقم تزيده وتنقصه', title: 'عدّاد', init: w => { w.n = 0; w.target = 0; },
    render: w => ({ meta: w.target ? NUM(Math.round(w.n / w.target * 100)) + '٪' : '', html: '<div class="w-row sp"><button type="button" class="wb ic" data-a="dec" aria-label="نقص">' + I('minus') + '</button><div class="w-big">' + NUM(w.n) + (w.target ? '<small>من ' + NUM(w.target) + '</small>' : '') + '</div><button type="button" class="wb ic" data-a="inc" aria-label="زيد">' + I('plus') + '</button></div>' +
      (w.target ? MW.util.bar(w.n, w.target) : '') + '<label class="w-row w-sub">الهدف<input type="number" min="0" class="w-in" style="width:90px" data-a="tg" value="' + (w.target || '') + '" placeholder="بدون"></label>' }),
    act: { inc: w => { w.n++; }, dec: w => { w.n = Math.max(0, w.n - 1); }, tg: (w, el) => { w.target = Math.max(0, +el.value || 0); } } });
})();
