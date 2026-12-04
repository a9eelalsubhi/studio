/* ============ عين المساعد: يقرأ النص العربي والإنجليزي من الصور داخل الجهاز ============
   نماذج PaddleOCR الرسمية (PP-OCRv5، رخصة Apache-2.0، شوف engine/ocr/NOTICE.txt) تشتغل بـONNX Runtime.
   MadarOCR.create({ ort, canvas(w,h), det, rec, dict })  → { read(canvas, prog) }
   read → { rows: [{ text, y, h, conf, cells: [{ text, x, x0, x1, y, h, conf }] }], conf }
   كل الإحداثيات نسبة من عرض الصورة، بعد ما نعدل ميلانها.                                    */
(function (root) {
  'use strict';
  const AR = /[\u0600-\u06ff]/, med = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };

  function create(o) {
    const ort = o.ort, mk = o.canvas, DICT = o.dict.replace(/\n$/, '').split('\n').concat(' ');
    let det, rec;
    const ready = (async () => { const so = { executionProviders: o.ep || ['wasm'], graphOptimizationLevel: 'all' }; det = await ort.InferenceSession.create(o.det, so); rec = await ort.InferenceSession.create(o.rec, so); })();
    const ctx = c => c.getContext('2d', { willReadFrequently: true });

    // ---------- وين النص؟ ----------
    async function detect(cv, lim) {
      const k = Math.min(1.6, lim / Math.max(cv.width, cv.height)), w = Math.max(32, Math.round(cv.width * k / 32) * 32), h = Math.max(32, Math.round(cv.height * k / 32) * 32);
      const c = mk(w, h), x = ctx(c); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, w, h);
      const p = x.getImageData(0, 0, w, h).data, N = w * h, f = new Float32Array(3 * N), M = [.485, .456, .406], S = [.229, .224, .225];
      for (let i = 0; i < N; i++) for (let ch = 0; ch < 3; ch++) f[ch * N + i] = (p[i * 4 + 2 - ch] / 255 - M[ch]) / S[ch];
      const out = await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, h, w]) }), P = out[det.outputNames[0]].data;
      const seen = new Uint8Array(N), st = new Int32Array(N), res = [], kx = cv.width / w, ky = cv.height / h;
      for (let i = 0; i < N; i++) {
        if (seen[i] || P[i] < .3) continue;
        let n = 0, q = 0, sum = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0; st[q++] = i; seen[i] = 1;
        while (n < q) { const j = st[n++], X = j % w, Y = (j / w) | 0; sum += P[j]; sx += X; sy += Y; sxx += X * X; syy += Y * Y; sxy += X * Y; for (const t of [X ? j - 1 : -1, X < w - 1 ? j + 1 : -1, j - w, j + w]) if (t >= 0 && t < N && !seen[t] && P[t] >= .3) { seen[t] = 1; st[q++] = t; } }
        if (q < 12 || sum / q < .5) continue;
        // اتجاه السطر نفسه: كل سطر نقصه بميلانه، فالصورة المايلة تنقرأ مضبوط
        const cx = sx / q, cy = sy / q, a = Math.atan2(2 * (sxy / q - cx * cy), (sxx - syy) / q - cx * cx + cy * cy) / 2, ca = Math.cos(a), sa = Math.sin(a);
        let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
        for (let m = 0; m < q; m++) { const X = st[m] % w - cx, Y = ((st[m] / w) | 0) - cy, u = X * ca + Y * sa, v = Y * ca - X * sa; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
        let bw = u1 - u0 + 1, bh = v1 - v0 + 1; const d = bw * bh * 1.7 / (2 * (bw + bh)), mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
        let ang = a; const long = bw > bh * 2.2; if (!long && Math.abs(a) > .3) { ang = null; } // مربع صغير: ميلانه ما ينعرف منه
        res.push({ x: (cx + mu * ca - mv * sa + .5) * kx, y: (cy + mu * sa + mv * ca + .5) * ky, w: (bw + 2 * d) * kx, h: (bh + 2 * d) * ky, a: ang, long, th: bh + 2 * d, n: q });
      }
      return res;
    }
    function rotate(cv, a) {
      const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), W = Math.round(cv.width * c + cv.height * s), H = Math.round(cv.width * s + cv.height * c), r = mk(W, H), x = ctx(r);
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.translate(W / 2, H / 2); x.rotate(-a); x.drawImage(cv, -cv.width / 2, -cv.height / 2); return r;
    }

    // ---------- وش مكتوب؟ ----------
    // الناتج بترتيب العين من اليسار لليمين: نقلب العربي ونخلي الأرقام والإنجليزي زي ما هي
    function logical(s) {
      if (!AR.test(s)) return s;
      const out = []; let run = '';
      for (const ch of s) { if (/[a-zA-Z0-9:./%\-@_+,]/.test(ch) || (ch === ' ' && run && /[a-zA-Z]$/.test(run))) run += ch; else { if (run) out.push(run); run = ''; out.push(ch === '(' ? ')' : ch === ')' ? '(' : ch); } }
      if (run) out.push(run);
      return out.reverse().join('').replace(/([a-zA-Z]) (?=[\u0600-\u06ff])/g, '$1 ');
    }
    async function line(cv, b, deep) {
      const H = 48, W = Math.max(24, Math.min(2560, Math.ceil(b.w * H / b.h / 8) * 8)), WW = Math.max(320, W), c = mk(WW, H), x = ctx(c);
      x.fillStyle = '#7f7f7f'; x.fillRect(0, 0, WW, H); x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
      x.imageSmoothingQuality = 'high'; x.scale(W / b.w, H / b.h); x.translate(b.w / 2, b.h / 2); x.rotate(-(b.a || 0)); x.drawImage(cv, -b.x, -b.y); x.restore();
      const p = x.getImageData(0, 0, WW, H).data, N = WW * H, f = new Float32Array(3 * N);
      for (let i = 0; i < N; i++) for (let ch = 0; ch < 3; ch++) f[ch * N + i] = (p[i * 4 + 2 - ch] / 255 - .5) / .5;
      const out = await rec.run({ [rec.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, H, WW]) }), t = out[rec.outputNames[0]], T = t.dims[1], C = t.dims[2], D = t.data;
      let prev = 0, conf = 0, low = 1, n = 0; const em = [];
      for (let i = 0; i < T; i++) { let a = 0, v = -1; for (let j = 0; j < C; j++) { const z = D[i * C + j]; if (z > v) { v = z; a = j; } } if (a && a !== prev) { em.push([DICT[a] || '', (i + .5) / T * WW]); conf += v; n++; if (v < low) low = v; } prev = a; }
      // حبر ما طلع له حرف (غالباً رقم جنب كلام عربي): نقصه لحاله ونقرأه
      if (!deep && n && W > 60) {
        const ink = new Uint8Array(W); let mn = 255, mx = 0; for (let i = 0; i < N; i++) if (i % WW < W) { const g = p[i * 4 + 1]; if (g < mn) mn = g; if (g > mx) mx = g; }
        const hist = []; for (let X = 0; X < W; X++) { let a = 255, z = 0; for (let Y = 8; Y < H - 8; Y++) { const g = p[(Y * WW + X) * 4 + 1]; if (g < a) a = g; if (g > z) z = g; } ink[X] = z - a > (mx - mn) * .38 ? 1 : 0; }
        const pts = [-14].concat(em.filter(e => e[0] !== ' ').map(e => e[1]), [W + 14]);
        for (let i = 0; i < pts.length - 1; i++) {
          let l = pts[i] + 14, r = pts[i + 1] - 14; if (r - l < 12) continue; l = Math.max(0, l); r = Math.min(W, r);
          let a = -1, z = -1, c2 = 0; for (let X = Math.floor(l); X < r; X++) if (ink[X]) { if (a < 0) a = X; z = X; c2++; }
          if (c2 < 9 || z - a < 9) continue; a = Math.max(0, a - 7); z = Math.min(W, z + 7);
          const u = ((a + z) / 2 / W - .5) * b.w, g = b.a || 0, sub = await line(cv, { x: b.x + u * Math.cos(g), y: b.y + u * Math.sin(g), w: (z - a) / W * b.w, h: b.h, a: g }, true);
          if (sub.conf > .6 && /^[-0-9:.%/صم]{1,8}$/.test(sub.text)) { const near = em.some(e => /[0-9:./]/.test(e[0]) && e[0].length === 1 && e[1] > a - 26 && e[1] < z + 26); em.push([near && /^[0-9:./]+$/.test(sub.text) ? sub.text : ' ' + sub.text + ' ', (a + z) / 2]); }
        }
        em.sort((x, y) => x[1] - y[1]);
      }
      const s = em.map(e => e[0]).join('');
      const text = logical(s.replace(/[\u064b-\u0652\u0640]/g, '').replace(/ی/g, 'ي').replace(/[کڪ]/g, 'ك').replace(/ہ/g, 'ه').replace(/(^|[^٠-٩۰-۹])[٠۰](?![٠-٩۰-۹])/g, '$1·')).replace(/\s+/g, ' ').trim();
      return { text, conf: n ? conf / n : 0, low };
    }
    async function lines(cv, bs, prog, p0, p1, all) { const out = []; for (let i = 0; i < bs.length; i++) { const r = await line(cv, bs[i]); if (all || (r.text && r.conf > .45)) out.push(Object.assign({}, bs[i], r)); if (prog) prog(p0 + (p1 - p0) * (i + 1) / bs.length); } return out; }

    // ---------- نرتبها سطور وخانات ----------
    function join(bs) { // كلمات نفس السطر القريبة من بعض = سطر واحد
      bs = bs.slice().sort((a, b) => a.x - b.x); let hit = true;
      while (hit) {
        hit = false;
        for (let i = 0; i < bs.length && !hit; i++) for (let j = 0; j < bs.length && !hit; j++) {
          if (i === j) continue; const a = bs[i], b = bs[j], g = (b.x - b.w / 2) - (a.x + a.w / 2), h = Math.min(a.h, b.h);
          if (b.x <= a.x || g > h * .42 || g < -h * .9 || Math.max(a.h, b.h) > h * 1.7) continue;
          const an = a.long ? a.a || 0 : b.long ? b.a || 0 : 0, dy = (b.y - a.y) - Math.tan(an) * (b.x - a.x); if (Math.abs(dy) > h * .32) continue;
          const x0 = Math.min(a.x - a.w / 2, b.x - b.w / 2), x1 = Math.max(a.x + a.w / 2, b.x + b.w / 2), wa = a.w / (a.w + b.w);
          bs[i] = { x: (x0 + x1) / 2, y: a.y + (b.y - a.y) * (1 - wa), w: x1 - x0, h: Math.max(a.h, b.h) * 1.02, a: an, long: true }; bs.splice(j, 1); hit = true;
        }
      }
      return bs;
    }
    function layout(bs, W) {
      const sl = bs.filter(b => b.long && b.a != null), xm = W / 2;
      // ميلان باقي يختلف من فوق لتحت (منظور الكاميرا): نعدله بخط بسيط
      let A = 0, B = 0; if (sl.length > 3) { const n = sl.length, my = sl.reduce((s, b) => s + b.y, 0) / n, ma = sl.reduce((s, b) => s + Math.tan(b.a), 0) / n; let u = 0, v = 0; sl.forEach(b => { u += (b.y - my) * (Math.tan(b.a) - ma); v += (b.y - my) * (b.y - my); }); B = v ? u / v : 0; if (Math.abs(B) > .0002) B = Math.sign(B) * .0002; A = ma - B * my; }
      bs.forEach(b => { b.yy = b.y - (A + B * b.y) * (b.x - xm); });
      const rows = [];
      bs.slice().sort((a, b) => a.yy - b.yy).forEach(b => { const r = rows.find(r => Math.abs(r.y - b.yy) < Math.min(r.h, b.h) * .45); if (r) { r.its.push(b); r.y = r.its.reduce((s, i) => s + i.yy, 0) / r.its.length; r.h = Math.max(r.h, b.h); } else rows.push({ y: b.yy, h: b.h, its: [b] }); });
      return rows.sort((a, b) => a.y - b.y).map(r => {
        const rtl = r.its.some(i => AR.test(i.text)) || bs.filter(i => AR.test(i.text)).length > bs.length / 2, its = r.its.sort((a, b) => rtl ? b.x - a.x : a.x - b.x);
        const cells = its.map(i => ({ text: i.text, x: i.x / W, x0: (i.x - i.w / 2) / W, x1: (i.x + i.w / 2) / W, y: i.yy / W, h: i.h / W, conf: i.conf }));
        const row = { text: cells.map(c => c.text).join(' '), y: r.y / W, h: r.h / W, conf: Math.min.apply(null, cells.map(c => c.conf)) };
        row.cells = cells; return row;
      });
    }

    async function read(src, prog) {
      await ready; prog = prog || (() => { });
      let cv = src, bs = await detect(cv, 1280); prog(.12);
      if (!bs.length) return { rows: [], conf: 0 };
      // الصورة على جنبها؟
      const side = bs.filter(b => b.long && Math.abs(b.a) > .9), ok = bs.filter(b => b.long && Math.abs(b.a) < .7);
      if (side.length > ok.length * 1.5 && side.length > 2) {
        const test = async a => { const r = rotate(src, a), d = await detect(r, 1280), s = d.filter(b => b.long).sort((p, q) => q.w - p.w).slice(0, 6), L = await lines(r, s); return { r, d, c: L.reduce((z, l) => z + l.conf, 0) / Math.max(1, L.length) }; };
        const a = await test(Math.PI / 2), b = await test(-Math.PI / 2), t = a.c >= b.c ? a : b; cv = t.r; bs = t.d;
      }
      const tilt = med(bs.filter(b => b.long && b.a != null && Math.abs(b.a) < .8).map(b => b.a));
      if (Math.abs(tilt) > .012) { cv = rotate(cv, tilt); bs = await detect(cv, 1280); }
      // حجم الخط المناسب للنموذج: الكبير مرة يتقطع كلمات، والصغير مرة يضيع
      const th = med(bs.map(b => b.th)); let lim = 0;
      if (th > 46) lim = Math.max(480, 1280 * 34 / th); else if (th < 17 && Math.max(cv.width, cv.height) > 1400) lim = Math.min(2240, 1280 * 22 / th);
      if (lim) { const b2 = await detect(cv, lim); if (b2.length) bs = b2; }
      prog(.25);
      bs = join(bs);
      let L = await lines(cv, bs, p => prog(p), .25, .95, true);
      const avg = L.reduce((s, l) => s + (l.text ? l.conf : 0), 0) / Math.max(1, L.length);
      if (avg < .62 && L.length > 2) { // يمكن مقلوبة
        const r = rotate(cv, Math.PI), b2 = join(await detect(r, 1280)), L2 = await lines(r, b2), a2 = L2.reduce((s, l) => s + l.conf, 0) / Math.max(1, L2.length);
        if (a2 > avg + .08) { cv = r; L = L2; }
      }
      // مربع طويل فيه سطرين لاصقين؟ نقسمه ونقرأ كل سطر، ونعتمد التقسيم بس لو طلع أوضح
      const mh = med(L.filter(l => l.text).map(b => b.h));
      for (let i = L.length - 1; i >= 0; i--) {
        const b = L[i], k = Math.round(b.h / mh), a = b.a || 0; if (b.h < mh * 1.5 || k < 2 || k > 3) continue;
        const parts = await lines(cv, Array.from({ length: k }, (_, n) => { const v = ((n + .5) / k - .5) * b.h * .92; return { x: b.x - v * Math.sin(a), y: b.y + v * Math.cos(a), w: b.w, h: b.h / k * 1.08, a, long: b.long }; }));
        const pc = parts.reduce((s, p) => s + p.conf, 0) / k; if (parts.length === k && (pc > b.conf + (b.conf > .8 ? .06 : 0) || (pc > .85 && parts.every(p => p.text.length > 2)))) L.splice(i, 1, ...parts);
      }
      L = L.filter(l => l.text && l.conf > .45);
      const rows = layout(L, cv.width); prog(1);
      return { rows, conf: rows.reduce((s, r) => s + r.conf, 0) / Math.max(1, rows.length) };
    }
    return { read, ready };
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MadarOCR = api;
})(typeof window !== 'undefined' ? window : globalThis);
