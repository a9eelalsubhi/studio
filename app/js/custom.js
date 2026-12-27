/* ============ مكتبة الأقسام + الترتيب ============
   كل قسم ملف صغير يسجل نفسه: MW.register('id', { name, cat, icon, hint, init, render, act, tick })
   - render(w, ctx) → { meta, html }      — يرسم القسم
   - act[name](w, el, ctx, ev)            — أي عنصر فيه data-a="name" (ضغط/كتابة/تغيير/إرسال)
       يرجع 'quiet' = احفظ بدون إعادة رسم، أو false = لا شي، وغيرها = احفظ وارسم
   - tick: ثواني — يعاد رسم القسم كل كذا ثانية (للمؤقتات)
   كل شي ينحفظ في البيانات (layout / titles / widgets) ويتزامن مع أجهزته. */
(function () {
  'use strict';
  const S = window.Store, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const D = () => S.data;
  const cols = () => $$('.dash > .col');
  const uid = () => 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NUM = n => String(n).replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660);
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  const fmtDayF = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  const fmtDay = v => { try { return fmtDayF.format(new Date(v + 'T00:00')); } catch (e) { return v; } };
  const fmtTime = v => { const m = String(v || '').match(/^(\d{1,2}):(\d{2})/); if (!m) return v; let h = +m[1]; const s = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return NUM(h + ':' + m[2]) + ' ' + s; };
  const fmtPick = (i) => i.type === 'time' ? fmtTime(i.value) : fmtDay(i.value);
  const ICAL = '<svg class="wi" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  const ICLK = '<svg class="wi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const pickIn = (type, attrs, val, ph) => '<label class="w-date' + (val ? ' has' : '') + '">' + (type === 'time' ? ICLK : ICAL) + '<span class="w-date-t" data-ph="' + esc(ph || 'اختر') + '">' + (val ? esc(type === 'time' ? fmtTime(val) : fmtDay(val)) : esc(ph || 'اختر')) + '</span><input type="' + type + '" ' + attrs + ' value="' + esc(val || '') + '" aria-label="' + esc(ph || '') + '"></label>';
  document.addEventListener('click', e => { const i = e.target.closest('.w-date input'); if (i && i.showPicker) { try { i.showPicker(); } catch (er) { } } });
  const dateSync = e => { const i = e.target; if (!i.closest || !i.closest('.w-date')) return; const l = i.closest('.w-date'), t = l.querySelector('.w-date-t'); l.classList.toggle('has', !!i.value); t.textContent = i.value ? fmtPick(i) : t.dataset.ph; };
  document.addEventListener('input', dateSync, true); document.addEventListener('change', dateSync, true);

  // خانات الأرقام: الآيفون العربي يعرضها ٢٧، فنخليها نص بكيبورد أرقام، ونقبل الأرقام العربية ونكتبها إنجليزي
  document.addEventListener('input', e => {
    const i = e.target; if (!i.matches || !i.matches('input[data-num]')) return;
    const v = i.value.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0).replace(/[٫,،]/g, '.').replace(/[^\d.\-]/g, '').replace(/(?!^)-/g, '').replace(/(\..*)\./g, '$1');
    if (v !== i.value) i.value = v;
    const n = +v; i.setCustomValidity(v === '' ? '' : isNaN(n) ? 'اكتب رقم' : i.min !== '' && n < +i.min ? 'أقل رقم ' + i.min : i.max !== '' && n > +i.max ? 'أكبر رقم ' + i.max : '');
  }, true);

  // ---------- منتقي الإيموجي واللون ----------
  const emoOpt = (name, ic, on) => '<label><input type="radio" name="' + name + '" value="' + esc(ic) + '"' + (on ? ' checked' : '') + '><span>' + esc(ic) + '</span></label>';
  const EMO = [
    ['مناسبات', '🎉 🎂 🎁 🎈 🎊 🎆 🎓 💍 👰 🤵 👶 🍼 🕋 🌙 🕌 📿 🐑 🇸🇦 🏛️ ⏳ ⏰ 📅 🏁 🪔 💐 🥳 🎀 ✨'],
    ['سفر', '✈️ 🧳 🏖️ 🏝️ 🗺️ 🧭 🏕️ ⛺ 🏔️ 🌋 🚗 🚙 🏍️ 🚌 🚆 🚢 ⛵ 🚁 🚀 🏨 🗽 🗼 🎡 🎢 🇦🇪 🇰🇼 🇶🇦 🇧🇭 🇴🇲 🇪🇬 🇹🇷 🇬🇧 🇺🇸 🇯🇵 🇰🇷 🇮🇹 🇪🇸 🇫🇷'],
    ['دراسة وشغل', '📚 📖 ✍️ 📝 🎒 🏫 🩺 🦷 💊 🧠 🧪 🔬 ⚖️ 🧮 📐 💻 🖥️ 📱 💼 🏢 📊 📈 🗂️ 🤝 💡 🎯 🏆 🥇 🪪 📷 🎬 🎙️ 🎨'],
    ['رياضة وصحة', '💪 🏃 🚶 🏋️ 🚴 🏊 🧘 ⚽ 🏀 🏐 🎾 🥊 🏇 ⛳ 🎳 🏓 🥗 🍎 🥦 💧 😴 🛌 🧴 🪥 🚭 📵 ❤️‍🩹 🩸'],
    ['أكل', '☕ 🍵 🧋 🥤 🍔 🍕 🌮 🌯 🍟 🍗 🥩 🍣 🍜 🍝 🍚 🥘 🥙 🍞 🥐 🧇 🍩 🍪 🍫 🍰 🧁 🍦 🍉 🍓 🍇 🥭 🌴'],
    ['بيت وحياة', '🏠 🏡 🔑 🛋️ 🛏️ 🧹 🧺 🛒 🛍️ 🔧 🪴 💰 💳 💸 🏦 🧾 📦 🐱 🐶 🐪 🐎 🦅 🐠 🐦 👨‍👩‍👧‍👦 👵 👴 👩 👨 🧕 👳'],
    ['مشاعر ورموز', '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💌 😍 😎 🤩 🥹 😂 😭 😤 🤯 🤲 🙏 👏 👍 🫶 🫡 🔥 ⭐ 🌟 ⚡ 💎 👑 🍀 🌹 🌸 🌻 ☀️ 🌧️ ❄️ 🌊 🌈 ✅ 🔔 🎵 🎮 🎲']
  ].map(([n, s]) => [n, s.split(' ')]);
  const emoji = t => { // أول إيموجي في النص، أو فاضي
    const s = String(t || '').trim(), g = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('ar', { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : [s.slice(0, 12)];
    return g.find(x => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(x) && !/[<>&"]/.test(x)) || '';
  };
  // ويندوز ما فيه أعلام: نجيب خطها وقت الحاجة بس (🇸🇦 محمّل أصلًا)
  let flagsOn = !/Windows/.test(navigator.userAgent);
  function flags() {
    if (flagsOn) return; flagsOn = true;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&display=swap&text=' + encodeURIComponent([...Array(26)].map((_, i) => String.fromCodePoint(0x1F1E6 + i)).join('')); document.head.appendChild(l);
  }
  function emoPick(btn) {
    flags();
    let d = $('#emoDlg'); if (d) d.remove();
    d = document.createElement('dialog'); d.id = 'emoDlg'; d.className = 'sheet';
    d.innerHTML = '<div class="em"><header class="sheet-h"><h2>اختر إيموجي</h2><button type="button" class="icon-btn" data-x aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>' +
      '<input class="w-in em-in" placeholder="أو حط أي إيموجي من كيبوردك" aria-label="إيموجي من كيبوردك" autocomplete="off"><p class="em-er" role="alert"></p>' +
      '<div class="em-l">' + EMO.map(([n, l]) => '<h3>' + n + '</h3><div class="em-g">' + l.map(x => '<button type="button" data-e="' + x + '">' + x + '</button>').join('') + '</div>').join('') + '</div></div>';
    document.body.appendChild(d);
    const set = v => {
      const box = btn.parentElement, name = btn.dataset.emo; let r = [...box.querySelectorAll('input[name="' + name + '"]')].find(x => x.value === v);
      if (!r) { box.insertAdjacentHTML('afterbegin', emoOpt(name, v)); r = box.querySelector('input'); }
      r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); d.close();
    };
    d.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) return set(b.dataset.e); if (e.target === d || e.target.closest('[data-x]')) d.close(); });
    const inp = d.querySelector('input'), er = d.querySelector('.em-er');
    inp.addEventListener('input', () => { const v = emoji(inp.value); if (v) return setTimeout(() => { if (d.open) set(emoji(inp.value) || v); }, 250); er.textContent = inp.value.trim() ? 'هذا مو إيموجي. ' + (/Windows/.test(navigator.userAgent) ? 'اضغط زر ويندوز مع النقطة (.) وتطلع لك كلها.' : 'افتح كيبورد الإيموجي واختر منه.') : ''; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    d.addEventListener('close', () => d.remove());
    d.showModal(); if (matchMedia('(pointer: coarse)').matches) d.querySelector('[data-x]').focus();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-emo]'); if (b) { e.preventDefault(); emoPick(b); } });
  document.addEventListener('input', e => {
    const i = e.target; if (!i.closest) return;
    if (i.matches('input[data-own]')) { const r = i.parentElement.querySelector('input[type=radio]'); r.value = i.value; r.checked = true; i.parentElement.querySelector('i').style.background = i.value; r.dispatchEvent(new Event('change', { bubbles: true })); }
    const w = i.closest('.wdg'); if (w && i.closest('form')) w._dirty = true;
  });
  document.addEventListener('click', e => { const i = e.target; if (i.matches && i.matches('input[data-own]')) i.dispatchEvent(new Event('input', { bubbles: true })); });
  document.addEventListener('change', e => { const i = e.target; if (!i.matches || !i.matches('form input[type=radio]')) return; const w = i.closest('.wdg'); if (w) w._dirty = true; if (i.closest('.cd-sw')) i.form.style.setProperty('--cc', i.value); });

  // ---------- السجل ----------
  const REG = {};
  const CATS = [['deen', 'أذكاري', 'crescent'], ['prod', 'إنتاجيتي', 'timer'], ['health', 'صحتي', 'leaf'], ['money', 'فلوسي', 'wallet'], ['fun', 'هواياتي', 'spark'], ['life', 'حياتي', 'cart'], ['study', 'دراستي', 'cap'], ['creator', 'صناع المحتوى', 'users'], ['basic', 'أساسي', 'note']];
  const MW = window.MW = {
    register(id, def) { REG[id] = Object.assign({ cat: 'basic', icon: 'spark', hint: '', title: def.name, hue: 'var(--coral)' }, def, window.MWHue && MWHue(id) ? { hue: MWHue(id) } : {}); },
    get: id => REG[id], all: () => REG, CATS,
    // أدوات مشتركة للأقسام
    util: {
      esc, NUM, uid, pad, ymd,
      today: () => ymd(new Date()),
      sod: d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; },
      days: (a, b) => { const z = v => { const d = typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + 'T00:00') : new Date(v); return d.setHours(0, 0, 0, 0); }; return Math.round((z(b) - z(a)) / 864e5); },
      hijri(d) {
        try {
          const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
          const g = t => +p.find(x => x.type === t).value; return { d: g('day'), m: g('month'), y: parseInt(p.find(x => x.type === 'year').value) };
        } catch (e) { return null; }
      },
      // «يوم / يومين / 5 أيام / 12 يوم»
      dn: n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n + (n >= 3 && n <= 10 ? ' أيام' : ' يوم'),
      // أقرب مرة جاية لتاريخ يتكرر كل سنة (29 فبراير يصير 28 بالسنة العادية)
      yearly: (d, from) => { const [, m, dd] = d.split('-').map(Number), mk = y => { const x = new Date(y, m - 1, dd); if (x.getMonth() !== m - 1) x.setDate(0); return x; }; const t = new Date(from || Date.now()); t.setHours(0, 0, 0, 0); const x = mk(t.getFullYear()); return x < t ? mk(t.getFullYear() + 1) : x; },
      money: n => NUM((Math.round(n * 100) / 100).toLocaleString('en-US')) + ' ﷼',
      bar: (v, max, color) => '<div class="w-bar"' + (color ? ' style="--bc:' + color + '"' : '') + '><i style="width:' + Math.max(0, Math.min(100, max ? v / max * 100 : 0)) + '%"></i></div>',
      vibrate: ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } },
      // حقل تاريخ: يعرض التاريخ بالعربي، والضغط عليه يفتح تقويم الجهاز
      dateIn: (attrs, val, ph) => pickIn('date', attrs, val, ph || 'اختر التاريخ'),
      timeIn: (attrs, val, ph) => pickIn('time', attrs, val, ph || 'الوقت'),
      // حالة البداية: أيقونة القسم + جملة + شرح
      empty: (t, h) => '<div class="w-emp"><div><b>' + esc(t) + '</b>' + (h ? '<small>' + esc(h) + '</small>' : '') + '</div>%ART%</div>',
      fmtTime,
      fmtDay: v => fmtDay(v),
      // اختيار إيموجي أو لون: جاهزة + «اللي تبيه»
      icons: (name, list, cur) => (list.includes(cur) || !cur ? list : [cur].concat(list)).map(ic => emoOpt(name, ic, ic === cur)).join('') + '<button type="button" class="em-more" data-emo="' + name + '" aria-label="إيموجي ثاني" title="إيموجي ثاني">' + MWI('plus') + '</button>',
      colors: (name, list, cur) => { const own = cur && !list.includes(cur); return list.map(c => '<label><input type="radio" name="' + name + '" value="' + c + '"' + (c === cur ? ' checked' : '') + '><i style="background:' + c + '"></i></label>').join('') + '<span class="sw-own" title="لون من اختيارك"><input type="radio" name="' + name + '" value="' + (own ? esc(cur) : '') + '" tabindex="-1" aria-hidden="true"' + (own ? ' checked' : '') + '><i' + (own ? ' style="background:' + esc(cur) + '"' : '') + '></i><input type="color" data-own value="' + esc(own ? cur : '#ff5fa2') + '" aria-label="لون من اختيارك"></span>'; },
      // لون فاتح؟ نكتب فوقه بغامق
      light: c => { const n = parseInt(String(c || '').slice(1), 16) || 0; return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 175; },
      // نافذة لقسم: عنصر واحد لكل اسم، وبلون القسم
      sheet: (id, cls, hue) => { let d = document.getElementById(id); if (!d) { d = document.createElement('dialog'); d.id = id; document.body.appendChild(d); } d.className = 'sheet sec ' + (cls || ''); d.style.setProperty('--wch', hue || 'var(--coral)'); return d; },
      toast: (t, undo) => { const el = $('#toast'); if (!el) return; el.textContent = t; if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'تراجع'; b.onclick = () => { el.classList.remove('show'); undo(); }; el.append(' ', b); } el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), undo ? 6000 : Math.max(2200, t.length * 60)); }
    }
  };

  // ---------- الترتيب ----------
  // الأقسام الأساسية (مواعيد، مهام، صلاة…) كل وحد في صفحته. والرئيسية فاضية، وفيها اللي يثبّته صاحبها بس (D().pin)
  // القسم المثبّت هو نفسه: نفس العنصر ينتقل للرئيسية لما تفتحها، ويرجع لصفحته لما تفتحها
  const BLK = {
    next: ['يومك', 'أقرب موعد، وكل اللي عليك اليوم', 'spark', 'prod'], day: ['جدول اليوم', 'مواعيدك مع أوقات الصلاة', 'clock', 'prod'], tasks: ['المهام', 'اكتبها واشطبها', 'three', 'prod'], habits: ['العادات', 'أذكارك وقرآنك ورياضتك كل يوم', 'check', 'prod'], cal: ['التقويم', 'الشهر كامل، هجري وميلادي', 'week', 'prod'],
    pray: ['الصلاة', 'مواقيت مدينتك بطريقة أم القرى', 'crescent', 'deen'], hadith: ['حديث اليوم', 'حديث صحيح كل يوم', 'book', 'deen'], lec: ['المحاضرات', 'جدول مذاكرتك ومراجعتك', 'cap', 'study'], exam: ['الامتحان', 'كم باقي على أقرب اختبار', 'exam', 'study']
  };
  const OLD_HOME = [['next', 'day'], ['exam', 'lec'], ['habits', 'tasks', 'pray'], ['cal']];
  const BEL = {}; Object.keys(BLK).forEach(id => { BEL[id] = document.querySelector('[data-blk="' + id + '"]'); });
  const blkEl = id => BEL[id] || document.querySelector('[data-blk="' + id + '"]');
  const catOf = w => REG[w.type] ? REG[w.type].cat : 'basic';
  const pageOf = w => w.page && w.page !== 'home' ? w.page : catOf(w);
  const hid = () => (D().theme && D().theme.hidden) || ['lec', 'exam'];
  const widOf = id => (D().widgets || []).find(w => w.id === id);
  const homeOf = id => BLK[id] ? (D().blkPg || {})[id] || BLK[id][3] : widOf(id) ? pageOf(widOf(id)) : null;
  const shown = id => BLK[id] ? !hid().includes(id) : !!widOf(id);
  const isPinned = id => !!(id && (D().pin || {})[id]) && shown(id);
  const pins = () => Object.keys(D().pin || {}).filter(isPinned);
  function layout() {
    const live = new Set(pins()), used = new Set(), L = [0, 1, 2, 3].map(i => ((Array.isArray(D().layout) && D().layout[i]) || []).filter(id => live.has(id) && !used.has(id) && used.add(id)));
    live.forEach(id => { if (!used.has(id)) roomy(L).push(id); }); return L;
  }
  const BIG = { day: 2, tasks: 2, lec: 3, cal: 2, next: 1.5 }, weigh = a => a.reduce((s, id) => s + (BIG[id] || 1.2), 0);
  const roomy = L => L.reduce((a, b) => weigh(b) < weigh(a) - .01 ? b : a); // أخف عمود
  function pin(id, on, col) {
    if (!homeOf(id)) return; const L = layout(); D().pin = Object.assign({}, D().pin);
    if (on) { D().pin[id] = 1; if (BLK[id] && hid().includes(id)) D().theme = Object.assign({}, D().theme, { hidden: hid().filter(x => x !== id) }); if (!L.flat().includes(id)) (col != null ? L[col] : roomy(L)).push(id); }
    else delete D().pin[id];
    D().layout = L.map(a => a.filter(x => on || x !== id));
  }
  // ترتيب صفحة: اللي رتّبه بنفسه أول، والباقي الأساسي ثم الأقسام
  function orderOf(pg) {
    const all = Object.keys(BLK).filter(id => homeOf(id) === pg).concat((D().widgets || []).filter(w => pageOf(w) === pg).map(w => w.id)), own = ((D().pgOrd || {})[pg] || []).filter(id => all.includes(id));
    return own.concat(all.filter(id => !own.includes(id)));
  }
  // مواقع قبل v21: اللي كان مرتّب رئيسته بنفسه تبقى زي ما هي، والباقي تفضى وأقسامها في صفحاتها
  function fixHome() {
    const d = D(), ws = d.widgets || [], onHome = ws.filter(w => w.page === 'home'); if (d.homeV && !onHome.length) return;
    const pinIt = (id, L) => { d.pin = d.pin || {}; d.pin[id] = 1; d.layout = L || d.layout; };
    if (!d.homeV) {
      const old = Array.isArray(d.layout) && d.layout.length === 4 ? d.layout.map(a => a || []) : null, own = onHome.length || (old && OLD_HOME.some((a, i) => a.join() !== old[i].filter(id => a.includes(id) || BLK[id]).join()));
      const ex = ws.find(w => w.type === 'examcd'), h = hid();
      if (own) {
        const L = OLD_HOME.map((a, i) => old ? old[i].slice() : a.slice()), all = L.flat(); OLD_HOME.forEach((a, i) => a.forEach(id => { if (!all.includes(id)) L[i].push(id); })); onHome.forEach(w => { if (!all.includes(w.id)) L[Math.min(w.col == null ? 2 : w.col, 3)].push(w.id); });
        if (!h.includes('hadith')) L[3].push('hadith');
        const keep = L.map(a => a.map(id => id === 'exam' && ex ? ex.id : id).filter(id => BLK[id] ? !h.includes(id) : (id === (ex || {}).id && !h.includes('exam')) || onHome.some(w => w.id === id))); keep.flat().forEach(id => pinIt(id)); d.layout = keep;
      } else { d.layout = [[], [], [], []]; }
      d.homeV = own ? 1 : ws.length || d.events.length || d.tasks.length || (d.name || '').trim() ? 2 : 1;
      // قسمين لنفس الشي: عدّاد الاختبارات يكفي عن «الامتحان»، وجدول المحاضرات يكفي عن قسمها الفاضي
      if (ex && !h.includes('exam')) d.theme = Object.assign({}, d.theme, { hidden: h.concat('exam') });
      if (!h.includes('lec')) d.widgets = ws.filter(w => w.type !== 'lectures' || (w.items || []).length || onHome.includes(w));
    } else onHome.forEach(w => pinIt(w.id));
    onHome.forEach(w => { w.page = catOf(w); }); S.persist();
  }
  let curPg = 'home';
  const put = (box, els, from) => { let k = from || 0; els.forEach(el => { if (!el) return; if (box.children[k] !== el) box.insertBefore(el, box.children[k] || null); k++; }); };
  function placeAll() {
    const home = curPg === 'home', L = layout(), here = new Set(home ? L.flat() : []), cs = cols();
    pagesList().forEach(({ id }) => {
      if (id === 'home') return; const g = pageGrid(id), ids = orderOf(id); put(g, ids.filter(x => !here.has(x)).map(blkEl), 1);
      g.classList.toggle('none', !ids.some(shown));
    });
    Object.keys(BEL).forEach(id => { const el = BEL[id]; if (el && masonRO && !el._ro) { el._ro = 1; masonRO.observe(el); } });
    if (home) L.forEach((ids, i) => {
      const col = cs[i]; put(col, ids.map(blkEl)); ids.forEach(id => { const el = blkEl(id); if (el) el.style.gridRowEnd = ''; });
      let add = col.querySelector(':scope > .add-blk');
      if (!add) { add = document.createElement('button'); add.type = 'button'; add.className = 'add-blk'; add.dataset.col = i; add.innerHTML = '<svg><use href="#i-plus"/></svg>قسم'; }
      if (col.lastElementChild !== add) col.appendChild(add);
    });
    homeEmpty(home && !here.size); tidyCols();
  }
  // الرئيسية الفاضية: أول شي يشوفه الشخص، فيختار اللي يبيه بضغطة
  const QUICK = [['b', 'next'], ['b', 'pray'], ['b', 'tasks'], ['b', 'cal'], ['b', 'habits'], ['w', 'water'], ['w', 'weather'], ['w', 'expenses'], ['w', 'shopping'], ['w', 'focus']];
  function homeEmpty(on) {
    let el = $('.home-empty'); if (!on) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('section'); el.className = 'glass home-empty'; $('.dash').prepend(el); }
    const html = '<div class="he-t"><h2>رئيستك لك، رتّبها على كيفك</h2><p>اختر اللي تبي تشوفه أول ما تفتح. كل قسم يبقى في صفحته بعد.</p></div><div class="he-q">' +
      QUICK.filter(([k, t]) => k === 'b' || REG[t]).map(([k, t]) => { const n = k === 'b' ? BLK[t][0] : REG[t].title; return '<button type="button" data-homepin="' + k + ':' + t + '"><span class="he-i" style="--wc:' + (k === 'b' ? MWHue(t) : REG[t].hue) + '">' + (k === 'b' ? MWArt(t) : MWArt(t) || MWI(REG[t].icon)) + '</span>' + esc(n) + '</button>'; }).join('') + '</div>' +
      '<div class="he-f"><button type="button" class="btn" data-homeall>شوف كل الأقسام</button>' + (D().homeV === 2 ? '<button type="button" class="btn ghost" data-homeold>رجّع رئيستي القديمة</button>' : '') + '</div>';
    if (el._h !== html) { el.innerHTML = html; el._h = html; }
  }
  // عمود فاضي في الرئيسية ما ياخذ مكان (إلا وقت الترتيب)
  const tidyCols = () => requestAnimationFrame(() => cols().forEach(c => c.classList.toggle('col-off', !document.body.classList.contains('editing') && ![...c.children].some(x => x.dataset.blk && !x.hidden && !x.hasAttribute('data-hidden-sec')))));
  function applyTitles() {
    const t = D().titles || {};
    $$('[data-blk]').forEach(el => { const h = el.querySelector('[data-title]'); if (!h) return; if (!h.dataset.orig) h.dataset.orig = h.textContent; h.textContent = t[el.dataset.blk] || h.dataset.orig; });
    Object.keys(BLK).forEach(id => {
      const el = BEL[id], h = el && el.querySelector('.panel-h'); if (!el || el.classList.contains('exam')) return;
      el.classList.add('blk-c'); el.style.setProperty('--wch', MWHue(id) || 'var(--coral)');
      if (h && !h.querySelector('.w-hic')) h.insertAdjacentHTML('afterbegin', '<span class="w-hic pic">' + MWArt(id) + '</span>');
    });
  }

  // ---------- ترتيب البطاقات بدون فراغات (Masonry) ----------
  // كل بطاقة تاخذ صفوف بطولها الحقيقي، فما يصير فراغ تحت البطاقات القصيرة
  function masonFit(el) {
    const g = el.parentElement; if (!g || !g.classList.contains('pg-grid')) return;
    const gtc = getComputedStyle(g).gridTemplateColumns; if (!gtc || gtc === 'none') return; // الصفحة مخفية: نخلي الترتيب زي ما هو
    const multi = gtc.split(' ').filter(Boolean).length > 1;
    g.classList.toggle('masonry', multi);
    const h = el.offsetHeight; // مو getBoundingClientRect: هذا يتأثر بحركة التكبير ويطلع أقصر فتتداخل البطاقات
    el.style.gridRowEnd = multi && h ? 'span ' + Math.ceil(h + 14) : '';
  }
  const masonRO = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => masonFit(e.target))) : null;

  // ---------- رسم الأقسام ----------
  const EMPTY = {
    list: ['قائمتك فاضية', 'اكتب أول شي تبي تشطب عليه'], links: ['روابطك المفضلة', 'المواقع اللي تفتحها كثير، توصلها بضغطة'],
    goals: ['وش أهدافك هالسنة؟', 'اكتب هدف وتابع تقدمك فيه'], wins: ['إنجازاتك الصغيرة', 'كل يوم اكتب شي سويته وتفخر فيه'], ideas: ['صندوق أفكارك', 'أي فكرة تجيك اكتبها هنا قبل لا تطير'],
    meds: ['أدويتك', 'اكتب الدواء وأوقاته وكم حبة بالعلبة، ونقولك قبل ما تخلص'], subs: ['اشتراكاتك', 'ثمانية، أمازون، يوتيوب… ونحسب لك كم تدفع بالشهر'], debts: ['السلف والديون', 'لك أو عليك، عشان ما تنسى ولا أحد ينسى'],
    reading: ['وش تقرأ هالأيام؟', 'اكتب اسم الكتاب وعدد صفحاته، وسجّل وين وصلت'], occasions: ['مناسباتك', 'أعياد الميلاد والذكريات، ونذكرك قبلها بيومين'],
    shopping: ['المقاضي', 'اكتب اللي ناقصك، أو قل للمساعد: «ضيف حليب للمقاضي»'], car: ['سيارتك', 'الزيت والاستمارة والتأمين، ونذكرك قبل الموعد'], docs: ['وثائقك', 'الهوية والجواز والرخصة، ونذكرك قبل ما تنتهي'],
    lectures: ['محاضراتك', 'اكتبها هنا، أو ارفع ملف المحاضرات بزر المشبك عند المساعد ويضيفها كلها'], classes: ['جدولك الدراسي', 'اكتب موادك، أو صوّر جدولك وارفعه بزر المشبك عند المساعد'], gpa: ['معدلك', 'اكتب موادك ودرجاتها ونحسب معدلك'],
    followers: ['متابعينك في كل المنصات', 'اختر المنصة واكتب حسابك، ونتابع نموك'], deals: ['إعلاناتك وتعاوناتك', 'سجّل كل إعلان: المبلغ والموعد، وانقبض ولا لا']
  };
  const W = el => (D().widgets || []).find(w => w.id === (el.closest('[data-blk]') || {}).dataset?.blk);
  function ctxFor(w) { return Object.assign({}, MW.util, { D: D(), save, rerender: () => renderOne(w) }); }
  // أي تحديث مو من ضغطة الشخص نفسه ما يمسح اللي قاعد يكتبه
  const typing = el => { const a = document.activeElement; return !!(a && el && el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|button)$/.test(a.type)); };
  const fkey = (i, n) => { const f = i.form; return [f ? [f.dataset.a, f.dataset.id, f.dataset.d, f.dataset.q].join() : '', i.name || i.dataset.a || '', /radio|checkbox/.test(i.type) ? i.value : '', n].join('|'); };
  const fields = el => { const c = {}; return [...el.querySelectorAll('.w-body input, .w-body textarea, .w-body select')].filter(i => i.type !== 'file').map(i => { const k = fkey(i, ''); c[k] = (c[k] || 0) + 1; return [fkey(i, c[k]), i]; }); };
  const typed = i => /radio|checkbox/.test(i.type) ? i.checked !== i.defaultChecked : i.tagName === 'SELECT' ? ![...i.options].every(o => o.selected === o.defaultSelected) && !(i.selectedIndex === 0 && ![...i.options].some(o => o.defaultSelected)) : i.value !== i.defaultValue;
  document.addEventListener('focusout', e => { const el = e.target.closest && e.target.closest('.wdg'); if (el && el._stale) setTimeout(() => { const w = W(el); if (w && el._stale && !typing(el) && !el._down) renderOne(w); }, 250); });
  // ما نعيد رسم البطاقة وإصبعه عليها، عشان الضغطة ما تضيع
  document.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('.wdg'); if (!el) return; el._down = true; const up = () => { ['pointerup', 'pointercancel'].forEach(t => removeEventListener(t, up, true)); setTimeout(() => { el._down = false; if (el._stale && !typing(el)) { const w = W(el); w && renderOne(w); } }, 60); }; ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, up, true)); }, true);
  // قسم انحفظ وناقصه قوائمه (نسخة قديمة أو نقل من موقع ثاني): نكمّل الناقص من بدايته، وما نلمس اللي فيه
  const healed = new WeakSet();
  function heal(w) {
    const T = REG[w.type]; if (healed.has(w) || !T || !T.init) return; healed.add(w);
    const f = { id: w.id, type: w.type }; try { T.init(f, ctxFor(f)); } catch (e) { return; }
    Object.keys(f).forEach(k => { if (f[k] == null) return; if (typeof f[k] === 'object' ? w[k] == null : w[k] === undefined && !/^(wird|hifz)$/.test(w.type)) w[k] = f[k]; }); // الورد والحفظ يكمّلون أرقامهم بنفسهم
  }
  function renderOne(w, own) {
    const el = blkEl(w.id); if (!el) return; heal(w);
    if (!own && el.firstChild && (typing(el) || el._down)) { el._stale = true; return; }
    el._stale = false;
    const was = !own && el.firstChild ? fields(el).filter(([, i]) => typed(i)).map(([k, i]) => [k, /radio|checkbox/.test(i.type) ? i.checked : i.value, i]) : [], dirty = !own && el._dirty;
    const T = REG[w.type];
    let b;
    try { b = T ? T.render(w, ctxFor(w)) : { meta: '', html: '<div class="empty">قسم غير معروف</div>' }; }
    catch (e) { console.error(w.type, e); b = { meta: '', html: '<div class="empty">صار خطأ في هذا القسم</div>' }; }
    // أول مرة والقسم فاضي: شرح صغير بأيقونته بدل خانة كتابة لحالها
    const em = EMPTY[w.type];
    if (em && T && Array.isArray(w.items) && !w.items.length) b.html = MW.util.empty(em[0], em[1]) + b.html;
    const art = window.MWArt ? MWArt(w.type) : '', emp = b.html.includes('%ART%');
    if (emp) b.html = b.html.split('%ART%').join(art);
    b.html = b.html.split('type="number"').join('type="text" data-num inputmode="decimal" autocomplete="off"');
    el.classList.toggle('is-empty', !!(em && Array.isArray(w.items) && !w.items.length) || b.html.includes('class="w-emp"'));
    el.dataset.type = w.type; el.style.setProperty('--wch', (T && T.hue) || 'var(--coral)');
    el._dirty = !!dirty;
    if (!flagsOn && /\p{Regional_Indicator}/u.test(b.html.split('🇸🇦').join(''))) flags();
    el.innerHTML = '<div class="panel-h"><h2><span class="w-hic' + (emp || !art ? '' : ' pic') + '">' + (emp || !art ? MWI(T ? T.icon : 'spark') : art) + '</span>' + esc(NUM(w.title || (T && T.title) || '')) + '</h2><span class="muted w-meta">' + (b.meta || '') + '</span></div><div class="w-body">' + b.html + '</div>';
    if (was.length) { const now = new Map(fields(el)); was.forEach(([k, v, o]) => { let i = now.get(k); if (!i) { if (o.type === 'radio' && v && o.closest('label')) { const nm = [...el.querySelectorAll('input[type=radio]')].find(x => x.name === o.name); if (nm) { nm.closest('label').before(o.closest('label')); o.checked = true; } } return; } if (typeof v === 'boolean') i.checked = v; else if (i.value !== v) { i.value = v; if (i.closest('.w-date')) dateSync({ target: i }); } }); }
    foldForms(el);
    if (editing()) decorateOne(el);
  }
  // القسم فيه بيانات؟ نموذج الإضافة (خانتين وفوق) ينطوي ورا زر، ويرجع ينطوي بعد الحفظ
  const FOLD = { expenses: 'مصروف', budget: 'مصروف', subs: 'اشتراك', debts: 'دين', goals: 'هدف', links: 'رابط', occasions: 'مناسبة', followers: 'حساب', deals: 'إعلان', gpa: 'مادة', meds: 'دواء', reading: 'كتاب', car: 'موعد', docs: 'وثيقة', memories: 'ذكرى', examcd: 'اختبار' };
  function openFold(form, focus) { const b = form.previousElementSibling; form.hidden = false; if (b && b.classList.contains('fold-b')) b.hidden = true; if (focus) { const i = form.querySelector('input:not([type=hidden]),select'); if (i) i.focus(); } }
  function foldForms(el) {
    if (el.classList.contains('is-empty')) return;
    el.querySelectorAll('.w-body form.w-form[data-a="add"], .w-body form.w-form[data-a="spend"]').forEach(f => {
      if (f.matches('.cl-f, .hb-f, .cd-f, .md-f') || f.parentElement.childElementCount < 2) return;
      const ins = [...f.querySelectorAll('input, select, textarea')].filter(i => !/^(hidden|checkbox|radio|file)$/.test(i.type));
      if (ins.length < 2 || ins.some(i => i.tagName !== 'SELECT' && typed(i))) return;
      f.hidden = true;
      f.insertAdjacentHTML('beforebegin', '<button type="button" class="wb fold-b">' + MWI('plus') + (FOLD[el.dataset.type] || 'إضافة') + '</button>');
    });
  }
  MW.unfold = f => { if (f && f.hidden) openFold(f); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.fold-b'); if (b && b.nextElementSibling) openFold(b.nextElementSibling, true); });
  function renderWidgets() {
    // أقسام انشالت من المكتبة (مثل «مزاجي»): نشيلها من مواقع الناس بهدوء
    if ((D().widgets || []).some(w => w.type === 'mood')) D().widgets = D().widgets.filter(w => w.type !== 'mood');
    const ws = D().widgets || (D().widgets = []);
    ws.forEach(heal);
    const ids = new Set(ws.map(w => w.id));
    $$('.wdg').forEach(el => { if (!ids.has(el.dataset.blk)) el.remove(); });
    ws.forEach(w => {
      let el = blkEl(w.id);
      if (!el) { el = document.createElement('section'); el.className = 'glass panel wdg'; el.dataset.blk = w.id; pageGrid(pageOf(w)).appendChild(el); if (masonRO) masonRO.observe(el); }
      renderOne(w);
    });
    renderNav();
  }

  // ---------- الصفحات + شريط التنقل (زجاج سائل) ----------
  const pagesRoot = () => { let r = $('#pages'); if (!r) { r = document.createElement('div'); r.id = 'pages'; r.className = 'pages'; $('.dash').after(r); } return r; };
  function pageGrid(k) {
    let p = document.querySelector('.pg[data-page="' + k + '"]');
    if (!p) {
      p = document.createElement('section'); p.className = 'pg'; p.dataset.page = k;
      p.innerHTML = '<header class="pg-h"><h1 data-pgedit="' + k + '"></h1><button type="button" class="wb pg-add" data-pgadd="' + k + '">' + MWI('plus') + 'قسم</button></header><div class="pg-grid"><div class="pg-empty">الصفحة فاضية. أضف قسم من الزر فوق</div></div>';
      pagesRoot().appendChild(p);
    }
    const m = pageMeta(k), h = p.querySelector('.pg-h h1'), html = MWI(m.icon) + esc(m.name);
    if (h.innerHTML !== html) h.innerHTML = html;
    return p.querySelector('.pg-grid');
  }
  const PAGE_ICONS = ['home', 'crescent', 'timer', 'leaf', 'wallet', 'spark', 'cart', 'cap', 'note', 'book', 'beads', 'flag', 'trophy', 'bulb', 'glass', 'moon', 'smile', 'jar', 'ball', 'flame', 'books', 'photo', 'globe', 'cake', 'car', 'id', 'cloud', 'link', 'exam', 'clock', 'week', 'grid4', 'compass', 'hands', 'handshake', 'cup', 'steps', 'pill', 'receipt', 'repeat'];
  // نمرر للقسم داخل الصفحة نفسها بس (scrollIntoView يحرك الاستوديو اللي حولنا بعد)
  function showEl(el) {
    const col = el.closest('.col');
    if (col && col.scrollHeight > col.clientHeight + 4) col.scrollTo({ top: col.scrollTop + el.getBoundingClientRect().top - col.getBoundingClientRect().top - 12, behavior: 'smooth' });
    const r = el.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight - 90) scrollTo({ top: scrollY + r.top - 90, behavior: 'smooth' });
  }
  const filled = () => new Set((D().widgets || []).map(pageOf).concat(Object.keys(BLK).filter(shown).map(homeOf))); // صفحات فيها شي ينشاف
  function pagesList() {
    const d = D(); d.pages = Array.isArray(d.pages) ? d.pages : [];
    const have = new Set(d.pages.map(p => p.id));
    if (!have.has('home')) d.pages.unshift({ id: 'home', name: 'الرئيسية', icon: 'home' });
    const used = filled();
    CATS.forEach(([k, n, ic]) => { if (!have.has(k) && used.has(k)) d.pages.push({ id: k, name: n, icon: ic }); });
    // الأسماء القديمة الافتراضية تتحدث للجديدة (اللي غيّرها بنفسه تبقى)
    const OLD = { deen: ['ديني'], fun: ['وناسة', 'فلة'], health: ['صحة'], money: ['فلوس'], prod: ['إنتاجية'], life: ['حياة يومية'], study: ['للطلاب'] };
    d.pages.forEach(p => { const c = CATS.find(x => x[0] === p.id); if (c && OLD[p.id] && OLD[p.id].includes(p.name)) p.name = c[1]; });
    return d.pages;
  }
  const pageMeta = k => pagesList().find(p => p.id === k) || (CATS.find(x => x[0] === k) ? { id: k, name: CATS.find(x => x[0] === k)[1], icon: CATS.find(x => x[0] === k)[2] } : { id: k, name: k, icon: 'spark' });
  const curPage = () => { const h = (location.hash.match(/^#\/(\w+)/) || [])[1]; return h || 'home'; };
  function renderNav() {
    let nav = $('#lgNav');
    if (!nav) { nav = document.createElement('nav'); nav.id = 'lgNav'; nav.className = 'lg-nav'; nav.setAttribute('aria-label', 'الأقسام'); $('.page-head').after(nav); }
    const ed = editing();
    const full = filled(), now = curPage(); // صفحة طفّى كل أقسامها ما تاخذ مكان بالشريط
    const items = pagesList().filter(p => ed || (!p.hidden && (p.id === 'home' || p.id === now || full.has(p.id) || !CATS.some(c => c[0] === p.id)))).map(p => [p.id, p.name, p.icon, p.hidden]);
    items.forEach(([k]) => { if (k !== 'home') pageGrid(k); });
    const cur = curPage();
    // أكثر من 5؟ نعرض أول 5 + «المزيد» (والصفحة الحالية دايمًا ظاهرة)
    // كم صفحة يتسع الشريط؟ الباقي تحت «المزيد» (بالجوال وأي شاشة ضيقة)
    const narrow = innerWidth <= 760, MAX = Math.max(3, Math.floor(Math.min(innerWidth - 32, 1100) / (narrow ? 68 : 88)) - 1);
    let more = [];
    if (!ed && items.length > MAX + 1) {
      const vis = items.slice(0, MAX); const ci = items.findIndex(x => x[0] === cur);
      if (ci >= MAX) vis[MAX - 1] = items[ci];
      more = items.filter(x => !vis.includes(x)); items.length = 0; items.push(...vis);
    }
    const html = '<span class="lg-ind" aria-hidden="true"></span>' + items.map(([k, n, ic, hid]) => '<a href="#/' + k + '" class="lg-i' + (k === cur ? ' on' : '') + (hid ? ' hid' : '') + (n.length > 9 ? ' lg-s' : '') + '" data-pg="' + k + '"' + (k === cur ? ' aria-current="page"' : '') + '>' + MWI(ic) + '<span>' + esc(n) + '</span></a>').join('') +
      (more.length ? '<button type="button" class="lg-i lg-more" data-more aria-haspopup="true" aria-label="المزيد من الصفحات">' + MWI('grid4') + '<span>المزيد</span></button><div class="lg-pop" id="lgPop" hidden>' + more.map(([k, n, ic]) => '<a href="#/' + k + '" class="lg-pi" data-pg="' + k + '">' + MWI(ic) + '<span>' + esc(n) + '</span></a>').join('') + '<button type="button" class="lg-pi" data-pgadd="' + (cur === 'home' ? 'home' : cur) + '">' + MWI('plus') + '<span>أضف قسم</span></button></div>' : '') +
      (more.length ? '' : ed ? '<button type="button" class="lg-i lg-plus" data-newpage aria-label="صفحة جديدة">' + MWI('plus') + '<span>صفحة جديدة</span></button>' : '<button type="button" class="lg-i lg-plus" data-pgadd="' + (cur === 'home' ? 'home' : cur) + '" aria-label="أضف قسم">' + MWI('plus') + '<span>أضف</span></button>');
    nav.classList.toggle('editing', ed);
    // لو تغيّر بس المختار نخلي الشريط زي ما هو، فالقطرة تنزلق بدل ما يومض
    const sig = html.replace(/lg-i on/g, 'lg-i').replace(/ aria-current="page"/g, '').replace(/data-pgadd="\w+"/g, ''), fresh = nav.dataset.sig !== sig;
    if (fresh) { nav.innerHTML = html; nav.dataset.sig = sig; }
    showPage(cur, fresh || cur === lastPg);
  }
  function moveInd(instant) {
    const nav = $('#lgNav'), on = nav && nav.querySelector('.lg-i.on'), ind = nav && nav.querySelector('.lg-ind'); if (!on || !ind) return;
    if (instant) ind.style.transition = 'none';
    ind.style.width = on.offsetWidth + 'px'; ind.style.height = on.offsetHeight + 'px'; ind.style.transform = 'translate(' + on.offsetLeft + 'px,' + on.offsetTop + 'px)';
    if (instant) { void ind.offsetWidth; ind.style.transition = ''; }
  }
  // حركة الدخول على كل بطاقة لحالها: الشفافية على الصفحة كلها تشيل تغبيش الزجاج لين تخلص الحركة (هذا كان التشويش)
  let lastPg = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function enter(k) {
    if (calm.matches) return;
    (k === 'home' ? $$('.dash [data-blk]') : $$('.pg[data-page="' + k + '"] > .pg-h, .pg[data-page="' + k + '"] [data-blk]')).forEach(el => {
      if (el.animate && el.offsetParent && el.getBoundingClientRect().top < innerHeight) el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    });
  }
  document.addEventListener('animationend', e => { if (e.animationName === 'wpop') e.target.classList.remove('w-pop'); });
  function showPage(k, quiet) {
    const exists = k === 'home' || document.querySelector('.pg[data-page="' + k + '"]');
    if (!exists) k = 'home';
    document.body.dataset.page = curPg = k;
    $$('.pg').forEach(p => p.hidden = p.dataset.page !== k);
    placeAll(); if (editing()) decorate();
    $$('#lgNav .lg-i[data-pg]').forEach(a => { const on = a.dataset.pg === k; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    $$('#lgNav [data-pgadd]').forEach(x => { x.dataset.pgadd = k; });
    if (lastPg && lastPg !== k) { scrollTo({ top: 0, behavior: 'instant' }); enter(k); }
    lastPg = k;
    requestAnimationFrame(() => moveInd(quiet));
    if (!quiet) { try { localStorage.setItem('mw.page', k); } catch (e) { } const on = $('#lgNav .lg-i.on'), nv = $('#lgNav'); if (on && nv && nv.scrollWidth > nv.clientWidth + 2) { const a = on.getBoundingClientRect(), b = nv.getBoundingClientRect(); nv.scrollBy({ left: (a.left + a.width / 2) - (b.left + b.width / 2), behavior: 'smooth' }); } }
  }
  // روح لصفحة (الرابط يبقى فيه مفتاح المزامنة)
  MW.go = pg => { try { const k = location.hash.match(/&k=[^&]*/); const want = '#/' + pg + (k ? k[0] : ''); if (location.hash !== want) location.hash = want; } catch (e) { } };
  addEventListener('hashchange', () => { const p = $('#lgPop'); if (p) p.hidden = true; renderNav(); });
  document.addEventListener('click', e => {
    const m = e.target.closest('[data-more]'); const p = $('#lgPop');
    if (m && p) { p.hidden = !p.hidden; return; }
    if (p && !p.hidden && !e.target.closest('#lgPop')) p.hidden = true;
  });
  addEventListener('resize', () => { const nav = $('#lgNav'); if (nav) { nav.dataset.sig = ''; renderNav(); } });
  addEventListener('resize', () => moveInd(true));

  // ---------- وضع التخصيص ----------
  const editing = () => document.body.classList.contains('editing');
  function decorateOne(el) {
    el.querySelector(':scope > .blk-tools')?.remove();
    const hidden = hid();
    const id = el.dataset.blk, isW = el.classList.contains('wdg');
    const off = hidden.includes(id);
    el.classList.toggle('blk-off', off);
    const t = document.createElement('div'); t.className = 'blk-tools';
    const inPage = !!el.closest('.pg');
    t.innerHTML = '<button type="button" data-mv="up" title="قبل">↑</button><button type="button" data-mv="down" title="بعد">↓</button>' +
      (inPage ? '' : '<button type="button" data-mv="right" title="العمود اليمين">→</button><button type="button" data-mv="left" title="العمود اليسار">←</button>') +
      (inPage ? '<button type="button" data-pin class="' + (isPinned(id) ? 'on' : '') + '" aria-pressed="' + isPinned(id) + '" title="' + (isPinned(id) ? 'في الرئيسية، اضغط تشيله منها' : 'حطّه في الرئيسية') + '">' + MWI('home') + '</button><select data-movepg title="انقل لصفحة" aria-label="انقل لصفحة">' + pagesList().filter(p => p.id !== 'home').map(p => '<option value="' + p.id + '"' + (p.id === homeOf(id) ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' : '') +
      ((isW || el.querySelector('[data-title]')) ? '<button type="button" data-ren title="غيّر الاسم"><svg><use href="#i-edit"/></svg></button>' : '') +
      (!inPage ? '<button type="button" data-unpin title="شيله من الرئيسية، ويبقى في صفحته">شيله</button>' : isW ? '<button type="button" data-rm title="احذف القسم"><svg><use href="#i-trash"/></svg></button>' : '<button type="button" data-hide>' + (off ? 'أظهر' : 'أخفِ') + '</button>');
    el.prepend(t);
  }
  function decorate() { $$('[data-blk] > .blk-tools').forEach(x => x.remove()); if (editing()) $$('.dash [data-blk], .pg [data-blk]').forEach(decorateOne); }
  function setEditing(on) {
    if (on === 'home') { MW.go('home'); on = true; }
    document.body.classList.toggle('editing', on);
    $('#editBar').hidden = !on;
    const hid = (D().theme && D().theme.hidden) || ['lec', 'exam'];
    $$('[data-blk]').forEach(el => { const off = hid.includes(el.dataset.blk); el.toggleAttribute('data-hidden-sec', off && !on); el.classList.toggle('blk-off', off && on); });
    decorate(); renderNav(); tidyCols();
  }

  // ---------- محرر الصفحة (اسم، أيقونة، ترتيب، إخفاء، حذف) ----------
  function editPage(k, isNew) {
    const pages = pagesList(); let p = pages.find(x => x.id === k);
    if (isNew) { p = { id: 'p' + Date.now().toString(36), name: '', icon: 'spark', custom: true }; }
    let dlg = $('#pageDlg');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'pageDlg'; dlg.className = 'sheet'; document.body.appendChild(dlg); }
    const i = pages.indexOf(p);
    dlg.innerHTML = '<form method="dialog" id="pageForm"><header class="sheet-h"><h2>' + (isNew ? 'صفحة جديدة' : 'تعديل الصفحة') + '</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>' +
      '<label>اسم الصفحة<input name="n" maxlength="18" value="' + esc(p.name) + '" placeholder="شغلي، بيتي، عائلتي…" required></label>' +
      '<div class="pe-l">الأيقونة</div><div class="pe-ic">' + PAGE_ICONS.map(ic => '<button type="button" data-ic="' + ic + '" class="' + (ic === p.icon ? 'on' : '') + '" aria-label="' + ic + '">' + MWI(ic) + '</button>').join('') + '</div>' +
      (isNew ? '' : '<div class="pe-row"><button type="button" class="btn sm ghost" data-mvp="-1"' + (i <= 0 ? ' disabled' : '') + '>→ قبل</button><button type="button" class="btn sm ghost" data-mvp="1"' + (i >= pages.length - 1 ? ' disabled' : '') + '>بعد ←</button>' +
        (k === 'home' ? '' : '<button type="button" class="btn sm ghost" data-hidep>' + (p.hidden ? 'أظهرها' : 'أخفِها') + '</button>') + (p.custom ? '<button type="button" class="btn sm ghost danger" data-delp>احذفها</button>' : '') + '</div>') +
      '<footer class="sheet-f"><button class="btn" value="ok">' + (isNew ? 'أنشئ الصفحة' : 'حفظ') + '</button></footer></form>';
    let icon = p.icon;
    dlg.onclick = e => {
      const b = e.target.closest('[data-ic]'); if (b) { icon = b.dataset.ic; dlg.querySelectorAll('[data-ic]').forEach(x => x.classList.toggle('on', x === b)); return; }
      const mv = e.target.closest('[data-mvp]'); if (mv) { const j = i + +mv.dataset.mvp; pages.splice(i, 1); pages.splice(j, 0, p); save(); dlg.close(); renderNav(); editPage(k); return; }
      if (e.target.closest('[data-hidep]')) { p.hidden = !p.hidden; save(); dlg.close(); renderNav(); if (p.hidden && curPage() === k) MW.go('home'); return; }
      if (e.target.closest('[data-delp]')) { if (!confirm('تحذف صفحة «' + p.name + '»؟ أقسامها ترجع لصفحاتها الأصلية.')) return; (D().widgets || []).forEach(w => { if (w.page === k) w.page = catOf(w); }); const bp = Object.assign({}, D().blkPg); Object.keys(bp).forEach(x => { if (bp[x] === k) delete bp[x]; }); D().blkPg = bp; D().pages = pages.filter(x => x !== p); const el = document.querySelector('.pg[data-page="' + k + '"]'); save(); dlg.close(); MW.go('home'); full(); if (el) { el.querySelectorAll('[data-blk]').forEach(x => pageGrid(homeOf(x.dataset.blk)).appendChild(x)); el.remove(); } full(); return; }
    };
    dlg.querySelector('#pageForm').onsubmit = e => {
      if (e.submitter && e.submitter.value === 'cancel') return;
      const n = e.target.n.value.trim(); if (!n) { e.preventDefault(); return; }
      p.name = n; p.icon = icon;
      if (isNew) { pages.push(p); pageGrid(p.id); MW.go(p.id); }
      save(); full();
    };
    dlg.showModal(); setTimeout(() => dlg.querySelector('input[name=n]').focus(), 50);
  }
  // تعديل الصفحة: في وضع التخصيص بضغطة، أو ضغطة طويلة / زر يمين في أي وقت
  document.addEventListener('click', e => {
    const np = e.target.closest('[data-newpage]'); if (np) { e.preventDefault(); editPage(null, true); return; }
    const a = e.target.closest('#lgNav .lg-i[data-pg]'); if (a && editing()) { e.preventDefault(); editPage(a.dataset.pg); return; }
    const h = e.target.closest('[data-pgedit]'); if (h) editPage(h.dataset.pgedit);
  }, true);
  document.addEventListener('contextmenu', e => { const a = e.target.closest('#lgNav .lg-i[data-pg]'); if (a) { e.preventDefault(); editPage(a.dataset.pg); } });
  let lpT = null;
  document.addEventListener('touchstart', e => { const a = e.target.closest('#lgNav .lg-i[data-pg]'); if (!a) return; lpT = setTimeout(() => { lpT = 'fired'; MW.util.vibrate(20); editPage(a.dataset.pg); }, 550); }, { passive: true });
  document.addEventListener('touchend', e => { if (lpT === 'fired') { e.preventDefault(); } clearTimeout(lpT); lpT = null; });
  document.addEventListener('touchmove', () => { clearTimeout(lpT); lpT = null; }, { passive: true });

  let selfSave = false;
  function save() { selfSave = true; try { S.save(); } finally { selfSave = false; } }
  function saveLayout(L) { D().layout = L; save(); placeAll(); decorate(); }
  function full() { fixHome(); renderWidgets(); applyTitles(); decorate(); }

  // ---------- الأحداث ----------
  function runAct(e, kind) {
    const el = e.target.closest('[data-a]'); if (!el) return false;
    const wel = el.closest('.wdg'); if (!wel) return false;
    const w = W(wel), T = w && REG[w.type]; if (!T || !T.act) return false;
    const fn = T.act[el.dataset.a]; if (!fn) return false;
    if (kind === 'click' && el.tagName === 'FORM') return false;
    if ((kind === 'input' || kind === 'change') && el !== e.target) return false;
    if (kind === 'click' && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.type !== 'checkbox' && el.type !== 'radio') return false;
    if (kind === 'input' && !(el.dataset.on || '').includes('input')) return false;
    if (kind === 'change' && el.dataset.on && !el.dataset.on.includes('change')) return false;
    if (kind === 'submit') e.preventDefault();
    const del = el.dataset.a === 'del' && w.type !== 'memories' ? [JSON.stringify(w), JSON.stringify(D().expenses || [])] : null;
    const r = fn(w, el, ctxFor(w), e);
    if (r === false) return true;
    save(); if (r !== 'quiet') renderOne(w, true);
    if (del && (del[0] !== JSON.stringify(w) || del[1] !== JSON.stringify(D().expenses || []))) MW.util.toast('انحذف', () => {
      const x = (D().widgets || []).find(y => y.id === w.id); if (!x) return; const o = JSON.parse(del[0]); let put = 0;
      // نرجّع المحذوف بس، واللي عدّلته بعده يبقى
      Object.keys(o).forEach(k => { if (!Array.isArray(o[k]) || !Array.isArray(x[k])) return; o[k].forEach((it, i) => { if (it && it.id != null && !x[k].some(y => y && y.id === it.id)) { x[k].splice(Math.min(i, x[k].length), 0, it); put++; } }); });
      if (!put) { Object.keys(x).forEach(k => { if (!(k in o)) delete x[k]; }); Object.assign(x, o); }
      const have = new Set((D().expenses || []).map(y => y.id)), back = JSON.parse(del[1]).filter(y => !have.has(y.id)); if (back.length) D().expenses = back.concat(D().expenses || []);
      save(); renderOne(x, true); if (T.feeds) MW.redraw(T.feeds, x);
    });
    if (T.feeds) setTimeout(() => MW.redraw(T.feeds, w), 0);
    return true;
  }
  document.addEventListener('click', e => {
    const tool = e.target.closest('.blk-tools button');
    if (tool) {
      e.preventDefault(); e.stopPropagation();
      const el = tool.closest('[data-blk]'), id = el.dataset.blk, L = layout();
      const name = () => { const w = W(el); return w ? w.title || REG[w.type].title : (D().titles || {})[id] || BLK[id][0]; };
      if ('pin' in tool.dataset) { const on = !isPinned(id); pin(id, on); save(); full(); MW.util.toast(on ? '«' + name() + '» صار في الرئيسية ✓' : 'شلته من الرئيسية'); return; }
      if ('unpin' in tool.dataset) { pin(id, false); save(); full(); MW.util.toast('شلته من الرئيسية. تلقاه في «' + pageMeta(homeOf(id)).name + '»', () => { pin(id, true); save(); full(); }); return; }
      if (el.closest('.pg') && tool.dataset.mv) {
        const pg = homeOf(id), ids = orderOf(pg), i = ids.indexOf(id), j = i + (tool.dataset.mv === 'up' ? -1 : 1);
        if (ids[j]) { ids[i] = ids[j]; ids[j] = id; D().pgOrd = Object.assign({}, D().pgOrd, { [pg]: ids }); save(); full(); } return;
      }
      const ci = L.findIndex(a => a.includes(id)), k = ci < 0 ? -1 : L[ci].indexOf(id), mv = ci < 0 ? '' : tool.dataset.mv; // أقسام الصفحات الثانية مو في ترتيب الرئيسية
      if (mv === 'up' && k > 0) { L[ci].splice(k, 1); L[ci].splice(k - 1, 0, id); return saveLayout(L); }
      if (mv === 'down' && k < L[ci].length - 1) { L[ci].splice(k, 1); L[ci].splice(k + 1, 0, id); return saveLayout(L); }
      if (mv === 'right' && ci > 0) { L[ci].splice(k, 1); L[ci - 1].push(id); return saveLayout(L); }
      if (mv === 'left' && ci < 3) { L[ci].splice(k, 1); L[ci + 1].push(id); return saveLayout(L); }
      if ('ren' in tool.dataset) {
        const w = W(el), h = el.querySelector('[data-title]');
        const cur = w ? (w.title || '') : (D().titles || {})[id] || (h && h.dataset.orig) || '';
        const v = prompt('اسم القسم:', cur); if (v == null) return;
        if (w) w.title = v.trim() || REG[w.type].title;
        else { D().titles = Object.assign({}, D().titles); if (v.trim()) D().titles[id] = v.trim(); else delete D().titles[id]; }
        save(); full(); return;
      }
      if ('rm' in tool.dataset) {
        const w = W(el); if (!w || !confirm('تحذف قسم «' + (w.title || REG[w.type].title) + '» وكل اللي فيه؟')) return;
        if (isPinned(w.id)) pin(w.id, false); D().widgets = D().widgets.filter(x => x.id !== w.id);
        save(); full(); return;
      }
      if ('hide' in tool.dataset) {
        const now = hid(); D().theme = Object.assign({}, D().theme, { hidden: now.includes(id) ? now.filter(x => x !== id) : now.concat(id) }); save(); setEditing(true); return;
      }
      return;
    }
    const add = e.target.closest('.add-blk'); if (add) { openHome(+add.dataset.col); return; }
    const hp = e.target.closest('[data-homepin]'); if (hp) { const [k, t] = hp.dataset.homepin.split(':'), w = k === 'w' && window.Put.need(t).w; pin(w ? w.id : t, true); save(); full(); if (!hp.closest('dialog')) MW.util.toast('حطيته في رئيستك ✓ ضيف غيره من زر «أضف»'); return; }
    if (e.target.closest('[data-homeall]')) { openHome(); return; }
    if (e.target.closest('[data-homeold]')) { const h = hid(), ex = (D().widgets || []).find(w => w.type === 'examcd'); OLD_HOME.forEach((a, i) => a.forEach(x => { if (x === 'exam' ? ex : !h.includes(x)) pin(x === 'exam' ? ex.id : x, true, i); })); D().homeV = 1; save(); full(); return; }
    const pga = e.target.closest('[data-pgadd]'); if (pga) { if (pga.dataset.pgadd === 'home') openHome(); else openAdd(pga.dataset.pgadd); return; }
    if (e.target.closest('#btnEdit')) { if (editing() || !MW.openDesigner) setEditing(!editing()); else MW.openDesigner('secs'); return; }
    if (e.target.closest('#editDone')) { setEditing(false); return; }
    if (e.target.closest('#editLook')) { setEditing(false); $('#btnSettings').click(); setTimeout(() => { const a = $('#appearance'); if (a) { let s = a.parentElement; while (s && s.scrollHeight <= s.clientHeight + 2) s = s.parentElement; if (s) s.scrollTo({ top: s.scrollTop + a.getBoundingClientRect().top - s.getBoundingClientRect().top - 8, behavior: 'smooth' }); } }, 120); return; }
    runAct(e, 'click');
  }, true);
  document.addEventListener('submit', e => { runAct(e, 'submit'); });
  document.addEventListener('input', e => { runAct(e, 'input'); });
  document.addEventListener('change', e => {
    const mp = e.target.closest('.blk-tools [data-movepg]');
    if (mp) { const w = W(mp); if (w) w.page = mp.value; else { const id = mp.closest('[data-blk]').dataset.blk; D().blkPg = Object.assign({}, D().blkPg, { [id]: mp.value }); } save(); full(); MW.util.toast('انتقل لـ«' + pageMeta(mp.value).name + '»'); return; }
    runAct(e, 'change');
  });

  // ---------- إضافة قسم ----------
  let addType = null, addCat = 'deen', addPage = null;
  function renderPicker() {
    $('#wCats').innerHTML = CATS.map(([k, n, ic]) => '<button type="button" data-wc="' + k + '" class="' + (k === addCat ? 'on' : '') + '">' + MWI(ic) + n + '</button>').join('');
    // الناقص أول وواضح، واللي عنده تحته بعلامة «موجود» ومكانه
    const L = Object.keys(BLK).filter(id => BLK[id][3] === addCat && id !== 'exam').map(id => ['b:' + id, BLK[id][0], BLK[id][1], MWHue(id) || 'var(--coral)', MWArt(id) || MWI(BLK[id][2])])
      .concat(Object.entries(REG).filter(([, v]) => v.cat === addCat).map(([k, v]) => [k, v.name, v.hint, v.hue, MWArt(k) || MWI(v.icon)])).map(x => x.concat([haveOf(x[0])]));
    const tile = ([k, n, h, hue, ic, have]) => '<button type="button" class="w-type' + (k === addType ? ' on' : '') + (have.length ? ' have' : '') + '" data-wt="' + k + '" aria-pressed="' + (k === addType) + '"><span class="w-ic" style="--wc:' + hue + '">' + ic + '</span>' + (have.length ? '<span class="w-hn"><b>' + n + '</b>' + (w => w ? '<small>' + w + '</small>' : '')(whereOf(have[0], n)) + '</span><i class="w-have" title="موجود عندك">' + (have.length > 1 ? '×' + NUM(have.length) : '') + MWI('check') + '</i>' : '<b>' + n + '</b><small>' + h + '</small>') + '</button>';
    const no = L.filter(x => !x[5].length), yes = L.filter(x => x[5].length), head = (t, a, x) => '<h3 class="w-th">' + t + '<span>' + NUM(a.length) + '</span>' + (x || '') + '</h3>';
    $('#wTypes').innerHTML = (no.length ? (yes.length ? head('ناقصك', no, '<button type="button" class="w-jump" data-wjump>' + MWI('check') + 'موجود عندك ' + NUM(yes.length) + '</button>') : '') + no.map(tile).join('') : '<p class="w-tall">كل أقسام «' + esc(CATS.find(c => c[0] === addCat)[1]) + '» عندك</p>') + (yes.length ? head('موجود عندك', yes) + yes.map(tile).join('') : '');
    // الموجود: نوديه له. والقوائم والملاحظات والعدادات عادي يكون عنده منها أكثر من وحدة
    const have = addType ? haveOf(addType) : [], many = addCat === 'basic', dup = have.length > 0 && !addType.startsWith('b:');
    $('#wCreate').hidden = have.length > 0 && !many; $('#wGo').hidden = !have.length; $('#wGo').classList.toggle('ghost', many); $('#wDup').hidden = !dup || many;
    $('#wTitle').closest('label').hidden = have.length > 0 && !many;
  }
  const haveOf = k => k.startsWith('b:') ? (shown(k.slice(2)) ? [k.slice(2)] : []) : k === 'lectures' && shown('lec') ? ['lec'] : k === 'examcd' && shown('exam') ? ['exam'] : (D().widgets || []).filter(w => w.type === k).map(w => w.id);
  function whereOf(id, name) { const w = widOf(id), t = w ? w.title : (D().titles || {})[id], own = t && t !== name && !(w && t === REG[w.type].title), p = homeOf(id); return esc([own && 'سمّيته «' + t + '»', p !== addCat && 'في صفحة ' + pageMeta(p).name].filter(Boolean).join(' · ')); }
  function goTo(id) { const p = homeOf(id); if (curPage() !== p) MW.go(p); setTimeout(() => { const el = blkEl(id); if (el) { showEl(el); el.classList.remove('w-pop'); void el.offsetWidth; el.classList.add('w-pop'); } }, 80); }
  function openAdd(page) {
    addType = null; addPage = page; if (CATS.some(x => x[0] === addPage)) addCat = addPage; $('#wTitle').value = ''; renderPicker();
    $('#widgetDlg').showModal();
  }
  $('#widgetDlg').addEventListener('click', e => {
    const c = e.target.closest('[data-wc]'); if (c) { addCat = c.dataset.wc; addType = null; renderPicker(); return; }
    const b = e.target.closest('[data-wt]'); if (b) { addType = b.dataset.wt; renderPicker(); $('#wTitle').placeholder = 'الاسم: ' + (addType.startsWith('b:') ? BLK[addType.slice(2)][0] : REG[addType].title); const f = $('#wTypes [data-wt="' + addType + '"]'); if (f) f.focus({ preventScroll: true }); }
    if (e.target.closest('[data-wjump]')) { const h = $('#wTypes').querySelectorAll('.w-th')[1]; if (h) h.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    if (e.target.closest('#wGo') && addType) { const id = haveOf(addType)[0]; $('#widgetDlg').close(); if (id) goTo(id); }
  });
  $('#widgetForm').addEventListener('submit', e => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    if (!addType) { e.preventDefault(); MW.util.toast('اختر نوع القسم أول'); return; }
    const name = $('#wTitle').value.trim();
    if (addType.startsWith('b:')) {
      const id = addType.slice(2); D().theme = Object.assign({}, D().theme, { hidden: hid().filter(x => x !== id) });
      if (addPage && addPage !== homeOf(id)) D().blkPg = Object.assign({}, D().blkPg, { [id]: addPage });
      if (name) D().titles = Object.assign({}, D().titles, { [id]: name });
      save(); full(); goTo(id); return;
    }
    const T = REG[addType], first = !(D().widgets || []).some(w => w.type === addType);
    const w = { id: uid(), type: addType, title: name || T.title, page: addPage || T.cat };
    // طفاه من قبل وفيه بياناته؟ يرجع زي ما كان
    const back = first && ((D().offW || {})[addType] || []).length ? window.Put.turn(addType, true) : null;
    if (back) { back.page = w.page; if (name) back.title = name; save(); full(); goTo(back.id); return; }
    if (T.init) T.init(w, ctxFor(w));
    (D().widgets = D().widgets || []).push(w);
    save(); full(); goTo(w.id);
  });

  // ---------- وش تبي في رئيستك؟ ----------
  // القسم نفسه ينحط في الرئيسية (مو نسخة ثانية)، والمطفي يشتغل لما تختاره
  let hCol = null, hCat = 'prod';
  function homePick() {
    const d = $('#homeDlg'), ids = Object.keys(BLK).filter(id => homeOf(id) === hCat && (id !== 'exam' || shown(id))), L = [];
    ids.forEach(id => L.push([isPinned(id), 'b:' + id, (D().titles || {})[id] || BLK[id][0], BLK[id][1], MWHue(id) || 'var(--coral)', MWArt(id) || MWI(BLK[id][2])]));
    (D().widgets || []).filter(w => REG[w.type] && pageOf(w) === hCat).forEach(w => { const T = REG[w.type]; L.push([isPinned(w.id), 'i:' + w.id, w.title || T.title, T.hint, T.hue, MWArt(w.type) || MWI(T.icon)]); });
    Object.keys(REG).filter(k => REG[k].cat === hCat && !(D().widgets || []).some(w => w.type === k) && (k !== 'lectures' || !shown('lec'))).forEach(k => { const T = REG[k]; L.push([false, 'w:' + k, T.title, T.hint, T.hue, MWArt(k) || MWI(T.icon)]); });
    const pgs = pagesList().filter(p => p.id !== 'home' && (CATS.some(c => c[0] === p.id) || filled().has(p.id))), extra = CATS.filter(c => !pgs.some(p => p.id === c[0])).map(c => ({ id: c[0], name: c[1], icon: c[2] }));
    d.querySelector('.w-cats').innerHTML = pgs.concat(extra).map(p => '<button type="button" data-hc="' + p.id + '" class="' + (p.id === hCat ? 'on' : '') + '">' + MWI(p.icon) + esc(p.name) + '</button>').join('');
    d.querySelector('.w-types').innerHTML = L.map(([on, v, n, h, hue, ic]) => '<button type="button" class="w-type' + (on ? ' on' : '') + '" data-hv="' + v + '" aria-pressed="' + on + '"><span class="w-ic" style="--wc:' + hue + '">' + ic + '</span><b>' + esc(n) + '</b><small>' + esc(h) + '</small></button>').join('') || '<div class="empty">ما فيه أقسام هنا</div>';
    const n = pins().length; d.querySelector('[data-hn]').textContent = n ? (n === 1 ? 'قسم واحد' : n === 2 ? 'قسمين' : n + (n < 11 ? ' أقسام' : ' قسم')) + ' في رئيستك' : 'اضغط على القسم وينحط في رئيستك';
  }
  function openHome(col) {
    hCol = col == null ? null : col; let d = $('#homeDlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'homeDlg'; d.className = 'sheet'; d.setAttribute('aria-labelledby', 'homeDlgT');
      d.innerHTML = '<form method="dialog"><header class="sheet-h"><h2 id="homeDlgT">وش تبي في رئيستك؟</h2><button class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header><div class="w-cats"></div><div class="w-types"></div><footer class="sheet-f"><span class="muted" data-hn aria-live="polite"></span><button class="btn">تم</button></footer></form>';
      document.body.appendChild(d);
      d.addEventListener('click', e => {
        if (e.target === d) return d.close();
        const c = e.target.closest('[data-hc]'); if (c) { hCat = c.dataset.hc; const x = d.querySelector('.w-cats').scrollLeft; homePick(); d.querySelector('.w-cats').scrollLeft = x; return; }
        const b = e.target.closest('[data-hv]'); if (!b) return; const [k, v] = b.dataset.hv.split(':'), id = k === 'w' ? window.Put.need(v).w.id : v, top = d.querySelector('.w-types').scrollTop;
        pin(id, !isPinned(id), hCol); save(); full(); homePick(); d.querySelector('.w-types').scrollTop = top; const f = d.querySelector('[data-hv$=":' + id + '"]'); if (f) f.focus({ preventScroll: true });
      });
    }
    homePick(); d.showModal();
  }

  // تحديث من جهاز ثاني أو من الوكيل
  S.onChange(() => {
    tidyCols();
    if (selfSave) return;
    full();
    const k = curPage(); if (document.body.dataset.page !== k) showPage(k, true);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && editing() && !document.querySelector('dialog[open]')) setEditing(false); });

  // مؤقتات الأقسام الحية
  let ticks = 0;
  setInterval(() => {
    ticks++;
    (D().widgets || []).forEach(w => { const T = REG[w.type]; if (T && T.tick && ticks % T.tick === 0) { const el = blkEl(w.id); if (!el || el._dirty || el._down || typing(el) || (T.live && !T.live(w))) return; renderOne(w); } });
  }, 1000);
  setInterval(full, 10 * 60 * 1000);

  MW.refresh = full;
  // ---------- الربط ----------
  // أي قسم عنده today(w, ctx) يطلع شغله في «يومك». والقسم اللي عنده feeds يحدّث الأقسام المربوطة فيه
  MW.redraw = (types, except) => (D().widgets || []).forEach(w => {
    if (w === except || !types.includes(w.type)) return;
    renderOne(w);
  });
  MW.today = () => (D().widgets || []).flatMap(w => {
    const T = REG[w.type]; if (!T || !T.today) return [];
    try { return (T.today(w, ctxFor(w)) || []).map(x => Object.assign({ w: w.id, hue: T.hue, ic: MWI(T.icon), p: { wird: 1, budget: 2 }[w.type] || 3 }, x)); } catch (e) { console.error('today ' + w.type, e); return []; }
  });
  MW.run = (id, act, el) => {
    const w = (D().widgets || []).find(x => x.id === id), T = w && REG[w.type]; if (!T || !T.act || !T.act[act]) return;
    if (T.act[act](w, el, ctxFor(w)) === false) return;
    save(); renderOne(w, true); if (T.feeds) MW.redraw(T.feeds, w);
    const l = el.getAttribute('aria-label'); if (l) MW.util.toast('✓ ' + l);
  };
  MW.open = id => {
    const pg = homeOf(id); if (!pg) return; if (curPage() !== pg && !(curPg === 'home' && isPinned(id))) MW.go(pg);
    setTimeout(() => { const el = blkEl(id); if (!el) return; showEl(el); el.classList.remove('w-pop'); void el.offsetWidth; el.classList.add('w-pop'); }, 80);
  };
  MW.setEditing = setEditing;
  // الرئيسية: للمساعد والمصمّم
  MW.pin = pin; MW.isPinned = isPinned; MW.openHome = openHome; MW.homeOf = homeOf;
  MW.blocks = () => Object.keys(BLK).filter(id => id !== 'exam' || shown(id) || !(D().widgets || []).some(w => w.type === 'examcd')).map(id => ({ id, name: (D().titles || {})[id] || BLK[id][0], hint: BLK[id][1], icon: BLK[id][2], page: homeOf(id), on: shown(id) }));
  MW.pages = () => { const f = filled(); return pagesList().filter(p => p.id === 'home' || !CATS.some(c => c[0] === p.id) || f.has(p.id)); };
  MW.pageName = k => pageMeta(k).name;
  MW.blkName = id => BLK[id] ? BLK[id][0] : '';
  // الأقسام تسجل نفسها في ملفات widgets/*.js بعد هذا الملف، ثم نرسم
  window.addEventListener('DOMContentLoaded', full);
  if (document.readyState !== 'loading') setTimeout(full, 0);
})();
