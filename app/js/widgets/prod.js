/* ============ أقسام الإنتاجية ============ */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate, days, bar } = MW.util;
  const I = window.MWI;
  const VIOLET = 'var(--violet)', CYAN = 'var(--cyan)', BLUE = 'var(--blue)';
  const mmss = s => { s = Math.max(0, Math.round(s)); return NUM(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')); };

  // ---------- أصوات التركيز (تتولد في المتصفح) ----------
  let actx = null, src = null, gain = null, lfo = null, curSound = null;
  // الآيفون يوقف الصوت لين نشغله بنفسنا
  const wake = () => { try { if (actx && actx.state !== 'running') actx.resume(); } catch (e) { } };
  function noise(kind) {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const len = actx.sampleRate * 4, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown' || kind === 'cafe') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      else { b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2 + w * 0.02) * 0.6; }
      if (kind === 'rain' && Math.random() < 0.0009) d[i] += (Math.random() - .5) * 1.4;
    }
    return buf;
  }
  function playSound(kind) {
    stopSound(); if (!kind) return;
    const b = noise(kind); wake(); src = actx.createBufferSource(); src.buffer = b; src.loop = true;
    gain = actx.createGain(); gain.gain.value = 0;
    let node = src;
    const f = actx.createBiquadFilter(); f.type = kind === 'waves' ? 'lowpass' : kind === 'cafe' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'waves' ? 600 : kind === 'cafe' ? 900 : 400; node.connect(f); node = f;
    if (kind === 'waves') { lfo = actx.createOscillator(); const lg = actx.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.35; lfo.connect(lg); lg.connect(gain.gain); lfo.start(); }
    node.connect(gain); gain.connect(actx.destination); src.start();
    gain.gain.linearRampToValueAtTime(kind === 'waves' ? 0.4 : 0.32, actx.currentTime + 1.2);
    curSound = kind;
  }
  function stopSound() { try { if (src) src.stop(); } catch (e) { } try { if (lfo) lfo.stop(); } catch (e) { } src = lfo = null; curSound = null; }
  function chime() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); wake(); [880, 1320].forEach((fq, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = fq; o.connect(g); g.connect(actx.destination); const t = actx.currentTime + i * .25; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2); o.start(t); o.stop(t + 1.3); }); } catch (e) { } }

  // ---------- مؤقت التركيز ----------
  // شجرة التركيز: بذرة ← نبتة ← شجيرة ← شجرة (وتذبل لو تركت الجلسة)
  function plant(p, dead) {
    const h = 6 + p * 34, lv = p > .25 ? 1 : 0, lv2 = p > .5 ? 1 : 0, crown = p > .8;
    const g = dead ? '#9a8a6a' : '#5fd08f', g2 = dead ? '#7d6e55' : '#3fb27f';
    return '<svg viewBox="0 0 60 60" class="fc-pl' + (dead ? ' dead' : '') + '"><ellipse cx="30" cy="55" rx="16" ry="3.5" fill="rgba(0,0,0,.25)"/><path d="M22 50h16l-2 6H24z" fill="#b07a4f"/>' +
      '<path d="M30 50 V' + (50 - h).toFixed(1) + '" stroke="' + (dead ? '#7d6e55' : '#7a5a3a') + '" stroke-width="' + (1.6 + p * 1.6).toFixed(1) + '" stroke-linecap="round"/>' +
      (lv ? '<path d="M30 ' + (44 - h * .2).toFixed(1) + ' q-9 -3 -11 -10 q8 0 11 8z" fill="' + g + '"/>' : '') +
      (lv2 ? '<path d="M30 ' + (40 - h * .35).toFixed(1) + ' q9 -3 11 -10 q-8 0 -11 8z" fill="' + g2 + '"/>' : '') +
      (crown ? '<circle cx="30" cy="' + (50 - h).toFixed(1) + '" r="11" fill="' + g + '"/><circle cx="24" cy="' + (53 - h).toFixed(1) + '" r="7" fill="' + g2 + '"/><circle cx="36" cy="' + (53 - h).toFixed(1) + '" r="7" fill="' + g2 + '"/>' : '<circle cx="30" cy="' + (50 - h).toFixed(1) + '" r="' + (2 + p * 4).toFixed(1) + '" fill="' + g + '"/>') + '</svg>';
  }
  MW.register('focus', {
    cat: 'prod', name: 'مؤقت التركيز', icon: 'timer', hue: 'var(--mint)', hint: 'جلسات تركيز تنحسب لمهمة أو هدف أو مادة', title: 'مؤقت التركيز',
    init: w => { w.len = 25; w.brk = 5; w.state = 'idle'; w.mode = 'focus'; w.log = {}; },
    tick: 1, live: w => w.state === 'run',
    render: (w, ctx) => {
      const D = ctx.D, tasks = (D.tasks || []).filter(t => !t.done), K = window.Links, hm = m => m >= 60 ? Math.floor(m / 60) + ' س' + (m % 60 ? ' ' + m % 60 + ' د' : '') : m + ' د';
      const total = (w.mode === 'focus' ? w.len : w.brk) * 60;
      let left = total;
      if (w.state === 'run') left = (w.end - Date.now()) / 1000;
      else if (w.state === 'pause') left = w.left;
      if (w.state === 'run' && left <= 0) {
        if (w.mode === 'focus') { const dy = ymd(new Date(w.end)); w.log = w.log || {}; w.log[dy] = (w.log[dy] || 0) + w.len; w.trees = w.trees || {}; w.trees[dy] = (w.trees[dy] || 0) + 1; w.dead = false; var to = K.addFocus(D, w, w.len, dy); setTimeout(() => MW.redraw(['goals', 'examcd']), 0); }
        chime(); vibrate([200, 100, 200]); MW.util.toast(w.mode === 'focus' ? (to ? 'كفو! انحسبت ' + w.len + ' دقيقة لـ«' + to + '»' : 'خلصت جلسة التركيز خذ استراحة') : 'خلصت الاستراحة، يلا نكمل');
        w.mode = w.mode === 'focus' ? 'break' : 'focus'; w.state = 'idle'; left = (w.mode === 'focus' ? w.len : w.brk) * 60; ctx.save();
      }
      const p = Math.max(0, Math.min(1, 1 - left / total)), mins = (w.log || {})[today()] || 0;
      const R = 54, C = 2 * Math.PI * R;
      return {
        meta: (w.mode === 'focus' ? 'تركيز ' : 'استراحة ') + NUM(w.mode === 'focus' ? w.len : w.brk),
        html: '<div class="fc' + (w.mode === 'break' ? ' brk' : '') + '"><div class="fc-dial"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="' + R + '" class="fc-bg"/><circle cx="60" cy="60" r="' + R + '" class="fc-fg" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - p)).toFixed(1) + '"/></svg><div class="fc-in">' + (w.mode === 'break' ? '<span class="fc-cup">' + I('cup') + '</span>' : plant(w.state === 'idle' && !w.dead ? 0 : p, w.dead && w.state === 'idle')) + '<b>' + mmss(left) + '</b></div></div>' +
          (() => {
            const wk0 = new Date(); wk0.setDate(wk0.getDate() - 6); const k0 = ymd(wk0), wkOf = s => Object.entries((w.subj || {})[s] || {}).reduce((a, [k, v]) => a + (k >= k0 ? v : 0), 0);
            const subs = K.subjects(D); Object.keys(w.subj || {}).forEach(s => { if (!subs.includes(s) && (wkOf(s) || w.task === 's:' + s)) subs.push(s); });
            const gl = (D.widgets || []).filter(x => x.type === 'goals').flatMap(x => x.items || []).filter(g => (g.target ? +g.cur || 0 : +g.p || 0) < (+g.target || 100));
            const op = (v, t, n) => '<option value="' + esc(v) + '"' + (v === w.task ? ' selected' : '') + '>' + esc(t) + (n ? ' · ' + hm(n) : '') + '</option>', gr = (n, o) => o.length ? '<optgroup label="' + n + '">' + o.join('') + '</optgroup>' : '';
            const top = subs.map(s => [s, wkOf(s)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 4);
            return '<select class="w-in" data-a="task" aria-label="على وش تركز؟"><option value="">على وش تركز؟ (اختياري)</option>' + gr('المواد', subs.map(s => op('s:' + s, s, wkOf(s)))) + gr('الأهداف', gl.map(g => op('g:' + g.id, g.t, g.spent))) + gr('المهام', tasks.map(t => op(t.id, t.title, t.spent))) + '</select>' +
              (top.length ? '<div class="fc-sb"><small>موادك هالأسبوع</small>' + top.map(([s, n]) => '<div><span>' + esc(s) + '</span><i style="--w:' + (n / top[0][1] * 100).toFixed(0) + '%"></i><b>' + hm(n) + '</b></div>').join('') + '</div>' : '');
          })() +
          '<div class="w-row sp"><div class="w-row">' + (w.state === 'run' ? '<button type="button" class="wb pri" data-a="pause">' + I('pause') + 'إيقاف</button>' : '<button type="button" class="wb pri" data-a="start">' + I('play') + (w.state === 'pause' ? 'كمّل' : 'ابدأ') + '</button>') +
          '<button type="button" class="wb ic" data-a="reset" aria-label="من جديد">' + I('reset') + '</button><button type="button" class="wb ic" data-a="swap" aria-label="بدّل تركيز/استراحة">' + I('repeat') + '</button></div>' +
          '<div class="w-seg">' + [25, 45, 60].map(m => '<button type="button" data-a="len" data-v="' + m + '" class="' + (w.len === m ? 'on' : '') + '">' + NUM(m) + '</button>').join('') + '</div></div>' +
          '<div class="w-row fc-snd">' + [['', 'بدون', 'x'], ['rain', 'مطر', 'rain'], ['waves', 'موج', 'wave'], ['cafe', 'مقهى', 'cup'], ['brown', 'هدوء', 'leaf']].map(([k, n, ic]) => '<button type="button" class="wb" data-a="snd" data-v="' + k + '" aria-pressed="' + ((curSound || '') === k) + '">' + I(ic) + n + '</button>').join('') + '</div>' +
          (() => { const T = w.trees || {}, L = w.log || {}, wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { m: L[ymd(d)] || 0, l: 'حنثرخجس'[d.getDay()], t: i === 6 }; }), mx = Math.max(60, ...wk.map(x => x.m)), tot = wk.reduce((s, x) => s + x.m, 0), nt = T[today()] || 0;
            return '<div class="fc-forest"><div><small>غابتك اليوم</small><span>' + (nt ? I('tree').repeat(Math.min(nt, 8)) + (nt > 8 ? ' +' + (nt - 8) : '') : '<i>كل جلسة تكملها تزرع شجرة</i>') + '</span></div><b>' + (mins >= 60 ? Math.floor(mins / 60) + ' س ' + (mins % 60 ? mins % 60 + ' د' : '') : mins + ' د') + '</b></div>' +
              '<div class="fc-wk">' + wk.map(x => '<div class="' + (x.t ? 'now' : '') + '"><i style="--h:' + (x.m / mx * 100) + '%"></i><small>' + x.l + '</small></div>').join('') + '</div>' +
              '<div class="w-sub">هالأسبوع ' + (tot >= 60 ? (tot / 60).toFixed(1) + ' ساعة' : tot + ' دقيقة') + ' تركيز · ' + (w.dead ? 'ذبلت آخر شجرة لأنك وقفت الجلسة' : 'لو وقفت الجلسة قبل لا تخلص تذبل الشجرة') + '</div>'; })() + '</div>'
      };
    },
    act: {
      start: w => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); wake(); } catch (e) { } w.dead = false; const total = (w.mode === 'focus' ? w.len : w.brk) * 60; w.end = Date.now() + (w.state === 'pause' ? w.left : total) * 1000; w.state = 'run'; },
      pause: w => { w.left = (w.end - Date.now()) / 1000; w.state = 'pause'; },
      reset: w => { if (w.state !== 'idle' && w.mode === 'focus') { const tot = w.len * 60, left = w.state === 'run' ? (w.end - Date.now()) / 1000 : w.left; if (left < tot * .9) { w.dead = true; MW.util.toast('ذبلت الشجرة… المرة الجاية كمّل للنهاية'); } } w.state = 'idle'; },
      swap: w => { w.mode = w.mode === 'focus' ? 'break' : 'focus'; w.state = 'idle'; },
      len: (w, el) => { w.len = +el.dataset.v; w.state = 'idle'; w.mode = 'focus'; },
      task: (w, el) => { w.task = el.value || null; },
      snd: (w, el) => { const k = el.dataset.v; if (!k || curSound === k) stopSound(); else playSound(k); }
    }
  });

  // ---------- الريلز الترفيهية ----------
  MW.register('reels', {
    cat: 'prod', name: 'الريلز الترفيهية', icon: 'photo', hue: 'var(--c-social)', hint: 'كم دقيقة ضيعت اليوم؟ مع حد يومي', title: 'الريلز الترفيهية',
    init: (w, ctx) => { },
    render: (w, ctx) => {
      const s = ctx.D.screen = ctx.D.screen || { day: '', used: 0, budget: 30 }; if (s.day !== today()) { s.day = today(); s.used = 0; }
      const over = s.budget && s.used > s.budget;
      return {
        meta: 'الحد ' + NUM(s.budget) + ' د',
        html: '<div class="w-sub">المسجل اليوم</div><div class="w-big"' + (over ? ' style="color:var(--bad,#ff7a7a)"' : '') + '>' + NUM(s.used) + '<small>دقيقة</small></div>' +
          bar(s.used, s.budget || 30, over ? 'var(--bad,#ff7a7a)' : null) +
          '<div class="w-sub">' + (!s.used ? 'ما سجلت شي اليوم الحد المقترح ' + NUM(s.budget) + ' دقيقة' : over ? 'تعديت حدك بـ' + NUM(s.used - s.budget) + ' دقيقة. يكفي اليوم' : 'باقي لك ' + NUM(s.budget - s.used) + ' دقيقة') + '</div>' +
          '<div class="w-row">' + [5, 10, 15, 30].map(m => '<button type="button" class="wb" data-a="add" data-v="' + m + '">+' + NUM(m) + '</button>').join('') + '<button type="button" class="wb" data-a="edit">' + I('edit') + 'تعديل</button></div>'
      };
    },
    act: {
      add: (w, el, ctx) => { const s = ctx.D.screen; s.used += +el.dataset.v; if (s.budget && s.used > s.budget) vibrate([80, 60, 80]); },
      edit: (w, el, ctx) => { const s = ctx.D.screen; const v = prompt('المسجل اليوم (دقائق):', s.used); if (v != null && !isNaN(+v)) s.used = Math.max(0, +v); const b = prompt('الحد اليومي (دقائق):', s.budget); if (b != null && !isNaN(+b)) s.budget = Math.max(0, +b); }
    }
  });

  // ---------- أهم 3 مهام ----------
  MW.register('top3', {
    cat: 'prod', name: 'أهم 3 مهام اليوم', icon: 'three', hue: BLUE, hint: 'بس ثلاث، عشان ما تتشتت', title: 'أهم 3 اليوم',
    init: w => { w.day = today(); w.items = [1, 2, 3].map(i => ({ id: 't' + i, t: '', done: false })); },
    render: w => {
      const xs = (w.items || []).filter(Boolean); // الأرقام ثابتة عشان جهازين ما يصيرون ست خانات
      if (w.day !== today()) { w.day = today(); xs.forEach((x, i) => { if (x.done) xs[i] = { id: x.id, t: '', done: false }; }); }
      while (xs.length > 3 && xs.some(x => !x.t)) xs.splice(xs.findIndex(x => !x.t), 1);
      for (let i = 1; xs.length < 3; i++) if (!xs.some(x => x.id === 't' + i)) xs.push({ id: 't' + i, t: '', done: false });
      w.items = xs;
      const n = w.items.filter(x => x.done && x.t).length;
      return {
        meta: NUM(n) + '/3',
        html: '<ol class="t3">' + w.items.map((x, i) => '<li class="' + (x.done ? 'done' : '') + '"><b>' + NUM(i + 1) + '</b><input class="w-in" data-a="t" data-on="input" data-i="' + i + '" value="' + esc(x.t) + '" placeholder="' + (['أهم شي اليوم…', 'الثاني…', 'والثالث…'][i] || '') + '"><button type="button" class="w-tick' + (x.done ? ' on' : '') + '" data-a="tog" data-i="' + i + '" aria-label="تم">' + I('check') + '</button></li>').join('') + '</ol>' +
          (n === 3 ? '<div class="w-sub" style="color:var(--wc)">يومك منجز</div>' : '')
      };
    },
    act: { t: (w, el) => { w.items[+el.dataset.i].t = el.value; return 'quiet'; }, tog: (w, el) => { const x = w.items[+el.dataset.i]; if (!x.t) return false; x.done = !x.done; if (x.done) vibrate(25); } }
  });

  // ---------- مصفوفة أيزنهاور ----------
  const Q = [['do', 'مهم وعاجل', 'سوّه الحين', 'var(--c-sport)'], ['plan', 'مهم ومو عاجل', 'خطط له', 'var(--mint)'], ['deleg', 'عاجل ومو مهم', 'فوّضه', 'var(--amber)'], ['drop', 'لا مهم ولا عاجل', 'اتركه', 'var(--ink-3)']];
  MW.register('matrix', {
    cat: 'prod', name: 'مصفوفة أيزنهاور', icon: 'grid4', hue: VIOLET, hint: 'رتب مهامك: مهم؟ عاجل؟', title: 'المهم والعاجل',
    init: w => { w.items = []; },
    render: w => ({
      meta: NUM((w.items || []).filter(x => !x.done).length),
      html: '<div class="mx">' + Q.map(([k, n, s, c]) => '<div class="mx-q" style="--qc:' + c + '"><div class="mx-h"><b>' + n + '</b><small>' + s + '</small></div><ul class="w-list">' + (w.items || []).filter(x => x.q === k).map(x => '<li class="' + (x.done ? 'done' : '') + '"><button type="button" class="w-tick' + (x.done ? ' on' : '') + '" data-a="tog" data-id="' + x.id + '">' + I('check') + '</button><span>' + esc(x.t) + '</span><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>').join('') + '</ul>' +
        '<form class="w-form" data-a="add" data-q="' + k + '"><input class="w-in" name="t" placeholder="+"></form></div>').join('') + '</div>'
    }),
    act: { tog: MW.listAct.tog, del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, q: f.dataset.q, done: false }); } }
  });

  // ---------- خطة الأسبوع ----------
  const DN = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  MW.register('weekplan', {
    cat: 'prod', name: 'خطة الأسبوع', icon: 'week', hue: CYAN, hint: 'لوحة: كل يوم ومهامه', title: 'خطة الأسبوع',
    init: w => { w.items = []; },
    render: w => {
      const now = new Date(), start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(now.getDate() - now.getDay());
      const daysL = [...Array(7)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
      const tk = ymd(now);
      return {
        meta: '',
        html: '<div class="wp">' + daysL.map(d => { const k = ymd(d), its = (w.items || []).filter(x => x.d === k); return '<div class="wp-d' + (k === tk ? ' now' : '') + '"><div class="wp-h">' + DN[d.getDay()] + '<span>' + NUM(d.getDate()) + '</span></div>' +
          its.map(x => '<div class="wp-r"><button type="button" class="wp-i' + (x.done ? ' done' : '') + '" data-a="tog" data-id="' + x.id + '">' + esc(x.t) + '</button><button type="button" class="w-x" data-a="del" data-id="' + x.id + '" aria-label="احذف ' + esc(x.t) + '">' + I('x') + '</button></div>').join('') +
          '<form data-a="add" data-d="' + k + '"><input class="wp-in" name="t" placeholder="+" aria-label="أضف لـ' + DN[d.getDay()] + '"></form></div>'; }).join('') + '</div>'
      };
    },
    act: { tog: MW.listAct.tog, del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, d: f.dataset.d, done: false }); } }
  });

  // ---------- أهداف السنة ----------
  MW.register('goals', {
    feeds: ['focus'],
    cat: 'prod', name: 'أهداف السنة', icon: 'flag', hue: 'var(--c-match)', hint: 'هدف برقم وتاريخ، ويقولك متقدم ولا متأخر', title: 'أهدافي',
    init: w => { w.items = []; },
    render: w => {
      const y = new Date().getFullYear(), now = Date.now(), y0 = new Date(y, 0, 1).getTime(), y1 = new Date(y + 1, 0, 1).getTime();
      const its = (w.items || []).map(x => {
        // الأهداف القديمة (نسبة بس) تصير هدف من 100
        const target = +x.target || 100, cur = x.target ? +x.cur || 0 : +x.p || 0, unit = x.unit || (x.target ? '' : '%');
        const s0 = x.start ? new Date(x.start + 'T00:00').getTime() : y0, s1 = x.by ? new Date(x.by + 'T23:59').getTime() : y1;
        const tp = Math.max(0, Math.min(1, (now - s0) / Math.max(1, s1 - s0))), pace = target * tp, p = Math.min(1, cur / target);
        const done = cur >= target, ahead = cur >= pace, need = !done && s1 > now ? (target - cur) / Math.max(1, (s1 - now) / 864e5 / 7) : 0;
        return Object.assign({}, x, { target, cur, unit, tp, p, done, ahead, need, daysLeft: Math.ceil((s1 - now) / 864e5) });
      });
      const fmt = n => Number.isInteger(n) ? n : n.toFixed(1);
      return {
        meta: its.length ? its.filter(x => x.done || x.ahead).length + '/' + its.length + ' على الخط' : '',
        html: '<div class="gl2">' + its.map(x => '<div class="gl2-i ' + (x.done ? 'done' : x.ahead ? 'ok' : 'late') + '">' +
          '<div class="w-row sp"><b>' + esc(x.t) + '</b><span class="gl2-st">' + (x.done ? I('trophy') + 'تم' : x.ahead ? 'على الخط' : 'متأخر') + '</span></div>' +
          '<div class="gl2-bar"><i style="width:' + (x.p * 100).toFixed(1) + '%"></i><em style="inset-inline-start:' + (x.tp * 100).toFixed(1) + '%" title="المفروض توصل هنا اليوم"></em></div>' +
          '<div class="w-row sp gl2-n"><span>' + fmt(x.cur) + ' / ' + fmt(x.target) + ' ' + esc(x.unit) + '</span><span>' + (x.done ? 'كفو' : x.daysLeft > 0 ? (x.need ? 'تحتاج ' + fmt(Math.round(x.need * 10) / 10) + ' ' + esc(x.unit) + ' بالأسبوع · ' : '') + 'باقي ' + MW.util.dn(x.daysLeft) : 'انتهى الوقت') + '</span></div>' + (x.spent ? '<div class="w-sub">ركزت عليه ' + (x.spent >= 60 ? fmt(Math.round(x.spent / 6) / 10) + ' ساعة' : x.spent + ' دقيقة') + '</div>' : '') +
          '<div class="w-row gl2-a"><button type="button" class="wb sm" data-a="inc" data-id="' + x.id + '" data-v="-1">−</button><button type="button" class="wb sm pri" data-a="inc" data-id="' + x.id + '" data-v="1">+1</button>' + (x.target >= 20 ? '<button type="button" class="wb sm" data-a="inc" data-id="' + x.id + '" data-v="' + Math.round(x.target / 10) + '">+' + Math.round(x.target / 10) + '</button>' : '') + '<button type="button" class="w-x" data-a="del" data-id="' + x.id + '" aria-label="احذف">' + I('x') + '</button></div></div>').join('') + '</div>' +
          '<form class="w-form w-stack" data-a="add"><label class="w-fl" style="flex-basis:100%">الهدف<input class="w-in" name="t" placeholder="أقرأ 24 كتاب، أنزل 8 كيلو، أوفر 10000…"></label><label class="w-fl">الرقم<input type="number" class="w-in" name="n" placeholder="24"></label><label class="w-fl">الوحدة<input class="w-in" name="u" placeholder="كتاب"></label><span class="w-fl">لين<span>' + MW.util.dateIn('name="by"', y + '-12-31', 'نهاية السنة') + '</span></span><button class="wb pri">أضف</button></form>'
      };
    },
    act: {
      del: MW.listAct.del,
      inc: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (!x) return false; if (!x.target) { x.target = 100; x.cur = +x.p || 0; x.unit = '%'; } const was = x.cur >= x.target; x.cur = Math.max(0, (+x.cur || 0) + +el.dataset.v); if (!was && x.cur >= x.target) { vibrate([40, 30, 80]); MW.util.toast('حققت «' + x.t + '»!'); } },
      add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; const m = t.match(/(\d+)/); (w.items = w.items || []).push({ id: uid(), t, target: +f.n.value || (m ? +m[1] : 100), cur: 0, unit: f.u.value.trim(), by: f.by.value || '', start: today() }); }
    }
  });

  MW.register('wins', {
    cat: 'prod', name: 'سجل الإنجازات', icon: 'trophy', hue: 'var(--amber)', hint: '«وش أنجزت اليوم؟» وتشوف أسبوعك', title: 'إنجازاتي',
    init: w => { w.items = []; },
    render: w => {
      const its = w.items || [], td = its.filter(x => x.d === today());
      const week = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = ymd(d); return its.filter(x => x.d === k).length; });
      const mx = Math.max(1, ...week);
      return {
        meta: 'هالأسبوع ' + NUM(week.reduce((a, b) => a + b, 0)),
        html: '<div class="wn-w">' + week.map((n, i) => '<i style="--h:' + (n / mx * 100) + '%" class="' + (i === 6 ? 'now' : '') + '" title="' + n + '"></i>').join('') + '</div>' +
          '<ul class="w-list">' + td.map(x => '<li><span>' + I('spark') + ' ' + esc(x.t) + '</span><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></li>').join('') + '</ul>' +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="وش أنجزت اليوم؟"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, d: today() }); vibrate(30); } }
  });

  // ---------- صندوق الأفكار ----------
  MW.register('ideas', {
    cat: 'prod', name: 'صندوق الأفكار', icon: 'bulb', hue: 'var(--c-match)', hint: 'اكتب الفكرة وارجع لها بعدين', title: 'أفكاري',
    init: w => { w.items = []; },
    render: w => ({
      meta: NUM((w.items || []).length),
      html: '<div class="ide">' + (w.items || []).slice().reverse().map(x => '<div class="ide-i' + (x.star ? ' star' : '') + '"><p>' + esc(x.t) + '</p><div class="w-row sp"><small>' + NUM(new Date(x.at).getDate()) + '/' + NUM(new Date(x.at).getMonth() + 1) + '</small><span><button type="button" class="w-x" style="opacity:1" data-a="star" data-id="' + x.id + '" aria-label="مهمة">' + I('spark') + '</button><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></span></div></div>').join('') + '</div>' +
        '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="فكرة جديدة…"><button class="wb ic">' + I('plus') + '</button></form>'
    }),
    act: { del: MW.listAct.del, star: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) x.star = !x.star; }, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, at: new Date().toISOString() }); } }
  });
})();
