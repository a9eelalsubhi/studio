/* ============ ارفع ملف للمساعد: يقرأه ويضيف المحاضرات والجدول والمواعيد ============
   كله داخل الجهاز: الصور تنقرأ بتقنية التعرف على النص (Tesseract)، والـPDF بـpdf.js،
   والإكسل بـSheetJS، والتقويم (.ics) مباشرة. بعدين engine/agent/understand.js يفهم المحتوى،
   ونعرض للمستخدم قائمة يراجعها قبل ما نضيف أي شي.                                          */
(function () {
  'use strict';
  const S = window.Store, D = () => S.data, $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const say = (h, w) => window.MadarChat ? MadarChat.say(h, w) : (MW.util.toast(h.replace(/<[^>]+>/g, '')), null);
  const LIBS = {
    tess: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
    pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    pdfw: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
    xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
    docx: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js'
  };
  const loaded = {};
  const load = k => loaded[k] || (loaded[k] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = LIBS[k]; s.onload = res; s.onerror = () => { delete loaded[k]; rej(new Error('net')); }; document.head.appendChild(s); }));
  const pl = (n, one, many) => n + ' ' + (n >= 3 && n <= 10 ? many : one);
  const DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  // ---------- قراءة الملفات → سطور (وخلايا لو جدول) ----------
  const linesOf = txt => String(txt).normalize('NFKC').split(/\r?\n/).map(t => t.trim()).filter(Boolean).map(t => {
    const parts = t.split(/\t| {3,}| \| /).map(x => x.trim()).filter(Boolean);
    return parts.length > 1 ? { text: parts.join(' '), cells: parts.map((x, i) => ({ text: x, x: i })) } : { text: t };
  });

  // ---- جدول بحدود: نلقى خطوط الجدول ونقرأ كل خانة لحالها (أدق بكثير) ----
  function findGrid(cv) {
    const W = cv.width, H = cv.height, px = cv.getContext('2d').getImageData(0, 0, W, H).data;
    const dark = (x, y) => px[(y * W + x) * 4] < 140;
    const group = arr => { const out = []; arr.forEach(v => { const g = out[out.length - 1]; if (g && v - g[g.length - 1] <= 3) g.push(v); else out.push([v]); }); return out.map(g => Math.round((g[0] + g[g.length - 1]) / 2)); };
    const hs = []; for (let y = 0; y < H; y++) { let n = 0; for (let x = 0; x < W; x += 2) if (dark(x, y)) n++; if (n * 2 > W * .45) hs.push(y); }
    const H2 = group(hs); if (H2.length < 3) return null;
    const top = H2[0], bot = H2[H2.length - 1];
    const vs = []; for (let x = 0; x < W; x++) { let n = 0; for (let y = top; y <= bot; y += 2) if (dark(x, y)) n++; if (n * 2 > (bot - top) * .85) vs.push(x); }
    const V2 = group(vs); if (V2.length < 3) return null;
    return { hs: H2, vs: V2, W, H };
  }
  // قص خانة مع هامش أبيض وتكبير (Tesseract يقرأ أحسن كذا)
  const crop = (cv, x0, y0, x1, y1) => {
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), k = h < 70 ? 2 : 1, P = 16;
    const c = document.createElement('canvas'); c.width = w * k + P * 2; c.height = h * k + P * 2;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(cv, x0, y0, w, h, P, P, w * k, h * k); return c;
  };
  const inked = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (d[i] < 140) n++; return n > 6; };
  async function ocrGrid(worker, cv, g, prog) {
    const rows = [], total = (g.hs.length - 1) * (g.vs.length - 1); let k = 0, numW = null;
    try { return await gridCells(); } finally { if (numW) numW.terminate(); }
    async function gridCells() {
    // النص فوق الجدول (العنوان)
    if (g.hs[0] > 30) { await worker.setParameters({ tessedit_pageseg_mode: '6' }); const { data } = await worker.recognize(crop(cv, 0, 0, g.W, g.hs[0] - 2)); rows.push(...linesOf(data.text || '')); }
    await worker.setParameters({ tessedit_pageseg_mode: '7' });
    for (let i = 0; i < g.hs.length - 1; i++) {
      const cells = [];
      for (let j = 0; j < g.vs.length - 1; j++) {
        const x0 = g.vs[j] + 5, x1 = g.vs[j + 1] - 5, y0 = g.hs[i] + 5, y1 = g.hs[i + 1] - 5; k++;
        if (x1 - x0 < 8 || y1 - y0 < 8) continue;
        const c = crop(cv, x0, y0, x1, y1); let text = '';
        if (inked(c)) {
          const { data } = await worker.recognize(c); text = (data.text || '').replace(/\s+/g, ' ').trim();
          // خانة أرقام (وقت/تاريخ): نعيد قراءتها بالأرقام بس عشان ما يغلط
          if (/\d/.test(text) && text.length <= 24 && !/[a-zA-Z؀-ۿ]{3,}/.test(text)) {
            if (!numW) { numW = await Tesseract.createWorker('eng', 1); await numW.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789:.-/ ' }); }
            const r2 = (await numW.recognize(c)).data.text.replace(/\s+/g, ' ').trim();
            if (r2 && /\d/.test(r2)) text = r2;
          }
        }
        cells.push({ text, x: ((x0 + x1) / 2) / g.W });
        prog(k / total);
      }
      if (cells.some(c => c.text)) rows.push({ text: cells.map(c => c.text).filter(Boolean).join(' '), cells });
    }
    return rows;
    }
  }
  async function ocrImage(src, prog) {
    await load('tess');
    let gridMode = false;
    const worker = await Tesseract.createWorker(['ara', 'eng'], 1, { logger: m => { if (m.status === 'recognizing text' && !gridMode) prog(m.progress); } });
    try {
      const g = src.getContext ? findGrid(src) : null;
      if (g) { gridMode = true; const rows = await ocrGrid(worker, src, g, prog); if (rows.length) return rows; }
      await worker.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1' });
      const { data } = await worker.recognize(src);
      const W = (data.imageSize && data.imageSize.width) || 1000;
      const rows = [];
      (data.lines || []).forEach(l => {
        const ws = (l.words || []).filter(w => w.text.trim() && w.confidence > 30);
        if (!ws.length) return;
        // نقسم السطر لخلايا لو فيه فراغ كبير بين الكلمات (أعمدة جدول)
        const h = Math.max(8, (l.bbox.y1 - l.bbox.y0));
        const sorted = ws.slice().sort((a, b) => a.bbox.x0 - b.bbox.x0), cells = [];
        sorted.forEach(w => { const c = cells[cells.length - 1]; if (c && w.bbox.x0 - c.x1 < h * 1.6) { c.words.push(w); c.x1 = w.bbox.x1; } else cells.push({ words: [w], x0: w.bbox.x0, x1: w.bbox.x1 }); });
        const rtl = /[؀-ۿ]/.test(l.text);
        const cl = cells.map(c => ({ text: (rtl ? c.words.slice().reverse() : c.words).map(w => w.text).join(' '), x: (c.x0 + c.x1) / 2 / W }));
        rows.push(cl.length > 1 ? { text: l.text.trim(), cells: cl } : { text: l.text.trim() });
      });
      return rows.length ? rows : linesOf(data.text || '');
    } finally { worker.terminate(); }
  }
  async function imgToCanvas(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(3, Math.max(1, 1800 / Math.max(img.width, img.height)));
      const cv = document.createElement('canvas'); cv.width = img.width * k; cv.height = img.height * k;
      const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.filter = 'grayscale(1) contrast(1.25)'; x.drawImage(img, 0, 0, cv.width, cv.height);
      return cv;
    } finally { URL.revokeObjectURL(url); }
  }
  async function readPDF(file, prog) {
    await load('pdf'); pdfjsLib.GlobalWorkerOptions.workerSrc = LIBS.pdfw;
    const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const rows = [], N = Math.min(doc.numPages, 25);
    for (let p = 1; p <= N; p++) {
      const page = await doc.getPage(p), tc = await page.getTextContent();
      const items = tc.items.filter(i => i.str && i.str.trim());
      if (items.map(i => i.str).join('').length < 25 && p <= 12) {
        // صفحة مصورة (سكان): نرسمها ونقرأها بالتعرف على النص
        const vp = page.getViewport({ scale: 2 }), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
        await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        rows.push(...await ocrImage(cv, q => prog((p - 1 + q) / N)));
        continue;
      }
      const byY = [];
      items.forEach(i => { const y = Math.round(i.transform[5]); let r = byY.find(r => Math.abs(r.y - y) <= 3); if (!r) byY.push(r = { y, its: [] }); r.its.push(i); });
      byY.sort((a, b) => b.y - a.y).forEach(r => {
        const rtl = r.its.some(i => /[؀-ۿ]/.test(i.str));
        const its = r.its.sort((a, b) => rtl ? b.transform[4] - a.transform[4] : a.transform[4] - b.transform[4]);
        const cells = []; its.forEach(i => { const x = i.transform[4], c = cells[cells.length - 1]; if (c && Math.abs(x - c.last) < 14 + (i.height || 10)) { c.text += (c.text.endsWith(' ') ? '' : ' ') + i.str; c.last = rtl ? x : x + i.width; } else cells.push({ text: i.str, x, last: rtl ? x : x + i.width }); });
        const W = page.view[2] || 600, cl = cells.map(c => ({ text: c.text.normalize('NFKC').trim(), x: c.x / W })).filter(c => c.text);
        if (cl.length) rows.push(cl.length > 1 ? { text: cl.map(c => c.text).join(' '), cells: cl } : { text: cl[0].text });
      });
      prog(p / N);
    }
    return rows;
  }
  async function readXLSX(file) {
    await load('xlsx');
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true }), rows = [];
    wb.SheetNames.slice(0, 5).forEach(n => {
      XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }).forEach(r => {
        const cells = r.map((v, i) => ({ text: String(v).trim(), x: i })).filter(c => c.text);
        if (cells.length) rows.push(cells.length > 1 ? { text: cells.map(c => c.text).join(' '), cells: r.map((v, i) => ({ text: String(v).trim(), x: i })) } : { text: cells[0].text });
      });
    });
    return rows;
  }
  // تقويم .ics: مواعيد بالضبط بدون تخمين
  function readICS(txt) {
    const out = { events: [], classes: [] }, un = String(txt).replace(/\r?\n[ \t]/g, '');
    un.split('BEGIN:VEVENT').slice(1).forEach(b => {
      const g = k => { const m = b.match(new RegExp('^' + k + '(?:;[^:\\n]*)?:(.*)$', 'm')); return m ? m[1].trim() : ''; };
      const t = g('SUMMARY').replace(/\\,/g, ',').replace(/\\n/g, ' '); const ds = g('DTSTART'), de = g('DTEND'), rr = g('RRULE');
      if (!t || !ds) return;
      const parse = v => { const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/); if (!m) return null; const d = m[7] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])) : new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)); return { d, allDay: !m[4] }; };
      const a = parse(ds), z = de ? parse(de) : null; if (!a) return;
      const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      if (/FREQ=WEEKLY/.test(rr) && !a.allDay) { out.classes.push({ t, day: a.d.getDay(), time: hm(a.d), end: z ? hm(z.d) : null }); return; }
      if (a.d < new Date(Date.now() - 864e5)) return;
      const y = a.d.getFullYear() + '-' + String(a.d.getMonth() + 1).padStart(2, '0') + '-' + String(a.d.getDate()).padStart(2, '0');
      out.events.push({ title: t, date: y, time: a.allDay ? null : hm(a.d), end: z && !a.allDay ? hm(z.d) : null, cat: /exam|اختبار|امتحان|quiz/i.test(t) ? 'exam' : 'personal' });
    });
    return out;
  }
  async function extract(file, prog) {
    const n = file.name.toLowerCase(), ty = file.type;
    if (/image\//.test(ty) || /\.(png|jpe?g|webp|heic|bmp|gif)$/.test(n)) return { rows: await ocrImage(await imgToCanvas(file), prog) };
    if (/pdf/.test(ty) || n.endsWith('.pdf')) return { rows: await readPDF(file, prog) };
    if (/\.(xlsx|xls|ods)$/.test(n)) return { rows: await readXLSX(file) };
    if (n.endsWith('.csv')) return { rows: linesOf((await file.text()).replace(/,/g, '\t')) };
    if (n.endsWith('.ics')) return { ics: readICS(await file.text()) };
    if (n.endsWith('.docx')) { await load('docx'); const r = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() }); return { rows: linesOf(r.value) }; }
    if (/text\//.test(ty) || /\.(txt|md)$/.test(n)) return { rows: linesOf(await file.text()) };
    throw new Error('type');
  }

  // ---------- المحادثة ----------
  let last = null;
  async function take(file, hint) {
    if (!window.Understand) return;
    const big = file.size > 25 * 1024 * 1024; if (big) { say('الملف كبير مرة (أكثر من 25 ميقا). جرّب صورة أو صفحات أقل.'); return; }
    say('📎 <b>' + esc(file.name) + '</b>' + (hint ? '<br>' + esc(hint) : ''), 'me');
    const m = say('<div class="rd-prog"><span>أقرأ الملف…</span><i><b style="width:4%"></b></i><small>كل شي يصير في جهازك، الملف ما يطلع لأي مكان</small></div>');
    const bar = m && m.querySelector('.rd-prog b'), lab = m && m.querySelector('.rd-prog span');
    const prog = p => { if (bar) bar.style.width = Math.max(4, Math.round(p * 100)) + '%'; if (lab) lab.textContent = /image|pdf/.test(file.type) ? 'أقرأ النص اللي في الملف… ' + Math.round(p * 100) + '%' : 'أقرأ الملف…'; };
    let x;
    try { x = await extract(file, prog); }
    catch (e) {
      if (m) m.innerHTML = e.message === 'type' ? 'هذا النوع ما أقدر أقرأه. أرسل صورة، أو PDF، أو إكسل، أو ملف تقويم (.ics).' : e.message === 'net' ? 'أحتاج نت أول مرة عشان أجيب أداة القراءة، بعدها تشتغل.' : 'ما قدرت أقرأ الملف 😅 جرّب صورة أوضح أو PDF.';
      return;
    }
    let r;
    if (x.ics) r = { lectures: [], classes: x.ics.classes, events: x.ics.events, tasks: [], newSubjects: [], module: '', subjects: D().subjects, kind: x.ics.events.length ? 'events' : 'classes' };
    else r = Understand.read({ rows: x.rows, hint, name: file.name, subjects: (D().subjects || []).concat(S.DEFAULT_SUBJECTS.filter(d => !(D().subjects || []).some(s => s.id === d.id))) });
    if (!x.ics) r.newSubjects = (r.newSubjects || []).concat(S.DEFAULT_SUBJECTS.filter(d => !(D().subjects || []).some(s => s.id === d.id) && (r.lectures || []).some(l => l.subject === d.id)));
    r.raw = (x.rows || []).map(z => z.text).join('\n');
    last = r;
    const parts = [[r.lectures.length, 'محاضرة', 'محاضرات'], [r.classes.length, 'كلاس', 'كلاسات'], [r.events.filter(e => e.cat === 'exam').length, 'اختبار', 'اختبارات'], [r.events.filter(e => e.cat !== 'exam').length, 'موعد', 'مواعيد']].filter(p => p[0]);
    if (!m) return openReview(r);
    if (!parts.length) {
      m.innerHTML = 'قريت الملف بس ما لقيت محاضرات ولا مواعيد واضحة.' + (r.tasks.length ? ' لقيت ' + r.tasks.length + ' سطر ممكن تكون مهام.' : '') +
        '<div class="acts">' + (r.tasks.length ? '<button type="button" data-rv>شوفها</button>' : '') + (r.raw ? '<button type="button" data-raw>النص اللي قريته</button>' : '') + '</div><small class="muted">نصيحة: صورة واضحة ومستقيمة، أو PDF، تعطي أفضل نتيجة.</small>';
    } else {
      m.innerHTML = 'لقيت: <b>' + parts.map(p => pl(p[0], p[1], p[2])).join(' · ') + '</b> ✨<br><small class="muted">راجعها وعدّل اللي تبي قبل ما أضيفها.</small><div class="acts"><button type="button" data-rv>راجعها وأضفها</button></div>';
    }
    m.querySelector('[data-rv]') && (m.querySelector('[data-rv]').onclick = () => openReview(r));
    m.querySelector('[data-raw]') && (m.querySelector('[data-raw]').onclick = () => { const p = document.createElement('pre'); p.className = 'rd-raw'; p.textContent = r.raw.slice(0, 3000); m.appendChild(p); });
    if (parts.length) openReview(r);
  }

  // ---------- شاشة المراجعة ----------
  function openReview(r) {
    let dlg = $('#rvDlg');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'rvDlg'; dlg.className = 'sheet rv'; document.body.appendChild(dlg); }
    const subs = (D().subjects || []).concat((r.newSubjects || []).filter(n => !(D().subjects || []).some(s => s.id === n.id)));
    const subSel = (v, i) => '<select data-f="subject" aria-label="المادة"><option value="">أخرى</option>' + subs.map(s => '<option value="' + esc(s.id) + '"' + (s.id === v ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>';
    const daySel = v => '<select data-f="day" aria-label="اليوم">' + DN.map((n, i) => '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>';
    const CATN = { exam: 'اختبار', meeting: 'اجتماع', study: 'دراسة', health: 'صحة', personal: 'شخصي' };
    const catSel = v => '<select data-f="cat" aria-label="النوع">' + Object.entries(CATN).map(([k, n]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>';
    const sec = (key, title, icon, items, row, on) => items.length ? '<section class="rv-s" data-sec="' + key + '"><header><label><input type="checkbox" data-all checked' + (on === false ? '' : '') + '> <b>' + icon + ' ' + title + '</b> <small>' + items.length + '</small></label></header>' +
      '<div class="rv-l">' + items.map((x, i) => '<div class="rv-i" data-i="' + i + '"><input type="checkbox" data-pick' + (on === false ? '' : ' checked') + ' aria-label="اختر">' + row(x, i) + '</div>').join('') + '</div></section>' : '';
    dlg.innerHTML = '<form method="dialog" class="rv-f"><header class="sheet-h"><h2>راجع قبل ما أضيف</h2><button type="button" data-dlgx class="icon-btn" aria-label="إغلاق"><svg><use href="#i-x"/></svg></button></header>' +
      '<div class="rv-body">' +
      (r.lectures.length ? '<label class="rv-mod">اسم المقرر أو الترم (اختياري)<input data-mod value="' + esc(r.module) + '" maxlength="60"></label>' : '') +
      sec('lectures', 'محاضرات', '📚', r.lectures, x => '<input data-f="title" value="' + esc(x.title) + '" aria-label="عنوان المحاضرة">' + subSel(x.subject || '') + '<input data-f="week" class="rv-sm" value="' + esc(x.week || '') + '" placeholder="أسبوع" aria-label="الأسبوع">') +
      sec('classes', 'جدولك الأسبوعي', '🗓️', r.classes, x => '<input data-f="t" value="' + esc(x.t) + '" aria-label="المادة">' + daySel(x.day) + '<input data-f="time" type="time" value="' + esc(x.time) + '" aria-label="البداية"><input data-f="end" type="time" value="' + esc(x.end || '') + '" aria-label="النهاية">') +
      sec('events', 'اختبارات ومواعيد', '⏰', r.events, x => '<input data-f="title" value="' + esc(x.title) + '" aria-label="العنوان"><input data-f="date" type="date" value="' + esc(x.date) + '" aria-label="التاريخ"><input data-f="time" type="time" value="' + esc(x.time || '') + '" aria-label="الوقت">' + catSel(x.cat)) +
      sec('tasks', 'سطور ممكن تكون مهام', '✅', r.tasks, x => '<input data-f="title" value="' + esc(x.title) + '" aria-label="المهمة">', false) +
      '</div><footer class="sheet-f"><span class="muted rv-n"></span><button class="btn" value="ok" data-go>أضف</button></footer></form>';
    const count = () => { const n = dlg.querySelectorAll('[data-pick]:checked').length; dlg.querySelector('.rv-n').textContent = n ? 'مختار ' + n : 'ما اخترت شي'; dlg.querySelector('[data-go]').textContent = n ? 'أضف (' + n + ')' : 'أضف'; dlg.querySelector('[data-go]').disabled = !n; };
    dlg.onchange = e => { if (e.target.matches('[data-all]')) e.target.closest('.rv-s').querySelectorAll('[data-pick]').forEach(c => { c.checked = e.target.checked; }); count(); };
    dlg.querySelector('form').onsubmit = e => { if (e.submitter && e.submitter.value === 'cancel') return; apply(r, dlg); };
    count(); dlg.showModal();
  }

  function apply(r, dlg) {
    const d = D(), snap = JSON.stringify({ lectures: d.lectures, events: d.events, tasks: d.tasks, subjects: d.subjects, widgets: d.widgets, theme: d.theme, module: d.module });
    const picked = key => [...dlg.querySelectorAll('[data-sec="' + key + '"] .rv-i')].filter(el => el.querySelector('[data-pick]').checked).map(el => { const o = {}; el.querySelectorAll('[data-f]').forEach(f => { o[f.dataset.f] = f.value.trim(); }); return o; });
    const done = [];
    // محاضرات → جدول المحاضرات في الرئيسية
    const L = picked('lectures');
    if (L.length) {
      const mod = (dlg.querySelector('[data-mod]') || {}).value || r.module || 'محاضرات جديدة';
      (r.newSubjects || []).forEach(s => { if (L.some(l => l.subject === s.id) && !d.subjects.some(x => x.id === s.id)) d.subjects.push(s); });
      L.forEach(l => { if (l.title) d.lectures.push({ id: S.uid(), module: mod, subject: l.subject || '', week: l.week || '', title: l.title, study: false, rev: false, mcq: false, notes: '' }); });
      d.module = mod; d.theme = d.theme || {}; d.theme.hidden = (d.theme.hidden || ['lec', 'exam']).filter(x => x !== 'lec');
      done.push(pl(L.length, 'محاضرة', 'محاضرات') + ' في «' + esc(mod) + '»');
    }
    // جدول أسبوعي → قسم «جدولي»
    const C = picked('classes');
    if (C.length) {
      let w = (d.widgets || []).find(x => x.type === 'classes');
      if (!w) { w = { id: 'w' + Date.now().toString(36), type: 'classes', title: 'جدولي', col: 2, page: 'study', items: [] }; (d.widgets = d.widgets || []).push(w); }
      C.forEach(c => { if (c.t) (w.items = w.items || []).push({ id: S.uid(), t: c.t, day: +c.day, time: c.time || '08:00', end: c.end && c.end > (c.time || '08:00') ? c.end : '' }); });
      done.push(pl(C.length, 'كلاس', 'كلاسات') + ' في «جدولي»');
    }
    // اختبارات ومواعيد → التقويم
    const E = picked('events');
    E.forEach(x => {
      if (!x.title || !x.date) return;
      const [y, mo, da] = x.date.split('-').map(Number), allDay = !x.time, s = new Date(y, mo - 1, da);
      if (x.time) { const [h, mi] = x.time.split(':').map(Number); s.setHours(h, mi, 0, 0); }
      d.events.push({ id: S.uid(), title: x.title, cat: x.cat || 'personal', start: s.toISOString(), end: allDay ? null : new Date(s.getTime() + 3600000).toISOString(), allDay, remind: x.cat === 'exam' ? 1440 : allDay ? 0 : 60, notes: 'من ملف' });
    });
    if (E.length) done.push(pl(E.length, 'موعد', 'مواعيد') + ' في التقويم');
    // مهام
    const T = picked('tasks');
    T.forEach(t => { if (t.title) d.tasks.push({ id: S.uid(), title: t.title, done: false, date: null, created: new Date().toISOString() }); });
    if (T.length) done.push(pl(T.length, 'مهمة', 'مهام'));
    S.save(); window.MW && MW.refresh && MW.refresh();
    if (!done.length) return;
    const m = say('ضفت ' + done.join('، ') + ' ✓<div class="acts"><button type="button" data-undo-file>↩ تراجع</button></div>');
    if (m) m.querySelector('[data-undo-file]').onclick = () => { Object.assign(D(), JSON.parse(snap)); S.save(); window.MW && MW.refresh && MW.refresh(); say('رجعت كل شي زي ما كان.'); };
    // نوديه للمكان اللي انضافت فيه
    try { const h = location.hash.match(/&k=[^&]*/); location.hash = '#/' + (C.length && !L.length ? 'study' : 'home') + (h ? h[0] : ''); } catch (e) { }
  }

  // ---------- زر الإرفاق + السحب والإفلات + اللصق ----------
  function setup() {
    const form = $('#composer'); if (!form || $('#btnAttach')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'attach'; b.id = 'btnAttach'; b.setAttribute('aria-label', 'ارفع ملف أو صورة'); b.title = 'ارفع جدولك أو محاضراتك (صورة، PDF، إكسل)';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20.5 11.5 12 20a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.6a1.8 1.8 0 0 1-2.6-2.6l7.9-7.9"/></svg>';
    const inp = document.createElement('input'); inp.type = 'file'; inp.hidden = true; inp.id = 'attachIn'; inp.accept = 'image/*,.pdf,.ics,.csv,.xlsx,.xls,.ods,.txt,.docx';
    form.insertBefore(b, form.querySelector('#cmd')); form.appendChild(inp);
    b.onclick = () => inp.click();
    inp.onchange = () => { const f = inp.files[0]; inp.value = ''; if (f) { const h = $('#cmd').value.trim(); $('#cmd').value = ''; take(f, h); } };
    // لصق صورة في خانة الكتابة
    $('#cmd').addEventListener('paste', e => { const it = [...(e.clipboardData || {}).items || []].find(i => i.kind === 'file'); if (it) { e.preventDefault(); const f = it.getAsFile(); if (f) take(new File([f], 'صورة.png', { type: f.type }), $('#cmd').value.trim()); } });
    // اسحب وأفلت في أي مكان
    let dz = null;
    addEventListener('dragover', e => { if (![...(e.dataTransfer || {}).types || []].includes('Files')) return; e.preventDefault(); if (!dz) { dz = document.createElement('div'); dz.className = 'rd-drop'; dz.innerHTML = '<div><b>أفلت الملف هنا</b><small>جدول، محاضرات، اختبارات… أقرأه وأضيفه لك</small></div>'; document.body.appendChild(dz); } });
    addEventListener('dragleave', e => { if (dz && (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= innerWidth || e.clientY >= innerHeight)) { dz.remove(); dz = null; } });
    addEventListener('drop', e => { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); if (dz) { dz.remove(); dz = null; } take(e.dataTransfer.files[0], $('#cmd').value.trim()); });
  }
  window.Reader = { take, openReview, last: () => last, _dbg: { findGrid, imgToCanvas, ocrImage, crop } };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', setup); else setup();
})();
