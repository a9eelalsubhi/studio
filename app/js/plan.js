/* ============ التجربة والدفع: 7 أيام مجاناً، وبعدها 5 ريال مرة وحدة والموقع لك للأبد ============
   - السيرفر هو اللي يعرف وين وصلت (studio_status)، عشان مسح بيانات المتصفح ما يرجّع التجربة من أولها.
   - الدفع في صفحة ميسّر بنافذة ثانية، ولما ترجع نسأل السيرفر: هو يتأكد من ميسّر نفسه قبل ما يعتمده.
   - لو خلصت التجربة: بياناتك ما تنحذف أبداً، وتقدر تنزّل نسخة منها. التعديل يرجع أول ما تدفع.
   - المواقع اللي انسوت قبل تشغيل الدفع مجانية للأبد، وما يطلع لها شي من هذا. */
(function (root) {
  'use strict';
  if (root.top !== root) return; // معاينة المصمّم ما تطلع فيها
  const SB = 'https://iorqgtgszskthfsmizxo.supabase.co', APIKEY = 'sb_publishable_yZ_LEuSqMeaGrx6vIDwNDw_9G11enWg';
  const PEND = 'studio.payPending', SEEN = 'studio.payNag';
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } }, del: k => { try { localStorage.removeItem(k); } catch (e) { } } };
  let st = null, busy = false, lastAsk = 0;

  async function call(path, body) {
    const r = await fetch(SB + path, { method: 'POST', headers: { apikey: APIKEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || j.message || ('http ' + r.status)); e.code = j.error; throw e; }
    return j;
  }
  const code = () => root.Sync && root.Sync.code;
  const days = t => Math.max(0, Math.ceil((Date.parse(t) - Date.now()) / 864e5));

  // ---------- الشكل ----------
  const css = `
  .pl-chip{position:fixed;z-index:60;top:calc(env(safe-area-inset-top,0px) + 10px);left:12px;display:flex;align-items:center;gap:8px;padding:7px 14px 8px;border-radius:999px;
    border:1px solid rgba(255,210,138,.45);background:rgba(20,16,40,.72);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#fff;font-family:inherit;font-weight:700;font-size:13px;line-height:1.2;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.25)}
  .pl-chip b{color:#ffd28a}
  .pl-chip.soon{border-color:#ff9b45;background:rgba(70,30,10,.8)}
  .pl-cover{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(6,5,18,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
  .pl-card{width:min(420px,100%);border-radius:28px;padding:28px 24px 22px;text-align:center;color:#fff;font-family:inherit;
    background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.05));border:1px solid rgba(255,255,255,.18);box-shadow:0 30px 80px rgba(0,0,0,.5);background-color:#17132e}
  .pl-card h3{font-size:24px;font-weight:800;margin:6px 0 10px}
  .pl-card p{font-size:15px;line-height:1.75;opacity:.85;margin:0 0 6px}
  .pl-price{display:inline-flex;align-items:baseline;gap:6px;margin:14px 0 4px;font-weight:800}
  .pl-price b{font-size:54px;line-height:1;color:#ffd28a;font-variant-numeric:tabular-nums}
  .pl-price span{font-size:18px}
  .pl-note{font-size:13px;opacity:.7}
  .pl-ok{display:block;width:100%;margin-top:18px;padding:15px;border:0;border-radius:16px;background:linear-gradient(180deg,#ffb067,#f07a1e);color:#1b0f04;font-family:inherit;font-weight:800;font-size:18px;line-height:1;cursor:pointer}
  .pl-ok[disabled]{opacity:.6;cursor:wait}
  .pl-sub{display:flex;justify-content:center;gap:18px;margin-top:14px;flex-wrap:wrap}
  .pl-sub button,.pl-sub a{border:0;background:none;color:rgba(255,255,255,.75);font-family:inherit;font-weight:600;font-size:14px;line-height:1.4;cursor:pointer;text-decoration:underline;text-underline-offset:4px}
  .pl-msg{min-height:20px;margin-top:10px;font-size:13.5px;color:#ffd28a}
  .pl-ico{font-size:40px;line-height:1}
  @media (prefers-reduced-motion:no-preference){.pl-card{animation:plIn .35s cubic-bezier(.16,1,.3,1)}@keyframes plIn{from{transform:translateY(16px) scale(.97);opacity:0}}}`;
  function style() { if (document.getElementById('plCss')) return; const s = document.createElement('style'); s.id = 'plCss'; s.textContent = css; document.head.appendChild(s); }
  const el = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };

  function chip() {
    let c = document.getElementById('plChip');
    if (!st || st.state !== 'trial') { if (c) c.remove(); return; }
    const n = days(st.ends_at);
    if (!c) { c = el('<button class="pl-chip" id="plChip" type="button"></button>'); c.onclick = () => sheet(false); document.body.appendChild(c); }
    c.classList.toggle('soon', n <= 2);
    c.innerHTML = n <= 0 ? 'آخر يوم في التجربة · <b>ادفع 5 ريال</b>' : 'تجربة مجانية · باقي <b>' + n + (n === 1 ? ' يوم' : n === 2 ? ' يومين' : n <= 10 ? ' أيام' : ' يوم') + '</b>';
  }

  // locked = خلصت التجربة: ما تنقفل البطاقة إلا بالدفع
  function sheet(locked) {
    style(); const old = document.getElementById('plCover'); if (old) old.remove();
    const price = st && st.price ? st.price / 100 : 5;
    const c = el(`<div class="pl-cover" id="plCover" role="dialog" aria-modal="true"><div class="pl-card">
      <div class="pl-ico">${locked ? '⏳' : '✨'}</div>
      <h3>${locked ? 'خلصت التجربة المجانية' : 'خلّ موقعك لك للأبد'}</h3>
      <p>${locked ? 'بياناتك كلها محفوظة وما راح تنحذف. ادفع مرة وحدة ويرجع موقعك يشتغل مثل ما كان.' : 'دفعة وحدة بس، بدون اشتراك شهري. موقعك وكل أقسامه وتصميمه لك على جوالك وكمبيوترك.'}</p>
      <div class="pl-price"><b>${price}</b><span>ريال</span></div>
      <div class="pl-note">مرة وحدة · للأبد · مدى وأبل باي والبطاقات</div>
      <button class="pl-ok" type="button" id="plPay">ادفع ${price} ريال</button>
      <div class="pl-msg" id="plMsg" aria-live="polite"></div>
      <div class="pl-sub">${locked ? '<button type="button" id="plSave">نزّل نسخة من بياناتي</button>' : '<button type="button" id="plLater">بعدين</button>'}<a href="../terms.html" target="_blank" rel="noopener">الشروط والاسترجاع</a></div>
    </div></div>`);
    document.body.appendChild(c);
    c.querySelector('#plPay').onclick = pay;
    const later = c.querySelector('#plLater'); if (later) later.onclick = () => c.remove();
    const save = c.querySelector('#plSave'); if (save) save.onclick = backup;
    if (!locked) c.addEventListener('click', e => { if (e.target === c) c.remove(); });
    if (ls.get(PEND)) msg('لو دفعت، ارجع هنا وبيتفعّل لحاله خلال ثواني');
  }
  const msg = t => { const m = document.getElementById('plMsg'); if (m) m.textContent = t; };

  function backup() {
    const S = root.Store, a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S.data, (k, v) => k[0] === '_' ? undefined : v, 1)], { type: 'application/json' }));
    a.download = 'موقعي-نسخة.json'; document.body.appendChild(a); a.click(); a.remove();
  }

  async function pay() {
    if (busy || !code()) return; busy = true;
    const b = document.getElementById('plPay'); if (b) b.disabled = true; msg('لحظة…');
    // نفتح النافذة الحين (وقت الضغطة) عشان المتصفح ما يمنعها، وبعدين نوديها لصفحة الدفع
    let w = null; try { w = root.open('', '_blank'); } catch (e) { }
    try {
      const r = await call('/functions/v1/studio-pay', { action: 'start', code: code() });
      if (r.state === 'paid') { if (w) w.close(); await done(); return; }
      if (!r.url) throw new Error('nourl');
      ls.set(PEND, String(Date.now()));
      if (w && !w.closed) { w.location.href = r.url; msg('كمّل الدفع في الصفحة اللي انفتحت، وارجع هنا'); }
      else location.href = r.url;
    } catch (e) {
      if (w) try { w.close(); } catch (x) { }
      msg(e.code === 'not-ready' ? 'الدفع بيفتح قريب، موقعك شغال عادي للحين' : 'ما ضبط الاتصال، جرّب مرة ثانية');
    } finally { busy = false; if (b) b.disabled = false; }
  }

  async function done() {
    ls.del(PEND); st = { state: 'paid' }; chip();
    const c = document.getElementById('plCover'); if (c) c.remove();
    style(); const t = el('<div class="pl-cover" id="plCover"><div class="pl-card"><div class="pl-ico">🎉</div><h3>موقعك صار لك للأبد</h3><p>شكراً على دعمك! كل شي رجع يشتغل.</p><button class="pl-ok" type="button">يلا</button></div></div>');
    t.querySelector('button').onclick = () => t.remove(); document.body.appendChild(t);
    if (root.Sync) root.Sync.pull();
  }

  async function refresh() {
    const k = code(); if (!k || !root.Store || !root.Store.data._rev) return; // موقع لسا ما انحفظ في السحابة: ما بدت تجربته
    if (Date.now() - lastAsk < 20000) return; lastAsk = Date.now();
    try {
      if (ls.get(PEND)) {
        const r = await call('/functions/v1/studio-pay', { action: 'check', code: k }).catch(() => null);
        if (r && r.state === 'paid') { await done(); return; }
        if (r && r.state && r.state !== 'unpaid') ls.del(PEND);
        if (Date.now() - (+ls.get(PEND) || 0) > 3 * 864e5) ls.del(PEND);
      }
      const row = ((await call('/rest/v1/rpc/studio_status', { p_code: k })) || [])[0];
      st = row || null; style(); chip();
      if (!st) return;
      if (st.state === 'expired') { if (!document.getElementById('plCover')) sheet(true); return; }
      const cov = document.getElementById('plCover'); if (cov && st.state !== 'trial') cov.remove();
      // آخر يومين: نذكّره مرة باليوم
      if (st.state === 'trial' && days(st.ends_at) <= 2) {
        const today = new Date().toDateString();
        if (ls.get(SEEN) !== today) { ls.set(SEEN, today); setTimeout(() => sheet(false), 1500); }
      }
    } catch (e) { }
  }

  function boot() {
    if (!root.Sync) return;
    root.Sync.onState(() => refresh());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastAsk = 0; refresh(); } });
    setTimeout(refresh, 1200);
  }
  root.Plan = { refresh: () => { lastAsk = 0; return refresh(); }, get state() { return st; }, open: () => sheet(st && st.state === 'expired') };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
})(window);
