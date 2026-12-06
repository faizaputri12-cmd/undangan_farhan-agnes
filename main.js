const C = CONFIG, $ = s => document.querySelector(s), H = document.documentElement, E = C.events;
const img = (s, c = '', a = '') => `<div class="ph ${c}" ${a ? `data-a="${a}"` : ''}><img src="${s}" alt="" loading="lazy" onerror="this.remove()"></div>`;
const toast = t => { const d = document.createElement('div'); d.id = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3000) };
const n1 = C.groom.nick, n2 = C.bride.nick;

/* ---- isi konten dari config ---- */
document.title = `The Wedding of ${n1} & ${n2}`;
$('#n1').textContent = n1; $('#n2').textContent = n2; $('#cdate').textContent = C.dateShort;
$('#guest').textContent = new URLSearchParams(location.search).get('to') || 'Tamu Undangan';
$('#couple').innerHTML = img(C.couple); $('#cl').innerHTML = img(C.closing);
$('#title').textContent = `${n1} & ${n2}`; $('#dateTxt').textContent = E[0].date;
$('#ar').textContent = C.ayat.arab; $('#arti').textContent = C.ayat.arti; $('#ref').textContent = C.ayat.ref;
$('#prof').innerHTML = [C.groom, C.bride].map((p, i) => `<div class="card" data-a="${i ? 'right' : 'left'}">${img(p.photo, 'box')}<h3>${p.full}</h3><p>${p.parents}</p></div>`).join('');
$('#evt').innerHTML = E.map((e, i) => `<div class="card" data-a="${i ? 'right' : 'left'}"><h3 class="st">${e.name}</h3><p><b>${e.date}</b></p><p>Pukul : ${e.time} - Selesai</p><p>📍</p><b>${e.place}</b><p>${e.addr}</p><a class="btn" href="${e.map}" target="_blank" rel="noopener">Lokasi Acara</a></div>`).join('');
$('#ls').innerHTML = C.story.map((s, i) => `<div class="card" data-a="${i % 2 ? 'right' : 'left'}"><h3 class="st">${s.t}</h3><p>${s.d}</p></div>`).join('');
$('#gal').innerHTML = C.gallery.map((s, i) => img(s, '', ['left', 'zoom', 'right'][i % 3])).join('');
$('#bank').innerHTML = C.bank.map(b => `<div class="card" data-a="up"><b>${b.bank}</b><h3>${b.no}</h3><p>a.n. ${b.name}</p><button class="btn cp" data-n="${b.no}">Salin</button></div>`).join('');
$('#giftTxt').textContent = C.gift || '';
$('#gbtn').onclick = () => { $('#bank').hidden = false; document.querySelectorAll('#bank [data-a]').forEach(e => io.observe(e)) };
$('#end').textContent = `${n1} & ${n2}`; $('#fam').textContent = `Keluarga ${C.groom.parents.replace(/^Putra dari /, '')} · ${C.bride.parents.replace(/^Putri dari /, '')}`;

/* ---- hitung mundur ---- */
const T = new Date(E[0].start).getTime();
const tick = () => { let s = Math.max(0, Math.floor((T - Date.now()) / 1e3));
  $('#cd').innerHTML = [['Hari', 86400], ['Jam', 3600], ['Menit', 60], ['Detik', 1]].map(([l, m]) => { const v = Math.floor(s / m); s %= m; return `<div>${String(v).padStart(2, '0')}<small>${l}</small></div>` }).join('') };
tick(); setInterval(tick, 1000);

/* ---- pengingat: Google Calendar, .ics (alarm H-1), notifikasi ---- */
const fmt = d => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '');
const endOf = e => e.end || new Date(new Date(e.start).getTime() + 3 * 36e5); // tanpa jam selesai: kalender diberi durasi 3 jam
const title = e => `${e.name} ${n1} & ${n2}`;
$('#rem').innerHTML = E.map(e => `<a class="btn" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title(e))}&dates=${fmt(e.start)}/${fmt(endOf(e))}&location=${encodeURIComponent(e.place + ', ' + e.addr)}">📅 ${e.name}</a>`).join('') + '<button class="btn" id="ics">⬇️ File .ics</button><button class="btn" id="notif">🔔 Notifikasi</button>';
$('#ics').onclick = () => {
  const v = E.map((e, i) => `BEGIN:VEVENT\nUID:wed${i}@undangan\nDTSTAMP:${fmt(Date.now())}\nDTSTART:${fmt(e.start)}\nDTEND:${fmt(endOf(e))}\nSUMMARY:${title(e)}\nLOCATION:${e.place}\\, ${e.addr}\nBEGIN:VALARM\nTRIGGER:-P1D\nACTION:DISPLAY\nDESCRIPTION:Besok: ${title(e)}\nEND:VALARM\nEND:VEVENT`).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`BEGIN:VCALENDAR\nVERSION:2.0\n${v}\nEND:VCALENDAR`], { type: 'text/calendar' })); a.download = 'undangan.ics'; a.click() };
