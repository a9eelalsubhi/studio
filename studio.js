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
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2000); };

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
    paper: ['radial-gradient(70% 50% at 10% 0%,rgba(255,220,180,.6),transparent 60%),#f4efe6', '60,40,20'], daysky: ['linear-gradient(180deg,#8fc3ff,#e6f2ff)', '30,60,110'], image: ['repeating-linear-gradient(45deg,#333 0 8px,#444 8px 16px)', '255,255,255']
  };
  function mini(p, rich) {
    const [sc, tr] = SCENE_BG[p.bg] || SCENE_BG.night;
    const style = '--sc:' + sc + ';--tr:' + tr + ';--ac:' + p.accent + (p.m1 ? ';--m1:' + p.m1 + ';--m2:' + p.m2 + ';--m3:' + p.m3 : '') + (p.color ? ';--cc:' + p.color : '');
    if (!rich) return '<div class="mini" style="' + style + '"><div class="mh"><i></i><s></s></div><div class="mc big"><u></u><u></u><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u><u></u></div><div class="mc"><u></u></div></div>';
    const beads = [...Array(24)].map((_, i) => { const a = i / 24 * 6.283 - 1.57; return '<circle cx="' + (30 + 22 * Math.cos(a)).toFixed(1) + '" cy="' + (30 + 22 * Math.sin(a)).toFixed(1) + '" r="2.6" fill="' + (i < 15 ? 'var(--ac)' : 'rgba(var(--tr),.25)') + '"/>'; }).join('');
    return '<div class="mini rich" style="' + style + '"><div class="mh"><i></i><b>صباح الخير يا ' + esc(p.who || 'أصيل') + '</b></div>' +
      '<div class="mc big"><small>الجاي</small><b>اجتماع الفريق</b><em>بعد ٤٠ دقيقة</em><div class="pr"><span>الظهر <b>١٢:١١</b></span><span>العصر <b>٣:١٩</b></span><span>المغرب <b>٥:٤٠</b></span></div></div>' +
      '<div class="mc"><svg viewBox="0 0 60 60">' + beads + '<text x="30" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ac)">٢١</text></svg></div>' +
      '<div class="mc"><small>الماء</small><div class="cups">' + [...Array(8)].map((_, i) => '<i class="' + (i < 5 ? 'f' : '') + '"></i>').join('') + '</div></div>' +
      '<div class="mc"><small>الراتب</small><b class="n">٨ أيام</b></div><div class="mc"><small>مزاجي</small><b class="n">😄</b></div></div>';
  }

  // ---------- الواجهة: بطاقات طايرة تتبدل ----------
  const HERO = [['night-gold', 'sunset-pink', 'aurora-green'], ['galaxy-pink', 'mesh-lagoon', 'dunes-sand'], ['rose-gold', 'mesh-candy', 'sea-aqua'], ['mono-red', 'paper-navy', 'mesh-fire']];
  let heroI = 0, PRESETS = null;
  function hero() {
    if (!PRESETS) return;
    const set = HERO[heroI++ % HERO.length].map(id => PRESETS.find(p => p.id === id)).filter(Boolean);
    const box = $('#heroShow');
    if (!box.children.length) box.innerHTML = set.map(() => '<div class="hs-card"></div>').join('');
    [...box.children].forEach((c, i) => { c.style.opacity = 0; setTimeout(() => { c.innerHTML = mini(set[i], true); c.style.opacity = 1; }, 250 + i * 120); c.style.transition = 'opacity .5s, transform .9s cubic-bezier(.16,1,.3,1)'; });
  }

  // ---------- الخطوات ----------
  const STEPS = [['secs', 'وش يومك؟'], ['theme', 'الثيم'], ['bg', 'الخلفية'], ['font', 'الخط'], ['id', 'هويتك'], ['go', 'موقعك']];
  let step = 0; const seen = new Set([0]);
  function renderSteps() {
    $('#steps').innerHTML = STEPS.map(([k, n], i) => '<button type="button" role="tab" data-step="' + i + '" class="' + (i === step ? 'on' : '') + (seen.has(i) && i !== step ? ' done' : '') + '" aria-selected="' + (i === step) + '"><b>' + (seen.has(i) && i !== step ? '✓' : i + 1) + '</b>' + n + '</button>').join('');
  }
  function go(i) { step = Math.max(0, Math.min(STEPS.length - 1, i)); seen.add(step); renderSteps(); render(); $('#panel').scrollTop = 0; if (STEPS[step][0] === 'go') celebrate(); }
  $('#steps').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) go(+b.dataset.step); });
  const navBtns = () => '<div class="nav-btns">' + (step > 0 ? '<button type="button" class="btn gh" data-go="-1">السابق</button>' : '<span></span>') + (step < STEPS.length - 1 ? '<button type="button" class="btn pri" data-go="1">التالي</button>' : '') + '</div>';

  const T = () => D().theme || (D().theme = {});
  const B = () => Object.assign(A.Brand.brand(), D().brand || {});
  const setBrand = patch => { D().brand = Object.assign(B(), patch); save(); };
  const COLORS = ['#7fb8ff', '#9d8bff', '#ff8fc7', '#ff6f6f', '#ff9a62', '#ffd28a', '#f2e86d', '#7be0a6', '#2fd5c5', '#4d8bff', '#ffffff', '#1a1a2e'];
  const CNAME = { '#7fb8ff': 'أزرق سماوي', '#9d8bff': 'بنفسجي', '#ff8fc7': 'وردي', '#ff6f6f': 'أحمر', '#ff9a62': 'برتقالي', '#ffd28a': 'ذهبي', '#f2e86d': 'أصفر', '#7be0a6': 'نعناعي', '#2fd5c5': 'فيروزي', '#4d8bff': 'أزرق', '#ffffff': 'أبيض', '#1a1a2e': 'كحلي غامق' };

  async function render() {
    const k = STEPS[step][0], P = $('#panel');
    if (k === 'id') {
      const b = B();
      P.innerHTML = '<h2>هويتك</h2><p class="lead">اسمك يطلع في الترحيب، وشعارك يصير أيقونة التطبيق على جوالك.</p>' +
        '<input class="fld" id="nm" aria-label="اسمك" value="' + esc(D().name || '') + '" placeholder="اسمك، مثلاً: أصيل" maxlength="24">' +
        '<h3>شعارك</h3><div class="logo-stage"><div class="logo-big" id="lgBig"></div><div class="homescreen" id="home"><i></i><i></i><i></i><i></i><span class="me" id="meIc"></span><i></i><small id="meNm"></small></div></div>' +
        '<input class="fld" id="lgTx" aria-label="نص الشعار" value="' + esc(b.text) + '" placeholder="حرف أو حرفين، أو اسمك" maxlength="10">' +
        '<h3>الشكل</h3><div class="grid g-shapes">' + Object.keys(A.Brand.SHAPES).map(s => '<button type="button" class="opt' + (b.shape === s ? ' on' : '') + '" data-shape="' + s + '">' + A.Brand.logoSVG(Object.assign({}, b, { shape: s, text: b.text })) + '</button>').join('') + '</div>' +
        '<h3>الألوان</h3><div class="sw" id="c1">' + COLORS.map(c => '<button type="button" style="background:' + c + '" data-c1="' + c + '" class="' + (b.c1 === c ? 'on' : '') + '" aria-label="' + CNAME[c] + '"></button>').join('') + '<input type="color" id="c1p" aria-label="لون آخر" value="' + b.c1 + '"></div>' +
        '<div class="row" style="margin-top:10px"><span class="tog"><button type="button" data-grad="1" class="' + (b.grad ? 'on' : '') + '">متدرج</button><button type="button" data-grad="0" class="' + (!b.grad ? 'on' : '') + '">لون واحد</button></span>' + (b.grad ? '<label class="row" style="font-size:13px;color:var(--ink2)">اللون الثاني<input type="color" id="c2p" value="' + b.c2 + '"></label>' : '') + '<label class="row" style="font-size:13px;color:var(--ink2)">لون الحرف<input type="color" id="fgp" value="' + b.fg + '"></label></div>' +
        '<h3>خط الشعار</h3><div class="sw">' + A.Brand.FONTS.filter(f => f.kind !== 'sans' || f.family === 'Almarai').slice(0, 16).map(f => '<button type="button" class="opt' + (b.font === f.family ? ' on' : '') + '" data-lfont="' + f.family + '" style="width:auto;height:auto;border-radius:12px;padding:8px 12px;font-family:\'' + f.family + '\';font-size:18px">' + esc(f.kind === 'latin' ? 'Aa' : 'أصيل') + '</button>').join('') + '</div>' + navBtns();
      for (const f of A.Brand.FONTS) loadFontHere(f.family);
      paintLogo();
    }
    if (k === 'theme') {
      const cur = T().preset;
      const card = p => '<button type="button" class="tcard' + (cur === p.id ? ' on' : '') + '" data-preset="' + p.id + '"><div class="tv">' + mini(p) + '</div><span>' + esc(p.name) + '</span></button>';
      const POP = ['night-gold', 'sunset-pink', 'aurora-green', 'mesh-candy', 'galaxy-violet', 'paper-navy'];
      const groups = []; PRESETS.forEach(p => { let g = groups.find(x => x.bg === p.bg); if (!g) groups.push(g = { bg: p.bg, list: [] }); g.list.push(p); });
      P.innerHTML = '<h2>الثيم</h2><p class="lead">' + PRESETS.length + ' ثيم جاهز. اضغط وشوف موقعك يتغير.</p><h3>الأكثر استخداماً</h3><div class="grid g-themes">' + POP.map(id => card(PRESETS.find(p => p.id === id))).join('') + '</div>' +
        groups.map(g => '<h3>' + A.Brand.SCENES[g.bg].name + '</h3><div class="grid g-themes">' + g.list.map(card).join('') + '</div>').join('') + navBtns();
    }
    if (k === 'bg') {
      const t = T(), sc = A.Brand.SCENES;
      P.innerHTML = '<h2>الخلفية</h2><p class="lead">اختر الجو اللي يريحك. تقدر تحط ألوانك أو صورتك.</p><div class="grid g-scenes">' + Object.keys(sc).map(s => { const [g, tr] = SCENE_BG[s]; return '<button type="button" class="tcard' + (t.bg === s ? ' on' : '') + '" data-scene="' + s + '"><div class="tv" style="aspect-ratio:1;background:' + g + ';--m1:' + (t.m1 || '#22163f') + ';--m2:' + (t.m2 || '#ff6aa2') + ';--m3:' + (t.m3 || '#6a8bff') + ';--cc:' + (t.color || '#101b3a') + '"></div><span>' + sc[s].name + '</span></button>'; }).join('') + '</div>' +
        (t.bg === 'mesh' ? '<h3>ألوان التدرج</h3><div class="row"><input type="color" data-mk="m1" value="' + (t.m1 || '#22163f') + '"><input type="color" data-mk="m2" value="' + (t.m2 || '#ff6aa2') + '"><input type="color" data-mk="m3" value="' + (t.m3 || '#6a8bff') + '"></div>' : '') +
        (t.bg === 'color' ? '<h3>اللون</h3><input type="color" data-mk="color" value="' + (t.color || '#101b3a') + '">' : '') +
        (t.bg === 'image' ? '<h3>صورتك</h3><label class="btn gh" style="display:inline-block">اختر صورة<input type="file" id="bgImg" accept="image/*" hidden></label>' : '') +
        '<h3>اللون الأساسي</h3><div class="sw">' + COLORS.slice(0, 10).map(c => '<button type="button" style="background:' + c + '" data-acc="' + c + '" class="' + (t.accent === c ? 'on' : '') + '" aria-label="' + CNAME[c] + '"></button>').join('') + '<input type="color" id="accp" aria-label="لون آخر" value="' + (t.accent || '#7fb8ff') + '"></div>' +
        '<h3>البطاقات</h3><label class="rng">الشفافية<input type="range" min="0" max="2.5" step=".1" data-rg="glass" value="' + (t.glass ?? 1) + '"></label><label class="rng">استدارة الزوايا<input type="range" min="0" max="28" data-rg="radius" value="' + (t.radius ?? 14) + '"></label>' + navBtns();
    }
    if (k === 'font') {
      const t = T(), cur = t.fontUi || 'Almarai';
      P.innerHTML = '<h2>الخط</h2><p class="lead">خط الموقع لازم يكون مريح للقراءة. الخطوط المزخرفة تلقاها في «خط العناوين».</p><div class="row" style="margin-bottom:10px"><span class="tog"><button type="button" data-ft="ui" class="' + (fontTarget === 'ui' ? 'on' : '') + '">خط الموقع</button><button type="button" data-ft="head" class="' + (fontTarget === 'head' ? 'on' : '') + '">خط العناوين</button></span></div>' +
        '<div class="fonts">' + A.Brand.FONTS.filter(f => f.kind !== 'latin' && (fontTarget === 'head' || ['sans', 'kufi', 'naskh'].includes(f.kind))).map(f => '<button type="button" class="fcard' + (((fontTarget === 'ui' ? cur : (t.fontHead || cur)) === f.family) ? ' on' : '') + '" data-font="' + f.family + '"><b style="font-family:\'' + f.family + '\'">صباح الخير يا ' + esc((D().name || 'أصيل').split(' ')[0]) + '</b><small>' + f.label + '</small></button>').join('') + '</div>' + navBtns();
      A.Brand.FONTS.forEach(f => loadFontHere(f.family));
    }
    if (k === 'secs') {
      const all = A.MW.all(), have = new Set((D().widgets || []).map(w => w.type));
      P.innerHTML = '<h2>وش يومك؟</h2><p class="lead">اختر الباقة اللي تشبهك، وتقدر تضيف أو تشيل بعدين. كل تصنيف يصير صفحة في موقعك.</p>' + (lastBundle ? '<div class="undo">✓ ضفت ' + lastBundle.n + ' <button type="button" class="btn gh" data-undo-b>تراجع</button></div>' : '') + '' +
        '<div class="bundles">' + BUNDLES.map((b, i) => '<button type="button" class="bundle" data-bundle="' + i + '"><b>' + b[0] + '</b><small>' + b[1] + '</small></button>').join('') + '</div>' +
        '<h3>أو اختر بنفسك</h3><div class="cats">' + A.MW.CATS.map(([c, n]) => '<button type="button" data-wcat="' + c + '" class="' + (wcat === c ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
        '<div class="wl">' + Object.entries(all).filter(([, v]) => v.cat === wcat).map(([id, v]) => '<button type="button" class="wi-c' + (have.has(id) ? ' on' : '') + '" data-wt="' + id + '" style="--hue:' + resolveHue(v.hue) + '"><span class="ic">' + A.MWI(v.icon).replace('class="wi"', '') + '</span><span><b>' + (have.has(id) ? '✓ ' : '') + v.name + '</b><small>' + v.hint + '</small></span></button>').join('') + '</div>' + navBtns();
    }
    if (k === 'go') {
      const link = A.Sync.link();
      P.innerHTML = '<div class="done-box"><h2>موقعك جاهز 🎉</h2><p class="lead">هذا رابطك الخاص. افتحه من جوالك وصوّر الرمز، وكل أجهزتك تتزامن تلقائياً.</p>' +
        '<div class="qr" id="qr"></div><div class="linkrow"><input class="fld" id="lk" readonly value="' + esc(link) + '"><button type="button" class="btn pri" id="cp">نسخ</button></div>' +
        '<div class="row" style="justify-content:center;margin-top:12px"><a class="btn gh" href="' + esc(link) + '" target="_blank" rel="noopener" style="text-decoration:none">افتح موقعي</a></div>' +
        '<div class="install"><div><b>على الآيفون:</b> افتح الرابط في Safari ← زر المشاركة ⬆ ← «إضافة إلى الشاشة الرئيسية». يصير تطبيق بأيقونتك.</div><div><b>على أندرويد:</b> افتح الرابط في Chrome ← القائمة ⋮ ← «تثبيت التطبيق».</div><div><b>على الكمبيوتر:</b> افتح الرابط وحطه في المفضلة، أو ثبّته من شريط العنوان.</div></div>' +
        '<p class="warnbox">⚠️ رابطك هو مفتاح بياناتك. لا تحطه في ستوري ولا ترسله لأحد. لو تبي تصوّر الموقع، صوّر الشاشة بدون الرابط.</p><p class="privacy">🔒 بياناتك في جهازك، والمزامنة مشفرة بمفتاح داخل رابطك. لا نحن ولا غيرنا نقدر نقرأها.</p>' +
        '<p class="privacy">تقدر تغيّر أي شي بعدين من داخل موقعك: زر «تخصيص» والإعدادات.</p></div>' + navBtns();
      loadQR().then(() => { const q = qrcode(0, 'M'); q.addData(link); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }).catch(() => { });
    }
  }
  const resolveHue = h => { if (!/var\(/.test(h)) return h; const n = h.match(/var\((--[\w-]+)\)/)[1]; return getComputedStyle(A.document.documentElement).getPropertyValue(n).trim() || '#9d8bff'; };
  let fontTarget = 'ui', wcat = 'deen', lastBundle = null;
  const BUNDLES = [
    ['🎓 طالب', 'محاضرات، اختبار، جدول، معدل، تركيز', ['lectures', 'examcd', 'classes', 'gpa', 'focus', 'top3', 'reels']],
    ['💼 موظف', 'أولويات، خطة الأسبوع، تركيز، ميزانية', ['top3', 'matrix', 'weekplan', 'focus', 'expenses', 'budget', 'payday']],
    ['🕌 ديني', 'تسبيح، ورد، أذكار، كهف، صيام، قبلة', ['tasbeeh', 'wird', 'azkar', 'kahf', 'fasting', 'dua', 'qibla']],
    ['💪 صحتي', 'ماء، نوم، خطوات، مزاج، أدوية', ['water', 'sleep', 'steps', 'mood', 'meds', 'ifast']],
    ['💰 فلوسي', 'مصاريف، ميزانية، راتب، اشتراكات، حصالة', ['expenses', 'budget', 'payday', 'subs', 'savings', 'debts']],
    ['🎬 صانع محتوى', 'متابعينك بكل المنصات، أفكار، خطة نشر، تركيز', ['followers', 'ideas', 'weekplan', 'focus', 'wins', 'goals']],
    ['🎉 وناسة', 'مباريات، عجلة، عمرك، سلسلة، جملة اليوم', ['matches', 'wheel', 'lifedays', 'streak', 'quote', 'countdown']]
  ];
  function addWidget(type) {
    const def = A.MW.get(type); if (!def) return null;
    const w = { id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), type, title: def.title, col: 2, page: def.cat };
    if (def.init) def.init(w, Object.assign({}, A.MW.util, { D: D() }));
    (D().widgets = D().widgets || []).push(w); return w;
  }
  function showPage(pg) { try { frame.contentWindow.location.hash = '#/' + pg + (A.location.hash.match(/&k=[^&]*/) || [''])[0]; } catch (e) { } }

  async function paintLogo() {
    const b = B();
    await A.Brand.loadFont(b.font); await loadFontHere(b.font);
    $('#lgBig') && ($('#lgBig').innerHTML = A.Brand.logoSVG(b));
    if ($('#meIc')) { const png = await A.Brand.iconPNG(120, b); $('#meIc').innerHTML = '<img src="' + png + '" alt="">'; $('#meNm').textContent = (A.Brand.brand().text && (D().name || 'مدار').split(' ')[0]) || 'مدار'; }
    $$('[data-shape]').forEach(x => { x.innerHTML = A.Brand.logoSVG(Object.assign({}, b, { shape: x.dataset.shape })); x.classList.toggle('on', x.dataset.shape === b.shape); });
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
  $('#panel').addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'nm') { D().name = t.value.trim(); save(); }
    if (t.id === 'lgTx') { setBrand({ text: t.value.trim() }); paintLogo(); }
    if (t.id === 'c1p') { setBrand({ c1: t.value }); paintLogo(); }
    if (t.id === 'c2p') { setBrand({ c2: t.value }); paintLogo(); }
    if (t.id === 'fgp') { setBrand({ fg: t.value }); paintLogo(); }
    if (t.id === 'accp') { T().accent = t.value; delete T().preset; save(); }
    if (t.dataset.mk) { T()[t.dataset.mk] = t.value; save(); }
    if (t.dataset.rg) { T()[t.dataset.rg] = +t.value; save(); }
  });
  $('#panel').addEventListener('change', async e => {
    if (e.target.id === 'bgImg' && e.target.files[0]) { await A.Store.putFile('studio-bg', e.target.files[0]); T().bg = 'image'; save(); A.location.reload(); toast('حطيت صورتك'); }
  });
  $('#panel').addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) return go(step + +g.dataset.go);
    const sh = e.target.closest('[data-shape]'); if (sh) { setBrand({ shape: sh.dataset.shape }); return paintLogo(); }
    const c1 = e.target.closest('[data-c1]'); if (c1) { setBrand({ c1: c1.dataset.c1 }); $$('[data-c1]').forEach(x => x.classList.toggle('on', x === c1)); return paintLogo(); }
    const gr = e.target.closest('[data-grad]'); if (gr) { setBrand({ grad: gr.dataset.grad === '1' }); return render(); }
    const lf = e.target.closest('[data-lfont]'); if (lf) { setBrand({ font: lf.dataset.lfont }); $$('[data-lfont]').forEach(x => x.classList.toggle('on', x === lf)); return paintLogo(); }
    const pr = e.target.closest('[data-preset]'); if (pr) { A.Brand.setPreset(pr.dataset.preset); $$('[data-preset]').forEach(x => x.classList.toggle('on', x === pr)); showPage('home'); return; }
    const scn = e.target.closest('[data-scene]'); if (scn) { T().bg = scn.dataset.scene; delete T().preset; save(); if (scn.dataset.scene === 'image') A.location.reload(); return render(); }
    const ac = e.target.closest('[data-acc]'); if (ac) { T().accent = ac.dataset.acc; delete T().preset; save(); $$('[data-acc]').forEach(x => x.classList.toggle('on', x === ac)); return; }
    const ft = e.target.closest('[data-ft]'); if (ft) { fontTarget = ft.dataset.ft; return render(); }
    const fo = e.target.closest('[data-font]'); if (fo) { if (fontTarget === 'ui') T().fontUi = fo.dataset.font; else T().fontHead = fo.dataset.font; save(); $$('[data-font]').forEach(x => x.classList.toggle('on', x === fo)); return; }
    const wc = e.target.closest('[data-wcat]'); if (wc) { wcat = wc.dataset.wcat; return render(); }
    const wt = e.target.closest('[data-wt]'); if (wt) {
      const id = wt.dataset.wt, ex = (D().widgets || []).find(w => w.type === id);
      if (ex) { D().widgets = D().widgets.filter(w => w !== ex); toast('شلت القسم'); } else { const w = addWidget(id); toast('ضفت «' + A.MW.get(id).name + '»'); showPage(w.page); }
      save(); return render();
    }
    const bu = e.target.closest('[data-bundle]'); if (bu) {
      const [n, , list] = BUNDLES[+bu.dataset.bundle], have = new Set((D().widgets || []).map(w => w.type)); let last = null, c = 0;
      const added = []; list.forEach(t => { if (!have.has(t)) { last = addWidget(t); added.push(last.id); c++; } }); lastBundle = c ? { n: n.replace(/^\S+\s/, ''), ids: added } : null;
      if (list.includes('lectures')) { const th = T(); th.hidden = (th.hidden || []).filter(x => x !== 'lec' && x !== 'exam'); }
      save(); render();
      toast(c ? 'ضفت ' + c + ' أقسام من باقة ' + n.replace(/^\S+\s/, '') : 'الباقة موجودة عندك'); if (last) showPage(last.page); return;
    }
    if (e.target.closest('[data-undo-b]') && lastBundle) { const ids = new Set(lastBundle.ids); D().widgets = D().widgets.filter(w => !ids.has(w.id)); lastBundle = null; save(); toast('رجعتها زي ما كانت'); return render(); }
    if (e.target.id === 'cp') { navigator.clipboard.writeText($('#lk').value).then(() => toast('انتسخ الرابط ✓')).catch(() => $('#lk').select()); }
  });
  $$('[data-dev]').forEach(b => b.onclick = () => { $$('[data-dev]').forEach(x => x.classList.toggle('on', x === b)); $('#device').classList.toggle('phone', b.dataset.dev === 'phone'); });

  // ---------- احتفال ----------
  function celebrate() {
    const cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
    const x = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, cols = ['#ffd28a', '#ff8fc7', '#9d8bff', '#7be0a6', '#7fb8ff'];
    const ps = [...Array(140)].map(() => ({ x: W / 2 + (Math.random() - .5) * 200, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: 4 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6 }));
    let t = 0; (function f() { x.clearRect(0, 0, W, H); ps.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); }); if (++t < 150) requestAnimationFrame(f); else cv.remove(); })();
  }

  // ---------- البداية ----------
  function ready() {
    try { A = frame.contentWindow; } catch (e) { return; }
    if (!A || !A.Brand || !A.MW || !A.Store) return setTimeout(ready, 150);
    PRESETS = A.Brand.PRESETS; hero(); setInterval(hero, 4200);
    const url = () => { try { $('#devUrl').textContent = A.location.host + A.location.pathname.replace(/index\.html$/, ''); } catch (e) { } };
    url(); renderSteps(); render();
  }
  frame.addEventListener('load', ready);
  setTimeout(ready, 600);
})();
