/* ============ حفظ القرآن: السور والصفحات والمراجعة ============
   أرقام الآيات وبدايات صفحات مصحف المدينة من Quran.com (طابقناها صفحة صفحة). ما فيه نص آيات هنا.
   المحفوظ: w.su = { رقم السورة: إلى أي آية }  (دايماً من أول السورة)
   المراجعة: w.rv = { "السورة:الصفحة": "المرحلة|الموعد|آخر تقييم" }  كل مقطع = جزء السورة اللي في صفحة وحدة   */
(function (root) {
  'use strict';
  const NAMES = 'الفاتحة,البقرة,آل عمران,النساء,المائدة,الأنعام,الأعراف,الأنفال,التوبة,يونس,هود,يوسف,الرعد,إبراهيم,الحجر,النحل,الإسراء,الكهف,مريم,طه,الأنبياء,الحج,المؤمنون,النور,الفرقان,الشعراء,النمل,القصص,العنكبوت,الروم,لقمان,السجدة,الأحزاب,سبأ,فاطر,يس,الصافات,ص,الزمر,غافر,فصلت,الشورى,الزخرف,الدخان,الجاثية,الأحقاف,محمد,الفتح,الحجرات,ق,الذاريات,الطور,النجم,القمر,الرحمن,الواقعة,الحديد,المجادلة,الحشر,الممتحنة,الصف,الجمعة,المنافقون,التغابن,الطلاق,التحريم,الملك,القلم,الحاقة,المعارج,نوح,الجن,المزمل,المدثر,القيامة,الإنسان,المرسلات,النبأ,النازعات,عبس,التكوير,الانفطار,المطففين,الانشقاق,البروج,الطارق,الأعلى,الغاشية,الفجر,البلد,الشمس,الليل,الضحى,الشرح,التين,العلق,القدر,البينة,الزلزلة,العاديات,القارعة,التكاثر,العصر,الهمزة,الفيل,قريش,الماعون,الكوثر,الكافرون,النصر,المسد,الإخلاص,الفلق,الناس'.split(',');
  const V = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
  const J = [1,149,260,386,517,641,751,900,1042,1201,1328,1479,1649,1803,2030,2215,2484,2674,2876,3215,3386,3564,3733,4090,4265,4511,4706,5105,5242,5673];
  const PG = [1]; [7,5,11,8,5,8,11,9,4,8,7,7,5,5,8,4,7,7,7,8,7,4,8,10,6,7,5,5,4,6,6,8,5,4,5,6,3,4,8,3,4,4,3,5,5,5,7,1,4,9,6,7,7,8,8,7,9,9,7,6,8,9,8,7,6,11,8,8,5,4,8,8,7,6,8,6,6,5,3,5,4,3,7,4,7,7,8,6,9,5,7,5,3,7,4,8,8,6,7,6,7,7,8,8,5,3,3,4,4,4,6,8,5,5,4,5,7,7,6,6,6,7,6,8,5,5,7,8,10,9,8,9,8,7,9,5,8,9,4,7,9,8,6,7,6,5,4,5,6,8,11,11,8,7,6,8,6,10,6,8,6,8,9,16,10,7,6,6,6,4,4,7,8,9,8,11,8,8,9,8,7,5,7,9,8,6,6,7,7,6,5,5,4,7,7,7,7,4,7,7,7,6,7,5,6,5,7,6,8,6,5,8,9,11,8,9,8,10,9,9,8,7,7,9,9,8,8,9,9,10,7,9,11,9,10,10,8,8,7,6,9,11,6,9,8,9,8,8,5,8,5,10,6,8,6,5,8,6,9,9,10,15,16,20,19,20,15,8,12,8,8,12,10,8,7,8,6,9,8,8,10,7,10,10,11,11,9,8,9,11,10,8,11,11,5,7,7,11,8,8,13,9,14,13,11,14,13,13,13,12,19,15,25,14,13,12,11,11,15,12,10,10,14,11,9,13,15,9,9,11,11,5,10,8,7,8,8,9,9,8,6,17,10,15,17,15,15,15,14,10,10,7,4,5,7,10,5,3,5,9,9,12,11,12,12,10,19,20,21,23,28,25,23,24,23,21,13,9,13,9,11,8,13,12,10,8,8,7,7,8,7,9,11,7,7,10,8,9,7,8,7,7,11,11,10,9,8,9,9,10,11,8,9,6,11,9,10,6,9,7,8,5,8,7,4,8,11,7,7,8,9,8,9,9,8,7,12,8,6,13,15,13,14,16,13,24,27,25,26,24,27,29,16,10,16,19,22,10,5,11,10,9,7,9,11,7,8,9,9,8,7,9,9,8,11,8,11,9,9,9,8,8,10,5,7,9,13,7,12,12,11,14,13,13,16,18,21,20,13,9,10,10,9,6,8,7,11,8,10,9,9,6,8,5,5,7,7,15,20,16,24,21,23,17,18,26,18,24,21,22,22,24,27,27,34,26,23,8,7,6,5,6,5,10,4,6,7,8,5,6,7,9,8,7,7,9,9,5,7,7,5,12,14,19,27,18,26,28,29,15,18,13,15,19,18,30,28,26,20,25,31,30,25,31,42,29,25,28,27,22,32,30,23,27,29,26,27,12,18,21,17,14,14].forEach(d => PG.push(PG[PG.length - 1] + d));
  const CUM = [0]; V.forEach(v => CUM.push(CUM[CUM.length - 1] + v));
  const TOTAL = CUM[114], abs = (s, a) => CUM[s - 1] + a;
  const find = (A, x) => { let lo = 0, hi = A.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (A[m] <= x) lo = m; else hi = m - 1; } return lo + 1; };
  const pageOf = (s, a) => find(PG, abs(s, a)), juzOf = (s, a) => find(J, abs(s, a));
  // مقاطع السورة: كل صفحة لحالها
  const memo = {};
  function parts(s) { if (memo[s]) return memo[s]; const out = []; for (let a = 1; a <= V[s - 1];) { const p = pageOf(s, a), end = Math.min(V[s - 1], (PG[p] || TOTAL + 1) - 1 - CUM[s - 1]); out.push({ s, p, from: a, to: end, k: s + ':' + p }); a = end + 1; } return out; }
  const pageLen = p => (PG[p] || TOTAL + 1) - PG[p - 1];

  // بعد كم يوم نراجع: قريبة في البداية ثم تتباعد، وأقصاها شهر
  const GAP = [1, 1, 2, 3, 5, 8, 14, 21, 30];
  const rd = w => (w.rv = w.rv || {}), get = v => { const a = String(v || '0|0|0').split('|').map(Number); return { i: a[0] || 0, due: a[1] || 0, q: a[2] || 0 }; };
  const count = w => Object.entries(w.su || {}).reduce((n, [s, a]) => n + Math.min(a, V[s - 1] || 0), 0);
  // كم صفحة حافظ
  const pages = w => { let n = 0; Object.entries(w.su || {}).forEach(([s, a]) => parts(+s).forEach(c => { if (c.from <= a) n += (Math.min(a, c.to) - c.from + 1) / pageLen(c.p); })); return Math.round(n * 10) / 10; };
  const juz = w => { const got = Array(30).fill(0); Object.entries(w.su || {}).forEach(([s, a]) => { const f = abs(+s, 1), t = abs(+s, Math.min(a, V[s - 1])); for (let j = 0; j < 30; j++) { const x = Math.max(f, J[j]), y = Math.min(t, (J[j + 1] || TOTAL + 1) - 1); if (y >= x) got[j] += y - x + 1; } }); return got.map((g, j) => g / ((J[j + 1] || TOTAL + 1) - J[j])); };

  const order = w => { const L = [...Array(114)].map((_, i) => i + 1); return w.dir === 'down' ? L : L.reverse(); };
  // المقطع الجديد: من وين وقف في سورته، ولو خلصها السورة اللي بعدها
  function fresh(w) {
    const su = w.su || {}, open = s => s && (su[s] || 0) < V[s - 1]; let s = open(w.cur) ? w.cur : 0;
    if (!s) { const L = order(w), i = w.cur ? L.indexOf(w.cur) + 1 : 0; s = L.slice(i).concat(L.slice(0, i)).find(open); } if (!s) return null;
    const from = (su[s] || 0) + 1, end = V[s - 1], c = parts(s).find(x => x.from <= from && x.to >= from), z = w.size || '5'; let to;
    if (z === 'p') to = c.to; else if (z === 'h') { const n = Math.max(1, Math.ceil(pageLen(c.p) / 2)); to = Math.min(c.to, from + n - 1); } else to = from + (+z || 5) - 1;
    if (end - to <= 1) to = end; return { s, from, to: Math.min(to, end), p: c.p };
  }
  // يثبّت المحفوظ إلى آية معينة. off = بعد كم يوم أول مراجعة
  function setTo(w, s, a, day, o) {
    o = o || {}; const su = w.su = w.su || {}, rv = rd(w), was = su[s] || 0; a = Math.max(0, Math.min(V[s - 1], a)); if (a) su[s] = a; else delete su[s];
    parts(s).forEach(c => { if (c.from > a) delete rv[c.k]; else if (Math.min(a, c.to) > Math.min(was, c.to) && a > was && (was < c.from || !o.known)) rv[c.k] = o.known ? [o.i || 5, day + (o.off ? o.off() : 1), 3].join('|') : [0, day + 1, 0].join('|'); });
  }
  const mine = w => { const out = []; Object.entries(w.su || {}).forEach(([s, a]) => parts(+s).forEach(c => { if (c.from <= a) out.push(Object.assign({}, c, { to: Math.min(a, c.to) }, { r: get(rd(w)[c.k]) })); })); return out; };
  // مراجعة اليوم: المتأخر أول، بحد صفحات اليوم، والصفحات المتتابعة من نفس السورة سطر واحد
  function due(w, day, done) {
    const cap = Math.max(1, +w.cap || 5), L = mine(w).filter(c => c.r.due <= day).sort((a, b) => a.r.due - b.r.due || a.r.i - b.r.i || abs(a.s, a.from) - abs(b.s, b.from)); let n = done || 0; const pick = [];
    for (const c of L) { const z = (c.to - c.from + 1) / pageLen(c.p); if (n > 0 && n + z > cap + .01) break; n += z; pick.push(c); }
    const out = []; pick.sort((a, b) => abs(a.s, a.from) - abs(b.s, b.from)).forEach(c => { const l = out[out.length - 1]; if (l && l.s === c.s && l.to + 1 === c.from && l.ks.length < 3) { l.to = c.to; l.ks.push(c.k); } else out.push({ s: c.s, from: c.from, to: c.to, p: c.p, ks: [c.k] }); });
    return { list: out, more: L.length - pick.length, total: L.length };
  }
  // 3 ثابت · 2 متردد · 1 ضعيف
  function rate(w, ks, q, day) { const rv = rd(w); ks.forEach(k => { const r = get(rv[k]), i = q === 3 ? Math.min(GAP.length - 1, r.i + 1) : q === 2 ? Math.max(0, r.i - 2) : 0; rv[k] = [i, day + (q === 3 ? GAP[i] : 1), q].join('|'); }); }
  const size = (w, ks) => ks.reduce((n, k) => { const [s, p] = k.split(':').map(Number), c = parts(s).find(x => x.p === p); return c ? n + (Math.min((w.su || {})[s] || 0, c.to) - c.from + 1) / pageLen(p) : n; }, 0);
  const norm = t => String(t).replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و').trim();
  const KEY = NAMES.map(norm), ALT = { 'ياسين': 36, 'عم': 78, 'تبارك': 67, 'الم نشرح': 94, 'الانشراح': 94, 'براءه': 9, 'الاسراء': 17, 'بني اسراييل': 17, 'قل هو الله احد': 112, 'الصمد': 112, 'المءومنون': 23, 'المومنون': 23, 'الدهر': 76, 'القتال': 47, 'حم السجده': 41, 'المومن': 40 };
  const surah = t => { const n = norm(t).replace(/^سوره\s+/, ''); const i = KEY.indexOf(n); if (i >= 0) return i + 1; if (ALT[n]) return ALT[n]; const j = KEY.indexOf('ال' + n); return j >= 0 && n.length > 2 ? j + 1 : 0; };
  const api = { NAMES, V, J, PG, TOTAL, abs, pageOf, juzOf, parts, pageLen, GAP, get, count, pages, juz, fresh, setTo, mine, due, rate, size, surah };
  root.Quran = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
