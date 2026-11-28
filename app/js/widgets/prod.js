/* ============ أقسام الإنتاجية ============ */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate, days, bar } = MW.util;
  const I = window.MWI;
  const VIOLET = 'var(--violet)', CYAN = 'var(--cyan)', BLUE = 'var(--blue)';
  const mmss = s => { s = Math.max(0, Math.round(s)); return NUM(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')); };

  // ---------- أصوات التركيز (تتولد في المتصفح) ----------
  let actx = null, src = null, gain = null, curSound = null;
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
    const b = noise(kind); src = actx.createBufferSource(); src.buffer = b; src.loop = true;
    gain = actx.createGain(); gain.gain.value = 0;
    let node = src;
    const f = actx.createBiquadFilter(); f.type = kind === 'waves' ? 'lowpass' : kind === 'cafe' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'waves' ? 600 : kind === 'cafe' ? 900 : 400; node.connect(f); node = f;
    if (kind === 'waves') { const lfo = actx.createOscillator(), lg = actx.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.35; lfo.connect(lg); lg.connect(gain.gain); lfo.start(); }
    node.connect(gain); gain.connect(actx.destination); src.start();
    gain.gain.linearRampToValueAtTime(kind === 'waves' ? 0.4 : 0.32, actx.currentTime + 1.2);
    curSound = kind;
  }
  function stopSound() { try { if (src) src.stop(); } catch (e) { } src = null; curSound = null; }
  function chime() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); [880, 1320].forEach((fq, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = fq; o.connect(g); g.connect(actx.destination); const t = actx.currentTime + i * .25; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2); o.start(t); o.stop(t + 1.3); }); } catch (e) { } }

  // ---------- مؤقت التركيز ----------
  MW.register('focus', {
    cat: 'prod', name: 'مؤقت التركيز', icon: 'timer', hue: 'var(--mint)', hint: 'جلسات تركيز تربطها بمهمة، مع أصوات خلفية', title: 'مؤقت التركيز',
    init: w => { w.len = 25; w.brk = 5; w.state = 'idle'; w.mode = 'focus'; w.log = {}; },
    tick: 1,
    render: (w, ctx) => {
      const D = ctx.D, tasks = (D.tasks || []).filter(t => !t.done);
      const total = (w.mode === 'focus' ? w.len : w.brk) * 60;
      let left = total;
      if (w.state === 'run') left = (w.end - Date.now()) / 1000;
      else if (w.state === 'pause') left = w.left;
      if (w.state === 'run' && left <= 0) {
        if (w.mode === 'focus') { w.log = w.log || {}; w.log[today()] = (w.log[today()] || 0) + w.len; const t = (D.tasks || []).find(x => x.id === w.task); if (t) t.spent = (t.spent || 0) + w.len; }
        chime(); vibrate([200, 100, 200]); MW.util.toast(w.mode === 'focus' ? 'خلصت جلسة التركيز 👏 خذ استراحة' : 'خلصت الاستراحة، يلا نكمل');
        w.mode = w.mode === 'focus' ? 'break' : 'focus'; w.state = 'idle'; left = (w.mode === 'focus' ? w.len : w.brk) * 60; ctx.save();
      }
      const p = Math.max(0, Math.min(1, 1 - left / total)), mins = (w.log || {})[today()] || 0;
      const R = 54, C = 2 * Math.PI * R;
      return {
        meta: (w.mode === 'focus' ? 'تركيز ' : 'استراحة ') + NUM(w.mode === 'focus' ? w.len : w.brk),
        html: '<div class="fc' + (w.mode === 'break' ? ' brk' : '') + '"><div class="fc-dial"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="' + R + '" class="fc-bg"/><circle cx="60" cy="60" r="' + R + '" class="fc-fg" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - p)).toFixed(1) + '"/></svg><b>' + mmss(left) + '</b></div>' +
          '<select class="w-in" data-a="task"><option value="">دون ربط بمهمة</option>' + tasks.map(t => '<option value="' + t.id + '"' + (t.id === w.task ? ' selected' : '') + '>' + esc(t.title) + (t.spent ? ' · ' + NUM(t.spent) + ' د' : '') + '</option>').join('') + '</select>' +
          '<div class="w-row sp"><div class="w-row">' + (w.state === 'run' ? '<button type="button" class="wb pri" data-a="pause">' + I('pause') + 'إيقاف</button>' : '<button type="button" class="wb pri" data-a="start">' + I('play') + (w.state === 'pause' ? 'كمّل' : 'ابدأ') + '</button>') +
          '<button type="button" class="wb ic" data-a="reset" aria-label="من جديد">' + I('reset') + '</button><button type="button" class="wb ic" data-a="swap" aria-label="بدّل تركيز/استراحة">' + I('repeat') + '</button></div>' +
          '<div class="w-seg">' + [25, 45, 60].map(m => '<button type="button" data-a="len" data-v="' + m + '" class="' + (w.len === m ? 'on' : '') + '">' + NUM(m) + '</button>').join('') + '</div></div>' +
          '<div class="w-row fc-snd">' + [['', 'بدون', 'x'], ['rain', 'مطر', 'rain'], ['waves', 'موج', 'wave'], ['cafe', 'مقهى', 'cup'], ['brown', 'هدوء', 'leaf']].map(([k, n, ic]) => '<button type="button" class="wb" data-a="snd" data-v="' + k + '" aria-pressed="' + ((curSound || '') === k) + '">' + I(ic) + n + '</button>').join('') + '</div>' +
          '<div class="w-sub">ركزت اليوم ' + NUM(mins) + ' دقيقة · مدة الجلسة تنضاف لوقت المهمة المرتبطة</div></div>'
      };
    },
    act: {
      start: w => { const total = (w.mode === 'focus' ? w.len : w.brk) * 60; w.end = Date.now() + (w.state === 'pause' ? w.left : total) * 1000; w.state = 'run'; },
      pause: w => { w.left = (w.end - Date.now()) / 1000; w.state = 'pause'; },
      reset: w => { w.state = 'idle'; },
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
          '<div class="w-sub">' + (!s.used ? 'ما سجلت شي اليوم 👌 الحد المقترح ' + NUM(s.budget) + ' دقيقة' : over ? 'تعديت حدك بـ' + NUM(s.used - s.budget) + ' دقيقة. يكفي اليوم 😅' : 'باقي لك ' + NUM(s.budget - s.used) + ' دقيقة') + '</div>' +
          '<div class="w-row">' + [5, 10, 15, 30].map(m => '<button type="button" class="wb" data-a="add" data-v="' + m + '">+' + NUM(m) + '</button>').join('') + '<button type="button" class="wb" data-a="edit">' + I('edit') + 'تعديل</button></div>'
      };
    },
    act: {
      add: (w, el, ctx) => { const s = ctx.D.screen; s.used += +el.dataset.v; if (s.budget && s.used > s.budget) vibrate([80, 60, 80]); },
      edit: (w, el, ctx) => { const s = ctx.D.screen; const v = prompt('المسجل اليوم (دقائق):', s.used); if (v != null && !isNaN(+v)) s.used = Math.max(0, +v); const b = prompt('الحد اليومي (دقائق):', s.budget); if (b != null && !isNaN(+b)) s.budget = Math.max(0, +b); }
    }
  });

  // ---------- أهم ٣ مهام ----------
  MW.register('top3', {
    cat: 'prod', name: 'أهم ٣ مهام اليوم', icon: 'three', hue: BLUE, hint: 'بس ثلاث، عشان ما تتشتت', title: 'أهم ٣ اليوم',
    init: w => { w.day = today(); w.items = ['', '', ''].map(() => ({ id: uid(), t: '', done: false })); },
    render: w => {
      if (w.day !== today()) { w.day = today(); w.items = w.items.map(x => x.done ? { id: uid(), t: '', done: false } : x); }
      const n = w.items.filter(x => x.done && x.t).length;
      return {
        meta: NUM(n) + '/٣',
        html: '<ol class="t3">' + w.items.map((x, i) => '<li class="' + (x.done ? 'done' : '') + '"><b>' + NUM(i + 1) + '</b><input class="w-in" data-a="t" data-on="input" data-i="' + i + '" value="' + esc(x.t) + '" placeholder="' + ['أهم شي اليوم…', 'الثاني…', 'والثالث…'][i] + '"><button type="button" class="w-tick' + (x.done ? ' on' : '') + '" data-a="tog" data-i="' + i + '" aria-label="تم">' + I('check') + '</button></li>').join('') + '</ol>' +
          (n === 3 ? '<div class="w-sub" style="color:var(--wc)">يومك منجز 🎉</div>' : '')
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
          its.map(x => '<button type="button" class="wp-i' + (x.done ? ' done' : '') + '" data-a="tog" data-id="' + x.id + '">' + esc(x.t) + '</button>').join('') +
          '<form data-a="add" data-d="' + k + '"><input class="wp-in" name="t" placeholder="+" aria-label="أضف لـ' + DN[d.getDay()] + '"></form></div>'; }).join('') + '</div>'
      };
    },
    act: { tog: MW.listAct.tog, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, d: f.dataset.d, done: false }); } }
  });

  // ---------- أهداف السنة ----------
  MW.register('goals', {
    cat: 'prod', name: 'أهداف السنة', icon: 'flag', hue: 'var(--c-match)', hint: 'كل هدف بنسبة إنجاز', title: 'أهداف ' + NUM(new Date().getFullYear()),
    init: w => { w.items = []; },
    render: w => {
      const yp = Math.round((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / (365 * 864e3));
      return {
        meta: 'مضى ' + NUM(yp) + '٪ من السنة',
        html: '<div class="gl">' + (w.items || []).map(x => '<div class="gl-i"><div class="w-row sp"><span>' + esc(x.t) + '</span><span class="w-row"><b>' + NUM(x.p) + '٪</b><button type="button" class="w-x" data-a="del" data-id="' + x.id + '">' + I('x') + '</button></span></div>' +
          '<input type="range" min="0" max="100" step="5" value="' + x.p + '" class="gl-r" data-a="p" data-id="' + x.id + '" style="--p:' + x.p + '%" aria-label="' + esc(x.t) + '"></div>').join('') + '</div>' +
          '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="هدف جديد، مثلاً: أختم القرآن ٣ مرات"><button class="wb ic">' + I('plus') + '</button></form>'
      };
    },
    act: { del: MW.listAct.del, p: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) { x.p = +el.value; if (x.p === 100) vibrate([40, 30, 40]); } }, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).push({ id: uid(), t, p: 0 }); } }
  });

  // ---------- سجل الإنجازات ----------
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
