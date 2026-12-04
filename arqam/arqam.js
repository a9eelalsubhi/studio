/* أرقام الاستوديو: تقرأ المجاميع بس. الرابط فيه المفتاح بعد # وما ينحفظ في سجلات الموقع. */
(function () {
  'use strict';
  const API = 'https://iorqgtgszskthfsmizxo.supabase.co/rest/v1/rpc/studio_numbers', APIKEY = 'sb_publishable_yZ_LEuSqMeaGrx6vIDwNDw_9G11enWg', LK = 'studio.numkey';
  const app = document.getElementById('app'), NAMES = window.NAMES;
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('en-US'), num = n => '<span class="num">' + (typeof n === 'string' ? n : fmt(n)) + '</span>';
  const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;
  const inKey = t => (String(t || '').match(/(?:^|[#&?]k=)([A-Za-z0-9_-]{20,100})$/) || [])[1] || null;
  let key = inKey(location.hash) || ls.get(LK), data = null, at = 0, err = '', busy = false, range = 30, metric = 'new', secT = 'use', all = false, pick = null, tbl = false;

  const DAY = 864e5, utc = s => Date.parse(s + 'T00:00:00Z'), iso = t => new Date(t).toISOString().slice(0, 10);
  const dname = (s, long) => new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', long ? { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(utc(s));
  const daysBack = n => Array.from({ length: n }, (_, i) => iso(utc(data.today) - (n - 1 - i) * DAY));
  const of = (d, k) => (data.map[d] || {})[k] || 0, sum = (k, ds) => ds.reduce((s, d) => s + of(d, k), 0);

  async function load() {
    if (busy || !key) return; busy = true; const b = document.querySelector('.upd'); b && b.classList.add('on');
    try {
      const r = await fetch(API, { method: 'POST', headers: { apikey: APIKEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_key: key }) });
      if (!r.ok) throw 0; const j = await r.json();
      if (!j) { key = null; ls.set(LK, null); busy = false; return gate('الرابط هذا مو صحيح. افتح رابطك الأصلي أو الصقه هنا.'); }
      j.map = {}; j.rows.forEach(([d, k, n]) => { (j.map[d] = j.map[d] || {})[k] = n; });
      data = j; at = Date.now(); err = '';
      ls.set(LK, key); ls.set('studio.nocount', '1'); // أجهزة صاحب الصفحة ما تنحسب
      if (!inKey(location.hash)) history.replaceState(null, '', '#k=' + key);
    } catch (e) { err = navigator.onLine === false ? 'ما فيه نت. الأرقام هذي من آخر تحديث.' : 'ما قدرنا نجيب الأرقام. اضغط «حدّث» وجرب مرة ثانية.'; }
    busy = false; draw();
  }

  function gate(msg) {
    app.innerHTML = '<div class="gate"><h1>أرقام الاستوديو</h1><p>' + esc(msg || 'هذي الصفحة خاصة. الصق رابطها الكامل هنا.') + '</p><form><input dir="ltr" aria-label="رابط الصفحة" autocomplete="off" autocapitalize="off"><button>افتح</button></form></div>';
    app.querySelector('form').onsubmit = e => { e.preventDefault(); const k = inKey(app.querySelector('input').value.trim()); if (!k) return gate('هذا مو الرابط الصحيح. لازم يكون كامل، وآخره ‎#k= وبعدها حروف.'); key = k; app.innerHTML = '<p class="wait">نجيب الأرقام…</p>'; load(); };
  }

  const SRC = { tiktok: 'تيك توك', instagram: 'إنستقرام', snapchat: 'سناب شات', x: 'إكس', youtube: 'يوتيوب', whatsapp: 'واتساب', telegram: 'تيليجرام', google: 'قوقل', other: 'مواقع ثانية', direct: 'رابط مباشر أو غير معروف' };
  const MET = { new: ['زوار جدد', 'زائر جديد'], site: ['مواقع جديدة', 'موقع جديد'], act: ['فتحوا مواقعهم', 'جهاز فتح موقعه'] };
  const seg = (act, items, cur, label) => '<div class="seg" role="group" aria-label="' + label + '">' + items.map(([v, n]) => '<button type="button" data-' + act + '="' + v + '" aria-pressed="' + (String(v) === String(cur)) + '">' + n + '</button>').join('') + '</div>';
  const nice = m => { if (m <= 2) return 2; const p = Math.pow(10, Math.floor(Math.log10(m))); return [1, 1.2, 1.6, 2, 3, 4, 6, 8, 10].map(x => Math.round(x * p)).find(x => x >= m && x % 2 === 0) || 10 * p; };

  function retention(k, age) {
    const ds = daysBack(90).filter(d => utc(data.today) - utc(d) >= age * DAY), s = sum('site', ds), r = Math.min(s, sum(k, ds));
    return { s, r, p: pct(r, s) };
  }
  const meter = (t, o, wait) => '<div class="meter"><div><b>' + t + '</b>' + (o.s ? num(o.p + '%') : '') + '</div>' + (o.s ? '<div class="bar"><i style="width:' + o.p + '%"></i></div><small>' + fmt(o.r) + ' من ' + fmt(o.s) + ' موقع</small>' : '<small>' + wait + '</small>') + '</div>';

  function readout() {
    const ds = daysBack(range), [, one] = MET[metric];
    return pick == null ? num(sum(metric, ds)) + '<small>المجموع في آخر ' + (range === 7 ? '7 أيام' : range + ' يوم') + '</small>' : num(of(ds[pick], metric)) + '<small>' + one + '، ' + (ds[pick] === data.today ? 'اليوم' : dname(ds[pick], true)) + '</small>';
  }
  function chart() {
    const ds = daysBack(range), v = ds.map(d => of(d, metric)), max = nice(Math.max(...v, 1));
    return '<section class="card wide"><div class="ch-h"><div class="read" id="read">' + readout() + '</div>' + seg('met', Object.keys(MET).map(k => [k, MET[k][0]]), metric, 'وش نعرض') + '</div>' +
      '<div class="plot"><div class="yax" aria-hidden="true"><span>' + fmt(max) + '</span><span>' + fmt(max / 2) + '</span><span>0</span></div><div class="cols" id="cols" tabindex="0" role="img" aria-label="' + MET[metric][0] + ' كل يوم. الأرقام في الجدول تحت.">' + v.map(n => '<span><i style="height:' + (n ? Math.max(1.5, n / max * 100) : 0) + '%"></i></span>').join('') + '</div>' +
      '<div class="xax" aria-hidden="true"><span>' + dname(ds[0]) + '</span><span>' + dname(ds[Math.floor(ds.length / 2)]) + '</span><span>اليوم</span></div></div>' +
      '<details' + (tbl ? ' open' : '') + '><summary>الأرقام يوم بيوم</summary><div class="scr"><table><thead><tr><th>اليوم</th><th>زوار جدد</th><th>مواقع</th><th>فتحوا</th></tr></thead><tbody>' + ds.slice().reverse().map(d => '<tr><td>' + dname(d) + '</td><td>' + fmt(of(d, 'new')) + '</td><td>' + fmt(of(d, 'site')) + '</td><td>' + fmt(of(d, 'act')) + '</td></tr>').join('') + '</tbody></table></div></details></section>';
  }
  function funnel(ds) {
    const n = sum('new', ds), L = [['دخلوا أول مرة', n], ['بدأوا يصممون', sum('site', ds)], ['وصلوا «موقعك جاهز»', sum('done', ds)], ['ثبّتوه كتطبيق', sum('inst', ds)]], top = Math.max(1, ...L.map(x => x[1]));
    return '<section class="card"><h2>وين يوقفون</h2><p class="sub">من أول دخول إلى تطبيق على جوالهم</p><ul class="rows">' + L.map(([t, v], i) => '<li><div class="l"><span>' + t + (i && n ? '<small dir="ltr">' + pct(v, n) + '%</small>' : '') + '</span>' + num(v) + '</div><div class="bar"><i style="width:' + (v / top * 100) + '%"></i></div></li>').join('') + '</ul></section>';
  }
  function sources(ds) {
    const L = Object.keys(SRC).map(k => [SRC[k], sum('src:' + k, ds), sum('mk:' + k, ds)]).filter(x => x[1] || x[2]).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
    return '<section class="card"><h2>من وين جوا</h2><p class="sub">ومن كل مكان، كم موقع انسوى</p>' + (L.length ? '<table><thead><tr><th>المكان</th><th>زوار</th><th>مواقع</th></tr></thead><tbody>' + L.map(x => '<tr><td>' + x[0] + '</td><td>' + num(x[1]) + '</td><td>' + num(x[2]) + '</td></tr>').join('') + '</tbody></table>' : '<p class="none">ما فيه زوار في هذي الفترة.</p>') + '</section>';
  }
  function devices(ds) {
    const L = [['آيفون وآيباد', 'ios', 'var(--acc)'], ['أندرويد', 'android', 'var(--c2)'], ['كمبيوتر', 'desktop', 'var(--c3)']].map(x => [x[0], sum('dev:' + x[1], ds), x[2]]), t = L.reduce((s, x) => s + x[1], 0);
    return '<section class="card wide"><h2>أجهزتهم</h2><p class="sub">أول جهاز دخلوا منه</p>' + (t ? '<div class="split" aria-hidden="true">' + L.filter(x => x[1]).map(x => '<i style="flex:' + x[1] + ';background:' + x[2] + '"></i>').join('') + '</div><ul class="leg">' + L.map(x => '<li><i style="background:' + x[2] + '"></i>' + x[0] + num(x[1]) + '<small>' + pct(x[1], t) + '%</small></li>').join('') + '</ul>' : '<p class="none">ما فيه زوار في هذي الفترة.</p>') + '</section>';
  }
  const SEC = { use: ['الأكثر استخداماً', 'كم موقع كتب أو ضغط داخل القسم'], pin: ['في الرئيسية', 'كم موقع حط القسم في رئيسته'], off: ['طفّوها', 'كم موقع طفّى القسم'], zero: ['ما أحد لمسها', 'أقسام ما استخدمها ولا ثبّتها أحد في هذي الفترة'] };
  // أقسام للعرض بس: ما فيها شي يتسجل، فما ينقال عنها «ما أحد لمسها»
  const SHOW = new Set(['next', 'day', 'hadith', 'lectures', 'qibla', 'dua', 'quote', 'weather', 'lifedays', 'streak', 'worldclock']);
  function secs(ds) {
    const c = (k, id) => sum(k + ':' + id, ds); let h;
    if (secT === 'zero') { const L = Object.keys(NAMES).filter(id => !SHOW.has(id) && !c('use', id) && !c('pin', id)); h = !sum('site', daysBack(90)) ? '<p class="none">تبان بعد ما تنسوى أول المواقع.</p>' : L.length ? '<ul class="chips">' + L.map(id => '<li>' + esc(NAMES[id]) + '</li>').join('') + '</ul>' : '<p class="none">كل الأقسام فيه من يستخدمها.</p>'; }
    else {
      const L = Object.keys(NAMES).map(id => [NAMES[id], c(secT, id)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), m = L.length ? L[0][1] : 1, cut = all ? L : L.slice(0, 12);
      h = L.length ? '<ul class="rows secs">' + cut.map(x => '<li><div class="l"><span>' + esc(x[0]) + '</span>' + num(x[1]) + '</div><div class="bar"><i style="width:' + x[1] / m * 100 + '%"></i></div></li>').join('') + '</ul>' + (L.length > 12 ? '<button type="button" class="more" data-all>' + (all ? 'اعرض أول 12 بس' : 'اعرض الكل (' + L.length + ')') + '</button>' : '') : '<p class="none">ما فيه شي للحين في هذي الفترة.</p>';
    }
    return '<section class="card wide"><h2>الأقسام</h2><p class="sub">' + SEC[secT][1] + '</p>' + seg('sec', Object.keys(SEC).map(k => [k, SEC[k][0]]), secT, 'ترتيب الأقسام') + h + '</section>';
  }

  function draw() {
    if (!data) { app.innerHTML = '<div class="gate"><h1>أرقام الاستوديو</h1><p>' + err + '</p><button type="button" class="more" data-up>حدّث</button></div>'; return; }
    const A = data.all, t = data.today, y = iso(utc(t) - DAY), ds = daysBack(range), mb = data.db / 1048576;
    const f = document.activeElement, sel = f && f.dataset ? Object.keys(f.dataset).map(k => '[data-' + k + '="' + f.dataset[k] + '"]')[0] || (f.id ? '#' + f.id : '') : '', sc = [...document.querySelectorAll('.card .seg')].map(x => x.scrollLeft), ss = (document.querySelector('.scr') || {}).scrollTop;
    const small = (n, k) => '<div><dt>' + n + '</dt><dd>' + num(of(t, k)) + '<small>أمس ' + fmt(of(y, k)) + '</small></dd></div>';
    app.innerHTML = '<header><h1>أرقام الاستوديو</h1><button type="button" class="upd" data-up aria-label="حدّث الأرقام"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.5h-4.5"/></svg><span id="ago"></span></button></header>' +
      (err ? '<p class="warn">' + err + '</p>' : '') + (mb > 400 ? '<p class="warn">مساحة السيرفر المجانية قربت تخلص: ' + Math.round(mb) + ' من 500 ميقا.</p>' : '') +
      '<div class="top"><section class="card big">' + num(A.site) + '<p>' + (data.since ? 'موقع انسوى من ' + dname(data.since, true) : 'ما فيه أرقام للحين. أول ما يدخل أحد تطلع هنا.') + '</p><dl>' + small('زوار جدد اليوم', 'new') + small('مواقع جديدة اليوم', 'site') + small('فتحوا مواقعهم اليوم', 'act') + '</dl></section>' +
      '<section class="card"><h2>يرجعون له؟</h2><p class="sub">أهم رقم: هل يستخدمونه، ولا جربوه ومشوا</p>' + meter('رجعوا في يوم ثاني', retention('r1', 1), 'يبان بكرة، بعد أول المواقع.') + meter('رجعوا بعد أسبوع', retention('r7', 7), 'يبان بعد أسبوع من أول موقع.') + '</section></div>' +
      '<div class="filt">' + seg('rng', [[7, '7 أيام'], [30, '30 يوم'], [90, '90 يوم']], range, 'الفترة') + '</div><div class="grid">' + chart() + funnel(ds) + sources(ds) + devices(ds) + secs(ds) + '</div>' +
      '<footer>الأرقام تقريبية: اللي يدخل من جهازين أو متصفحين ممكن ينحسب زائر مرتين، واللي طلب ما ينحسب ما يطلع هنا. أجهزتك اللي فتحت منها هذي الصفحة ما تنحسب. مساحة السيرفر المستخدمة ' + mb.toFixed(mb < 10 ? 1 : 0) + ' من 500 ميقا.</footer>';
    document.querySelectorAll('.card .seg').forEach((x, i) => { x.scrollLeft = sc[i] || 0; }); if (ss) document.querySelector('.scr').scrollTop = ss;
    const back = sel && document.querySelector(sel); if (back) back.focus({ preventScroll: true });
    mark(); ago();
  }
  function ago() { const e = document.getElementById('ago'); if (!e || !at) return; const m = Math.floor((Date.now() - at) / 6e4); e.textContent = m < 1 ? 'محدّثة الحين' : m === 1 ? 'قبل دقيقة' : m === 2 ? 'قبل دقيقتين' : 'قبل ' + m + (m < 11 ? ' دقايق' : ' دقيقة'); }
  function mark() { const c = document.getElementById('cols'); if (!c) return; c.classList.toggle('pick', pick != null); [...c.children].forEach((x, i) => x.classList.toggle('on', i === pick)); document.getElementById('read').innerHTML = readout(); }
  const hit = e => { const c = document.getElementById('cols'), r = c.getBoundingClientRect(); pick = Math.max(0, Math.min(range - 1, Math.floor((r.right - e.clientX) / r.width * range))); mark(); };

  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('up' in d) return load();
    if (d.rng) { range = +d.rng; pick = null; } else if (d.met) { metric = d.met; pick = null; } else if (d.sec) { secT = d.sec; all = false; } else if ('all' in d) all = !all; else return;
    draw();
  });
  app.addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS') tbl = e.target.open; }, true);
  app.addEventListener('pointermove', e => { if (e.target.closest('#cols')) hit(e); else if (pick != null && e.pointerType === 'mouse') { pick = null; mark(); } });
  app.addEventListener('pointerdown', e => { if (e.target.closest('#cols')) hit(e); else if (pick != null && !e.target.closest('button')) { pick = null; mark(); } });
  app.addEventListener('keydown', e => { if (e.target.id !== 'cols') return; const s = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (s) { e.preventDefault(); pick = pick == null ? range - 1 : Math.max(0, Math.min(range - 1, pick + s)); mark(); } else if (e.key === 'Escape') { pick = null; mark(); } });
  addEventListener('hashchange', () => { const k = inKey(location.hash); if (k && k !== key) { key = k; load(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - at > 3e4) load(); });
  setInterval(() => { ago(); if (!document.hidden && key && Date.now() - at > 6e4 && pick == null) load(); }, 15000);
  key ? load() : gate();
})();
