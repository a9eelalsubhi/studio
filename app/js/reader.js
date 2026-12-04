/* ============ ارفع ملف للمساعد: يقرأه ويحط كل شي في قسمه ============
   files.js يقرأ الملف داخل الجهاز ← engine/agent/understand.js يفهمه ← تراجعه ← put.js يحط كل شي في مكانه.
   ما ينضاف أي شي قبل ما يراجعه صاحب الموقع.                                                              */
(function () {
  'use strict';
  const S = window.Store, D = () => S.data, $ = s => document.querySelector(s), F = window.FileText;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const say = (h, w) => window.MadarChat ? MadarChat.say(h, w) : (MW.util.toast(h.replace(/<[^>]+>/g, '')), null);
  const DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], CATN = { exam: 'اختبار', meeting: 'اجتماع', study: 'دراسة', health: 'صحة', personal: 'شخصي' }, GR = [[5, 'A+'], [4.75, 'A'], [4.5, 'B+'], [4, 'B'], [3.5, 'C+'], [3, 'C'], [2.5, 'D+'], [2, 'D'], [1, 'F']];
  const KINDS = ['classes', 'events', 'lectures', 'grades', 'expenses', 'shopping', 'docs', 'subs', 'tasks'];
  const NAMES = { classes: ['كلاس', 'كلاسين', 'كلاسات'], events: ['موعد', 'موعدين', 'مواعيد'], exams: ['اختبار', 'اختبارين', 'اختبارات'], lectures: ['محاضرة', 'محاضرتين', 'محاضرات'], grades: ['مادة', 'مادتين', 'مواد'], expenses: ['مصروف', 'مصروفين', 'مصاريف'], shopping: ['غرض', 'غرضين', 'أغراض'], docs: ['وثيقة', 'وثيقتين', 'وثائق'], subs: ['اشتراك', 'اشتراكين', 'اشتراكات'], tasks: ['مهمة', 'مهمتين', 'مهام'] };
  const pl = (n, k) => { const w = NAMES[k]; return n === 1 ? w[0] : n === 2 ? w[1] : n + ' ' + (n <= 10 ? w[2] : w[0]); };

  const allSubjects = () => (D().subjects || []).concat(S.DEFAULT_SUBJECTS.filter(d => !(D().subjects || []).some(s => s.id === d.id)));
  const empty = () => { const r = { newSubjects: [], module: '', raw: '', guessed: false }; KINDS.forEach(k => { r[k] = []; }); return r; };
  function merge(a, b) { KINDS.forEach(k => { a[k] = a[k].concat(b[k] || []); }); a.newSubjects = a.newSubjects.concat((b.newSubjects || []).filter(s => !a.newSubjects.some(x => x.id === s.id))); if ((b.lectures || []).length) a.module = a.module || b.module || ''; a.guessed = a.guessed || !!b.guessed; a.raw += (a.raw ? '\n\n' : '') + (b.raw || ''); return a; }
  function understand(x, hint, name) {
    if (x.ics) return Object.assign(empty(), x.ics);
    const r = Understand.read({ rows: x.rows, hint, name, subjects: allSubjects() });
    r.newSubjects = (r.newSubjects || []).concat(S.DEFAULT_SUBJECTS.filter(d => !(D().subjects || []).some(s => s.id === d.id) && r.lectures.some(l => l.subject === d.id)));
    r.raw = (x.rows || []).map(z => z.text).join('\n'); return r;
  }
  const sure = r => KINDS.reduce((n, k) => n + (k === 'tasks' ? r.tasks.filter(t => t.sure) : r[k]).length, 0);
  function found(r) { const ex = r.events.filter(e => e.cat === 'exam').length, n = { exams: ex, events: r.events.length - ex, tasks: r.tasks.filter(t => t.sure).length }; return ['classes', 'exams', 'events', 'lectures', 'grades', 'expenses', 'shopping', 'docs', 'subs', 'tasks'].map(k => [k in n ? n[k] : r[k].length, k]).filter(z => z[0]).map(z => pl(z[0], z[1])); }

  const WHY = { type: 'هذا النوع ما أقدر أقرأه. أرسل صورة، أو PDF، أو وورد، أو إكسل، أو بوربوينت، أو ملف تقويم (.ics).', old: 'هذا ملف بصيغة قديمة. احفظه PDF أو بالصيغة الجديدة (docx أو pptx) وأرسله.', net: 'أحتاج نت أول مرة عشان أجيب أداة القراءة، بعدها تشتغل بدون نت.', img: 'ما قدرت أفتح الصورة. لو هي HEIC من الآيفون، خذ لها لقطة شاشة وأرسلها.', big: 'الملف كبير مرة (أكثر من 30 ميقا). جرّب صورة أو صفحات أقل.' };
  let last = null, busy = Promise.resolve();

  // ---------- المحادثة ----------
  const take = (files, hint) => (busy = busy.then(() => run(files, hint)).catch(e => { console.error(e); say('صار خطأ وأنا أقرأ الملف. جرّبه مرة ثانية.'); }));
  async function run(files, hint) {
    files = [].concat(files && files.length != null && !files.name ? [...files] : files).filter(Boolean).slice(0, 12); if (!files.length || !window.Understand) return;
    say(files.map(f => '📎 <b>' + esc(f.name) + '</b>').join('<br>') + (hint ? '<br>' + esc(hint) : ''), 'me');
    // ملف بطاقات (Anki أو عمودين سؤال وجواب)
    if (files.length === 1 && /\.(csv|tsv|txt)$/i.test(files[0].name) && files[0].size < 15e6 && window.MWCards) { const t = await F.textOf(files[0]), askd = /بطاق|فلاش|انكي|أنكي|anki|flash/i.test(hint || ''); if (askd || (files[0].name !== 'نص منسوخ.txt' && Cards.looks(t))) { say('هذا ملف بطاقات مذاكرة. راجعها واختر وين أحطها.'); return MWCards.import(t, files[0].name); } }
    const m = say('<div class="rd-prog" role="status"><span>أقرأ الملف…</span><i><b style="width:4%"></b></i><small>كل شي يصير في جهازك، الملف ما يطلع لأي مكان</small></div>'), bar = m && m.querySelector('.rd-prog b'), lab = m && m.querySelector('.rd-prog span');
    const r = empty(), errs = []; let good = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i], pre = files.length > 1 ? 'ملف ' + (i + 1) + ' من ' + files.length + ': ' : '';
      const prog = (p, t) => { if (bar) bar.style.width = Math.max(4, Math.round((t && /أجهّز/.test(t) ? p : (i + p) / files.length) * 100)) + '%'; if (lab) lab.textContent = pre + (t || 'أقرأ…') + ' ' + Math.round(p * 100) + '%'; };
      try { if (f.size > 30 * 1048576) throw new Error('big'); merge(r, understand(await F.extract(f, prog), hint, f.name)); good++; } catch (e) { if (!WHY[e.message]) console.error(e); errs.push((files.length > 1 ? '<b>' + esc(f.name) + '</b>: ' : '') + (WHY[e.message] || (/password/i.test(e.name + e.message) ? 'الملف مقفول بكلمة سر. افتحه واحفظ نسخة بدونها.' : 'ما قدرت أقرأ الملف. جرّب صورة أوضح أو PDF.'))); }
    }
    last = r; const list = found(r), bad = errs.length ? '<br><small class="muted">' + errs.join('<br>') + '</small>' : '';
    if (!good) { if (m) m.innerHTML = errs.join('<br>'); return; }
    if (!m) return openReview(r);
    if (!list.length) m.innerHTML = (r.raw.trim() ? 'قريت الملف، بس ما لقيت فيه مواعيد ولا جدول ولا شي واضح أضيفه.' : 'ما لقيت كلام مقروء في الملف.') + (r.tasks.length ? ' لو تبيها مهام، راجع السطور واختر منها.' : '') + bad + '<div class="acts">' + (r.tasks.length ? '<button type="button" data-rv>راجع السطور</button>' : '') + (r.raw ? '<button type="button" data-raw>النص اللي قريته</button>' : '') + '</div><small class="muted">اكتب لي مع الملف وش هو، مثل «هذا جدولي» أو «هذي مقاضي»، وأفهمه أسرع.</small>';
    else m.innerHTML = 'لقيت <b>' + list.join('، ') + '</b>.' + bad + '<div class="acts"><button type="button" data-rv>راجعها وأضفها</button><button type="button" data-raw>النص اللي قريته</button></div>';
    const cf = !list.length && files.length === 1 && /\.(csv|tsv|txt)$/i.test(files[0].name) && window.MWCards ? await F.textOf(files[0]) : ''; if (cf && Cards.build(Cards.parse(cf)).cards.length > 2) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'حوّلها بطاقات مذاكرة'; b.onclick = () => MWCards.import(cf, files[0].name); (m.querySelector('.acts') || m).prepend(b); }
    const b1 = m.querySelector('[data-rv]'), b2 = m.querySelector('[data-raw]'); if (b1) b1.onclick = () => openReview(r);
    if (b2) b2.onclick = () => { const o = m.querySelector('.rd-raw'); if (o) return o.remove(); const p = document.createElement('pre'); p.className = 'rd-raw'; p.dir = 'auto'; p.textContent = r.raw.slice(0, 4000); m.appendChild(p); };
    if (list.length) openReview(r);
  }

  // ---------- شاشة المراجعة ----------
  const U = () => MW.util, inp = (k, v, lb, cls) => '<input data-f="' + k + '" value="' + esc(v) + '" aria-label="' + lb + '" placeholder="' + lb + '"' + (cls ? ' class="' + cls + '"' : '') + ' maxlength="140">';
  const num = (k, v, lb) => '<input data-f="' + k + '" data-num inputmode="decimal" dir="ltr" class="rv-sm" value="' + esc(v) + '" aria-label="' + lb + '" placeholder="' + lb + '">', sel = (k, L, v, lb) => '<select data-f="' + k + '" aria-label="' + lb + '">' + L.map(([a, n]) => '<option value="' + esc(a) + '"' + (String(a) === String(v) ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select>';
  const date = (k, v, ph) => U().dateIn('data-f="' + k + '"', v, ph || 'التاريخ'), time = (k, v, ph) => U().timeIn('data-f="' + k + '"', v, ph);
  function secsOf(r) {
    const subs = allSubjects().concat((r.newSubjects || []).filter(n => !allSubjects().some(s => s.id === n.id))), SUB = [['', 'بدون مادة']].concat(subs.map(s => [s.id, s.ar || s.name]));
    return [
      ['classes', 'جدولك الأسبوعي', x => inp('t', x.t, 'المادة') + '<div class="rv-r">' + sel('day', DN.map((n, i) => [i, n]), x.day, 'اليوم') + time('time', x.time, 'من') + time('end', x.end || '', 'إلى') + inp('room', x.room || '', 'القاعة', 'rv-md') + '</div>'],
      ['events', 'اختبارات ومواعيد', x => inp('title', x.title, 'العنوان') + '<div class="rv-r">' + date('date', x.date) + time('time', x.time || '', 'طول اليوم') + sel('cat', Object.entries(CATN), CATN[x.cat] ? x.cat : 'personal', 'النوع') + inp('place', x.place || '', 'المكان', 'rv-md') + '</div>'],
      ['lectures', 'محاضرات', x => inp('title', x.title, 'عنوان المحاضرة') + '<div class="rv-r">' + sel('subject', SUB, x.subject || '', 'المادة') + inp('week', x.week || '', 'الأسبوع', 'rv-sm') + '</div>'],
      ['grades', 'درجاتك', x => inp('t', x.t, 'المادة') + '<div class="rv-r">' + num('h', x.h, 'الساعات') + sel('g', GR, x.g, 'التقدير') + '</div>'],
      ['expenses', 'مصاريف', x => inp('title', x.title, 'وين صرفت') + '<div class="rv-r">' + num('amount', x.amount, 'المبلغ') + date('date', x.date, 'اليوم') + '</div>'],
      ['shopping', 'مقاضي', x => inp('t', x.t, 'الغرض')],
      ['docs', 'وثائق وتواريخ انتهائها', x => inp('t', x.t, 'الوثيقة') + '<div class="rv-r">' + date('date', x.date) + '</div>'],
      ['subs', 'اشتراكات', x => inp('t', x.t, 'الاشتراك') + '<div class="rv-r">' + num('p', x.p, 'السعر') + sel('cyc', [['m', 'كل شهر'], ['y', 'كل سنة']], x.cyc, 'التجديد') + date('date', x.date, 'تاريخ التجديد') + '</div>'],
      ['tasks', r.tasks.some(t => t.sure) ? 'مهام' : 'سطور ممكن تكون مهام', x => inp('title', x.title, 'المهمة') + '<div class="rv-r">' + date('date', x.date || '', 'بدون تاريخ') + '</div>']
    ];
  }
  const key = { classes: 't', grades: 't', shopping: 't', docs: 't', subs: 't', events: 'title', lectures: 'title', expenses: 'title', tasks: 'title' };
  function openReview(r) {
    let dlg = $('#rvDlg'); if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'rvDlg'; dlg.className = 'sheet rv'; document.body.appendChild(dlg); }
    let dups = 0, low = 0;
    const row = (k, x, i, html) => {
      const dup = !!Put.find(k, x), uns = !dup && x.unsure, on = !dup && (k !== 'tasks' || x.sure); if (dup) dups++; if (uns) low++;
      return '<div class="rv-i' + (uns ? ' low' : '') + '" data-i="' + i + '"><input type="checkbox" data-pick' + (on ? ' checked' : '') + ' aria-label="اختر ' + esc(x[key[k]]) + '"><div class="rv-c">' + html(x) + '</div>' + (dup ? '<em>موجود عندك</em>' : uns ? '<em class="w">تأكد منها</em>' : '') + '</div>';
    };
    const body = secsOf(r).filter(([k]) => r[k].length).map(([k, t, html]) => '<section class="rv-s" data-sec="' + k + '"><header><label><input type="checkbox" data-all> <b>' + t + '</b> <small>' + r[k].length + '</small></label></header>' +
      (k === 'lectures' ? '<label class="rv-mod">اسم المقرر أو الترم<input data-mod value="' + esc(r.module) + '" maxlength="60" placeholder="اختياري"></label>' : '') + '<div class="rv-l">' + r[k].map((x, i) => row(k, x, i, html)).join('') + '</div></section>').join('');
    const note = [r.guessed ? 'الجدول مكتوب بالحصص بدون أوقات، فحطيت أوقات تقريبية تبدأ 7 الصبح. عدّلها على مدرستك.' : '', low ? (low === 1 ? 'فيه سطر ما كان واضح' : 'فيه ' + low + ' سطور ما كانت واضحة') + '، علّمت لك عليها «تأكد منها».' : '', dups ? 'اللي موجود عندك من قبل ما راح يتكرر.' : ''].filter(Boolean).join(' ');
    dlg.innerHTML = '<form method="dialog" class="rv-f"><header class="sheet-h"><h2>راجع قبل ما أضيف</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header><div class="rv-body">' + (note ? '<p class="rv-note">' + note + '</p>' : '') + body + '</div><footer class="sheet-f"><span class="muted rv-n"></span><button class="btn" value="ok" data-go>أضف</button></footer></form>';
    const count = () => {
      const n = dlg.querySelectorAll('[data-pick]:checked').length, b = dlg.querySelector('[data-go]'); dlg.querySelector('.rv-n').textContent = n ? 'مختار ' + n : 'ما اخترت شي'; b.textContent = n ? 'أضف ' + n : 'أضف'; b.disabled = !n;
      dlg.querySelectorAll('.rv-s').forEach(s => { const a = s.querySelectorAll('[data-pick]').length, c = s.querySelectorAll('[data-pick]:checked').length, h = s.querySelector('[data-all]'); h.checked = a === c; h.indeterminate = c > 0 && c < a; });
    };
    dlg.onchange = e => { if (e.target.matches('[data-all]')) e.target.closest('.rv-s').querySelectorAll('[data-pick]').forEach(c => { c.checked = e.target.checked; }); else if (e.target.matches('[data-f]')) { const i = e.target.closest('.rv-i'), p = i.querySelector('[data-pick]'); if (!p.checked) p.checked = true; i.classList.remove('low'); const w = i.querySelector('em'); if (w) w.remove(); } count(); };
    dlg.querySelector('form').onsubmit = () => apply(r, dlg);
    count(); dlg.showModal(); dlg.querySelector('.rv-body').scrollTop = 0;
  }

  function apply(r, dlg) {
    const d = D(), undo = [], done = [], pages = {}, mod = ((dlg.querySelector('[data-mod]') || {}).value || '').trim() || r.module || 'محاضرات جديدة'; let lecs = 0; const was = d.module;
    KINDS.forEach(k => {
      let n = 0, where = ''; const ex = { n: 0 };
      dlg.querySelectorAll('[data-sec="' + k + '"] .rv-i').forEach(el => {
        if (!el.querySelector('[data-pick]').checked) return; const o = {}; el.querySelectorAll('[data-f]').forEach(f => { o[f.dataset.f] = f.value.trim(); });
        if (!o[key[k]] || (k === 'events' && !o.date) || (k === 'docs' && !o.date) || (k === 'expenses' && !(+o.amount > 0))) return;
        const src = r[k][+el.dataset.i] || {}; if (k === 'events' && src.end && o.time && src.time === o.time) o.end = src.end;
        if (k === 'tasks' && src.time && o.date === src.date) o.time = src.time;
        if (k === 'lectures') { o.module = mod; const s = (r.newSubjects || []).find(s => s.id === o.subject) || S.DEFAULT_SUBJECTS.find(s => s.id === o.subject); if (s && !d.subjects.some(x => x.id === s.id)) d.subjects.push(s); lecs++; }
        const a = Put.add(k, o); undo.push(a.undo); n++; where = a.where; if (o.cat === 'exam') ex.n++; pages[a.page] = (pages[a.page] || 0) + 1;
      });
      if (n) done.push(k === 'events' && ex.n ? [ex.n && pl(ex.n, 'exams'), n - ex.n && pl(n - ex.n, 'events')].filter(Boolean).join(' و') + ' في ' + where : pl(n, k) + ' في ' + (k === 'lectures' ? '«' + esc(mod) + '»' : esc(where)));
    });
    if (lecs) { d.module = mod; undo.push(() => { if (!D().lectures.some(l => l.module === mod)) D().module = was; }); }
    if (!done.length) { U().toast('ما فيه شي كامل أضيفه. تأكد من الاسم والتاريخ'); return; }
    S.save(); MW.refresh && MW.refresh();
    const m = say('ضفت ' + done.join('، و') + ' ✓<div class="acts"><button type="button" data-undo-file>تراجع</button></div>');
    if (m) m.querySelector('[data-undo-file]').onclick = e => { e.target.closest('.acts').remove(); undo.reverse().forEach(f => f()); S.save(); MW.refresh && MW.refresh(); say('شلت اللي ضفته من الملف، وباقي موقعك زي ما هو.'); };
    const to = Object.entries(pages).sort((a, b) => b[1] - a[1])[0][0]; if (MW.go) MW.go(to);
  }

  // ---------- زر الإرفاق + السحب والإفلات + اللصق ----------
  function setup() {
    const form = $('#composer'); if (!form || $('#btnAttach')) return; const hint = () => { const h = $('#cmd').value.trim(); $('#cmd').value = ''; return h; };
    const b = document.createElement('button'); b.type = 'button'; b.className = 'attach'; b.id = 'btnAttach'; b.setAttribute('aria-label', 'ارفع ملف أو صورة'); b.title = 'ارفع صورة أو ملف: جدول، اختبارات، فاتورة، مقاضي…';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20.5 11.5 12 20a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"/></svg>';
    const inpt = document.createElement('input'); inpt.type = 'file'; inpt.hidden = true; inpt.multiple = true; inpt.id = 'attachIn'; inpt.accept = F.ACCEPT; form.insertBefore(b, form.querySelector('#cmd')); form.appendChild(inpt);
    b.onclick = () => inpt.click(); inpt.onchange = () => { const f = [...inpt.files]; inpt.value = ''; if (f.length) take(f, hint()); };
    // لصق صورة، أو نص طويل من سطور كثيرة (رسالة، جدول منسوخ من موقع الجامعة)
    $('#cmd').addEventListener('paste', e => {
      const c = e.clipboardData; if (!c) return; const fs = [...c.items || []].filter(i => i.kind === 'file').map(i => i.getAsFile()).filter(Boolean);
      if (fs.length) { e.preventDefault(); take(fs.map((f, i) => new File([f], f.name && f.name !== 'image.png' ? f.name : 'صورة' + (i ? ' ' + (i + 1) : '') + '.png', { type: f.type })), hint()); return; }
      const t = c.getData('text/plain') || '', html = c.getData('text/html') || ''; if (t.split(/\n/).filter(x => x.trim()).length < 3) return;
      e.preventDefault(); take([/<table/i.test(html) ? new File([html], 'نص منسوخ.html', { type: 'text/html' }) : new File([t], 'نص منسوخ.txt', { type: 'text/plain' })], hint());
    });
    let dz = null; const off = () => { if (dz) { dz.remove(); dz = null; } };
    addEventListener('dragover', e => { if (![...(e.dataTransfer || {}).types || []].includes('Files')) return; e.preventDefault(); if (!dz) { dz = document.createElement('div'); dz.className = 'rd-drop'; dz.innerHTML = '<div><b>أفلت الملفات هنا</b><small>جدول، اختبارات، فاتورة، مقاضي… أقرأها وأحط كل شي في مكانه</small></div>'; document.body.appendChild(dz); } });
    addEventListener('dragleave', e => { if (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= innerWidth || e.clientY >= innerHeight) off(); });
    addEventListener('drop', e => { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); off(); take([...e.dataTransfer.files], hint()); });
  }
  window.Reader = { take, openReview, last: () => last };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', setup); else setup();
})();
