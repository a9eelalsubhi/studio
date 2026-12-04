/* ============ بطاقاتي: بطاقات مذاكرة بنظام Anki ============
   الحساب والاستيراد في engine/study/cards.js، وهنا الشاشات: المجموعات، المذاكرة، الاستيراد، وتعديل البطاقات.
   البيانات: w.decks=[{id,n,n0?,r?}] · w.cards=[{id,d,f,b,z?,s?,x?}] · w.day عدّاد اليوم · w.log سجل الأيام   */
(function () {
  'use strict';
  const C = window.Cards, S = window.Store, { esc, uid, vibrate } = MW.util, I = window.MWI, MAXN = 5000, MAXC = 700000;
  const find = id => (S.data.widgets || []).find(w => w.id === id);
  const cn = n => n === 1 ? 'بطاقة' : n === 2 ? 'بطاقتين' : n + (n % 100 >= 3 && n % 100 <= 10 ? ' بطاقات' : ' بطاقة');
  const deckOpt = dk => ({ id: dk.id, n: dk.nw, r: dk.rv });
  const due = (w, dk) => C.due(w, deckOpt(dk), new Date()), all = w => (w.decks || []).map(dk => [dk, due(w, dk)]);
  const redraw = () => MW.refresh && MW.refresh();
  const days = w => { const T = C.dayNo(new Date()), L = w.log || {}, g = k => String(L[k] || '0|0|0').split('|').map(Number); let st = 0, k = T; if (!g(T)[0]) k--; while (g(k)[0] && st < 999) { st++; k--; } return { T, g, st }; };
  const weigh = w => (w.cards || []).reduce((n, c) => n + String(c.f).length + String(c.b).length + 40, 0);
  const html = list => list.map(([t, hit]) => hit ? '<mark>' + esc(t) + '</mark>' : esc(t)).join('');
  // اتجاه النص بأكثر حروفه: جملة عربية أولها كلمة إنجليزي تبقى عربية
  const dir = t => { t = String(t); const a = (t.match(/[\u0590-\u08ff]/g) || []).length, e = (t.match(/[a-z\u00c0-\u024f]/gi) || []).length; return ' dir="' + (a && a >= e * .5 ? 'rtl' : e ? 'ltr' : 'auto') + '"'; };
  const label3 = o => '<i class="n" title="جديدة">' + o.nw.length + '</i><i class="l" title="تتعلمها">' + o.lr.length + '</i><i class="r" title="مراجعة">' + o.rv.length + '</i>';

  MW.register('cards', {
    cat: 'study', name: 'بطاقات المذاكرة', icon: 'cards', hint: 'بطاقات بنظام Anki، وتقدر تستورد ملفك CSV', title: 'بطاقاتي',
    init: w => { w.decks = []; w.cards = []; w.log = {}; },
    today: w => { const n = all(w).reduce((s, [, o]) => s + o.total, 0); return n ? [{ t: 'راجع بطاقاتك', s: cn(n) + ' اليوم', act: 'study', lbl: 'ابدأ المراجعة' }] : []; },
    render: w => {
      w.decks = w.decks || []; w.cards = w.cards || []; const L = all(w), n = L.reduce((s, [, o]) => s + o.total, 0), x = days(w);
      if (!L.length) return { meta: '', html: MW.util.empty('ذاكر أقل وتذكر أكثر', 'اكتب بطاقاتك أو استورد ملفك من Anki أو إكسل، ونطلع لك كل بطاقة قبل ما تنساها') + '<div class="w-row"><button type="button" class="wb pri" data-a="imp">' + I('upload') + 'استورد ملف</button><button type="button" class="wb" data-a="neu">' + I('plus') + 'اكتب بطاقاتك</button></div>' };
      const wk = [...Array(7)].map((_, i) => { const k = x.T - 6 + i; return { n: x.g(k)[0], l: 'حنثرخجس'[new Date(k * 864e5).getUTCDay()], t: i === 6 }; }), mx = Math.max(20, ...wk.map(z => z.n));
      let a = 0, b = 0; for (let i = 0; i < 30; i++) { const g = x.g(x.T - i); a += g[1]; b += g[2]; }
      return {
        meta: x.st > 1 ? I('flame') + MW.util.dn(x.st) + ' ورا بعض' : cn(w.cards.length),
        html: '<button type="button" class="crd-go" data-a="study"' + (n ? '' : ' disabled') + '><span class="crd-pile" aria-hidden="true"><i></i><i></i><i></i></span><span><b>' + (n ? cn(n) + ' تنتظرك' : 'خلصت بطاقات اليوم ✓') + '</b><small>' + (n ? 'اضغط وابدأ' : 'نرجع لك وقت كل بطاقة') + '</small></span></button>' +
          '<ul class="crd-l">' + L.map(([dk, o]) => '<li><button type="button" class="crd-d" data-a="study" data-d="' + esc(dk.id) + '"><b dir="auto">' + esc(dk.n) + '</b><span class="crd-c">' + (o.total ? label3(o) : '<em>خلصت</em>') + '</span></button><button type="button" class="wb ic ghost" data-a="deck" data-d="' + esc(dk.id) + '" aria-label="بطاقات ' + esc(dk.n) + ' وإعداداتها">' + I('sliders') + '</button></li>').join('') + '</ul>' +
          '<div class="crd-k" aria-hidden="true"><span class="n">جديدة</span><span class="l">تتعلمها</span><span class="r">مراجعة</span></div>' +
          (wk.some(z => z.n) ? '<div class="tb-wk">' + wk.map(z => '<div class="' + (z.t ? 'now' : '') + '" title="' + z.n + '"><i style="--h:' + Math.round(z.n / mx * 100) + '"></i><small>' + z.l + '</small></div>').join('') + '</div>' + (a >= 10 ? '<div class="w-sub">تتذكر ' + Math.round(b / a * 100) + '% من اللي تراجعه (آخر 30 يوم)</div>' : '') : '') +
          '<div class="w-row"><button type="button" class="wb" data-a="neu">' + I('plus') + 'بطاقة</button><button type="button" class="wb" data-a="imp">' + I('upload') + 'استورد ملف</button></div>'
      };
    },
    act: {
      study: (w, el) => { const id = el && el.dataset && el.dataset.d, L = all(w), hit = id ? L.find(z => z[0].id === id) : L.find(z => z[1].total); if (hit) study(w.id, hit[0].id); return false; },
      deck: (w, el) => { deckDlg(w.id, el.dataset.d); return false; },
      neu: w => { editDlg(w.id, null, (w.decks[0] || {}).id); return false; },
      imp: w => { importDlg(w.id); return false; }
    }
  });

  const sheet = MW.util.sheet, HUE = () => (MW.get('cards') || {}).hue;
  const confirm2 = (b, t, f) => { if (b.dataset.sure) return f(); b.dataset.sure = 1; const o = b.innerHTML; b.textContent = t; b.classList.add('warn'); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.innerHTML = o; b.classList.remove('warn'); } }, 3500); };

  // ---------- المذاكرة ----------
  let V = null;
  function speak(t) { try { speechSynthesis.cancel(); const ar = (t.match(/[؀-ۿ]/g) || []).length > t.length / 3, u = new SpeechSynthesisUtterance(t.slice(0, 400)); u.lang = ar ? 'ar-SA' : /[぀-ヿ]/.test(t) ? 'ja-JP' : /[一-鿿]/.test(t) ? 'zh-CN' : /[가-힯]/.test(t) ? 'ko-KR' : /[а-я]/i.test(t) ? 'ru-RU' : 'en-US'; speechSynthesis.speak(u); } catch (e) { } }
  function study(wid, did) {
    const d = sheet('cardsDlg', 'crd-st', HUE()); V = { wid, did, d, show: false, c: null, undo: [], n: 0, rv: 0, good: 0, at: Date.now(), dirty: false, next: null }; step(); if (!d.open) d.showModal();
    d.onclose = () => { flush(); clearTimeout(V && V.next); V = null; try { speechSynthesis.cancel(); } catch (e) { } redraw(); };
    d.onclick = e => { const b = e.target.closest('[data-c]'); if (b) press(b.dataset.c, b); else if (V && V.c && !V.show && e.target.closest('.crd-card')) press('show'); };
    d.onkeydown = e => {
      if (!V || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key;
      if (k === ' ' || k === 'Enter') { if (e.target.closest('button') && k === 'Enter' && !e.target.matches('[data-c="show"],[data-c="3"]')) return; if (V.c) { e.preventDefault(); press(V.show ? '3' : 'show'); } } else if (/^[1-4١-٤]$/.test(k) && V.show) { e.preventDefault(); press(String('١٢٣٤'.indexOf(k) + 1 || k)); } else if (/^[uUعz]$/.test(k)) press('undo');
    };
  }
  let sv = 0;
  const later = () => { V.dirty = true; clearTimeout(sv); sv = setTimeout(flush, 900); };
  function flush() { clearTimeout(sv); if (V && V.dirty) { V.dirty = false; S.save(); } }
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

  function press(a, b) {
    const w = V && find(V.wid), dk = w && w.decks.find(x => x.id === V.did); if (!dk) return V && V.d.close();
    if (a === 'show') { if (!V.c || V.show) return; V.show = true; return draw(w, dk); }
    if (/^[1-4]$/.test(a)) {
      if (!V.show || !V.c) return; const c = V.c, g = +a, T = C.dayNo(new Date());
      V.undo.push({ id: c.id, s: c.s, x: c.x, day: JSON.stringify(w.day || null), T, l: (w.log || {})[T], n: V.n, rv: V.rv, good: V.good }); if (V.undo.length > 50) V.undo.shift();
      const r = C.grade(w, deckOpt(dk), c, g, new Date()); V.n++; if (r.was === 2) { V.rv++; if (g > 1) V.good++; } vibrate(g === 1 ? [20, 30, 20] : 12); later();
      V.note = r.leech ? 'هذي البطاقة غلطت فيها كثير فوقّفناها. عدّلها أو قسّمها لبطاقتين أسهل، وتلقاها في «بطاقات المجموعة».' : ''; return step();
    }
    if (a === 'undo') { const u = V.undo.pop(), c = u && w.cards.find(x => x.id === u.id); if (!c) return; if (u.s) c.s = u.s; else delete c.s; if (u.x) c.x = u.x; else delete c.x; const z = JSON.parse(u.day); if (z) w.day = z; else delete w.day; if (u.l) w.log[u.T] = u.l; else delete w.log[u.T]; Object.assign(V, { n: u.n, rv: u.rv, good: u.good, c, show: true, note: '' }); later(); return draw(w, dk); }
    if (a === 'say') { const f = C.faces(V.c); return speak((V.show ? f.a : f.q).map(x => x[0]).join('')); }
    if (a === 'edit') { flush(); return editDlg(w.id, V.c.id, dk.id, () => { if (!V) return; const c = find(V.wid).cards.find(x => x.id === (V.c || {}).id); if (c && !c.x) { V.c = c; draw(find(V.wid), dk); } else step(); }); }
    if (a === 'more') { C.today(w, new Date()).add('n', dk.id, -10); later(); return step(); }
    if (a === 'deck') { V.did = b.dataset.d; V.undo = []; return step(); }
    if (a === 'close') V.d.close();
  }
  function step() {
    clearTimeout(V.next); const w = find(V.wid), dk = w && w.decks.find(x => x.id === V.did); if (!dk) return V.d.close();
    const x = C.next(w, deckOpt(dk), new Date()); V.c = x.c; V.show = false; V.o = x.o; V.wait = x.wait; draw(w, dk);
  }
  const FS = t => t.length < 14 ? 'xl' : t.length < 60 ? 'lg' : t.length < 200 ? 'md' : 'sm';
  function draw(w, dk) {
    const c = V.c, o = due(w, dk), d = V.d, q = c ? C.read(c).q : 0, on = c ? (q === 0 ? 'n' : q === 2 ? 'r' : 'l') : '';
    const head = '<header class="crd-h"><button type="button" class="icon-btn" data-dlgx aria-label="إغلاق"><svg><use href="#i-x"/></svg></button><b dir="auto">' + esc(dk.n) + '</b>' + (c ? '<span class="crd-c" data-on="' + on + '" role="status" aria-label="باقي: ' + o.nw.length + ' جديدة، ' + o.lr.length + ' تتعلمها، ' + o.rv.length + ' مراجعة">' + label3(o) + '</span>' : '') + '<button type="button" class="icon-btn" data-c="undo" aria-label="تراجع عن آخر بطاقة" title="تراجع (U)"' + (V.undo.length ? '' : ' disabled') + '>' + I('reset') + '</button></header>';
    const tot = V.n + o.total, bar = '<div class="crd-bar"><i style="width:' + (tot ? Math.round(V.n / tot * 100) : 100) + '%"></i></div>', note = V.note ? '<p class="crd-note">' + esc(V.note) + '</p>' : '';
    if (!c) {
      const more = (w.cards || []).some(x => x.d === dk.id && !x.s && !x.x), others = all(w).filter(([z, p]) => z.id !== dk.id && p.total), m = Math.max(1, Math.round((Date.now() - V.at) / 6e4));
      d.innerHTML = head + bar + '<div class="crd-end">' + note + '<span class="crd-ok">' + I('check') + '</span><h2>' + (V.n ? 'خلصت «' + esc(dk.n) + '» اليوم' : 'ما فيه بطاقات الحين') + '</h2><p>' + (V.n ? 'جاوبت ' + V.n + ' مرة في ' + (m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m + (m <= 10 ? ' دقايق' : ' دقيقة')) + (V.rv ? '، وتذكرت ' + Math.round(V.good / V.rv * 100) + '% من المراجعة' : '') + '.' : '') + (V.wait ? ' باقي ' + cn(o.lr.length) + ' تتعلمها، ترجع بعد ' + C.label({ wait: V.wait }) + '.' : '') + '</p>' +
        '<div class="crd-nx">' + others.slice(0, 4).map(([z, p]) => '<button type="button" class="btn" data-c="deck" data-d="' + esc(z.id) + '">«' + esc(z.n) + '» · ' + p.total + '</button>').join('') + (more ? '<button type="button" class="btn ghost" data-c="more">10 جديدة زيادة</button>' : '') + '<button type="button" class="btn ghost" data-c="close">تم</button></div></div>';
      if (V.wait) V.next = setTimeout(() => V && !V.c && step(), Math.max(1, V.wait - C.OPT.ahead) * 6e4); const f = d.querySelector('.crd-nx button'); if (f) f.focus(); return;
    }
    const f = C.faces(c), Q = f.q.map(x => x[0]).join(''), A = f.a.map(x => x[0]).join(''), p = V.show && C.preview(c, new Date()), say = 'speechSynthesis' in window;
    d.innerHTML = head + bar + '<div class="crd-stage"><div class="crd-card' + (V.show ? ' open' : '') + '" data-left="' + Math.min(3, o.total) + '">' + note +
      (f.cloze ? '<div class="crd-q ' + FS(Q) + '"' + dir(Q) + '>' + html(V.show ? f.a : f.q) + '</div>' + (V.show && f.extra ? '<div class="crd-a sm"' + dir(f.extra) + '>' + esc(f.extra) + '</div>' : '') : '<div class="crd-q ' + FS(Q) + '"' + dir(Q) + '>' + html(f.q) + '</div>' + (V.show ? '<div class="crd-a ' + FS(A) + '"' + dir(A) + '>' + html(f.a) + '</div>' : '')) +
      '<div class="crd-t">' + (say ? '<button type="button" class="icon-btn" data-c="say" aria-label="اسمعها" title="اسمعها">' + I('speaker') + '</button>' : '') + '<button type="button" class="icon-btn" data-c="edit" aria-label="عدّل البطاقة" title="عدّل البطاقة">' + I('edit') + '</button></div></div></div>' +
      '<footer class="crd-f">' + (V.show ? [['1', 'ما عرفتها'], ['2', 'صعبة'], ['3', 'عرفتها'], ['4', 'سهلة']].map(([g, t]) => '<button type="button" class="g' + g + '" data-c="' + g + '"><small>' + C.label(p[g]) + '</small><b>' + t + '</b></button>').join('') : '<button type="button" class="show" data-c="show"><b>اعرض الجواب</b></button>') + '</footer>';
    d.querySelector(V.show ? '[data-c="3"]' : '[data-c="show"]').focus({ preventScroll: true });
  }

  // ---------- بطاقة: إضافة وتعديل ----------
  const opts = (w, cur) => w.decks.map(x => '<option value="' + esc(x.id) + '"' + (x.id === cur ? ' selected' : '') + '>' + esc(x.n) + '</option>').join('') + '<option value="+"' + (w.decks.length ? '' : ' selected') + '>+ مجموعة جديدة</option>';
  const newDeck = (w, n) => { n = String(n || '').trim().slice(0, 60) || 'بطاقاتي'; const h = w.decks.find(x => x.n.trim() === n.replace(/["'<>]/g, '')); if (h) return h; const dk = { id: 'k' + uid(), n: n.replace(/["'<>]/g, ''), nw: 20, rv: 200 }; w.decks.push(dk); return dk; };
  function editDlg(wid, cid, did, done) {
    const w = find(wid), c = cid && w.cards.find(x => x.id === cid); let add = 0;
    const d = sheet('cardEdit', '', HUE()); d.innerHTML = '<form><header class="sheet-h"><h2>' + (c ? 'تعديل البطاقة' : 'بطاقة جديدة') + '</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>' +
      (c ? '' : '<label>المجموعة<select name="d">' + opts(w, did) + '</select></label><label data-new' + (w.decks.length ? ' hidden' : '') + '>اسم المجموعة<input name="n" maxlength="60" placeholder="إنجليزي، تشريح، قدرات…"></label>') +
      '<label>الوجه (السؤال)<textarea name="f" rows="3" dir="auto" maxlength="2000" required placeholder="Apple">' + esc(c ? c.f : '') + '</textarea></label><label>الظهر (الجواب)<textarea name="b" rows="3" dir="auto" maxlength="2000"' + (c && c.z ? '' : ' required') + ' placeholder="تفاحة">' + esc(c ? c.b : '') + '</textarea></label>' +
      (c ? '' : '<label class="chk"><input type="checkbox" name="r"> بطاقة ثانية بالعكس (من الجواب للسؤال)</label>') + '<p class="crd-msg" role="status"></p>' +
      '<footer class="sheet-f">' + (c ? '<button type="button" class="btn ghost danger" data-del>احذفها</button><button type="button" class="btn ghost" data-sus>' + (c.x ? 'رجّعها للمراجعة' : 'وقّفها') + '</button>' : '') + '<button class="btn" value="save">' + (c ? 'احفظ' : 'أضف') + '</button></footer></form>';
    const f = d.querySelector('form'), msg = t => { d.querySelector('.crd-msg').textContent = t; }, end = () => { d.close(); };
    d.onclose = () => { redraw(); if (done) done(); }; d.onclick = null; d.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) f.requestSubmit(); };
    if (f.d) f.d.onchange = () => { d.querySelector('[data-new]').hidden = f.d.value !== '+'; if (f.d.value === '+') f.n.focus(); };
    f.onsubmit = e => {
      e.preventDefault(); const w = find(wid), F = f.f.value.trim(), B = f.b.value.trim(); if (!F) return; if (!B && !C.clozes(F).length) return msg('اكتب الجواب');
      if (c) { c.f = F; c.b = B; S.save(); return end(); }
      if (w.cards.length >= MAXN || weigh(w) > MAXC) return msg('وصلت الحد (' + MAXN + ' بطاقة). احذف مجموعة خلصت منها.');
      const dk = f.d.value === '+' ? newDeck(w, f.n.value) : w.decks.find(x => x.id === f.d.value) || newDeck(w), cz = C.clozes(F), L = cz.length ? cz.map(z => ({ f: F, b: B, z })) : [{ f: F, b: B }].concat(f.r.checked ? [{ f: B, b: F }] : []);
      L.forEach(x => w.cards.push(Object.assign({ id: 'c' + uid(), d: dk.id }, x))); add += L.length; S.save(); f.d.innerHTML = opts(w, dk.id); d.querySelector('[data-new]').hidden = true; f.f.value = f.b.value = ''; f.f.focus(); msg('انضافت ✓ ' + (add > 1 ? cn(add) + ' للحين. ' : '') + 'اكتب اللي بعدها أو اقفل.');
    };
    if (c) { d.querySelector('[data-del]').onclick = e => confirm2(e.currentTarget, 'متأكد؟', () => { const w = find(wid); w.cards = w.cards.filter(x => x.id !== cid); S.save(); end(); }); d.querySelector('[data-sus]').onclick = () => { if (c.x) delete c.x; else c.x = 1; S.save(); end(); }; }
    d.showModal(); setTimeout(() => (c || w.decks.length ? f.f : f.n).focus(), 60);
  }

  // ---------- المجموعة: بطاقاتها وإعداداتها ----------
  function deckDlg(wid, did) {
    const d = sheet('cardDeck', 'wide', HUE()); let q = '', lim = 40, changed = false;
    const st = c => { if (c.x) return 'موقوفة'; if (!c.s) return 'جديدة'; const s = C.read(c); if (s.q !== 2) return 'تتعلمها'; const n = s.du - C.dayNo(new Date()); return n <= 0 ? 'اليوم' : 'بعد ' + C.label({ days: n }); };
    const list = () => { const w = find(wid), k = q.toLowerCase(), L = w.cards.filter(c => c.d === did && (!k || (c.f + ' ' + c.b).toLowerCase().includes(k))); return (L.slice(0, lim).map(c => '<button type="button" data-e="' + esc(c.id) + '"' + (c.x ? ' class="off"' : '') + '><span' + dir(c.f) + '>' + esc(C.faces(c).q.map(x => x[0]).join('')) + '</span><span' + dir(c.b) + '>' + esc(c.z ? C.faces(c).a.filter(x => x[1]).map(x => x[0]).join('، ') : c.b) + '</span><small>' + st(c) + '</small></button>').join('') || '<p class="w-empty">' + (q ? 'ما لقيت بطاقة فيها «' + esc(q) + '»' : 'المجموعة فاضية') + '</p>') + (L.length > lim ? '<button type="button" class="more" data-more>اعرض أكثر (' + (L.length - lim) + ')</button>' : ''); };
    const draw = () => {
      const w = find(wid), dk = w && w.decks.find(x => x.id === did); if (!dk) return d.close(); const L = w.cards.filter(c => c.d === did), old = L.filter(c => c.s && C.read(c).q === 2 && C.read(c).iv >= 21).length, nw = L.filter(c => !c.s).length;
      d.innerHTML = '<form><header class="sheet-h"><h2 dir="auto">' + esc(dk.n) + '</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>' +
        '<p class="crd-sum">' + cn(L.length) + ' · ' + nw + ' جديدة · ' + (L.length - nw - old) + ' تثبت · ' + old + ' ثابتة</p><div class="crd-s"><i class="r" style="flex:' + old + '"></i><i class="l" style="flex:' + (L.length - nw - old) + '"></i><i class="n" style="flex:' + nw + '"></i></div>' +
        '<div class="crd-row"><input name="q" type="search" placeholder="دوّر في البطاقات" aria-label="دوّر في البطاقات" value="' + esc(q) + '"><button type="button" class="btn" data-add>' + I('plus') + 'بطاقة</button></div><div class="crd-b">' + list() + '</div>' +
        '<details class="crd-set"><summary>إعدادات المجموعة</summary><label>الاسم<input name="n" maxlength="60" value="' + esc(dk.n) + '"></label><div class="row"><label>بطاقات جديدة باليوم<input name="nw" data-num inputmode="numeric" value="' + (dk.nw == null ? 20 : dk.nw) + '"></label><label>أقصى مراجعة باليوم<input name="rv" data-num inputmode="numeric" value="' + (dk.rv == null ? 200 : dk.rv) + '"></label></div><div class="crd-nx"><button type="button" class="btn ghost" data-csv>نزّلها CSV</button><button type="button" class="btn ghost" data-zero>ابدأها من جديد</button><button type="button" class="btn ghost" data-rm>احذف المجموعة</button></div></details>' +
        '<footer class="sheet-f"><button class="btn" value="ok">تم</button></footer></form>';
      const f = d.querySelector('form'); f.onsubmit = e => { e.preventDefault(); d.close(); }; f.q.oninput = () => { q = f.q.value.trim(); lim = 40; d.querySelector('.crd-b').innerHTML = list(); };
      f.n.onchange = () => { const v = f.n.value.replace(/["'<>]/g, '').trim(); if (v) { dk.n = v; changed = true; d.querySelector('h2').textContent = v; } }; const num = (k, hi) => { f[k].onchange = () => { const v = Math.round(+f[k].value); dk[k] = Number.isFinite(v) && f[k].value.trim() ? Math.max(0, Math.min(hi, v)) : { nw: 20, rv: 200 }[k]; f[k].value = dk[k]; changed = true; }; }; num('nw', 999); num('rv', 9999);
      d.querySelector('[data-add]').onclick = () => editDlg(wid, null, did, draw);
      d.querySelector('[data-csv]').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + C.toCSV(find(wid).cards.filter(c => c.d === did))], { type: 'text/csv' })); a.download = dk.n.replace(/[\\/:*?|]/g, ' ') + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
      d.querySelector('[data-zero]').onclick = e => confirm2(e.currentTarget, 'تمسح تقدمك فيها؟', () => { find(wid).cards.forEach(c => { if (c.d === did) { delete c.s; delete c.x; } }); changed = true; draw(); });
      d.querySelector('[data-rm]').onclick = e => confirm2(e.currentTarget, 'تحذف ' + cn(L.length) + '؟', () => { const w = find(wid), keep = w.cards.filter(c => c.d === did), k = w.decks.find(x => x.id === did); w.cards = w.cards.filter(c => c.d !== did); w.decks = w.decks.filter(x => x.id !== did); S.save(); changed = false; d.close(); MW.util.toast('انحذفت المجموعة', () => { const w = find(wid); if (!w) return; w.decks.push(k); w.cards = w.cards.concat(keep); S.save(); redraw(); }); });
    };
    d.onkeydown = null; d.onclose = () => { if (changed) S.save(); redraw(); };
    d.onclick = e => { const b = e.target.closest('[data-e]'); if (b) return editDlg(wid, b.dataset.e, did, () => { const y = (d.querySelector('.crd-b') || {}).scrollTop, o = (d.querySelector('details') || {}).open; draw(); const z = d.querySelector('.crd-b'); if (z) { z.scrollTop = y; d.querySelector('details').open = o; } }); if (e.target.closest('[data-more]')) { lim += 100; d.querySelector('.crd-b').innerHTML = list(); } };
    draw(); d.showModal();
  }

  // ---------- الاستيراد ----------
  const GUIDE = '<details class="crd-set"><summary>كيف أطلعها من Anki؟</summary><ol><li>افتح Anki على الكمبيوتر، ومن File اختر Export.</li><li>في Export format اختر <b dir="ltr">Notes in Plain Text (.txt)</b>.</li><li>خل علامة الصح على <b dir="ltr">Include deck name</b>، واضغط Export.</li><li>ارفع الملف هنا. الصور والصوت ما تجي معه، النص بس.</li></ol></details>';
  function importDlg(wid, text, name) {
    const d = sheet('cardImp', 'wide', HUE()); let p = null, o = {};
    const top = t => '<form><header class="sheet-h"><h2>' + t + '</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>';
    const first = err => {
      d.innerHTML = top('استورد بطاقاتك') + (err ? '<p class="crd-note">' + err + '</p>' : '') + '<label class="crd-drop"><input type="file" accept=".csv,.tsv,.txt,.xlsx,text/csv,text/plain,text/tab-separated-values" class="crd-file"><span>' + I('upload') + '</span><b>اختر ملف CSV أو TXT أو إكسل</b><small>عمود للسؤال وعمود للجواب، أو ملف Anki زي ما هو</small></label><label>أو الصق البطاقات هنا، كل بطاقة في سطر<textarea name="t" rows="4" dir="auto" placeholder="apple, تفاحة&#10;book, كتاب"></textarea></label>' + GUIDE + '<footer class="sheet-f"><button class="btn" value="ok">كمّل</button></footer></form>';
      const f = d.querySelector('form'), inp = f.querySelector('input[type=file]'), dz = f.querySelector('.crd-drop'); inp.onchange = () => inp.files[0] && load(inp.files[0]);
      dz.ondragover = e => { e.preventDefault(); e.stopPropagation(); dz.classList.add('on'); }; dz.ondragleave = () => dz.classList.remove('on'); dz.ondrop = e => { e.preventDefault(); e.stopPropagation(); const x = e.dataTransfer.files[0]; if (x) load(x); };
      f.onsubmit = e => { e.preventDefault(); if (f.t.value.trim()) read(f.t.value, ''); else first('اختر ملف أو الصق بطاقاتك'); };
    };
    async function load(x) {
      try {
        if (/\.(apkg|colpkg)$/i.test(x.name)) return first('ملف ‎.apkg مضغوط بطريقة Anki الخاصة. طلّعه نص من Anki (الخطوات تحت) ويدخل على طول.'); if (x.size > 15e6) return first('الملف كبير مرة. قسّمه لأكثر من ملف.');
        if (/\.xlsx$/i.test(x.name)) { const r = await FileText.extract(x, () => { }); const q = t => '"' + String(t).replace(/"/g, '""') + '"'; return read((r.rows || []).filter(z => z.cells).map(z => { const a = []; z.cells.forEach((c, i) => { a[c.x != null && c.x < 60 ? c.x : i] = c.text; }); return [...a].map(t => q(t || '')).join('\t'); }).join('\n'), x.name); }
        read(await FileText.textOf(x), x.name);
      } catch (e) { console.error(e); first('ما قدرت أقرأ الملف. احفظه CSV UTF-8 وجرّب مرة ثانية.'); }
    }
    function read(t, nm) { p = C.parse(t); o = { map: Object.assign({}, p.map), both: false, deck: null, name: p.deck.replace(/^.*::/, '') || nm.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'بطاقاتي' }; const r = C.build(p, o); if (!r.cards.length) return first(p.cols < 2 ? 'لقيت عمود واحد بس. لازم لكل بطاقة سؤال وجواب بينهم فاصلة أو Tab.' : 'ما لقيت بطاقات كاملة (سؤال وجواب) في الملف.'); review(); }
    const colName = i => p.names && p.names[i] ? String(p.names[i]).trim() : 'العمود ' + (i + 1) + ': ' + C.plain((p.rows[0] || [])[i], p.html).t.slice(0, 24);
    function review() {
      const w = find(wid), r = C.build(p, o), dks = [...new Set(r.cards.map(c => c.deck).filter(Boolean))], byFile = dks.length > 0 && o.deck !== '+' && !w.decks.some(x => x.id === o.deck); if (o.deck == null) o.deck = dks.length ? '*' : (w.decks.find(x => x.n === o.name) || {}).id || '+';
      const sel = (k, t, none) => '<label>' + t + '<select name="' + k + '">' + (none ? '<option value="-1">بدون</option>' : '') + [...Array(p.cols)].map((_, i) => '<option value="' + i + '"' + (o.map[k] === i ? ' selected' : '') + '>' + esc(colName(i)) + '</option>').join('') + '</select></label>';
      const cz = r.cards.some(c => c.z), tell = [r.media ? 'الصور والأصوات (' + r.media + ') ما تجي مع ملف النص، ندخل الكلام بس.' : '', r.empty ? (r.empty === 1 ? 'سطر ناقص (بدون سؤال أو جواب) ما راح يدخل.' : r.empty + ' سطور ناقصة (بدون سؤال أو جواب) ما راح تدخل.') : ''].filter(Boolean).join(' ');
      d.innerHTML = top('لقيت ' + cn(r.cards.length)) + '<div class="crd-pv">' + r.cards.slice(0, 3).map(c => { const f = C.faces(c); return '<div><b' + dir(c.f) + '>' + html(f.q) + '</b><span' + dir(f.cloze ? c.f : c.b) + '>' + (f.cloze ? html(f.a.filter(x => x[1])) : html(f.a)) + '</span></div>'; }).join('') + '</div>' +
        (p.cols > 2 ? '<div class="row">' + sel('f', 'الوجه') + sel('b', 'الظهر', cz) + '</div>' : '') + '<label>وين أحطها؟<select name="deck">' + (dks.length ? '<option value="*"' + (o.deck === '*' ? ' selected' : '') + '>زي الملف: ' + esc(dks.length === 1 ? dks[0].replace(/::/g, ' › ') : dks.length + ' مجموعات') + '</option>' : '') + w.decks.map(x => '<option value="' + esc(x.id) + '"' + (o.deck === x.id ? ' selected' : '') + '>' + esc(x.n) + '</option>').join('') + '<option value="+"' + (o.deck === '+' ? ' selected' : '') + '>مجموعة جديدة</option></select></label>' +
        (o.deck === '+' ? '<label>اسم المجموعة<input name="name" maxlength="60" value="' + esc(o.name) + '"></label>' : '') + (cz ? '' : '<label class="chk"><input type="checkbox" name="both"' + (o.both ? ' checked' : '') + '> بطاقة ثانية بالعكس لكل وحدة</label>') + (p.cols === 2 && !cz ? '<button type="button" class="btn ghost sm" data-swap>اقلب السؤال والجواب</button>' : '') + (tell ? '<p class="crd-msg">' + tell + '</p>' : '') +
        '<footer class="sheet-f"><button type="button" class="btn ghost" data-back>ملف ثاني</button><button class="btn" value="ok">استورد ' + r.cards.length + '</button></footer></form>';
      const f = d.querySelector('form'); ['f', 'b'].forEach(k => { if (p.cols > 2) f[k].onchange = () => { o.map[k] = +f[k].value; review(); }; }); f.deck.onchange = () => { o.deck = f.deck.value; review(); }; if (f.name && f.name.tagName) f.name.oninput = () => { o.name = f.name.value; }; if (f.both) f.both.onchange = () => { o.both = f.both.checked; review(); };
      const sw = d.querySelector('[data-swap]'); if (sw) sw.onclick = () => { const a = o.map.f; o.map.f = o.map.b; o.map.b = a; review(); }; d.querySelector('[data-back]').onclick = () => first(); f.onsubmit = e => { e.preventDefault(); apply(r); };
    }
    function apply(r) {
      const w = find(wid), was = { decks: w.decks.map(x => x.id), ids: new Set(w.cards.map(c => c.id)), up: [] }, have = new Map(), into = {}; w.cards.forEach(c => have.set(c.d + '|' + C.key(c), c)); let add = 0, up = 0, same = 0, left = 0, n = w.cards.length, size = weigh(w);
      for (const c of r.cards) {
        const t = o.deck === '*' ? c.deck.replace(/::/g, ' › ') || o.name : '', dk = into[t] || (into[t] = o.deck === '*' ? newDeck(w, t) : o.deck === '+' ? newDeck(w, o.name) : w.decks.find(x => x.id === o.deck) || newDeck(w, o.name)), k = dk.id + '|' + C.key(c), h = have.get(k);
        if (h) { if (h.b === c.b && h.f === c.f) same++; else { was.up.push([h.id, h.f, h.b]); h.f = c.f; h.b = c.b; up++; } continue; }
        const z = c.f.length + c.b.length + 40; if (n >= MAXN || size + z > MAXC) { left++; continue; } const x = { id: 'c' + uid() + (n).toString(36), d: dk.id, f: c.f, b: c.b }; if (c.z) x.z = c.z; w.cards.push(x); have.set(k, x); n++; size += z; add++;
      }
      w.decks = w.decks.filter(x => was.decks.includes(x.id) || w.cards.some(c => c.d === x.id)); S.save(); d.close(); MW.open && MW.open(wid);
      const t = [add ? 'انضافت ' + cn(add) + ' ✓' : '', up ? 'تحدثت ' + cn(up) : '', same ? cn(same) + ' موجودة من قبل' : '', left ? cn(left) + ' ما كفت لها المساحة (الحد ' + MAXN + ')' : ''].filter(Boolean).join(' · ');
      setTimeout(() => MW.util.toast(t || 'ما تغير شي', add || up ? () => { const w = find(wid); if (!w) return; w.cards = w.cards.filter(c => was.ids.has(c.id)); was.up.forEach(([id, a, b]) => { const c = w.cards.find(x => x.id === id); if (c) { c.f = a; c.b = b; } }); w.decks = w.decks.filter(x => was.decks.includes(x.id)); S.save(); redraw(); } : null), 150);
    }
    d.onclick = d.onkeydown = null; d.onclose = redraw; if (text) read(text, name || ''); else first(); d.showModal();
  }

  // للمساعد وملفاته
  window.MWCards = {
    import: (text, name) => { const x = Put.need('cards'); S.save(); redraw(); importDlg(x.w.id, text, name); },
    start: () => { const w = Put.widget('cards'), hit = w && all(w).find(z => z[1].total); if (hit) study(w.id, hit[0].id); return !!hit; },
    left: () => { const w = Put.widget('cards'); return w ? { n: all(w).reduce((s, [, o]) => s + o.total, 0), all: (w.cards || []).length } : null; },
    add: (f, b, deck) => { const { w } = Put.need('cards'), dk = deck ? newDeck(w, deck) : w.decks[0] || newDeck(w, 'بطاقاتي'), id = 'c' + uid(); w.cards.push({ id, d: dk.id, f, b }); return { undo: () => { const w = Put.widget('cards'); if (w) w.cards = w.cards.filter(c => c.id !== id); }, where: dk.n, page: w.page || 'study' }; }
  };
})();