const ping = () => { if (!('Notification' in window) || Notification.permission !== 'granted' || !localStorage.rem) return; const h = (T - Date.now()) / 36e5; if (h > 0 && h < 48) new Notification('Pengingat Pernikahan', { body: `${title(E[0])} sebentar lagi. ${E[0].date}, ${E[0].time}` }) };
$('#notif').onclick = () => { if (!('Notification' in window)) return toast('Browser tidak mendukung notifikasi, gunakan kalender'); Notification.requestPermission().then(p => { if (p == 'granted') { localStorage.rem = 1; toast('Pengingat aktif 🔔'); new Notification('Pengingat aktif', { body: `Kami akan mengingatkan Anda sebelum ${E[0].date}` }); ping() } else toast('Izin notifikasi ditolak') }) };
ping();

/* ---- daftar hadir + ucapan (satu form, Google Apps Script) ---- */
let nh = 0, nt = 0;
const post = d => C.api ? fetch(C.api, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(d) }) : Promise.resolve();
const add = (w, top) => { if (!w.nama) return; const d = document.createElement('div'); d.className = 'w'; d.innerHTML = '<b></b> <small></small><p></p>'; const [a, b, c] = d.children;
  a.textContent = w.nama; b.textContent = w.hadir == 'Hadir' ? '✔ Hadir' : '✖ Tidak hadir'; c.textContent = w.pesan || '';
  if (w.hadir == 'Hadir') nh++; else if (w.hadir == 'Tidak Hadir') nt++; $('#nh').textContent = nh; $('#nt').textContent = nt; $('#wl')[top ? 'prepend' : 'append'](d) };
if (C.api) fetch(C.api).then(r => r.json()).then(a => a.reverse().forEach(w => add(w))).catch(() => {});
$('#f').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target), d = { type: 'rsvp', nama: f.get('nama').trim(), hadir: f.get('hadir'), pesan: f.get('pesan').trim() };
  post(d).then(() => { add(d, true); e.target.reset(); toast('Terima kasih, ucapan & konfirmasi terkirim 💌') }).catch(() => toast('Gagal mengirim, coba lagi')) };
$('.wa').onclick = e => open(`https://wa.me/${C.wa.replace(/\D/g, '')}?text=` + encodeURIComponent([...new FormData(e.target.form).entries()].map(([k, v]) => `${k}: ${v}`).join('\n')));

/* ---- salin rekening, bagikan, lightbox ---- */
document.addEventListener('click', e => {
  const c = e.target.closest('.cp'); if (c) navigator.clipboard.writeText(c.dataset.n).then(() => toast('Berhasil disalin ✔'));
  if (e.target.closest('#gal img')) { $('#lb img').src = e.target.src; $('#lb').classList.add('on') } else if (e.target.closest('#lb')) $('#lb').classList.remove('on');
});
$('#share').onclick = () => navigator.share ? navigator.share({ title: document.title, url: location.href }).catch(() => {}) : navigator.clipboard.writeText(location.href).then(() => toast('Link disalin ✔'));

/* ---- musik & siang/malam ---- */
const au = new Audio(C.music); au.loop = true;
const play = () => au.play().then(() => $('#music').classList.add('spin')).catch(() => {});
$('#music').onclick = () => au.paused ? play() : (au.pause(), $('#music').classList.remove('spin'));
const setT = t => { H.dataset.theme = t; $('#theme').textContent = t == 'dark' ? '☀️' : '🌙'; try { localStorage.t = t } catch (e) {} };
setT(localStorage.t || 'light');
$('#theme').onclick = () => setT(H.dataset.theme == 'dark' ? 'light' : 'dark');

/* ---- buka undangan: pintu gebyok mengayun ---- */
$('#open').onclick = () => { $('#cover').classList.add('open'); document.body.classList.remove('lock'); scrollTo(0, 0); play(); setTimeout(() => { $('#cover').remove(); document.body.classList.add('done') }, 3700) };

/* ---- kelopak & kunang-kunang ---- */
for (let i = 0; i < 18; i++) { const p = document.createElement('div'), s = 6 + Math.random() * 10, g = i % 4 == 0; p.className = 'fp' + (g ? ' g' : ''); p.style.cssText = `left:${Math.random() * 100}%;width:${g ? 4 : s}px;height:${g ? 4 : s}px;animation-duration:${8 + Math.random() * 10}s;animation-delay:-${Math.random() * 15}s;--dx:${Math.random() * 120 - 60}px`; document.body.append(p) }

