/* أقسام أساسية: قائمة، ملاحظة، روابط، عد تنازلي، عدّاد */
(function () {
  const { esc, NUM, uid, days } = MW.util; const vibrate = MW.util.vibrate;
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
  // ================= عداداتي: كل مناسبة بلونها وأيقونتها، والجاية واللي مضت =================
  const CDC = ['#e8445a', '#f08a3c', '#e9b949', '#3fb27f', '#24a9a6', '#3b82f6', '#5b5bd6', '#8e4ec6', '#d9468f', '#9a6b4b'];
  const CDI = ['⏳', '🎂', '🎉', '✈️', '🏖️', '🎓', '💍', '🕋', '🌙', '🐑', '🇸🇦', '📚', '💼', '🏆', '🎁', '❤️', '🏠', '🚗', '⚽', '👶'];
  const CDT = [['رمضان', '🌙', () => nextHijri(9, 1), 0], ['عيد الفطر', '🎉', () => nextHijri(10, 1), 1], ['عيد الأضحى', '🐑', () => nextHijri(12, 10), 2], ['اليوم الوطني', '🇸🇦', () => { const n = new Date(), y = n.getMonth() > 8 || (n.getMonth() === 8 && n.getDate() > 23) ? n.getFullYear() + 1 : n.getFullYear(); return y + '-09-23'; }, 3],
    ['يوم التأسيس', '🏛️', () => { const n = new Date(), y = n.getMonth() > 1 || (n.getMonth() === 1 && n.getDate() > 22) ? n.getFullYear() + 1 : n.getFullYear(); return y + '-02-22'; }, 9], ['نهاية السنة', '🎆', () => new Date().getFullYear() + '-12-31', 6]];
  const fmtCD = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  // التاريخ الفعلي (لو يتكرر كل سنة نجيب أقرب مرة جاية)
  function cdWhen(x) {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    let d = new Date(x.d + 'T00:00');
    if (x.rep === 'y' && !x.since && d < t0) d = MW.util.yearly(x.d, t0);
    if (x.time) { const [h, mi] = x.time.split(':').map(Number); d.setHours(h, mi); }
    return d;
  }
  function cdCount(x) {
    const d = cdWhen(x), now = new Date(), t0 = new Date(now); t0.setHours(0, 0, 0, 0);
    const dd = Math.round((new Date(d).setHours(0, 0, 0, 0) - t0) / 864e5);
    const ms = d - now, unit = x.unit || 'd', a = Math.abs(dd);
    if (dd === 0 && x.time && ms > 0) { const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60; return { n: h ? h + ':' + String(m).padStart(2, '0') : m, u: h ? 'ساعة' : 'دقيقة', dd, d }; }
    if (dd === 0) return { n: 'اليوم', u: '', dd, d };
    if (unit === 'w' && a >= 7) return { n: Math.floor(a / 7), u: a % 7 ? (Math.floor(a / 7) > 2 && Math.floor(a / 7) < 11 ? 'أسابيع و' : 'أسبوع و') + MW.util.dn(a % 7) : Math.floor(a / 7) > 2 && Math.floor(a / 7) < 11 ? 'أسابيع' : 'أسبوع', dd, d };
    if (unit === 'm' && a >= 30) { const mo = Math.max(1, Math.floor(a / 30.44)); return { n: mo, u: mo > 2 && mo < 11 ? 'أشهر' : 'شهر', dd, d }; }
    return { n: a, u: a === 1 ? 'يوم' : a === 2 ? 'يومين' : a <= 10 ? 'أيام' : 'يوم', dd, d };
  }
  const cdEsc = s => esc(s);
  MW.register('countdown', {
    cat: 'fun', name: 'عداداتي', icon: 'hourglass', hue: 'var(--c-social)', hint: 'كل مناساتك الجاية بألوان: رمضان، العيد، الإجازة، ميلادك…', title: 'عداداتي', tick: 60,
    init: w => { w.items = []; w.view = 'f'; },
    render: (w, ctx) => {
      // نقل العداد القديم (عداد واحد) للشكل الجديد
      if (!w.items) { w.items = w.date ? [{ id: uid(), t: w.label || 'مناسبة', d: w.date, c: CDC[0], ic: '⏳', since: w.mode === 'since' }] : []; delete w.date; }
      // اختباراتك في التقويم تطلع هنا لحالها (ما نكرر اللي كتبته بنفسك)
      const dk = t => MW.util.ymd(new Date(t)), EX = window.Links.exams(ctx.D, new Date()).filter(e => !w.items.some(x => x.d === dk(e.start) && window.Links.norm(x.t) === window.Links.norm(e.title)));
      const its = w.items.concat(w.noex ? [] : EX.map(e => ({ id: e.id, ex: 1, t: e.title, d: dk(e.start), time: e.allDay ? '' : new Date(e.start).toTimeString().slice(0, 5), c: CDC[5], ic: '📚' }))).map(x => Object.assign({ k: cdCount(x) }, x));
      const fut = its.filter(x => x.since ? x.k.dd > 0 : x.k.dd >= 0).sort((a, b) => a.k.d - b.k.d);
      const past = its.filter(x => x.since ? x.k.dd <= 0 : x.k.dd < 0).sort((a, b) => b.k.d - a.k.d);
      const v = w.view === 'p' ? 'p' : 'f', list = v === 'p' ? past : fut;
      const row = (x, i) => '<div class="cd-r' + (v === 'f' && !i ? ' top' : '') + '" style="--cc:' + (x.c || CDC[0]) + '">' +
        '<span class="cd-ic">' + (x.ic || '⏳') + '</span>' +
        '<button type="button" class="cd-tx" ' + (x.ex ? 'data-ev="' : 'data-a="edit" data-id="') + x.id + '"><b>' + cdEsc(x.t) + '</b><small>' + fmtCD.format(x.k.d) + (x.time ? ' · ' + x.time : '') + (x.rep === 'y' ? ' · كل سنة' : '') + (x.ex ? ' · من تقويمك' : '') + '</small></button>' +
        '<button type="button" class="cd-n" ' + (x.ex ? 'data-ev="' + x.id + '" title="افتح الاختبار"' : 'data-a="unit" data-id="' + x.id + '" title="غيّر الوحدة"') + '><b' + (x.k.u ? '' : ' class="wd"') + '>' + x.k.n + '</b>' + (x.k.u ? '<small>' + (x.k.dd < 0 ? 'مضى ' : '') + x.k.u + '</small>' : '') + '</button></div>';
      const ed = w.editing && w.items.find(x => x.id === w.editing), adding = w.adding || ed;
      const form = !adding ? '' : '<form class="cd-f" data-a="save" style="--cc:' + ((ed && ed.c) || w.pickC || CDC[w.items.length % CDC.length]) + '">' +
        '<div class="cd-fh"><b>' + (ed ? 'تعديل العداد' : 'عداد جديد') + '</b><button type="button" class="w-x" data-a="close" aria-label="إغلاق">' + I('x') + '</button></div>' +
        (!ed ? '<div class="cd-tpl">' + CDT.map(([n, ic]) => '<button type="button" class="wb sm" data-a="tpl" data-n="' + n + '">' + ic + ' ' + n + '</button>').join('') + '</div>' : '') +
        '<input class="w-in" name="t" maxlength="40" placeholder="وش المناسبة؟ (إجازة، زواج أخوي…)" value="' + cdEsc(ed ? ed.t : '') + '" required>' +
        '<div class="w-row">' + MW.util.dateIn('name="d"', ed ? ed.d : '', 'التاريخ') + MW.util.timeIn('name="time"', ed ? ed.time || '' : '', 'وقت (اختياري)') + '</div>' +
        '<div class="cd-sw">' + MW.util.colors('c', CDC, (ed && ed.c) || w.pickC || CDC[w.items.length % CDC.length]) + '</div>' +
        '<div class="cd-icons">' + MW.util.icons('ic', CDI, (ed && ed.ic) || '⏳') + '</div>' +
        '<div class="w-row sp"><span class="w-row"><label class="cd-chk"><input type="checkbox" name="rep"' + (ed && ed.rep === 'y' ? ' checked' : '') + '> يتكرر كل سنة</label><label class="cd-chk"><input type="checkbox" name="since"' + (ed && ed.since ? ' checked' : '') + '> أعد من بعده (صار لي)</label></span></div>' +
        '<div class="w-row sp">' + (ed ? '<button type="button" class="wb sm ghost" data-a="del" data-id="' + ed.id + '">احذف</button>' : '<span></span>') + '<button class="wb pri">' + (ed ? 'حفظ' : 'أضف العداد') + '</button></div></form>';
      return {
        meta: fut.length ? fut.length + ' جاية' : '',
        html: (its.length ? '<div class="cd-list">' + (list.length ? list.map(row).join('') : '<div class="w-empty">' + (v === 'p' ? 'ما فيه عدادات مضت' : 'كل العدادات مضت، أضف جديد') + '</div>') + '</div>' : (adding ? '' : MW.util.empty('عدّاد لكل شي تنتظره', 'رمضان، العيد، الإجازة، زواج أخوك، ميلادك… كل واحد بلونه'))) + form +
          '<div class="cd-bar">' + (its.length ? '<div class="w-seg"><button type="button" data-a="view" data-v="f" class="' + (v === 'f' ? 'on' : '') + '">الجاية ' + fut.length + '</button><button type="button" data-a="view" data-v="p" class="' + (v === 'p' ? 'on' : '') + '">اللي مضت ' + past.length + '</button></div>' : '<span></span>') +
          (adding ? '' : '<button type="button" class="wb pri cd-add" data-a="add">' + I('plus') + 'عداد</button>') + '</div>' + (EX.length ? '<button type="button" class="wb sm ghost" data-a="noex" style="align-self:flex-start">' + (w.noex ? 'أظهر اختباراتي هنا' : 'أخفِ اختباراتي من هنا') + '</button>' : '')
      };
    },
    act: {
      view: (w, el) => { w.view = el.dataset.v; },
      noex: w => { w.noex = !w.noex; },
      add: w => { w.adding = true; w.editing = null; },
      close: w => { w.adding = false; w.editing = null; },
      edit: (w, el) => { w.editing = el.dataset.id; w.adding = false; },
      unit: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) x.unit = { d: 'w', w: 'm', m: 'd' }[x.unit || 'd']; },
      tpl: (w, el) => { const t = CDT.find(z => z[0] === el.dataset.n); if (!t) return false; const d = t[2](); if (!d) return false; if ((w.items || []).some(x => x.t === t[0] && x.d === d)) { MW.util.toast('«' + t[0] + '» موجود عندك'); return false; } (w.items = w.items || []).push({ id: uid(), t: t[0], ic: t[1], d, c: CDC[t[3]], rep: /الوطني|التأسيس|نهاية/.test(t[0]) ? 'y' : '' }); w.adding = false; w.view = 'f'; vibrate(15); },
      del: (w, el) => { w.items = w.items.filter(x => x.id !== el.dataset.id); w.editing = null; },
      save: (w, f) => {
        const t = f.t.value.trim(), d = f.d.value; if (!t || !d) { MW.util.toast('اكتب الاسم والتاريخ'); return false; }
        const o = { t, d, time: f.time.value || '', c: (f.querySelector('[name=c]:checked') || {}).value || CDC[0], ic: (f.querySelector('[name=ic]:checked') || {}).value || '⏳', rep: f.rep.checked ? 'y' : '', since: f.since.checked };
        const ex = w.editing && w.items.find(x => x.id === w.editing);
        if (ex) Object.assign(ex, o); else (w.items = w.items || []).push(Object.assign({ id: uid() }, o));
        w.adding = false; w.editing = null; w.view = (o.since || o.rep !== 'y') && o.d < MW.util.ymd(new Date()) || (o.since && o.d === MW.util.ymd(new Date())) ? 'p' : 'f'; vibrate(15);
      }
    }
  });

  MW.register('counter', { cat: 'basic', name: 'عدّاد', icon: 'plus', hue: 'var(--violet)', hint: 'رقم تزيده وتنقصه', title: 'عدّاد', init: w => { w.n = 0; w.target = 0; },
    render: w => ({ meta: w.target ? NUM(Math.round(w.n / w.target * 100)) + '%' : '', html: '<div class="w-row sp"><button type="button" class="wb ic" data-a="dec" aria-label="نقص">' + I('minus') + '</button><div class="w-big">' + NUM(w.n) + (w.target ? '<small>من ' + NUM(w.target) + '</small>' : '') + '</div><button type="button" class="wb ic" data-a="inc" aria-label="زيد">' + I('plus') + '</button></div>' +
      (w.target ? MW.util.bar(w.n, w.target) : '') + '<label class="w-row w-sub">الهدف<input type="number" min="0" class="w-in" style="width:90px" data-a="tg" value="' + (w.target || '') + '" placeholder="بدون"></label>' }),
    act: { inc: w => { w.n++; }, dec: w => { w.n = Math.max(0, w.n - 1); }, tg: (w, el) => { w.target = Math.max(0, +el.value || 0); } } });
})();
