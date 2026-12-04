/* ============ بطاقات المذاكرة: نفس نظام Anki ============
   حساب بس، بدون رسم (عشان نقدر نختبره لحاله).
   - الجدولة: SM-2 بإعدادات Anki الافتراضية: خطوات 1 و10 دقايق، التخرج يوم، سهل 4 أيام،
     السهولة 250%، صعب ×1.2، سهل ×1.3، والبطاقة اللي تغلط فيها 8 مرات تتوقف.
   - اليوم يبدأ 4 الفجر زي Anki.
   - الاستيراد: CSV وTSV وملفات Anki النصية (‎#separator و#html و#tags column …).
   حالة البطاقة نص واحد (c.s) عشان المزامنة ما تخلط نصها من جهازين:
     النوع|الموعد|الفاصل|السهولة|المرات|الأخطاء|الخطوات الباقية
     النوع: 1 تتعلمها · 2 مراجعة · 3 ترجع تتعلمها — وبدون حالة = جديدة
     الموعد: رقم اليوم للمراجعة، أو الدقيقة للتعلم                                        */
(function (root) {
  'use strict';
  const OPT = { steps: [1, 10], relearn: [10], grad: 1, easyIv: 4, ease: 2.5, hard: 1.2, bonus: 1.3, max: 36500, leech: 8, perNew: 20, perRev: 200, ahead: 20 };
  const MIN = 6e4, DAY = 864e5;
  const dayNo = now => { const d = new Date(+now - 4 * 36e5); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
  const minNo = now => Math.floor(+now / MIN);
  // آخر دقيقة في يوم المذاكرة (4 الفجر الجاي)
  const cutoff = now => { const d = new Date(+now - 4 * 36e5); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1); return minNo(+d + 4 * 36e5); };

  const read = c => { if (!c.s) return { q: 0, du: 0, iv: 0, ea: OPT.ease, rp: 0, lp: 0, st: 0 }; const a = String(c.s).split('|').map(Number); return { q: a[0] || 0, du: a[1] || 0, iv: a[2] || 0, ea: a[3] || OPT.ease, rp: a[4] || 0, lp: a[5] || 0, st: a[6] || 0 }; };
  const write = s => [s.q, s.du, s.iv, Math.round(s.ea * 100) / 100, s.rp, s.lp, s.st].join('|');

  // عشوائية ثابتة للبطاقة: الرقم اللي على الزر هو نفسه اللي ينحفظ
  const rnd = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  function fuzz(iv, min, seed, max) {
    iv = Math.max(min, Math.min(max, iv)); if (iv < 2.5) return Math.max(min, Math.round(iv));
    let d = 1; [[2.5, 7, .15], [7, 20, .1], [20, Infinity, .05]].forEach(([a, b, f]) => { d += f * Math.max(0, Math.min(iv, b) - a); });
    const lo = Math.max(min, Math.max(2, Math.round(iv - d))), hi = Math.max(lo, Math.min(max, Math.round(iv + d)));
    return Math.floor(lo + seed * (hi - lo + 1));
  }

  // وش يصير لو ضغط كل زر: 1 أعد · 2 صعب · 3 جيد · 4 سهل
  function preview(c, now, o) {
    o = Object.assign({}, OPT, o); const s = read(c), T = dayNo(now), M = minNo(now), seed = rnd(c.id + ':' + s.rp), out = {};
    const learn = (q, m, st, x) => Object.assign({}, s, { q, du: M + Math.max(1, Math.round(m)), st, rp: s.rp + 1 }, x, { wait: m });
    const review = (iv, x) => Object.assign({}, s, { q: 2, du: T + iv, iv, st: 0, rp: s.rp + 1 }, x, { days: iv });
    if (s.q === 2) {
      const late = Math.max(0, T - s.du), iv = Math.max(1, s.iv);
      const h = fuzz(iv * o.hard, iv + 1, seed, o.max), g = fuzz((iv + late / 2) * s.ea, h + 1, seed, o.max), e = fuzz((iv + late) * s.ea * o.bonus, g + 1, seed, o.max);
      const lp = s.lp + 1, ea = Math.max(1.3, s.ea - .2);
      out[1] = learn(3, o.relearn[0], o.relearn.length, { iv: 1, ea, lp });
      if (lp >= o.leech && (lp - o.leech) % Math.ceil(o.leech / 2) === 0) out[1].leech = true;
      out[2] = review(h, { ea: Math.max(1.3, s.ea - .15) }); out[3] = review(g); out[4] = review(e, { ea: s.ea + .15 });
      return out;
    }
    const re = s.q === 3, q = re ? 3 : 1, L = re ? o.relearn : o.steps, left = s.q === 0 ? L.length : Math.max(1, Math.min(L.length, s.st)), i = L.length - left;
    out[1] = learn(q, L[0], L.length);
    out[2] = learn(q, i === 0 ? (L.length > 1 ? (L[0] + L[1]) / 2 : L[0] * 1.5) : L[i], left);
    if (left > 1) out[3] = learn(q, L[i + 1], left - 1); else out[3] = review(re ? Math.max(1, s.iv) : o.grad, re ? {} : { ea: o.ease });
    out[4] = re ? review(Math.max(1, s.iv) + 1) : review(fuzz(o.easyIv, o.grad + 1, seed, o.max), { ea: o.ease });
    return out;
  }
  function answer(c, g, now, o) {
    const was = read(c), r = preview(c, now, o)[g]; c.s = write(r); if (r.leech) c.x = 1;
    return { was: was.q, leech: !!r.leech };
  }
  const label = r => {
    if (r.days == null) { const m = r.wait; return m < 60 ? (m < 1.5 ? 'دقيقة' : Math.round(m) + (Math.round(m) <= 10 ? ' دقايق' : ' دقيقة')) : Math.round(m / 60) + ' ساعة'; }
    const d = r.days; if (d === 1) return 'يوم'; if (d === 2) return 'يومين'; if (d < 30) return d + (d <= 10 ? ' أيام' : ' يوم');
    const k = n => String(Math.round(n * 10) / 10); return d < 365 ? (k(d / 30) === '1' ? 'شهر' : k(d / 30) === '2' ? 'شهرين' : k(d / 30) + ' شهر') : k(d / 365) === '1' ? 'سنة' : k(d / 365) === '2' ? 'سنتين' : k(d / 365) + ' سنة';
  };

  // عدّاد اليوم: كم جديدة (n) وكم مراجعة (r) سواها من كل مجموعة. المفتاح «اليوم:المجموعة» عشان جهازين ينجمعون صح
  function today(w, now) {
    const T = dayNo(now), D = w.day || {};
    return { d: T, get: (k, id) => (D[k] || {})[T + ':' + id] || 0, add: (k, id, v) => { const x = w.day = w.day || {}, o = x[k] = x[k] || {}; for (const z of Object.keys(o)) if (!z.startsWith(T + ':')) delete o[z]; o[T + ':' + id] = (o[T + ':' + id] || 0) + v; } };
  }
  // أعداد المجموعة الحين (زي شاشة Anki): جديد · تتعلمها · مراجعة
  function due(w, deck, now) {
    const T = dayNo(now), M = minNo(now), end = cutoff(now), d = today(w, now), o = { nw: [], lr: [], rv: [] };
    (w.cards || []).forEach(c => { if (c.x || c.d !== deck.id) return; if (!c.s) return o.nw.push(c); const s = read(c); if (s.q === 2) { if (s.du <= T) o.rv.push([s.du, rnd(c.id + T), c]); } else if (s.du < end) o.lr.push([s.du, 0, c]); });
    const by = (a, b) => a[0] - b[0] || a[1] - b[1], pr = deck.r != null ? deck.r : OPT.perRev, pn = deck.n != null ? deck.n : OPT.perNew, rl = Math.max(0, pr - d.get('r', deck.id));
    o.rv = o.rv.sort(by).map(x => x[2]).slice(0, rl); o.lr = o.lr.sort(by).map(x => x[2]);
    o.nw = o.nw.slice(0, Math.max(0, Math.min(pn - d.get('n', deck.id), rl - o.rv.length)));
    o.total = o.nw.length + o.lr.length + o.rv.length; o.M = M; return o;
  }
  // البطاقة الجاية: اللي حان وقت تعلمها، ثم المراجعة والجديد مخلوطين، ثم اللي باقي لها أقل من 20 دقيقة
  function next(w, deck, now) {
    const o = due(w, deck, now), d = today(w, now), at = c => read(c).du; if (o.lr[0] && at(o.lr[0]) <= o.M) return { c: o.lr[0], o };
    const nd = Math.max(0, d.get('n', deck.id)), rd = d.get('r', deck.id), nT = nd + o.nw.length, rT = rd + o.rv.length;
    if (o.nw.length || o.rv.length) return { c: !o.rv.length || (o.nw.length && (nd + 1) / (nT + 1) <= (rd + 1) / (rT + 1)) ? o.nw[0] : o.rv[0], o };
    if (o.lr[0] && at(o.lr[0]) - o.M <= OPT.ahead) return { c: o.lr[0], o };
    return { c: null, wait: o.lr[0] ? at(o.lr[0]) - o.M : 0, o };
  }
  // يسجل الإجابة في العدّاد والسجل
  function grade(w, deck, c, g, now) {
    const d = today(w, now), r = answer(c, g, now); if (r.was === 0) d.add('n', deck.id, 1); if (r.was === 2) d.add('r', deck.id, 1);
    const L = w.log = w.log || {}, k = d.d, a = String(L[k] || '0|0|0').split('|').map(Number); a[0]++; if (r.was === 2) { a[1]++; if (g > 1) a[2]++; } L[k] = a.join('|');
    for (const x of Object.keys(L)) if (+x < k - 370) delete L[x];
    return r;
  }

  // ---------- الاستيراد ----------
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rarr: '→', larr: '←', times: '×', deg: '°', middot: '·', laquo: '«', raquo: '»', lrm: '', rlm: '', zwnj: '‌' };
  const unent = t => t.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, d, h, n) => { if (n) return ENT[n.toLowerCase()] != null ? ENT[n.toLowerCase()] : m; const k = d ? +d : parseInt(h, 16); return k > 0 && k < 0x110000 ? String.fromCodePoint(k) : ''; });
  // نص البطاقة: نرمي وسوم الصفحات ونخلي السطور. الصور والصوت ما تجي مع الملف النصي
  function plain(t, html) {
    t = String(t == null ? '' : t); let media = 0; t = t.replace(/\[sound:[^\]]*\]/gi, () => { media++; return ' '; });
    if (html) t = unent(t.replace(/\r?\n/g, ' ').replace(/<(?:style|script)[\s\S]*?<\/(?:style|script)>/gi, '').replace(/<img[^>]*>/gi, () => { media++; return ' '; }).replace(/<li[^>]*>/gi, '\n• ').replace(/<(?:br|hr)\s*\/?>|<\/(?:div|p|tr|h\d|ul|ol)>|<(?:div|p|ul|ol)(?:\s[^>]*)?>/gi, '\n').replace(/<\/?[a-z][^>]*>/gi, ''));
    return { t: t.replace(/[ \t ]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000), media };
  }
  function table(txt, sep) {
    const out = []; let row = [], cur = '', q = false, was = false; const cell = () => { row.push(cur); cur = ''; was = false; }, end = () => { cell(); if (row.some(x => x.trim())) out.push(row); row = []; };
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"' && !cur.trim() && !was) { q = was = true; cur = ''; } else if (c === sep) cell(); else if (c === '\n') end(); else if (c !== '\r') cur += c;
    }
    if (cur || row.length) end(); return out;
  }
  const SEPS = { tab: '\t', comma: ',', semicolon: ';', pipe: '|', colon: ':', space: ' ' };
  const FRONT = /^(?:front|question|q|term|word|prompt|الوجه|وجه|السؤال|سؤال|س|الكلمه|الكلمة|كلمة|كلمه|المصطلح|مصطلح)$/i, BACK = /^(?:back|answer|a|definition|meaning|translation|الظهر|ظهر|الجواب|جواب|الاجابه|الإجابة|اجابة|إجابة|ج|المعنى|معنى|الترجمة|ترجمة|التعريف|تعريف)$/i, TAGH = /^(?:tags?|الوسوم|وسوم|وسم)$/i, DECKH = /^(?:deck|المجموعة|مجموعة|القسم|الباب)$/i;
  function parse(txt, force) {
    txt = String(txt || '').replace(/^﻿/, ''); const H = {}; let anki = false;
    for (let m; (m = /^#([a-z ]+):([^\n]*)(?:\n|$)/i.exec(txt));) { H[m[1].trim().toLowerCase()] = m[2].replace(/\r$/, ''); txt = txt.slice(m[0].length); anki = true; }
    let sep = force || (H.separator != null ? SEPS[H.separator.trim().toLowerCase()] || H.separator.trim()[0] || '\t' : '');
    if (!sep) { // الفاصل اللي يعطي نفس عدد الخانات في أكثر السطور
      const best = ['\t', ';', ',', '|', '،', ' - ', ' = ', ':'].map(s => { const T = s.length > 1 ? txt.split(/\r?\n/).filter(x => x.trim()).slice(0, 60).map(l => l.split(s)) : table(txt.slice(0, 20000), s).slice(0, 60), cnt = {}; T.forEach(r => { if (r.length > 1) cnt[r.length] = (cnt[r.length] || 0) + 1; }); const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; return { s, k: top ? top[1] / T.length : 0, n: top ? +top[0] : 0 }; });
      const ok = best.filter(b => b.k >= .7); sep = (ok[0] || best.sort((a, b) => b.k - a.k)[0] || { s: '\t' }).s;
    }
    let rows = (sep.length > 1 ? txt.split(/\r?\n/).filter(x => x.trim()).map(l => { const i = l.indexOf(sep); return i < 0 ? [l] : [l.slice(0, i), l.slice(i + sep.length)]; }) : table(txt, sep)).filter(r => !/^\s*#/.test(r[0]) || r.length > 1);
    const html = H.html != null ? /true/i.test(H.html) : rows.slice(0, 300).some(r => r.some(x => /<(?:br|div|b|i|u|p|span|img|ul|li|font)\b[^>]*>|&(?:nbsp|amp|lt|gt|quot);/i.test(x)));
    const col = k => (H[k] ? +H[k] - 1 : -1), map = { f: -1, b: -1, tags: col('tags column'), deck: col('deck column') }, skip = [map.tags, map.deck, col('guid column'), col('notetype column')];
    let names = H.columns != null ? table(H.columns, sep.length > 1 ? '\t' : sep)[0] : null, head = false;
    if (!names && rows[0] && rows.length > 1) { const a = rows[0].map(x => x.trim()); if (a.some(x => FRONT.test(x)) && (a.some(x => BACK.test(x)) || a.length > 1)) { names = a; head = true; rows = rows.slice(1); } }
    const cols = rows.slice(0, 500).reduce((m, r) => Math.max(m, r.length), 0);
    if (names) names.forEach((x, i) => { x = String(x).trim(); if (map.f < 0 && FRONT.test(x)) map.f = i; else if (map.b < 0 && BACK.test(x)) map.b = i; else if (map.tags < 0 && TAGH.test(x)) { map.tags = i; skip.push(i); } else if (map.deck < 0 && DECKH.test(x)) { map.deck = i; skip.push(i); } });
    const free = [...Array(cols).keys()].filter(i => !skip.includes(i)); if (map.f < 0) map.f = free.find(i => i !== map.b); if (map.b < 0) { const z = free.find(i => i !== map.f); map.b = z == null ? -1 : z; }
    return { anki, sep, html, rows, cols, head, names, map, deck: H.deck || '' };
  }
  const CLZ = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;
  const clozes = t => [...new Set([...String(t).matchAll(CLZ)].map(m => +m[1]))].sort((a, b) => a - b);
  // سطور الملف → بطاقات. «املأ الفراغ» {{c1::…}} كل رقم بطاقة لحاله
  function build(p, o) {
    o = o || {}; const m = Object.assign({}, p.map, o.map), out = []; let media = 0, empty = 0;
    p.rows.forEach(r => {
      const F = plain(r[m.f], p.html), B = m.b >= 0 ? plain(r[m.b], p.html) : { t: '', media: 0 }, deck = m.deck >= 0 ? String(r[m.deck] || '').trim() : '', cz = clozes(F.t); media += F.media + B.media;
      if (cz.length) return cz.forEach(z => out.push({ f: F.t, b: B.t, z, deck }));
      if (!F.t || !B.t) { empty++; return; }
      out.push({ f: F.t, b: B.t, deck }); if (o.both) out.push({ f: B.t, b: F.t, deck });
    });
    return { cards: out, media, empty };
  }
  // وش يبان في وجه البطاقة وظهرها (نصوص، مو HTML)
  function faces(c) {
    if (!c.z) return { q: [[c.f]], a: [[c.b]] }; const q = [], a = []; let i = 0;
    for (const m of String(c.f).matchAll(CLZ)) { const pre = c.f.slice(i, m.index); if (pre) { q.push([pre]); a.push([pre]); } if (+m[1] === c.z) { q.push(['[' + (m[3] || '…') + ']', 1]); a.push([m[2], 1]); } else { q.push([m[2]]); a.push([m[2]]); } i = m.index + m[0].length; }
    const end = c.f.slice(i); if (end) { q.push([end]); a.push([end]); } return { q, a, extra: c.b, cloze: true };
  }
  const key = c => String(c.f).toLowerCase().replace(/[ً-ْـ]/g, '').replace(/\s+/g, ' ').trim() + '#' + (c.z || 0);
  // هل الملف بطاقات؟ (عشان لو رفعه للمساعد)
  function looks(txt) { const p = parse(txt); if (p.anki) return true; const n = p.names; return !!(n && n.some(x => FRONT.test(String(x).trim())) && n.some(x => BACK.test(String(x).trim())) && p.rows.length); }
  const q = t => /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  const toCSV = cards => { const seen = new Set(); return 'front,back\n' + cards.filter(c => { if (!c.z) return true; if (seen.has(c.f)) return false; seen.add(c.f); return true; }).map(c => q(c.f) + ',' + q(c.b)).join('\n'); };

  const api = { OPT, dayNo, read, write, preview, answer, label, today, due, next, grade, parse, build, faces, key, looks, plain, toCSV, clozes };
  root.Cards = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
