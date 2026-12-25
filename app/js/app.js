/* ==================== مدار — شاشة وحدة ==================== */
(function () {
  'use strict';
  const P = window.AseelParser, S = window.Store, PR = window.Prayer;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = () => S.data;
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon =id => '<svg><use href="#' + id + '"/></svg>';

  // ---------- التصنيفات ----------
  const CATS = { study: 'دراسة', exam: 'امتحان', health: 'صحة', meeting: 'اجتماع', deen: 'عبادة', sport: 'رياضة', social: 'اجتماعي', match: 'ماتشات', project: 'محتوى ومشاريع', personal: 'شخصي' };
  const catOk = c => CATS[c] ? c : 'personal';
  const cvar = c => 'var(--c-' + catOk(c) + ')';
  const catIcon = c => icon('c-' + catOk(c));
  const SUBJ_ICONS = ['anatomy', 'embryo', 'histo', 'biochem', 'physio', 'patho', 'pharma', 'radio', 'micro', 'immuno'];
  const subjIcon = id => icon('s-' + (SUBJ_ICONS.includes(id) ? id : 'other'));

  // ---------- التاريخ ----------
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const fromYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const sameDay = (a, b) => ymd(a) === ymd(b);
  const fmtT = d => P.fmtTime(d);
  const hm = d => { let h = d.getHours() % 12 || 12; return h + ':' + pad(d.getMinutes()); };
  const fmtG = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtGY = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' });
  const fmtShort = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'short', day: 'numeric', month: 'short' });
  let fmtH, fmtHM, fmtHD;
  try {
    fmtH = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
    fmtHM = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { month: 'long', year: 'numeric' });
    fmtHD = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric' });
  } catch (e) { fmtH = fmtHM = fmtHD = { format: () => '' }; }
  const hijri = d => fmtH.format(d).replace(/\s*هـ$/, '') + '\u00a0هـ';
  function dayLabel(d) { const x = P.describe(d); return Math.abs(x.diff) <= 2 ? x.day + ' ' + x.date : x.dayName + ' ' + x.date; }
  function inWords(ms) {
    const m = Math.max(1, Math.round(ms / 60000));
    if (m < 60) return m + ' <small>دقيقة</small>';
    let h = Math.floor(m / 60), r = m % 60;
    if (h < 24) return h + (r ? ':' + pad(r) : '') + ' <small>' + (h === 1 && !r ? 'ساعة' : 'ساعة') + '</small>';
    const d = Math.max(1, Math.round((sod(new Date(Date.now() + ms)) - sod(new Date())) / 864e5)); // بعدد أيام التقويم، نفس باقي الأقسام
    return d === 1 ? 'يوم' : d === 2 ? 'يومين' : d + ' <small>' + (d > 10 ? 'يوم' : 'أيام') + '</small>';
  }

  // ---------- استعلامات ----------
  const evStart = e => new Date(e.start);
  const evEnd = e => e.allDay ? addDays(sod(new Date(e.start)), 1) : e.end ? new Date(e.end) : new Date(new Date(e.start).getTime() + 3600000);
  function eventsOn(day) {
    return D().events.map(e => S.occ(e, day)).filter(Boolean).sort((a, b) => (b.allDay - a.allDay) || (evStart(a) - evStart(b)));
  }
  const upcoming = now => D().events.map(e => { if (!e.repeat) return e; for (let i = -1; i < 400; i++) { const o = S.occ(e, addDays(now, i)); if (o && evEnd(o) > now) return o; } return e; }).filter(e => !e.allDay && evEnd(e) > now).sort((a, b) => evStart(a) - evStart(b));

  // ---------- تنبيه مع تراجع ----------
  let toastTimer;
  function toast(msg, undo) {
    const t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button>تراجع</button>' : '');
    if (undo) t.querySelector('button').onclick = () => { undo(); t.classList.remove('show'); };
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), undo ? 6000 : 2400);
  }
  // تراجع عن حذف: نرجّع العنصر نفسه بس، واللي سويته بعده يبقى
  const undoDel = (key, it) => { const a = D()[key], i = a.indexOf(it); return () => { const b = D()[key]; if (!b.some(x => x.id === it.id)) { b.splice(Math.max(0, Math.min(i, b.length)), 0, it); S.save(); } }; };

  // ==================== الوقت ====================
  function renderTime() {
    const now = new Date(), h = now.getHours(), nm = D().name || '';
    $('#clock').textContent = hm(now);
    $('#ampm').textContent = h < 12 ? 'ص' : 'م';
    $('#miniClock').textContent = hm(now) + (h < 12 ? ' ص' : ' م');
    const gr = (h < 4 ? 'سهران' : h < 12 ? 'صباح الخير' : h < 17 ? 'يسعد ظهرك' : 'مساء الخير'), ge = $('#greeting'), full = gr + (nm ? ' يا ' + nm : '');
    if (ge.textContent !== full) { ge.textContent = gr; if (nm) { const s = document.createElement('span'); s.className = 'g-nm'; s.textContent = ' يا ' + nm; ge.append(s); } }
    // الشعار نفسه هو الاسم؟ على الجوال ما نكرره في الترحيب
    const br = D().brand || {}; ge.classList.toggle('named', !!nm && (br.style || 'word') === 'word' && (br.text || nm).trim() === nm.trim());
    $('#gdate').textContent = fmtG.format(now);
    $('#hdate').textContent = hijri(now);
    renderPrayer(now);
  }

  // ==================== الصلاة ====================
  function renderPrayer(now) {
    const n = PR.next(now), t = n.times;
    const diff = n.at - now, m = Math.round(diff / 60000);
    const txt = m < 60 ? m + ' دقيقة' : Math.floor(m / 60) + ':' + pad(m % 60) + ' ساعة';
    $('#prayNext').textContent = n.name + ' بعد ' + txt;
    $('#miniPray').textContent = n.name + ' ' + hm(n.at);
    $('#prayGrid').innerHTML = PR.ORDER.map(k => {
      const cls = (!n.tomorrow && k === n.key) ? 'now' : (t[k] < now ? 'past' : '');
      return '<div class="' + cls + '"><small>' + PR.NAMES[k] + '</small><b>' + hm(t[k]) + '</b></div>';
    }).join('');
  }

  // ==================== حديث اليوم ====================
  const HADITH = [
    ['إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى', 'متفق عليه'],
    ['من سلك طريقًا يلتمس فيه علمًا سهّل الله له به طريقًا إلى الجنة', 'رواه مسلم'],
    ['أحب الأعمال إلى الله أدومها وإن قلّ', 'متفق عليه'],
    ['احرص على ما ينفعك، واستعن بالله ولا تعجز', 'رواه مسلم'],
    ['المؤمن القوي خير وأحب إلى الله من المؤمن الضعيف، وفي كلٍّ خير', 'رواه مسلم'],
    ['يسّروا ولا تعسّروا، وبشّروا ولا تنفّروا', 'متفق عليه'],
    ['الكلمة الطيبة صدقة', 'متفق عليه'],
    ['من كانت الآخرة همّه جعل الله غناه في قلبه، وجمع له شمله، وأتته الدنيا وهي راغمة', 'رواه الترمذي'],
    ['لا يشكر الله من لا يشكر الناس', 'رواه أبو داود والترمذي'],
    ['إن الله يحب إذا عمل أحدكم عملًا أن يتقنه', 'رواه الطبراني والبيهقي، وحسّنه الألباني']
  ];
  function renderHadith() {
    const now = new Date(), doy = Math.floor((sod(now) - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const [t, src] = HADITH[doy % HADITH.length];
    $('#hadithCard').innerHTML = '<div class="panel-h"><h2 data-title>حديث اليوم</h2><button type="button" class="hd-x" data-hide-hadith aria-label="أخفِ حديث اليوم" title="أخفِ">×</button></div><span class="label">قال رسول الله ﷺ</span><q>«' + esc(t) + '»</q><small>' + esc(src) + ' · <a href="https://dorar.net/hadith/search?q=' + encodeURIComponent(t.split('،')[0]) + '" target="_blank" rel="noopener">تحقق من الدرر السنية</a></small>';
  }

  // ==================== يومك ====================
  // فوق: الشي الحين أو الجاي (موعد أو كلاس). تحته: اللي باقي اليوم من كل الأقسام
  let tdAll = false;
  function renderNext() {
    const now = new Date(), LK = window.Links, card = $('#nextCard'), today = sod(now), DY = n => n === 1 ? 'بكرة' : n === 2 ? 'بعد يومين' : 'بعد ' + n + (n <= 10 ? ' أيام' : ' يوم');
    const tl = upcoming(now).map(e => ({ title: e.title, s: evStart(e), en: evEnd(e), cat: e.cat, ev: e.id }));
    const cls = LK.classesOn(D(), today).filter(c => (c.end || c.start) > now), nc = LK.nextClass(D(), now);
    if (nc && !cls.length) cls.push(nc);
    cls.forEach(c => tl.push({ title: c.title, s: c.start, en: c.end, cat: 'study', w: c.w, room: c.room }));
    tl.sort((a, b) => a.s - b.s);
    const cur = tl.find(e => e.s <= now), next = tl.find(e => e !== cur && e.s > now), main = cur || next;
    const go = x => x.ev ? ' data-ev="' + x.ev + '"' : ' data-td-open="' + x.w + '"';

    // اللي باقي اليوم
    let rows = tl.filter(x => x !== main && sameDay(x.s, now)).map(x => ({ at: x.s, t: x.title, s: x.room || '', ic: catIcon(x.cat), hue: cvar(x.cat), ev: x.ev, w: x.w }));
    eventsOn(today).filter(e => e.allDay && e.cat !== 'exam').forEach(e => rows.push({ t: e.title, s: 'طول اليوم', ic: catIcon(e.cat), hue: cvar(e.cat), ev: e.id }));
    LK.exams(D(), now).filter(e => e.id !== (main || {}).ev && (e.allDay || !sameDay(evStart(e), now)) && LK.days(now, e.start) <= 14).slice(0, 2).forEach(e => {
      const d = LK.days(now, e.start), p = LK.study(D(), e);
      rows.push({ t: e.title, s: d <= 0 ? 'اليوم، بالتوفيق' : DY(d) + (p && p.left ? ' · ذاكر ' + lecN(Math.ceil(p.left / d)) + ' باليوم' : ''), ic: catIcon('exam'), hue: cvar('exam'), ev: e.id });
    });
    if (window.MW && MW.today) rows = rows.concat(MW.today());
    const timed = rows.filter(x => x.at).sort((a, b) => a.at - b.at), rest = rows.filter(x => !x.at).sort((a, b) => (a.p || 0) - (b.p || 0));
    if (timed.length) { const n = PR.next(now); if (!n.tomorrow) { timed.push({ at: n.at, t: n.name, s: '', ic: catIcon('deen'), hue: cvar('deen'), pray: 1 }); timed.sort((a, b) => a.at - b.at); } }
    rows = timed.concat(rest);
    const ph = innerWidth <= 760, lim = ph ? 6 : 9, cut = rows.length > lim && !tdAll ? (ph ? 5 : 8) : rows.length;
    const row = x => '<li class="td-r' + (x.late ? ' late' : '') + (x.pray ? ' pray' : '') + '" style="--c:' + (x.hue || 'var(--coral)') + '"><' + (x.pray ? 'div' : 'button type="button"' + go(x)) + ' class="td-b"><span class="td-i">' + x.ic + '</span><span class="td-x"><b>' + esc(x.t) + '</b>' + (x.s || x.late ? '<small>' + (x.late ? 'فات وقتها' + (x.s ? ' · ' : '') : '') + esc(x.s || '') + '</small>' : '') + '</span>' + (x.at ? '<time>' + fmtT(x.at) + '</time>' : '') + '</' + (x.pray ? 'div' : 'button') + '>' +
      (x.act ? '<button type="button" class="td-ok" data-td-do="' + x.act + '" data-w="' + x.w + '"' + Object.entries(x.data || {}).map(([k, v]) => ' data-' + k + '="' + esc(v) + '"').join('') + ' aria-label="' + esc(x.lbl || 'تم') + '" title="' + esc(x.lbl || 'تم') + '">' + icon('i-tick') + '</button>' : '') + '</li>';
    const list = rows.length ? '<div class="td"><small class="td-h">باقي يومك</small><ul>' + rows.slice(0, cut).map(row).join('') + '</ul>' + (rows.length > lim ? '<button type="button" class="td-m" data-td-all>' + (tdAll ? 'أقل' : 'و' + (rows.length - cut) + ' غيرها') + '</button>' : '') + '</div>' : '';

    if (!main) {
      const left = D().lectures.filter(l => !l.study).length;
      card.style.setProperty('--c', 'var(--sand)');
      card.innerHTML = '<div class="label"><i></i>يومك</div><div class="title">ما عندك مواعيد جاية</div>' +
        (rows.length ? '' : '<div class="when">' + (left ? 'باقي ' + left + ' محاضرة ما ذاكرتها، خذ وحدة الحين.' : 'وقتك لك.') + '</div>') + list;
      return;
    }
    card.style.setProperty('--c', cvar(main.cat));
    const after = tl.find(e => e !== main && e.s > now);
    card.innerHTML = '<div class="td-main" role="button" tabindex="0"' + go(main) + '><div class="label"><i></i>' + (main === cur ? 'شغّال الحين' : 'الجاي') + '</div>' +
      '<div class="title">' + catIcon(main.cat) + '<span>' + esc(main.title) + '</span></div>' +
      '<div class="when">' + dayLabel(main.s) + ' · ' + fmtT(main.s) + (main.en ? ' – ' + fmtT(main.en) : '') + (main.room ? ' · ' + esc(main.room) : '') + '</div>' +
      '<div class="in">' + (main === cur ? 'باقي ' + inWords(main.en - now) : 'بعد ' + inWords(main.s - now)) + '</div>' +
      (after && !sameDay(after.s, now) ? '<div class="then">بعدها: <b>' + esc(after.title) + '</b> · ' + dayLabel(after.s) + ' ' + fmtT(after.s) + '</div>' : '') + '</div>' + list;
  }
  const lecN = n => n === 1 ? 'محاضرة' : n === 2 ? 'محاضرتين' : n + (n <= 10 ? ' محاضرات' : ' محاضرة');
  $('#nextCard').addEventListener('click', e => {
    if (e.target.closest('[data-td-all]')) { tdAll = !tdAll; renderNext(); return; }
    const d = e.target.closest('[data-td-do]'); if (d) { MW.run(d.dataset.w, d.dataset.tdDo, d); return; }
    const o = e.target.closest('[data-td-open]'); if (o) MW.open(o.dataset.tdOpen);
  });
  $('#nextCard').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.td-main[data-td-open]')) e.target.click(); });
  window.addEventListener('DOMContentLoaded', () => renderNext()); // الأقسام تتسجل بعد هذا الملف

  // ==================== اليوم المختار ====================
  let selDay = sod(new Date());
  let calMonth = new Date(selDay.getFullYear(), selDay.getMonth(), 1);
  const REP = { day: 'كل يوم', week: 'كل أسبوع', month: 'كل شهر', year: 'كل سنة' };
  function remindTxt(m) {
    if (m >= 1440) { const d = Math.round(m / 1440); return d === 1 ? 'يوم' : d === 2 ? 'يومين' : d === 7 ? 'أسبوع' : d + (d <= 10 ? ' أيام' : ' يوم'); }
    if (m >= 60) return m === 60 ? 'ساعة' : m === 120 ? 'ساعتين' : (m / 60) + ' ساعات';
    return m + ' د';
  }
  function evRow(e, now) {
    const s = evStart(e), en = evEnd(e);
    const cls = e.allDay ? '' : (en < now ? ' past' : (s <= now ? ' now' : ''));
    return '<div class="ev-row' + cls + '" style="--c:' + cvar(e.cat) + '" data-ev="' + e.id + '" data-at="' + ymd(s) + '" tabindex="0" role="button">' +
      '<div class="t">' + (e.allDay ? 'طول اليوم' : fmtT(s) + '<small>' + fmtT(en) + '</small>') + '</div><span class="dot"></span>' +
      '<div class="x"><b>' + esc(e.title) + '</b><span>' + CATS[catOk(e.cat)] + (e.repeat ? ' · ' + (REP[e.repeat.every] || '') : '') + (e.remind ? ' · تنبيه قبل ' + remindTxt(e.remind) : '') + '</span></div>' +
      catIcon(e.cat) + '</div>';
  }
  function renderDay() {
    const x = P.describe(selDay), now = new Date(), isToday = sameDay(selDay, now);
    $('#dayTitle').textContent = (Math.abs(x.diff) <= 2 ? x.day : x.dayName) + ' ' + x.date;
    $('#daySub').textContent = (Math.abs(x.diff) <= 2 ? x.dayName + ' · ' : '') + hijri(selDay);
    const evs = eventsOn(selDay);
    // الصلوات تنحط بين المواعيد عشان تشوف يومك كامل
    const pt = PR.compute(selDay);
    const items = evs.map(e => ({ t: e.allDay ? -1 : evStart(e).getTime(), html: null, e }))
      .concat(PR.ORDER.map(k => ({ t: pt[k].getTime(), prayer: k })))
      .concat(window.Links.classesOn(D(), selDay).map(c => ({ t: c.start.getTime(), c })));
    items.sort((a, b) => a.t - b.t);
    let html = '', placed = !isToday;
    for (const it of items) {
      if (!placed && it.t > now.getTime()) { html += '<div class="nowline">الحين ' + fmtT(now) + '</div>'; placed = true; }
      if (it.e) html += evRow(it.e, now);
      else if (it.c) { const c = it.c, en = c.end || c.start; html += '<div class="ev-row' + (en < now ? ' past' : c.start <= now ? ' now' : '') + '" style="--c:var(--c-study)" data-cls="' + c.w + '" tabindex="0" role="button"><div class="t">' + fmtT(c.start) + (c.end ? '<small>' + fmtT(c.end) + '</small>' : '') + '</div><span class="dot"></span><div class="x"><b>' + esc(c.title) + '</b><span>من جدولك' + (c.room ? ' · ' + esc(c.room) : '') + '</span></div>' + catIcon('study') + '</div>'; }
      else html += '<div class="ev-row prayer' + (it.t < now.getTime() ? ' past' : '') + '" style="--c:var(--c-deen)"><div class="t">' + fmtT(new Date(it.t)) + '</div><span class="dot"></span><div class="x"><b>' + PR.NAMES[it.prayer] + '</b></div>' + catIcon('deen') + '</div>';
    }
    if (!placed) html += '<div class="nowline">الحين ' + fmtT(now) + '</div>';
    if (!evs.length && !items.some(x => x.c)) html = '<div class="empty" style="padding:10px">' + icon('i-cal') + 'ما فيه مواعيد ' + (isToday ? 'اليوم' : 'هذا اليوم') + '. قول للمساعد أو اضغط «موعد».</div>' + html;
    $('#agenda').innerHTML = html;
  }
  $('#agenda').addEventListener('click', e => { const c = e.target.closest('[data-cls]'); if (c) MW.open(c.dataset.cls); });
  $('#agenda').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-cls]')) e.target.click(); });
  $('#dayPrev').onclick = () => { setDay(addDays(selDay, -1)); };
  $('#dayNext').onclick = () => { setDay(addDays(selDay, 1)); };
  function setDay(d) { selDay = sod(d); calMonth = new Date(selDay.getFullYear(), selDay.getMonth(), 1); renderCalendar(); renderDay(); }

  // ==================== التقويم ====================
  function renderCalendar() {
    const first = calMonth, start = addDays(first, -first.getDay());
    $('#calTitle').textContent = fmtGY.format(first);
    const hA = fmtHM.format(first), hB = fmtHM.format(new Date(first.getFullYear(), first.getMonth() + 1, 0)), yr = s => (/[0-9]{4}/.exec(s) || [''])[0];
    $('#calHijri').textContent = hA === hB ? hA : (yr(hA) === yr(hB) ? hA.replace(/ *[0-9].*$/, '') : hA) + ' - ' + hB;
    const today = ymd(new Date()), sel = ymd(selDay);
    let html = '';
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i), k = ymd(d);
      if (i === 35 && d.getMonth() !== first.getMonth()) break;
      const evs = eventsOn(d);
      html += '<button class="cd' + (d.getMonth() !== first.getMonth() ? ' out' : '') + (k === today ? ' today' : '') + (k === sel ? ' sel' : '') + '" data-day="' + k + '" aria-label="' + fmtG.format(d) + '">' +
        d.getDate() + '<span class="dots">' + evs.slice(0, 4).map(e => '<i style="--c:' + cvar(e.cat) + '"></i>').join('') + '</span></button>';
    }
    $('#calGrid').innerHTML = html;
  }
  $('#calGrid').addEventListener('click', e => { const c = e.target.closest('[data-day]'); if (!c) return; setDay(fromYmd(c.dataset.day)); if (innerWidth <= 760 || matchMedia('(pointer: coarse)').matches || !$('#agenda').offsetParent) openBigCal(); }); // جدول اليوم مو قدامه؟ نفتح له اليوم
  $('#calGrid').addEventListener('dblclick', e => { const c = e.target.closest('[data-day]'); if (c) openEvent(null, fromYmd(c.dataset.day)); });
  $('#calPrev').onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCalendar(); };
  $('#calNext').onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCalendar(); };
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-ev]'); if (r) { const ev = D().events.find(x => x.id === r.dataset.ev); if (ev) openEvent(ev, null, r.dataset.at); }
    if (e.target.closest('[data-add-event]')) openEvent(null, selDay);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-ev]')) e.target.click(); });

  // ==================== نافذة الموعد ====================
  // زر الإغلاق مو زر إرسال، عشان Enter في أي خانة يحفظ وما يقفل النافذة
  document.addEventListener('click', e => { const x = e.target.closest('[data-dlgx]'); if (x) x.closest('dialog').close(); });
  const evDlg = $('#eventDlg'), evForm = $('#eventForm');
  let editing = null, skipDay = null, pickedCat = 'personal';
  function renderCatPick() {
    $('#catPick').innerHTML = Object.keys(CATS).map(k => '<button type="button" data-cat="' + k + '" class="' + (k === pickedCat ? 'on' : '') + '" style="--c:' + cvar(k) + '">' + catIcon(k) + CATS[k] + '</button>').join('');
  }
  $('#catPick').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { pickedCat = b.dataset.cat; renderCatPick(); } });
  function toggleTimes() { $$('.times input', evForm).forEach(i => i.disabled = evForm.allDay.checked); $('.times').style.opacity = evForm.allDay.checked ? .4 : 1; }
  evForm.allDay.addEventListener('change', toggleTimes);
  function openEvent(ev, day, at) {
    editing = ev || null; skipDay = ev && ev.repeat ? at || null : null;
    $('#eventRep').hidden = !(ev && ev.repeat); $('#eventSkip').hidden = !skipDay;
    $('#eventDelete').lastChild.textContent = ev && ev.repeat ? 'احذف كل المرات' : 'حذف';
    $('#eventDlgTitle').textContent = ev ? 'تعديل الموعد' : 'موعد جديد';
    $('#eventDelete').style.display = ev ? '' : 'none';
    $('#eventIcs').style.display = ev ? '' : 'none';
    const s = ev ? evStart(ev) : (() => { const d = new Date(day || new Date()); d.setHours(Math.min(23, new Date().getHours() + 1), 0, 0, 0); return d; })();
    if (ev && ev.allDay) s.setHours(9, 0, 0, 0);
    const en = ev && !ev.allDay ? evEnd(ev) : new Date(s.getTime() + 3600000);
    evForm.title.value = ev ? ev.title : '';
    evForm.date.value = ymd(s);
    evForm.start.value = pad(s.getHours()) + ':' + pad(s.getMinutes());
    evForm.end.value = pad(en.getHours()) + ':' + pad(en.getMinutes());
    evForm.allDay.checked = ev ? !!ev.allDay : false;
    const rm = String(ev ? (ev.remind || 0) : 30), old = evForm.remind.querySelector('[data-own]'); if (old) old.remove();
    if (![...evForm.remind.options].some(o => o.value === rm)) { const o = new Option('قبل ' + remindTxt(+rm), rm); o.dataset.own = 1; evForm.remind.add(o); }
    evForm.remind.value = rm; evForm.repeat.value = ev && ev.repeat && REP[ev.repeat.every] ? ev.repeat.every : '';
    evForm.notes.value = ev ? (ev.notes || '') : '';
    pickedCat = ev ? catOk(ev.cat) : 'personal';
    renderCatPick(); toggleTimes();
    evDlg.showModal();
    if (!ev) setTimeout(() => evForm.title.focus(), 50);
  }
  evForm.addEventListener('submit', e => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    const f = evForm, day = fromYmd(f.date.value);
    let s = new Date(day), en = null;
    if (!f.allDay.checked) {
      const [sh, sm] = (f.start.value || '09:00').split(':').map(Number);
      s.setHours(sh, sm, 0, 0);
      const [eh, em] = (f.end.value || '').split(':').map(Number);
      en = new Date(day); en.setHours(isNaN(eh) ? sh + 1 : eh, isNaN(em) ? sm : em, 0, 0);
      if (+en === +s) en = new Date(s.getTime() + 3600000); else if (en < s) en = addDays(en, 1); // من 11 بالليل إلى 1
    }
    const obj = { title: f.title.value.trim() || 'موعد', cat: pickedCat, start: s.toISOString(), end: en ? en.toISOString() : null, allDay: f.allDay.checked, remind: +f.remind.value, notes: f.notes.value.trim() };
    if (f.repeat.value) obj.repeat = { every: f.repeat.value };
    const cur = editing && D().events.find(x => x.id === editing.id);
    if (cur) { delete cur.repeat; Object.assign(cur, obj); } else D().events.push(Object.assign({ id: S.uid() }, obj));
    selDay = sod(s); calMonth = new Date(s.getFullYear(), s.getMonth(), 1);
    S.save(); toast(editing ? 'تم التعديل' : 'انضاف الموعد');
  });
  $('#eventDelete').onclick = () => {
    if (!editing) return;
    const it = D().events.find(x => x.id === editing.id); if (!it) return evDlg.close();
    const back = undoDel('events', it); D().events = D().events.filter(x => x !== it); S.save(); evDlg.close(); toast('انحذف الموعد', back);
  };
  $('#eventSkip').onclick = () => {
    const it = editing && D().events.find(x => x.id === editing.id), k = skipDay; if (!it || !k) return;
    it.skip = (it.skip || []).filter(x => x !== k).concat(k); S.save(); evDlg.close();
    toast('انحذف من هذا اليوم بس', () => { const x = D().events.find(y => y.id === it.id); if (x && x.skip) { x.skip = x.skip.filter(y => y !== k); S.save(); } });
  };
  $('#eventIcs').onclick = () => { if (editing) downloadIcs([editing], 'موعد'); };

  // ==================== ملف للآيفون (.ics) ====================
  const icsDate = d => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  const icsEsc = s => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  function downloadIcs(evs, name) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//A9eel Studio//AR', 'CALSCALE:GREGORIAN'];
    for (const e of evs) {
      const s = evStart(e);
      L.push('BEGIN:VEVENT', 'UID:' + e.id + '@madar', 'DTSTAMP:' + icsDate(new Date()), 'SUMMARY:' + icsEsc(e.title));
      if (e.allDay) L.push('DTSTART;VALUE=DATE:' + ymd(s).replace(/-/g, ''), 'DTEND;VALUE=DATE:' + ymd(addDays(s, 1)).replace(/-/g, ''));
      else L.push('DTSTART:' + icsDate(s), 'DTEND:' + icsDate(evEnd(e)));
      if (e.repeat && REP[e.repeat.every]) L.push('RRULE:FREQ=' + { day: 'DAILY', week: 'WEEKLY', month: 'MONTHLY', year: 'YEARLY' }[e.repeat.every]);
      if (e.repeat) (e.skip || []).forEach(k => L.push(e.allDay ? 'EXDATE;VALUE=DATE:' + k.replace(/-/g, '') : 'EXDATE:' + k.replace(/-/g, '') + 'T' + icsDate(s).slice(9)));
      if (e.notes) L.push('DESCRIPTION:' + icsEsc(e.notes));
      if (e.remind) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(e.title), 'TRIGGER:' + (m => (m < 0 ? 'PT' : '-PT') + Math.abs(m) + 'M')(e.allDay ? e.remind - 540 : e.remind), 'END:VALARM');
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
    a.download = name + '.ics'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('افتح الملف ويضيفه تقويم الآيفون مع التنبيه');
  }

  // ==================== المحاضرات ====================
  let subjFilter = '*';
  let closedGroups = {};
  try { closedGroups = JSON.parse(localStorage.getItem('studio.closed')) || {}; } catch (e) { closedGroups = {}; }
  const subjOf = id => D().subjects.find(s => s.id === id) || { id: '', name: 'Other', ar: 'أخرى', c: '#bdb4a6' };
  const NOMOD = 'محاضراتي', modOf = l => !l.module || l.module === 'بدون موديول' ? NOMOD : l.module;
  const modules = () => [...new Set(D().lectures.map(modOf))];
  // محاضرات الاختبار: كل محاضرة ممكن تنربط باختبار من التقويم (l.exam = رقم الموعد)، وتطلع لحالها في القائمة مقسمة أسابيع
  const EX = 'ex:', exSets = () => D().events.filter(e => e.cat === 'exam' && D().lectures.some(l => l.exam === e.id));
  // «كويز الأحياء» جوا مقرر الأحياء ← «كويز · 3 يناير»: الاسم الطويل ما يوسعه العنوان
  const exName = e => { const m = modOf(D().lectures.find(l => l.exam === e.id)), t = e.title.split(m).join(' ').replace(/\s+/g, ' ').trim() || e.title; return t + ' · ' + new Date(e.start).toLocaleDateString('ar-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long' }); };
  const exCur = () => String(D().module || '').startsWith(EX) ? exSets().find(e => EX + e.id === D().module) : null;
  const curModule = () => { const m = exCur() ? modOf(D().lectures.find(l => l.exam === exCur().id)) : D().module; return m && modules().includes(m) ? m : (modules()[0] || ''); };
  const modLectures = () => { const e = exCur(); return D().lectures.filter(l => e ? l.exam === e.id : modOf(l) === curModule()); };
  const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;

  function renderLectures() {
    const mods = modules(), cm = curModule();
    const ex = exCur(), sets = exSets(), many = mods.length + sets.length > 1;
    $('#modSelect').innerHTML = sets.map(e => '<option value="' + EX + esc(e.id) + '"' + (e === ex ? ' selected' : '') + '>' + esc(exName(e)) + '</option>').join('') +
      mods.map(m => '<option value="' + esc(m) + '"' + (!ex && m === cm ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
    $('#modSelect').style.display = many ? '' : 'none'; // القائمة هي العنوان لما يكون فيه أكثر من مقرر
    $('#modSelect').style.direction = !ex && /^[A-Za-z]/.test(cm) ? 'ltr' : ''; // الاسم الإنجليزي الطويل ينقص من آخره مو من أوله
    $('#modTitle').style.display = many ? 'none' : '';
    $('#modTitle').textContent = cm || 'المحاضرات';
    $('#lecCol1').textContent = ex ? 'مادة' : 'أسبوع';
    const all = modLectures(), n = all.length;
    const st = all.filter(l => l.study).length, rv = all.filter(l => l.rev).length, mq = all.filter(l => l.mcq).length;
    const dl = ex ? window.Links.days(new Date(), ex.start) : -1;
    $('#modSub').textContent = n ? 'باقي ' + (n - st) + ' من ' + n + (dl < 0 ? ' محاضرة' : dl === 0 ? ' · الاختبار اليوم' : dl === 1 ? ' · الاختبار بكرة' : dl === 2 ? ' · الاختبار بعد يومين' : ' · الاختبار بعد ' + dl + (dl < 11 ? ' أيام' : ' يوم')) : 'أضف محاضراتك';
    $('#prog3').innerHTML = [['مذاكرة', st, 'var(--mint)'], ['مراجعة', rv, 'var(--amber)'], ['أسئلة', mq, 'var(--sky)']].map(([t, v, c]) =>
      '<div style="--c:' + c + '"><div class="t"><span>' + t + '</span><b>' + v + '<small>/' + n + '</small></b></div><div class="bar"><i style="width:' + pct(v, n) + '%"></i></div></div>').join('');
    const used = D().subjects.filter(s => all.some(l => l.subject === s.id));
    if (subjFilter !== '*' && !used.some(s => s.id === subjFilter)) subjFilter = '*';
    $('#subjChips').innerHTML = '<button data-sf="*" class="' + (subjFilter === '*' ? 'on' : '') + '">الكل</button>' +
      used.map(s => { const ls = all.filter(l => l.subject === s.id); return '<button data-sf="' + s.id + '" class="' + (subjFilter === s.id ? 'on' : '') + '" style="--c:' + s.c + '">' + subjIcon(s.id) + esc(s.name) + ' <small>' + ls.filter(l => l.study).length + '/' + ls.length + '</small></button>'; }).join('');
    const onlyLeft = $('#onlyLeft').checked;
    const wk = l => parseInt((l.week || 'W99').replace(/\D/g, '')) || 99;
    let html = '';
    const known = id => D().subjects.some(x => x.id === id);
    const row = l => { const s = subjOf(l.subject); return '<div class="lrow' + (l.study && l.rev && l.mcq ? ' full' : '') + '" data-lec="' + l.id + '">' +
          (ex ? '<span class="wk sj" style="--c:' + s.c + '" title="' + esc(s.name) + '">' + subjIcon(s.id) + '</span>' : '<span class="wk">' + esc(l.week || '—') + '</span>') +
          '<button class="tt" data-edit title="' + esc(l.title) + '">' + esc(l.title) + '</button>' +
          ['study', 'rev', 'mcq'].map(k => '<button class="ck' + (l[k] ? ' on' : '') + '" data-k="' + k + '" aria-pressed="' + !!l[k] + '" aria-label="' + ({ study: 'مذاكرة', rev: 'مراجعة', mcq: 'أسئلة' }[k]) + ' ' + esc(l.title) + '">' + icon('i-tick') + '</button>').join('') +
          (!l.fileId && /^https?:\/\//i.test(l.link || '') ? '<a class="nt has" href="' + esc(l.link) + '" target="_blank" rel="noopener" title="افتح المحاضرة" aria-label="افتح ' + esc(l.title) + '">' + icon('i-link') + '</a>' : '<button class="nt' + (l.notes || l.link || l.fileId ? ' has' : '') + '" data-edit aria-label="ملاحظات">' + icon(l.fileId ? 'i-file' : l.link ? 'i-link' : 'i-note') + '</button>') +
          '</div>'; };
    const groups = ex ? [...new Set(all.map(wk))].sort((a, b) => a - b).map(w => ({ id: 'ex-' + w, w, name: w === 99 ? 'بدون أسبوع' : 'الأسبوع ' + w, c: 'var(--coral)' })) : (subjFilter === '*' ? D().subjects : D().subjects.filter(s => s.id === subjFilter)).concat(subjFilter === '*' ? [{ id: '', name: 'محاضرات', c: '#bdb4a6' }] : []);
    for (const s of groups) {
      let ls = ex ? all.filter(l => wk(l) === s.w && (subjFilter === '*' || l.subject === subjFilter)) : s.id === '' ? all.filter(l => !known(l.subject)) : all.filter(l => l.subject === s.id);
      if (!ls.length) continue;
      const total = ls.length, done = ls.filter(l => l.study).length;
      if (onlyLeft) ls = ls.filter(l => !(l.study && l.rev && l.mcq));
      if (!ls.length) continue;
      const so = l => D().subjects.findIndex(x => x.id === l.subject);
      ls.sort((a, b) => ex ? so(a) - so(b) : wk(a) - wk(b));
      const gid = (s.id || 'other');
      if (closedGroups[gid] === undefined) closedGroups[gid] = done === total || (innerWidth <= 760 && html.includes('class="lgroup"')); // المواد اللي خلصتها تنطوي من نفسها
      html += '<div class="lgroup' + (closedGroups[gid] ? ' closed' : '') + '" style="--c:' + s.c + '" data-g="' + gid + '"><button class="lghead" aria-expanded="' + !closedGroups[gid] + '">' + icon('i-chev-d').replace('<svg>', '<svg class="chev">') + (ex ? '' : subjIcon(s.id).replace('<svg>', '<svg class="sic">')) + '<b>' + esc(s.name) + '</b><span class="tag">' + done + '/' + total + '</span><span class="bar"><i style="width:' + pct(done, total) + '%"></i></span></button><div class="lrows">' +
        ls.map(row).join('') + '</div></div>';
    }
    $('.lec').classList.toggle('lk', all.some(l => /^https?:/i.test(l.link || '')));
    $('#lecTable').innerHTML = html || '<div class="empty">' + icon('i-book') + (onlyLeft ? 'خلصت كل شي هنا، عاش!' : 'ما فيه محاضرات. قول للمساعد: «أضف محاضرة الفصل الأول لمادة الأحياء»') + '</div>';
  }
  $('#modSelect').addEventListener('change', e => { D().module = e.target.value; subjFilter = '*'; S.save(); });
  $('#subjChips').addEventListener('click', e => { const b = e.target.closest('[data-sf]'); if (b) { subjFilter = b.dataset.sf; renderLectures(); } });
  $('#onlyLeft').addEventListener('change', renderLectures);
  $('#lecTable').addEventListener('click', e => {
    const gh = e.target.closest('.lghead');
    if (gh) {
      const g = gh.parentElement, id = g.dataset.g;
      closedGroups[id] = !closedGroups[id]; g.classList.toggle('closed', !!closedGroups[id]); gh.setAttribute('aria-expanded', !closedGroups[id]);
      try { localStorage.setItem('studio.closed', JSON.stringify(closedGroups)); } catch (err) { }
      return;
    }
    const row = e.target.closest('[data-lec]'); if (!row) return;
    const l = D().lectures.find(x => x.id === row.dataset.lec); if (!l) return;
    const ck = e.target.closest('[data-k]');
    if (ck) {
      const k = ck.dataset.k; l[k] = !l[k]; l.at = l.at || {}; if (l[k]) l.at[k] = new Date().toISOString(); S.save();
      if (l[k] && window.gsap && !reduceMotion) { const b = $('[data-lec="' + l.id + '"] [data-k="' + k + '"]'); if (b) gsap.fromTo(b, { scale: .6 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); }
      if (l[k]) toast({ study: 'ذاكرت ', rev: 'راجعت ', mcq: 'حليت أسئلة ' }[k] + l.title); return; }
    if (e.target.closest('[data-edit]')) openLecture(l);
  });

  // ---------- نافذة المحاضرة ----------
  const lecDlg = $('#lecDlg'), lecForm = $('#lecForm');
  let editingLec = null;
  function openLecture(l) {
    editingLec = l || null;
    $('#lecDlgTitle').textContent = l ? 'تعديل المحاضرة' : 'محاضرة جديدة';
    $('#lecDelete').style.display = l ? '' : 'none';
    $('#subList').innerHTML = D().subjects.map(s => '<option value="' + esc(s.name) + '">').join('');
    $('#modList').innerHTML = modules().filter(m => m !== NOMOD).map(m => '<option value="' + esc(m) + '">').join('');
    lecForm.reset();
    const f = lecForm;
    f.title.value = l ? l.title : '';
    const sj = D().subjects.find(s => s.id === (l ? l.subject : subjFilter)); f.subject.value = sj ? sj.name : '';
    if (l && l.week && ![...f.week.options].some(o => o.value === l.week)) f.week.add(new Option(l.week, l.week));
    f.week.value = l ? (l.week || '') : '';
    f.module.value = l ? (modOf(l) === NOMOD ? '' : l.module) : curModule() === NOMOD ? '' : curModule();
    const xs = window.Links.exams(D()), xi = l ? l.exam : exCur() && exCur().id, xo = D().events.find(e => e.id === xi && !xs.includes(e)); if (xo) xs.unshift(xo);
    f.exam.innerHTML = '<option value="">—</option>' + xs.map(e => '<option value="' + esc(e.id) + '">' + esc(e.title) + '</option>').join(''); f.exam.value = xs.some(e => e.id === xi) ? xi : ''; f.exam.closest('label').hidden = !xs.length;
    f.study.checked = !!(l && l.study); f.rev.checked = !!(l && l.rev); f.mcq.checked = !!(l && l.mcq);
    f.notes.value = l ? (l.notes || '') : '';
    f.link.value = l ? (l.link || '') : '';
    $('#lecFileName').innerHTML = (l && l.fileId ? '<a href="#" id="openFile">فتح الملف: ' + esc(l.fileName || '') + '</a>' : '') +
      (l && l.link && /^https?:\/\//i.test(l.link) ? (l.fileId ? ' · ' : '') + '<a href="' + esc(l.link) + '" target="_blank" rel="noopener">فتح الرابط</a>' : '');
    const of = $('#openFile'); if (of) of.onclick = ev => { ev.preventDefault(); openFile(l); };
    lecDlg.showModal();
  }
  async function openFile(l) {
    const ok = /^(application\/pdf|image\/(png|jpe?g|gif|webp|heic|avif)|video\/|audio\/|text\/plain)/.test(l.fileType || ''), w = ok ? window.open('', '_blank') : null;
    try {
      const blob = await S.getFile(l.fileId);
      if (!blob) { if (w) w.close(); toast('الملف مو موجود في هذا الجهاز'); return; }
      const url = URL.createObjectURL(blob);
      if (w) w.location.href = url; else { const a = document.createElement('a'); a.href = url; a.download = l.fileName || 'ملف'; document.body.appendChild(a); a.click(); a.remove(); }
    } catch (err) { if (w) w.close(); toast('ما قدرت أفتح الملف'); }
  }
  $('#btnAddLecture').onclick = () => openLecture(null);
  lecForm.addEventListener('submit', async e => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    const f = lecForm, sn = f.subject.value.trim().slice(0, 40), nz = window.Links.norm;
    let sb = sn && D().subjects.find(s => nz(s.name) === nz(sn) || nz(s.ar) === nz(sn));
    if (sn && !sb) { const k = S.DEFAULT_SUBJECTS.find(s => nz(s.name) === nz(sn) || nz(s.ar) === nz(sn)); sb = k && !D().subjects.some(s => s.id === k.id) ? Object.assign({}, k) : { id: 's' + S.uid(), name: sn, ar: sn, c: ['#d4ab7e', '#8fbfa3', '#93b3d6', '#ab9dc9', '#cf8f8f', '#a7b98a', '#86b39e'][D().subjects.length % 7] }; D().subjects.push(sb); }
    const obj = { title: f.title.value.trim(), subject: sb ? sb.id : '', week: f.week.value, module: f.module.value.trim(),
      study: f.study.checked, rev: f.rev.checked, mcq: f.mcq.checked, notes: f.notes.value.trim(), link: f.link.value.trim(), exam: f.exam.value };
    const inEx = exCur(), stay = () => { D().module = inEx && inEx.id === obj.exam ? EX + inEx.id : modOf(l); };
    let l = editingLec; const wasNew = !l;
    const stamp = new Date().toISOString(), prev = l ? { study: l.study, rev: l.rev, mcq: l.mcq } : {};
    obj.at = Object.assign({}, l && l.at); ["study", "rev", "mcq"].forEach(k => { if (obj[k] && !prev[k]) obj.at[k] = stamp; });
    if (l) Object.assign(l, obj); else { l = Object.assign({ id: S.uid() }, obj); D().lectures.push(l); }
    const file = f.file.files[0];
    if (file) {
      const nid = S.uid(), old = l.fileId;
      try { await S.putFile(nid, file); l.fileId = nid; l.fileName = file.name; l.fileType = file.type || ''; if (old) S.delFile(old); }
      catch (err) { stay(); S.save(); toast('المحاضرة انحفظت، بس الملف ما انحفظ. يمكن مساحة المتصفح ممتلية'); return; }
    }
    stay();
    S.save(); toast(wasNew ? 'انضافت المحاضرة' : 'تم التعديل');
  });
  $('#lecDelete').onclick = () => {
    if (!editingLec) return;
    const l = editingLec, back = undoDel('lectures', l);
    D().lectures = D().lectures.filter(x => x !== l); S.save(); lecDlg.close();
    toast('انحذفت المحاضرة', back);
  };

  // ==================== المهام ====================
  function taskLi(t) {
    return '<li data-task="' + t.id + '" class="' + (t.done ? 'done' : '') + '"><button class="tick' + (t.done ? ' on' : '') + '" aria-label="تم: ' + esc(t.title) + '">' + icon('i-tick') + '</button>' +
      '<span>' + esc(t.title) + '</span><button class="del" aria-label="حذف ' + esc(t.title) + '">' + icon('i-trash') + '</button></li>';
  }
  function renderTasks() {
    const today = ymd(new Date());
    const open = D().tasks.filter(t => !t.done);
    const doneToday = D().tasks.filter(t => t.done && t.doneAt && ymd(new Date(t.doneAt)) === today);
    $('#taskCount').textContent = open.length ? open.length + ' مفتوحة' : 'كل شي خالص';
    $('#tasksOpen').innerHTML = open.concat(doneToday).map(taskLi).join('') || '<li class="empty">ولا مهمة، مرتاح</li>';
  }
  document.addEventListener('click', e => {
    const li = e.target.closest('[data-task]'); if (!li) return;
    const t = D().tasks.find(x => x.id === li.dataset.task); if (!t) return;
    if (e.target.closest('.tick')) { t.done = !t.done; t.doneAt = t.done ? new Date().toISOString() : null; S.save(); }
    else if (e.target.closest('.del')) { const back = undoDel('tasks', t); D().tasks = D().tasks.filter(x => x !== t); S.save(); toast('انحذفت المهمة', back); }
  });
  $('#taskForm').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, v = f.t.value.trim(); if (!v) return;
    D().tasks.push({ id: S.uid(), title: v, done: false, date: null, created: new Date().toISOString() }); S.save(); f.reset();
  });

  // ==================== الماتشات (أرسنال + الاتحاد) ====================
  const TEAMS = []; // المباريات قسم اختياري
  const LEAGUES = { 'eng.1': 'الدوري الإنجليزي الممتاز', 'eng.league_cup': 'كأس الرابطة الإنجليزية', 'eng.fa': 'كأس الاتحاد الإنجليزي', 'ksa.1': 'دوري روشن السعودي', 'ksa.kings.cup': 'كأس خادم الحرمين الشريفين', 'afc.champions': 'دوري أبطال آسيا للنخبة', 'afc.cupchampions': 'دوري أبطال آسيا للنخبة', 'uefa.champions': 'دوري أبطال أوروبا', 'uefa.europa': 'الدوري الأوروبي', 'eng.community_shield': 'الدرع الخيرية', 'ksa.super_cup': 'كأس السوبر السعودي' };
  const AR = { 'Arsenal': 'أرسنال', 'Al Ittihad': 'الاتحاد', 'Al-Ittihad': 'الاتحاد', 'Everton': 'إيفرتون', 'Liverpool': 'ليفربول', 'Al Hilal': 'الهلال', 'Abha': 'أبها', 'Al Ain': 'العين', 'Al Nassr': 'النصر', 'Al Ahli': 'الأهلي', 'Al Shabab': 'الشباب', 'Al Qadsiah': 'القادسية', 'Manchester City': 'مانشستر سيتي', 'Manchester United': 'مانشستر يونايتد', 'Chelsea': 'تشيلسي', 'Tottenham Hotspur': 'توتنهام', 'Newcastle United': 'نيوكاسل', 'Borussia Dortmund': 'بوروسيا دورتموند', 'Brentford': 'برينتفورد', 'Aston Villa': 'أستون فيلا', 'Brighton & Hove Albion': 'برايتون', 'West Ham United': 'وست هام', 'Fulham': 'فولهام', 'Crystal Palace': 'كريستال بالاس', 'Nottingham Forest': 'نوتنغهام فورست', 'Bournemouth': 'بورنموث', 'AFC Bournemouth': 'بورنموث', 'Wolverhampton Wanderers': 'وولفرهامبتون', 'Real Madrid': 'ريال مدريد', 'Barcelona': 'برشلونة', 'Bayern Munich': 'بايرن ميونخ', 'Paris Saint-Germain': 'باريس سان جيرمان', 'Inter Milan': 'إنتر ميلان', 'Al Taawoun': 'التعاون', 'Al Ettifaq': 'الاتفاق', 'Al Fateh': 'الفتح', 'Al Fayha': 'الفيحاء', 'Al Khaleej': 'الخليج', 'Al Riyadh': 'الرياض', 'Al Kholood': 'الخلود', 'Al Okhdood': 'الأخدود', 'Damac': 'ضمك', 'Al Najma': 'النجمة', 'Al Hazem': 'الحزم', 'Neom': 'نيوم', 'NEOM': 'نيوم', 'Al Wehda': 'الوحدة', 'Al Raed': 'الرائد' };
  const arName = n => AR[n] || n;
  const fxFmt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Riyadh' });
  const fxShort = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short', timeZone: 'Asia/Riyadh' });
  const fxTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Riyadh' });
  const tTxt = d => { const p = fxTime.formatToParts(d); const h = p.find(x => x.type === 'hour').value, m = p.find(x => x.type === 'minute').value, ap = p.find(x => x.type === 'dayPeriod').value; return h + ':' + m + ' ' + (ap === 'AM' ? 'ص' : 'م'); };
  const FX_KEY = 'studio.fixtures.v1';
  let fx = {};
  try { fx = JSON.parse(localStorage.getItem(FX_KEY)) || {}; } catch (e) { fx = {}; }
  async function loadFixtures() {
    if (!TEAMS.length) return;
    for (const t of TEAMS) {
      try {
        const r = await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/' + t.id + '/schedule?fixture=true', { cache: 'no-store' });
        if (!r.ok) continue;
        const j = await r.json();
        const now = Date.now();
        const rows = (j.events || []).map(e => {
          const c = e.competitions && e.competitions[0]; if (!c) return null;
          const st = c.status && c.status.type;
          if (st && (st.completed || st.state === 'post')) return null;
          const comp = c.competitors.map(x => ({ id: x.team.id, name: x.team.displayName, logo: (x.team.logos && x.team.logos[0] && x.team.logos[0].href) || x.team.logo || '', home: x.homeAway === 'home' }));
          return { date: e.date, timeValid: c.timeValid !== false, league: (e.league && LEAGUES[e.league.slug]) || (e.league && e.league.name) || '', home: comp.find(x => x.home) || comp[0], away: comp.find(x => !x.home) || comp[1] };
        }).filter(x => x && new Date(x.date).getTime() > now - 3 * 3600000).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 6);
        fx[t.id] = { at: now, rows };
      } catch (e) { /* بدون نت: نخلي آخر نسخة */ }
    }
    try { localStorage.setItem(FX_KEY, JSON.stringify(fx)); } catch (e) { }
    renderFixtures();
  }
  function badge(t) { return t && t.logo ? '<img src="' + esc(t.logo) + '" alt="' + esc(arName(t.name)) + '" loading="lazy">' : '<span class="ph">' + esc((arName(t && t.name) || '?').slice(0, 2)) + '</span>'; }
  function renderFixtures() {
    if (!$('#fixtures')) return;
    $('#fixtures').innerHTML = TEAMS.map(t => {
      const data = fx[t.id], rows = data ? data.rows.filter(r => new Date(r.date).getTime() > Date.now() - 3 * 3600000) : [];
      if (!rows.length) return '<article class="fx ' + t.cls + '"><div class="fh"><b>' + t.name + '</b> · المباراة القادمة</div><p class="muted" style="margin-top:8px">' + (data ? 'ما فيه مباريات مجدولة' : 'تنزل المواعيد أول ما يتوفر نت') + '</p></article>';
      const m = rows[0], d = new Date(m.date);
      const more = rows.slice(1).map(r => {
        const opp = String(r.home.id) === String(t.id) ? r.away : r.home, home = String(r.home.id) === String(t.id);
        return '<div>' + (opp.logo ? '<img src="' + esc(opp.logo) + '" alt="" loading="lazy">' : '<span class="ph">' + esc(arName(opp.name).slice(0, 2)) + '</span>') +
          '<span>' + (home ? 'ضد ' : 'عند ') + esc(arName(opp.name)) + '</span><em>' + fxShort.format(new Date(r.date)) + ' · ' + (r.timeValid ? tTxt(new Date(r.date)) : 'لم يحدد') + '</em></div>';
      }).join('');
      const old = data && Date.now() - data.at > 6 * 3600000;
      return '<article class="fx ' + t.cls + '"><div class="fh"><b>' + t.name + '</b> · المباراة القادمة</div>' +
        '<div class="main">' + badge(m.home) + '<div class="mid"><b>' + fxFmt.format(d) + '</b><small>' + (m.timeValid ? tTxt(d) + ' · ' : 'الوقت لم يحدد · ') + esc(m.league) + '</small></div>' + badge(m.away) + '</div>' +
        '<div class="vs">' + esc(arName(m.home.name)) + ' × ' + esc(arName(m.away.name)) + '</div>' +
        (more ? '<div class="more">' + more + '</div>' : '') +
        (old ? '<div class="stale">آخر تحديث ' + fxShort.format(new Date(data.at)) + '</div>' : '') + '</article>';
    }).join('');
  }

  // ==================== المساعد ====================
  const chat = $('#chat'), replies = $('#replies');
  let hideTimer;
  function showReplies(auto) {
    replies.hidden = false; chat.scrollTop = chat.scrollHeight;
    clearTimeout(hideTimer);
    if (auto) hideTimer = setTimeout(() => { if (!replies.matches(':hover') && !replies.contains(document.activeElement)) replies.hidden = true; }, 9000);
  }
  $('#btnHist').onclick = () => { if (replies.hidden) showReplies(false); else replies.hidden = true; };
  document.addEventListener('click', e => { if (!replies.hidden && !e.target.closest('.cmd-wrap') && !e.target.closest('dialog')) replies.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') replies.hidden = true; });
  function say(html, who) {
    const m = document.createElement('div');
    m.className = 'msg ' + (who || 'bot'); m.innerHTML = html;
    chat.appendChild(m);
    while (chat.children.length > 40) chat.firstChild.remove();
    showReplies(true);
    return m;
  }
  window.MadarChat = { say, show: showReplies };
  function evBlock(e) {
    const s = evStart(e);
    return '<div class="ev" style="--c:' + cvar(e.cat) + '"><span class="ci">' + catIcon(e.cat) + '</span><div><b>' + esc(e.title) + '</b><small>' + dayLabel(s) + (e.allDay ? ' · طول اليوم' : ' · ' + fmtT(s) + ' – ' + fmtT(evEnd(e))) + (e.remind ? ' · تنبيه قبل ' + remindTxt(e.remind) : '') + '</small></div></div>';
  }
  const undoBtn = '<button data-undo>' + icon('i-undo') + 'تراجع</button>';
  const norm = s => P.clean(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const STOP = new Set(['محاضره', 'موعد', 'مع', 'في', 'من', 'على', 'عن', 'الى', 'اللي', 'حق', 'ماده', 'لماده', 'الساعه', 'مذاكره', 'مراجعه', 'اسئله', 'mcq', 'of', 'the', 'and', 'in']);
  const tokens = s => norm(s).split(/[\s,()\-:]+/).filter(t => t.length > 1 && !STOP.has(t));
  function bestMatch(list, text, getTitle) {
    const q = tokens(text); if (!q.length) return null;
    let best = null, bs = 0;
    for (const x of list) {
      const tt = tokens(getTitle(x)); let sc = 0;
      for (const a of q) for (const b of tt) if (a === b || (a.length > 3 && (b.startsWith(a) || a.startsWith(b)))) { sc++; break; }
      if (sc > bs) { bs = sc; best = x; }
    }
    return best;
  }
  // ==================== المساعد: كله في جهازك (brain.js + engine/agent) ====================
  function handle(text, viaVoice) {
    text = String(text || '').trim(); if (!text) return;
    return Brain.handle(text, { say, voice: !!viaVoice });
  }
  const cmdPh = () => $('#cmd').clientWidth < 175 ? 'قول أو اكتب' : $('#cmd').clientWidth < 290 ? 'قول أو اكتب أي شي' : $('#cmd').clientWidth < 520 ? 'قول أو اكتب: اجتماع الأحد 10 الصبح' : 'قول أو اكتب: اجتماع الأحد 10 الصبح · شيك لي على كل شي الأسبوع الجاي';
  $('#cmd').placeholder = cmdPh(); addEventListener('resize', () => { if (!listening) $('#cmd').placeholder = cmdPh(); });
  $('#composer').addEventListener('submit', e => { e.preventDefault(); const v = $('#cmd').value; $('#cmd').value = ''; handle(v); });

  // ---------- الصوت ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false, heard = '';
  function stopListen() { listening = false; $('#mic').classList.remove('listening'); }
  function listen() {
    if (listening && rec) { rec.stop(); return; }
    if (!SR) { say('المتصفح هذا ما يدعم المايك المباشر. اضغط مايك كيبورد الجوال وتكلم، يكتب كلامك هنا وأنا أفهمه.'); $('#cmd').focus(); return; }
    rec = new SR(); rec.lang = 'ar-SA'; rec.interimResults = true; rec.continuous = false; heard = '';
    rec.onstart = () => { listening = true; $('#mic').classList.add('listening'); $('#cmd').placeholder = 'أسمعك…'; };
    rec.onresult = ev => { let t = ''; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; heard = t; $('#cmd').value = t; };
    rec.onerror = ev => {
      stopListen();
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') say('محتاج إذن المايك. اسمح له من إعدادات المتصفح، أو استخدم مايك الكيبورد.');
      else if (ev.error === 'network') say('التعرف على الصوت يحتاج نت. اكتب أو استخدم مايك الكيبورد.');
      else if (ev.error !== 'no-speech' && ev.error !== 'aborted') say('ما سمعت زين، جرب مرة ثانية.');
    };
    rec.onend = () => { stopListen(); $('#cmd').placeholder = cmdPh(); if (heard.trim()) { $('#cmd').value = ''; handle(heard, true); } };
    try { rec.start(); } catch (e) { stopListen(); }
  }
  $('#mic').onclick = listen;

  // ==================== التذكيرات ====================
  function checkReminders() {
    const now = Date.now(), n = D().notified;
    const today = new Date(), soon = D().events.filter(e => e.remind).flatMap(e => e.repeat ? Array.from({ length: Math.min(9, Math.ceil(e.remind / 1440) + 2) }, (_, i) => S.occ(e, addDays(today, i))).filter(Boolean) : [e])
      .concat(D().tasks.filter(t => !t.done && t.remindAt).map(t => ({ id: t.id, title: t.title, start: t.remindAt, remind: 0, cat: 'personal' })));
    for (const e of soon) {
      const s = e.allDay ? sod(new Date(e.start)).setHours(9) : new Date(e.start).getTime(), key = e.id + '@' + e.start;
      if (now >= s - e.remind * 60000 && now < s + 5 * 60000 && !n[key]) {
        n[key] = 1;
        const body = (e.allDay ? dayLabel(new Date(s)) : fmtT(new Date(s))) + ' · ' + CATS[catOk(e.cat)];
        for (const k of Object.keys(n)) if (new Date(k.slice(k.indexOf('@') + 1)) < now - 60 * 864e5) delete n[k];
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(e.title, { body, icon: 'assets/img/icon-192.png', tag: key }));
            else new Notification(e.title, { body, icon: 'assets/img/icon-192.png' });
          } catch (err) { }
        }
        toast('تذكير: ' + e.title + ' — ' + body);
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        S.save();
      }
    }
  }

  // ==================== الإعدادات ====================
  $('#btnSettings').onclick = () => { $('#nameInput').value = D().name || ''; renderSyncSetting(); $('#settingsDlg').showModal(); };
  $('#nameInput').addEventListener('change', e => { D().name = e.target.value.trim(); S.save(); });
  $('#btnNotif').onclick = async () => {
    if (!('Notification' in window)) { toast('التنبيهات تحتاج تثبيت التطبيق على الشاشة الرئيسية'); return; }
    const p = await Notification.requestPermission();
    toast(p === 'granted' ? 'تفعلت التنبيهات' : 'ما تفعلت، تقدر تفعلها من إعدادات المتصفح');
  };
  $('#btnExport').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(D(), (k, v) => k[0] === '_' ? undefined : v, 1)], { type: 'application/json' }));
    a.download = 'dashboard-backup-' + ymd(new Date()) + '.json'; a.click();
    toast('نزلت النسخة الاحتياطية (الملفات المرفوعة ما تدخل فيها)');
  };
  $('#importFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); if (!j.events) throw 0;
      if (!confirm('أكيد؟ بيستبدل كل بياناتك الحالية بالنسخة هذي.')) return;
      S.replace(j); toast('رجعت بياناتك');
    } catch (err) { toast('الملف هذا مو نسخة صحيحة'); }
    e.target.value = '';
  });
  $('#btnIcsAll').onclick = () => {
    const evs = D().events.filter(e => e.repeat || evEnd(e) > new Date());
    if (!evs.length) { toast('ما عندك مواعيد جاية'); return; }
    downloadIcs(evs, 'مواعيدي');
  };

  // ==================== الجوال: نقاط الأقسام ====================

  // ==================== العادات اليومية ====================
  const todayKey = () => ymd(new Date());
  const hlog = (k, id) => ((D().habitLog[k] || {})[id]) || 0;
  const habitDone = (h, k) => h.type === 'count' ? hlog(k, h.id) >= (h.target || 1) : !!hlog(k, h.id);
  function streak(h) {
    let n = 0, d = sod(new Date());
    if (!habitDone(h, ymd(d))) d = addDays(d, -1); // اليوم لسا ما خلص
    while (habitDone(h, ymd(d)) && n < 999) { n++; d = addDays(d, -1); }
    return n;
  }
  function setHabit(id, val) {
    const k = todayKey(); D().habitLog[k] = D().habitLog[k] || {};
    D().habitLog[k][id] = val; S.save();
  }
  function renderHabits() {
    const k = todayKey(), hs = D().habits;
    const done = hs.filter(h => habitDone(h, k)).length;
    $('#habitCount').textContent = done + ' من ' + hs.length;
    $('#habits').innerHTML = hs.map(h => {
      const v = hlog(k, h.id), ok = habitDone(h, k), st = streak(h);
      const week = Array.from({ length: 7 }, (_, i) => { const dk = ymd(addDays(new Date(), i - 6)); return '<i class="' + (habitDone(h, dk) ? 'on' : '') + '"></i>'; }).join('');
      const ctl = h.type === 'count'
        ? '<div class="cups">' + Array.from({ length: h.target || 8 }, (_, i) => '<button class="cup' + (i < v ? ' on' : '') + '" data-cup="' + (i + 1) + '" aria-label="' + (i + 1) + ' أكواب"></button>').join('') + '</div>'
        : '';
      return '<div class="habit' + (ok ? ' ok' : '') + '" data-h="' + h.id + '">' +
        (h.type === 'count' ? '<span class="h-ic">' + icon(h.icon) + '</span>' : '<button class="tick' + (ok ? ' on' : '') + '" data-ht aria-label="' + esc(h.name) + '">' + icon('i-tick') + '</button>') +
        '<div class="h-main"><b>' + esc(h.name) + (h.type === 'count' ? ' <small>' + v + '/' + (h.target || 8) + '</small>' : '') + '</b>' + ctl + '</div>' +
        '<span class="h-week" title="آخر 7 أيام">' + week + '</span>' +
        (st ? '<span class="streak" title="أيام متتالية">' + icon('i-flame') + st + '</span>' : '') + '</div>';
    }).join('');
  }
  $('#habits').addEventListener('click', e => {
    const row = e.target.closest('[data-h]'); if (!row) return;
    const h = D().habits.find(x => x.id === row.dataset.h); if (!h) return;
    const cup = e.target.closest('[data-cup]');
    if (cup) { const n = +cup.dataset.cup, cur = hlog(todayKey(), h.id); setHabit(h.id, cur === n ? n - 1 : n); return; }
    if (e.target.closest('[data-ht]')) { const on = !hlog(todayKey(), h.id); setHabit(h.id, on ? 1 : 0); if (on) toast('عاش! ' + h.name + ' ✓'); }
  });

  // ==================== عد تنازلي للامتحان ====================
  function renderExam() {
    const now = new Date();
    const exams = window.Links.exams(D(), now);
    const card = $('#examCard');
    if (!exams.length) {
      card.innerHTML = '<div class="exam-empty">' + icon('c-exam') + '<span>حدد موعد امتحانك وأحسب لك كم محاضرة تذاكر كل يوم</span><button class="btn ghost sm" data-add-exam>' + icon('i-plus') + 'امتحان</button></div>';
      return;
    }
    const ex = exams[0], s = evStart(ex), plan = window.Links.study(D(), ex), left = plan ? plan.left : 0;
    const days = Math.max(0, Math.round((sod(s) - sod(now)) / 86400000));
    const perDay = days > 0 ? Math.ceil(left / days) : left;
    card.innerHTML = '<div class="exam-main" data-ev="' + ex.id + '" role="button" tabindex="0">' +
      '<div class="exam-days"><b>' + days + '</b><small>' + (days === 2 ? 'يومين' : days >= 3 && days <= 10 ? 'أيام' : 'يوم') + '</small></div>' +
      '<div class="exam-txt"><span class="muted">' + (days === 0 ? 'الامتحان اليوم' : 'باقي على') + '</span><b>' + esc(ex.title) + '</b><span class="muted">' + dayLabel(s) + (ex.allDay ? '' : ' · ' + fmtT(s)) + '</span></div>' +
      (!plan ? '' : '<div class="exam-plan">' + (left ? '<b>' + perDay + '</b><small>محاضرة باليوم<br>عشان تخلص الـ' + left + ' الباقية</small>' : '<small>ذاكرت كل المحاضرات<br>ركز على المراجعة</small>') + '</div>') + '</div>' +
      (exams.length > 1 ? '<p class="exam-more muted">بعده: ' + exams.slice(1, 3).map(x => esc(x.title) + ' (' + dayLabel(evStart(x)) + ')').join(' · ') + '</p>' : '');
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-add-exam]')) return;
    openEvent(null, addDays(new Date(), 14));
    pickedCat = 'exam'; renderCatPick(); evForm.allDay.checked = true; toggleTimes(); evForm.title.value = 'امتحان ' + (curModule() === NOMOD ? '' : curModule());
    evForm.remind.value = '1440';
  });

  // ==================== ملاحظات سريعة ====================
  const ago = iso => {
    const m = Math.round((Date.now() - new Date(iso)) / 60000);
    if (m < 1) return 'الحين'; if (m < 60) return 'قبل ' + m + ' د'; const h = Math.round(m / 60);
    if (h < 24) return 'قبل ' + h + ' س'; return dayLabel(new Date(iso));
  };
  function renderNotes() {
    if (!$('#notes')) return;
    const ns = D().notes.slice().sort((a, b) => (b.created || '').localeCompare(a.created || ''));
    $('#noteCount').textContent = ns.length ? ns.length + '' : '';
    $('#notes').innerHTML = ns.map(n => '<li data-note="' + n.id + '"><p>' + esc(n.text).replace(/\n/g, '<br>') + '</p><span class="muted">' + ago(n.created) + '</span><button class="del" aria-label="حذف الملاحظة">' + icon('i-trash') + '</button></li>').join('') || '<li class="empty">ولا ملاحظة للحين</li>';
  }
  function addNote(text) {
    text = String(text || '').trim(); if (!text) return null;
    const n = { id: S.uid(), text, created: new Date().toISOString() }; D().notes.push(n); S.save(); return n;
  }
  const noteTa = $('#noteForm textarea');
  if (noteTa) noteTa.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (addNote(noteTa.value)) noteTa.value = ''; } });
  if ($('#notes')) $('#notes').addEventListener('click', e => {
    const li = e.target.closest('[data-note]'); if (!li || !e.target.closest('.del')) return;
    const it = D().notes.find(n => n.id === li.dataset.note); if (!it) return; const back = undoDel('notes', it); D().notes = D().notes.filter(n => n !== it); S.save(); toast('انحذفت الملاحظة', back);
  });

  // ==================== ملخص الأسبوع (كل جمعة) ====================
  function weekRange(ref) {
    const end = new Date(ref || new Date());
    const start = sod(addDays(end, -((end.getDay() + 1) % 7))); // من السبت
    return { start, end };
  }
  const inRange = (iso, r) => iso && new Date(iso) >= r.start && new Date(iso) <= r.end;
  function weekSummary() {
    const r = weekRange(), ls = D().lectures, at = k => ls.filter(l => l.at && inRange(l.at[k], r)).length;
    const tasks = D().tasks.filter(t => t.done && inRange(t.doneAt, r)).length;
    const wkEnd = addDays(r.start, 7);
    const evs = S.expand(D().events, r.start, addDays(wkEnd, -1)).filter(e => evStart(e) >= r.start && evStart(e) < wkEnd).length;
    const notes = D().notes.filter(n => inRange(n.created, r)).length;
    const days = []; for (let d = new Date(r.start); d <= r.end; d = addDays(d, 1)) days.push(ymd(d));
    const water = days.reduce((s, k) => s + hlog(k, 'water'), 0);
    $('#weekTitle').textContent = 'ملخص الأسبوع · ' + fmtShort.format(r.start) + ' – ' + fmtShort.format(r.end);
    const stat = (n, label, c) => '<div class="wk-stat" style="--c:' + c + '"><b>' + n + '</b><span>' + label + '</span></div>';
    $('#weekBody').innerHTML =
      '<div class="wk-grid">' + (!ls.length ? '' : stat(at('study'), 'محاضرة ذاكرتها', 'var(--mint)') + stat(at('rev'), 'محاضرة راجعتها', 'var(--amber)') + stat(at('mcq'), 'محاضرة حليت أسئلتها', 'var(--blue)')) +
      stat(tasks, 'مهمة خلصتها', 'var(--coral)') + stat(evs, 'موعد في التقويم', 'var(--violet)') + stat(water, 'كوب ماء', 'var(--cyan)') + '</div>' +
      '<h3 class="wk-h">العادات</h3><div class="wk-habits">' + D().habits.map(h => {
        const n = days.filter(k => habitDone(h, k)).length;
        return '<div><span>' + esc(h.name) + '</span><span class="h-week">' + days.map(k => '<i class="' + (habitDone(h, k) ? 'on' : '') + '"></i>').join('') + '</span><b>' + n + '/' + days.length + '</b></div>';
      }).join('') + '</div>' +
      (notes ? '<p class="muted" style="margin-top:10px">كتبت ' + notes + ' ملاحظة هالأسبوع.</p>' : '') +
      '<p class="wk-msg">' + (!ls.length ? (tasks + evs + water || days.some(k => D().habits.some(h => habitDone(h, k))) ? 'أسبوع حلو، كمل على هالنفس.' : 'أسبوعك للحين فاضي. سجّل مهمة أو عادة وتطلع لك هنا.') : at('study') >= 5 ? 'أسبوع قوي، كمل على هالنفس' : at('study') ? 'بداية حلوة، الأسبوع الجاي نزيدها شوي.' : 'هالأسبوع خفيف، الأسبوع الجاي نبدأ بمحاضرة وحدة باليوم.') + '</p>';
    $('#weekDlg').showModal();
  }
  $('#btnWeek').onclick = weekSummary;
  function maybeFridaySummary() {
    const now = new Date(); if (now.getDay() !== 5 || window.top !== window) return; // داخل الاستوديو ما تطلع
    const r = weekRange(), any = D().tasks.some(t => t.done && inRange(t.doneAt, r)) || D().notes.some(n => inRange(n.created, r)) || D().events.some(e => inRange(e.start, r)) || Object.keys(D().habitLog).some(k => inRange(k + 'T12:00', r) && Object.values(D().habitLog[k] || {}).some(Boolean));
    if (!any) return; // ما فيه شي نلخصه
    const k = 'studio.week.' + ymd(now);
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; }
    setTimeout(() => { if (!document.querySelector('dialog[open], #lkCover')) weekSummary(); }, 1200);
  }

  // ==================== المزامنة ====================
  const SYNC_TXT = { idle: '', syncing: 'يتزامن…', ok: 'متزامن', offline: 'بدون نت', error: 'تعذرت المزامنة' };
  function renderSync(s) {
    const el = $('#syncState'); el.dataset.s = s; el.querySelector('span').textContent = SYNC_TXT[s] || '';
  }
  function renderSyncSetting() {
    $('#syncInfo').textContent = 'أي جهاز يفتح نفس رابطك يتزامن معك تلقائيًا. بدون كلمة سر، وبياناتك مشفرة.';
    $('#btnSyncAccount').textContent = 'اربط جهاز ثاني';
  }
  $('#btnSyncAccount').onclick = () => { $('#settingsDlg').close(); window.Sync && Sync.openShare(); };
  $('#loginLater').onclick = $('#loginClose').onclick = () => $('#loginDlg').close();
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const pass = e.target.pass.value, err = $('#loginErr'), go = $('#loginGo');
    if (pass.trim().length < 6) { err.textContent = 'كلمة السر لازم تكون 6 حروف أو أكثر.'; return; }
    go.disabled = true; err.textContent = 'لحظة…';
    try {
      const had = await Sync.login(pass);
      $('#loginDlg').close(); e.target.reset(); err.textContent = '';
      toast(had ? 'دخلت ✓ جبت بياناتك من أجهزتك الثانية ودمجتها' : 'تم ✓ ادخل بنفس كلمة السر في جوالك');
    } catch (x) { err.textContent = navigator.onLine ? 'ما قدرت أتصل، جرب مرة ثانية.' : 'تحتاج نت أول مرة بس.'; }
    go.disabled = false;
  });

  // ==================== التقويم الكامل (عرض الشهر) ====================
  const calDlg = $('#calDlg');
  let cfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const hhmm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
  function renderBigCal() {
    if (!calDlg.open) return;
    const first = cfMonth, start = addDays(first, -first.getDay()), now = new Date();
    $('#cfTitle').textContent = fmtGY.format(first);
    $('#cfHijri').textContent = fmtHM.format(first) + ' – ' + fmtHM.format(addDays(first, 27));
    const today = ymd(now), sel = ymd(selDay), used = new Set();
    let html = '';
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i), k = ymd(d);
      if (i === 35 && d.getMonth() !== first.getMonth()) break;
      const evs = eventsOn(d), MAX = 3;
      evs.forEach(e => used.add(catOk(e.cat)));
      html += '<div class="cf-cell' + (d.getMonth() !== first.getMonth() ? ' out' : '') + (k === today ? ' today' : '') + (k === sel ? ' sel' : '') + '" data-cday="' + k + '">' +
        '<div class="cf-n"><span>' + d.getDate() + '</span><small>' + fmtHD.format(d) + '</small></div>' +
        evs.slice(0, MAX).map(e => '<button class="pill' + (!e.allDay && evEnd(e) < now ? ' past' : '') + '" style="--c:' + cvar(e.cat) + '" data-ev="' + e.id + '" title="' + esc(e.title) + '">' +
          (e.allDay ? '' : '<b>' + hhmm(evStart(e)) + '</b>') + '<span>' + esc(e.title) + '</span></button>').join('') +
        (evs.length > MAX ? '<button class="more" data-cday="' + k + '">+' + (evs.length - MAX) + '</button>' : '') + '</div>';
    }
    $('#cfGrid').innerHTML = html;
    $('#cfLegend').innerHTML = [...used].map(c => '<span style="--c:' + cvar(c) + '"><i></i>' + CATS[c] + '</span>').join('');
    // جدول اليوم المختار
    const x = P.describe(selDay), evs = eventsOn(selDay);
    $('#cfDayTitle').textContent = (Math.abs(x.diff) <= 2 ? x.day + ' · ' : '') + fmtG.format(selDay);
    $('#cfDaySub').textContent = hijri(selDay) + (evs.length ? ' · ' + (evs.length === 1 ? 'موعد واحد' : evs.length === 2 ? 'موعدين' : evs.length + (evs.length > 10 ? ' موعد' : ' مواعيد')) : '');
    $('#cfAgenda').innerHTML = evs.length ? evs.map(e => evRow(e, now)).join('') : '<div class="empty">' + icon('i-cal') + 'ما فيه مواعيد بهاليوم. أضف من زر «موعد».</div>';
  }
  function openBigCal() {
    cfMonth = new Date(selDay.getFullYear(), selDay.getMonth(), 1);
    calDlg.showModal(); renderBigCal();
    if (window.gsap && !reduceMotion) gsap.from('.cf-cell', { opacity: 0, y: 6, duration: .5, ease: 'expo.out', stagger: .008 });
  }
  $('#calExpand').onclick = openBigCal;
  $('#calTitle').style.cursor = 'pointer'; $('#calTitle').onclick = openBigCal;
  $('#cfClose').onclick = () => calDlg.close();
  $('#cfPrev').onclick = () => { cfMonth = new Date(cfMonth.getFullYear(), cfMonth.getMonth() - 1, 1); renderBigCal(); };
  $('#cfNext').onclick = () => { cfMonth = new Date(cfMonth.getFullYear(), cfMonth.getMonth() + 1, 1); renderBigCal(); };
  $('#cfToday').onclick = () => { selDay = sod(new Date()); cfMonth = new Date(selDay.getFullYear(), selDay.getMonth(), 1); renderBigCal(); renderCalendar(); renderDay(); };
  $('#cfAdd').onclick = () => openEvent(null, selDay);
  $('#cfGrid').addEventListener('click', e => {
    if (e.target.closest('[data-ev]')) return; // الموعد نفسه يفتح التعديل
    const c = e.target.closest('[data-cday]'); if (!c) return;
    selDay = fromYmd(c.dataset.cday); renderBigCal(); renderCalendar(); renderDay();
  });
  $('#cfGrid').addEventListener('dblclick', e => { if (e.target.closest('[data-ev]')) return; const c = e.target.closest('[data-cday]'); if (c) openEvent(null, fromYmd(c.dataset.cday)); });

  // ==================== الرسم ====================
  function render() { renderTime(); renderNext(); renderHadith(); renderCalendar(); renderDay(); renderExam(); renderLectures(); renderTasks(); renderHabits(); renderNotes(); renderBigCal(); }
  S.onChange(render);
  render(); renderFixtures(); loadFixtures();
  if (window.Sync) { Sync.onState(renderSync); }
  maybeFridaySummary();
  say('هلا' + (D().name ? ' ' + esc(D().name) : '') + ' أنا وكيلك. أرتب مواعيدك ومهامك وعاداتك، وأراجع لك كل شي وأنبهك قبل ما تصير مشكلة.<br><small class="muted">جرّب: «اجتماع الأحد 10 الصبح» · «شيك لي على كل شي الأسبوع الجاي» · «بسافر الخميس لمدة 3 أيام» · «ركز 25 دقيقة على التقرير»</small>');
  replies.hidden = true;
  setInterval(renderTime, 10000);
  // بعد 12 بالليل: كل شي ينتقل لليوم الجديد لحاله
  let lastDay = ymd(new Date());
  function tickDay() { const k = ymd(new Date()); if (k === lastDay) return; const old = lastDay; lastDay = k; if (ymd(selDay) === old) setDay(new Date()); render(); if (window.MW && MW.refresh) MW.refresh(); }
  setInterval(() => { tickDay(); checkReminders(); renderNext(); renderDay(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tickDay(); renderTime(); renderNext(); } });
  if (TEAMS.length) setInterval(loadFixtures, 15 * 60000);
  checkReminders();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });

  // ==================== الحركة (GSAP) ====================
  // لحظة وحدة: البطاقات تطفو لمكانها بالترتيب أول ما تفتح. المحتوى ظاهر من الأساس لو GSAP ما وصل.
  window.addEventListener('load', () => {
    if (!window.gsap || reduceMotion) return;
    const cards = $$('.page-head > *, .home-empty, .dash .col > *');
    const tl = gsap.timeline();
    tl.from(cards, { y: 14, opacity: .35, scale: .985, duration: .8, ease: 'expo.out', stagger: .045, clearProps: 'transform,opacity' })
      .from('.prog3 .bar i', { width: 0, duration: 1.1, ease: 'expo.out' }, .25);
    // لو الصفحة مخفية وقت الفتح (الحركة توقف)، نكمّلها عشان ما يبقى شي باهت
    setTimeout(() => { if (tl.progress() < 1) tl.progress(1); }, 1800);
  });
})();
