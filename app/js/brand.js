/* ============ الهوية: الثيمات الجاهزة، الخطوط، صانع الشعار، أيقونة التطبيق ============
   كل شي هنا يشتغل داخل موقع الشخص نفسه، عشان يقدر يغيّر بعد التصدير بعد. */
(function () {
  'use strict';
  const S = window.Store, D = () => S.data, root = document.documentElement;

  // ---------- الخلفيات ----------
  const SCENES = {
    night: { name: 'سماء الليل', tone: 'dark', meta: '#0a1330' }, sunset: { name: 'غروب', tone: 'dark', meta: '#2a1636' }, aurora: { name: 'شفق قطبي', tone: 'dark', meta: '#04121a' },
    galaxy: { name: 'مجرة', tone: 'dark', meta: '#0b0618' }, mesh: { name: 'تدرج متحرك', tone: 'dark', meta: '#1b1340' }, dunes: { name: 'كثبان', tone: 'dark', meta: '#2b1712' },
    rose: { name: 'ذهبي وردي', tone: 'dark', meta: '#2e1820' }, forest: { name: 'غابة', tone: 'dark', meta: '#0c1d16' }, ocean: { name: 'بحر', tone: 'dark', meta: '#052233' },
    sea: { name: 'أعماق', tone: 'dark', meta: '#021821' }, mono: { name: 'أسود', tone: 'dark', meta: '#000000' }, color: { name: 'لون واحد', tone: 'dark', meta: null },
    light: { name: 'فاتح', tone: 'light', meta: '#f3ece2' }, paper: { name: 'ورق', tone: 'light', meta: '#f4efe6' }, daysky: { name: 'سماء النهار', tone: 'light', meta: '#b9dbff' },
    photo: { name: 'صور طبيعة', tone: 'dark', meta: '#0b0b10' }, pattern: { name: 'نقشات', tone: 'dark', meta: null }, image: { name: 'صورتك', tone: 'dark', meta: '#111111' }
  };

  // ---------- مشاهد طبيعة هادئة (نفس خلفيات شاشة التلفزيون، مصنوعة لمشروع أصيل) ----------
  const BG = new URL("assets/bg/", location.href).href;
  const PHOTOS = [['coast', 'الساحل الهادئ', '#9fd3e6'], ['dunes', 'كثبان المغيب', '#f2c08a'], ['forest', 'غابة الضباب', '#b9d89a'], ['hills', 'التلال', '#e8b89a'],
    ['mountains', 'الجبال', '#c9d6e6'], ['lake', 'بحيرة الغابة', '#8fb8ff'], ['desert', 'الصحراء الهادئة', '#e6b077']]
    .map(([id, name, accent]) => ({ id, name, accent, url: BG + id + '.jpg', thumb: BG + id + '-s.jpg' }));
  // ---------- نقشات (SVG تتلون بلونك) ----------
  const PATTERNS = {
    islamic: { name: 'نجمة إسلامية', size: 72, svg: c => '<g fill="none" stroke="' + c + '" stroke-width="1.3"><rect x="18" y="18" width="36" height="36"/><rect x="18" y="18" width="36" height="36" transform="rotate(45 36 36)"/><path d="M0 36h10M62 36h10M36 0v10M36 62v10"/><circle cx="36" cy="36" r="6"/></g>' },
    arabesque: { name: 'أرابيسك', size: 64, svg: c => '<g fill="none" stroke="' + c + '" stroke-width="1.2"><path d="M32 0c0 18-14 32-32 32M32 0c0 18 14 32 32 32M32 64c0-18-14-32-32-32M32 64c0-18 14-32 32-32"/><circle cx="32" cy="32" r="5"/></g>' },
    waves: { name: 'موج', size: 60, svg: c => '<path d="M0 15c10 0 10-8 20-8s10 8 20 8 10-8 20-8M0 35c10 0 10-8 20-8s10 8 20 8 10-8 20-8M0 55c10 0 10-8 20-8s10 8 20 8 10-8 20-8" fill="none" stroke="' + c + '" stroke-width="1.4"/>' },
    dots: { name: 'نقاط', size: 26, svg: c => '<circle cx="13" cy="13" r="2.2" fill="' + c + '"/>' },
    grid: { name: 'شبكة', size: 40, svg: c => '<path d="M40 0H0v40" fill="none" stroke="' + c + '" stroke-width="1"/>' },
    topo: { name: 'خطوط كنتور', size: 160, svg: c => '<g fill="none" stroke="' + c + '" stroke-width="1.1">' + [10, 22, 34, 46, 58, 70].map(r => '<path d="M' + (80 - r) + ' 80c0-' + (r * .9).toFixed(0) + ' ' + (r * .7).toFixed(0) + '-' + r + ' ' + r + '-' + r + 's' + r + ' ' + (r * .4).toFixed(0) + ' ' + r + ' ' + r + '-' + (r * .3).toFixed(0) + ' ' + r + '-' + r + ' ' + r + '-' + r + '-' + (r * .5).toFixed(0) + '-' + r + '-' + r + 'z"/>').join('') + '</g>' },
    diamonds: { name: 'معيّنات', size: 36, svg: c => '<path d="M18 2 34 18 18 34 2 18z" fill="none" stroke="' + c + '" stroke-width="1.2"/>' },
    stars: { name: 'نجوم صغيرة', size: 90, svg: c => '<g fill="' + c + '"><circle cx="12" cy="20" r="1.3"/><circle cx="60" cy="8" r="1"/><circle cx="40" cy="50" r="1.6"/><circle cx="78" cy="70" r="1.1"/><circle cx="20" cy="78" r="1"/><path d="M66 38l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>' }
  };
  function patternURL(kind, color) { const p = PATTERNS[kind] || PATTERNS.islamic; const s = p.size; return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '">' + p.svg(color) + '</svg>') + '")'; }

  // ---------- ثيمات جاهزة (50+) ----------
  const P = (id, name, bg, accent, extra) => Object.assign({ id, name, bg, accent }, extra || {});
  const PRESETS = [
    P('night-blue', 'ليل أزرق', 'night', '#7fb8ff'), P('night-gold', 'ليل ذهبي', 'night', '#e8c27a'), P('night-pink', 'ليل وردي', 'night', '#ff9cc2'), P('night-mint', 'ليل نعناعي', 'night', '#7be0c3'),
    P('sunset-orange', 'غروب برتقالي', 'sunset', '#ff9a62'), P('sunset-pink', 'غروب وردي', 'sunset', '#ff6f91'), P('sunset-gold', 'غروب ذهبي', 'sunset', '#ffcf5c'), P('sunset-violet', 'غروب بنفسجي', 'sunset', '#c79bff'),
    P('aurora-green', 'شفق أخضر', 'aurora', '#6dffb5'), P('aurora-violet', 'شفق بنفسجي', 'aurora', '#c79bff'), P('aurora-cyan', 'شفق سماوي', 'aurora', '#5fe1ff'),
    P('galaxy-violet', 'مجرة بنفسجية', 'galaxy', '#b48cff'), P('galaxy-pink', 'مجرة وردية', 'galaxy', '#ff7ac6'), P('galaxy-blue', 'مجرة زرقاء', 'galaxy', '#7f9bff'),
    P('mesh-candy', 'حلاوة قطن', 'mesh', '#ffb3d1', { m1: '#22163f', m2: '#ff6aa2', m3: '#6a8bff' }), P('mesh-peach', 'خوخ', 'mesh', '#ffc29a', { m1: '#2a1525', m2: '#ff9a62', m3: '#ff5e8a' }),
    P('mesh-lagoon', 'بحيرة', 'mesh', '#7ff0e6', { m1: '#0b1b33', m2: '#3ad1c7', m3: '#4b6bff' }), P('mesh-lime', 'ليمون ونعناع', 'mesh', '#e2ff8a', { m1: '#0f2218', m2: '#b9e84a', m3: '#2fc9a0' }),
    P('mesh-grape', 'عنب', 'mesh', '#e0a8ff', { m1: '#1a0f33', m2: '#9b6bff', m3: '#ff6ad5' }), P('mesh-fire', 'نار', 'mesh', '#ffc36b', { m1: '#2a0b0b', m2: '#ff4d4d', m3: '#ffb03b' }),
    P('mesh-ice', 'جليد', 'mesh', '#bfe6ff', { m1: '#0d1a2e', m2: '#6fb7ff', m3: '#c8f2ff' }), P('mesh-sahara', 'صحراء', 'mesh', '#ffd89a', { m1: '#2a1a0e', m2: '#e0884a', m3: '#f2c26b' }),
    P('mesh-sky', 'سما وردية', 'mesh', '#ffd1e8', { m1: '#1e1b3d', m2: '#ff8fc7', m3: '#8fb6ff' }), P('mesh-emerald', 'زمرد', 'mesh', '#8ff0c2', { m1: '#061a14', m2: '#1fb57a', m3: '#0f6e8c' }),
    P('dunes-sand', 'رملي', 'dunes', '#f2b56b'), P('dunes-orange', 'جمر', 'dunes', '#ff8a4c'), P('dunes-teal', 'واحة', 'dunes', '#4fd1c5'),
    P('rose-blush', 'ورد', 'rose', '#ffb3c1'), P('rose-gold', 'ذهب وردي', 'rose', '#f0c27b'), P('rose-wine', 'عنابي', 'rose', '#ff7a90'),
    P('forest-green', 'غابة خضراء', 'forest', '#7be0a6'), P('forest-gold', 'غابة الخريف', 'forest', '#e9c46a'), P('forest-lime', 'ربيع', 'forest', '#c7f26b'),
    P('ocean-teal', 'فيروزي', 'ocean', '#4fd1e0'), P('ocean-sky', 'بحر وسماء', 'ocean', '#7fc8ff'), P('ocean-coral', 'مرجان', 'ocean', '#ff8a7a'),
    P('sea-aqua', 'أعماق', 'sea', '#5ff0e0'), P('sea-sun', 'شمس تحت الماء', 'sea', '#ffd76a'),
    P('mono-white', 'أسود وأبيض', 'mono', '#f2f2f2'), P('mono-red', 'أسود وأحمر', 'mono', '#ff4d4d'), P('mono-green', 'أسود وأخضر', 'mono', '#39d98a'), P('mono-blue', 'أسود وأزرق', 'mono', '#4d8bff'),
    P('color-navy', 'كحلي', 'color', '#7fb8ff', { color: '#101b3a' }), P('color-wine', 'خمري', 'color', '#ff8fa3', { color: '#3a0f1a' }), P('color-olive', 'زيتي', 'color', '#c7e37a', { color: '#1d2616' }), P('color-slate', 'رمادي', 'color', '#9ad0ff', { color: '#1e2228' }),
    P('light-coffee', 'قهوة بالحليب', 'light', '#b5651d'), P('light-blue', 'فاتح أزرق', 'light', '#2f6fde'), P('light-green', 'فاتح أخضر', 'light', '#1f9d6b'),
    P('paper-red', 'ورق أحمر', 'paper', '#d1495b'), P('paper-navy', 'ورق كحلي', 'paper', '#2b4c7e'), P('paper-olive', 'ورق زيتي', 'paper', '#5b7f3a'),
    P('day-blue', 'نهار صافي', 'daysky', '#1f6fe5'), P('day-orange', 'صباح دافي', 'daysky', '#f07a2b')
  ];

  // ---------- الخطوط (Google Fonts) ----------
  const FONTS = [
    ['Almarai', 'المراعي', '300;400;700;800', 'sans'], ['Tajawal', 'تجوال', '400;500;700;800', 'sans'], ['IBM Plex Sans Arabic', 'آي بي إم', '400;500;700', 'sans'], ['Readex Pro', 'ريدكس', '400;500;700', 'sans'],
    ['Cairo', 'القاهرة', '400;600;800', 'sans'], ['Noto Kufi Arabic', 'نوتو كوفي', '400;600;800', 'kufi'], ['Changa', 'تشانجا', '400;600;800', 'kufi'], ['Alexandria', 'الإسكندرية', '400;600;800', 'sans'],
    ['El Messiri', 'المسيري', '400;600;700', 'display'], ['Kufam', 'كوفام', '400;600;800', 'kufi'],
    ['Amiri', 'أميري', '400;700', 'naskh'], ['Noto Naskh Arabic', 'نسخ', '400;600;700', 'naskh'], ['Aref Ruqaa', 'رقعة', '400;700', 'ruqaa'], ['Lalezar', 'لاله زار', '400', 'display'],
    ['Rakkas', 'رقاص', '400', 'display'], ['Gulzar', 'جلزار', '400', 'display'], ['Mirza', 'ميرزا', '400;600;700', 'naskh'], ['Vibes', 'فايبز', '400', 'display'], ['Jomhuria', 'جمهورية', '400', 'display'], ['Marhey', 'مرحي', '400;600;700', 'display'], ['Lemonada', 'ليموناضة', '400;600;700', 'display'], ['Baloo Bhaijaan 2', 'بالو', '400;600;800', 'display'],
    ['Mada', 'مدى', '400;600;900', 'sans'], ['Blaka', 'بلاكا', '400', 'display'],
    ['Poppins', 'Poppins', '400;600;800', 'latin'], ['Playfair Display', 'Playfair', '400;700;900', 'latin'], ['Bebas Neue', 'Bebas', '400', 'latin'], ['Pacifico', 'Pacifico', '400', 'latin'], ['Righteous', 'Righteous', '400', 'latin']
  ].map(([family, label, w, kind]) => ({ family, label, w, kind }));
  const loaded = {};
  function loadFont(family) {
    const f = FONTS.find(x => x.family === family); if (!f || family === 'Almarai') return Promise.resolve();
    if (loaded[family]) return loaded[family]; // نفس الوعد: اللي يطلبه ثاني ينتظر لين يوصل فعلًا
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + family.replace(/ /g, '+') + ':wght@' + f.w + '&display=swap';
    return loaded[family] = new Promise(r => {
      l.onload = () => document.fonts.load('700 40px "' + family + '"', 'أبجد').then(r, r); l.onerror = () => { delete loaded[family]; l.remove(); r(); };
      document.head.appendChild(l);
    });
  }

  // ---------- صانع الشعار ----------
  const SHAPES = {
    none: null,
    circle: 'M100 8a92 92 0 1 1 0 184a92 92 0 1 1 0-184z',
    squircle: 'M100 6C160 6 194 40 194 100S160 194 100 194 6 160 6 100 40 6 100 6z',
    square: 'M38 8h124a30 30 0 0 1 30 30v124a30 30 0 0 1-30 30H38a30 30 0 0 1-30-30V38A30 30 0 0 1 38 8z',
    hex: 'M100 6l82 47v94l-82 47-82-47V53z',
    badge: 'M100 6l22 16 27-2 9 26 23 14-6 27 13 24-20 18-1 27-27 5-15 22-25-10-25 10-15-22-27-5-1-27-20-18 13-24-6-27 23-14 9-26 27 2z',
    drop: 'M100 6c0 0 86 72 86 124a86 66 0 0 1-172 0C14 78 100 6 100 6z',
    leaf: 'M30 170C30 80 80 30 170 30c0 90-50 140-140 140z'
  };
  const BRAND_DEF = { style: 'word', text: '', sub: '', font: 'Aref Ruqaa', shape: 'squircle', c1: '#ffffff', c2: '#7fb8ff', fg: '#ffffff', grad: false, weight: 700, imode: 'word', ib1: '#1b1f3a', ib2: '#3a2f7a', igrad: true, ifg: '#ffffff' };
  // النص الافتراضي = الاسم كامل (للتوقيع) أو أول حرف (للعلامة)
  const brand = () => { const s = Object.assign({}, BRAND_DEF, D().brand || {}); const nm = (D().name || 'مدار').trim(), th = D().theme || {};
    if (!(D().brand || {}).font && (th.fontHead || th.fontUi)) s.font = th.fontHead || th.fontUi; // ما اختار خط للشعار؟ ياخذ خط موقعه
    if (!s.text) s.text = s.style === 'word' ? nm : [...nm.replace(/\s+/g, '')][0]; return s; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function wordSVG(b) {
    const t = (b.text || 'مدار').trim(), sub = (b.sub || '').trim(), len = [...t].length;
    const fs = 150, W = 560, est = len * fs * .52, fit = est > W - 40;
    const gid = 'g' + Math.random().toString(36).slice(2, 7), fill = b.grad ? 'url(#' + gid + ')' : b.c1;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + (sub ? 260 : 210) + '" role="img" aria-label="' + esc(t) + '"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + b.c1 + '"/><stop offset="1" stop-color="' + b.c2 + '"/></linearGradient></defs>' +
      '<text x="' + W / 2 + '" y="112" text-anchor="middle" dominant-baseline="central" font-family="\'' + b.font + '\', Almarai, sans-serif" font-weight="' + b.weight + '" font-size="' + fs + '" fill="' + fill + '"' + (fit ? ' textLength="' + (W - 40) + '" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(t) + '</text>' +
      (sub ? '<text x="' + W / 2 + '" y="228" text-anchor="middle" dominant-baseline="central" font-family="Alexandria, Poppins, sans-serif" font-weight="700" font-size="34" letter-spacing="4" fill="' + fill + '" opacity=".9">' + esc(sub) + '</text>' : '') + '</svg>';
  }
  // الحرف لازم يبان: لو لونه قريب من لون الشكل نبدله بكحلي أو أبيض
  const lum = c => { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c || ''); if (!m) return 1; const [r, g, l] = m.slice(1).map(x => { const v = parseInt(x, 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * l; };
  const inkOn = b => { const bg = b.grad ? (lum(b.c1) + lum(b.c2)) / 2 : lum(b.c1), f = lum(b.fg), k = (Math.max(bg, f) + .05) / (Math.min(bg, f) + .05); return k >= 1.8 ? b.fg : bg > .3 ? '#14203c' : '#ffffff'; };
  function logoSVG(b, opts) {
    b = Object.assign(brand(), b || {}); opts = opts || {};
    if (b.style === 'word' && !opts.mark) return wordSVG(b);
    const t = (b.text || 'م').trim(), len = [...t].length, shape = SHAPES[b.shape];
    const tail = shape && len === 1 && /[عغجحخسشصضقنليىرزوم]/.test(t); // حروف لها ذيل: ترتفع شوي عشان ما تطلع برا الشكل
    const fs = tail ? 96 : shape ? Math.min(118, 220 / Math.max(1.4, len * .9)) : Math.min(150, 360 / Math.max(1, len * .75));
    const gid = 'g' + Math.random().toString(36).slice(2, 7);
    const fill = b.grad ? 'url(#' + gid + ')' : b.c1;
    const W = shape ? 200 : Math.max(200, len * fs * .7 + 40);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' 200"' + (opts.size ? ' width="' + opts.size + '" height="' + opts.size + '"' : '') + ' role="img" aria-label="' + esc(t) + '">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + b.c1 + '"/><stop offset="1" stop-color="' + b.c2 + '"/></linearGradient></defs>' +
      (shape ? '<path d="' + shape + '" fill="' + fill + '"/><path d="' + shape + '" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="3"/>' : '') +
      '<text x="' + (W / 2) + '" y="' + (tail ? 82 : 104) + '" text-anchor="middle" dominant-baseline="central" font-family="\'' + b.font + '\', Almarai, sans-serif" font-weight="' + b.weight + '" font-size="' + fs.toFixed(0) + '" fill="' + (shape ? inkOn(b) : fill) + '">' + esc(t) + '</text></svg>';
  }
  async function iconPNG(size, b) {
    b = Object.assign(brand(), b || {}); await loadFont(b.font);
    // لازم نمرر النص نفسه: بدونه المتصفح يحمّل الحروف الإنجليزية بس، والعربي ينرسم بخط الجهاز
    const tx = ((D().name || '') + ' ' + (b.text || '') + ' مدار'), ft = b.weight + ' 100px "' + b.font + '"';
    try { await document.fonts.load(ft, tx); } catch (e) { }
    iconPNG.ok = b.font === 'Almarai' || [...document.fonts].some(f => f.family.replace(/["']/g, '') === b.font && f.status === 'loaded');
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d');
    // الخلفية (أيقونة التطبيق مربعة والجوال يدورها)
    const g = x.createLinearGradient(0, 0, size, size); g.addColorStop(0, b.ib1); g.addColorStop(1, b.igrad ? b.ib2 : b.ib1);
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    // النص: اسمه كامل (أو أول حرف لو اختار)
    const nm = (D().name || '').trim() || 'مدار', full = (b.style === 'word' ? (b.text || nm) : nm).trim();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillStyle = b.ifg;
    const setF = f => { x.font = b.weight + ' ' + f + 'px "' + b.font + '", Almarai, sans-serif'; };
    const max = size * .8;
    if (b.imode === 'letter') {
      const t = [...full.replace(/\s+/g, '')][0] || 'م'; setF(size * .56); x.fillText(t, size / 2, size / 2 + size * .04);
      return cv.toDataURL('image/png');
    }
    let fs = size * .36; setF(fs); const w1 = x.measureText(full).width; if (w1 > max) fs = fs * max / w1;
    const parts = full.split(/\s+/);
    if (fs < size * .23 && parts.length > 1) {
      // اسم طويل: سطرين
      const l1 = parts[0], l2 = parts.slice(1).join(' ');
      let f2 = size * .3; setF(f2); const w = Math.max(x.measureText(l1).width, x.measureText(l2).width); if (w > max) f2 = f2 * max / w; setF(f2);
      x.fillText(l1, size / 2, size / 2 - f2 * .52); x.fillText(l2, size / 2, size / 2 + f2 * .62);
    } else { setF(fs); x.fillText(full, size / 2, size / 2 + fs * .08); }
    return cv.toDataURL('image/png');
  }
  let iconSig = '';
  async function applyIcons() {
    const b = brand(), sig = JSON.stringify(b); if (sig === iconSig) return; iconSig = sig;
    const i180 = await iconPNG(180), i192 = await iconPNG(192), i512 = await iconPNG(512);
    if (sig !== iconSig) return; // تغيّر التصميم وإحنا نرسم
    if (!iconPNG.ok) { iconSig = ''; clearTimeout(applyIcons.t); applyIcons.n = (applyIcons.n || 0) + 1; if (applyIcons.n < 6) applyIcons.t = setTimeout(applyIcons, 4000); } else applyIcons.n = 0;
    window.__brandIcons = { 180: i180, 192: i192, 512: i512 };
    let l = document.querySelector('link[rel="apple-touch-icon"]'); if (!l) { l = document.createElement('link'); l.rel = 'apple-touch-icon'; document.head.appendChild(l); } l.href = i180;
    let f = document.querySelector('link[rel="icon"]'); if (!f) { f = document.createElement('link'); f.rel = 'icon'; document.head.appendChild(f); } f.href = i192;
    if (window.Sync && Sync.updateManifest) Sync.updateManifest();
  }

  // ---------- التطبيق ----------
  function apply() {
    const t = D().theme || {}, sc = SCENES[t.bg] || SCENES.night;
    root.dataset.tone = sc.tone; root.dataset.cards = t.cards || 'color';
    const img = t.bg === 'photo' ? (PHOTOS.find(p => p.id === t.photo) || PHOTOS[0]) : null;
    root.style.setProperty('--photo', img ? 'url("' + img.url + '")' : 'none');
    root.style.setProperty('--bg-blur', (t.blur || 0) + 'px'); root.style.setProperty('--bg-dim', String(t.dim ?? .35));
    if (t.bg === 'pattern') { root.style.setProperty('--pattern', patternURL(t.pattern || 'islamic', t.patColor || 'rgba(255,255,255,.22)')); root.style.setProperty('--pat-size', ((PATTERNS[t.pattern || 'islamic'] || {}).size || 60) * (t.patScale || 1) + 'px'); root.style.setProperty('--bg-color', t.color || '#141a33'); }
    ['stars', 'aurora', 'ridge'].forEach(k => { const v = (t.fx || {})[k]; if (v === true) root.dataset[k] = 'on'; else if (v === false) root.dataset[k] = 'off'; else delete root.dataset[k]; });
    if (t.bg === 'mesh') { root.style.setProperty('--m1', t.m1 || '#22163f'); root.style.setProperty('--m2', t.m2 || '#ff6aa2'); root.style.setProperty('--m3', t.m3 || '#6a8bff'); }
    const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = sc.meta || t.color || '#0a1330';
    const isBody = f => { const x = FONTS.find(y => y.family === f); return x && ['sans', 'kufi', 'naskh'].includes(x.kind); };
    const ui = isBody(t.fontUi) ? t.fontUi : 'Almarai', head = FONTS.some(y => y.family === t.fontHead) ? t.fontHead : ui;
    loadFont(ui); loadFont(head);
    root.style.setProperty('--font-ui', '"' + ui + '"'); root.style.setProperty('--font-head', '"' + head + '"');
    const wl = document.getElementById('wordLogo');
    if (wl && D().brand) { const b = brand(); loadFont(b.font); const svg = logoSVG(b); if (wl.dataset.svg !== svg || !wl.querySelector("svg")) { wl.innerHTML = svg; wl.dataset.svg = svg; wl.classList.add('svg'); } }
    else if (wl) wl.classList.remove('svg');
    const nm = (D().name || '').trim(); document.title = nm ? 'مدار ' + nm : 'مدار';
    applyIcons();
  }
  function setPreset(id) {
    const mine = (D().myThemes || []).find(x => x.id === id);
    if (mine) { D().theme = Object.assign({}, D().theme || {}, JSON.parse(JSON.stringify(mine.theme)), { preset: id }); S.save(); return; }
    const ph = id.startsWith('photo-') ? PHOTOS.find(x => 'photo-' + x.id === id) : null;
    if (ph) { D().theme = Object.assign({}, D().theme || {}, { bg: 'photo', photo: ph.id, accent: ph.accent, preset: id }); S.save(); return; }
    const p = PRESETS.find(x => x.id === id); if (!p) return;
    const t = Object.assign({}, D().theme || {}, { bg: p.bg, accent: p.accent, preset: p.id });
    ['m1', 'm2', 'm3', 'color'].forEach(k => { if (p[k]) t[k] = p[k]; });
    D().theme = t; S.save();
  }

  function saveMine(name) { const d = D(); d.myThemes = d.myThemes || []; const th = JSON.parse(JSON.stringify(d.theme || {})); delete th.preset; delete th.hidden; const id = 'mine-' + Date.now().toString(36); d.myThemes.push({ id, name: name || 'ثيمي ' + (d.myThemes.length + 1), theme: th }); d.theme.preset = id; S.save(); return id; }
  window.Brand = { SCENES, PRESETS, PHOTOS, PATTERNS, FONTS, SHAPES, loadFont, logoSVG, iconPNG, brand, apply, setPreset, saveMine, patternURL };
  S.onChange(apply);
  apply();
})();
