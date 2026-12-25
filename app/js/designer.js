/* ============ المصمّم: نفس أدوات الاستوديو، داخل موقع الشخص وداخل الاستوديو ============
   MadarDesigner.create({ win, root, mode: 'studio' | 'app', toast, footer(key), onArrange })
   - win: نافذة موقع الشخص (فيها Store و Brand و MW و Sync)
   - root: العنصر اللي نرسم فيه (ممكن يكون في مستند ثاني، مثل لوحة الاستوديو)
   كل الأزرار data-dz="فعل" data-v="قيمة"، وكل الحقول data-dz-in="اسم"، عشان ما نتصادم مع الموقع. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NUM = n => String(n).replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660);
  const firstName = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); return /^(عبد|أبو|ابو|أم|ام)$/.test(w[0] || '') && w[1] ? w[0] + ' ' + w[1] : (w[0] || ''); };

  // ألوان مصغرة لكل خلفية (للبطاقات)
  const SCENE_BG = {
    night: ['linear-gradient(180deg,#050b1f,#122a58 70%,#1d4078)', '190,214,255'], sunset: ['linear-gradient(180deg,#160c2c,#5a2356 45%,#a33f57 70%,#f4a35c)', '255,214,196'],
    aurora: ['radial-gradient(70% 40% at 40% 30%,rgba(80,255,170,.55),transparent 70%),radial-gradient(50% 30% at 70% 40%,rgba(190,110,255,.45),transparent 70%),linear-gradient(180deg,#020a12,#0a2e36)', '190,255,230'],
    galaxy: ['radial-gradient(60% 50% at 70% 30%,rgba(140,70,220,.6),transparent 70%),radial-gradient(50% 40% at 20% 80%,rgba(230,80,170,.4),transparent 70%),#0b0618', '225,205,255'],
    mesh: ['radial-gradient(60% 60% at 20% 20%,var(--m2),transparent 65%),radial-gradient(60% 60% at 80% 60%,var(--m3),transparent 65%),var(--m1)', '255,255,255'],
    dunes: ['radial-gradient(60% 35% at 50% 80%,rgba(255,190,120,.7),transparent 70%),linear-gradient(180deg,#1c1030,#8a4136 60%,#f2b56b)', '255,225,195'],
    rose: ['radial-gradient(70% 50% at 80% 10%,rgba(255,180,170,.45),transparent 60%),linear-gradient(160deg,#2a1520,#7a4049 70%,#a8645e)', '255,220,225'],
    forest: ['linear-gradient(180deg,#0b1913,#1b3b2c 70%,#24503a)', '205,240,215'], ocean: ['linear-gradient(180deg,#041a2b,#0a4f6e 70%,#11708f)', '200,235,255'],
    sea: ['radial-gradient(70% 40% at 50% 0%,rgba(120,230,255,.5),transparent 70%),linear-gradient(180deg,#0a5a6e,#032332 70%,#01131c)', '190,245,255'],
    mono: ['#000', '255,255,255'], color: ['var(--cc)', '255,255,255'], light: ['linear-gradient(180deg,#f8f3ec,#f1e7da)', '60,40,20'],
    paper: ['radial-gradient(70% 50% at 10% 0%,rgba(255,220,180,.6),transparent 60%),#f4efe6', '60,40,20'], daysky: ['linear-gradient(180deg,#8fc3ff,#e6f2ff)', '30,60,110'],
    photo: ['var(--ph) center/cover', '255,255,255'], pattern: ['var(--pt) 0 0/28px 28px, var(--cc)', '255,255,255'], image: ['repeating-linear-gradient(45deg,#333 0 8px,#444 8px 16px)', '255,255,255']
  };
  function mini(p, rich, who) {
    const [sc, tr] = SCENE_BG[p.bg] || SCENE_BG.night;
    const style = '--sc:' + sc + ';--tr:' + tr + ';--ac:' + p.accent + (p.m1 ? ';--m1:' + p.m1 + ';--m2:' + p.m2 + ';--m3:' + p.m3 : '') + (p.color ? ';--cc:' + p.color : '') + (p.thumb ? ';--ph:url(' + p.thumb + ')' : '');
    if (!rich) return '<div class="mini" style="' + style + '"><div class="mh"><i></i><s></s></div><div class="mc big"><u></u><u></u><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u></div></div>';
    const beads = [...Array(24)].map((_, i) => { const a = i / 24 * 6.283 - 1.57; return '<circle cx="' + (30 + 22 * Math.cos(a)).toFixed(1) + '" cy="' + (30 + 22 * Math.sin(a)).toFixed(1) + '" r="2.6" fill="' + (i < 15 ? 'var(--ac)' : 'rgba(var(--tr),.25)') + '"/>'; }).join('');
    return '<div class="mini rich" style="' + style + '"><div class="mh"><i></i><b>صباح الخير يا ' + esc(who || 'سارة') + '</b></div>' +
      '<div class="mc big"><small>الجاي</small><b>اجتماع الفريق</b><em>بعد 40 دقيقة</em><div class="pr"><span>الظهر <b>12:11</b></span><span>العصر <b>3:19</b></span><span>المغرب <b>5:40</b></span></div></div>' +
      '<div class="mc"><svg viewBox="0 0 60 60">' + beads + '<text x="30" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ac)">21</text></svg></div>' +
      '<div class="mc"><small>الماء</small><div class="cups">' + [...Array(8)].map((_, i) => '<i class="' + (i < 5 ? 'f' : '') + '"></i>').join('') + '</div></div>' +
      '<div class="mc"><small>الراتب</small><b class="n">8 أيام</b></div><div class="mc"><small>خطواتي</small><b class="n">6.2K</b></div></div>';
  }

  const COLORS = ['#7fb8ff', '#9d8bff', '#ff8fc7', '#ff6f6f', '#ff9a62', '#ffd28a', '#f2e86d', '#7be0a6', '#2fd5c5', '#4d8bff', '#ffffff', '#1a1a2e'];
  const CNAME = { '#7fb8ff': 'أزرق سماوي', '#9d8bff': 'بنفسجي', '#ff8fc7': 'وردي', '#ff6f6f': 'أحمر', '#ff9a62': 'برتقالي', '#ffd28a': 'ذهبي', '#f2e86d': 'أصفر', '#7be0a6': 'نعناعي', '#2fd5c5': 'فيروزي', '#4d8bff': 'أزرق', '#ffffff': 'أبيض', '#1a1a2e': 'كحلي غامق', '#000000': 'أسود', '#1b1f3a': 'كحلي', '#3a2f7a': 'بنفسجي غامق', '#2a1636': 'عنابي غامق', '#0c2a22': 'أخضر غامق', '#052233': 'أزرق بحري' };
  const ICON_BG = ['#1b1f3a', '#3a2f7a', '#000000', '#2a1636', '#0c2a22', '#052233', '#ffffff', '#ffd28a', '#ff8fc7', '#9d8bff', '#7fb8ff', '#7be0a6'];
  const ICON_FG = ['#ffffff', '#ffd28a', '#7fb8ff', '#ff8fc7', '#7be0a6', '#1a1a2e'];
  const CATSUI = [['deen', 'أذكاري', 'crescent', 'تسبيح، ورد، أذكار، كهف، صيام، قبلة'], ['prod', 'إنتاجيتي', 'timer', 'تركيز، أهم 3، خطة الأسبوع، أهداف'], ['health', 'صحتي', 'leaf', 'ماء، نوم، خطوات، أدوية، وزن'], ['money', 'فلوسي', 'wallet', 'مصاريف، ميزانية، راتب، اشتراكات'],
    ['fun', 'هواياتي', 'spark', 'مباريات، كتب، عجلة، عداد، ذكريات'], ['life', 'حياتي', 'cart', 'مقاضي، طقس، سيارة، وثائق'], ['study', 'دراستي', 'cap', 'محاضرات، اختبار، جدول، معدل'], ['creator', 'صناع المحتوى', 'users', 'متابعين، جدول نشر، سكربت، إعلانات']];
  const GROUPS = CATSUI.concat([['basic', 'أساسي', 'note']]);
  const SVG = {
    safari: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>',
    chrome: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5h8.2M9 13.8 4.9 6.6M15 13.8l-4.1 7.1"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5v10h14V11h-1"/></svg>',
    addsq: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>',
    install: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6M9 10.5l3 3 3-3M8 21h8"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    arrange: '<svg viewBox="0 0 24 24"><path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3"/></svg>'
  };

  function create(o) {
    let A = o.win; const root = o.root, doc = root.ownerDocument, mode = o.mode || 'app';
    const D = () => A.Store.data, save = () => A.Store.save();
    const T = () => D().theme || (D().theme = {});
    const B = () => A.Brand.brand();
    const toast = o.toast || (t => A.MW && A.MW.util.toast(t));
    const qa = s => [...root.querySelectorAll(s)], q = s => root.querySelector(s);
    const setBrand = patch => { D().brand = Object.assign({}, D().brand || {}, patch); save(); };
    const pu = (k, c) => A.Brand.patternURL(k, c).replace(/"/g, "'");
    const ua = navigator.userAgent, isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
    let key = null, open = null, fontTarget = 'ui', lastUndo = null;
    let plat = isIOS ? 'ios' : /Android/.test(ua) ? 'android' : mode === 'studio' ? 'ios' : 'desktop';

    // ---------- قطع صغيرة ----------
    const dots = (act, cur, list) => (list || COLORS).map(c => '<button type="button" class="dz-dot' + (String(cur).toLowerCase() === c ? ' on' : '') + '" style="background:' + c + '" data-dz="' + act + '" data-v="' + c + '" aria-label="' + (CNAME[c] || c) + '"></button>').join('');
    const pick = (name, val, label) => '<label class="dz-cpick" title="' + (label || 'لون من اختيارك') + '"><input type="color" data-dz-in="' + name + '" value="' + esc(val) + '" aria-label="' + (label || 'لون من اختيارك') + '"><span style="background:' + esc(val) + '"></span></label>';
    const seg = (act, items, cur, extra) => '<span class="dz-seg" role="group">' + items.map(([v, n]) => '<button type="button" data-dz="' + act + '" data-v="' + v + '"' + (extra || '') + ' class="' + (String(cur) === String(v) ? 'on' : '') + '" aria-pressed="' + (String(cur) === String(v)) + '">' + n + '</button>').join('') + '</span>';
    const rng = (label, k, min, max, step, val) => '<label class="dz-rng"><span>' + label + '</span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" data-dz-in="rg" data-k="' + k + '" value="' + val + '"></label>';
    const card = (p, cur) => '<button type="button" class="dz-tcard' + (cur === p.id ? ' on' : '') + '" data-dz="preset" data-v="' + p.id + '"><div class="dz-tv">' + mini(p) + '</div><span>' + esc(p.name) + '</span></button>';
    const presetById = id => { if (id.startsWith('photo-')) { const p = A.Brand.PHOTOS.find(x => 'photo-' + x.id === id); return p && { id, name: p.name, bg: 'photo', accent: p.accent, thumb: p.thumb }; } return A.Brand.PRESETS.find(p => p.id === id); };

    // ---------- الأقسام: كلها في قائمة وحدة، وكل قسم له زر تشغيل ----------
    const hid = () => T().hidden || ['lec', 'exam'];
    const blks = c => A.MW.blocks().filter(b => b.page === c && (b.id !== 'exam' || b.on)); // «الامتحان» القديم: عدّاد الاختبارات يكفي عنه
    const typesOf = c => Object.keys(A.MW.all()).filter(k => A.MW.get(k).cat === c && (k !== 'lectures' || isOn(k) || hid().includes('lec')));
    const isOn = t => (D().widgets || []).some(w => w.type === t);
    const turn = (t, on) => A.Put.turn(t, on);
    const setHid = h => { T().hidden = h; };
    const lecOn = () => A.MW.blocks().some(b => b.id === 'lec' && b.on), lecAll = () => A.MW.blocks().some(b => b.id === 'lec');
    const grpOn = c => { const t = typesOf(c).filter(isOn); return blks(c).filter(b => b.on).length + t.length - (t.includes('lectures') && lecOn() ? 1 : 0); };
    const grpAll = c => { const t = typesOf(c); return blks(c).length + t.length - (t.includes('lectures') && lecAll() ? 1 : 0); }; // المحاضرات قسم واحد بشكلين
    function turnGroup(c, on) { const b = blks(c).map(x => x.id); setHid(hid().filter(x => !b.includes(x)).concat(on ? [] : b)); typesOf(c).forEach(t => { if (!(on && t === 'lectures' && !isOn(t) && !((D().offW || {}).lectures || []).length)) turn(t, on); }); }
    // موقع جديد: كل الأقسام مضافة في صفحاتها والرئيسية فاضية، وهو يختار لها
    function seed() {
      const d = D(); if (d.seeded || (d.widgets || []).length || (d.name || '').trim() || d.events.length || d.tasks.length) return;
      d.seeded = 1; d.homeV = 1; setHid(['exam']); GROUPS.forEach(([c]) => turnGroup(c, true)); save();
    }
    const LITE = { blk: ['next', 'tasks', 'habits', 'pray', 'cal'], wt: ['water', 'countdown', 'expenses'] };
    const fresh = () => { const d = D(); return !d.events.length && !d.tasks.length && !(d.expenses || []).length; };
    const isLite = () => GROUPS.every(([c]) => blks(c).every(b => b.on === LITE.blk.includes(b.id)) && typesOf(c).every(t => isOn(t) === LITE.wt.includes(t)));
    function lite() {
      GROUPS.forEach(([c]) => { typesOf(c).forEach(t => turn(t, LITE.wt.includes(t))); }); setHid(['lec', 'exam'].concat(GROUPS.flatMap(([c]) => blks(c).map(b => b.id))).filter((x, i, a) => a.indexOf(x) === i && !LITE.blk.includes(x)));
      ['next', 'pray', 'tasks', 'water', 'habits', 'countdown', 'expenses', 'cal'].forEach(k => { const w = LITE.wt.includes(k) && (D().widgets || []).find(x => x.type === k); if (w || LITE.blk.includes(k)) A.MW.pin(w ? w.id : k, true); });
    }
    const start = (on, all) => { if (mode !== 'studio' || !fresh()) return ''; const l = isLite(), b = (v, t, s, c) => '<button type="button" data-dz="' + v + '" class="' + (c ? 'on' : '') + '" aria-pressed="' + c + '"><b>' + t + '</b><small>' + s + '</small></button>'; return '<div class="dz-start" role="group" aria-label="كيف تبي تبدأ">' + b('lite', 'خفيف', '8 أقسام أساسية جاهزة في رئيستك', l) + b('allon', 'كل الأقسام', NUM(all) + ' قسم في صفحاتها، وتطفي اللي ما تبيه', on === all) + '</div>'; };
    const sw = on => '<i class="dz-sw' + (on ? ' on' : '') + '" aria-hidden="true"></i>';
    function secs() {
      const all = GROUPS.reduce((s, [c]) => s + grpAll(c), 0), on = GROUPS.reduce((s, [c]) => s + grpOn(c), 0);
      const row = (act, id, name, hint, pic, hue, v, pid) => '<div class="dz-srow"><button type="button" role="switch" class="dz-sec' + (v ? ' on' : '') + '" data-dz="' + act + '" data-v="' + id + '" aria-checked="' + v + '" style="--wc:' + hue + '"><span class="dz-pic">' + pic + '</span><span class="dz-ct"><b>' + esc(name) + '</b><small>' + esc(hint) + '</small></span>' + sw(v) + '</button><button type="button" class="dz-pinb' + (v && pid && A.MW.isPinned(pid) ? ' on' : '') + '" data-dz="pin" data-v="' + act + ':' + id + '" aria-pressed="' + !!(v && pid && A.MW.isPinned(pid)) + '" aria-label="' + esc(name) + ' في الرئيسية" title="في الرئيسية">' + A.MWI('home') + '</button></div>';
      return '<h2>الأقسام</h2><p class="dz-lead">' + (on === all ? 'كل الأقسام شغالة في صفحاتها. طفّ اللي ما تبيه، وزر البيت يحط القسم في رئيستك.' : 'شغّل اللي تبيه وطفّ الباقي، ويرجع باللي كتبته فيه. وزر البيت يحط القسم في رئيستك.') + '</p>' + start(on, all) +
        '<div class="dz-sum"><span><b>' + NUM(on) + '</b> من ' + NUM(all) + ' شغالة</span>' + (on < all ? '<button type="button" class="dz-btn dz-gh dz-sm" data-dz="allon">شغّل الكل</button>' : '') + (mode === 'app' ? '<button type="button" class="dz-btn dz-gh dz-sm" data-dz="arrange">' + SVG.arrange + 'رتّبها</button>' : '') + '</div>' +
        '<nav class="dz-jump" aria-label="المجموعات">' + GROUPS.map(([c, n, ic]) => '<button type="button" data-dz="jump" data-v="' + c + '"' + (c === (open || GROUPS[0][0]) ? ' class="on"' : '') + '>' + A.MWI(ic) + n + '</button>').join('') + '</nav>' +
        GROUPS.map(([c, n, ic]) => {
          const k = grpOn(c), m = grpAll(c);
          return '<section class="dz-grp" data-grp="' + c + '"><header><h3>' + A.MWI(ic) + '' + n + '<small>' + NUM(k) + ' من ' + NUM(m) + '</small></h3><button type="button" class="dz-all" data-dz="grp" data-v="' + c + '">' + (k === m ? 'طفّ الكل' : 'شغّل الكل') + '</button></header>' +
            (blks(c).map(b => row('blk', b.id, b.name, b.hint, A.MWArt(b.id) || A.MWI(b.icon), A.MWHue(b.id) || 'var(--dz-acc)', b.on, b.id)).join('') + typesOf(c).map(t => { const d = A.MW.get(t), w = (D().widgets || []).find(x => x.type === t); return row('wt', t, (w && w.title) || d.title, d.hint, A.MWArt(t) || A.MWI(d.icon), d.hue, !!w, w && w.id); }).join('')) + '</section>';
        }).join('');
    }
    const scroller = () => root.scrollHeight > root.clientHeight + 4 && /auto|scroll/.test(doc.defaultView.getComputedStyle(root).overflowY) ? root : null;
    function mark(c) { open = c; qa('.dz-jump button').forEach(b => { const on = b.dataset.v === c; if (on !== b.classList.contains('on')) { b.classList.toggle('on', on); if (on) { const n = b.parentElement, r = b.getBoundingClientRect(), p = n.getBoundingClientRect(); n.scrollBy({ left: r.left + r.width / 2 - p.left - p.width / 2, behavior: 'smooth' }); } } }); }
    let jumping = 0;
    root.addEventListener('scroll', () => { if (key !== 'secs' || Date.now() < jumping) return; const top = root.getBoundingClientRect().top + 90, g = qa('.dz-grp').filter(x => x.getBoundingClientRect().top <= top).pop(); if (g) mark(g.dataset.grp); }, { passive: true });
    function jump(c) {
      const g = q('[data-grp="' + c + '"]'), s = scroller(); if (!g) return; jumping = Date.now() + 700; mark(c);
      if (s) s.scrollTo({ top: s.scrollTop + g.getBoundingClientRect().top - s.getBoundingClientRect().top - 66, behavior: 'smooth' }); else g.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showPage(c);
    }
    function reKeep(act, v) { re(); const b = q('[data-dz="' + act + '"][data-v="' + v + '"]'); if (b) b.focus({ preventScroll: true }); }

    // ---------- الثيم ----------
    function theme() {
      const cur = T().preset, PRESETS = A.Brand.PRESETS;
      const mine = (D().myThemes || []).map(m => ({ id: m.id, name: m.name, bg: m.theme.bg, accent: m.theme.accent, m1: m.theme.m1, m2: m.theme.m2, m3: m.theme.m3, color: m.theme.color, thumb: m.theme.bg === 'photo' ? (A.Brand.PHOTOS.find(x => x.id === m.theme.photo) || {}).thumb : null }));
      const photos = A.Brand.PHOTOS.map(p => ({ id: 'photo-' + p.id, name: p.name, bg: 'photo', accent: p.accent, thumb: p.thumb }));
      const POP = ['photo-coast', 'night-gold', 'photo-lake', 'sunset-pink', 'aurora-green', 'mesh-candy'];
      const groups = []; PRESETS.forEach(p => { let g = groups.find(x => x.bg === p.bg); if (!g) groups.push(g = { bg: p.bg, list: [] }); g.list.push(p); });
      const grid = l => '<div class="dz-grid dz-themes">' + l.filter(Boolean).map(p => card(p, cur)).join('') + '</div>';
      return '<h2>الثيم</h2><p class="dz-lead">' + NUM(PRESETS.length + photos.length) + ' ثيم: مشاهد طبيعة هادئة وألوان. اضغط وشوف موقعك يتغير.</p>' +
        (mine.length ? '<h3>ثيماتي</h3>' + grid(mine) : '') +
        '<h3>الأكثر استخدامًا</h3>' + grid(POP.map(presetById)) +
        '<h3>مشاهد من الطبيعة</h3>' + grid(photos) +
        groups.map(g => '<h3>' + A.Brand.SCENES[g.bg].name + '</h3>' + grid(g.list)).join('') +
        '<p class="dz-hint">تبي ثيم خاص فيك؟ صممه في «الخلفية» واضغط «احفظ كثيم».</p>';
    }

    // ---------- الخلفية ----------
    function bg() {
      const t = T(), sc = A.Brand.SCENES, fx = t.fx || {};
      const ph0 = A.Brand.PHOTOS.find(p => p.id === t.photo) || A.Brand.PHOTOS[0];
      const fxv = v => v === true ? 'on' : v === false ? 'off' : 'auto';
      return '<h2>الخلفية</h2><p class="dz-lead">اختر الجو اللي يريحك، وعدّل كل التفاصيل.</p><div class="dz-grid dz-scenes">' + Object.keys(sc).map(s => {
        const [g] = SCENE_BG[s] || SCENE_BG.night;
        return '<button type="button" class="dz-tcard' + (t.bg === s ? ' on' : '') + '" data-dz="scene" data-v="' + s + '"><div class="dz-tv sq" style="background:' + g + ';--m1:' + (t.m1 || '#22163f') + ';--m2:' + (t.m2 || '#ff6aa2') + ';--m3:' + (t.m3 || '#6a8bff') + ';--cc:' + (t.color || '#141a33') + ';--ph:url(' + ph0.thumb + ');--pt:' + pu('islamic', 'rgba(255,255,255,.3)') + '"></div><span>' + sc[s].name + '</span></button>';
      }).join('') + '</div>' +
        (t.bg === 'photo' ? '<h3>المشهد</h3><div class="dz-grid dz-photos">' + A.Brand.PHOTOS.map(p => '<button type="button" class="dz-phc' + (ph0.id === p.id ? ' on' : '') + '" data-dz="photo" data-v="' + p.id + '" style="background-image:url(' + p.thumb + ')"><span>' + p.name + '</span></button>').join('') + '</div>' +
          rng('تغبيش', 'blur', 0, 24, 1, t.blur || 0) + rng('تعتيم', 'dim', 0, .8, .05, t.dim ?? .35) : '') +
        (t.bg === 'pattern' ? '<h3>النقشة</h3><div class="dz-grid dz-photos">' + Object.entries(A.Brand.PATTERNS).map(([id, p]) => '<button type="button" class="dz-phc' + ((t.pattern || 'islamic') === id ? ' on' : '') + '" data-dz="pat" data-v="' + id + '" style="background:' + pu(id, 'rgba(255,255,255,.55)') + ' 0 0/' + Math.min(p.size, 46) + 'px, ' + (t.color || '#141a33') + '"><span>' + p.name + '</span></button>').join('') + '</div>' +
          '<div class="dz-row"><span class="dz-lbl">لون الخلفية</span>' + pick('bgc', t.color || '#141a33', 'لون الخلفية') + '<span class="dz-lbl">لون النقشة</span>' + pick('patc', toHex(t.patColor) || '#ffffff', 'لون النقشة') + '</div>' +
          rng('حجم النقشة', 'patScale', .5, 2.5, .1, t.patScale || 1) : '') +
        (t.bg === 'mesh' ? '<h3>ألوان التدرج</h3><div class="dz-row">' + pick('m1', t.m1 || '#22163f', 'اللون 1') + pick('m2', t.m2 || '#ff6aa2', 'اللون 2') + pick('m3', t.m3 || '#6a8bff', 'اللون 3') + '</div>' : '') +
        (t.bg === 'color' ? '<h3>اللون</h3><div class="dz-row">' + pick('bgc', t.color || '#101b3a', 'لون الخلفية') + '</div>' : '') +
        (t.bg === 'image' ? '<h3>صورتك</h3><label class="dz-btn dz-gh">اختر صورة من جهازك<input type="file" data-dz-in="img" accept="image/*" hidden></label><p class="dz-hint">الصورة تنحفظ في هذا الجهاز بس.</p>' + rng('تعتيم', 'dim', 0, .8, .05, t.dim ?? .35) : '') +
        '<h3>المؤثرات</h3>' + [['stars', 'النجوم'], ['aurora', 'الشفق'], ['ridge', 'الجبال']].map(([k, n]) => '<div class="dz-fx"><span class="dz-lbl">' + n + '</span>' + seg('fx', [['auto', 'تلقائي'], ['on', 'يظهر'], ['off', 'مخفي']], fxv(fx[k]), ' data-k="' + k + '"') + '</div>').join('') +
        '<h3>اللون الأساسي</h3><div class="dz-dots">' + dots('acc', t.accent, COLORS.slice(0, 10)) + pick('accp', t.accent || '#7fb8ff') + '</div>' +
        '<h3>البطاقات</h3><div class="dz-fx"><span class="dz-lbl">ألوان الأقسام</span>' + seg('cards', [['color', 'كل قسم بلونه'], ['calm', 'لون واحد هادي']], t.cards || 'color') + '</div>' + rng('الشفافية', 'glass', 0, 2.5, .1, t.glass ?? 1) + rng('استدارة الزوايا', 'radius', 0, 28, 1, t.radius ?? 14) +
        '<h3>احفظه كثيم خاص فيك</h3><div class="dz-save"><input class="dz-fld" data-dz-in="thname" placeholder="اسم ثيمك، مثلًا: هدوء الليل" maxlength="20" aria-label="اسم الثيم"><button type="button" class="dz-btn dz-pri" data-dz="savetheme">احفظ كثيم</button></div>';
    }
    function toHex(c) { if (!c) return null; if (c[0] === '#') return c.slice(0, 7); const m = c.match(/\d+/g); return m ? '#' + m.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('') : null; }

    // ---------- الخط ----------
    function font() {
      const t = T(), cur = t.fontUi || 'Almarai';
      const list = A.Brand.FONTS.filter(f => f.kind !== 'latin' && (fontTarget === 'head' || ['sans', 'kufi', 'naskh'].includes(f.kind)));
      list.forEach(f => loadHere(f.family));
      return '<h2>الخط</h2><p class="dz-lead">خط الموقع لازم يكون مريح للقراءة. الخطوط المزخرفة تلقاها في «خط العناوين».</p>' +
        '<div class="dz-row" style="margin-bottom:12px">' + seg('ft', [['ui', 'خط الموقع'], ['head', 'خط العناوين']], fontTarget) + '</div>' +
        '<div class="dz-fonts">' + list.map(f => '<button type="button" class="dz-fcard' + (((fontTarget === 'ui' ? cur : (t.fontHead || cur)) === f.family) ? ' on' : '') + '" data-dz="font" data-v="' + f.family + '"><b style="font-family:\'' + f.family + '\'">صباح الخير يا ' + esc(firstName(D().name) || 'سارة') + '</b><small>' + f.label + '</small></button>').join('') + '</div>' +
        '<h3>حجم الكتابة</h3>' + seg('size', [['s', 'صغير'], ['m', 'متوسط'], ['l', 'كبير']], t.size || 'm');
    }

    // ---------- الهوية والأيقونة ----------
    function ident() {
      const b = B(), word = b.style === 'word', lf = A.Brand.FONTS.filter(f => ['display', 'ruqaa', 'naskh', 'kufi'].includes(f.kind) || ['Alexandria', 'Almarai'].includes(f.family));
      lf.forEach(f => loadHere(f.family));
      return '<h2>هويتك</h2><p class="dz-lead">اسمك يطلع في الترحيب، وشعارك فوق في موقعك، وأيقونتك على شاشة جوالك.</p>' +
        '<label class="dz-flbl">اسمك<input class="dz-fld" data-dz-in="name" value="' + esc(D().name || '') + '" placeholder="مثلًا: عبد الرحمن" maxlength="24"></label>' +
        '<div class="dz-stage"><div class="dz-logo" data-dz-logo></div><div class="dz-home"><i></i><i></i><i></i><i></i><span class="dz-me" data-dz-icon></span><i></i><small data-dz-iname></small></div></div>' +
        '<h3>الشعار</h3><div class="dz-row">' + seg('style', [['word', 'اسمك كامل'], ['mark', 'حرف داخل شكل']], b.style) + '</div>' +
        '<label class="dz-flbl">نص الشعار' + (word ? ' (يتبع اسمك لو تركته فاضي)' : '') + '<input class="dz-fld" data-dz-in="lgtx" value="' + esc(D().brand && D().brand.text || '') + '" placeholder="' + esc(b.text) + '" maxlength="' + (word ? 16 : 3) + '"></label>' +
        (word ? '<label class="dz-flbl">تحته بالإنجليزي (اختياري)<input class="dz-fld" data-dz-in="lgsub" dir="ltr" value="' + esc(b.sub || '') + '" placeholder="Abdulrahman" maxlength="18"></label>' : '') +
        '<h3>خط الشعار</h3><div class="dz-lfonts">' + lf.map(f => '<button type="button" class="dz-lf' + (b.font === f.family ? ' on' : '') + '" data-dz="lfont" data-v="' + f.family + '"><b style="font-family:\'' + f.family + '\'">' + esc(b.text || 'مدار') + '</b><small>' + f.label + '</small></button>').join('') + '</div>' +
        (!word ? '<h3>الشكل</h3><div class="dz-grid dz-shapes">' + Object.keys(A.Brand.SHAPES).filter(s => s !== 'none').map(s => '<button type="button" class="dz-opt' + (b.shape === s ? ' on' : '') + '" data-dz="shape" data-v="' + s + '" aria-label="' + s + '"></button>').join('') + '</div>' : '') +
        '<h3>لون الشعار</h3><div class="dz-dots">' + dots('c1', b.c1) + pick('c1p', b.c1) + '</div>' +
        '<div class="dz-row" style="margin-top:10px">' + seg('grad', [['0', 'لون واحد'], ['1', 'متدرج']], b.grad ? '1' : '0') + (b.grad ? '<span class="dz-lbl">اللون الثاني</span>' + pick('c2p', b.c2, 'اللون الثاني') : '') + (!word ? '<span class="dz-lbl">لون الحرف</span>' + pick('fgp', b.fg, 'لون الحرف') : '') + '</div>' +
        '<h3>أيقونة التطبيق</h3><p class="dz-hint" style="margin-top:0">هذي اللي تطلع على شاشة جوالك لما تثبّت موقعك.</p>' +
        '<div class="dz-row">' + seg('imode', [['word', 'اسمك'], ['letter', 'أول حرف']], b.imode || 'word') + '</div>' +
        '<div class="dz-sub">الخلفية</div><div class="dz-dots">' + dots('ib1', b.ib1, ICON_BG) + pick('ib1p', b.ib1, 'لون خلفية الأيقونة') + '</div>' +
        '<div class="dz-row" style="margin-top:10px">' + seg('igrad', [['0', 'لون واحد'], ['1', 'متدرج']], b.igrad ? '1' : '0') + (b.igrad ? '<span class="dz-lbl">اللون الثاني</span>' + pick('ib2p', b.ib2, 'اللون الثاني للأيقونة') : '') + '</div>' +
        '<div class="dz-sub">لون الكتابة</div><div class="dz-dots">' + dots('ifg', b.ifg, ICON_FG) + pick('ifgp', b.ifg, 'لون كتابة الأيقونة') + '</div>';
    }

    // ---------- جوالك: الرابط والتثبيت ----------
    function steps() {
      const S = {
        ios: [[SVG.safari, 'افتح رابطك في Safari', 'لازم Safari بالذات، مو كروم ولا متصفح إنستقرام.'], [SVG.share, 'اضغط زر المشاركة', 'المربع اللي فيه سهم لفوق، تحت في نص الشاشة.'],
          [SVG.addsq, 'اختر «إضافة إلى الشاشة الرئيسية»', 'انزل شوي في القائمة لين تلقاه.'], ['icon', 'اضغط «إضافة»', 'ويطلع تطبيقك بأيقونتك مع باقي التطبيقات.']],
        android: [[SVG.chrome, 'افتح رابطك في Chrome', 'من جوالك نفسه.'], [SVG.dots, 'اضغط النقاط الثلاث ⋮', 'فوق في زاوية الشاشة.'],
          [SVG.install, 'اختر «تثبيت التطبيق»', 'أو «إضافة إلى الشاشة الرئيسية».'], ['icon', 'اضغط «تثبيت»', 'ويطلع تطبيقك بأيقونتك.']],
        desktop: [[SVG.chrome, 'افتح رابطك في Chrome أو Edge', 'على الكمبيوتر.'], [SVG.install, 'اضغط أيقونة التثبيت', 'في آخر شريط العنوان فوق، شكلها شاشة فيها سهم.'], ['icon', 'اضغط «تثبيت»', 'يصير له نافذة وأيقونة مثل أي برنامج. وعلى ماك Safari: ملف ← إضافة إلى Dock.']]
      };
      const canBip = mode === 'app' && A.__bip && plat !== 'ios';
      return '<div class="dz-plat" role="tablist">' + [['ios', 'آيفون'], ['android', 'أندرويد'], ['desktop', 'كمبيوتر']].map(([k, n]) => '<button type="button" role="tab" data-dz="plat" data-v="' + k + '" class="' + (plat === k ? 'on' : '') + '" aria-selected="' + (plat === k) + '">' + n + '</button>').join('') + '</div>' +
        (canBip ? '<button type="button" class="dz-btn dz-pri dz-wide" data-dz="install">' + SVG.install + ' ثبّته الحين بضغطة</button>' : '') +
        '<ol class="dz-steps">' + S[plat].map(([ic, t, d], i) => '<li><span class="dz-sn">' + NUM(i + 1) + '</span><div><b>' + t + '</b><small>' + d + '</small></div><span class="dz-sv"' + (ic === 'icon' ? ' data-dz-icon' : '') + '>' + (ic === 'icon' ? '' : ic) + '</span></li>').join('') + '</ol>';
    }
    function devices() {
      const link = A.Sync.link(), standalone = mode === 'app' && (A.matchMedia('(display-mode: standalone)').matches || A.navigator.standalone);
      const studio = mode === 'studio';
      const onPh = studio && doc.defaultView.innerWidth <= 760;
      const linkBox = '<div class="dz-lb' + (onPh ? ' ph' : '') + '"><div class="dz-qr" data-dz-qr></div>' + (onPh ? '<p class="dz-hint dz-qh">عندك جهاز ثاني؟ صوّر الرمز منه ويتزامن معك.</p>' : '') + '<div class="dz-link"><input class="dz-fld" readonly value="' + esc(link) + '" aria-label="رابطك" data-dz-in="link"><button type="button" class="dz-btn dz-gh" data-dz="copy">نسخ</button></div>' +
        (studio ? '<a class="dz-btn dz-pri dz-wide" href="' + esc(link) + '" target="_blank" rel="noopener">افتح موقعي</a>' : '') +
        '<p class="dz-warn">' + A.MWI('warn') + 'رابطك هو مفتاح بياناتك. لا تحطه في ستوري ولا ترسله لأحد. لو تبي تصوّر موقعك، صوّر الشاشة بدون الرابط.</p></div>';
      const lock = '<p class="dz-hint">' + A.MWI('lock') + 'بياناتك في جهازك، والمزامنة مشفرة بمفتاح داخل رابطك. لا نحن ولا غيرنا نقدر نقرأها.' + (studio ? ' وتقدر تغيّر أي شي بعدين من داخل موقعك: زر «تخصيص».' : '') + '</p>';
      if (studio) return '<div class="dz-center"><h2>موقعك جاهز</h2><p class="dz-lead">هذا رابطك الخاص. ' + (onPh ? 'افتحه وثبّته على جوالك بالخطوات تحت' : 'صوّر الرمز بكاميرا جوالك') + '، وكل أجهزتك تتزامن تلقائيًا.</p></div>' + linkBox + '<h3>ثبّته كتطبيق على جوالك</h3>' + steps() + lock;
      return '<h2>جوالك وأجهزتك</h2><p class="dz-lead">ثبّت موقعك كتطبيق بأيقونتك، وافتحه على أي جهاز ثاني ويتزامن تلقائيًا.</p>' +
        (A.Sync.prev ? '<div class="dz-undo"><span>فاتح موقع ثاني الحين، وموقعك السابق محفوظ.</span><button type="button" class="dz-btn dz-gh dz-sm" data-dz="back">ارجع لموقعي</button></div>' : '') +
        (standalone ? '<div class="dz-undo">' + SVG.check + ' موقعك مثبّت كتطبيق على هذا الجهاز</div>' : '<h3>ثبّته كتطبيق</h3>' + steps()) +
        '<h3>افتحه على جهاز ثاني</h3><p class="dz-hint" style="margin-top:0">صوّر الرمز من الجهاز الثاني، أو انسخ الرابط وافتحه فيه.</p>' + linkBox + lock;
    }

    // ---------- الإعدادات (داخل الموقع) ----------
    function general() {
      const city = D().city, habs = D().habits || [];
      return '<h2>الإعدادات</h2><p class="dz-lead">أشياء تضبطها مرة وحدة وتنساها.</p>' +
        '<div class="dz-set"><div><b>مدينتك</b><small>' + (city && city.name ? 'مواقيت الصلاة على ' + esc(city.name) + ' (أم القرى)' : 'لمواقيت الصلاة بطريقة أم القرى') + '</small></div><div class="dz-row"><input class="dz-fld dz-in-sm" data-dz-in="city" placeholder="مكة، جدة، الرياض…" value="' + esc(city && city.name || '') + '" enterkeyhint="done"><button type="button" class="dz-btn dz-gh dz-sm" data-dz="citysave">حفظ</button></div></div>' +
        '<div class="dz-set col"><div><b>عاداتي اليومية</b><small>اللي تطلع في قسم «العادات» كل يوم</small></div><div class="dz-habs">' + habs.map(h => '<span class="dz-chip on">' + esc(h.name) + '<button type="button" data-dz="delhab" data-v="' + h.id + '" aria-label="احذف ' + esc(h.name) + '">×</button></span>').join('') + '</div>' +
        '<div class="dz-save"><input class="dz-fld" data-dz-in="habname" placeholder="عادة جديدة، مثلًا: نوم بدري" maxlength="30"><button type="button" class="dz-btn dz-gh" data-dz="addhab">إضافة</button></div></div>' +
        '<div class="dz-set"><div><b>التنبيهات</b><small>ينبهك قبل مواعيدك والموقع مفتوح</small></div><button type="button" class="dz-btn dz-gh dz-sm" data-dz="proxy" data-v="btnNotif">تفعيل</button></div>' +
        '<div class="dz-set"><div><b>مواعيدك في تقويم جوالك</b><small>ملف واحد فيه مواعيدك الجاية مع التنبيه</small></div><button type="button" class="dz-btn dz-gh dz-sm" data-dz="proxy" data-v="btnIcsAll">تنزيل</button></div>' +
        '<div class="dz-set"><div><b>نسخة احتياطية</b><small>نزّل نسخة من بياناتك كل فترة</small></div><div class="dz-row"><button type="button" class="dz-btn dz-gh dz-sm" data-dz="proxy" data-v="btnExport">تنزيل</button><label class="dz-btn dz-gh dz-sm">استرجاع<input type="file" data-dz-in="import" accept="application/json" hidden></label></div></div>' +
        '<div class="dz-set"><div><b>الشكل الافتراضي</b><small>يرجع الألوان والخلفية زي البداية، وأقسامك تبقى</small></div><button type="button" class="dz-btn dz-gh dz-sm" data-dz="resetlook">رجّعه</button></div>' +
        (A.Pulse ? '<div class="dz-set"><div><b>احسبني ضمن العدد</b><small>نعدّ كم موقع انسوى وأي الأقسام تنستخدم، بأرقام مجهولة. اللي تكتبه ما نشوفه.</small></div><button type="button" role="switch" class="dz-swb" data-dz="count" data-v="1" aria-checked="' + A.Pulse.on + '" aria-label="احسبني ضمن العدد">' + sw(A.Pulse.on) + '</button></div>' : '') +
        '<p class="dz-hint" style="text-align:center">مدار · يشتغل بدون نت · بياناتك لك</p>';
    }

    const VIEWS = { secs, theme, bg, font, id: ident, devices, go: devices, general };
    function render(k, keepScroll) {
      if (k) { if (k !== key) keepScroll = false; key = k; }
      const sc = keepScroll ? root.scrollTop : 0;
      root.innerHTML = (o.header ? o.header(key) : '') + (VIEWS[key] || secs)() + (o.footer ? o.footer(key) : '');
      root.scrollTop = sc;
      if (key === 'id' || key === 'devices' || key === 'go') paintLogo();
      if (key === 'devices' || key === 'go') paintQR();
      if (key === 'id') { qa('[data-dz="shape"]').length && paintLogo(); }
    }
    const re = () => render(null, true);

    // ---------- أدوات ----------
    const loaded = {};
    function loadHere(fam) {
      if (doc === A.document) return A.Brand.loadFont(fam);
      if (loaded[fam] || fam === 'Almarai') return Promise.resolve(); loaded[fam] = 1;
      const f = A.Brand.FONTS.find(x => x.family === fam); if (!f) return Promise.resolve();
      const l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + fam.replace(/ /g, '+') + ':wght@' + f.w + '&display=swap';
      doc.head.appendChild(l); return new Promise(r => { l.onload = r; l.onerror = r; });
    }
    let paintN = 0;
    async function paintLogo() {
      const n = ++paintN, b = B();
      await A.Brand.loadFont(b.font); await loadHere(b.font);
      if (n !== paintN) return;
      const lg = q('[data-dz-logo]'); if (lg) lg.innerHTML = A.Brand.logoSVG(b);
      const icons = qa('[data-dz-icon]');
      if (icons.length) { const png = await A.Brand.iconPNG(120, b); if (n !== paintN) return; icons.forEach(x => { x.innerHTML = '<img src="' + png + '" alt="أيقونة تطبيقك">'; }); }
      const nm = q('[data-dz-iname]'); if (nm) nm.textContent = firstName(D().name) || 'مدار';
      qa('[data-dz="shape"]').forEach(x => { x.innerHTML = A.Brand.logoSVG(Object.assign({}, b, { shape: x.dataset.v, style: 'mark', text: [...(b.text || 'م').replace(/\s+/g, '')][0] }), { mark: true }); });
      qa('[data-dz="lfont"] b').forEach(x => { x.textContent = b.text || 'مدار'; });
    }
    function paintQR() {
      const W = doc.defaultView, box = q('[data-dz-qr]'); if (!box) return;
      const go = () => { try { const qr = W.qrcode(0, 'M'); qr.addData(A.Sync.link()); qr.make(); box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { } };
      if (W.qrcode) return go();
      const s = doc.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = go; doc.head.appendChild(s);
    }
    function showPage(pg) { try { const h = A.location.hash.match(/&k=[^&]*/); const want = '#/' + pg + (h ? h[0] : ''); if (A.location.hash !== want) A.location.hash = want; } catch (e) { } }
    function flash(id) {
      setTimeout(() => {
        try {
          const el = A.document.querySelector('[data-blk="' + id + '"]'); if (!el) return;
          const col = el.closest('.col'); if (col && col.scrollHeight > col.clientHeight + 4) col.scrollTo({ top: col.scrollTop + el.getBoundingClientRect().top - col.getBoundingClientRect().top - 12, behavior: 'smooth' });
          const r = el.getBoundingClientRect(); A.scrollTo({ top: A.scrollY + r.top - Math.max(80, (A.innerHeight - r.height) / 2), behavior: 'smooth' });
          el.classList.remove('w-pop'); void el.offsetWidth; el.classList.add('w-pop');
        } catch (e) { }
      }, 350);
    }
    const catName = c => (GROUPS.find(x => x[0] === c) || [, c])[1];

    // ---------- الأحداث ----------
    let tmr;
    const later = (fn, ms) => { clearTimeout(tmr); tmr = setTimeout(fn, ms || 160); };
    root.addEventListener('input', e => {
      const el = e.target, k = el.dataset && el.dataset.dzIn; if (!k) return;
      const v = el.value;
      if (el.type === 'color') { const s = el.parentElement.querySelector('span'); if (s) s.style.background = v; }
      if (k === 'name') { D().name = v.trim(); save(); later(paintLogo, 200); const t = q('[data-dz-in="lgtx"]'); if (t && !(D().brand && D().brand.text)) t.placeholder = B().text; }
      else if (k === 'lgtx') { setBrand({ text: v.trim() }); later(paintLogo); }
      else if (k === 'lgsub') { setBrand({ sub: v.trim() }); later(paintLogo); }
      else if (k === 'c1p') { setBrand({ c1: v }); later(paintLogo, 60); }
      else if (k === 'c2p') { setBrand({ c2: v }); later(paintLogo, 60); }
      else if (k === 'fgp') { setBrand({ fg: v }); later(paintLogo, 60); }
      else if (k === 'ib1p') { setBrand({ ib1: v }); later(paintLogo, 60); }
      else if (k === 'ib2p') { setBrand({ ib2: v }); later(paintLogo, 60); }
      else if (k === 'ifgp') { setBrand({ ifg: v }); later(paintLogo, 60); }
      else if (k === 'accp') { T().accent = v; delete T().preset; save(); }
      else if (k === 'bgc') { T().color = v; delete T().preset; save(); }
      else if (k === 'patc') { T().patColor = v + '55'; save(); }
      else if (['m1', 'm2', 'm3'].includes(k)) { T()[k] = v; delete T().preset; save(); }
      else if (k === 'rg') { T()[el.dataset.k] = +v; save(); }
    });
    root.addEventListener('change', async e => {
      const el = e.target, k = el.dataset && el.dataset.dzIn; if (!k) return;
      if (k === 'img' && el.files[0]) { try { await A.Store.putFile('studio-bg', el.files[0]); T().bg = 'image'; save(); A.location.reload(); toast('حطيت صورتك'); } catch (err) { toast('ما قدرت أحفظ الصورة'); } }
      if (k === 'import' && el.files[0]) { const old = A.document.getElementById('importFile'); if (old) { old.files = el.files; old.dispatchEvent(new Event('change', { bubbles: true })); } }
    });
    root.addEventListener('keydown', e => {
      const k = e.target.dataset && e.target.dataset.dzIn; if (e.key !== 'Enter' || !k) return;
      const map = { city: 'citysave', habname: 'addhab', thname: 'savetheme' };
      if (map[k]) { e.preventDefault(); const b = q('[data-dz="' + map[k] + '"]'); b && b.click(); }
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-dz]'); if (!b || !root.contains(b)) return;
      const a = b.dataset.dz, v = b.dataset.v;
      switch (a) {
        // الأقسام
        case 'jump': return jump(v);
        case 'allon': GROUPS.forEach(([c]) => turnGroup(c, true)); save(); toast('شغّلت كل الأقسام'); return re();
        case 'lite': lite(); save(); toast('جهزت لك الأساسيات في رئيستك'); showPage('home'); return re();
        case 'grp': { const on = grpOn(v) < grpAll(v); turnGroup(v, on); save(); toast((on ? 'شغّلت «' : 'طفّيت «') + catName(v) + '»'); showPage(on ? v : 'home'); return reKeep(a, v); }
        case 'wt': { const on = !isOn(v), w = turn(v, on), c = A.MW.get(v).cat; save(); showPage(w ? w.page || c : grpOn(c) ? c : 'home'); if (w) flash(w.id); return reKeep(a, v); }
        case 'blk': { const h = hid(); T().hidden = h.includes(v) ? h.filter(x => x !== v) : h.concat(v); save(); const p = A.MW.homeOf(v); showPage(h.includes(v) || grpOn(p) ? p : 'home'); if (h.includes(v)) flash(v); return reKeep(a, v); }
        case 'pin': { const [k, t] = v.split(':'), w = k === 'wt' && A.Put.need(t).w, id = w ? w.id : t, on = !A.MW.isPinned(id); A.MW.pin(id, on); save(); showPage('home'); if (on) flash(id); toast(on ? 'حطيته في الرئيسية ✓' : 'شلته من الرئيسية'); return reKeep(a, v); }
        case 'cards': T().cards = v; save(); return re();
        case 'arrange': return o.onArrange && o.onArrange();
        // الثيم والخلفية
        case 'preset': A.Brand.setPreset(v); qa('[data-dz="preset"]').forEach(x => x.classList.toggle('on', x.dataset.v === v)); return;
        case 'scene': { const t = T(); t.bg = v; if (v === 'photo' && !t.photo) t.photo = A.Brand.PHOTOS[0].id; delete t.preset; save(); if (v === 'image') A.location.reload(); return re(); }
        case 'photo': { const p = A.Brand.PHOTOS.find(x => x.id === v); if (!p) return; T().photo = p.id; T().accent = p.accent; delete T().preset; save(); qa('[data-dz="photo"]').forEach(x => x.classList.toggle('on', x === b)); return; }
        case 'pat': T().pattern = v; save(); qa('[data-dz="pat"]').forEach(x => x.classList.toggle('on', x === b)); return;
        case 'fx': { const t = T(); t.fx = Object.assign({}, t.fx); if (v === 'auto') delete t.fx[b.dataset.k]; else t.fx[b.dataset.k] = v === 'on'; save(); b.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); return; }
        case 'acc': T().accent = v; delete T().preset; save(); qa('[data-dz="acc"]').forEach(x => x.classList.toggle('on', x === b)); return;
        case 'savetheme': { const n = q('[data-dz-in="thname"]'); A.Brand.saveMine(n ? n.value.trim() : ''); toast('حفظت ثيمك ✓ تلقاه في «الثيم» تحت «ثيماتي»'); if (n) n.value = ''; return; }
        // الخط
        case 'ft': fontTarget = v; return re();
        case 'font': if (fontTarget === 'ui') T().fontUi = v; else T().fontHead = v; save(); qa('[data-dz="font"]').forEach(x => x.classList.toggle('on', x === b)); return;
        case 'size': T().size = v; save(); return re();
        // الهوية
        case 'style': setBrand({ style: v, text: '' }); return re();
        case 'shape': setBrand({ shape: v }); qa('[data-dz="shape"]').forEach(x => x.classList.toggle('on', x === b)); return paintLogo();
        case 'c1': setBrand({ c1: v }); qa('[data-dz="c1"]').forEach(x => x.classList.toggle('on', x === b)); return paintLogo();
        case 'grad': setBrand({ grad: v === '1' }); return re();
        case 'lfont': setBrand({ font: v }); qa('[data-dz="lfont"]').forEach(x => x.classList.toggle('on', x === b)); return paintLogo();
        case 'imode': setBrand({ imode: v }); return re();
        case 'ib1': setBrand({ ib1: v }); qa('[data-dz="ib1"]').forEach(x => x.classList.toggle('on', x === b)); return paintLogo();
        case 'igrad': setBrand({ igrad: v === '1' }); return re();
        case 'ifg': setBrand({ ifg: v }); qa('[data-dz="ifg"]').forEach(x => x.classList.toggle('on', x === b)); return paintLogo();
        // جوالك
        case 'back': A.Sync.back().then(ok => { if (ok) re(); }); return;
        case 'copy': { const l = A.Sync.link(); (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(() => toast('انتسخ الرابط ✓')).catch(() => { const i = q('[data-dz-in="link"]'); i && i.select(); }); return; }
        case 'plat': plat = v; return re();
        case 'install': { const p = A.__bip; if (!p) return; p.prompt(); p.userChoice.finally(() => { A.__bip = null; re(); }); return; }
        // الإعدادات
        case 'citysave': { const i = q('[data-dz-in="city"]'), oi = A.document.getElementById('cityInput'), os = A.document.getElementById('citySave'); if (!i || !oi || !os) return; oi.value = i.value; os.click(); setTimeout(re, 1500); return; }
        case 'delhab': { if ((D().habits || []).length <= 1) return toast('خلّ عادة وحدة على الأقل'); D().habits = D().habits.filter(h => h.id !== v); save(); return re(); }
        case 'addhab': { const i = q('[data-dz-in="habname"]'), n = i && i.value.trim(); if (!n) return; (D().habits = D().habits || []).push({ id: 'h' + Date.now().toString(36), name: n, icon: 'c-personal', type: 'check' }); save(); toast('ضفت «' + n + '»'); return re(); }
        case 'count': { toast(A.Pulse.toggle() ? 'رجعنا نحسبك ضمن العدد' : 'تم، ما عاد نحسبك'); return reKeep('count', v); }
        case 'proxy': { const t = A.document.getElementById(v); t && t.click(); return; }
        case 'resetlook': { if (!confirm('ترجع الشكل الافتراضي؟ أقسامك وبياناتك تبقى.')) return; const hid = T().hidden; D().theme = { hidden: hid }; save(); toast('رجع الشكل الافتراضي'); return re(); }
      }
    });

    root.classList.add('dz');
    return { seed, render, get total() { return GROUPS.reduce((s, [c]) => s + grpAll(c), 0); }, get key() { return key; }, refresh: re, setWin: w => { A = w; } };
  }

  window.MadarDesigner = { create, mini, SCENE_BG, firstName };
})();
