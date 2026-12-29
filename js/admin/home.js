/* Gavhar boshqaruvi: bosh sahifa va hisobotlar. Bugungi raqamlar ochiq turgan ro‘yxatdan, o‘tgan kunlar serverdan olinadi */
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const dayName = (d, year) => { const [y, m, n] = d.split('-').map(Number); return `${n}-${MONTHS[m - 1]}${year ? ` ${y}` : ''}`; };
const plus = (d, by) => new Date(Date.parse(d + 'T00:00:00Z') + by * 864e5).toISOString().slice(0, 10);
const compact = n => { const cut = v => String(Math.round(v * 10) / 10).replace('.', ','); return n >= 1e9 ? cut(n / 1e9) + ' mlrd' : n >= 1e6 ? cut(n / 1e6) + ' mln' : n >= 1e3 ? cut(n / 1e3) + ' ming' : String(n); };

const SPANS = { today: ['Bugun', 0, 0, 'Kecha shu vaqtgacha'], yesterday: ['Kecha', 1, 1, 'Undan oldingi kun'], week: ['7 kun', 6, 0, 'Oldingi 7 kun'], month: ['30 kun', 29, 0, 'Oldingi 30 kun'], year: ['1 yil', 364, 0, 'Oldingi yil'] };
let period = { home: 'today', reports: 'week', flow: 'month' }, own = {}, books = {}, shelf = new Map();
const rangeOf = where => { const today = feed.today; if (own[where]) return own[where]; const [, a, b] = SPANS[period[where]]; return [plus(today, -a), plus(today, -b)]; };

/* Hisobot 2 daqiqa eslab turiladi: ekran ochiq tursa ham baza band bo‘lmaydi */
const readBook = async (where, again) => {
  const [a, b] = rangeOf(where), key = a + b, had = shelf.get(key);
  if (had && !again && (Date.now() - had.at < 120000 || had.known === feed.known)) { books[where] = had.out; return; }
  if (books[where + 'busy'] === key) return;
  books[where + 'busy'] = key;
  try {
    const known = feed.known, out = await call('report', { from: a, to: b });
    shelf.set(key, { at: Date.now(), known, out });
    if (rangeOf(where).join('') === key) books[where] = out;
    books[where + 'bad'] = '';
  } catch (e) { books[where + 'bad'] = why(e); }
  books[where + 'busy'] = '';
  if (tab === where) draw();
};
/* Bugungi kun ekrandagi ro‘yxatdan sanaladi: raqam buyurtma kelishi bilan o‘zgaradi */
const bookOf = where => {
  readBook(where);
  const [a, b] = rangeOf(where), out = books[where]?.from === a && books[where].to === b ? books[where] : null;
  if (a !== b || a !== feed.today) return out;
  const now = window.SUMS.day(feed.orders, feed.bills);
  return { from: a, to: b, days: [[a, now.n, now.sum]], ...out, now };
};

const against = (now, was, name) => {
  if (was === undefined) return '';
  if (was === null) return 'Solishtirish uchun undan oldingi davr hali yo‘q.';
  if (!was.sum) return `${name} savdo bo‘lmagan.`;
  const p = Math.round((now - was.sum) / was.sum * 100);
  return p === 0 ? `${name} bilan bir xil: ${money(was.sum)}.` : `${name} ${money(was.sum)} edi, <b class="${p > 0 ? 'up' : 'down'}">${p > 0 ? '▲' : '▼'} ${Math.abs(p)}% ${p > 0 ? 'ko‘p' : 'kam'}</b>`;
};

