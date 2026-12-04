/* ============ أصيل · A9eel Studio ============
   الاستوديو يعدّل موقع الشخص نفسه مباشرة (نفس البيانات)، والمعاينة تتحدث فوراً.
   أدوات التصميم نفسها (app/js/designer.js) موجودة داخل موقعه في زر «تخصيص». */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const frame = $('#frame');
  let A = null, des = null; // نافذة موقع الشخص + المصمم
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2200); };
  const mini = (p, rich, who) => MadarDesigner.mini(p, rich, who);

  // ---------- الواجهة: بطاقات طايرة تتبدل ----------
  const NAMES = ['سارة', 'فيصل', 'نورة', 'عبدالله', 'ريم', 'خالد', 'لمى', 'محمد', 'جود', 'تركي'];
  const HERO = [['photo-coast', 'sunset-pink', 'aurora-green'], ['galaxy-pink', 'photo-dunes', 'mesh-lagoon'], ['photo-lake', 'mesh-candy', 'rose-gold'], ['mono-red', 'photo-forest', 'paper-navy']];
  let heroI = 0;
  const presetById = id => { if (id.startsWith('photo-')) { const p = A.Brand.PHOTOS.find(x => 'photo-' + x.id === id); return p && { id, name: p.name, bg: 'photo', accent: p.accent, thumb: p.thumb }; } return A.Brand.PRESETS.find(p => p.id === id); };
  function hero() {
    const set = HERO[heroI % HERO.length].map(presetById).filter(Boolean);
    const box = $('#heroShow');
    if (!box.children.length) box.innerHTML = set.map(() => '<div class="hs-card"></div>').join('');
    [...box.children].forEach((c, i) => { c.style.opacity = 0; setTimeout(() => { c.innerHTML = mini(set[i], true, NAMES[(heroI * 3 + i) % NAMES.length]); c.style.opacity = 1; }, 250 + i * 120); c.style.transition = 'opacity .5s, transform .9s cubic-bezier(.16,1,.3,1)'; });
    heroI++;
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
  }
  $('#steps').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) { look = 'theme'; go(+b.dataset.step); } });
  $('#panel').addEventListener('click', e => { const l = e.target.closest('[data-look]'); if (l) { look = l.dataset.look; des.render(look); return; } const g = e.target.closest('[data-go]'); if (g) move(+g.dataset.go); });

  // جوال / كمبيوتر (الأزرار برا الإطار عشان دايماً تقدر ترجع)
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
  let started = false;
  function ready() {
    try { A = frame.contentWindow; } catch (e) { return; }
    if (!A || !A.Brand || !A.MW || !A.Store || !A.Sync) return setTimeout(ready, 150);
    // نسخة قديمة من موقعه محفوظة في المتصفح؟ نحمّل الجديدة مرة وحدة
    if (!A.Brand.PHOTOS || !A.MW.get('pipeline')) { if (!ready.retried) { ready.retried = true; frame.src = 'app/index.html?u=' + Date.now(); } return; }
    if (des) des.setWin(A); else des = MadarDesigner.create({ win: A, root: $('#panel'), mode: 'studio', toast, header: lookTabs, footer: navBtns });
    des.seed();
    if (!started) { started = true; hero(); setInterval(hero, 4200); }
    try { $('#devUrl').textContent = A.location.host + A.location.pathname.replace(/index\.html$/, ''); } catch (e) { }
    renderSteps(); des.render(view()); cntT();
  }
  // «لا تحسبني»
  const cnt = $('#cntBtn'), cntT = () => { if (A && A.Pulse) { cnt.hidden = false; cnt.textContent = A.Pulse.on ? 'لا تحسبني' : 'رجّعني للعدد'; } };
  cnt.onclick = () => { if (!A || !A.Pulse) return; toast(A.Pulse.toggle() ? 'رجعنا نحسبك ضمن العدد' : 'تم، ما عاد نحسبك'); cntT(); };
  frame.addEventListener('load', ready);
  setTimeout(ready, 600);
})();
