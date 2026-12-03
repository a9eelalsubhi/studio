/* ============ صناع المحتوى: عدد المتابعين في كل المنصات ============
   تلقائي: يوتيوب (بمفتاح Google مجاني) + Bluesky + GitHub.
   تيك توك وإنستقرام وX وسناب ما يسمحون بالقراءة التلقائية بدون ربط رسمي من صاحب الحساب،
   فتحدّثها بضغطة، ونحفظ التاريخ عشان تشوف نموك. */
(function () {
  const { esc, NUM, uid, today, ymd, vibrate } = MW.util;
  const I = window.MWI;
  // شعارات المنصات الرسمية من مكتبة Simple Icons (رخصة CC0)
  const LOGO = {"youtube":"M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z","tiktok":"M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z","x":"M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z","instagram":"M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077","snapchat":"M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z","threads":"M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z","bluesky":"M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z","github":"M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"};
  const PL = {
    youtube: { n: 'يوتيوب', c: '#ff0000', bg: '#ff0000', fg: '#fff', auto: 'key' }, tiktok: { n: 'تيك توك', c: '#25f4ee', bg: '#000', fg: '#fff' }, instagram: { n: 'إنستقرام', c: '#e4405f', bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285aeb 90%)', fg: '#fff' },
    x: { n: 'X', c: '#e7e7e7', bg: '#000', fg: '#fff' }, snapchat: { n: 'سناب', c: '#fffc00', bg: '#fffc00', fg: '#000' }, threads: { n: 'ثريدز', c: '#c9c9c9', bg: '#000', fg: '#fff' },
    bluesky: { n: 'Bluesky', c: '#0285ff', bg: '#0285ff', fg: '#fff', auto: 'free' }, github: { n: 'GitHub', c: '#a371f7', bg: '#181717', fg: '#fff', auto: 'free' }
  };
  const short = n => n >= 1e6 ? NUM((n / 1e6).toFixed(n >= 1e7 ? 0 : 1)) + ' مليون' : n >= 1e3 ? NUM((n / 1e3).toFixed(n >= 1e5 ? 0 : 1)) + 'K' : NUM(n);
  const fly = {};
  async function fetchCount(a, key) {
    if (a.p === 'bluesky') { const j = await (await fetch('https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=' + encodeURIComponent(a.h.replace(/^@/, '')))).json(); return j.followersCount; }
    if (a.p === 'github') { const j = await (await fetch('https://api.github.com/users/' + encodeURIComponent(a.h.replace(/^@/, '')))).json(); return j.followers; }
    if (a.p === 'youtube' && key) { const h = a.h.startsWith('@') ? a.h : '@' + a.h; const j = await (await fetch('https://www.googleapis.com/youtube/v3/channels?part=statistics&forHandle=' + encodeURIComponent(h) + '&key=' + encodeURIComponent(key))).json(); return j.items && j.items[0] ? +j.items[0].statistics.subscriberCount : null; }
    return null;
  }
  function record(a, n) { a.n = n; a.at = Date.now(); a.hist = a.hist || {}; a.hist[today()] = n; const ks = Object.keys(a.hist).sort(); while (ks.length > 120) delete a.hist[ks.shift()]; }
  function growth(a, days) { const ks = Object.keys(a.hist || {}).sort(); if (!ks.length) return 0; const cut = ymd(new Date(Date.now() - days * 864e5)); const base = ks.filter(k => k <= cut).pop() || ks[0]; return (a.n || 0) - (a.hist[base] || 0); }
  function spark(a) {
    const ks = Object.keys(a.hist || {}).sort().slice(-30); if (ks.length < 2) return '';
    const v = ks.map(k => a.hist[k]), mn = Math.min(...v), mx = Math.max(...v), W = 80, H = 24;
    const pts = v.map((x, i) => (W - i / (v.length - 1) * W).toFixed(1) + ',' + (mx === mn ? H / 2 : H - (x - mn) / (mx - mn) * H).toFixed(1)).join(' ');
    return '<svg class="cr-sp" viewBox="0 -2 80 28" preserveAspectRatio="none"><polyline points="' + pts + '"/></svg>';
  }

  MW.register('followers', {
    cat: 'creator', name: 'متابعيني', icon: 'users', hue: 'var(--c-social)', hint: 'عدد متابعينك في كل المنصات ونموك', title: 'متابعيني', tick: 1800,
    init: w => { w.items = []; w.ytKey = ''; },
    render: (w, ctx) => {
      const its = (w.items || []).filter(a => PL[a.p]);
      // تحديث تلقائي للمنصات المسموحة (كل 30 دقيقة)
      its.forEach(a => {
        const P = PL[a.p]; if (!P.auto || (P.auto === 'key' && !w.ytKey) || fly[a.id] || (a.at && Date.now() - a.at < 30 * 60000)) return;
        fly[a.id] = 1; fetchCount(a, w.ytKey).then(n => { fly[a.id] = 0; if (n != null && !isNaN(n)) { record(a, +n); ctx.save(); ctx.rerender(); } else { a.err = 1; a.at = Date.now(); } }).catch(() => { fly[a.id] = 0; a.at = Date.now(); });
      });
      const total = its.reduce((s, a) => s + (+a.n || 0), 0), wk = its.reduce((s, a) => s + growth(a, 7), 0);
      const hasYT = its.some(a => a.p === 'youtube');
      return {
        meta: wk ? (wk > 0 ? '+' : '−') + short(Math.abs(wk)) + ' هالأسبوع' : '',
        html: (its.length ? '<div class="w-big">' + short(total) + '<small>متابع في كل المنصات</small></div>' : '') +
          '<div class="cr-list">' + its.map(a => { const P = PL[a.p], g7 = growth(a, 7); return '<div class="cr-a" style="--pc:' + P.c + '"><span class="cr-g" style="background:' + P.bg + ';color:' + P.fg + '" aria-label="' + P.n + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + LOGO[a.p] + '"/></svg></span><div class="cr-t"><b>' + esc(a.h) + '</b><small>' + P.n + (P.auto && !(P.auto === 'key' && !w.ytKey) ? ' · تلقائي' : '') + '</small></div>' + spark(a) +
            '<div class="cr-n"><b>' + (a.n != null ? short(a.n) : '—') + '</b>' + (g7 ? '<small class="' + (g7 > 0 ? 'up' : 'down') + '">' + (g7 > 0 ? '▲ ' : '▼ ') + short(Math.abs(g7)) + '</small>' : '<small>&nbsp;</small>') + '</div>' +
            (!P.auto || (P.auto === 'key' && !w.ytKey) ? '<button type="button" class="wb ic" data-a="upd" data-id="' + a.id + '" aria-label="حدّث العدد">' + I('edit') + '</button>' : '') + '<button type="button" class="w-x" data-a="del" data-id="' + a.id + '">' + I('x') + '</button></div>'; }).join('') + '</div>' +
          '<form class="w-form cr-f" data-a="add" style="flex-wrap:wrap"><div class="cr-pick" role="radiogroup" aria-label="المنصة">' + Object.entries(PL).map(([k, v], i) => '<label title="' + v.n + '"><input type="radio" name="p" value="' + k + '"' + (i === 0 ? ' checked' : '') + '><span style="background:' + v.bg + ';color:' + v.fg + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + LOGO[k] + '"/></svg></span></label>').join('') + '</div><input class="w-in" name="h" placeholder="@الحساب" dir="ltr"><input type="number" class="w-in" name="n" placeholder="العدد الحالي" style="max-width:110px"><button class="wb ic" aria-label="أضف">' + I('plus') + '</button></form>' +
          (hasYT && !w.ytKey ? '<details class="cr-k"><summary>خلّ يوتيوب يتحدث لحاله</summary><ol><li>افتح <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">YouTube Data API</a> وفعّله (مجاني).</li><li>من «Credentials» سوّ <b>API key</b> وانسخه.</li><li>الصقه هنا:</li></ol><input class="w-in" data-a="ytk" placeholder="AIza…" dir="ltr"></details>' : '') +
          '<div class="w-src">تيك توك وإنستقرام وX وسناب ما يسمحون بقراءة العدد تلقائياً إلا بربط رسمي، فحدّثها بضغطة ✏️ ونحسب لك النمو.</div>'
      };
    },
    act: {
      add: (w, f) => { const h = f.h.value.trim(); if (!h) return false; const a = { id: uid(), p: f.p.value, h: h.startsWith('@') || f.p.value === 'github' ? h : '@' + h, n: null }; if (+f.n.value > 0) record(a, Math.round(+f.n.value)); (w.items = w.items || []).push(a); vibrate(20); },
      del: MW.listAct.del,
      upd: (w, el) => { const a = w.items.find(x => x.id === el.dataset.id); if (!a || !PL[a.p]) return false; const v = prompt('كم متابع عندك الحين في ' + PL[a.p].n + '؟', a.n || ''); if (v == null) return false; const n = Math.round(+v.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬\s]/g, '')); if (!v.trim() || !(n >= 0)) { MW.util.toast('اكتب العدد بالأرقام'); return false; } record(a, n); },
      ytk: (w, el) => { w.ytKey = el.value.trim(); (w.items || []).forEach(a => { if (a.p === 'youtube') a.at = 0; }); }
    }
  });
  // ================= أدوات صانع المحتوى =================
  const plg = (k, sm) => { const P = PL[k] || PL.tiktok; return '<span class="cr-g' + (sm ? ' sm' : '') + '" style="background:' + P.bg + ';color:' + P.fg + '" title="' + P.n + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (LOGO[k] || '') + '"/></svg></span>'; };
  const plSel = (name, cur) => '<select class="w-in cx-sel" name="' + name + '" aria-label="المنصة">' + ['tiktok', 'instagram', 'youtube', 'snapchat', 'x', 'threads'].map(k => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + PL[k].n + '</option>').join('') + '</select>';
  const DAYN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const copy = t => { const no = () => prompt('انسخه من هنا:', t); try { navigator.clipboard.writeText(t).then(() => MW.util.toast('انتسخ ✓'), no); } catch (e) { no(); } };
  const xb = (a, id) => '<button type="button" class="w-x" data-a="' + a + '" data-id="' + id + '" aria-label="حذف">' + I('x') + '</button>';

  // 1) مراحل المحتوى: من الفكرة للنشر
  const STG = ['فكرة', 'تصوير', 'مونتاج', 'جاهز', 'منشور'];
  MW.register('pipeline', {
    cat: 'creator', name: 'مراحل المحتوى', icon: 'cam', hue: '#ff7a9c', hint: 'كل مقطع وين وصل: فكرة ← تصوير ← مونتاج ← نشر', title: 'مقاطعي',
    init: w => { w.items = []; w.view = 0; },
    render: w => {
      const its = w.items || [], v = w.view || 0, cnt = STG.map((_, i) => its.filter(x => x.s === i).length), list = its.filter(x => x.s === v);
      return {
        meta: cnt[3] ? NUM(cnt[3]) + ' جاهز للنشر' : '',
        html: '<div class="cx-stg">' + STG.map((n, i) => '<button type="button" data-a="view" data-v="' + i + '" class="' + (i === v ? 'on' : '') + '"><b>' + NUM(cnt[i]) + '</b>' + n + '</button>').join('') + '</div>' +
          '<ul class="w-list cx-pl">' + (list.length ? list.map(x => '<li>' + plg(x.p, 1) + '<span>' + esc(x.t) + '</span>' +
            (v > 0 ? '<button type="button" class="wb sm ghost" data-a="mv" data-d="-1" data-id="' + x.id + '" aria-label="رجّعه مرحلة">→</button>' : '') +
            (v < 4 ? '<button type="button" class="wb sm" data-a="mv" data-d="1" data-id="' + x.id + '">' + STG[v + 1] + ' ←</button>' : '') + xb('del', x.id) + '</li>').join('') : '<li class="w-empty">ما فيه شي في «' + STG[v] + '»' + (v === 0 ? '. اكتب أول فكرة تحت 👇' : '') + '</li>') + '</ul>' +
          '<form class="w-form cx-f" data-a="add">' + plSel('p', w.lastP || 'tiktok') + '<input class="w-in" name="t" placeholder="فكرة مقطع…" aria-label="فكرة مقطع"><button class="wb ic" aria-label="إضافة">' + I('plus') + '</button></form>'
      };
    },
    act: {
      view: (w, el) => { w.view = +el.dataset.v; },
      mv: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (!x) return false; x.s = Math.max(0, Math.min(4, x.s + +el.dataset.d)); if (x.s === 4) { x.posted = today(); MW.util.toast('مبروك النشر 🎉'); } vibrate(15); },
      del: MW.listAct.del,
      add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; w.lastP = f.p.value; (w.items = w.items || []).push({ id: uid(), t, p: f.p.value, s: w.view || 0, at: today() }); }
    }
  });

  // 2) جدول النشر: الأسبوع الجاي
  MW.register('ccal', {
    cat: 'creator', name: 'جدول النشر', icon: 'week', hue: '#7fb8ff', hint: 'وش بتنشر كل يوم هالأسبوع وعلى أي منصة', title: 'جدول النشر',
    init: w => { w.items = []; },
    render: w => {
      const d0 = new Date(); d0.setHours(0, 0, 0, 0);
      const ds = [...Array(7)].map((_, i) => { const d = new Date(d0); d.setDate(d.getDate() + i); return d; });
      const dn = (d, i) => i === 0 ? 'اليوم' : i === 1 ? 'بكرة' : DAYN[d.getDay()];
      const its = (w.items || []).filter(x => x.d >= ymd(d0)), wk = its.filter(x => x.d <= ymd(ds[6])), done = wk.filter(x => x.done).length;
      return {
        meta: wk.length ? NUM(done) + ' من ' + NUM(wk.length) + ' انتشر' : '',
        html: '<div class="cx-cal">' + ds.map((d, i) => { const k = ymd(d), day = its.filter(x => x.d === k); return '<div class="cx-day' + (i === 0 ? ' today' : '') + '"><div class="cx-dn"><b>' + dn(d, i) + '</b><small>' + NUM(d.getDate()) + '/' + NUM(d.getMonth() + 1) + '</small></div><div class="cx-posts">' +
          (day.length ? day.map(x => '<span class="cx-post' + (x.done ? ' done' : '') + '">' + plg(x.p, 1) + '<button type="button" data-a="tog" data-id="' + x.id + '" title="انتشر؟">' + esc(x.t) + '</button>' + xb('del', x.id) + '</span>').join('') : '<span class="cx-free">فاضي</span>') + '</div></div>'; }).join('') + '</div>' +
          '<form class="w-form cx-f" data-a="add"><select class="w-in cx-sel" name="d" aria-label="اليوم">' + ds.map((d, i) => '<option value="' + ymd(d) + '">' + dn(d, i) + '</option>').join('') + '</select>' + plSel('p', w.lastP || 'tiktok') +
          '<input class="w-in" name="t" placeholder="وش بتنشر؟" aria-label="عنوان المنشور"><button class="wb ic" aria-label="إضافة">' + I('plus') + '</button></form>'
      };
    },
    act: { tog: MW.listAct.tog, del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; w.lastP = f.p.value; (w.items = w.items || []).push({ id: uid(), t, d: f.d.value, p: f.p.value, done: false }); w.items.sort((a, b) => a.d < b.d ? -1 : 1); } }
  });

  // 3) بنك الهوكات
  MW.register('hooks', {
    cat: 'creator', name: 'بنك الهوكات', icon: 'bolt', hue: '#ffd28a', hint: 'جمل افتتاحية تشد من أول ثانية، تنسخها بضغطة', title: 'بنك الهوكات',
    init: w => { w.items = [{ id: uid(), t: 'لا تسوي هالغلطة إذا كنت…' }, { id: uid(), t: 'جربت هالشي 7 أيام، وهذي النتيجة' }, { id: uid(), t: '3 أشياء تمنيت أحد قالها لي قبل' }]; },
    render: w => ({
      meta: NUM((w.items || []).length),
      html: '<ul class="w-list cx-hk">' + (w.items || []).map(x => '<li><button type="button" class="cx-cp" data-a="cp" data-id="' + x.id + '" title="انسخ"><span>' + esc(x.t) + '</span><small>انسخ</small></button>' + xb('del', x.id) + '</li>').join('') + '</ul>' +
        '<form class="w-form" data-a="add"><input class="w-in" name="t" placeholder="هوك جديد…" aria-label="هوك جديد"><button class="wb ic" aria-label="إضافة">' + I('plus') + '</button></form>'
    }),
    act: { cp: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) copy(x.t); return false; }, del: MW.listAct.del, add: (w, f) => { const t = f.t.value.trim(); if (!t) return false; (w.items = w.items || []).unshift({ id: uid(), t }); } }
  });

  // 4) الإعلانات والتعاونات
  const DST = ['تفاوض', 'متفقين', 'سلّمت', 'انقبض ✓'];
  MW.register('deals', {
    cat: 'creator', name: 'الإعلانات والتعاونات', icon: 'handshake', hue: '#7be0a6', hint: 'كل إعلان: المبلغ، موعد التسليم، وانقبض ولا لا', title: 'إعلاناتي',
    init: w => { w.items = []; },
    render: w => {
      const its = w.items || [], paid = its.filter(x => x.st === 3).reduce((s, x) => s + (+x.amt || 0), 0), wait = its.filter(x => x.st < 3).reduce((s, x) => s + (+x.amt || 0), 0), open = its.filter(x => x.st < 3).length;
      return {
        meta: open ? NUM(open) + ' شغالة' : '',
        html: (its.length ? '<div class="cx-tot"><div><small>انقبض</small><b>' + MW.util.money(paid) + '</b></div><div><small>باقي ينقبض</small><b>' + MW.util.money(wait) + '</b></div></div>' : '') +
          '<ul class="w-list cx-dl">' + its.map(x => { const dl = x.due ? MW.util.days(new Date(), x.due + 'T00:00') : null; return '<li class="st' + x.st + '"><span class="cx-dlt"><b>' + esc(x.brand) + '</b><small>' + (x.amt ? MW.util.money(+x.amt) : '') + (dl != null && x.st < 2 ? ' · ' + (dl < 0 ? 'متأخر ' + MW.util.dn(-dl) : dl === 0 ? 'التسليم اليوم' : 'التسليم بعد ' + MW.util.dn(dl)) : '') + '</small></span><button type="button" class="cx-st" data-a="st" data-id="' + x.id + '" title="غيّر الحالة">' + DST[x.st] + '</button>' + xb('del', x.id) + '</li>'; }).join('') + '</ul>' +
          '<form class="w-form cx-f" data-a="add"><input class="w-in" name="b" placeholder="البراند" aria-label="البراند"><input class="w-in" name="a" type="number" min="0" inputmode="numeric" placeholder="المبلغ" aria-label="المبلغ" style="width:90px">' + MW.util.dateIn('name="d"', '', 'موعد التسليم') + '<button class="wb ic" aria-label="إضافة">' + I('plus') + '</button></form>'
      };
    },
    act: { st: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (!x) return false; x.st = (x.st + 1) % 4; if (x.st === 3) MW.util.toast('انقبض 💸'); }, del: MW.listAct.del,
      add: (w, f) => { const b = f.b.value.trim(); if (!b) return false; (w.items = w.items || []).push({ id: uid(), brand: b, amt: +f.a.value || 0, due: f.d.value, st: 0 }); } }
  });

  // 5) سكربت المقطع + ملقّن
  const words = s => (String(s || '').trim().match(/\S+/g) || []).length;
  function prompter(text) {
    const o = document.createElement('div'); o.className = 'cx-tp'; let sp = 1.2, run = true, y = 0, raf;
    o.innerHTML = '<div class="cx-tp-t"></div><div class="cx-tp-c"><button type="button" data-k="slow" aria-label="أبطأ">−</button><button type="button" data-k="pp">إيقاف</button><button type="button" data-k="fast" aria-label="أسرع">+</button><button type="button" data-k="x">إغلاق</button></div>';
    o.querySelector('.cx-tp-t').textContent = text; document.body.appendChild(o);
    const t = o.querySelector('.cx-tp-t'); y = innerHeight * .45;
    const step = () => { if (!o.isConnected) return; if (run) { y -= sp; t.style.transform = 'translateY(' + y + 'px)'; } if (-y < t.offsetHeight) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    const bye = () => { cancelAnimationFrame(raf); o.remove(); removeEventListener('keydown', esc1, true); }, esc1 = e => { if (e.key === 'Escape') { e.stopPropagation(); bye(); } };
    addEventListener('keydown', esc1, true);
    o.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; if (k === 'x') bye(); if (k === 'pp') { run = !run; b.textContent = run ? 'إيقاف' : 'كمّل'; } if (k === 'fast') sp = Math.min(5, sp + .4); if (k === 'slow') sp = Math.max(.3, sp - .4); };
  }
  MW.register('script', {
    cat: 'creator', name: 'سكربت المقطع', icon: 'note', hue: '#b4a0e6', hint: 'الهوك والمحتوى والختام، مع مدة المقطع وملقّن يمشي معك', title: 'السكربت',
    init: w => { w.hook = ''; w.body = ''; w.cta = ''; },
    render: w => {
      const n = words(w.hook) + words(w.body) + words(w.cta), sec = Math.round(n / 2.5);
      return {
        meta: n ? '≈ ' + (sec >= 60 ? NUM(Math.floor(sec / 60)) + ':' + NUM(String(sec % 60).padStart(2, '0')) + ' د' : NUM(sec) + ' ث') : '',
        html: '<label class="cx-lb">الهوك (أول 3 ثواني)<textarea class="w-in" rows="2" data-a="f" data-k="hook" data-on="input" placeholder="جملة تشد…">' + esc(w.hook || '') + '</textarea></label>' +
          '<label class="cx-lb">المحتوى<textarea class="w-in" rows="4" data-a="f" data-k="body" data-on="input" placeholder="النقاط الأساسية…">' + esc(w.body || '') + '</textarea></label>' +
          '<label class="cx-lb">الختام<textarea class="w-in" rows="2" data-a="f" data-k="cta" data-on="input" placeholder="تابعني عشان…">' + esc(w.cta || '') + '</textarea></label>' +
          '<div class="w-row sp"><small class="w-sub">' + NUM(n) + ' كلمة</small><span class="w-row"><button type="button" class="wb sm ghost" data-a="clr">سكربت جديد</button><button type="button" class="wb sm" data-a="tp">' + I('play') + ' الملقّن</button></span></div>'
      };
    },
    act: { f: (w, el) => { w[el.dataset.k] = el.value; return 'quiet'; }, clr: w => { if (!confirm('تبدأ سكربت جديد؟')) return false; w.hook = w.body = w.cta = ''; },
      tp: w => { const t = [w.hook, w.body, w.cta].filter(Boolean).join('\n\n'); if (!t.trim()) { MW.util.toast('اكتب السكربت أول'); return false; } prompter(t); return false; } }
  });

  // 6) الهاشتاقات
  MW.register('hashtags', {
    cat: 'creator', name: 'هاشتاقاتي', icon: 'hash', hue: '#61c5d1', hint: 'مجموعات هاشتاقات جاهزة تنسخها بضغطة', title: 'هاشتاقاتي',
    init: w => { w.items = []; },
    render: w => ({
      meta: '',
      html: '<div class="cx-hs">' + ((w.items || []).length ? w.items.map(x => '<div class="cx-h"><div class="w-row sp"><b>' + esc(x.n) + '</b><span class="w-row"><button type="button" class="wb sm" data-a="cp" data-id="' + x.id + '">انسخ</button>' + xb('del', x.id) + '</span></div><p dir="auto">' + esc(x.t) + '</p></div>').join('') : '<div class="w-empty">سوّ مجموعة لكل نوع محتوى، مثلاً: «طبخ» أو «سفر»</div>') + '</div>' +
        '<form class="w-form cx-f" data-a="add"><input class="w-in" name="n" placeholder="اسم المجموعة" style="width:120px" aria-label="اسم المجموعة"><input class="w-in" name="t" placeholder="الهاشتاقات" dir="auto" aria-label="الهاشتاقات"><button class="wb ic" aria-label="إضافة">' + I('plus') + '</button></form>'
    }),
    act: { cp: (w, el) => { const x = w.items.find(i => i.id === el.dataset.id); if (x) copy(x.t); return false; }, del: MW.listAct.del,
      add: (w, f) => { let t = f.t.value.trim(); if (!t) return false; t = t.split(/[\s,،]+/).filter(Boolean).map(s => s[0] === '#' ? s : '#' + s).join(' '); (w.items = w.items || []).push({ id: uid(), n: f.n.value.trim() || 'مجموعة', t }); } }
  });

  // 7) هدف المتابعين
  MW.register('fgoal', {
    cat: 'creator', name: 'هدف المتابعين', icon: 'flag', hue: '#ff9a62', hint: 'كم باقي على هدفك ومتى توصله بسرعتك الحالية', title: 'هدفي',
    init: w => { w.target = 10000; w.cur = 0; },
    render: (w, ctx) => {
      const fw = (ctx.D.widgets || []).find(x => x.type === 'followers' && (x.items || []).some(a => a.n != null));
      const cur = fw ? fw.items.reduce((s, a) => s + (+a.n || 0), 0) : (+w.cur || 0), wk = fw ? fw.items.reduce((s, a) => s + growth(a, 7), 0) : 0;
      const tg = +w.target || 0, left = Math.max(0, tg - cur), eta = wk > 0 && left ? Math.ceil(left / wk * 7) : null;
      return {
        meta: tg ? NUM(Math.min(100, Math.round(cur / tg * 100))) + '%' : '',
        html: '<div class="w-big">' + short(cur) + '<small>من ' + short(tg) + '</small></div>' + MW.util.bar(cur, tg, 'var(--wc)') +
          '<p class="w-sub">' + (!left ? 'وصلت هدفك 🎉 حط هدف أكبر' : 'باقي ' + short(left) + (eta ? ' · توصله تقريباً بعد ' + (eta > 60 ? (n => n === 2 ? 'شهرين' : n + (n <= 10 ? ' شهور' : ' شهر'))(Math.round(eta / 30)) : MW.util.dn(eta)) + ' بسرعتك الحالية' : '')) + '</p>' +
          '<div class="w-row"><label class="w-row w-sub">الهدف<input type="number" min="1" class="w-in" style="width:110px" data-a="tg" value="' + (tg || '') + '"></label>' +
          (fw ? '<small class="w-src">العدد يجي من قسم «متابعيني»</small>' : '<label class="w-row w-sub">عندك الحين<input type="number" min="0" class="w-in" style="width:110px" data-a="cur" value="' + (w.cur || '') + '"></label>') + '</div>'
      };
    },
    act: { tg: (w, el) => { w.target = Math.max(1, +el.value || 0); }, cur: (w, el) => { w.cur = Math.max(0, +el.value || 0); } }
  });
})();
