/* ============ قراءة الملفات ============
   أي ملف → سطور وخلايا يفهمها engine/agent/understand.js. كله داخل الجهاز، الملف ما يطلع لأي مكان.
   صور وصفحات مصورة: engine/ocr (PaddleOCR)، وإذا ما اشتغل في الجهاز: Tesseract
   PDF: pdf.js · إكسل وبوربوينت: SheetJS · وورد: mammoth · CSV ونص وتقويم (.ics): مباشرة          */
(function () {
  'use strict';
  const CDN = 'https://cdn.jsdelivr.net/npm/', CF = 'https://cdnjs.cloudflare.com/ajax/libs/', ORT = CDN + 'onnxruntime-web@1.22.0/dist/', OCR = '../engine/ocr/';
  const LIBS = {
    ort: ORT + 'ort.wasm.min.js', ocr: OCR + 'ocr.js?v=26', tess: CDN + 'tesseract.js@5.1.1/dist/tesseract.min.js',
    pdf: CF + 'pdf.js/3.11.174/pdf.min.js', pdfw: CF + 'pdf.js/3.11.174/pdf.worker.min.js', xlsx: CF + 'xlsx/0.18.5/xlsx.full.min.js', docx: CF + 'mammoth/1.6.0/mammoth.browser.min.js'
  };
  const loaded = {}, pad = n => String(n).padStart(2, '0');
  const load = k => loaded[k] || (loaded[k] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = LIBS[k]; s.onload = res; s.onerror = () => { delete loaded[k]; s.remove(); rej(new Error('net')); }; document.head.appendChild(s); }));
  const nk = t => String(t == null ? '' : t).normalize('NFKC').replace(/\s+/g, ' ').trim();
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rowOf = cells => { const t = cells.map(c => c.text).filter(Boolean); return !t.length ? null : t.length > 1 ? { text: t.join(' '), cells } : { text: t[0], cells: cells.length > 1 ? cells : undefined }; };

  // ---------- نص عادي ----------
  const linesOf = txt => String(txt).split(/\r?\n/).map(t => {
    const parts = t.trim().split(/\t| {3,}| \| |\s*\|\s*/).map(nk), full = parts.filter(Boolean); if (!full.length || /^[\s|:\-+=_]+$/.test(t)) return null;
    return full.length > 1 ? { text: full.join(' '), cells: (/^\s*\|/.test(t) ? parts.slice(1, -1) : parts).map((text, x) => ({ text, x })) } : { text: full[0] };
  }).filter(Boolean);
  // إكسل العربي يحفظ CSV بترميز ويندوز القديم، فنعرف الترميز قبل ما نقرأ
  async function textOf(file) {
    const b = new Uint8Array(await file.arrayBuffer());
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/^﻿/, ''); } catch (e) { return new TextDecoder('windows-1256').decode(b); }
  }
  function csv(txt) {
    const head = txt.slice(0, 2000).replace(/"[^"]*"/g, ''), sep = [',', ';', '\t', '،'].map(s => [s, head.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const out = []; let row = [], cur = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"' && !cur.trim()) { q = true; cur = ''; } else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); out.push(row); row = []; cur = ''; } else if (c !== '\r') cur += c;
    }
    if (cur || row.length) { row.push(cur); out.push(row); }
    return out.map(r => rowOf(r.map((t, x) => ({ text: nk(t), x })))).filter(Boolean);
  }

  // ---------- وورد وصفحات الويب: الجداول تبقى جداول ----------
  function htmlRows(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html'), out = []; doc.querySelectorAll('script,style,noscript').forEach(n => n.remove());
    const txt = el => { const c = el.cloneNode(true); c.querySelectorAll('br,p,div,li').forEach(n => n.after(' ')); return nk(c.textContent); };
    const walk = el => {
      for (const n of el.children) {
        if (n.tagName === 'TABLE') {
          const hold = [];
          [...n.rows].forEach(tr => {
            const cells = []; let x = 0; const skip = () => { while (hold[x] > 0) { hold[x]--; cells.push({ text: '', x }); x++; } };
            [...tr.cells].forEach(td => { skip(); const cs = td.colSpan || 1, rs = td.rowSpan || 1, c = { text: txt(td), x }; if (cs > 1) { c.xa = x; c.xb = x + cs - 1; } if (rs > 1) c.rows = rs; cells.push(c); for (let k = 0; k < cs; k++) { if (rs > 1) hold[x + k] = rs - 1; if (k) cells.push({ text: '', x: x + k }); } x += cs; }); skip();
            const r = rowOf(cells); if (r) out.push(r);
          });
        } else if (/^(P|H[1-6]|LI|DT|DD|TD|PRE|BLOCKQUOTE)$/.test(n.tagName) && !n.querySelector('p,li,table')) { n.querySelectorAll('br').forEach(b => b.replaceWith('\n')); out.push(...linesOf((n.tagName === 'LI' ? '- ' : '') + n.textContent)); }
        else if (n.children.length && (n.querySelector('p,li,table,h1,h2,h3,div,td') || !nk(n.textContent))) walk(n);
        else if (nk(n.textContent)) out.push(...linesOf(n.textContent));
      }
    };
    walk(doc.body); return { rows: out, imgs: [...doc.querySelectorAll('img')].map(i => i.src).filter(s => /^data:image\/(png|jpe?g|webp|bmp)/.test(s)) };
  }
  async function readDOCX(file, prog) {
    await load('docx'); const r = htmlRows((await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })).value), rows = r.rows;
    // وورد داخله صورة الجدول بس
    if (rows.map(z => z.text).join('').length < 80) for (const src of r.imgs.slice(0, 4)) rows.push(...await ocr(await toCanvas(src), prog));
    return rows;
  }

  // ---------- إكسل ----------
  async function readXLSX(file) {
    await load('xlsx'); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellNF: true, cellText: true }), rows = [], vis = wb.SheetNames.filter((n, i) => !(((wb.Workbook || {}).Sheets || [])[i] || {}).Hidden);
    // التاريخ والوقت ناخذهم من القيمة نفسها، مو من شكل عرضها (3/12 يمكن تكون مارس أو ديسمبر)
    const val = c => {
      if (!c) return ''; if (c.t === 'n' && c.z && XLSX.SSF.is_date(c.z)) {
        const p = XLSX.SSF.parse_date_code(c.v); if (p) { const t = p.H || p.M ? pad(p.H) + ':' + pad(p.M) : '', d = c.v >= 1 ? p.y + '-' + pad(p.m) + '-' + pad(p.d) : ''; return c.v < 1 ? pad(p.H) + ':' + pad(p.M) : (d + ' ' + t).trim(); }
      }
      return nk(c.t === 'n' && /^general$/i.test(c.z || 'general') ? Math.round(c.v * 1e6) / 1e6 : c.w != null ? c.w : c.v);
    };
    vis.slice(0, 6).forEach(n => {
      const ws = wb.Sheets[n]; if (!ws['!ref']) return; const R = XLSX.utils.decode_range(ws['!ref']), M = ws['!merges'] || []; let x1 = Math.min(R.e.c, 60), y1 = Math.min(R.e.r, 1500);
      for (let y = R.s.r; y <= y1; y++) {
        if (((ws['!rows'] || [])[y] || {}).hidden) continue; const cells = [];
        for (let x = R.s.c; x <= x1; x++) { const c = { text: val(ws[XLSX.utils.encode_cell({ c: x, r: y })]), x }, m = c.text && M.find(m => m.s.c === x && m.s.r === y); if (m) { if (m.e.c > x) { c.xa = x; c.xb = m.e.c; } if (m.e.r > y) c.rows = m.e.r - y + 1; } cells.push(c); }
        while (cells.length && !cells[cells.length - 1].text) cells.pop(); const r = rowOf(cells); if (r) rows.push(r);
      }
    });
    return rows;
  }
  async function readPPTX(file) {
    await load('xlsx'); const z = XLSX.CFB.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' }), rows = [], A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
    const num = p => +(/slide(\d+)\.xml$/.exec(p) || [0, 0])[1], fs = z.FullPaths.map((p, i) => [p, z.FileIndex[i]]).filter(f => /ppt\/slides\/slide\d+\.xml$/.test(f[0])).sort((a, b) => num(a[0]) - num(b[0]));
    fs.slice(0, 120).forEach(([, f]) => {
      const x = new DOMParser().parseFromString(new TextDecoder().decode(new Uint8Array(f.content)), 'application/xml'), P = el => [...el.getElementsByTagNameNS(A, 't')].map(t => t.textContent).join('');
      [...x.getElementsByTagNameNS(A, 'tbl')].forEach(t => { [...t.getElementsByTagNameNS(A, 'tr')].forEach(tr => { const r = rowOf([...tr.getElementsByTagNameNS(A, 'tc')].map((c, i) => ({ text: nk([...c.getElementsByTagNameNS(A, 'p')].map(P).join(' ')), x: i }))); if (r) rows.push(r); }); t.remove(); });
      [...x.getElementsByTagNameNS(A, 'p')].forEach(p => rows.push(...linesOf(P(p))));
    });
    return rows;
  }

  // ---------- PDF ----------
  async function readPDF(file, prog) {
    await load('pdf'); pdfjsLib.GlobalWorkerOptions.workerSrc = LIBS.pdfw;
    const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), cMapUrl: CDN + 'pdfjs-dist@3.11.174/cmaps/', cMapPacked: true }).promise, rows = [], N = Math.min(doc.numPages, 30); let off = 0, scans = 0;
    for (let p = 1; p <= N; p++) {
      const page = await doc.getPage(p), vp = page.getViewport({ scale: 1 }), tc = await page.getTextContent(), W = vp.width;
      const its = tc.items.filter(i => i.str && i.str.trim()).map(i => { const t = pdfjsLib.Util.transform(vp.transform, i.transform), h = Math.hypot(t[2], t[3]) || i.height || 10; return { s: i.str, x0: t[4], x1: t[4] + i.width, y: t[5] - h * .35, h }; });
      const all = its.map(i => i.s).join(''), junk = (all.match(/[-�\u0000-\u001f]/g) || []).length;
      if ((all.length < 25 || junk > all.length * .12) && scans < 12) { // صفحة مصورة، أو خطها ما ينقرأ: نرسمها ونقرأها بالعين
        scans++; const v2 = page.getViewport({ scale: Math.min(3, 1900 / Math.max(vp.width, vp.height)) }), cv = mk(Math.round(v2.width), Math.round(v2.height)), x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height);
        await page.render({ canvasContext: x, viewport: v2 }).promise; const r = await ocr(cv, q => prog((p - 1 + q) / N, 'صفحة ' + p + ' من ' + N)); r.forEach(z => { if (z.y != null) z.y += off; (z.cells || []).forEach(c => { if (c.y != null) c.y += off; }); }); rows.push(...r);
      } else {
        const L = []; its.sort((a, b) => a.y - b.y).forEach(i => { const r = L.slice(-4).find(r => Math.abs(r.y - i.y) <= Math.min(r.h, i.h) * .45); if (r) r.its.push(i); else L.push({ y: i.y, h: i.h, its: [i] }); });
        L.forEach(r => {
          const rtl = r.its.reduce((n, i) => n + (/[؀-ۿﭐ-﻿]/.test(i.s) ? i.s.length : 0), 0) > 1, cells = []; r.its.sort((a, b) => rtl ? b.x1 - a.x1 : a.x0 - b.x0);
          r.its.forEach(i => { const c = cells[cells.length - 1], gap = c ? (rtl ? c.x0 - i.x1 : i.x0 - c.x1) : 1e9; if (c && gap < r.h * .95) { c.text += (gap > r.h * .12 ? ' ' : '') + i.s; c.x0 = Math.min(c.x0, i.x0); c.x1 = Math.max(c.x1, i.x1); } else cells.push({ text: i.s, x0: i.x0, x1: i.x1 }); });
          const cl = cells.map(c => ({ text: nk(c.text), x: (c.x0 + c.x1) / 2 / W, x0: c.x0 / W, x1: c.x1 / W, y: r.y / W + off, h: r.h / W })).filter(c => c.text); if (cl.length) rows.push({ text: cl.map(c => c.text).join(' '), y: r.y / W + off, h: r.h / W, cells: cl });
        });
      }
      off += vp.height / W; prog(p / N, N > 1 ? 'صفحة ' + p + ' من ' + N : '');
    }
    return rows;
  }

  // ---------- الصور ----------
  async function toCanvas(src) {
    const url = typeof src === 'string' ? src : URL.createObjectURL(src);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = url; });
      const k = Math.min(1, 2600 / Math.max(img.naturalWidth, img.naturalHeight)), cv = mk(Math.max(1, Math.round(img.naturalWidth * k)), Math.max(1, Math.round(img.naturalHeight * k))), x = cv.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, cv.width, cv.height); return cv;
    } finally { if (typeof src !== 'string') URL.revokeObjectURL(url); }
  }
  // النماذج (13 ميقا) تتنزل مرة وحدة وتنحفظ في الجهاز
  const BOX = 'madar-ocr-1';
  async function model(name, on) {
    const url = new URL(OCR + name, location.href).href, box = window.caches ? await caches.open(BOX).catch(() => null) : null, hit = box && await box.match(url); if (hit) return hit;
    const r = await fetch(url); if (!r.ok) throw new Error('net'); const len = +r.headers.get('content-length') || 0, rd = r.body && r.body.getReader ? r.body.getReader() : null, parts = []; let n = 0;
    if (rd) for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; on(n, len); } else parts.push(await r.arrayBuffer());
    const b = new Blob(parts); if (box) await box.put(url, new Response(b)).catch(() => { }); return new Response(b);
  }
  let eye = null;
  const eyes = prog => eye || (eye = (async () => {
    await Promise.all([load('ort'), load('ocr')]); const ort = window.ort; ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = ORT; ort.env.logLevel = 'error';
    const got = {}, on = k => n => { got[k] = n; prog(Math.min(.99, ((got.d || 0) + (got.r || 0)) / 12.9e6), 'أجهّز قارئ الصور (أول مرة بس)'); };
    const [d, r, t] = await Promise.all([model('det.onnx', on('d')), model('rec.onnx', on('r')), model('dict.txt', () => { })]), buf = [await d.arrayBuffer(), await r.arrayBuffer()], dict = await t.text();
    const make = async proxy => { ort.env.wasm.proxy = proxy; const o = MadarOCR.create({ ort, canvas: mk, det: buf[0].slice(0), rec: buf[1].slice(0), dict }); await o.ready; return o; };
    try { return await make(true); } catch (e) { return make(false); } // في عامل لحاله عشان الشاشة ما تعلق، وإلا في نفس الصفحة
  })().catch(e => { eye = null; throw e; }));
  async function ocr(cv, prog) {
    let o; try { o = await eyes(prog); } catch (e) { if (e.message === 'net' && navigator.onLine === false) throw e; return tess(cv, prog); }
    prog(.02, ''); return (await o.read(cv, p => prog(p, ''))).rows;
  }
  // احتياط للأجهزة القديمة
  async function tess(cv, prog) {
    await load('tess'); const k = Math.max(1, 1800 / Math.max(cv.width, cv.height)), g = mk(Math.round(cv.width * k), Math.round(cv.height * k)), gx = g.getContext('2d'); try { gx.filter = 'grayscale(1) contrast(1.25)'; } catch (e) { } gx.drawImage(cv, 0, 0, g.width, g.height);
    const worker = await Tesseract.createWorker(['ara', 'eng'], 1, { logger: m => { if (m.status === 'recognizing text') prog(m.progress, ''); } });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1' }); const { data } = await worker.recognize(g), W = g.width, rows = [];
      (data.lines || []).forEach(l => {
        const ws = (l.words || []).filter(w => w.text.trim() && w.confidence > 30).sort((a, b) => a.bbox.x0 - b.bbox.x0), h = Math.max(8, l.bbox.y1 - l.bbox.y0), cells = [], rtl = /[؀-ۿ]/.test(l.text); if (!ws.length) return;
        ws.forEach(w => { const c = cells[cells.length - 1]; if (c && w.bbox.x0 - c.x1 < h * 1.6) { c.ws.push(w); c.x1 = w.bbox.x1; } else cells.push({ ws: [w], x0: w.bbox.x0, x1: w.bbox.x1 }); });
        rows.push({ text: nk(l.text), y: (l.bbox.y0 + l.bbox.y1) / 2 / W, h: h / W, conf: .7, cells: cells.map(c => ({ text: nk((rtl ? c.ws.slice().reverse() : c.ws).map(w => w.text).join(' ')), x: (c.x0 + c.x1) / 2 / W, x0: c.x0 / W, x1: c.x1 / W, y: (l.bbox.y0 + l.bbox.y1) / 2 / W, h: h / W, conf: .7 })) });
      });
      return rows.length ? rows : linesOf(data.text || '');
    } finally { worker.terminate(); }
  }

  // ---------- تقويم .ics: مواعيد بالضبط بدون تخمين ----------
  function readICS(txt) {
    const out = { events: [], classes: [] }, un = String(txt).replace(/\r?\n[ \t]/g, ''), WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
    const un2 = s => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim(), hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes()), ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const parse = v => { const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/); if (!m) return null; return { d: m[7] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)), allDay: !m[4] }; };
    un.split('BEGIN:VEVENT').slice(1).forEach(b => {
      const g = k => { const m = b.match(new RegExp('^' + k + '(?:;[^:\\n]*)?:(.*)$', 'm')); return m ? m[1].trim() : ''; }, t = un2(g('SUMMARY')), rr = g('RRULE'), a = parse(g('DTSTART')), z = parse(g('DTEND')), place = un2(g('LOCATION'));
      if (!t || !a || /STATUS:CANCELLED/i.test(b)) return; const until = (rr.match(/UNTIL=(\d{8})/) || [])[1];
      if (/FREQ=WEEKLY/.test(rr) && !a.allDay) { if (until && until < ymd(new Date()).replace(/-/g, '')) return; const ds = ((rr.match(/BYDAY=([A-Z,]+)/) || [])[1] || '').split(',').map(x => WD[x]).filter(x => x != null); (ds.length ? ds : [a.d.getDay()]).forEach(day => out.classes.push({ t, day, time: hm(a.d), end: z ? hm(z.d) : null, room: place })); return; }
      if (/FREQ=YEARLY/.test(rr)) { const n = new Date(); n.setHours(0, 0, 0, 0); while (a.d < n) a.d.setFullYear(a.d.getFullYear() + 1); }
      if (a.d < new Date(Date.now() - 864e5)) return;
      out.events.push({ title: t, date: ymd(a.d), time: a.allDay ? null : hm(a.d), end: z && !a.allDay && ymd(z.d) === ymd(a.d) ? hm(z.d) : null, cat: /exam|اختبار|امتحان|quiz/i.test(t) ? 'exam' : /اجتماع|meeting/i.test(t) ? 'meeting' : 'personal', place });
    });
    return out;
  }

  async function extract(file, prog) {
    const n = file.name.toLowerCase(), ty = file.type || '';
    if (/image\//.test(ty) || /\.(png|jpe?g|webp|heic|heif|bmp|gif|avif)$/.test(n)) return { rows: await ocr(await toCanvas(file), prog) };
    if (/pdf/.test(ty) || /\.pdf$/.test(n)) return { rows: await readPDF(file, prog) };
    if (/\.(xlsx|xlsm|xls|ods)$/.test(n)) return { rows: await readXLSX(file) };
    if (/\.(csv|tsv)$/.test(n)) return { rows: csv(await textOf(file)) };
    if (/\.ics$/.test(n) || /calendar/.test(ty)) return { ics: readICS(await textOf(file)) };
    if (/\.docx$/.test(n)) return { rows: await readDOCX(file, prog) };
    if (/\.pptx$/.test(n)) return { rows: await readPPTX(file) };
    if (/\.html?$/.test(n)) return { rows: htmlRows(await textOf(file)).rows };
    if (/^text\//.test(ty) || /\.(txt|md|text)$/.test(n)) { const t = await textOf(file); return /BEGIN:VCALENDAR/.test(t) ? { ics: readICS(t) } : { rows: linesOf(t) }; }
    throw new Error(/\.(doc|ppt|rtf|pages|numbers)$/.test(n) ? 'old' : 'type');
  }
  window.FileText = { extract, textOf, linesOf, csv, htmlRows, readICS, ocr, toCanvas, ACCEPT: 'image/*,.pdf,.ics,.csv,.tsv,.xlsx,.xlsm,.xls,.ods,.txt,.md,.docx,.pptx,.html' };
})();
