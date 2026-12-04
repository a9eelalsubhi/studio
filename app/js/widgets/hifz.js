/* ============ حفظي: الحفظ الجديد ومراجعته ============
   الحساب في engine/study/quran.js. نص الآيات ما نكتبه هنا: نفتحه من Quran.com.
   البيانات: w.su={سورة:آية} · w.rv={"سورة:صفحة":"مرحلة|موعد|تقييم"} · w.cur · w.dir · w.size · w.cap
             w.log={يوم:"آيات|صفحات جديدة|صفحات مراجعة"}                                        */
(function () {
  'use strict';
  const Q = window.Quran, S = window.Store, { esc, today, ymd, vibrate, dn } = MW.util, I = window.MWI, sheet = MW.util.sheet;
  const find = id => (S.data.widgets || []).find(w => w.id === id), day = k => Math.round(Date.UTC(...(k || today()).split('-').map((x, i) => i === 1 ? x - 1 : +x)) / 864e5);
  const r1 = n => Math.round(n * 10) / 10, ay = n => n === 1 ? 'آية' : n === 2 ? 'آيتين' : n + (n % 100 >= 3 && n % 100 <= 10 ? ' آيات' : ' آية'), pg = n => { n = r1(n); return n === .5 ? 'نص صفحة' : n === 1 ? 'صفحة' : n === 2 ? 'صفحتين' : n + (n >= 3 && n <= 10 && n % 1 === 0 ? ' صفحات' : ' صفحة'); };
  const log = (w, k) => String((w.log || {})[k || today()] || '0|0|0').split('|').map(Number), bump = (w, i, n, k) => { const L = w.log = w.log || {}, a = log(w, k); a[i] = Math.max(0, Math.round((a[i] + n) * 1000) / 1000); L[k || today()] = a.join('|'); };
  const rng = x => Q.NAMES[x.s - 1] + (x.from === 1 && x.to === Q.V[x.s - 1] ? '' : ' ' + (x.from === x.to ? x.from : x.from + ' - ' + x.to)), url = x => 'https://quran.com/' + x.s + '/' + (x.from === x.to ? x.from : x.from + '-' + x.to);
  const streak = w => { const d = new Date(), on = () => log(w, ymd(d)).some(Boolean); let n = 0; if (!on()) d.setDate(d.getDate() - 1); while (on() && n < 999) { n++; d.setDate(d.getDate() - 1); } return n; };
  const due = w => Q.due(w, day(), log(w)[2]);
  // على سرعته في آخر 30 يوم
  const eta = (w, have) => { let n = 0, f = 0; for (let i = 0; i < 30; i++) { const d = new Date(); d.setDate(d.getDate() - i); const a = log(w, ymd(d)); if (a[1]) { n += a[1]; f = i + 1; } } if (f < 7 || n < 1) return ''; const m = (604 - have) / (n / f) / 30.4; return m < 1.5 ? 'شهر تقريباً' : m < 12 ? Math.round(m) + (m < 10.5 ? ' شهور' : ' شهر') : (y => y <= 1.2 ? 'سنة' : y < 2.3 && y > 1.7 ? 'سنتين' : y + ' سنة')(r1(m / 12)); };

  MW.register('hifz', {
    cat: 'deen', name: 'حفظ القرآن', icon: 'book', hint: 'الجديد كل يوم، والمراجعة في وقتها', title: 'حفظي',
    init: w => { w.su = {}; w.rv = {}; w.log = {}; w.dir = 'up'; w.size = '5'; w.cap = 5; },
    today: w => { if (!w.on && !Q.count(w)) return []; const out = [], n = Q.fresh(w), d = due(w); if (d.list.length) out.push({ t: 'راجع حفظك', s: d.list.slice(0, 2).map(rng).join('، ') + (d.list.length > 2 ? ' وغيرها' : ''), act: 'go', lbl: 'افتح المراجعة' }); if (n && !log(w)[0]) out.push({ t: 'احفظ ' + rng(n), s: ay(n.to - n.from + 1), act: 'done', lbl: 'حفظتها' }); return out; },
    render: w => {
      w.su = w.su || {}; w.rv = w.rv || {}; const have = Q.pages(w), n = Q.fresh(w), d = due(w), L = log(w), st = streak(w), J = Q.juz(w), full = J.filter(x => x > .999).length;
      if (!w.on && !have) return { meta: '', html: MW.util.empty('احفظ وراجع بترتيب', 'كل يوم مقطع جديد، ونرجّع لك اللي حفظته قبل ما تنساه') + '<div class="w-row"><button type="button" class="wb pri" data-a="begin">' + I('book') + 'ابدأ الحفظ</button><button type="button" class="wb" data-a="known">وش حافظ من قبل؟</button></div>' };
      const e = n ? eta(w, have) : '';
      return {
        meta: st > 1 ? I('flame') + dn(st) + ' ورا بعض' : full ? full + ' من 30 جزء' : '',
        html: (n ? '<div class="hfz-n"><div><small>' + (L[0] ? 'حفظت اليوم ' + ay(L[0]) + ' · اللي بعدها' : 'حفظ اليوم') + '</small><b>' + esc(rng(n)) + '</b><span>' + ay(n.to - n.from + 1) + ' · صفحة ' + n.p + '</span></div><div class="hfz-b"><a class="wb" href="' + url(n) + '" target="_blank" rel="noopener">' + I('book') + 'اقرأها واسمعها</a><button type="button" class="wb' + (L[0] ? '' : ' pri') + '" data-a="done">' + I('check') + 'حفظتها</button></div></div>' : '<div class="w-big">ختمت حفظ القرآن 🤍</div><div class="w-sub">ثبّته بالمراجعة كل يوم</div>') +
          '<div class="hfz-r"><h3>مراجعة اليوم<small>' + (d.list.length ? (d.more ? 'والباقي بكرة' : '') : L[2] ? 'راجعت ' + pg(L[2]) : '') + '</small></h3>' +
          (d.list.map(x => '<div class="hfz-i"><a href="' + url(x) + '" target="_blank" rel="noopener">' + esc(rng(x)) + '</a><div>' + [[1, 'ضعيف'], [2, 'متردد'], [3, 'ثابت']].map(([q, t]) => '<button type="button" class="q' + q + '" data-a="rate" data-q="' + q + '" data-k="' + esc(x.ks.join(',')) + '" aria-label="' + esc(rng(x)) + ': ' + t + '">' + t + '</button>').join('') + '</div></div>').join('') || '<p class="w-sub">' + (have ? L[2] ? 'خلصت مراجعة اليوم 🤍' : 'ما عليك مراجعة اليوم' : 'اللي تحفظه اليوم تراجعه بكرة') + '</p>') + '</div>' +
          '<div class="wd-j hfz-j" aria-label="حفظك في الأجزاء الثلاثين">' + J.map((f, i) => '<i class="' + (f > .999 ? 'ok' : f > 0 ? 'cur' : '') + '" style="--f:' + Math.round(f * 100) + '%" title="الجزء ' + (i + 1) + ': ' + Math.round(f * 100) + '%">' + (i + 1) + '</i>').join('') + '</div>' +
          '<div class="w-sub">حافظ ' + pg(have) + ' من 604' + (e ? ' · على هالسرعة تختم بعد ' + e : '') + '</div>' +
          '<div class="w-row"><button type="button" class="wb" data-a="known">' + I('layers') + 'محفوظي</button><button type="button" class="wb" data-a="set">' + I('sliders') + 'خطتي</button></div><div class="w-src">المصدر: Quran.com · صفحات مصحف المدينة</div>'
      };
    },
    act: {
      begin: w => { w.on = 1; setTimeout(() => setDlg(w.id), 0); },
      known: w => { knownDlg(w.id); return false; },
      set: w => { setDlg(w.id); return false; },
      go: w => { MW.open(w.id); return false; },
      done: w => {
        const n = Q.fresh(w); if (!n) return false; const was = snap(w), c0 = Q.pages(w), J0 = Q.juz(w); w.on = 1; w.cur = n.s; Q.setTo(w, n.s, n.to, day()); bump(w, 0, n.to - n.from + 1); bump(w, 1, Q.pages(w) - c0); vibrate(20);
        const j = Q.juz(w).findIndex((x, i) => x > .999 && J0[i] <= .999), id = w.id; setTimeout(() => MW.util.toast(j >= 0 ? 'ما شاء الله، كمّلت الجزء ' + (j + 1) + ' 🤍' : n.to === Q.V[n.s - 1] ? 'كمّلت سورة ' + Q.NAMES[n.s - 1] + ' 🤍' : 'ثبتك الله، نراجعها بكرة', () => back(id, was)), 0);
      },
      rate: (w, el) => { const ks = el.dataset.k.split(','), q = +el.dataset.q, was = snap(w), id = w.id, z = Q.size(w, ks); Q.rate(w, ks, q, day()); bump(w, 2, z); vibrate(12); const g = Q.get(w.rv[ks[0]]).due - day(); setTimeout(() => MW.util.toast((q === 3 ? 'ثابت' : q === 2 ? 'متردد' : 'ضعيف') + '، ترجع لك ' + (g === 1 ? 'بكرة' : 'بعد ' + dn(g)), () => back(id, was)), 0); }
    }
  });
  const snap = w => JSON.stringify([w.su, w.rv, w.log, w.cur || 0]), back = (id, t) => { const w = find(id); if (!w) return; const [a, b, c, d] = JSON.parse(t); w.su = a; w.rv = b; w.log = c || {}; if (d) w.cur = d; else delete w.cur; S.save(); MW.refresh(); };
  const HUE = () => (MW.get('hifz') || {}).hue, HEAD = t => '<header class="sheet-h"><h2>' + t + '</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>';

  function setDlg(wid) {
    const d = sheet('hifzSet', '', HUE()), w = find(wid), n = Q.fresh(w) || { s: 114 }, o = (L, v) => L.map(([k, t]) => '<option value="' + k + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + t + '</option>').join('');
    d.innerHTML = '<form>' + HEAD('خطة الحفظ') + '<label>تحفظ الحين من سورة<select name="s">' + o(Q.NAMES.map((x, i) => [i + 1, (i + 1) + '. ' + x + ((w.su[i + 1] || 0) >= Q.V[i] ? ' (حافظها)' : '')]), n.s) + '</select></label><label>وبعدها<select name="dir">' + o([['up', 'من الناس إلى البقرة'], ['down', 'من البقرة إلى الناس']], w.dir) + '</select></label><div class="row"><label>كل يوم أحفظ<select name="size">' + o([['3', '3 آيات'], ['5', '5 آيات'], ['10', '10 آيات'], ['h', 'نص صفحة'], ['p', 'صفحة']], w.size) + '</select></label><label>وأراجع بالكثير<select name="cap">' + o([[2, 'صفحتين'], [5, '5 صفحات'], [10, '10 صفحات'], [20, 'جزء'], [40, 'جزئين']], w.cap) + '</select></label></div><p class="crd-msg">اللي تحفظه ترجع له بكرة، وإذا كان ثابت تتباعد مراجعته لين تصير مرة في الشهر.</p><footer class="sheet-f"><button class="btn" value="save">احفظ الخطة</button></footer></form>';
    const f = d.querySelector('form'); f.onsubmit = e => { e.preventDefault(); const w = find(wid); if (!w) return d.close(); w.on = 1; if (+f.s.value !== n.s || w.cur) w.cur = +f.s.value; w.dir = f.dir.value; w.size = f.size.value; w.cap = +f.cap.value; S.save(); d.close(); MW.refresh(); }; d.onclose = d.onclick = null; d.showModal();
  }

  function knownDlg(wid) {
    const d = sheet('hifzKnow', 'wide', HUE()), w0 = find(wid), st = Object.assign({}, w0.su), inJ = j => { const a = Q.J[j], b = (Q.J[j + 1] || Q.TOTAL + 1) - 1, L = []; for (let s = 1; s <= 114; s++) if (Q.abs(s, 1) <= b && Q.abs(s, Q.V[s - 1]) >= a) L.push(s); return L; };
    const to = (s, j) => Math.min(Q.V[s - 1], (Q.J[j + 1] || Q.TOTAL + 1) - Q.abs(s, 1)), has = j => inJ(j).every(s => (st[s] || 0) >= to(s, j));
    d.innerHTML = '<form>' + HEAD('وش حافظ؟') + '<p class="crd-msg">علّم على السور أو الأجزاء اللي تحفظها، ونوزّع مراجعتها على الأيام الجاية.</p><div class="hfz-js" role="group" aria-label="الأجزاء"></div><input type="search" name="q" placeholder="دوّر سورة" aria-label="دوّر سورة"><div class="hfz-l"></div><footer class="sheet-f"><span class="muted" role="status"></span><button class="btn" value="save">احفظ</button></footer></form>';
    const f = d.querySelector('form'), L = d.querySelector('.hfz-l'), tell = () => { d.querySelector('.sheet-f .muted').textContent = 'حافظ ' + pg(Q.pages({ su: st })); d.querySelector('.hfz-js').innerHTML = [...Array(30)].map((_, j) => '<button type="button" data-j="' + j + '" class="' + (has(j) ? 'on' : '') + '" aria-pressed="' + has(j) + '" aria-label="الجزء ' + (j + 1) + '">' + (j + 1) + '</button>').join(''); };
    const list = () => { const k = f.q.value.trim().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه'); L.innerHTML = Q.NAMES.map((n, i) => [n, i + 1]).filter(([n]) => !k || n.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').includes(k)).map(([n, s]) => { const a = st[s] || 0, v = Q.V[s - 1]; return '<div class="' + (a >= v ? 'on' : a ? 'half' : '') + '" data-s="' + s + '"><label><input type="checkbox"' + (a >= v ? ' checked' : '') + '> <span>' + s + '. ' + n + '</span></label><span class="hfz-a">إلى آية<input data-num inputmode="numeric" value="' + (a || '') + '" placeholder="0" aria-label="' + n + ': حافظ إلى آية"><small>من ' + v + '</small></span></div>'; }).join('') || '<p class="w-empty">ما لقيت سورة بهالاسم</p>'; };
    f.q.oninput = list; f.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } };
    L.onchange = e => { const r = e.target.closest('[data-s]'), s = +r.dataset.s, v = Q.V[s - 1], a = e.target.type === 'checkbox' ? (e.target.checked ? v : 0) : Math.max(0, Math.min(v, Math.round(+e.target.value) || 0)); if (a) st[s] = a; else delete st[s]; r.className = a >= v ? 'on' : a ? 'half' : ''; r.querySelector('[type=checkbox]').checked = a >= v; r.querySelector('[data-num]').value = a || ''; tell(); };
    d.onclick = e => { const b = e.target.closest('[data-j]'); if (!b) return; const j = +b.dataset.j, on = has(j); inJ(j).forEach(s => { const t = to(s, j); if (on) { const k = Math.max(0, Q.J[j] - Q.abs(s, 1)); if (k) st[s] = k; else delete st[s]; } else st[s] = Math.max(st[s] || 0, t); }); tell(); list(); const x = d.querySelector('[data-j="' + j + '"]'); if (x) x.focus({ preventScroll: true }); };
    f.onsubmit = e => {
      e.preventDefault(); const w = find(wid); if (!w) return d.close(); const was = snap(w), T = day(), add = []; let i = 0; for (let s = 1; s <= 114; s++) if ((st[s] || 0) !== (w.su[s] || 0)) add.push(s);
      // نوزع المراجعة: كل يوم على قد حده
      const per = Math.max(2, +w.cap || 5); add.forEach(s => Q.setTo(w, s, st[s] || 0, T, { known: true, off: () => Math.min(59, Math.floor(i++ / per)) })); if (Q.count(w)) w.on = 1; S.save(); d.close(); MW.refresh(); if (add.length) setTimeout(() => MW.util.toast('انحفظ ✓ وزّعنا المراجعة على الأيام الجاية', () => back(wid, was)), 100);
    };
    d.onclose = null; list(); tell(); d.showModal();
  }

  // للمساعد: «حفظت سورة الملك» · «حفظت النبأ من 1 إلى 10»
  window.MWHifz = {
    set: (s, a) => { const { w } = Put.need('hifz'), was = snap(w), c = w.su[s] || 0, p = Q.pages(w); if (a <= c) return { old: true, page: w.page || 'deen' }; w.on = 1; w.cur = s; Q.setTo(w, s, a, day()); bump(w, 0, a - c); bump(w, 1, Q.pages(w) - p); return { gap: a - c, page: w.page || 'deen', undo: () => back(w.id, was) }; },
    left: () => { const w = Put.widget('hifz'); if (!w) return null; const d = due(w), n = Q.fresh(w); return { list: d.list.map(rng), more: d.more, next: n && rng(n), did: log(w)[0], have: Q.pages(w), page: w.page || 'deen', txt: pg(Q.pages(w)) }; }
  };
})();
