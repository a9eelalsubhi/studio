/* ============ «تخصيص» داخل الموقع: نفس أدوات الاستوديو في نافذة جانبية ============ */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const I = window.MWI;
  const TABS = [['secs', 'الأقسام', 'grid4'], ['theme', 'الثيم', 'brush'], ['bg', 'الخلفية', 'image'], ['font', 'الخط', 'type'], ['id', 'هويتي', 'users'], ['devices', 'جوالك', 'phone'], ['general', 'الإعدادات', 'sliders']];
  let dlg, body, des, cur = 'secs';

  function build() {
    dlg = document.createElement('dialog'); dlg.id = 'dzDlg'; dlg.className = 'dz-sheet'; dlg.setAttribute('aria-label', 'تخصيص موقعك');
    dlg.innerHTML = '<div class="dz-top"><b>تخصيص موقعك</b><button type="button" data-dzclose aria-label="إغلاق"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<nav class="dz-tabs" role="tablist">' + TABS.map(([k, n, ic]) => '<button type="button" role="tab" data-dztab="' + k + '">' + I(ic) + n + '</button>').join('') + '</nav><div class="dz-body" id="dzBody"></div>';
    document.body.appendChild(dlg);
    body = dlg.querySelector('#dzBody');
    des = MadarDesigner.create({
      win: window, root: body, mode: 'app', toast: MW.util.toast,
      onArrange: () => { dlg.close(); MW.setEditing && MW.setEditing(true); MW.util.toast('حرّك الأقسام بالأسهم، وغيّر أسماءها، واضغط «تم» لما تخلص'); }
    });
    dlg.addEventListener('click', e => {
      if (e.target === dlg) { dlg.close(); return; } // ضغطة برا النافذة
      if (e.target.closest('[data-dzclose]')) { dlg.close(); return; }
      const t = e.target.closest('[data-dztab]'); if (t) tab(t.dataset.dztab);
    });
  }
  function tab(k) {
    cur = k; des.render(k); body.scrollTop = 0;
    dlg.querySelectorAll('[data-dztab]').forEach(b => { const on = b.dataset.dztab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on) { const n = b.parentElement, a = b.getBoundingClientRect(), c = n.getBoundingClientRect(); if (a.left < c.left || a.right > c.right) n.scrollBy({ left: a.left - c.left - 20, behavior: 'smooth' }); } });
  }
  function open(k) {
    if (!dlg) build();
    if (window.MW && MW.setEditing && document.body.classList.contains('editing')) MW.setEditing(false);
    tab(k || cur);
    if (!dlg.open) dlg.showModal();
  }
  MW.openDesigner = open;

  // الأزرار فوق: «تخصيص» يفتح الأقسام، والترس يفتح الإعدادات
  const be = $('#btnEdit'); if (be) be.innerHTML = '<svg><use href="#i-edit"/></svg><span>تخصيص</span>';
  const bs = $('#btnSettings'); if (bs) bs.onclick = () => open('general');

  // تحديثات من جهاز ثاني والنافذة مفتوحة: نحدث اللي فيها (إلا لو يكتب)
  Store.onChange(() => { if (dlg && dlg.open && !body.contains(document.activeElement)) des.refresh(); });

  // زر «ثبّت» للأندرويد والكمبيوتر
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__bip = e; });

  // إخفاء حديث اليوم بضغطة
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-hide-hadith]')) return;
    const th = Store.data.theme || (Store.data.theme = {}); th.hidden = (th.hidden || []).filter(x => x !== 'hadith').concat('hadith'); Store.save();
    MW.util.toast('أخفيته. ترجعه من «تخصيص» ← أذكاري');
  });
})();
