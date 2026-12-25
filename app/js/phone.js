/* الجوال: طي القوائم الطويلة، اختصارات أقسام الصفحة، الكيبورد، وسحب النوافذ للإقفال */
(() => {
  const mq = matchMedia('(max-width: 760px)'), root = document.documentElement, $$ = (s, r = document) => [...r.querySelectorAll(s)], $ = (s, r = document) => r.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const top = document.createElement('div'); top.className = 'ph-top'; document.body.appendChild(top);
  const safeT = () => top.offsetHeight;

  // ---------- القوائم ----------
  const LISTS = '.w-list, .crd-l, .tasklist, .notes, .ide, #agenda', KEEP = 6, open = new Set();
  function fold() {
    $$('[data-blk]').forEach(b => $$(LISTS, b).forEach((l, i) => {
      const key = b.dataset.blk + ':' + i, items = [...l.children].filter(x => !x.classList.contains('ph-all')), many = mq.matches && items.length > KEEP + 1, all = open.has(key);
      items.forEach((x, n) => { const h = many && !all && n >= KEEP; if (x.classList.contains('ph-x') !== h) x.classList.toggle('ph-x', h); });
      let bt = l.nextElementSibling; if (!bt || !bt.classList.contains('ph-all')) bt = null;
      if (!many) { if (bt) bt.remove(); return; }
      if (!bt) { bt = document.createElement('button'); bt.type = 'button'; bt.className = 'ph-all'; l.after(bt); }
      const tx = all ? 'عرض أقل' : 'عرض الكل (' + items.length + ')';
      if (bt.textContent !== tx) { bt.textContent = tx; bt.setAttribute('aria-expanded', all); }
      bt.dataset.k = key;
    }));
  }
  const openList = key => { open.add(key); fold(); };

  // ---------- اختصارات الصفحة ----------
  const nameOf = b => (window.MW && MW.blkName && MW.blkName(b.dataset.blk)) || (($('h2, h3', b) || {}).textContent || '').trim();
  const tops = () => { const p = $('.pg:not([hidden])'); return p ? $$('.pg-grid > [data-blk]', p).filter(b => b.offsetHeight).map(b => [b, b.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]) : []; };
  function jump() {
    const p = $('.pg:not([hidden])'); if (!p) return;
    const L = mq.matches ? tops().map(x => x[0]) : []; let j = $('.ph-jump', p);
    if (L.length < 4) { if (j) j.remove(); return; }
    if (!j) { j = document.createElement('div'); j.className = 'ph-jump'; j.setAttribute('role', 'group'); j.setAttribute('aria-label', 'أقسام الصفحة'); $('.pg-h', p).after(j); }
    const sig = L.map(b => b.dataset.blk + nameOf(b)).join('|');
    if (j.dataset.sig !== sig) { j.dataset.sig = sig; j.replaceChildren(...L.map(b => { const x = document.createElement('button'); x.type = 'button'; x.dataset.to = b.dataset.blk; x.textContent = nameOf(b); return x; })); }
    spy();
  }
  let hold = 0;
  function spy() {
    root.classList.toggle('ph-sc', scrollY > 24);
    const j = $('.pg:not([hidden]) .ph-jump'); if (!j) return;
    const st = safeT(), stuck = scrollY > 30 && j.getBoundingClientRect().top <= st + 1; j.classList.toggle('stuck', stuck);
    if (Date.now() < hold) return;
    const T = tops(), lim = st + 130, end = innerHeight + scrollY >= root.scrollHeight - 4;
    const cur = !stuck ? null : end ? T[T.length - 1] : T.filter(x => x[1] <= lim).pop();
    mark(j, cur && cur[0].dataset.blk);
  }
  function mark(j, id) {
    $$('button', j).forEach(b => { const on = b.dataset.to === id; if (b.classList.contains('on') === on) return; b.classList.toggle('on', on);
      if (on) { const r = b.getBoundingClientRect(); j.scrollBy({ left: r.left + r.width / 2 - innerWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } });
  }
  addEventListener('scroll', () => requestAnimationFrame(spy), { passive: true });

  // ---------- اللمس ----------
  const up = () => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  document.addEventListener('click', e => {
    const all = e.target.closest('.ph-all'); if (all) { const k = all.dataset.k, was = open.has(k); was ? open.delete(k) : open.add(k); fold(); if (was) { const b = all.closest('[data-blk]'); if (b.getBoundingClientRect().top < safeT()) scrollBy(0, b.getBoundingClientRect().top - safeT() - 60); } return; }
    const to = e.target.closest('.ph-jump [data-to]');
    if (to) { const b = $('.pg:not([hidden]) [data-blk="' + to.dataset.to + '"]'), j = to.parentElement; hold = Date.now() + 700; mark(j, to.dataset.to); if (b) scrollTo({ top: scrollY + b.getBoundingClientRect().top - safeT() - 60, behavior: calm.matches ? 'auto' : 'smooth' }); setTimeout(spy, 760); return; }
    // نفس التبويب مرة ثانية = ارجع فوق
    const tab = e.target.closest('#lgNav .lg-i.on'); if (tab && scrollY > 4 && !e.defaultPrevented) { e.preventDefault(); up(); }
  });
  // بدأ الأذكار: نرفع الكرت فوق عشان النص والعداد يبانون سوا
  // (نحفظ الكرت من أول اللمسة: وقت الضغطة يكون انرسم من جديد والزر القديم انشال)
  let pb = null, had = false; document.addEventListener('pointerdown', e => { pb = e.target.closest('[data-blk]'); had = !!(pb && $('.az-b', pb)); }, true);
  document.addEventListener('click', () => { const b = pb; if (!mq.matches || !b || had) return; const go = n => setTimeout(() => { if (!$('.az-b', b)) { if (n < 6) go(n + 1); return; } scrollTo({ top: scrollY + b.getBoundingClientRect().top - safeT() - 60, behavior: calm.matches ? 'auto' : 'smooth' }); }, 60); go(0); });
  // مهمة أو سطر جديد: افتح القائمة عشان يبان اللي أضفته
  document.addEventListener('submit', e => { const b = e.target.closest('[data-blk]'); if (!b || !mq.matches) return; const n = $$(LISTS, b).map(l => l.children.length); setTimeout(() => $$(LISTS, b).forEach((l, i) => { if (l.children.length > n[i]) openList(b.dataset.blk + ':' + i); }), 60); }, true);

  // ---------- الكيبورد ----------
  const vv = window.visualViewport;
  function kb() {
    if (!vv || !mq.matches) return;
    const h = vv.height * vv.scale, on = innerHeight - h > 120;
    root.classList.toggle('ph-kb', on);
    if (on) { root.style.setProperty('--vvh', Math.round(h) + 'px'); root.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - h - vv.offsetTop)) + 'px'); }
    else { root.style.removeProperty('--vvh'); root.style.removeProperty('--kb'); }
  }
  if (vv) { vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }

  // ---------- النوافذ: اسحبها لتحت وتقفل ----------
  let g = null;
  document.addEventListener('touchstart', e => { if (!mq.matches || e.touches.length > 1 || e.target.closest('button, input, select, a')) return; const h = e.target.closest('.sheet-h, .dz-top'), d = h && h.closest('dialog'); if (d) g = { d, y: e.touches[0].clientY, dy: 0 }; }, { passive: true });
  document.addEventListener('touchmove', e => { if (!g) return; g.dy = Math.max(0, e.touches[0].clientY - g.y); g.d.style.transition = 'none'; g.d.style.transform = 'translateY(' + g.dy + 'px)'; }, { passive: true });
  const drop = () => { if (!g) return; const { d, dy } = g; g = null; d.style.transition = calm.matches ? 'none' : 'transform .2s cubic-bezier(.22, 1, .36, 1)';
    const clear = () => { d.style.transform = d.style.transition = ''; };
    if (dy < 90) { d.style.transform = ''; setTimeout(clear, 220); return; }
    d.style.transform = 'translateY(100%)'; setTimeout(() => { const x = $('[aria-label="إغلاق"]', d); x ? x.click() : d.close(); clear(); }, calm.matches ? 0 : 180); };
  document.addEventListener('touchend', drop); document.addEventListener('touchcancel', drop);

  // خلفية المحادثة: ضغطة برا تقفلها بس، وما توصل للي وراها
  const rp = $('#replies'); if (rp) { const bd = document.createElement('div'); bd.className = 'rp-bd'; rp.after(bd); bd.addEventListener('click', e => { e.stopPropagation(); rp.hidden = true; const c = $('#cmd'); if (c) c.blur(); }); }

  // ---------- نتابع أي رسم جديد ----------
  let q = 0; const run = () => { q = 0; fold(); jump(); };
  const later = () => { if (!q) q = requestAnimationFrame(run); };
  new MutationObserver(later).observe($('.page'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  mq.addEventListener('change', later); addEventListener('hashchange', later); later();
})();
