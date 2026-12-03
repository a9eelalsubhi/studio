/* ============ حياة يومية + للطلاب ============ */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate, bar, days } = MW.util;
  const I = window.MWI;
  const BLUE = 'var(--blue)', CYAN = 'var(--cyan)';

  // ---------- المقاضي ----------
  const SHOP_CAT = [['ألبان وبيض', '🥛', /حليب|لبن|زبادي|جبن|قشط|زبد|بيض|روب|لبنه/], ['مخبوزات', '🍞', /خبز|صامولي|تميس|توست|كرواسون|بسكويت|كيك|معمول/], ['خضار وفواكه', '🥬', /طماط|بصل|خيار|بطاط|خس|جزر|ليمون|تفاح|موز|برتقال|عنب|فراول|بقدونس|كزبر|ثوم|فلفل|بطيخ|مانجو|افوكادو|نعناع|فواكه|خضار/], ['لحوم ودواجن', '🍗', /دجاج|لحم|سمك|كبد|نقانق|برجر|روبيان|مفروم/],
    ['المخزن', '🥫', /رز|ارز|معكرون|سكر|ملح|زيت|طحين|عدس|فول|تون|بهار|شاي|قهو|هيل|عسل|تمر|مربى|كاتشب|مايونيز|شوفان|كورن/], ['مشروبات', '🥤', /ماء|موي|عصير|بيبسي|كولا|مشروب|صودا|حمضيات/], ['منظفات وعناية', '🧴', /صابون|شامبو|معجون|فرش|مناديل|كلينكس|تايد|كلوركس|منظف|اكياس|ورق|ديتول|مزيل|حفاض/], ['أخرى', '🛒', /./]];
  const SHOP_IC = [[/حليب/, '🥛'], [/خبز|تميس|صامولي/, '🍞'], [/بيض/, '🥚'], [/جبن/, '🧀'], [/زبد/, '🧈'], [/دجاج/, '🍗'], [/لحم|مفروم/, '🥩'], [/سمك/, '🐟'], [/روبيان/, '🦐'], [/رز|ارز/, '🍚'], [/طماط/, '🍅'], [/بصل/, '🧅'], [/خيار/, '🥒'], [/بطاط/, '🥔'], [/تفاح/, '🍎'], [/موز/, '🍌'], [/برتقال/, '🍊'], [/ليمون/, '🍋'], [/عنب/, '🍇'], [/فراول/, '🍓'], [/بطيخ/, '🍉'], [/خس|بقدونس|كزبر|نعناع/, '🥬'], [/جزر/, '🥕'], [/ثوم/, '🧄'], [/فلفل/, '🌶️'], [/افوكادو/, '🥑'],
    [/قهو/, '☕'], [/شاي/, '🍵'], [/ماء|موي/, '💧'], [/عصير/, '🧃'], [/بيبسي|كولا|مشروب|صودا/, '🥤'], [/مناديل|ورق|كلينكس/, '🧻'], [/صابون/, '🧼'], [/شامبو|منظف|كلوركس|تايد|ديتول/, '🧴'], [/معجون|فرش/, '🪥'], [/زيت/, '🫒'], [/ملح/, '🧂'], [/سكر/, '🍬'], [/معكرون/, '🍝'], [/تون/, '🥫'], [/عسل/, '🍯'], [/تمر/, '🌴'], [/بسكويت/, '🍪'], [/شوكولا|كاكاو/, '🍫'], [/ايسكريم|آيسكريم/, '🍦'], [/كيك/, '🍰'], [/زبادي|لبن|روب/, '🥛']];
  const shopNorm = t => String(t).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const shopIc = t => { const n = shopNorm(t); for (const [re, ic] of SHOP_IC) if (re.test(n)) return ic; return (SHOP_CAT.find(([, , re]) => re.test(n)) || SHOP_CAT[SHOP_CAT.length - 1])[1]; };
  const shopCat = t => { const n = shopNorm(t); return SHOP_CAT.findIndex(([, , re]) => re.test(n)); };
  MW.register('shopping', {
    cat: 'life', name: 'قائمة المقاضي', icon: 'cart', hue: 'var(--mint)', hint: 'مربعات بأيقونات حسب القسم، وقل «ضيف حليب وخبز» وتنضاف', title: 'المقاضي',
    init: w => { w.items = []; },
    render: w => {
      const its = w.items || [], need = its.filter(x => !x.done), got = its.filter(x => x.done).slice(-12).reverse();
      const tile = x => '<button type="button" class="sh-t' + (x.done ? ' got' : '') + '" data-a="tog" data-id="' + x.id + '" title="' + (x.done ? 'رجّعه للقائمة' : 'اشتريته') + '"><span>' + shopIc(x.t) + '</span><b>' + esc(x.t) + '</b></button>';
      const groups = SHOP_CAT.map((c, i) => [c, need.filter(x => shopCat(x.t) === i)]).filter(([, l]) => l.length), big = need.length > 18 && groups.length > 1;
      return {
        meta: need.length ? NUM(need.length) + ' غرض' : its.length ? 'كله بالسلة ✓' : '',
        html: (groups.length ? (big ? groups.map(([c, l]) => '<div class="sh-g"><small>' + c[1] + ' ' + c[0] + '</small><div class="sh-grid">' + l.map(tile).join('') + '</div></div>').join('') : '<div class="sh-g"><div class="sh-grid">' + groups.map(([, l]) => l.map(tile).join('')).join('') + '</div></div>') : (its.length ? '<div class="w-empty">كل شي انشرى 🎉</div>' : '')) +
          (got.length ? '<div class="sh-g sh-got"><div class="w-row sp"><small>اشتريتها مؤخراً · اضغط ترجعها</small><button type="button" class="wb sm ghost" data-a="clear">' + I('trash') + 'امسحها</button></div><div class="sh-grid">' + got.map(tile).join('') + '</div></div>' : '') +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="حليب، خبز، بيض… (افصل بفاصلة)" aria-label="أضف للمقاضي"><button class="wb ic" aria-label="إضافة">' + I('plus') + '</button></form>'
      };
    },
    act: Object.assign({}, MW.listAct, {
      tog: (w, el) => { const x = (w.items || []).find(i => i.id === el.dataset.id); if (!x) return false; x.done = !x.done; vibrate(x.done ? 15 : 8); },
      add: (w, f) => { const v = f.t.value.trim(); if (!v) return false; v.split(/[،,]|\sو(?!رق|رد|جب|سا|ايت)(?=\S)/).map(s => s.trim()).filter(Boolean).forEach(t => { const ex = (w.items || []).find(x => shopNorm(x.t) === shopNorm(t)); if (ex) ex.done = false; else (w.items = w.items || []).push({ id: uid(), t, done: false }); }); setTimeout(() => { const i = document.querySelector('[data-blk="' + w.id + '"] [data-a="add"] input'); i && i.focus(); }, 30); },
      clear: w => { w.items = (w.items || []).filter(x => !x.done); }
    })
  });

  // ---------- مواعيد بانتهاء (للسيارة والوثائق) ----------
  function expiryWidget(id, def, presets) {
    MW.register(id, Object.assign({
      today: w => (w.items || []).map(x => ({ x, dl: days(new Date(), x.d + 'T00:00') })).filter(o => o.dl <= 7 && o.dl > -30).map(({ x, dl }) => ({ t: x.t, s: dl < 0 ? 'فات موعده من ' + dyN(-dl) : dl === 0 ? 'موعده اليوم' : dl === 1 ? 'موعده بكرة' : 'موعده بعد ' + dyN(dl) })),
      init: w => { w.items = []; },
      render: w => {
        const its = (w.items || []).map(x => Object.assign({ dl: days(new Date(), x.d + 'T00:00') }, x)).sort((a, b) => a.dl - b.dl);
        const soon = its.filter(x => x.dl <= 30).length;
        return {
          meta: soon ? NUM(soon) + ' قرب موعدها' : '',
          html: '<ul class="w-list ex-l">' + its.map(x => '<li class="' + (x.dl < 0 ? 'late' : x.dl <= 30 ? 'soon' : '') + '"><span>' + esc(x.t) + '</span><small>' + (x.dl < 0 ? 'منتهي من ' + MW.util.dn(-x.dl) : x.dl === 0 ? 'اليوم' : 'بعد ' + MW.util.dn(x.dl)) + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>').join('') + '</ul>' +
            '<form class="w-form" data-a="add"><input class="w-in" name="t" list="dl' + w.id + '" placeholder="' + def.ph + '"><datalist id="dl' + w.id + '">' + presets.map(p => '<option value="' + p + '">').join('') + '</datalist>' + MW.util.dateIn('name="d"', '', 'الانتهاء') + '<button class="wb ic">' + I('plus') + '</button></form>'
        };
      },
      act: { del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(), d = f.d.value; if (!t || !d) return false; (w.items = w.items || []).push({ id: uid(), t, d }); } }
    }, def));
  }
  expiryWidget('car', { cat: 'life', name: 'صيانة السيارة', icon: 'car', hue: 'var(--c-sport)', hint: 'الزيت والاستمارة والتأمين والفحص', title: 'سيارتي', ph: 'تغيير الزيت…' }, ['تغيير الزيت', 'تجديد الاستمارة', 'التأمين', 'الفحص الدوري', 'تغيير الكفرات', 'البطارية']);
  expiryWidget('docs', { cat: 'life', name: 'الوثائق', icon: 'id', hue: BLUE, hint: 'متى تنتهي الهوية والجواز والرخصة', title: 'وثائقي', ph: 'الجواز…' }, ['الهوية الوطنية', 'جواز السفر', 'رخصة القيادة', 'الإقامة', 'تأمين طبي', 'جواز الزوجة', 'جواز الأولاد']);

  // ---------- الطقس ----------
  const WMO = c => c === 0 ? ['صحو', 'sunrise'] : c <= 2 ? ['غائم جزئياً', 'cloud'] : c === 3 ? ['غائم', 'cloud'] : c <= 48 ? ['ضباب', 'cloud'] : c <= 67 ? ['مطر', 'rain'] : c <= 77 ? ['ثلج', 'cloud'] : c <= 82 ? ['زخات مطر', 'rain'] : ['عواصف رعدية', 'rain'];
  const wcache = {}, wfly = {}, wbad = {};
  MW.register('weather', {
    cat: 'life', name: 'الطقس', icon: 'cloud', hue: CYAN, hint: 'مع تنبيه الغبار والحر', title: 'الطقس', tick: 900,
    init: w => { w.city = null; },
    render: (w, ctx) => {
      if (!w.city) return { meta: '', html: MW.util.empty('طقس مدينتك', 'اكتب مدينتك أو استخدم موقعك، ونجيب لك الحرارة والأيام الجاية') + '<form class="w-form" data-a="city"><input class="w-in" name="q" placeholder="مدينتك: مكة، جدة، الرياض…"><button class="wb pri">تم</button></form><button type="button" class="wb" data-a="gps" style="align-self:center">' + I('compass') + 'موقعي الحالي</button>' };
      const k = w.city.lat + ',' + w.city.lng; let c = wcache[k]; try { c = c || JSON.parse(localStorage.getItem('mw.wx.' + k)); } catch (e) { } if (c && !(c.f && c.f.current && c.f.daily && c.f.daily.time)) c = null;
      if ((!c || Date.now() - c.at > 30 * 60000) && !(wfly[k] && Date.now() - wfly[k] < 300000)) {
        wfly[k] = Date.now();
        Promise.all([fetch('https://api.open-meteo.com/v1/forecast?latitude=' + w.city.lat + '&longitude=' + w.city.lng + '&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4').then(r => r.json()),
          fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + w.city.lat + '&longitude=' + w.city.lng + '&hourly=dust&forecast_days=2&timezone=auto').then(r => r.json()).catch(() => null)])
          .then(([f, a]) => { if (!f || !f.current || !f.daily || !f.daily.time) throw 0; const v = { at: Date.now(), f, a }; wcache[k] = v; try { localStorage.setItem('mw.wx.' + k, JSON.stringify(v)); } catch (e) { } wfly[k] = 0; wbad[k] = 0; ctx.rerender(); }).catch(() => { wbad[k] = 1; ctx.rerender(); });
      }
      if (!c) return { meta: esc(w.city.name), html: '<div class="w-empty">' + (!navigator.onLine ? 'الطقس يحتاج نت' : wbad[k] ? 'ما قدرت أجيب الطقس الحين. بحاول مرة ثانية لحالي بعد شوي' : 'أجيب الطقس…') + '</div><button type="button" class="wb sm ghost" data-a="reset" style="align-self:flex-start">' + I('edit') + 'غيّر المدينة</button>' };
      const cur = c.f.current, d = c.f.daily, [desc, ic] = WMO(cur.weather_code);
      let dust = 0; if (c.a && c.a.hourly) { const hs = c.a.hourly.time.map((t, i) => [t, c.a.hourly.dust[i]]).filter(([t]) => t.slice(0, 10) === d.time[1]); dust = Math.max(0, ...hs.map(x => x[1] || 0)); }
      const alerts = []; if (dust > 150) alerts.push('بكرة غبار، خذ احتياطك 😷'); if (d.temperature_2m_max[1] >= 45) alerts.push('بكرة حر شديد، اشرب ماء كثير'); if (WMO(d.weather_code[1])[1] === 'rain') alerts.push('بكرة فيه أمطار ☔');
      const DN = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
      return {
        meta: esc(w.city.name),
        html: '<div class="wx"><span class="wx-i">' + I(ic) + '</span><div class="w-big">' + NUM(Math.round(cur.temperature_2m)) + '°<small>' + desc + '</small></div></div>' +
          (alerts.length ? '<div class="wx-al">' + alerts.map(a => '<span>' + a + '</span>').join('') + '</div>' : '') +
          '<div class="wx-d">' + d.time.slice(1).map((t, i) => '<div><small>' + DN[new Date(t + 'T12:00').getDay()] + '</small>' + I(WMO(d.weather_code[i + 1])[1]) + '<b>' + NUM(Math.round(d.temperature_2m_max[i + 1])) + '°</b><small>' + NUM(Math.round(d.temperature_2m_min[i + 1])) + '°</small></div>').join('') + '</div>' +
          '<button type="button" class="wb" data-a="reset" style="align-self:flex-start">' + I('edit') + 'غيّر المدينة</button>'
      };
    },
    act: {
      city: (w, f, ctx) => { const q = f.q.value.trim(); if (!q) return false; fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=ar&name=' + encodeURIComponent(q)).then(r => r.json()).then(j => { const r = j.results && j.results[0]; if (!r) return MW.util.toast('ما لقيت المدينة'); w.city = { name: r.name, lat: +r.latitude.toFixed(3), lng: +r.longitude.toFixed(3) }; ctx.save(); ctx.rerender(); }).catch(() => MW.util.toast('يحتاج نت')); return false; },
      gps: (w, el, ctx) => { navigator.geolocation && navigator.geolocation.getCurrentPosition(p => { w.city = { name: 'موقعي', lat: +p.coords.latitude.toFixed(3), lng: +p.coords.longitude.toFixed(3) }; ctx.save(); ctx.rerender(); }, () => MW.util.toast('ما قدرت أعرف موقعك')); return false; },
      reset: w => { w.city = null; }
    }
  });

  // ---------- روابط سريعة ----------
  const QL = [['أبشر', 'https://www.absher.sa'], ['توكلنا', 'https://ta.sdaia.gov.sa'], ['ناجز', 'https://najiz.sa'], ['صحتي', 'https://www.moh.gov.sa'], ['مدرستي', 'https://schools.madrasati.sa'], ['قوى', 'https://www.qiwa.sa'], ['البريد', 'https://splonline.com.sa'], ['الأحوال', 'https://www.absher.sa']];
  MW.register('quicklinks', {
    cat: 'life', name: 'روابط سريعة', icon: 'link', hue: 'var(--mint)', hint: 'أبشر وتوكلنا وبنكك بضغطة', title: 'روابطي',
    init: w => { w.items = QL.slice(0, 4).map(([t, url]) => ({ id: uid(), t, url })); },
    render: w => ({ meta: '', html: '<div class="ql">' + (w.items || []).filter(x => /^https?:/i.test(x.url)).map(x => '<div class="ql-c"><a href="' + esc(x.url) + '" target="_blank" rel="noopener" class="ql-a"><span>' + esc([...x.t][0] || '•') + '</span><small>' + esc(x.t) + '</small></a><button type="button" class="w-x" data-a="del" data-id="' + x.id + '" aria-label="شيل ' + esc(x.t) + '">' + I('x') + '</button></div>').join('') + '</div>' +
      '<form class="w-form" data-a="add"><input class="w-in" name="t" list="ql' + w.id + '" placeholder="بنكي، أبشر…"><datalist id="ql' + w.id + '">' + QL.map(q => '<option value="' + q[0] + '">').join('') + '</datalist><input class="w-in" name="u" placeholder="الرابط" dir="ltr"><button class="wb ic">' + I('plus') + '</button></form>' }),
    act: { del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(); let u = f.u.value.trim() || (QL.find(q => q[0] === t) || [])[1]; if (!t || !u) { MW.util.toast(t ? 'حط رابط «' + t + '» بعد' : 'اكتب الاسم والرابط'); return false; } if (!/^https?:/i.test(u)) u = 'https://' + u.replace(/^[a-z][a-z0-9+.-]*:(?!\d)/i, ''); try { new URL(u); } catch (e) { MW.util.toast('الرابط مو صحيح'); return false; } (w.items = w.items || []).push({ id: uid(), t, url: u }); } }
  });

  // ================= للطلاب =================
  MW.register('lectures', {
    feeds: ['examcd'],
    cat: 'study', name: 'المحاضرات', icon: 'book', hue: BLUE, hint: 'مذاكرة / مراجعة / أسئلة لكل محاضرة', title: 'محاضراتي',
    init: w => { w.items = []; },
    render: w => {
      const its = w.items || [], n = its.length, cnt = k => its.filter(x => x[k]).length;
      return {
        meta: n ? 'باقي ' + NUM(n - cnt('s')) + ' ما ذاكرتها' : '',
        html: (n ? '<div class="lc-p">' + [['s', 'مذاكرة', 'var(--mint)'], ['r', 'مراجعة', 'var(--amber)'], ['q', 'أسئلة', 'var(--cyan)']].map(([k, l, c]) => '<div><small>' + l + ' ' + NUM(cnt(k)) + '/' + NUM(n) + '</small>' + bar(cnt(k), n, c) + '</div>').join('') + '</div>' : '') +
          '<ul class="w-list lc">' + its.map(x => '<li><span>' + esc(x.t) + '</span>' + ['s', 'r', 'q'].map(k => '<button type="button" class="w-tick' + (x[k] ? ' on' : '') + '" data-a="tk" data-k="' + k + '" data-id="' + x.id + '" title="' + { s: 'مذاكرة', r: 'مراجعة', q: 'أسئلة' }[k] + '">' + I('check') + '</button>').join('') + '<button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>').join('') + '</ul>' +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="محاضرة جديدة"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { del: MW.listAct.del, tk: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) { x[el.dataset.k] = !x[el.dataset.k]; if (x[el.dataset.k]) vibrate(15); } }, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t }); } }
  });

  // الاختبار له مكان واحد: مواعيد التقويم. هذا القسم يقرأ منها ويضيف فيها
  const exui = {};
  const hrsT = m => m < 60 ? m + ' دقيقة' : (m % 60 ? (m / 60).toFixed(1) : m / 60) + ' ساعة';
  const lcN = n => n === 1 ? 'محاضرة' : n === 2 ? 'محاضرتين' : n + (n <= 10 ? ' محاضرات' : ' محاضرة');
  const dyN = n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n + (n <= 10 ? ' أيام' : ' يوم');
  MW.register('examcd', {
    cat: 'study', name: 'العد التنازلي للاختبار', icon: 'exam', hue: 'var(--c-exam)', hint: 'أقرب اختبار في تقويمك، وكم تذاكر باليوم', title: 'الاختبار', feeds: ['countdown', 'examcd'], tick: 600,
    init: w => { },
    render: (w, ctx) => {
      const D = ctx.D, K = window.Links;
      // النسخة القديمة كانت تحفظ اختبار واحد هنا لحاله: ننقله للتقويم
      if (w.date) { if (w.date >= today()) K.addExam(D, { id: 'ex-' + w.id, title: w.name, date: w.date, left: +w.left || 0 }); w.date = ''; w.name = ''; w.left = 0; setTimeout(ctx.save, 0); }
      const L = K.exams(D, new Date()), form = '<form class="w-form w-stack" data-a="set"><label class="w-fl" style="flex-basis:100%">اسم الاختبار<input class="w-in" name="n" list="exs' + w.id + '" placeholder="مثلاً: فاينل الأحياء"><datalist id="exs' + w.id + '">' + K.subjects(D).map(s => '<option value="اختبار ' + esc(s) + '">').join('') + '</datalist></label><span class="w-fl">التاريخ' + MW.util.dateIn('name="d"', '', 'اختر التاريخ') + '</span><span class="w-fl">الوقت' + MW.util.timeIn('name="h"', '', 'اختياري') + '</span><label class="w-fl">كم محاضرة باقية؟<input type="number" inputmode="numeric" min="0" class="w-in" name="l" placeholder="اختياري"></label><button class="wb pri">أضف</button>' + (L.length ? '<button type="button" class="wb" data-a="close">إلغاء</button>' : '') + '</form>';
      if (!L.length) return { meta: '', html: MW.util.empty('متى اختبارك الجاي؟', 'ينضاف لتقويمك وعداداتك، ونقولك كم محاضرة تذاكر كل يوم عشان تلحق') + form };
      const e = L[0], dl = days(new Date(), e.start), p = K.study(D, e), fm = K.focused(D, e.title), tm = x => x.allDay ? '' : ' · ' + MW.util.fmtTime(new Date(x.start).toTimeString().slice(0, 5));
      const day = x => MW.util.fmtDay(ymd(new Date(x.start))).replace(/\s\d{4}.*$/, '');
      return {
        meta: L.length > 1 ? L.length + ' اختبارات' : '',
        html: '<button type="button" class="xc" data-ev="' + e.id + '" title="عدّل الاختبار"><b class="w-big">' + (dl <= 0 ? 'اليوم' : dl === 1 ? 'بكرة' : dl === 2 ? 'يومين' : dl) + (dl > 2 ? '<small>' + dyN(dl).replace(/^\d+\s/, '') + '</small>' : '') + '</b><span><b>' + esc(e.title) + '</b><small>' + day(e) + tm(e) + '</small></span></button>' +
          (p && p.left && dl > 0 ? '<div class="w-sub">ذاكر <b style="color:var(--wc)">' + lcN(Math.ceil(p.left / dl)) + '</b> باليوم عشان تخلص ' + (p.left === 1 ? 'المحاضرة الباقية' : 'الـ' + p.left + ' الباقية') + (p.man ? '' : ' (من محاضراتك)') + '</div>' : p && !p.left ? '<div class="w-sub">خلصت المحاضرات كلها 👏 ركز على المراجعة</div>' : '') +
          (p && p.man && p.left ? '<button type="button" class="wb" data-a="done" data-id="' + e.id + '" style="align-self:flex-start">' + I('check') + 'خلصت وحدة</button>' : '') +
          (fm ? '<div class="w-sub">ركزت عليها ' + hrsT(fm) + ' هالأسبوع</div>' : '') +
          (L.length > 1 ? '<ul class="w-list xc-l">' + L.slice(1, 6).map(x => '<li><button type="button" data-ev="' + x.id + '"><span>' + esc(x.title) + '</span><small>' + day(x) + ' · ' + (days(new Date(), x.start) <= 0 ? 'اليوم' : 'بعد ' + dyN(days(new Date(), x.start))) + '</small></button></li>').join('') + '</ul>' : '') +
          (exui[w.id] ? form : '<button type="button" class="wb" data-a="open" style="align-self:flex-start">' + I('plus') + 'اختبار</button>')
      };
    },
    act: {
      open: w => { exui[w.id] = 1; }, close: w => { delete exui[w.id]; },
      set: (w, f, ctx) => { if (!f.d.value) { MW.util.toast('اختر تاريخ الاختبار'); return false; } if (f.d.value < today()) { MW.util.toast('اختر تاريخ جاي'); return false; } window.Links.addExam(ctx.D, { id: uid(), title: f.n.value, date: f.d.value, time: f.h.value, left: +f.l.value || 0 }); delete exui[w.id]; MW.util.toast('انضاف للتقويم بعد'); },
      done: (w, el, ctx) => { const e = ctx.D.events.find(x => x.id === el.dataset.id); if (!e) return false; e.left = Math.max(0, (+e.left || 0) - 1); vibrate(20); }
    }
  });

  const DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const clv = {}; // اليوم المفتوح والكلاس اللي ينعدل، على هذا الجهاز بس
  MW.register('classes', {
    feeds: ['focus', 'examcd'],
    cat: 'study', name: 'جدول الكلاس', icon: 'clock', hue: 'var(--violet)', hint: 'يومك بالترتيب: الوقت والقاعة والفراغات', title: 'جدولي', tick: 60,
    init: w => { w.items = []; },
    render: w => {
      const now = new Date(), dow = now.getDay(), V = clv[w.id] = clv[w.id] || {}, mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; }, fT = MW.util.fmtTime;
      const its = (w.items || []).slice().sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
      const CLC = ['#7fb8ff', '#e58fb3', '#7be0a6', '#ffd28a', '#b4a0e6', '#61c5d1', '#ff9a62', '#d9c76a'], subs = [...new Set((w.items || []).map(x => x.t))], subjC = t => CLC[Math.max(0, subs.indexOf(t)) % CLC.length];
      const hrs = h => h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + (h <= 10 ? ' ساعات' : ' ساعة'), dys = d => d === 1 ? 'يوم' : d === 2 ? 'يومين' : d + ' أيام';
      const inT = m => m < 60 ? m + ' دقيقة' : m < 1440 ? hrs(Math.floor(m / 60)) + (m % 60 ? ' و' + m % 60 + ' د' : '') : dys(Math.round(m / 1440));
      // المحاضرة «الحين» بس لو وقت نهايتها معروف. بدون نهاية ما نخمّن كم باقي
      const hm = now.getHours() * 60 + now.getMinutes(), nowM = dow * 1440 + hm;
      const cur = its.find(x => x.day === dow && x.end && mins(x.time) <= hm && mins(x.end) > hm);
      const nx = its.map(x => { let t = x.day * 1440 + mins(x.time) - nowM; if (t <= 0) t += 7 * 1440; return { x, t }; }).sort((a, b) => a.t - b.t)[0];
      const dayLbl = o => { const d = Math.floor((hm + o.t) / 1440); return d === 0 ? 'اليوم' : d === 1 ? 'بكرة' : DN[o.x.day]; };
      const room = x => x.room ? ' · ' + esc(x.room) : '';
      const card = cur ? '<div class="cl-nx live" style="--sc:' + subjC(cur.t) + ';--p:' + ((hm - mins(cur.time)) / (mins(cur.end) - mins(cur.time)) * 100).toFixed(0) + '%"><small>● الحين' + room(cur) + '</small><b>' + esc(cur.t) + '</b><span>باقي ' + inT(mins(cur.end) - hm) + ' · تخلص ' + fT(cur.end) + '</span><i></i></div>'
        : nx ? '<div class="cl-nx" style="--sc:' + subjC(nx.x.t) + '"><small>الكلاس الجاي · ' + dayLbl(nx) + ' ' + fT(nx.x.time) + room(nx.x) + '</small><b>' + esc(nx.x.t) + '</b><span>بعد ' + inT(nx.t) + '</span></div>' : '';
      const day = V.day != null ? V.day : nx && !its.some(x => x.day === dow) ? nx.x.day : dow, ds = its.filter(x => x.day === day), tabs = [0, 1, 2, 3, 4].concat([5, 6].filter(d => d === day || d === dow || its.some(x => x.day === d)));
      let prev = null, rows = '';
      ds.forEach(x => {
        const g = prev && prev.end ? mins(x.time) - mins(prev.end) : 0;
        if (g >= 20) rows += '<li class="cl-gap">فراغ ' + inT(g) + '</li>';
        rows += '<li class="cl-r' + (x === cur ? ' now' : '') + (day === dow && x.end && mins(x.end) <= hm ? ' past' : '') + '" style="--sc:' + subjC(x.t) + '"><span class="cl-tm"><b>' + fT(x.time) + '</b><small>' + (x.end ? fT(x.end) : '') + '</small></span><button type="button" class="cl-b" data-a="edit" data-id="' + x.id + '" aria-label="عدّل ' + esc(x.t) + '"><b>' + esc(x.t) + '</b><small>' + (g < 0 ? '⚠️ يتعارض مع ' + esc(prev.t) : x.room ? esc(x.room) : x.end ? inT(mins(x.end) - mins(x.time)) : 'اضغط وأضف وقت النهاية') + '</small></button><button type="button" class="w-x" data-a="del" data-id="' + x.id + '" aria-label="احذف ' + esc(x.t) + '">' + I('x') + '</button></li>';
        if (!prev || !prev.end || (x.end || '') >= prev.end) prev = x;
      });
      const e = V.ed && its.find(x => x.id === V.ed) || null;
      return {
        meta: ds.length && day === dow ? (ds.length === 1 ? 'محاضرة وحدة' : ds.length === 2 ? 'محاضرتين' : ds.length + ' محاضرات') + ' اليوم' : '',
        html: card + (its.length ? '<div class="cl-tabs">' + tabs.map(d => '<button type="button" data-a="day" data-v="' + d + '" class="' + (d === day ? 'on' : '') + (d === dow ? ' now' : '') + '" aria-pressed="' + (d === day) + '">' + DN[d].replace(/^ال/, '') + '<i>' + (its.filter(x => x.day === d).length || '') + '</i></button>').join('') + '</div>' + (rows ? '<ul class="cl-l">' + rows + '</ul>' : '<div class="w-sub cl-no">ما عندك محاضرات ' + DN[day] + ' 🎉</div>') : '') +
          (its.length && !e && !V.add ? '<button type="button" class="wb" data-a="open" style="align-self:flex-start">' + I('plus') + 'محاضرة</button>' : '<form class="w-form w-stack cl-f" data-a="add"><label class="w-fl">المادة<input class="w-in" name="t" placeholder="رياضيات" value="' + (e ? esc(e.t) : '') + '" list="cls' + w.id + '"><datalist id="cls' + w.id + '">' + subs.map(s => '<option value="' + esc(s) + '">').join('') + '</datalist></label><label class="w-fl">القاعة<input class="w-in" name="r" placeholder="اختياري" value="' + (e ? esc(e.room || '') : '') + '"></label>' +
          '<div class="cl-when"><select class="w-in" name="d" aria-label="اليوم">' + DN.map((n, i) => '<option value="' + i + '"' + (i === (e ? e.day : day) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><span>من</span>' + MW.util.timeIn('name="h"', e ? e.time : '08:00', 'البداية') + '<span>إلى</span>' + MW.util.timeIn('name="e"', e ? e.end || '' : '', 'النهاية') + '<button class="wb pri">' + (e ? 'احفظ' : I('plus') + 'أضف') + '</button>' + (its.length ? '<button type="button" class="wb" data-a="noedit">إلغاء</button>' : '') + '</div></form>')
      };
    },
    act: {
      day: (w, el) => { clv[w.id].day = +el.dataset.v; clv[w.id].ed = null; },
      edit: (w, el) => { clv[w.id].ed = el.dataset.id; }, noedit: w => { clv[w.id].ed = null; clv[w.id].add = 0; }, open: w => { clv[w.id].add = 1; },
      del: (w, el, ctx) => { if (clv[w.id]) clv[w.id].ed = null; return MW.listAct.del(w, el, ctx); },
      add: (w, f) => {
        const t = f.t.value.trim(), time = f.h.value || '08:00', end = f.e.value; if (!t) return false;
        if (end && end <= time) { MW.util.toast('وقت النهاية لازم يكون بعد البداية'); return false; }
        const V = clv[w.id], o = { t, day: +f.d.value, time, end: end || '', room: f.r.value.trim() }, x = V.ed && w.items.find(i => i.id === V.ed);
        if (x) Object.assign(x, o); else (w.items = w.items || []).push(Object.assign({ id: uid() }, o));
        V.ed = null; V.add = 0; V.day = o.day; vibrate(15);
      }
    }
  });

  const GRADES = [['A+', 5], ['A', 4.75], ['B+', 4.5], ['B', 4], ['C+', 3.5], ['C', 3], ['D+', 2.5], ['D', 2], ['F', 1]];
  MW.register('gpa', {
    cat: 'study', name: 'حاسبة المعدل', icon: 'calc', hue: 'var(--mint)', hint: 'معدلك من 5 (نظام الجامعات السعودية)', title: 'معدلي',
    init: w => { w.items = []; w.prevH = 0; w.prevG = 0; },
    render: w => {
      const its = w.items || [], h = its.reduce((s, x) => s + x.h, 0), pts = its.reduce((s, x) => s + x.h * x.g, 0);
      const sem = h ? pts / h : 0, cum = (h + (+w.prevH || 0)) ? (pts + (+w.prevG || 0) * (+w.prevH || 0)) / (h + (+w.prevH || 0)) : 0;
      const label = g => g >= 4.5 ? 'ممتاز مرتفع' : g >= 4.25 ? 'ممتاز' : g >= 3.75 ? 'جيد جداً مرتفع' : g >= 3.5 ? 'جيد جداً' : g >= 2.75 ? 'جيد' : g >= 2 ? 'مقبول' : 'إنذار';
      return {
        meta: h ? 'الفصل ' + NUM(sem.toFixed(2)) : '',
        html: (cum ? '<div class="w-big">' + NUM(cum.toFixed(2)) + '<small>' + label(cum) + '</small></div>' : '') +
          '<ul class="w-list">' + its.map(x => '<li><span>' + esc(x.t) + '</span><small>' + NUM(x.h) + ' س · ' + GRADES.find(g => g[1] === x.g)[0] + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>').join('') + '</ul>' +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="المادة"><input type="number" class="w-in" name="h" placeholder="ساعات" min="1" max="10" style="max-width:70px"><select class="w-in" name="g">' + GRADES.map(g => '<option value="' + g[1] + '">' + g[0] + '</option>').join('') + '</select><button class="wb ic">' + I('plus') + '</button></form>' +
          '<div class="w-row w-sub">السابق:<input type="number" step="0.01" class="w-in" data-a="pg" placeholder="المعدل" value="' + (w.prevG || '') + '" style="width:92px"><input type="number" class="w-in" data-a="ph" placeholder="الساعات" value="' + (w.prevH || '') + '" style="width:92px"></div>'
      };
    },
    act: { del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(), h = +f.h.value; if (!t || !h) return false; (w.items = w.items || []).push({ id: uid(), t, h, g: +f.g.value }); }, pg: (w, el) => { const v = +el.value || 0; if (v < 0 || v > 5) { MW.util.toast('المعدل من 5'); return; } w.prevG = v; }, ph: (w, el) => { w.prevH = Math.max(0, Math.min(400, +el.value || 0)); } }
  });
})();
