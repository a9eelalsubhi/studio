/* ============ أقسام الفلة ============ */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate, bar, days } = MW.util;
  const I = window.MWI;

  // ---------- المباريات ----------
  const LEAGUES = [['ksa.1', 'دوري روشن'], ['eng.1', 'الإنجليزي'], ['esp.1', 'الإسباني'], ['ita.1', 'الإيطالي'], ['ger.1', 'الألماني'], ['fra.1', 'الفرنسي']];
  const COMP = { 'ksa.1': 'دوري روشن', 'ksa.kings_cup': 'كأس الملك', 'afc.champions': 'آسيا للنخبة', 'afc.cup': 'آسيا 2', 'eng.1': 'الدوري الإنجليزي', 'eng.fa': 'كأس الاتحاد', 'eng.league_cup': 'كأس الرابطة', 'uefa.champions': 'دوري الأبطال', 'uefa.europa': 'الدوري الأوروبي', 'esp.1': 'الليغا', 'ita.1': 'الدوري الإيطالي', 'ger.1': 'البوندسليغا', 'fra.1': 'الدوري الفرنسي', 'fifa.cwc': 'كأس العالم للأندية' };
  const AR = { 'Al Diriyah': 'الدرعية', 'Al Hilal': 'الهلال', 'Al Nassr': 'النصر', 'Al Ittihad': 'الاتحاد', 'Al Ahli': 'الأهلي', 'Al Shabab': 'الشباب', 'Al Ettifaq': 'الاتفاق', 'Al Taawoun': 'التعاون', 'Al Fateh': 'الفتح', 'Al Faisaly': 'الفيصلي', 'Al Faisaly FC': 'الفيصلي', 'Al Fayha': 'الفيحاء', 'Damac': 'ضمك', 'Al Khaleej': 'الخليج', 'Al Riyadh': 'الرياض', 'Al Qadsiah': 'القادسية', 'Al Kholood': 'الخلود', 'Al Okhdood': 'الأخدود', 'Al Wehda': 'الوحدة', 'Al Raed': 'الرائد', 'Al Orobah': 'العروبة', 'Abha': 'أبها', 'Neom': 'نيوم', 'Al Najma': 'النجمة', 'Al Hazem': 'الحزم',
    'Al Wasl': 'الوصل', 'Al Sadd': 'السد', 'Al Ain': 'العين', 'Shabab Al Ahli': 'شباب الأهلي', 'Sharjah': 'الشارقة', 'Al Duhail': 'الدحيل', 'Al Gharafa': 'الغرافة', 'Al Rayyan': 'الريان', 'Persepolis': 'بيرسبوليس', 'Esteghlal': 'الاستقلال', 'Al Wahda': 'الوحدة', 'Pakhtakor': 'باختاكور', 'Al Shorta': 'الشرطة',
    'Real Madrid': 'ريال مدريد', 'Barcelona': 'برشلونة', 'Atletico Madrid': 'أتلتيكو مدريد', 'Manchester City': 'مانشستر سيتي', 'Liverpool': 'ليفربول', 'Arsenal': 'أرسنال', 'Chelsea': 'تشيلسي', 'Manchester United': 'مانشستر يونايتد', 'Tottenham Hotspur': 'توتنهام', 'Newcastle United': 'نيوكاسل', 'Aston Villa': 'أستون فيلا', 'Bayern Munich': 'بايرن ميونخ', 'Borussia Dortmund': 'دورتموند', 'Paris Saint-Germain': 'باريس سان جيرمان', 'Juventus': 'يوفنتوس', 'Internazionale': 'إنتر ميلان', 'AC Milan': 'ميلان', 'Napoli': 'نابولي' };
  const ar = n => { if (!n) return ''; n = n.replace(/^Al-/, 'Al '); for (const k in AR) if (n === k || n.indexOf(k + ' ') === 0) return AR[k]; return n; };
  const cache = {};
  const LS = k => { try { return JSON.parse(localStorage.getItem('mw.' + k)); } catch (e) { return null; } };
  const LSset = (k, v) => { try { localStorage.setItem('mw.' + k, JSON.stringify(v)); } catch (e) { } };
  const inflight = {}, failed = {};
  // يجيب مرة وحدة بس، وإذا فشل يستنى 5 دقايق قبل ما يعيد (عشان ما يدخل في حلقة)
  async function getJSON(url, key, maxAge) {
    const c = cache[key] || LS(key); if (c && Date.now() - c.at < maxAge) return null;
    if (inflight[key] || (failed[key] && Date.now() - failed[key] < 300000)) return null;
    inflight[key] = true;
    try { const get = async u => { const r = await fetch(u); if (!r.ok) throw 0; return r.json(); };
      const v = await get(url).catch(() => get(url.replace('//site.api.', '//site.web.api.'))); /* أحيانًا السيرفر الأول يرفض المتصفح */ cache[key] = { at: Date.now(), v }; LSset(key, cache[key]); delete failed[key]; return v; }
    catch (e) { failed[key] = Date.now(); return false; } finally { inflight[key] = false; }
  }
  // لون النادي: نستخرجه من شعاره نفسه (أكثر لون مشبع فيه)
  const colors = LS('clubColors') || {}, colorWait = {};
  function clubColor(url, cb) {
    if (!url) return null; if (colors[url]) return colors[url]; if (colorWait[url]) return null;
    colorWait[url] = 1;
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'); x.drawImage(img, 0, 0, 32, 32);
        const d = x.getImageData(0, 0, 32, 32).data, bins = {};
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3]; if (a < 200) continue;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
          if (mx < 40 || (mx > 235 && sat < .12) || sat < .25) continue;
          const k = (r >> 5) + ',' + (g >> 5) + ',' + (b >> 5); bins[k] = bins[k] || [0, 0, 0, 0]; bins[k][0] += r; bins[k][1] += g; bins[k][2] += b; bins[k][3]++;
        }
        const top = Object.values(bins).sort((a, b) => b[3] - a[3])[0];
        colors[url] = top ? 'rgb(' + Math.round(top[0] / top[3]) + ',' + Math.round(top[1] / top[3]) + ',' + Math.round(top[2] / top[3]) + ')' : '#8aa0c8';
        LSset('clubColors', colors); cb && cb();
      } catch (e) { colors[url] = '#8aa0c8'; }
    };
    img.onerror = () => { colors[url] = '#8aa0c8'; };
    img.src = url;
    return null;
  }
  const fmtD = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtS = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'short', day: 'numeric', month: 'short' });
  const tT = d => { let h = d.getHours(); const m = d.getMinutes(); const s = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return NUM(h + ':' + String(m).padStart(2, '0')) + ' ' + s; };
  const rel = d => { const n = days(new Date(), d); return n === 0 ? 'اليوم' : n === 1 ? 'بكرة' : n > 1 && n < 7 ? 'بعد ' + MW.util.dn(n) : ''; };
  const noData = (key, t) => failed[key] ? 'ما قدرت أوصل لبيانات المباريات. بحاول مرة ثانية لحالي بعد شوي' : navigator.onLine ? t : 'يحتاج نت أول مرة';
  MW.register('matches', {
    cat: 'fun', name: 'مباريات فريقك', icon: 'ball', hue: 'var(--c-match)', hint: 'أي فريق: الجاي والنتيجة والترتيب', title: 'فريقي', tick: 60,
    init: w => { w.league = 'ksa.1'; w.team = null; w.teams = []; },
    render: (w, ctx) => {
      if (w.team && !w.teams) w.teams = [Object.assign({ lg: w.league }, w.team)];
      w.teams = w.teams || [];
      const picking = !w.teams.length || w.adding;
      if (picking) {
        const tk = 'st.' + w.league, t = cache[tk] || LS(tk);
        getJSON('https://site.api.espn.com/apis/v2/sports/soccer/' + w.league + '/standings', tk, 3 * 3600000).then(v => { if (v !== null) ctx.rerender(); });
        const teams = t ? ((((t.v.children || [])[0] || {}).standings || {}).entries || []).map(x => x.team).sort((a, b) => ar(a.displayName).localeCompare(ar(b.displayName), 'ar')) : [];
        return { meta: '', html: '<div class="w-row sp"><div class="w-sub">' + (w.teams.length ? 'أضف فريق ثاني' : 'اختر فريقك، وتقدر تضيف أكثر من فريق') + '</div>' + (w.teams.length ? '<button type="button" class="wb sm" data-a="back">رجوع</button>' : '') + '</div><div class="w-seg" style="flex-wrap:wrap">' + LEAGUES.map(([k, n]) => '<button type="button" data-a="lg" data-v="' + k + '" class="' + (w.league === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
          '<div class="mt-teams">' + (teams.length ? teams.map(x => '<button type="button" class="' + (w.teams.some(t => String(t.id) === String(x.id)) ? 'on' : '') + '" data-a="pick" data-id="' + x.id + '" data-n="' + esc(x.displayName) + '" data-l="' + esc((x.logos && x.logos[0] && x.logos[0].href) || '') + '">' + (x.logos && x.logos[0] ? '<img src="' + esc(x.logos[0].href) + '" alt="" loading="lazy">' : '') + '<span>' + esc(ar(x.displayName)) + '</span></button>').join('') : '<div class="w-empty">' + noData(tk, 'أجيب الفرق…') + '</div>') + '</div>' };
      }
      const badge = t => t.l ? '<img src="' + esc(t.l) + '" alt="" loading="lazy">' : '<span class="mt-ph">' + esc(ar(t.n).slice(0, 2)) + '</span>';
      const one = w.teams.length === 1;
      const block = (team, i) => {
        const lg = team.lg || 'ksa.1';
        const sk = 'sch.' + team.id, sc = cache[sk] || LS(sk);
        getJSON('https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/' + team.id + '/schedule?fixture=true', sk, 15 * 60000).then(v => { if (v !== null) ctx.rerender(); });
        const stk = 'st.' + lg, st = cache[stk] || LS(stk);
        getJSON('https://site.api.espn.com/apis/v2/sports/soccer/' + lg + '/standings', stk, 3 * 3600000).then(v => { if (v) ctx.rerender(); });
        const lum = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return -1; const n = parseInt(m[1], 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
        const sat = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return 0; const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx ? (mx - mn) / mx : 0; };
        const okC = h => { const l = lum(h); return l > .08 && l < .8 && sat(h) > .3; };
        const T0 = sc && sc.v.team || {}, myColor = okC(T0.color) ? '#' + String(T0.color).replace('#', '') : okC(T0.alternateColor) ? '#' + String(T0.alternateColor).replace('#', '') : null;
        const evs = sc ? (sc.v.events || []).map(e => { const c = e.competitions && e.competitions[0]; if (!c) return null; const cm = c.competitors.map(x => ({ id: x.team.id, n: x.team.displayName, l: (x.team.logos && x.team.logos[0] && x.team.logos[0].href) || x.team.logo || '', home: x.homeAway === 'home', sc: x.score && (x.score.displayValue || x.score.value) })); const stt = c.status && c.status.type || {}; return { d: new Date(e.date), cm, state: stt.state, detail: stt.shortDetail, tv: c.timeValid !== false, comp: e.league ? (COMP[e.league.slug] || e.league.abbreviation || e.league.name) : '' }; }).filter(x => x && x.state !== 'post' && x.d > Date.now() - 3 * 3600000).sort((a, b) => a.d - b.d) : [];
        let rank = null;
        if (st) { const ents = ((st.v.children || [])[0] || {}).standings; const e = ents && ents.entries.find(x => String(x.team.id) === String(team.id)); if (e) { const g = k => (e.stats.find(x => x.name === k) || {}).value; rank = { r: g('rank'), p: g('points') }; } }
        const col = t => (String(t.id) === String(team.id) && myColor) || clubColor(t.l, () => ctx.rerender()) || '#8aa0c8';
        const m = evs[0];
        let main = '<div class="w-empty">' + (sc ? 'ما فيه مباريات مجدولة' : noData(sk, 'أجيب المواعيد…')) + '</div>';
        if (m) {
          const H = m.cm.find(x => x.home) || m.cm[0], A = m.cm.find(x => !x.home) || m.cm[1];
          main = '<div class="mt-m' + (m.state === 'in' ? ' live' : '') + '" style="--ca:' + col(H) + ';--cb:' + col(A) + '">' +
            '<div class="mt-t">' + badge(H) + '<b>' + esc(ar(H.n)) + '</b></div>' +
            (m.state === 'in' ? '<div class="mt-sc">' + NUM(H.sc || 0) + ' - ' + NUM(A.sc || 0) + '<small>مباشر ' + esc(m.detail || '') + '</small></div>'
              : '<div class="mt-v"><small class="mt-rel">' + (rel(m.d) || '') + '</small><b>' + (m.tv ? tT(m.d) : 'لم يحدد') + '</b><small>' + fmtD.format(m.d) + '</small>' + (m.comp ? '<small class="mt-c">' + esc(m.comp) + '</small>' : '') + '</div>') +
            '<div class="mt-t">' + badge(A) + '<b>' + esc(ar(A.n)) + '</b></div></div>';
        }
        const more = evs.slice(1, one ? 5 : 3);
        const tc = myColor || clubColor(team.l, () => ctx.rerender()) || '#5b6b8c';
        return { rank, html: '<div class="mt-blk" style="--tc:' + tc + '">' +
          '<div class="mt-bh">' + badge(team) + '<div class="mt-bt"><b>' + esc(ar(team.n)) + '</b><small>' + (m && m.state === 'in' ? 'مباشر الحين' : 'المباراة القادمة') + (rank ? ' · المركز ' + NUM(rank.r) + ' · ' + NUM(rank.p) + ' نقطة' : '') + '</small></div>' + (one ? '' : '<button type="button" class="w-x" data-a="rmt" data-v="' + i + '" aria-label="شيل ' + esc(ar(team.n)) + '" title="شيل الفريق">' + I('x') + '</button>') + '</div>' +
          main + (more.length ? '<div class="mt-list">' + more.map(e => { const me = e.cm.find(x => String(x.id) === String(team.id)) || e.cm[0], opp = e.cm.find(x => x !== me) || e.cm[1]; return '<div class="mt-r" style="--co:' + col(opp) + '">' + badge(opp) + '<div class="mt-rn"><b>' + (me.home ? 'ضد ' : 'عند ') + esc(ar(opp.n)) + '</b><small>' + esc(e.comp || '') + '</small></div><div class="mt-rt"><b>' + (e.tv ? tT(e.d) : '—') + '</b><small>' + fmtS.format(e.d) + '</small></div></div>'; }).join('') + '</div>' : '') + '</div>' };
      };
      const blocks = w.teams.map(block);
      return {
        meta: one && blocks[0].rank ? 'المركز ' + NUM(blocks[0].rank.r) + ' · ' + NUM(blocks[0].rank.p) + ' نقطة' : (one ? '' : w.teams.length === 2 ? 'فريقين' : w.teams.length + (w.teams.length <= 10 ? ' فرق' : ' فريق')),
        html: '<div class="mt-blocks">' + blocks.map(x => x.html).join('') + '</div>' +
          '<div class="w-row"><button type="button" class="wb sm" data-a="addt">' + I('plus') + 'أضف فريق</button>' + (one ? '<button type="button" class="wb sm ghost" data-a="rmt" data-v="0">' + I('repeat') + 'غيّر الفريق</button>' : '') + '</div>'
      };
    },
    act: { lg: (w, el) => { w.league = el.dataset.v; }, pick: (w, el) => { w.teams = w.teams || []; const id = el.dataset.id; if (!w.teams.some(t => String(t.id) === String(id))) w.teams.push({ id, n: el.dataset.n, l: el.dataset.l, lg: w.league }); w.adding = false; w.title = w.teams.length > 1 ? 'فرقي' : ar(el.dataset.n); },
      addt: w => { w.adding = true; }, back: w => { w.adding = false; },
      rmt: (w, el) => { const i = +el.dataset.v || 0, t = w.teams[i]; if (!t) return false; if (w.teams.length > 1 && !confirm('تشيل «' + ar(t.n) + '»؟')) return false; w.teams.splice(i, 1); w.team = null; w.adding = !w.teams.length ? false : w.adding; if (w.teams.length === 1) w.title = ar(w.teams[0].n); },
      change: w => { w.adding = true; } }
  });

  // ---------- عمرك بالأيام ----------
  MW.register('lifedays', {
    cat: 'fun', name: 'كم عمرك بالأيام', icon: 'dots', hue: 'var(--violet)', hint: 'وكم جمعة عشت، وخريطة أسابيعك', title: 'عمري',
    init: w => { w.birth = ''; },
    render: w => {
      if (!w.birth || w.birth > today()) return { meta: '', html: MW.util.empty('كم يوم عشت؟', 'حط تاريخ ميلادك ونحسب لك الأيام والجُمع والأسابيع') + MW.util.dateIn('data-a="b"', '', 'تاريخ ميلادك') };
      const b = new Date(w.birth + 'T00:00'), d = days(b, new Date()), f0 = (5 - b.getDay() + 7) % 7, fridays = d < f0 ? 0 : Math.floor((d - f0) / 7) + 1, wk = Math.floor(d / 7);
      // العمر الحقيقي بالتقويم، والكسر من آخر عيد ميلاد
      const N = new Date(), next = MW.util.yearly(w.birth, N), bd = next.toDateString() === N.toDateString(), yr = next.getFullYear() - b.getFullYear() - (bd ? 0 : 1), yrs = yr + (bd ? 0 : 1 - days(N, next) / 365.25);
      return {
        meta: bd && yr ? 'عيد ميلاد سعيد' : yr < 1 ? 'أقل من سنة' : yr === 1 ? 'سنة' : yr === 2 ? 'سنتين' : yr + (yr <= 10 ? ' سنين' : ' سنة'),
        html: '<div class="w-big">' + NUM(d.toLocaleString('en-US')) + '<small>يوم</small></div>' +
          '<div class="w-row w-sub" style="gap:14px"><span>' + NUM(fridays.toLocaleString('en-US')) + ' جمعة</span><span>' + NUM(wk.toLocaleString('en-US')) + ' أسبوع</span><span>' + NUM(Math.round(d * 24).toLocaleString('en-US')) + ' ساعة</span></div>' +
          '<div class="lf" title="كل نقطة سنة">' + [...Array(80)].map((_, y) => '<i style="--f:' + Math.max(0, Math.min(1, yrs - y)).toFixed(2) + '"></i>').join('') + '</div>' +
          '<div class="w-sub">كل نقطة سنة من عمرك · الحمد لله على كل يوم</div><button type="button" class="wb sm ghost" data-a="edit" style="align-self:flex-start">' + I('edit') + 'غيّر التاريخ</button>'
      };
    },
    act: { b: (w, el) => { if (!el.value) return false; if (el.value > today()) { MW.util.toast('اختر تاريخ ميلادك، هذا تاريخ جاي'); return; } w.birth = el.value; }, edit: w => { w.birth = ''; } }
  });

  // ---------- السلسلة ----------
  const HB_C = ['#ff8a3c', '#3fb27f', '#3b82f6', '#d9468f', '#8e4ec6', '#e9b949', '#24a9a6'];
  const HB_I = ['🔥', '💪', '📖', '🕌', '💧', '🏃', '🥗', '😴', '✍️', '🧘', '🚭', '📵'];
  const hbStats = x => {
    const D = x.done || {}; let s = 0; const d = new Date(); if (!D[ymd(d)]) d.setDate(d.getDate() - 1); for (; D[ymd(d)]; d.setDate(d.getDate() - 1)) s++;
    // قوة العادة (مثل Loop): متوسط متحرك يكبر مع الالتزام ويصغر شوي شوي مع الغياب
    let str = 0; const t = new Date(); for (let i = 89; i >= 0; i--) { const q = new Date(t); q.setDate(t.getDate() - i); str = str * (1 - 1 / 13) + (D[ymd(q)] ? 1 / 13 : 0); }
    return { s, best: Math.max(x.best || 0, s), str: Math.round(str * 100) };
  };
  MW.register('streak', {
    cat: 'fun', name: 'سلسلة أيام', icon: 'flame', hue: 'var(--c-sport)', hint: 'عاداتك بخريطة حرارية وسلسلة وقوة العادة', title: 'سلاسلي',
    init: w => { w.items = []; },
    render: w => {
      if (!w.items) { w.items = w.what ? [{ id: uid(), t: w.what, done: w.done || {}, c: HB_C[0], ic: '🔥', best: w.best || 0 }] : []; delete w.what; delete w.done; }
      const t0 = new Date(); t0.setHours(0, 0, 0, 0);
      const W = 17, start = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - t0.getDay() - (W - 1) * 7);
      const heat = x => { let h = '<div class="hb-map">'; for (let c = 0; c < W; c++) { h += '<div>'; for (let r = 0; r < 7; r++) { const d = new Date(start); d.setDate(start.getDate() + c * 7 + r); const k = ymd(d), fut = d > t0; h += '<i class="' + (fut ? 'f' : (x.done || {})[k] ? 'on' : '') + (k === today() ? ' now' : '') + '"></i>'; } h += '</div>'; } return h + '</div>'; };
      const its = w.items.map(x => Object.assign({ st: hbStats(x) }, x));
      its.forEach(x => { const o = w.items.find(i => i.id === x.id); if (o) o.best = x.st.best; });
      const ed = w.editing && w.items.find(x => x.id === w.editing);
      return {
        meta: its.length ? its.filter(x => (x.done || {})[today()]).length + '/' + its.length + ' اليوم' : '',
        html: '<div class="hb-list">' + its.map(x => { const on = !!(x.done || {})[today()]; return '<div class="hb" style="--hc:' + (x.c || HB_C[0]) + '">' +
          '<div class="hb-h"><button type="button" class="hb-ic" data-a="edit" data-id="' + x.id + '" aria-label="عدّل ' + esc(x.t) + '" title="غيّر الاسم واللون والإيموجي">' + (x.ic || '🔥') + '</button><div class="hb-t"><b>' + esc(x.t) + '</b><small>' + I('flame') + '' + x.st.s + ' متواصل · أفضل ' + x.st.best + ' · القوة ' + x.st.str + '%</small></div>' +
          '<button type="button" class="hb-ck' + (on ? ' on' : '') + '" data-a="tog" data-id="' + x.id + '" aria-pressed="' + on + '" aria-label="سويتها اليوم">' + I('check') + '</button></div>' + heat(x) + '</div>'; }).join('') + '</div>' +
          (w.adding || ed || !its.length ? (!its.length ? MW.util.empty('عاداتك بسلسلة ما تنقطع', 'كل يوم تسويها يتلوّن مربع، وتشوف قوة عادتك تكبر') : '') +
            '<form class="w-form hb-f" data-a="add">' + (its.length ? '<div class="cd-fh"><b>' + (ed ? 'تعديل «' + esc(ed.t) + '»' : 'عادة جديدة') + '</b><button type="button" class="w-x" data-a="close" aria-label="إغلاق">' + I('x') + '</button></div>' : '') + '<div class="hb-ics">' + MW.util.icons('ic', HB_I, ed ? ed.ic || '🔥' : HB_I[its.length % HB_I.length]) + '</div>' +
            '<div class="cd-sw">' + MW.util.colors('c', HB_C, ed ? ed.c || HB_C[0] : HB_C[its.length % HB_C.length]) + '</div>' +
            '<div class="w-row" style="flex-wrap:nowrap"><input class="w-in" name="t" placeholder="أذكار الصباح، بدون سكر، الجيم…" style="flex:1" value="' + (ed ? esc(ed.t) : '') + '"><button class="wb pri">' + (ed ? 'حفظ' : 'ابدأ') + '</button></div>' + (ed ? '<button type="button" class="wb sm ghost" data-a="del" data-id="' + ed.id + '" style="align-self:flex-start">احذف العادة</button>' : '') + '</form>'
            : '<button type="button" class="wb sm ghost" data-a="adding" style="align-self:flex-start">' + I('plus') + 'عادة ثانية</button>')
      };
    },
    act: {
      tog: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (!x) return false; x.done = x.done || {}; if (x.done[today()]) delete x.done[today()]; else { x.done[today()] = 1; vibrate([30, 40, 60]); const s = hbStats(x).s; if ([7, 21, 30, 50, 100].includes(s)) MW.util.toast('🔥 ' + MW.util.dn(s) + ' متواصلة! كفو'); } },
      adding: w => { w.adding = true; w.editing = null; },
      edit: (w, el) => { w.editing = w.editing === el.dataset.id ? null : el.dataset.id; w.adding = false; },
      close: w => { w.adding = false; w.editing = null; },
      add: (w, f) => {
        const t = f.t.value.trim(); if (!t) return false;
        const o = { t, ic: (f.querySelector('[name=ic]:checked') || {}).value || '🔥', c: (f.querySelector('[name=c]:checked') || {}).value || HB_C[0] }, ex = w.editing && w.items.find(x => x.id === w.editing);
        if (ex) Object.assign(ex, o); else (w.items = w.items || []).push(Object.assign({ id: uid(), done: {} }, o));
        w.adding = false; w.editing = null; if (w.items.length === 1 && w.title === 'سلسلتي') w.title = 'سلاسلي'; },
      del: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (!x || !confirm('تحذف «' + x.t + '» وسجلها؟')) return false; w.items = w.items.filter(i => i !== x); w.editing = null; },
      setup: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, ic: '🔥', c: HB_C[0], done: {} }); }
    }
  });

  // ---------- عجلة القرار ----------
  const WC = ['#7fb8ff', '#e9b56c', '#82c8b5', '#e58fb3', '#b4a0e6', '#61c5d1', '#e59a6a', '#d9c76a'];
  MW.register('wheel', {
    cat: 'fun', name: 'عجلة القرار', icon: 'wheel', hue: 'var(--c-social)', hint: '«وش نتعشى؟» لفها وخلها تختار', title: 'وش نتعشى؟',
    init: w => { w.items = ['برجر', 'شاورما', 'بيتزا', 'كبسة', 'سوشي', 'مندي'].map(t => ({ id: uid(), t })); w.rot = 0; },
    render: w => {
      const its = w.items || [], n = Math.max(1, its.length), a = 360 / n;
      const seg = (i) => { const r = 48, s = (i * a - 90) * Math.PI / 180, e = ((i + 1) * a - 90) * Math.PI / 180, x1 = 50 + r * Math.cos(s), y1 = 50 + r * Math.sin(s), x2 = 50 + r * Math.cos(e), y2 = 50 + r * Math.sin(e), mid = ((i + .5) * a - 90) * Math.PI / 180;
        if (its.length === 1) return '<circle cx="50" cy="50" r="48" fill="' + WC[0] + '"/><text x="50" y="26">' + esc([...its[0].t].slice(0, 7).join('')) + '</text>';
        return '<path d="M50 50 L' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + (a > 180 ? 1 : 0) + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + 'Z" fill="' + WC[i % WC.length] + '"/><text x="' + (50 + 31 * Math.cos(mid)).toFixed(1) + '" y="' + (50 + 31 * Math.sin(mid)).toFixed(1) + '">' + esc([...its[i].t].slice(0, 7).join('')) + '</text>'; };
      return {
        meta: w.pick ? 'طلعت: ' + esc(w.pick) : '',
        html: '<div class="wh"><div class="wh-pin"></div><svg viewBox="0 0 100 100" class="wh-w" style="transform:rotate(' + (w.rot || 0) + 'deg)">' + (its.length ? its.map((_, i) => seg(i)).join('') : '<circle cx="50" cy="50" r="48" fill="rgba(255,255,255,.08)"/>') + '<circle cx="50" cy="50" r="7" class="wh-c"/></svg></div>' +
          '<div class="w-row sp"><button type="button" class="wb pri" data-a="spin"' + (its.length < 2 ? ' disabled' : '') + '>' + I('repeat') + 'لفّها</button><span class="w-sub">' + (w.pick ? 'النصيب: <b style="color:var(--wc)">' + esc(w.pick) + '</b>' : 'أضف خياراتك تحت') + '</span></div>' +
          '<div class="w-row">' + its.map(x => '<span class="w-chip"><span>' + esc(x.t) + '</span><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></span>').join('') + '</div>' +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="خيار جديد"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: {
      spin: (w, el, ctx) => {
        const n = (w.items || []).length; if (n < 2) return false;
        const k = Math.floor(Math.random() * n), a = 360 / n, target = 360 * 5 + (360 - (k + .5) * a);
        const won = w.items[k].t; w.rot = (w.rot || 0) - ((w.rot || 0) % 360) + target; w.pick = null;
        const svg = el.closest('.wdg').querySelector('.wh-w'); svg.style.transition = 'transform 3.6s cubic-bezier(.12,.8,.12,1)'; svg.style.transform = 'rotate(' + w.rot + 'deg)';
        vibrate(20);
        setTimeout(() => { const me = (Store.data.widgets || []).find(x => x.id === w.id); if (!me) return; me.pick = won; vibrate([40, 30, 80]); ctx.save(); ctx.rerender(); }, 3700);
        return 'quiet';
      },
      del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t }); }
    }
  });

  // ---------- قائمة القراءة ----------
  MW.register('reading', {
    cat: 'fun', name: 'قائمة القراءة', icon: 'books', hue: 'var(--sand)', hint: 'كتبك ووين وصلت فيها', title: 'كتبي',
    init: w => { w.items = []; },
    render: w => {
      const its = w.items || [], cur = its.filter(x => x.p < x.total), done = its.filter(x => x.p >= x.total);
      const y = new Date().getFullYear(), doneY = done.filter(x => (x.fin || '').startsWith(String(y)) || !x.fin).length, goal = w.goal || 0;
      const yp = (Date.now() - new Date(y, 0, 1)) / (new Date(y + 1, 0, 1) - new Date(y, 0, 1)), exp = goal * yp, diff = Math.round(doneY - exp);
      const SP = ['#c9874a', '#5e8fd6', '#6fb38a', '#b4a0e6', '#e58fb3', '#d9c76a'];
      return {
        meta: doneY ? (doneY === 1 ? 'كتاب' : doneY === 2 ? 'كتابين' : doneY + (doneY <= 10 ? ' كتب' : ' كتاب')) + ' هالسنة' : '',
        html: (goal ? '<div class="rd-ch"><div><small>تحدي ' + y + '</small><b>' + doneY + ' / ' + goal + '</b><span class="' + (diff >= 0 ? 'ok' : 'late') + '">' + (doneY >= goal ? I('trophy') + 'خلصت التحدي!' : diff > 0 ? 'متقدم ' + diff + '' : diff === 0 ? 'على الخط' : 'متأخر ' + (diff === -1 ? 'كتاب' : diff === -2 ? 'كتابين' : -diff + (diff >= -10 ? ' كتب' : ' كتاب'))) + '</span></div>' + bar(doneY, goal) + '</div>'
            : '<button type="button" class="wb sm ghost" data-a="goal" style="align-self:flex-start">' + I('flag') + 'حط تحدي قراءة لسنة ' + y + '</button>') +
          '<div class="rd">' + cur.map(x => '<div class="rd-b"><div class="w-row sp"><b>' + esc(x.t) + '</b><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></div>' + bar(x.p, x.total) +
          '<div class="w-row sp w-sub"><span>صفحة ' + NUM(x.p) + ' من ' + NUM(x.total) + (x.start && x.p ? ' · تخلصه بعد ' + MW.util.dn(Math.max(1, Math.ceil((x.total - x.p) / Math.max(1, x.p / Math.max(1, Math.ceil((Date.now() - new Date(x.start + 'T00:00')) / 864e5)))))) : '') + '</span><span class="w-row"><button type="button" class="wb" data-a="pg" data-id="' + x.id + '" data-v="10">+10</button><button type="button" class="wb" data-a="pg" data-id="' + x.id + '" data-v="25">+25</button></span></div></div>').join('') + '</div>' +
          (done.length ? '<div class="rd-shelf" title="الكتب اللي خلصتها">' + done.slice(-14).map((x, i) => '<i style="--sp:' + SP[i % SP.length] + ';--hh:' + (70 + (x.total % 30)) + '%" title="' + esc(x.t) + '"><span>' + esc(x.t) + '</span></i>').join('') + '</div>' : '') +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="اسم الكتاب"><input type="number" class="w-in" name="n" placeholder="الصفحات" style="max-width:80px"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { goal: w => { const v = +prompt('كم كتاب ودك تقرأ هالسنة؟', '12'); if (v > 0) w.goal = Math.min(365, Math.round(v)); else return false; }, del: MW.listAct.del, pg: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) { x.p = Math.min(x.total, x.p + +el.dataset.v); if (x.p >= x.total) { x.fin = today(); vibrate([50, 40, 90]); MW.util.toast('خلصت «' + x.t + '» عاش!'); } } }, add: (w, f) => { const t = f.t.value.trim(); const n = Math.round(+f.n.value); if (!t || !(n > 0)) { MW.util.toast('اكتب اسم الكتاب وكم صفحة'); return false; } (w.items = w.items || []).push({ id: uid(), t, p: 0, total: n, start: today() }); } }
  });

  // ---------- ألبوم الذكريات ----------
  const urls = {};
  MW.register('memories', {
    cat: 'fun', name: 'ألبوم ذكريات', icon: 'photo', hue: 'var(--c-social)', hint: 'صورة من جهازك تطلع كل يوم', title: 'ذكرى اليوم',
    init: w => { w.n = 0; },
    render: (w, ctx) => {
      const n = w.n || 0;
      if (!n) return { meta: '', html: MW.util.empty('صور تحبها، وحدة كل يوم', 'اختر صور من جهازك وكل يوم تطلع لك ذكرى. تبقى في جهازك بس') + '<label class="wb pri" style="align-self:center">' + I('plus') + 'أضف صورك<input type="file" accept="image/*" multiple hidden data-a="up"></label>' };
      const i = (Math.floor(Date.now() / 864e5) + (w.shift || 0)) % n, key = 'mem-' + w.id + '-' + i;
      if (!urls[key]) Store.getFile(key).then(b => { if (b) { urls[key] = URL.createObjectURL(b); ctx.rerender(); } }).catch(() => { });
      return {
        meta: NUM(n) + ' صورة',
        html: '<div class="mm">' + (urls[key] ? '<img src="' + urls[key] + '" alt="ذكرى">' : '<div class="w-empty">الصورة في جهاز ثاني</div>') + '</div>' +
          '<div class="w-row sp"><button type="button" class="wb" data-a="next">' + I('repeat') + 'غيرها</button><label class="wb">' + I('plus') + 'أضف<input type="file" accept="image/*" multiple hidden data-a="up"></label></div>'
      };
    },
    act: {
      up: (w, el, ctx) => {
        const files = [...el.files].slice(0, 30); if (!files.length) return false;
        (async () => { for (const f of files) { try { await Store.putFile('mem-' + w.id + '-' + (w.n || 0), f); w.n = (w.n || 0) + 1; } catch (e) { } } ctx.save(); ctx.rerender(); })();
        return false;
      },
      next: w => { w.shift = (w.shift || 0) + 1; }
    }
  });

  // ---------- جملة اليوم ----------
  const Q = [
    ['من جدّ وجد، ومن زرع حصد', 'مثل عربي'], ['الوقت كالسيف إن لم تقطعه قطعك', 'مثل عربي'], ['اصبر تنل', 'مثل عربي'], ['خير الأمور أوسطها', 'مثل عربي'],
    ['على قدر أهل العزم تأتي العزائم ... وتأتي على قدر الكرام المكارم', 'المتنبي'], ['ما كل ما يتمنى المرء يدركه ... تجري الرياح بما لا تشتهي السفن', 'المتنبي'],
    ['إذا غامرت في شرف مروم ... فلا تقنع بما دون النجوم', 'المتنبي'], ['ومن يتهيب صعود الجبال ... يعش أبد الدهر بين الحفر', 'أبو القاسم الشابي'],
    ['دع الأيام تفعل ما تشاء ... وطب نفسًا إذا حكم القضاء', 'الإمام الشافعي'], ['العلم في الصغر كالنقش على الحجر', 'مثل عربي'], ['قيمة كل امرئ ما يحسنه', 'علي بن أبي طالب رضي الله عنه'],
    ['لا تؤجل عمل اليوم إلى الغد', 'مثل عربي'], ['رحم الله امرأً عرف قدر نفسه', 'أثر'], ['القناعة كنز لا يفنى', 'مثل عربي'], ['اطلبوا العلم من المهد إلى اللحد', 'مأثور'],
    ['وما نيل المطالب بالتمني ... ولكن تؤخذ الدنيا غلابا', 'أحمد شوقي'], ['أعز مكان في الدنى سرج سابح ... وخير جليس في الزمان كتاب', 'المتنبي'], ['كن جميلًا ترَ الوجود جميلا', 'إيليا أبو ماضي'],
    ['ليس الفتى من يقول كان أبي ... إن الفتى من يقول ها أنا ذا', 'مأثور'], ['قطرة الماء تثقب الحجر لا بالعنف بل بالتكرار', 'حكمة']
  ];
  MW.register('quote', {
    cat: 'fun', name: 'جملة اليوم', icon: 'quote', hue: 'var(--sand)', hint: 'حكمة أو بيت شعر كل يوم', title: 'جملة اليوم',
    render: w => { const n = Math.floor(Date.now() / 864e5) + (w.shift || 0), q = Q[((n % Q.length) + Q.length) % Q.length]; return { meta: '', html: '<blockquote class="qt">' + esc(q[0]).replace(' ... ', '<br>') + '</blockquote><div class="w-row sp"><span class="w-sub">— ' + esc(q[1]) + '</span><button type="button" class="wb ic" data-a="next" aria-label="غيرها">' + I('repeat') + '</button></div>' }; },
    act: { next: w => { w.shift = (w.shift || 0) + 1; } }
  });

  // ---------- أوقات العالم ----------
  const ZONES = [['America/New_York', 'نيويورك'], ['America/Los_Angeles', 'لوس أنجلوس'], ['Europe/London', 'لندن'], ['Europe/Paris', 'باريس'], ['Europe/Istanbul', 'إسطنبول'], ['Asia/Dubai', 'دبي'], ['Asia/Karachi', 'كراتشي'], ['Asia/Kolkata', 'الهند'], ['Asia/Kuala_Lumpur', 'كوالالمبور'], ['Asia/Tokyo', 'طوكيو'], ['Australia/Sydney', 'سيدني'], ['Africa/Cairo', 'القاهرة'], ['America/Toronto', 'تورنتو'], ['America/Chicago', 'شيكاغو']];
  MW.register('worldclock', {
    cat: 'fun', name: 'أوقات العالم', icon: 'globe', hue: 'var(--cyan)', hint: '«كم الساعة عند أخوي في أمريكا؟»', title: 'أوقات العالم', tick: 30,
    init: w => { w.items = [{ id: uid(), z: 'America/New_York', t: 'نيويورك' }, { id: uid(), z: 'Europe/London', t: 'لندن' }]; },
    render: w => {
      const now = new Date();
      return {
        meta: '',
        html: '<ul class="w-list wc">' + (w.items || []).map(x => { const f = new Intl.DateTimeFormat('en-GB', { timeZone: x.z, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now), h = +f.slice(0, 2), night = h < 6 || h >= 19; const dd = new Intl.DateTimeFormat('en-CA', { timeZone: x.z }).format(now), diff = dd > ymd(now) ? ' (بكرة)' : dd < ymd(now) ? ' (أمس)' : '';
          return '<li class="' + (night ? 'night' : 'day') + '"><span class="wc-i">' + I(night ? 'moon' : 'sunrise') + '</span><span>' + esc(x.t) + '<small>' + diff + '</small></span><b>' + NUM((h % 12 || 12) + f.slice(2)) + ' ' + (h < 12 ? 'ص' : 'م') + '</b><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>'; }).join('') + '</ul>' +
          '<form class="w-form" data-a="add"><select class="w-in" name="z">' + ZONES.map(([z, n]) => '<option value="' + z + '">' + n + '</option>').join('') + '</select><input class="w-in" name="t" placeholder="الاسم"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { del: MW.listAct.del, add: (w, f) => { const z = f.z.value, t = f.t.value.trim() || (ZONES.find(x => x[0] === z) || [, z])[1]; (w.items = w.items || []).push({ id: uid(), z, t }); } }
  });

  // ---------- المناسبات وأعياد الميلاد ----------
  MW.register('occasions', {
    today: w => { const t0 = new Date(); t0.setHours(0, 0, 0, 0); return (w.items || []).map(x => { return { x, dl: days(t0, MW.util.yearly(x.d, t0)) }; }).filter(o => o.dl <= 2).map(({ x, dl }) => ({ t: x.t, s: dl === 0 ? 'اليوم' : dl === 1 ? 'بكرة' : 'بعد يومين' })); },
    cat: 'fun', name: 'المناسبات', icon: 'cake', hue: 'var(--c-social)', hint: 'يذكرك قبلها بيومين', title: 'المناسبات',
    init: w => { w.items = []; },
    render: w => {
      const now = new Date(); now.setHours(0, 0, 0, 0);
      const nx = x => MW.util.yearly(x.d, now);
      const its = (w.items || []).map(x => Object.assign({ n: nx(x) }, x)).sort((a, b) => a.n - b.n);
      return {
        meta: its[0] ? (days(now, its[0].n) <= 2 ? 'قريب' : '') : '',
        html: '<ul class="w-list">' + its.map(x => { const dl = days(now, x.n), age = x.y && x.n.getFullYear() > x.y ? x.n.getFullYear() - x.y : null; return '<li' + (dl <= 2 ? ' class="oc-soon"' : '') + '><span>' + esc(x.t) + (age ? ' <small>يكمل ' + NUM(age) + '</small>' : '') + '</span><small>' + (dl === 0 ? 'اليوم' : dl === 1 ? 'بكرة' : 'بعد ' + MW.util.dn(dl)) + '</small><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>'; }).join('') + '</ul>' +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="ميلاد أمي…">' + MW.util.dateIn('name="d"', '', 'التاريخ') + '<button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(), d = f.d.value; if (!t || !d) { MW.util.toast('اكتب المناسبة واختر تاريخها'); return false; } (w.items = w.items || []).push({ id: uid(), t, d, y: /ميلاد/.test(t) ? +d.slice(0, 4) : null }); } }
  });
})();
