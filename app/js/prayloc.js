/* مدينة مواقيت الصلاة: يختارها صاحب الموقع، والحساب بطريقة أم القرى لموقعها وتوقيتها */
(function () {
  const S = window.Store, $ = s => document.querySelector(s);
  function tzOffset(tz) { // فرق التوقيت الحين (يتغير مع التوقيت الصيفي)
    try { const d = new Date(), p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(d).forEach(x => { p[x.type] = +x.value; }); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(d / 60000) * 60000) / 900000) / 4; } catch (e) { return 3; }
  }
  function apply() {
    const c = S.data.city;
    if (c && c.lat != null) Prayer.setLoc({ lat: c.lat, lng: c.lng, tz: c.zone ? tzOffset(c.zone) : c.tz != null ? c.tz : 3 }); else Prayer.setLoc(null);
    const info = $('#cityInfo'); if (info) info.textContent = 'مواقيت الصلاة لـ' + (c && c.name ? c.name : 'مكة المكرمة') + '. الحساب بطريقة أم القرى الرسمية.';
    const inp = $('#cityInput'); if (inp && document.activeElement !== inp) inp.value = c && c.name ? c.name : '';
    const h = document.querySelector('.pray-card .panel-h h2'); if (h) h.dataset.city = c && c.name ? c.name : '';
  }
  const say = t => window.MW && MW.util ? MW.util.toast(t) : alert(t);
  function save(e) {
    e && e.preventDefault();
    const q = $('#cityInput').value.trim(); if (!q) { S.data.city = null; S.save(); apply(); return; }
    fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=ar&name=' + encodeURIComponent(q)).then(r => r.json()).then(j => {
      const r = j.results && j.results[0]; if (!r) { say('ما لقيت المدينة، جرّب اسم ثاني'); return; }
      S.data.city = { name: r.name, lat: +r.latitude.toFixed(4), lng: +r.longitude.toFixed(4), zone: r.timezone, tz: tzOffset(r.timezone) };
      S.save(); apply();
    }).catch(() => say('يحتاج نت عشان أحدد المدينة'));
  }
  document.addEventListener('click', e => { if (e.target.closest('#citySave')) save(e); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'cityInput') save(e); });
  apply(); S.onChange(apply);
})();
