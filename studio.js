/* ============ أصيل · A9eel Studio ============
   الاستوديو يعدّل موقع الشخص نفسه مباشرة (نفس البيانات)، والمعاينة تتحدث فوراً.
   بعد التصدير يقدر يكمل يغيّر من داخل موقعه (تخصيص + الإعدادات). */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const frame = $('#frame');
  let A = null; // نافذة موقع الشخص
  const D = () => A.Store.data, save = () => A.Store.save();
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2200); };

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
  const NAMES = ['سارة', 'فيصل', 'نورة', 'عبدالله', 'ريم', 'خالد', 'لمى', 'محمد', 'جود', 'تركي'];
  function mini(p, rich, who) {
    const [sc, tr] = SCENE_BG[p.bg] || SCENE_BG.night;
    const style = '--sc:' + sc + ';--tr:' + tr + ';--ac:' + p.accent + (p.m1 ? ';--m1:' + p.m1 + ';--m2:' + p.m2 + ';--m3:' + p.m3 : '') + (p.color ? ';--cc:' + p.color : '') + (p.thumb ? ';--ph:url(' + p.thumb + ')' : '');
    if (!rich) return '<div class="mini" style="' + style + '"><div class="mh"><i></i><s></s></div><div class="mc big"><u></u><u></u><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u></div></div>';
    const beads = [...Array(24)].map((_, i) => { const a = i / 24 * 6.283 - 1.57; return '<circle cx="' + (30 + 22 * Math.cos(a)).toFixed(1) + '" cy="' + (30 + 22 * Math.sin(a)).toFixed(1) + '" r="2.6" fill="' + (i < 15 ? 'var(--ac)' : 'rgba(var(--tr),.25)') + '"/>'; }).join('');
    return '<div class="mini rich" style="' + style + '"><div class="mh"><i></i><b>صباح الخير يا ' + esc(who || 'سارة') + '</b></div>' +
      '<div class="mc big"><small>الجاي</small><b>اجتماع الفريق</b><em>بعد ٤٠ دقيقة</em><div class="pr"><span>الظهر <b>١٢:١١</b></span><span>العصر <b>٣:١٩</b></span><span>المغرب <b>٥:٤٠</b></span></div></div>' +
      '<div class="mc"><svg viewBox="0 0 60 60">' + beads + '<text x="30" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ac)">٢١</text></svg></div>' +
      '<div class="mc"><small>الماء</small><div class="cups">' + [...Array(8)].map((_, i) => '<i class="' + (i < 5 ? 'f' : '') + '"></i>').join('') + '</div></div>' +
      '<div class="mc"><small>الراتب</small><b class="n">٨ أيام</b></div><div class="mc"><small>مزاجي</small><b class="n">😄</b></div></div>';
  }

  // ---------- الواجهة: بطاقات طايرة تتبدل ----------
  const HERO = [['photo-coast', 'sunset-pink', 'aurora-green'], ['galaxy-pink', 'photo-dunes', 'mesh-lagoon'], ['photo-lake', 'mesh-candy', 'rose-gold'], ['mono-red', 'photo-forest', 'paper-navy']];
  let heroI = 0, PRESETS = null;
  const presetById = id => { if (id.startsWith('photo-')) { const p = A.Brand.PHOTOS.find(x => 'photo-' + x.id === id); return p && { id, name: p.name, bg: 'photo', accent: p.accent, thumb: p.thumb }; } return PRESETS.find(p => p.id === id); };
  function hero() {
    if (!PRESETS) return;
    const set = HERO[heroI % HERO.length].map(presetById).filter(Boolean);
    const box = $('#heroShow');
    if (!box.children.length) box.innerHTML = set.map(() => '<div class="hs-card"></div>').join('');
    [...box.children].forEach((c, i) => { c.style.opacity = 0; setTimeout(() => { c.innerHTML = mini(set[i], true, NAMES[(heroI * 3 + i) % NAMES.length]); c.style.opacity = 1; }, 250 + i * 120); c.style.transition = 'opacity .5s, transform .9s cubic-bezier(.16,1,.3,1)'; });
    heroI++;
  }

  // ---------- الخطوات ----------
  const STEPS = [['secs', 'وش يومك؟'], ['theme', 'الثيم'], ['bg', 'الخلفية'], ['font', 'الخط'], ['id', 'هويتك'], ['go', 'موقعك']];
  let step = 0; const seen = new Set([0]);
  function renderSteps() {
    $('#steps').innerHTML = STEPS.map(([k, n], i) => '<button type="button" role="tab" data-step="' + i + '" class="' + (i === step ? 'on' : '') + (seen.has(i) && i !== step ? ' done' : '') + '" aria-selected="' + (i === step) + '"><b>' + (seen.has(i) && i !== step ? '✓' : i + 1) + '</b>' + n + '</button>').join('');
  }
  function go(i) { step = Math.max(0, Math.min(STEPS.length - 1, i)); seen.add(step); renderSteps(); render(); $('#panel').scrollTop = 0; if (STEPS[step][0] === 'go') celebrate(); if (STEPS[step][0] !== 'secs') showPage('home'); }
  $('#steps').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) go(+b.dataset.step); });
  const navBtns = () => '<div class="nav-btns">' + (step > 0 ? '<button type="button" class="btn gh" data-go="-1">السابق</button>' : '<span></span>') + (step < STEPS.length - 1 ? '<button type="button" class="btn pri" data-go="1">التالي</button>' : '') + '</div>';

  const T = () => D().theme || (D().theme = {});
  const B = () => A.Brand.brand();
  const firstName = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); return /^(عبد|أبو|ابو|أم|ام)$/.test(w[0] || '') && w[1] ? w[0] + ' ' + w[1] : (w[0] || ''); };
  const pu = (k, c) => A.Brand.patternURL(k, c).replace(/"/g, "'");
  const setBrand = patch => { D().brand = Object.assign({}, D().brand || {}, patch); save(); };
  const COLORS = ['#7fb8ff', '#9d8bff', '#ff8fc7', '#ff6f6f', '#ff9a62', '#ffd28a', '#f2e86d', '#7be0a6', '#2fd5c5', '#4d8bff', '#ffffff', '#1a1a2e'];
  const CNAME = { '#7fb8ff': 'أزرق سماوي', '#9d8bff': 'بنفسجي', '#ff8fc7': 'وردي', '#ff6f6f': 'أحمر', '#ff9a62': 'برتقالي', '#ffd28a': 'ذهبي', '#f2e86d': 'أصفر', '#7be0a6': 'نعناعي', '#2fd5c5': 'فيروزي', '#4d8bff': 'أزرق', '#ffffff': 'أبيض', '#1a1a2e': 'كحلي غامق' };
  const swatches = (attr, cur, list) => (list || COLORS).map(c => '<button type="button" style="background:' + c + '" data-' + attr + '="' + c + '" class="' + (cur === c ? 'on' : '') + '" aria-label="' + (CNAME[c] || c) + '"></button>').join('');
  const picker = (id, val, label) => '<label class="cpick" title="' + (label || 'لون آخر') + '"><input type="color" id="' + id + '" value="' + val + '" aria-label="' + (label || 'لون آخر') + '"><span style="background:' + val + '"></span></label>';
  const tog3 = (k, v) => '<span class="tog" role="group">' + [['auto', 'تلقائي'], ['on', 'يظهر'], ['off', 'مخفي']].map(([x, n]) => '<button type="button" data-fx="' + k + '" data-v="' + x + '" class="' + ((v === true ? 'on' : v === false ? 'off' : 'auto') === x ? 'on' : '') + '">' + n + '</button>').join('') + '</span>';

  // تصنيفات «وش يومك؟»
  const CATSUI = [['deen', 'أذكاري', '🕌', 'تسبيح، ورد، أذكار، كهف، صيام، قبلة'], ['prod', 'إنتاجيتي', '⏱️', 'تركيز، أهم ٣، خطة الأسبوع، أهداف'], ['health', 'صحتي', '💪', 'ماء، نوم، خطوات، مزاج، أدوية'], ['money', 'فلوسي', '💰', 'مصاريف، ميزانية، راتب، اشتراكات'],
    ['fun', 'هواياتي', '🎉', 'مباريات، كتب، عجلة، عداد، ذكريات'], ['life', 'حياتي', '🏠', 'مقاضي، طقس، سيارة، وثائق'], ['study', 'دراستي', '🎓', 'محاضرات، اختبار، جدول، معدل'], ['creator', 'صناع المحتوى', '🎬', 'متابعينك بكل المنصات']];
  let open = null, fontTarget = 'ui', lastUndo = null;

  async function render() {
    const k = STEPS[step][0], P = $('#panel');
    if (k === 'secs') {
      const all = A.MW.all(), ws = D().widgets || [], have = new Set(ws.map(w => w.type));
      P.innerHTML = '<h2>وش يومك؟</h2><p class="lead">ضيف الأقسام اللي تبغاها وتصفّحها. اضغط على أي مجموعة تنضاف كلها، وشيل اللي ما تبيه.</p>' +
        (lastUndo ? '<div class="undo">✓ ' + esc(lastUndo.msg) + ' <button type="button" class="btn gh" data-undo>تراجع</button></div>' : '') +
        '<div class="cgrid">' + CATSUI.map(([c, n, ic, d]) => {
          const list = Object.entries(all).filter(([, v]) => v.cat === c), on = list.filter(([id]) => have.has(id)).length;
          return '<div class="ccard' + (on ? ' added' : '') + (open === c ? ' open' : '') + '"><button type="button" class="ch" data-cat="' + c + '" aria-expanded="' + (open === c) + '"><span class="ci">' + ic + '</span><span class="ct"><b>' + n + '</b><small>' + (on ? on + ' من ' + list.length + ' مضافة · اضغط للتعديل' : d) + '</small></span><span class="cs">' + (on ? '✓' : '+') + '</span></button>' +
            (open === c ? '<div class="chips">' + list.map(([id, v]) => '<button type="button" class="chip' + (have.has(id) ? ' on' : '') + '" data-wt="' + id + '" aria-pressed="' + have.has(id) + '">' + (have.has(id) ? '✓ ' : '+ ') + esc(v.name) + '</button>').join('') + '</div>' : '') + '</div>';
        }).join('') + '</div>' + navBtns();
    }
    if (k === 'theme') {
      const cur = T().preset;
      const card = p => '<button type="button" class="tcard' + (cur === p.id ? ' on' : '') + '" data-preset="' + p.id + '"><div class="tv">' + mini(p) + '</div><span>' + esc(p.name) + '</span></button>';
      const mine = (D().myThemes || []).map(m => ({ id: m.id, name: m.name, bg: m.theme.bg, accent: m.theme.accent, m1: m.theme.m1, m2: m.theme.m2, m3: m.theme.m3, color: m.theme.color, thumb: m.theme.bg === 'photo' ? (A.Brand.PHOTOS.find(x => x.id === m.theme.photo) || {}).thumb : null }));
      const photos = A.Brand.PHOTOS.map(p => ({ id: 'photo-' + p.id, name: p.name, bg: 'photo', accent: p.accent, thumb: p.thumb }));
      const POP = ['photo-coast', 'night-gold', 'photo-lake', 'sunset-pink', 'aurora-green', 'mesh-candy'];
      const groups = []; PRESETS.forEach(p => { let g = groups.find(x => x.bg === p.bg); if (!g) groups.push(g = { bg: p.bg, list: [] }); g.list.push(p); });
      P.innerHTML = '<h2>الثيم</h2><p class="lead">' + (PRESETS.length + photos.length) + ' ثيم: مشاهد طبيعة هادئة وألوان. اضغط وشوف موقعك يتغير.</p>' +
        (mine.length ? '<h3>ثيماتي</h3><div class="grid g-themes">' + mine.map(card).join('') + '</div>' : '') +
        '<h3>الأكثر استخداماً</h3><div class="grid g-themes">' + POP.map(id => card(presetById(id))).join('') + '</div>' +
        '<h3>مشاهد من الطبيعة</h3><div class="grid g-themes">' + photos.map(card).join('') + '</div>' +
        groups.map(g => '<h3>' + A.Brand.SCENES[g.bg].name + '</h3><div class="grid g-themes">' + g.list.map(card).join('') + '</div>').join('') +
        '<p class="hint">تبي ثيم خاص فيك؟ صممه في «الخلفية» واضغط «احفظ كثيم».</p>' + navBtns();
    }
    if (k === 'bg') {
      const t = T(), sc = A.Brand.SCENES, fx = t.fx || {};
      const ph0 = A.Brand.PHOTOS.find(p => p.id === t.photo) || A.Brand.PHOTOS[0];
      P.innerHTML = '<h2>الخلفية</h2><p class="lead">اختر الجو اللي يريحك، وعدّل كل التفاصيل.</p><div class="grid g-scenes">' + Object.keys(sc).map(s => {
        const [g] = SCENE_BG[s];
        return '<button type="button" class="tcard' + (t.bg === s ? ' on' : '') + '" data-scene="' + s + '"><div class="tv" style="aspect-ratio:1;background:' + g + ';--m1:' + (t.m1 || '#22163f') + ';--m2:' + (t.m2 || '#ff6aa2') + ';--m3:' + (t.m3 || '#6a8bff') + ';--cc:' + (t.color || '#141a33') + ';--ph:url(' + ph0.thumb + ');--pt:' + pu('islamic', 'rgba(255,255,255,.3)') + '"></div><span>' + sc[s].name + '</span></button>';
      }).join('') + '</div>' +
        (t.bg === 'photo' ? '<h3>المشهد</h3><div class="grid g-photos">' + A.Brand.PHOTOS.map(p => '<button type="button" class="phc' + (ph0.id === p.id ? ' on' : '') + '" data-photo="' + p.id + '" style="background-image:url(' + p.thumb + ')"><span>' + p.name + '</span></button>').join('') + '</div>' +
          '<label class="rng">تغبيش<input type="range" min="0" max="24" data-rg="blur" value="' + (t.blur || 0) + '"></label><label class="rng">تعتيم<input type="range" min="0" max=".8" step=".05" data-rg="dim" value="' + (t.dim ?? .35) + '"></label>' : '') +
        (t.bg === 'pattern' ? '<h3>النقشة</h3><div class="grid g-pats">' + Object.entries(A.Brand.PATTERNS).map(([id, p]) => '<button type="button" class="ptc' + ((t.pattern || 'islamic') === id ? ' on' : '') + '" data-pat="' + id + '" style="background:' + pu(id, 'rgba(255,255,255,.55)') + ' 0 0/' + Math.min(p.size, 46) + 'px, ' + (t.color || '#141a33') + '"><span>' + p.name + '</span></button>').join('') + '</div>' +
          '<div class="row"><span class="lbl">لون الخلفية</span>' + picker('bgc', t.color || '#141a33', 'لون الخلفية') + '<span class="lbl">لون النقشة</span>' + picker('patc', toHex(t.patColor) || '#ffffff', 'لون النقشة') + '</div>' +
          '<label class="rng">حجم النقشة<input type="range" min=".5" max="2.5" step=".1" data-rg="patScale" value="' + (t.patScale || 1) + '"></label>' : '') +
        (t.bg === 'mesh' ? '<h3>ألوان التدرج</h3><div class="row">' + picker('m1', t.m1 || '#22163f', 'اللون ١') + picker('m2', t.m2 || '#ff6aa2', 'اللون ٢') + picker('m3', t.m3 || '#6a8bff', 'اللون ٣') + '</div>' : '') +
        (t.bg === 'color' ? '<h3>اللون</h3><div class="row">' + picker('bgc', t.color || '#101b3a', 'لون الخلفية') + '</div>' : '') +
        (t.bg === 'image' ? '<h3>صورتك</h3><label class="btn gh" style="display:inline-block">اختر صورة من جهازك<input type="file" id="bgImg" accept="image/*" hidden></label><label class="rng">تعتيم<input type="range" min="0" max=".8" step=".05" data-rg="dim" value="' + (t.dim ?? .35) + '"></label>' : '') +
        '<h3>المؤثرات</h3><div class="fxrow"><span class="lbl">النجوم</span>' + tog3('stars', fx.stars) + '</div><div class="fxrow"><span class="lbl">الشفق</span>' + tog3('aurora', fx.aurora) + '</div><div class="fxrow"><span class="lbl">الجبال</span>' + tog3('ridge', fx.ridge) + '</div>' +
        '<h3>اللون الأساسي</h3><div class="sw">' + swatches('acc', t.accent, COLORS.slice(0, 10)) + picker('accp', t.accent || '#7fb8ff') + '</div>' +
        '<h3>البطاقات</h3><label class="rng">الشفافية<input type="range" min="0" max="2.5" step=".1" data-rg="glass" value="' + (t.glass ?? 1) + '"></label><label class="rng">استدارة الزوايا<input type="range" min="0" max="28" data-rg="radius" value="' + (t.radius ?? 14) + '"></label>' +
        '<h3>احفظه كثيم خاص فيك</h3><div class="save-th"><input class="fld" id="thName" placeholder="اسم ثيمك، مثلاً: هدوء الليل" maxlength="20" aria-label="اسم الثيم"><button type="button" class="btn pri" id="thSave">احفظ كثيم</button></div>' + navBtns();
    }
    if (k === 'font') {
      const t = T(), cur = t.fontUi || 'Almarai';
      P.innerHTML = '<h2>الخط</h2><p class="lead">خط الموقع لازم يكون مريح للقراءة. الخطوط المزخرفة تلقاها في «خط العناوين».</p><div class="row" style="margin-bottom:10px"><span class="tog"><button type="button" data-ft="ui" class="' + (fontTarget === 'ui' ? 'on' : '') + '">خط الموقع</button><button type="button" data-ft="head" class="' + (fontTarget === 'head' ? 'on' : '') + '">خط العناوين</button></span></div>' +
        '<div class="fonts">' + A.Brand.FONTS.filter(f => f.kind !== 'latin' && (fontTarget === 'head' || ['sans', 'kufi', 'naskh'].includes(f.kind))).map(f => '<button type="button" class="fcard' + (((fontTarget === 'ui' ? cur : (t.fontHead || cur)) === f.family) ? ' on' : '') + '" data-font="' + f.family + '"><b style="font-family:\'' + f.family + '\'">صباح الخير يا ' + esc(firstName(D().name) || 'سارة') + '</b><small>' + f.label + '</small></button>').join('') + '</div>' + navBtns();
      A.Brand.FONTS.forEach(f => loadFontHere(f.family));
    }
    if (k === 'id') {
      const b = B(), word = b.style === 'word';
      P.innerHTML = '<h2>هويتك</h2><p class="lead">اسمك يطلع في الترحيب، وشعارك يطلع فوق في موقعك ويصير أيقونة التطبيق.</p>' +
        '<label class="flbl">اسمك<input class="fld" id="nm" value="' + esc(D().name || '') + '" placeholder="مثلاً: عبد الرحمن" maxlength="24"></label>' +
        '<div class="logo-stage"><div class="logo-big" id="lgBig"></div><div class="homescreen" id="home"><i></i><i></i><i></i><i></i><span class="me" id="meIc"></span><i></i><small id="meNm"></small></div></div>' +
        '<div class="row"><span class="tog"><button type="button" data-style="word" class="' + (word ? 'on' : '') + '">توقيع (اسمك كامل)</button><button type="button" data-style="mark" class="' + (!word ? 'on' : '') + '">حرف داخل شكل</button></span></div>' +
        '<label class="flbl">نص الشعار' + (word ? ' (يتغير مع اسمك لو تركته فاضي)' : '') + '<input class="fld" id="lgTx" value="' + esc(D().brand && D().brand.text || '') + '" placeholder="' + esc(b.text) + '" maxlength="' + (word ? 16 : 3) + '"></label>' +
        (word ? '<label class="flbl">تحته بالإنجليزي (اختياري)<input class="fld" id="lgSub" dir="ltr" value="' + esc(b.sub || '') + '" placeholder="Abdulrahman" maxlength="18"></label>' : '') +
        '<h3>خط الشعار</h3><div class="lfonts">' + A.Brand.FONTS.filter(f => ['display', 'ruqaa', 'naskh', 'kufi'].includes(f.kind) || ['Alexandria', 'Almarai'].includes(f.family)).map(f => '<button type="button" class="lf' + (b.font === f.family ? ' on' : '') + '" data-lfont="' + f.family + '"><b style="font-family:\'' + f.family + '\'">' + esc(b.text || 'مدار') + '</b><small>' + f.label + '</small></button>').join('') + '</div>' +
        (!word ? '<h3>الشكل</h3><div class="grid g-shapes">' + Object.keys(A.Brand.SHAPES).filter(s => s !== 'none').map(s => '<button type="button" class="opt' + (b.shape === s ? ' on' : '') + '" data-shape="' + s + '" aria-label="' + s + '"></button>').join('') + '</div>' : '') +
        '<h3>اللون</h3><div class="sw">' + swatches('c1', b.c1) + picker('c1p', b.c1) + '</div>' +
        '<div class="row" style="margin-top:10px"><span class="tog"><button type="button" data-grad="0" class="' + (!b.grad ? 'on' : '') + '">لون واحد</button><button type="button" data-grad="1" class="' + (b.grad ? 'on' : '') + '">متدرج</button></span>' + (b.grad ? '<span class="lbl">اللون الثاني</span>' + picker('c2p', b.c2, 'اللون الثاني') : '') + (!word ? '<span class="lbl">لون الحرف</span>' + picker('fgp', b.fg, 'لون الحرف') : '') + '</div>' + navBtns();
      A.Brand.FONTS.forEach(f => { if (['display', 'ruqaa', 'naskh', 'kufi'].includes(f.kind) || f.family === 'Alexandria') loadFontHere(f.family); });
      paintLogo();
    }
    if (k === 'go') {
      const link = A.Sync.link();
      P.innerHTML = '<div class="done-box"><h2>موقعك جاهز 🎉</h2><p class="lead">هذا رابطك الخاص. افتحه من جوالك أو صوّر الرمز، وكل أجهزتك تتزامن تلقائياً.</p>' +
        '<div class="qr" id="qr"></div><div class="linkrow"><input class="fld" id="lk" readonly value="' + esc(link) + '" aria-label="رابطك"><button type="button" class="btn pri" id="cp">نسخ</button></div>' +
        '<div class="row" style="justify-content:center;margin-top:12px"><a class="btn gh" href="' + esc(link) + '" target="_blank" rel="noopener" style="text-decoration:none">افتح موقعي</a></div>' +
        '<p class="warnbox">⚠️ رابطك هو مفتاح بياناتك. لا تحطه في ستوري ولا ترسله لأحد. لو تبي تصوّر الموقع، صوّر الشاشة بدون الرابط.</p>' +
        '<div class="install"><div><b>على الآيفون:</b> افتح الرابط في Safari ← زر المشاركة ⬆ ← «إضافة إلى الشاشة الرئيسية». يصير تطبيق بأيقونتك.</div><div><b>على أندرويد:</b> افتح الرابط في Chrome ← القائمة ⋮ ← «تثبيت التطبيق».</div><div><b>على الكمبيوتر:</b> افتح الرابط وحطه في المفضلة، أو ثبّته من شريط العنوان.</div></div>' +
        '<p class="privacy">🔒 بياناتك في جهازك، والمزامنة مشفرة بمفتاح داخل رابطك. لا نحن ولا غيرنا نقدر نقرأها. وتقدر تغيّر أي شي بعدين من داخل موقعك: زر «تخصيص» والإعدادات.</p></div>' + navBtns();
      loadQR().then(() => { const q = qrcode(0, 'M'); q.addData(link); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }).catch(() => { });
    }
  }
  function toHex(c) { if (!c) return null; if (c[0] === '#') return c.slice(0, 7); const m = c.match(/\d+/g); return m ? '#' + m.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('') : null; }
  function addWidget(type) {
    const def = A.MW.get(type); if (!def) return null;
    const w = { id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type, title: def.title, col: 2, page: def.cat };
    if (def.init) def.init(w, Object.assign({}, A.MW.util, { D: D() }));
    (D().widgets = D().widgets || []).push(w); return w;
  }
  function showPage(pg) { try { const h = A.location.hash.match(/&k=[^&]*/); A.location.hash = '#/' + pg + (h ? h[0] : ''); } catch (e) { } }
  function flash(id) { setTimeout(() => { try { const el = A.document.querySelector('[data-blk="' + id + '"]'); if (el) { const col = el.closest('.col'); if (col && col.scrollHeight > col.clientHeight + 4) col.scrollTo({ top: col.scrollTop + el.getBoundingClientRect().top - col.getBoundingClientRect().top - 12, behavior: 'smooth' }); const r = el.getBoundingClientRect(); A.scrollTo({ top: A.scrollY + r.top - Math.max(80, (A.innerHeight - r.height) / 2), behavior: 'smooth' }); el.classList.remove('w-pop'); void el.offsetWidth; el.classList.add('w-pop'); } } catch (e) { } }, 350); }

  async function paintLogo() {
    const b = B();
    await A.Brand.loadFont(b.font); await loadFontHere(b.font);
    if ($('#lgBig')) $('#lgBig').innerHTML = A.Brand.logoSVG(b);
    if ($('#meIc')) { const png = await A.Brand.iconPNG(120, b); $('#meIc').innerHTML = '<img src="' + png + '" alt="أيقونة تطبيقك">'; $('#meNm').textContent = firstName(D().name) || 'مدار'; }
    $$('[data-shape]').forEach(x => { x.innerHTML = A.Brand.logoSVG(Object.assign({}, b, { shape: x.dataset.shape, style: 'mark', text: [...(b.text || 'م').replace(/\s+/g, '')][0] }), { mark: true }); x.classList.toggle('on', x.dataset.shape === b.shape); });
    $$('[data-lfont] b').forEach(x => { x.textContent = b.text || 'مدار'; });
  }
  const hereLoaded = {};
  function loadFontHere(fam) {
    if (hereLoaded[fam] || fam === 'Almarai') return Promise.resolve(); hereLoaded[fam] = true;
    const f = A.Brand.FONTS.find(x => x.family === fam); if (!f) return Promise.resolve();
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + fam.replace(/ /g, '+') + ':wght@' + f.w + '&display=swap';
    document.head.appendChild(l); return new Promise(r => { l.onload = r; l.onerror = r; });
  }
  function loadQR() { return window.qrcode ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }

  // ---------- الأحداث ----------
  let logoT;
  $('#panel').addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'nm') { D().name = t.value.trim(); save(); clearTimeout(logoT); logoT = setTimeout(paintLogo, 200); if ($('#lgTx') && !(D().brand && D().brand.text)) $('#lgTx').placeholder = B().text; }
    if (t.id === 'lgTx') { setBrand({ text: t.value.trim() }); clearTimeout(logoT); logoT = setTimeout(paintLogo, 150); }
    if (t.id === 'lgSub') { setBrand({ sub: t.value.trim() }); clearTimeout(logoT); logoT = setTimeout(paintLogo, 150); }
    if (t.id === 'c1p') { setBrand({ c1: t.value }); paintLogo(); }
    if (t.id === 'c2p') { setBrand({ c2: t.value }); paintLogo(); }
    if (t.id === 'fgp') { setBrand({ fg: t.value }); paintLogo(); }
    if (t.id === 'accp') { T().accent = t.value; delete T().preset; save(); }
    if (t.id === 'bgc') { T().color = t.value; delete T().preset; save(); }
    if (t.id === 'patc') { T().patColor = t.value + '55'; save(); }
    if (['m1', 'm2', 'm3'].includes(t.id)) { T()[t.id] = t.value; delete T().preset; save(); }
    if (t.dataset.rg) { T()[t.dataset.rg] = +t.value; save(); }
    if (t.type === 'color') { const s = t.parentElement.querySelector('span'); if (s) s.style.background = t.value; }
  });
  $('#panel').addEventListener('change', async e => {
    if (e.target.id === 'bgImg' && e.target.files[0]) { await A.Store.putFile('studio-bg', e.target.files[0]); T().bg = 'image'; save(); A.location.reload(); toast('حطيت صورتك'); }
  });
  $('#panel').addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) return go(step + +g.dataset.go);
    // وش يومك؟
    const cat = e.target.closest('[data-cat]'); if (cat) {
      const c = cat.dataset.cat, all = A.MW.all(), have = new Set((D().widgets || []).map(w => w.type));
      const list = Object.entries(all).filter(([, v]) => v.cat === c).map(([id]) => id);
      if (!list.some(id => have.has(id))) {
        const added = list.map(addWidget).filter(Boolean);
        if (c === 'study') { const th = T(); th.hidden = (th.hidden || []).filter(x => x !== 'lec' && x !== 'exam'); }
        save(); lastUndo = { msg: 'ضفت ' + added.length + ' أقسام في «' + CATSUI.find(x => x[0] === c)[1] + '»', ids: added.map(w => w.id) };
        toast('ضفت ' + added.length + ' أقسام ✨ شوفها في المعاينة'); open = c; showPage(c); if (added[0]) flash(added[0].id);
      } else { open = open === c ? null : c; showPage(c); }
      return render();
    }
    const wt = e.target.closest('[data-wt]'); if (wt) {
      const id = wt.dataset.wt, ex = (D().widgets || []).find(w => w.type === id);
      if (ex) { D().widgets = D().widgets.filter(w => w !== ex); lastUndo = { msg: 'شلت «' + A.MW.get(id).name + '»', back: ex }; toast('شلت «' + A.MW.get(id).name + '»'); showPage(ex.page || A.MW.get(id).cat); }
      else { const w = addWidget(id); lastUndo = { msg: 'ضفت «' + A.MW.get(id).name + '»', ids: [w.id] }; toast('ضفت «' + A.MW.get(id).name + '»'); showPage(w.page); flash(w.id); }
      save(); return render();
    }
    if (e.target.closest('[data-undo]') && lastUndo) {
      if (lastUndo.ids) { const s = new Set(lastUndo.ids); D().widgets = D().widgets.filter(w => !s.has(w.id)); }
      if (lastUndo.back) (D().widgets = D().widgets || []).push(lastUndo.back);
      lastUndo = null; save(); toast('رجعتها زي ما كانت'); return render();
    }
    // الثيم والخلفية
    const pr = e.target.closest('[data-preset]'); if (pr) { A.Brand.setPreset(pr.dataset.preset); $$('[data-preset]').forEach(x => x.classList.toggle('on', x.dataset.preset === pr.dataset.preset)); return; }
    const scn = e.target.closest('[data-scene]'); if (scn) { const s = scn.dataset.scene; T().bg = s; if (s === 'photo' && !T().photo) T().photo = A.Brand.PHOTOS[0].id; delete T().preset; save(); if (s === 'image') A.location.reload(); return render(); }
    const ph = e.target.closest('[data-photo]'); if (ph) { const p = A.Brand.PHOTOS.find(x => x.id === ph.dataset.photo); T().photo = p.id; T().accent = p.accent; delete T().preset; save(); $$('[data-photo]').forEach(x => x.classList.toggle('on', x === ph)); return; }
    const pt = e.target.closest('[data-pat]'); if (pt) { T().pattern = pt.dataset.pat; save(); $$('[data-pat]').forEach(x => x.classList.toggle('on', x === pt)); return; }
    const fx = e.target.closest('[data-fx]'); if (fx) { const t = T(); t.fx = Object.assign({}, t.fx); const v = fx.dataset.v; if (v === 'auto') delete t.fx[fx.dataset.fx]; else t.fx[fx.dataset.fx] = v === 'on'; save(); fx.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === fx)); return; }
    const ac = e.target.closest('[data-acc]'); if (ac) { T().accent = ac.dataset.acc; delete T().preset; save(); $$('[data-acc]').forEach(x => x.classList.toggle('on', x === ac)); return; }
    if (e.target.id === 'thSave') { A.Brand.saveMine($('#thName').value.trim()); toast('حفظت ثيمك ✓ تلقاه في «الثيم» تحت «ثيماتي»'); $('#thName').value = ''; return; }
    // الخط
    const ft = e.target.closest('[data-ft]'); if (ft) { fontTarget = ft.dataset.ft; return render(); }
    const fo = e.target.closest('[data-font]'); if (fo) { if (fontTarget === 'ui') T().fontUi = fo.dataset.font; else T().fontHead = fo.dataset.font; save(); $$('[data-font]').forEach(x => x.classList.toggle('on', x === fo)); return; }
    // الهوية
    const st = e.target.closest('[data-style]'); if (st) { setBrand({ style: st.dataset.style, text: '' }); return render(); }
    const sh = e.target.closest('[data-shape]'); if (sh) { setBrand({ shape: sh.dataset.shape }); return paintLogo(); }
    const c1 = e.target.closest('[data-c1]'); if (c1) { setBrand({ c1: c1.dataset.c1 }); $$('[data-c1]').forEach(x => x.classList.toggle('on', x === c1)); return paintLogo(); }
    const gr = e.target.closest('[data-grad]'); if (gr) { setBrand({ grad: gr.dataset.grad === '1' }); return render(); }
    const lf = e.target.closest('[data-lfont]'); if (lf) { setBrand({ font: lf.dataset.lfont }); $$('[data-lfont]').forEach(x => x.classList.toggle('on', x === lf)); return paintLogo(); }
    if (e.target.id === 'cp') { navigator.clipboard.writeText($('#lk').value).then(() => toast('انتسخ الرابط ✓')).catch(() => $('#lk').select()); }
  });
  // جوال / كمبيوتر (الأزرار برا الإطار عشان دايماً تقدر ترجع)
  $$('[data-dev]').forEach(b => b.onclick = () => { $$('[data-dev]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('#device').classList.toggle('phone', b.dataset.dev === 'phone'); });

  // ---------- احتفال ----------
  function celebrate() {
    const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
    const x = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, cols = ['#ffd28a', '#ff8fc7', '#9d8bff', '#7be0a6', '#7fb8ff'];
    const ps = [...Array(140)].map(() => ({ x: W / 2 + (Math.random() - .5) * 200, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: 4 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6 }));
    let t = 0; (function f() { x.clearRect(0, 0, W, H); ps.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); }); if (++t < 150) requestAnimationFrame(f); else cv.remove(); })();
  }

  // ---------- البداية ----------
  let started = false;
  function ready() {
    try { A = frame.contentWindow; } catch (e) { return; }
    if (!A || !A.Brand || !A.MW || !A.Store) return setTimeout(ready, 150);
    // نسخة قديمة من موقعه محفوظة في المتصفح؟ نحمّل الجديدة مرة وحدة
    if (!A.Brand.PHOTOS) { if (!ready.retried) { ready.retried = true; frame.src = 'app/index.html?u=' + Date.now(); } return; }
    PRESETS = A.Brand.PRESETS;
    if (!started) { started = true; hero(); setInterval(hero, 4200); }
    try { $('#devUrl').textContent = A.location.host + A.location.pathname.replace(/index\.html$/, ''); } catch (e) { }
    renderSteps(); render();
  }
  frame.addEventListener('load', ready);
  setTimeout(ready, 600);
})();