/* ---- animasi saat scroll ---- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .15 });
document.querySelectorAll('[data-a]').forEach(e => { if (!e.closest('[hidden]')) io.observe(e) });

/* ================= BUNGA (vektor, bergoyang) ================= */
const G = (id, a, b, t = 'radialGradient') => `<${t} id="${id}"${t[0] == 'l' ? ' x1="0" y1="0" x2="0" y2="1"' : ''}><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></${t}>`;
const S = (id, body, vb = '-50 -50 100 100') => `<symbol id="${id}" viewBox="${vb}">${body}</symbol>`;
const pet = (n, d) => Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${i * 360 / n})"/>`).join('');
const rose = (id, a, b, c) => S(id, `${G(id + 'g', a, b)}<g fill="url(#${id}g)" stroke="${c}" stroke-width="1.3"><circle r="46"/>${[24, 96, 168, 240, 312].map(r => `<ellipse cy="-27" rx="21" ry="19" transform="rotate(${r})"/>`).join('')}<circle r="22"/><path d="M0-13C13-13 15 3 3 6C-9 8-12-6-2-8" fill="none"/><circle r="8"/></g>`);
const tulip = (id, a, b) => S(id, `${G(id + 'g', a, b, 'linearGradient')}<g fill="url(#${id}g)" stroke="rgba(0,0,0,.22)"><path d="M0 34C-36 30-38-12-27-40C-14-28-6-8 0 34Z"/><path d="M0 34C36 30 38-12 27-40C14-28 6-8 0 34Z"/><path d="M0 38C-24 24-20-30 0-48C20-30 24 24 0 38Z"/></g>`);
const lily = (id, a, b) => S(id, `${G(id + 'g', a, b)}<g fill="url(#${id}g)" stroke="rgba(110,90,80,.35)">${pet(6, 'M0 0C15-10 15-34 0-48C-15-34-15-10 0 0Z')}</g>${Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 60 + 30})"><path d="M0 0V-22" stroke="#e8c96a" stroke-width="1.5"/><circle cy="-23" r="3" fill="#c2561b"/></g>`).join('')}`);
const hydr = id => S(id, `${G(id + 'g', '#ffe3ef', '#e86a9a')}<g fill="url(#${id}g)" stroke="#b8466f" stroke-width=".8">${Array.from({ length: 14 }, (_, i) => { const r = 11 * Math.sqrt(i + .5), a = i * 137.5, q = a * Math.PI / 180; return `<g transform="translate(${(r * Math.cos(q)).toFixed(1)} ${(r * Math.sin(q)).toFixed(1)}) rotate(${a})"><ellipse rx="10" ry="5"/><ellipse rx="5" ry="10"/></g>` }).join('')}</g>`);
const orchid = S('or', `${G('org', '#fff', '#f3dff0')}<g fill="url(#org)" stroke="#c98ab8"><ellipse cx="-25" cy="-4" rx="27" ry="21" transform="rotate(-18 -25 -4)"/><ellipse cx="25" cy="-4" rx="27" ry="21" transform="rotate(18 25 -4)"/><ellipse cy="-30" rx="13" ry="20"/><ellipse cx="-15" cy="26" rx="12" ry="21" transform="rotate(25 -15 26)"/><ellipse cx="15" cy="26" rx="12" ry="21" transform="rotate(-25 15 26)"/></g><ellipse cy="8" rx="9" ry="13" fill="#d6397f"/><circle cy="-4" r="5" fill="#f6c84a"/>`);
const jas = S('fl', `${G('flg', '#fff', '#fbf1d6')}<g fill="url(#flg)" stroke="#d9b45b" stroke-width="1.2">${pet(5, 'M0 0C10-8 10-30 0-40C-10-30-10-8 0 0Z')}</g><circle r="6" fill="#e9c45a"/>`);
const bb = S('bb', `<path d="M0 50V10M0 30L-18 8M0 30L18 6M0 18L-10-14M0 18L12-16" stroke="#6a8c5e" stroke-width="2" fill="none"/><g fill="#fff" stroke="#ddd" stroke-width=".6">${[[0, 6], [-18, 4], [18, 2], [-10, -18], [12, -20], [-24, -4], [24, -8], [0, -8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5"/>`).join('')}</g>`);
const lf = S('lf', `${G('lfg', '#86c46f', '#2d6836', 'linearGradient')}<path d="M30 0C62 30 60 72 30 100C0 72-2 30 30 0Z" fill="url(#lfg)" stroke="#2a5a30"/><path d="M30 10V96" stroke="#e8f5d8" stroke-opacity=".6" fill="none"/>`, '0 0 60 100');
const eu = S('eu', '<ellipse cx="30" cy="50" rx="26" ry="46" fill="#a9c9a4" stroke="#6f9a6a"/><path d="M30 8V92" stroke="#fff" stroke-opacity=".5"/>', '0 0 60 100');
$('#defs').innerHTML = '<defs>' + [rose('rm', '#ffb3cf', '#c2185b', '#7a0f3a'), rose('rc', '#ffe0cf', '#f08a6b', '#b8553c'), rose('rw', '#fff', '#e9dfd0', '#b9a88f'), rose('rp', '#ffe3ea', '#f08fab', '#b85774'), tulip('ty', '#f7c948', '#fff1b8'), tulip('tw', '#fff', '#efe4d2'), tulip('tp', '#f27aa6', '#ffd0df'), lily('lw', '#f9e7a8', '#fff'), lily('lp', '#f48fb1', '#fff'), hydr('hy'), orchid, jas, bb, lf, eu].join('') + '</defs>';

let sd = 11; const R = (a, b) => a + (sd = sd * 16807 % 2147483647) / 2147483647 * (b - a);
const it = (id, x, y, w, rot, bob) => { const h = /^(lf|eu)$/.test(id) ? w * 1.67 : w; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})"><use href="#${id}" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"${bob ? ` class="bob" style="animation-duration:${R(3, 6).toFixed(1)}s;animation-delay:-${R(0, 5).toFixed(1)}s"` : ''}/></g>` };
const pol = (r, t) => [r * Math.cos(t * Math.PI / 180), r * Math.sin(t * Math.PI / 180)];
const BIG = [['rm', 44, 60], ['rp', 44, 60], ['rc', 44, 58], ['rw', 44, 58], ['ty', 40, 54, 30], ['tw', 40, 54, 30], ['tp', 40, 54, 30], ['lw', 54, 70], ['lp', 50, 64], ['or', 46, 60], ['hy', 48, 64], ['hy', 48, 64]];
const big = (x, y, k = 1) => { const b = BIG[Math.floor(R(0, BIG.length))]; return it(b[0], x, y, R(b[1], b[2]) * k, b[3] ? R(-b[3], b[3]) : R(0, 360), 1) };
const corner = s => { sd = s; let h = '', p, t;
  for (let i = 0; i < 26; i++) { t = R(0, 90); p = pol(R(35, 185), t); h += it(i % 3 ? 'lf' : 'eu', ...p, R(26, 42), t + 90 + R(-30, 30)) }
  for (let i = 0; i < 7; i++) { p = pol(R(20, 200), R(0, 90)); h += it('bb', ...p, R(30, 44), R(-40, 40)) }
  for (let i = 0; i < 10; i++) { p = pol(R(35, 125), R(8, 82)); h += big(...p) }
  for (let i = 0; i < 12; i++) { p = pol(R(15, 200), R(0, 90)); h += it('fl', ...p, R(20, 32), R(0, 72), 1) }
  return `<svg viewBox="0 0 240 240">${h}</svg>` };
const vine = (s, V) => { sd = s; const P = (a, b) => V ? [b, a] : [a, b]; let h = `<path d="${V ? 'M0 6C50 36 130-8 190 12' : 'M6 0C36 50-8 130 12 190'}" stroke="#3d6b3a" stroke-width="3" fill="none"/>`;
  for (let i = 0; i < 8; i++) h += it(i % 3 ? 'lf' : 'eu', ...P(R(8, 46), R(5, 185)), R(18, 26), R(-80, 80));
  h += it('bb', ...P(R(10, 46), R(10, 180)), R(24, 32), R(-30, 30));
  h += big(...P(R(16, 32), R(30, 160)), .7);
  for (let i = 0; i < 3; i++) h += it('fl', ...P(R(10, 46), R(5, 185)), R(18, 26), R(0, 72), 1);
  return `<svg viewBox="${V ? '0 0 190 64' : '0 0 64 190'}">${h}</svg>` };
const wide = matchMedia('(min-aspect-ratio:6/5)').matches, nv = Math.ceil(innerHeight / 188) + 1, nw = Math.ceil(innerWidth / 176) + 1;
const seg = (n, f) => Array.from({ length: n }, (_, i) => `<div style="animation-delay:-${(i * .6).toFixed(1)}s">${f(i)}</div>`).join('');
$('#decor').innerHTML = ['vl', 'vr'].map((c, k) => `<div class="vn ${c}">${seg(nv, i => vine(30 + i + k * 40))}</div>`).join('')
  + (wide ? ['ht', 'hb'].map((c, k) => `<div class="hn ${c}">${seg(nw, i => vine(90 + i + k * 40, 1))}</div>`).join('') : '')
  + [['tl', 3], ['tr', 8], ['bl', 15], ['br', 21]].map(([c, s]) => `<div class="cn ${c}">${corner(s)}</div>`).join('')
  + (wide ? [['tc', 33], ['tc c2', 34], ['bc', 35], ['bc c2', 36]].map(([c, s]) => `<div class="cn ${c}" style="width:230px">${corner(s)}</div>`).join('') : '');