/* ---------- Ustunli chizma: bitta qator, soat, kun yoki oy bo‘yicha ---------- */
const nice = top => { const k = 10 ** Math.floor(Math.log10(top || 1)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(x => x * k).find(x => x >= top) || 10 * k; };
const lateHour = k => +k < 4 ? +k + 24 : +k, hourName = k => `${k}:00 – ${(+k + 1) % 24}:00`;
const columnsOf = b => {
  if (b.from === b.to) {
    /* Ish kuni soat 4 dan 4 gacha: yarim tundan keyingi soatlar oxirida turadi */
    const h = b.now.h, used = Object.keys(h).map(lateHour), from = Math.min(10, ...used), to = Math.max(22, ...used);
    return { by: 'soat', rows: Array.from({ length: to - from + 1 }, (_, i) => { const k = (from + i) % 24, r = h[k] || [0, 0]; return [String(k).padStart(2, '0'), r[1], r[0], hourName(k)]; }) };
  }
  if (b.days.length <= 62) return { by: 'kun', rows: b.days.map(([d, n, sum]) => [String(+d.slice(8)), sum, n, dayName(d)]) };
  const m = new Map();
  for (const [d, n, sum] of b.days) { const k = d.slice(0, 7), r = m.get(k) || [0, 0]; m.set(k, [r[0] + n, r[1] + sum]); }
  return { by: 'oy', rows: [...m].map(([k, r]) => [SHORT[+k.slice(5) - 1], r[1], r[0], `${MONTHS[+k.slice(5) - 1]} ${k.slice(0, 4)}`]) };
};
const chart = (b, title) => {
  const { by, rows } = columnsOf(b), peak = Math.max(...rows.map(r => r[1]));
  if (!peak) return `<figure class="plot"><figcaption>${title}</figcaption><p class="none">Bu davrda savdo yo‘q.</p></figure>`;
  const top = nice(peak), every = rows.length > 40 ? 7 : rows.length > 16 ? 3 : 1, best = rows.findIndex(r => r[1] === peak);
  return `<figure class="plot"><figcaption>${title}, ${by} bo‘yicha</figcaption>
    <div class="cols" style="--n:${rows.length}"><div class="grid" aria-hidden="true">${[1, .5, 0].map(k => `<span style="--at:${k}">${k ? compact(top * k) : '0'}</span>`).join('')}</div>
    ${rows.map((r, i) => `<div class="col${i === best ? ' best' : ''}${i < 2 ? ' first' : i > rows.length - 3 ? ' last' : ''}" tabindex="0" role="img" aria-label="${r[3]}: ${money(r[1])}, ${r[2]} ta buyurtma"><i style="--h:${r[1] / top}">${i === best ? `<em>${compact(r[1])}</em>` : ''}</i><small>${i % every ? '' : r[0]}</small><span class="tip"><b>${money(r[1])}</b>${r[2]} ta buyurtma<br>${r[3]}</span></div>`).join('')}</div>
    <details class="asrows" data-keep="table"${kept.has('table') ? ' open' : ''}><summary>Jadvalda ko‘rish</summary><table><thead><tr><th>${by[0].toUpperCase() + by.slice(1)}</th><th>Buyurtma</th><th>Savdo, so‘m</th></tr></thead><tbody>${rows.filter(r => r[2]).map(r => `<tr><td>${r[3]}</td><td>${r[2]}</td><td>${num(r[1])}</td></tr>`).join('')}</tbody></table></details></figure>`;
};
const kept = new Set();
document.addEventListener('toggle', e => { const k = e.target.dataset?.keep; if (k) { if (e.target.open) kept.add(k); else kept.delete(k); } }, true);

const spans = (where, list) => `<div class="spans" role="group" aria-label="Davr">${list.map(k => `<button type="button" data-span="${k}" data-f="span${k}" aria-pressed="${period[where] === k && !own[where]}">${SPANS[k][0]}</button>`).join('')}</div>`;
CLICK.span = el => { period[tab] = el.dataset.span; delete own[tab]; draw(); };
const whenBar = where => { const [a, z] = rangeOf(where); return `<div class="when">${spans(where, ['today', 'yesterday', 'week', 'month', 'year'])}<label class="day">Dan <input type="date" id="from" data-f="from" value="${a}" min="2026-12-01" max="${feed.today}"></label><label class="day">gacha <input type="date" id="to" data-f="to" value="${z}" min="2026-12-01" max="${feed.today}"></label></div>`; };

/* ---------- Bosh sahifa ---------- */
const best = (now, count) => Object.entries(now.i).filter(([, r]) => r[0]).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]).slice(0, count);
VIEWS.home = {
  name: 'Bosh sahifa', icon: 'home', part: 0, who: ['owner'], quick: true,
  draw() {
    const b = bookOf('home'), k = period.home, on = hallNow(), cook = feed.orders.filter(o => o.k === 'order' && o.st === 'new').length;
    const go = (to, n, text, hot) => `<li><button type="button" data-tab="${to}"${hot && n ? ' class="hot"' : ''}><b>${n}</b><span>${text}</span></button></li>`;
    const recent = feed.orders.filter(o => o.k === 'order').slice(0, 6), top = b ? best(b.now, 6) : [], most = top[0]?.[1][0] || 1;
    paint(`<div class="head"><h1>${k === 'today' ? `Bugun, ${dayName(feed.today)}` : k === 'yesterday' ? `Kecha, ${dayName(plus(feed.today, -1))}` : `Oxirgi ${SPANS[k][0]}`}</h1>${spans('home', ['today', 'yesterday', 'week', 'month'])}</div>
      ${live.tb ? '' : `<p class="tip">Boshlash uchun stollar sonini kiriting: zal va QR kodlar shunga qarab tuziladi. <button type="button" class="link" data-tab="settings">Sozlamalarni ochish</button></p>`}
      <div class="home"><section class="sales" aria-label="Savdo">${b ? `<p class="hero">${money(b.now.sum)}</p><p class="vs">${against(b.now.sum, b.was, SPANS[k][3])}</p>
        <dl class="facts"><div><dt>Buyurtmalar</dt><dd>${num(b.now.n)}</dd></div><div><dt>O‘rtacha chek</dt><dd>${b.now.n ? money(b.now.sum / b.now.n) : 'yo‘q'}</dd></div><div><dt>Bekor qilingan</dt><dd>${b.now.no}${b.now.no ? ` <small>${money(b.now.noSum)}</small>` : ''}</dd></div></dl>
        ${chart(b, 'Savdo')}` : wait('home')}</section>
      <section class="nowbox"><h2>Hozir</h2><ul>${go('hall', on.busy, `stol band, jami ${on.all} ta`)}${go('hall', on.call, 'stol ofitsiant chaqiryapti', true)}${go('kitchen', cook, 'buyurtma pishirishni kutyapti', true)}${go('hall', on.ready, 'stolga taom tayyor', true)}</ul></section>
      <section class="top"><h2>Ko‘p sotilgan</h2>${top.length ? `<ol>${top.map(([id, r]) => { const x = dishOf(+id); return `<li><span class="th">${x?.r ? `<img src="${thumb(+id)}" alt="" loading="lazy">` : ''}</span><span class="nm"><b>${nameOf([+id, 0, 0, r[2]])}</b><i style="--w:${r[0] / most}"></i></span><span class="many"><b>${num(r[0])} ta</b>${money(r[1])}</span></li>`; }).join('')}</ol>` : '<p class="none">Bu davrda hali hech narsa sotilmagan.</p>'}</section>
      <section class="last"><h2>Oxirgi buyurtmalar</h2>${recent.length ? `<ul>${recent.map(o => `<li><time>${clock(o.at)}</time><b>${esc(o.t)}-stol</b><span>${o.cl ? 'Hisobi yopilgan' : STATE[o.st]}</span><i>${money(full(o))}</i></li>`).join('')}</ul><button type="button" class="quiet" data-tab="orders">Hammasini ko‘rish</button>` : '<p class="none">Bugun hali buyurtma bo‘lmadi.</p>'}</section></div>`);
  },
};
const wait = where => books[where + 'bad'] ? `<p class="none">${esc(books[where + 'bad'])} <button type="button" class="link" data-retry="${where}">Qayta yuklash</button></p>` : '<p class="none">Hisoblanmoqda…</p>';
CLICK.retry = el => { books[el.dataset.retry + 'bad'] = ''; readBook(el.dataset.retry, true); draw(); };

