/* ============ أصيل · A9eel Studio ============
   الاستوديو يعدّل موقع الشخص نفسه مباشرة (نفس البيانات)، والمعاينة تتحدث فورًا.
   أدوات التصميم نفسها (app/js/designer.js) موجودة داخل موقعه في زر «تخصيص». */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const frame = $('#frame');
  let A = null, des = null; // نافذة موقع الشخص + المصمم
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2200); };

  // ---------- الواجهة: بطاقات طايرة تتبدل، وكل بطاقة لقطة حقيقية من التطبيق ----------
  const SHOTS = ['coast', 'sunset', 'paper', 'daysky'], box = $('#heroShow'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let heroI = 0;
  const shot = n => 'assets/shots/' + n + '-d.webp';
  box.innerHTML = SHOTS.slice(0, 3).map(n => '<div class="hs-card"><img src="' + shot(n) + '" width="1440" height="900" alt=""></div>').join('');
  function hero() {
    if (document.hidden || scrollY > innerHeight) return;
    heroI++;
    [...box.children].forEach((c, i) => {
      const im = new Image(); im.alt = ''; im.src = shot(SHOTS[(heroI + i) % SHOTS.length]); im.style.cssText = 'opacity:0;transition:opacity .7s';
      const put = () => { c.appendChild(im); void im.offsetWidth; im.style.opacity = 1; setTimeout(() => { while (c.children.length > 1) c.firstChild.remove(); }, 900); };
      setTimeout(() => im.decode().then(put, () => {}), i * 140);
    });
  }
  if (!still) setInterval(hero, 4800);

  // الأرقام من التطبيق نفسه، عشان ما تقدم
  function counts() {
    const n = { themes: A.Brand.PRESETS.length + A.Brand.PHOTOS.length, scenes: Object.keys(A.Brand.SCENES).length, fonts: A.Brand.FONTS.length, secs: des.total };
    Object.keys(n).forEach(x => { const el = $('[data-n="' + x + '"]'); if (el && n[x]) el.textContent = n[x]; });
  }

  // ---------- موقع لسا فاضي: نعرض الشكل على بيانات تجريبية في إطار ثاني ----------
  const sm = $('#sample');
  const empty = () => { const d = A.Store.data; return !d.events.length && !d.tasks.length && !(d.expenses || []).length; };
  const sw = () => { const w = sm.contentWindow; return w && w.Store && w.Store.sample && w.Brand ? w : null; };
  function paint() {
    const w = sw(); if (!w || sm.hidden) return; const c = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x)), d = w.Store.data;
    d.theme = Object.assign({}, c(A.Store.data.theme), { hidden: ['lec', 'exam'] }); d.brand = c(A.Store.data.brand); d.name = A.Store.data.name || ''; w.Store.save();
  }
  function sample() {
    const on = ['look', 'id'].includes(STEPS[step][0]) && empty();
    if (on && !sm.getAttribute('src')) { sm.onload = () => { const f = () => sw() ? paint() : setTimeout(f, 120); f(); }; sm.src = 'app/index.html?sample'; }
    sm.hidden = !on; frame.style.visibility = on ? 'hidden' : ''; $('#stage').classList.toggle('sample', on);
    $('#stageNote').textContent = on ? 'معاينة ببيانات تجريبية، موقعك يبدأ فاضي' : 'المعاينة المباشرة'; if (on) paint();
  }

  // ---------- الخطوات ----------
  const STEPS = [['secs', 'الأقسام'], ['look', 'الشكل'], ['id', 'هويتك'], ['go', 'موقعك']];
  // «الشكل»: الثيم والخلفية والخط في خطوة وحدة
  const LOOK = [['theme', 'الثيم'], ['bg', 'الخلفية'], ['font', 'الخط']]; let look = 'theme';
  const view = () => STEPS[step][0] === 'look' ? look : STEPS[step][0];
  const lookTabs = k => LOOK.some(x => x[0] === k) ? '<div class="look" role="tablist">' + LOOK.map(([v, n]) => '<button type="button" role="tab" data-look="' + v + '" class="' + (v === k ? 'on' : '') + '" aria-selected="' + (v === k) + '">' + n + '</button>').join('') + '</div>' : '';
  let step = 0; const seen = new Set([0]);
  function renderSteps() {
    $('#steps').innerHTML = STEPS.map(([k, n], i) => '<button type="button" role="tab" data-step="' + i + '" class="' + (i === step ? 'on' : '') + (seen.has(i) && i !== step ? ' done' : '') + '" aria-selected="' + (i === step) + '"><b>' + (seen.has(i) && i !== step ? '✓' : i + 1) + '</b>' + n + '</button>').join('');
  }
  // الترتيب الكامل: الأقسام ← الثيم ← الخلفية ← الخط ← هويتك ← موقعك
  const FLOW = STEPS.flatMap(([k, n]) => k === 'look' ? LOOK : [[k, n]]);
  const at = () => FLOW.findIndex(x => x[0] === view());
  const navBtns = () => '<div class="nav-btns">' + (at() > 0 ? '<button type="button" class="btn gh" data-go="-1">السابق</button>' : '<span></span>') + (at() < FLOW.length - 1 ? '<button type="button" class="btn pri" data-go="1">التالي: ' + FLOW[at() + 1][1] + '</button>' : '') + '</div>';
  function move(d) { const k = (FLOW[at() + d] || FLOW[at()])[0], l = LOOK.some(x => x[0] === k); if (l) look = k; go(STEPS.findIndex(x => x[0] === (l ? 'look' : k))); if (innerWidth <= 980) $('#build').scrollIntoView(); }
  // رئيسته فاضية؟ نعرض صفحة فيها أقسام عشان يشوف الشكل عليها
  function showHome() { try { const h = A.location.hash.match(/&k=[^&]*/), D = A.Store.data, full = Object.keys(D.pin || {}).some(A.MW.isPinned); A.location.hash = full ? '#/home' : '#/prod' + (h ? h[0] : ''); } catch (e) { } }
  function go(i) {
    step = Math.max(0, Math.min(STEPS.length - 1, i)); seen.add(step); renderSteps();
    des.render(view()); $('#panel').scrollTop = 0;
    if (STEPS[step][0] === 'go') { celebrate(); if (A.Pulse) A.Pulse.done(); }
    if (STEPS[step][0] !== 'secs') showHome();
    sample();
  }
  $('#steps').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) { look = 'theme'; go(+b.dataset.step); if (innerWidth <= 980) $('#build').scrollIntoView(); } });
  $('#panel').addEventListener('click', e => { const l = e.target.closest('[data-look]'); if (l) { look = l.dataset.look; des.render(look); return; } const g = e.target.closest('[data-go]'); if (g) move(+g.dataset.go); });

  // جوال / كمبيوتر (الأزرار برا الإطار عشان دايمًا تقدر ترجع)
  // الجوال: كبّر المعاينة ملء الشاشة وارجع
  const big = on => { $('#stage').classList.toggle('big', on); const b = $('#stageBig'); b.textContent = on ? 'ارجع للتصميم' : 'كبّر المعاينة'; b.setAttribute('aria-expanded', on); };
  $('#stageBig').onclick = () => big(!$('#stage').classList.contains('big')); addEventListener('keydown', e => { if (e.key === 'Escape') big(false); });
  matchMedia('(max-width: 760px)').addEventListener('change', e => { if (!e.matches) big(false); });
  $$('[data-dev]').forEach(b => b.onclick = () => { $$('[data-dev]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('#device').classList.toggle('phone', b.dataset.dev === 'phone'); });

  // ---------- احتفال ----------
  function celebrate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
    const x = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, cols = ['#ffd28a', '#ff8fc7', '#9d8bff', '#7be0a6', '#7fb8ff'];
    const ps = [...Array(140)].map(() => ({ x: W / 2 + (Math.random() - .5) * 200, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: 4 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6 }));
    let t = 0; (function f() { x.clearRect(0, 0, W, H); ps.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); }); if (++t < 150) requestAnimationFrame(f); else cv.remove(); })();
  }

  // ---------- البداية ----------
  function ready() {
    try { A = frame.contentWindow; } catch (e) { return; }
    if (!A || !A.Brand || !A.MW || !A.Store || !A.Sync || A.document.readyState === 'loading') return setTimeout(ready, 150);
    // نسخة قديمة من موقعه محفوظة في المتصفح؟ نحمّل الجديدة مرة وحدة
    if (!A.Brand.PHOTOS || !A.MW.get('pipeline')) { if (!ready.retried) { ready.retried = true; frame.src = 'app/index.html?u=' + Date.now(); } return; }
    if (des) des.setWin(A); else des = MadarDesigner.create({ win: A, root: $('#panel'), mode: 'studio', toast, header: lookTabs, footer: navBtns });
    des.seed();
    counts(); A.Store.onChange(paint); if (sm.getAttribute('src')) sm.contentWindow.location.reload();
    try { $('#devUrl').textContent = A.location.host + A.location.pathname.replace(/index\.html$/, ''); } catch (e) { }
    renderSteps(); des.render(view()); cntT();
  }
  // «لا تحسبني»
  const cnt = $('#cntBtn'), cntT = () => { if (A && A.Pulse) { cnt.hidden = false; cnt.textContent = A.Pulse.on ? 'لا تحسبني' : 'رجّعني للعدد'; } };
  cnt.onclick = () => { if (!A || !A.Pulse) return; toast(A.Pulse.toggle() ? 'رجعنا نحسبك ضمن العدد' : 'تم، ما عاد نحسبك'); cntT(); };
  frame.addEventListener('load', ready);
  setTimeout(ready, 600);
})();
