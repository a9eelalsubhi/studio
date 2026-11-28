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
    light: { name: 'فاتح', tone: 'light', meta: '#f3ece2' }, paper: { name: 'ورق', tone: 'light', meta: '#f4efe6' }, daysky: { name: 'سماء النهار', tone: 'light', meta: '#b9dbff' }, image: { name: 'صورتك', tone: 'dark', meta: '#111111' }
  };

  // ---------- ثيمات جاهزة (٥٠+) ----------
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
    ['Rakkas', 'رقاص', '400', 'display'], ['Marhey', 'مرحي', '400;600;700', 'display'], ['Lemonada', 'ليموناضة', '400;600;700', 'display'], ['Baloo Bhaijaan 2', 'بالو', '400;600;800', 'display'],
    ['Mada', 'مدى', '400;600;900', 'sans'], ['Blaka', 'بلاكا', '400', 'display'],
    ['Poppins', 'Poppins', '400;600;800', 'latin'], ['Playfair Display', 'Playfair', '400;700;900', 'latin'], ['Bebas Neue', 'Bebas', '400', 'latin'], ['Pacifico', 'Pacifico', '400', 'latin'], ['Righteous', 'Righteous', '400', 'latin']
  ].map(([family, label, w, kind]) => ({ family, label, w, kind }));
  const loaded = {};
  function loadFont(family) {
    const f = FONTS.find(x => x.family === family); if (!f || loaded[family] || family === 'Almarai') return Promise.resolve();
    loaded[family] = true;
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + family.replace(/ /g, '+') + ':wght@' + f.w + '&display=swap';
    document.head.appendChild(l);
    return new Promise(r => { l.onload = () => document.fonts.load('700 40px "' + family + '"').then(r, r); l.onerror = r; });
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
  const BRAND_DEF = { text: '', font: 'Almarai', shape: 'squircle', c1: '#7fb8ff', c2: '#2c5aa8', fg: '#ffffff', grad: true, weight: 800 };
  const brand = () => Object.assign({}, BRAND_DEF, { text: (D().name || 'مدار').trim().split(/\s+/)[0].slice(0, 2) }, D().brand || {});
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function logoSVG(b, opts) {
    b = Object.assign(brand(), b || {}); opts = opts || {};
    const t = (b.text || 'م').trim(), len = [...t].length, shape = SHAPES[b.shape];
    const fs = shape ? Math.min(118, 220 / Math.max(1.4, len * .9)) : Math.min(150, 360 / Math.max(1, len * .75));
    const gid = 'g' + Math.random().toString(36).slice(2, 7);
    const fill = b.grad ? 'url(#' + gid + ')' : b.c1;
    const W = shape ? 200 : Math.max(200, len * fs * .7 + 40);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' 200"' + (opts.size ? ' width="' + opts.size + '" height="' + opts.size + '"' : '') + ' role="img" aria-label="' + esc(t) + '">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + b.c1 + '"/><stop offset="1" stop-color="' + b.c2 + '"/></linearGradient></defs>' +
      (shape ? '<path d="' + shape + '" fill="' + fill + '"/><path d="' + shape + '" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="3"/>' : '') +
      '<text x="' + (W / 2) + '" y="104" text-anchor="middle" dominant-baseline="central" font-family="\'' + b.font + '\', Almarai, sans-serif" font-weight="' + b.weight + '" font-size="' + fs.toFixed(0) + '" fill="' + (shape ? b.fg : fill) + '">' + esc(t) + '</text></svg>';
  }
  async function iconPNG(size, b) {
    b = Object.assign(brand(), b || {}); await loadFont(b.font);
    try { await document.fonts.load(b.weight + ' 100px "' + b.font + '"'); } catch (e) { }
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), k = size / 200;
    const g = x.createLinearGradient(0, 0, size, size); g.addColorStop(0, b.c1); g.addColorStop(1, b.grad ? b.c2 : b.c1);
    x.fillStyle = g; x.fillRect(0, 0, size, size); // أيقونة التطبيق مربعة والجوال يدورها
    const t = (b.text || 'م').trim(), len = [...t].length, fs = Math.min(118, 220 / Math.max(1.4, len * .9)) * k * 1.05;
    x.fillStyle = b.fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
    x.font = b.weight + ' ' + fs + 'px "' + b.font + '", Almarai, sans-serif';
    x.fillText(t, size / 2, size / 2 + fs * .06);
    return cv.toDataURL('image/png');
  }
  let iconSig = '';
  async function applyIcons() {
    const b = brand(), sig = JSON.stringify(b); if (sig === iconSig) return; iconSig = sig;
    const i180 = await iconPNG(180), i192 = await iconPNG(192), i512 = await iconPNG(512);
    window.__brandIcons = { 180: i180, 192: i192, 512: i512 };
    let l = document.querySelector('link[rel="apple-touch-icon"]'); if (!l) { l = document.createElement('link'); l.rel = 'apple-touch-icon'; document.head.appendChild(l); } l.href = i180;
    let f = document.querySelector('link[rel="icon"]'); if (!f) { f = document.createElement('link'); f.rel = 'icon'; document.head.appendChild(f); } f.href = i192;
    if (window.Sync && Sync.updateManifest) Sync.updateManifest();
  }

  // ---------- التطبيق ----------
  function apply() {
    const t = D().theme || {}, sc = SCENES[t.bg] || SCENES.night;
    root.dataset.tone = sc.tone;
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
    const p = PRESETS.find(x => x.id === id); if (!p) return;
    const t = Object.assign({}, D().theme || {}, { bg: p.bg, accent: p.accent, preset: p.id });
    ['m1', 'm2', 'm3', 'color'].forEach(k => { if (p[k]) t[k] = p[k]; });
    D().theme = t; S.save();
  }

  window.Brand = { SCENES, PRESETS, FONTS, SHAPES, loadFont, logoSVG, iconPNG, brand, apply, setPreset };
  S.onChange(apply);
  apply();
})();
