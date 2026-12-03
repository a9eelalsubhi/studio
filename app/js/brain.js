/* ============ عقل مدار: يربط الوكيل الذكي ببيانات الداشبورد وبشريط الأوامر ============
   الوكيل (engine/agent) يفهم وينفذ ويراجع كل شي بفريق وكلاء،
   وهنا نترجم أدواته لبيانات مدار، ونعرض ردوده داخل المحادثة بتصميم مدار نفسه. */
(function () {
  'use strict';
  const S = window.Store, D = () => S.data;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const todayKey = () => ymd(new Date());
  // تصنيفات الوكيل ← تصنيفات مدار
  const CAT = { work: 'project', family: 'social', travel: 'personal', errand: 'personal' };
  const cat = c => CAT[c] || c || 'personal';

  const store = {
    get(k) {
      const d = D();
      if (k === 'events') return d.events;
      if (k === 'tasks') return d.tasks.map(t => Object.assign({ due: t.due || (t.date ? new Date(t.date + 'T00:00').toISOString() : null) }, t));
      if (k === 'habits') return d.habits;
      if (k === 'expenses') return d.expenses || (d.expenses = []);
      if (k === 'notes') return d.notes || [];
      return [];
    },
    expand: (a, b) => S.expand(D().events, a, b),
    profile: () => ({ name: D().name || '' }),
    habitStatus(id) { const h = D().habits.find(x => x.id === id) || {}; return { done: ((D().habitLog[todayKey()] || {})[id]) || 0, target: h.type === 'count' ? (h.target || 8) : 1 }; },
    timerStatus() { const t = D().focus; return t && t.end > Date.now() ? { running: true, label: t.label, leftMin: (t.end - Date.now()) / 60000 } : null; },
    screenStatus() { const s = D().screen = D().screen || { day: '', used: 0, budget: 30 }; if (s.day !== todayKey()) { s.day = todayKey(); s.used = 0; } return s; },
    apply(a) {
      const d = D();
      switch (a.type) {
        case 'event.add': d.events.push(Object.assign({ notes: '' }, a.ev, { cat: cat(a.ev.cat) })); break;
        case 'event.update': { const e = d.events.find(x => x.id === a.id); if (e) Object.assign(e, a.patch, a.patch.cat ? { cat: cat(a.patch.cat) } : {}); break; }
        case 'event.remove': d.events = d.events.filter(x => x.id !== a.id); break;
        case 'task.add': { const t = a.task; d.tasks.push({ id: t.id, title: t.title, done: !!t.done, date: t.due ? ymd(new Date(t.due)) : null, due: t.due || null, remindAt: t.remindAt || null, repeat: t.repeat || undefined, scope: t.scope || 'day', created: t.created || new Date().toISOString() }); break; }
        case 'task.update': { const t = d.tasks.find(x => x.id === a.id); if (t) { Object.assign(t, a.patch); if ('due' in a.patch) t.date = a.patch.due ? ymd(new Date(a.patch.due)) : null; } break; }
        case 'task.remove': d.tasks = d.tasks.filter(x => x.id !== a.id); break;
        case 'habit.log': { const k = todayKey(), h = d.habits.find(x => x.id === a.id); d.habitLog[k] = d.habitLog[k] || {}; const cur = d.habitLog[k][a.id] || 0; d.habitLog[k][a.id] = h && h.type === 'count' ? Math.max(0, cur + a.n) : (a.n > 0 ? 1 : 0); break; }
        case 'expense.add': (d.expenses = d.expenses || []).push(a.exp); break;
        case 'expense.remove': d.expenses = (d.expenses || []).filter(x => x.id !== a.id); break;
        case 'note.add': (d.notes = d.notes || []).push({ id: a.note.id, text: a.note.text, created: a.note.created }); break;
        case 'note.remove': d.notes = (d.notes || []).filter(x => x.id !== a.id); break;
        case 'timer.start': { d.focus = { label: a.label || '', taskId: a.taskId || null, minutes: a.minutes, end: Date.now() + a.minutes * 60000 };
          const fw = (d.widgets || []).find(x => x.type === 'focus'); if (fw) { fw.mode = 'focus'; fw.len = a.minutes; fw.state = 'run'; fw.end = Date.now() + a.minutes * 60000; if (a.taskId) fw.task = a.taskId; } break; }
        case 'timer.stop': { d.focus = null; const fw = (d.widgets || []).find(x => x.type === 'focus'); if (fw) fw.state = 'idle'; break; }
        case 'screen.log': { const s = store.screenStatus(); s.used = Math.max(0, s.used + a.minutes); break; }
        case 'screen.budget': store.screenStatus().budget = a.minutes; break;
      }
      S.save();
    }
  };

  const agent = MadarAgent.create({ store, prayer: window.Prayer });
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SEV = { critical: ['يحتاج حل', 'var(--bad, #ff6b6b)'], warning: ['تنبيه', 'var(--warn, #ffc857)'], info: ['معلومة', 'var(--ink-3)'] };

  // ---------- الصوت: يرد بصوته لما تكلمه بالمايك ----------
  const synth = window.speechSynthesis; let voice = null;
  const pickVoice = () => { if (!synth) return; const vs = synth.getVoices(); voice = vs.find(v => /ar[-_]SA/i.test(v.lang)) || vs.find(v => /^ar/i.test(v.lang)) || null; };
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }
  function speak(text) {
    if (!synth) return; synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[•✓⚠️↩️🎯💧👏👌🌿🤍👋🎉😅✈️]/gu, '').replace(/«|»/g, '').replace(/\n+/g, '. '));
    u.lang = 'ar-SA'; if (voice) u.voice = voice; u.rate = 1.02; synth.speak(u);
  }
  // المقاطعة: أي ضغطة على المايك أو كتابة توقف كلامه
  document.addEventListener('pointerdown', e => { if (synth && synth.speaking && e.target.closest('#mic, #cmd')) synth.cancel(); }, true);

  function proposalCard(p) {
    return '<div class="prop" data-prop="' + p.id + '">' +
      '<b>' + esc(p.title) + '</b>' + (p.detail ? '<small>' + esc(p.detail) + '</small>' : '') +
      (p.options.length > 1 ? '<div class="prop-opts">' + p.options.map((o, i) => '<button type="button" data-opt="' + i + '" class="' + (i === 0 ? 'on' : '') + '">' + esc(o.label) + '</button>').join('') + '</div>' : '') +
      '<div class="acts"><button type="button" data-ok>اعتمد</button><button type="button" data-no>لا</button></div></div>';
  }
  function crewBlock(c) {
    const shown = c.findings.filter(f => f.sev !== 'info').slice(0, 5);
    return (shown.length ? '<div class="finds">' + shown.map(f => '<div class="find" style="--s:' + SEV[f.sev][1] + '"><i></i><span><b>' + esc(f.title) + '</b>' + (f.detail ? '<small>' + esc(f.detail) + '</small>' : '') + '</span></div>').join('') + '</div>' : '') +
      (c.proposals.length ? '<div class="props">' + c.proposals.slice(0, 4).map(proposalCard).join('') + (c.proposals.length > 4 ? '<small class="muted">و' + (c.proposals.length - 4) + ' اقتراحات ثانية، قل «الجاي» أو «اعتمد الكل»</small>' : '') + '</div>' : '') +
      '<small class="muted crew-meta">راجعها ' + (c.stats.agents - 1) + ' وكلاء: ' + c.team.filter(k => k !== 'main').map(k => MadarCrew.AGENTS[k].name.replace('وكيل ', '')).join('، ') + '</small>';
  }

  // أوامر للأقسام نفسها (قبل الوكيل)
  function sectionCmd(text) {
    const t = text.trim();
    let m = /^(?:ضيف|اضف|أضف|حط|سجل|زود)\s+(.+?)\s+(?:في\s+|على\s+|لل|ل|بال)?(?:ال)?(?:مقاضي|قائمه المقاضي|قائمة المقاضي|السوبرماركت|سوبرماركت|البقاله|البقالة|بقاله|بقالة)$/.exec(t) || /^(?:مقاضي|المقاضي)\s*[:：]\s*(.+)$/.exec(t);
    if (m) {
      const d = D(); let w = (d.widgets || []).find(x => x.type === 'shopping');
      if (!w) return '<span class="muted">أضف قسم «قائمة المقاضي» من «تخصيص» وأنا أعبيه لك.</span>';
      const items = [...new Set(m[1].split(/[،,]|\s+و(?!رق|رد|جب|سا|ايت)(?=\S)/).map(s => s.trim()).filter(Boolean))];
      w.items = w.items || []; items.forEach(x => { const o = w.items.find(i => i.t === x); if (o) o.done = false; else w.items.push({ id: S.uid(), t: x, done: false }); }); S.save(); window.MW && MW.refresh();
      return 'ضفت للمقاضي: ' + items.map(esc).join('، ') + ' 🛒';
    }
    return null;
  }

  async function handle(text, ui) {
    const { say } = ui;
    say(esc(text), 'me');
    const sc = sectionCmd(text); if (sc) { say(sc); if (ui.voice) speak(sc.replace(/<[^>]+>/g, '')); return; }
    const r = await agent.handle(text);
    let html = esc(r.reply).replace(/\n/g, '<br>');
    if (r.link && /^https:\/\//.test(r.link.url)) html += '<div class="acts"><a class="act-link" href="' + esc(r.link.url) + '" target="_blank" rel="noopener">' + esc(r.link.label) + ' ↗</a></div>';
    if (r.crew) html = esc(r.crew.reply.split('. ')[0]) + '.' + crewBlock(r.crew);
    const undoable = r.actions && r.actions.length && !r.crew;
    if (undoable) document.querySelectorAll('[data-undo2]').forEach(b => b.closest('.acts').remove()); // التراجع لآخر أمر بس
    const m = say(html + (undoable ? '<div class="acts"><button data-undo2>↩ تراجع</button></div>' : ''));
    if (undoable) m.querySelector('[data-undo2]').onclick = async e => { e.target.closest('.acts').remove(); const u = await agent.handle('تراجع'); say(esc(u.reply)); };
    if (ui.voice) speak(r.crew ? r.crew.reply : r.reply);
    return r;
  }

  // أزرار الاعتماد داخل المحادثة
  document.addEventListener('click', e => {
    const card = e.target.closest('.prop'); if (!card) return;
    const opt = e.target.closest('[data-opt]');
    if (opt) { card.querySelectorAll('[data-opt]').forEach(b => b.classList.toggle('on', b === opt)); return; }
    const id = card.dataset.prop;
    if (e.target.closest('[data-ok]')) {
      const sel = card.querySelector('[data-opt].on'); const r = agent.approve(id, sel ? +sel.dataset.opt : 0);
      card.classList.add('done'); card.querySelector('.acts').innerHTML = '<span class="ok">✓ تم' + (sel ? ': ' + esc(sel.textContent) : '') + '</span>';
    }
    if (e.target.closest('[data-no]')) { agent.reject(id); card.classList.add('done', 'rej'); card.querySelector('.acts').innerHTML = '<span class="muted">تركته</span>'; }
  });

  window.Brain = { handle, agent, store };
})();