/* ---------- Hisobotlar ---------- */
let look = 'dishes', all = false;
const LOOKS = { dishes: 'Taomlar', tables: 'Stollar', staff: 'Kim kiritgan', hours: 'Soatlar', pay: 'To‘lov turi' };
const UNIT = { dishes: 'Soni', pay: 'Hisob' };
const lookRows = now => ({
  dishes: () => Object.entries(now.i).map(([id, r]) => [r[2] || (names.get(+id) ? tell(names.get(+id).n) : '№ ' + id), r[0], r[1]]).sort((a, b) => b[2] - a[2]),
  tables: () => Object.entries(now.t).map(([k, r]) => [`${k}-stol`, r[0], r[1]]).sort((a, b) => b[2] - a[2]),
  staff: () => Object.entries(now.w).map(([k, r]) => [k || 'Mehmon o‘zi (sayt yoki bot)', r[0], r[1]]).sort((a, b) => b[2] - a[2]),
  hours: () => Object.entries(now.h).sort((a, b) => lateHour(a[0]) - lateHour(b[0])).map(([k, r]) => [hourName(k), r[0], r[1]]),
  pay: () => Object.entries(PAY).filter(([k]) => now.p[k]).map(([k, name]) => [name, now.p[k][0], now.p[k][1]]),
})[look]();
VIEWS.reports = {
  name: 'Hisobotlar', icon: 'chart', part: 0, who: ['owner'],
  open() { all = false; },
  draw() {
    const b = bookOf('reports'), [a, z] = rangeOf('reports');
    const list = b ? lookRows(b.now) : [], sum = list.reduce((x, r) => x + r[2], 0) || 1, cut = all ? list : list.slice(0, 15);
    paint(`<div class="head"><h1>Hisobotlar</h1><p>${a === z ? dayName(a, true) : `${dayName(a, true)} – ${dayName(z, true)}`}</p>
        <button type="button" class="btn line small" data-csv${b?.now.n ? '' : ' disabled'}>Excel uchun yuklash</button></div>
      ${whenBar('reports')}
      ${b ? `<section class="sales"><p class="hero">${money(b.now.sum)}</p><p class="vs">${against(b.now.sum, b.was, own.reports ? 'Oldingi shuncha kunda' : SPANS[period.reports][3])}</p>
        <dl class="facts"><div><dt>Buyurtmalar</dt><dd>${num(b.now.n)}</dd></div><div><dt>O‘rtacha chek</dt><dd>${b.now.n ? money(b.now.sum / b.now.n) : 'yo‘q'}</dd></div><div><dt>Tayyorlash vaqti</dt><dd>${b.now.c[0] ? `${Math.round(b.now.c[1] / b.now.c[0])} daqiqa` : 'yo‘q'}</dd></div><div><dt>Ofitsiant chaqirilgan</dt><dd>${num(b.now.call)} marta</dd></div><div><dt>Bekor qilingan</dt><dd>${b.now.no}${b.now.no ? ` <small>${money(b.now.noSum)}</small>` : ''}</dd></div></dl>${chart(b, 'Savdo')}</section>
      <section class="split"><div class="spans" role="group" aria-label="Kesim">${Object.entries(LOOKS).map(([k, n]) => `<button type="button" data-look="${k}" data-f="look${k}" aria-pressed="${look === k}">${n}</button>`).join('')}</div>
        ${list.length ? `<table class="sheet"><thead><tr><th>${look === 'staff' ? 'Kim' : LOOKS[look].replace(/lar$/, '')}</th><th>${UNIT[look] || 'Buyurtma'}</th><th>Savdo, so‘m</th><th>Ulushi</th></tr></thead><tbody>${cut.map(r => `<tr><td>${esc(r[0])}</td><td>${num(r[1])}</td><td>${num(r[2])}</td><td>${r[2] / sum < .001 ? '0%' : `${String(Math.round(r[2] / sum * 1000) / 10).replace('.', ',')}%`}</td></tr>`).join('')}</tbody></table>${list.length > cut.length ? `<button type="button" class="quiet" data-all>Hammasini ko‘rsatish: ${list.length} ta</button>` : ''}
        ${look === 'dishes' && b.now.sum !== list.reduce((x, r) => x + r[2], 0) ? '<p class="hint">Taomlar summasiga xizmat to‘lovi kirmagan.</p>' : ''}${look === 'pay' ? `<p class="hint">Faqat yopilgan hisoblar. ${b.now.sum > sum ? `Yana ${money(b.now.sum - sum)} savdoning hisobi hali yopilmagan.` : ''}</p>` : ''}` : `<p class="none">${look === 'pay' ? 'Bu davrda yopilgan hisob yo‘q.' : 'Bu davrda savdo yo‘q.'}</p>`}</section>` : wait('reports')}`);
  },
};
CLICK.look = el => { look = el.dataset.look; all = false; draw(); };
CLICK.all = () => { all = true; draw(); };
document.addEventListener('change', e => {
  if (e.target.id !== 'from' && e.target.id !== 'to') return;
  let [a, z] = rangeOf(tab);
  if (!e.target.value) return;
  if (e.target.id === 'from') { a = e.target.value; if (a > z) z = a; } else { z = e.target.value; if (z < a) a = z; }
  if (z > feed.today) z = feed.today;
  if (a > z) a = z;
  own[tab] = [a, z]; draw();
});
/* Excel ochadigan jadval: ; bilan ajratilgan, boshida BOM. = + - @ bilan boshlangan nom formula bo‘lib ketmasin */
const saveCsv = (list, name) => {
  const cell = v => typeof v === 'number' ? String(v) : `"${String(v).replace(/^(?=[=+\-@\t])/, "'").replace(/"/g, '""')}"`;
  saveFile(new Blob(['\ufeff' + list.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), name);
};
CLICK.csv = () => {
  const b = bookOf('reports'); if (!b) return;
  const out = [];
  const part = (name, head, list) => { out.push([name], head, ...list, []); };
  const n = b.now, was = look;
  part('Gavhar hisoboti', ['Davr', `${b.from} – ${b.to}`], [['Savdo, so‘m', n.sum], ['Buyurtmalar', n.n], ['O‘rtacha chek, so‘m', n.n ? Math.round(n.sum / n.n) : 0], ['Bekor qilingan buyurtmalar', n.no], ['Bekor qilingan summa, so‘m', n.noSum], ['Ofitsiant chaqirilgan', n.call]]);
  if (b.from !== b.to) part('Kunlar', ['Kun', 'Buyurtma', 'Savdo, so‘m'], b.days);
  for (const k of Object.keys(LOOKS)) { look = k; part(LOOKS[k], ['Nomi', UNIT[k] || 'Buyurtma', 'Savdo, so‘m'], lookRows(n)); }
  look = was;
  saveCsv(out, `gavhar-hisobot-${b.from}${b.from === b.to ? '' : `-${b.to}`}.csv`);
};
const saveFile = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
