/* Gavhar boshqaruvi: hisobni yopish, kassa va kirim-chiqim */
const { PAY, CATS } = window.SUMS;
/* Gap ichida “naqd”, “karta” kichik harf bilan, Click va Payme esa nom bo‘lgani uchun o‘zgarmaydi */
const payName = k => k === 'app' ? PAY.app : PAY[k].toLowerCase();
const low = p => { const list = Object.entries(p); return list.map(([k, v]) => list.length > 1 ? `${payName(k)} ${num(v)}` : payName(k)).join(', '); };
const ways = p => low(p).replace(/^./, c => c.toUpperCase());
const cashIn = list => list.reduce((a, b) => a + (b.p.cash || 0), 0);
const freshKey = () => Date.now().toString(36) + String(Math.floor(Math.random() * 1e6)).padStart(6, '0');
/* Server yozgandan keyin qaytargan kun: bugungisi hamma ekranga, o‘tgani ochib turilgan ro‘yxatga */
const keepDay = out => { setFeed(out); if (past?.day === out.day) past = out; if (cashDay?.day === out.day) cashDay = out; };

/* ---------- Hisobni yopish oynasi ---------- */
/* job: { t, sum, keys, wait, fee, day } yopish uchun yoki { t, sum, id, p, day } to‘lov turini tuzatish uchun */
let pay = null;
const pickWay = (name, list, on) => `<div class="ways" role="radiogroup" aria-label="To‘lov turi">${list.map(([k, text]) => `<label><input type="radio" name="${name}" value="${k}"${k === on ? ' checked' : ''}><span>${text}</span></label>`).join('')}</div>`;
const openPay = job => {
  const had = Object.keys(job.p || {});
  pay = { ...job, how: had.length > 1 ? 'split' : had[0] || 'cash' }; edit = null;
  $('form').className = 'pay';
  $('form').innerHTML = `<form novalidate data-form="pay"><header><h2 id="form-name">${job.t}-stol${job.id ? ': to‘lov turi' : ' hisobi'}</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
    <div class="body"><div><p class="hero">${money(job.sum)}</p>${job.fee ? `<p class="hint">${job.fee}% xizmat to‘lovi bilan</p>` : ''}</div>
      ${job.wait ? `<p class="tip">Hali berilmagan ${job.wait} ta buyurtma ham yopiladi.</p>` : ''}
      ${pickWay('way', [...Object.entries(PAY), ['split', 'Bo‘lib to‘lash']], pay.how)}<div id="pay-more" class="fields"></div></div>
    <footer><p class="fault" role="alert"></p><button class="btn gold">${job.id ? 'Saqlash' : 'Pul olindi, hisobni yopish'}</button></footer></form>`;
  drawPay();
  if (!$('form').open) $('form').showModal();
  $('form').querySelector('[name="way"]:checked').focus();
};
const drawPay = () => {
  const box = (name, text, v) => `<label><span>${text}</span><input name="${name}" data-money inputmode="numeric" maxlength="13" autocomplete="off" value="${v ? num(v) : ''}"></label>`;
  $('pay-more').innerHTML = pay.how === 'split' ? `<div class="pair">${box('card', PAY.card, pay.p?.card)}${box('app', PAY.app, pay.p?.app)}</div><p class="due"><span>Qolgani naqd</span><b id="pay-left"></b></p>`
    : pay.how === 'cash' && !pay.id ? `${box('gave', 'Mehmon bergan pul, qaytim uchun')}<p class="due"><span>Qaytim</span><b id="pay-left"></b></p>` : '';
  tellPay();
};
const tellPay = () => {
  const left = $('pay-left'); if (!left) return;
  const n = pay.how === 'split' ? pay.sum - digits(field('card').value) - digits(field('app').value) : digits(field('gave').value) - pay.sum;
  const short = n < 0 && (pay.how === 'split' || field('gave').value.trim() !== '');
  left.className = short ? 'down' : '';
  left.textContent = short ? `${money(-n)} ${pay.how === 'split' ? 'ortiq' : 'yetmaydi'}` : n < 0 ? '–' : money(n);
};
/* Mehmon bergan pul yozilgan, lekin hisobga yetmasa, hisob yopilmaydi. Bo‘sh qoldirilsa, aynan hisob summasi olingan deb yoziladi */
const lacks = () => pay.how === 'cash' && !pay.id && field('gave').value.trim() !== '' && digits(field('gave').value) < pay.sum;
const paidNow = () => {
  if (pay.how !== 'split') return { [pay.how]: pay.sum };
  const card = digits(field('card').value), app = digits(field('app').value), cash = pay.sum - card - app;
  return cash < 0 ? null : Object.fromEntries(Object.entries({ cash, card, app }).filter(([, v]) => v));
};
document.addEventListener('change', e => { if (e.target.name === 'way' && pay) { pay.how = e.target.value; $('form').querySelector('.fault').textContent = ''; drawPay(); } });
document.addEventListener('input', e => {
  if (!e.target.closest?.('#form')) return;
  /* Tuzatila boshlagan xato yozuvi ko‘rinib turmasin */
  if (e.target.getAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); $('form').querySelector('.fault').textContent = ''; }
  if (e.target.closest('#pay-more')) tellPay();
  if (e.target.closest('#count-box')) tellCount();
});
SUBMIT.pay = async () => {
  if ($('form').dataset.busy) return;
  const job = pay, p = paidNow(), day = job.day || undefined;
  if (lacks()) return fail('short', 'gave');
  if (!p) return fail('pay', 'card');
  busy(true);
  try {
    keepDay(await call(job.id ? 'repay' : 'bill', job.id ? { id: job.id, p, day } : { keys: job.keys, on: true, sum: job.sum, p, gave: job.how === 'cash' ? digits(field('gave').value) || undefined : undefined, day }));
    busy(false); $('form').close(); if ($('sheet').open) $('sheet').close();
    draw();
    const more = !job.id && !day && openBills(feed).some(b => b.t === job.t) ? ' Shu orada qo‘shilgan buyurtma stolda ochiq qoldi.' : '';
    toast(job.id ? `${job.t}-stol: to‘lov turi endi ${low(p)}.` : `${job.t}-stol hisobi yopildi: ${money(job.sum)}, ${low(p)}.${more}`, job.id ? null : () => reopen(job.keys, job.t, day), false, job.id ? null : ['Chek', () => openCheck(billOf(job.keys.find(billOf)))]);
  } catch (e) {
    if ($('app').hidden) return;
    busy(false);
    if (!['moved', 'gone'].includes(e.message)) return fail(e.message);
    $('form').close(); await refreshDay(job.day); draw(); toast(why(e), null, true);
  }
};
const refreshDay = async day => { try { if (day) keepDay(await call('orders', { day })); else await readFeed(); } catch { /* keyingi yangilanishda o‘qiladi */ } };
const openBills = f => {
  const by = new Map();
  for (const o of f.orders) if (o.k === 'order' && !o.cl && o.st !== 'no') by.set(o.t, [...(by.get(o.t) || []), o]);
  return [...by].map(([t, list]) => ({ t, list, sum: total(list), at: Math.min(...list.map(o => o.at)), wait: list.filter(o => o.st !== 'done').length })).sort((a, b) => a.at - b.at);
};
const payTable = (t, f = feed) => {
  const b = openBills(f).find(x => x.t === t); if (!b) return;
  /* Stolning javobsiz chaqiruvi ham shu bilan yopiladi */
  const calls = f.orders.filter(o => o.t === t && o.k === 'waiter' && o.st === 'new');
  openPay({ t, sum: b.sum, keys: [...b.list, ...calls].map(o => o.key), wait: b.wait, fee: b.list[0].s, day: f === feed ? '' : f.day });
};
CLICK.bill = () => payTable(sheet);
CLICK.payt = el => payTable(el.dataset.payt, cashDay || feed);
const reopen = async (keys, t, day) => {
  try { keepDay(await call('bill', { keys, on: false, day })); draw(); toast(`${t}-stol hisobi qayta ochildi.`); }
  catch (e) { toast(why(e), null, true); await refreshDay(day); forget(); draw(); }
};
const billOf = key => [...(feed.bills || []), ...(past?.bills || []), ...(cashDay?.bills || [])].find(b => b.keys.includes(key));
CLICK.reopen = async el => {
  const b = billOf(el.dataset.reopen); if (!b) return;
  if (await ask(`${b.t}-stolning ${money(b.sum)} hisobi qayta ochilsinmi? To‘lov yozuvi o‘chadi va hisob yana to‘lanmagan bo‘ladi.`, 'Qayta ochish', 'Yo‘q')) reopen(b.keys, b.t, dayFor(b));
};
CLICK.repay = el => { const b = billOf(el.dataset.repay); if (b) openPay({ t: b.t, sum: b.sum, id: b.id, p: b.p, day: dayFor(b) }); };
const dayFor = b => [past, cashDay].find(f => f?.bills?.includes(b))?.day;

/* ---------- Kassa ---------- */
let cashDay = null, till = null, tillOld = true, tillFor = '', tillBad = '', tillBusy = false;
const readTill = async () => {
  if (tillBusy) return;
  tillBusy = true; tillOld = false; tillFor = feed.today;
  try { till = await call('till'); tillBad = ''; } catch (e) { tillBad = why(e); }
  tillBusy = false;
  if (tab === 'cash') draw();
};
/* Kassada bo‘lishi kerak bo‘lgan naqd: oxirgi sanoq + shundan keyingi harakat */
const drawerNow = () => { const sale = till.sale + cashIn((feed.bills || []).filter(b => !till.base || b.at > till.base.at)); return { sale, must: (till.base?.sum || 0) + sale + till.in - till.out }; };
const when = at => `${dayName(tashkent(at))}, ${clock(at)}`;
const tashkent = at => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent' }).format(at);
const gap = x => x.must === null || x.must === undefined ? 'birinchi sanoq' : x.s === x.must ? 'to‘g‘ri chiqdi' : `<b class="${x.s < x.must ? 'down' : 'up'}">${money(Math.abs(x.s - x.must))} ${x.s < x.must ? 'kam' : 'ortiq'}</b>`;
const bars = (rows, none) => { const top = Math.max(1, ...rows.map(r => r[1])), all = rows.reduce((a, r) => a + r[1], 0); return all ? `<ul class="bars">${rows.map(([name, sum, more]) => `<li><span>${name}${more ? `<small>${more}</small>` : ''}</span><b>${money(sum)}</b><i style="--w:${sum / top}"></i></li>`).join('')}</ul>` : `<p class="none">${none}</p>`; };
const byWay = p => Object.entries(PAY).map(([k, name]) => [name, p[k]?.[1] || 0, p[k]?.[0] ? `${num(p[k][0])} ta hisob` : '']);
const entry = (x, dated) => `<li class="g entry ${x.k}"><span class="nm"><b>${CATS[x.k][x.c]}</b><span>${x.m ? `${esc(x.m)}. ` : ''}${dated ? `${dayName(x.d)}, ` : `${clock(x.at)}, `}${payName(x.p)}, ${esc(x.w)}</span></span><b class="amt">${x.k === 'in' ? '+' : '−'}${money(x.s)}</b>${x.own ? `<button type="button" class="quiet" data-unmoney="${x.id}" data-d="${x.d}">O‘chirish</button>` : ''}</li>`;
const addButtons = '<div class="acts"><button type="button" class="btn line small" data-entry="out" data-f="mout">Chiqim yozish</button><button type="button" class="btn line small" data-entry="in" data-f="min">Kirim yozish</button></div>';

VIEWS.cash = {
  name: 'Kassa', icon: 'cash', part: 2, who: ['owner', 'cash'], quick: true,
  open() { cashDay = null; if (!till) tillOld = true; },
  draw() {
    if (!cashDay && (tillOld || tillFor !== feed.today)) readTill();
    const f = cashDay || feed, bills = f.bills || [], open = openBills(f), sum = window.SUMS.day([], bills).p, all = bills.reduce((a, b) => a + b.sum, 0), now = till && !cashDay ? drawerNow() : null;
    const row = (name, n, sign = '') => `<div><dt>${name}</dt><dd>${sign}${num(n)}</dd></div>`;
    const closed = b => `<details class="line done" data-line="b${b.id}"${opened.has('b' + b.id) ? ' open' : ''}><summary><time>${clock(b.at)}</time><b>${esc(b.t)}-stol</b><span class="is">${ways(b.p)}</span><span class="by">${esc(b.w)}</span><i>${money(b.sum)}</i></summary>
      <div>${b.keys.map(k => f.orders.find(o => o.key === k)).filter(Boolean).map(rows).join('')}<div class="acts"><button type="button" class="btn line small" data-check="${b.keys[0]}">Chek</button><button type="button" class="btn line small" data-repay="${b.keys[0]}">To‘lov turini tuzatish</button><button type="button" class="btn line small" data-reopen="${b.keys[0]}">Hisobni qayta ochish</button></div></div></details>`;
    paint(`<div class="head"><h1>Kassa</h1><p>${dayName(f.day || feed.today || '')}${cashDay ? ' kungi hisoblar' : ''}</p>
        ${me.role === 'owner' ? `<label class="day">Kun <input type="date" id="cday" data-f="cday" value="${f.day || ''}" min="2026-12-01" max="${feed.today || ''}"></label>` : ''}${cashDay ? '' : addButtons}</div>
      <div class="till">${cashDay ? '' : `<section class="sales">${!till ? `<p class="none">${esc(tillBad) || 'Hisoblanmoqda…'}${tillBad ? ' <button type="button" class="link" data-retill>Qayta yuklash</button>' : ''}</p>` : `<p class="cap">${till.base ? 'Kassada hozir bo‘lishi kerak' : 'Bugun kassaga tushgan naqd'}</p><p class="hero">${money(now.must)}</p>
          <dl class="sumup">${till.base ? row(`Oxirgi sanoq, ${when(till.base.at)}, ${esc(till.base.w)}`, till.base.sum) : ''}${row('Naqd to‘langan hisoblar', now.sale, '+')}${row('Naqd kirim', till.in, '+')}${row('Naqd chiqim', till.out, '−')}</dl>
          ${till.base ? '' : '<p class="tip">Kassadagi naqd pulni bir marta sanab kiriting. Shundan keyin panel kassada qancha bo‘lishi kerakligini o‘zi hisoblab boradi.</p>'}
          <button type="button" class="btn gold" data-count data-f="count">Kassani sanash</button>`}</section>`}
        <section class="came"><h2>${cashDay ? 'Tushgan pul' : 'Bugun tushgan pul'}</h2>${bars(byWay(sum), 'Hali hisob yopilmagan.')}${all ? `<p class="due"><span>Jami, ${bills.length} ta hisob</span><b>${money(all)}</b></p>` : ''}</section></div>
      <section class="lane"><h2>Yopilmagan hisoblar <small>${open.length}</small>${open.length ? `<em>${money(open.reduce((a, b) => a + b.sum, 0))}</em>` : ''}</h2>${open.length ? `<ul class="rows">${open.map(b => `<li class="g"><span class="nm"><b>${esc(b.t)}-stol</b><span>${b.list.length} ta buyurtma, ${cashDay ? clock(b.at) : span(minutes(b.at))}${b.wait ? `, ${b.wait} tasi hali berilmagan` : ''}</span></span><b class="amt">${money(b.sum)}</b><button type="button" class="btn line small" data-payt="${b.t}" data-f="p${b.t}">Hisobni yopish</button></li>`).join('')}</ul>` : '<p class="none">Hamma hisob yopilgan.</p>'}</section>
      <section class="lane"><h2>Yopilgan hisoblar <small>${bills.length}</small></h2>${bills.length ? bills.map(closed).join('') : `<p class="none">${cashDay ? 'Bu kuni' : 'Bugun'} hali hisob yopilmagan.</p>`}</section>
      ${cashDay || !till ? '' : `<section class="lane"><h2>Bugungi kirim-chiqim <small>${till.list.length}</small></h2>${till.list.length ? `<ul class="rows">${till.list.map(x => entry(x)).join('')}</ul>` : '<p class="none">Bozorlik, ish haqi yoki boshqa chiqim bo‘lsa, yuqoridagi tugma bilan yozing.</p>'}</section>
      <section class="lane"><h2>Kassa sanoqlari</h2>${till.counts.length ? `<ul class="rows">${till.counts.map(x => `<li class="g"><span class="nm"><b>${when(x.at)}</b><span>${esc(x.w)}, ${gap(x)}</span></span><b class="amt">${money(x.s)}</b></li>`).join('')}</ul>` : '<p class="none">Kassa hali sanalmagan.</p>'}</section>`}`);
  },
};
CLICK.retill = () => { tillBad = ''; tillOld = true; draw(); };
document.addEventListener('change', async e => {
  if (e.target.id !== 'cday') return;
  const day = e.target.value;
  if (!day || day === feed.today) cashDay = null;
  else try { cashDay = await call('orders', { day }); } catch (x) { toast(why(x), null, true); }
  forget(); draw();
});

/* Kassani sanash */
CLICK.count = () => {
  edit = pay = null;
  $('form').className = 'pay';
  $('form').innerHTML = `<form novalidate data-form="count"><header><h2 id="form-name">Kassani sanash</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
    <div class="body"><p>Kassadagi naqd pulni sanab, jamini yozing. Yangi hisob shu summadan boshlanadi.</p><div id="count-box" class="fields"><label><span>Kassadagi naqd, so‘m</span><input name="sum" data-money inputmode="numeric" maxlength="13" autocomplete="off"></label>
      ${till.base ? '<p class="due"><span>Bo‘lishi kerak</span><b id="count-must"></b></p>' : ''}<p id="count-gap" role="status"></p></div></div>
    <footer><p class="fault" role="alert"></p><button class="btn gold">Sanoqni saqlash</button></footer></form>`;
  $('form').showModal(); field('sum').focus(); tellCount();
};
const tellCount = () => {
  if (!till?.base) return;
  const { must } = drawerNow(), typed = field('sum').value;
  $('count-must').textContent = money(must);
  $('count-gap').innerHTML = typed ? gap({ s: digits(typed), must }) : '';
};
SUBMIT.count = async () => {
  if ($('form').dataset.busy) return;
  if (!field('sum').value.trim()) return fail('money', 'sum');
  busy(true);
  try { till = await call('count', { sum: digits(field('sum').value) }); tillOld = false; busy(false); $('form').close(); draw(); const x = till.counts[0]; toast(x.must === null || x.s === x.must ? 'Kassa sanog‘i saqlandi.' : `Sanoq saqlandi: ${money(Math.abs(x.s - x.must))} ${x.s < x.must ? 'kam' : 'ortiq'}.`); }
  catch (e) { if ($('app').hidden) return; busy(false); fail(e.message); }
};

/* Kirim yoki chiqim yozish */
let entryKey = '';
CLICK.entry = el => {
  const k = el.dataset.entry;
  edit = { k }; pay = null; entryKey = freshKey();
  $('form').className = '';
  $('form').innerHTML = `<form novalidate data-form="money"><header><h2 id="form-name">${k === 'out' ? 'Chiqim yozish' : 'Kirim yozish'}</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
    <div class="body"><div class="fields"><div class="pair kind"><label><span>Summa, so‘m</span><input name="sum" data-money inputmode="numeric" maxlength="13" autocomplete="off"></label>
      <label><span>Turi</span><select name="cat">${Object.entries(CATS[k]).map(([c, name]) => `<option value="${c}">${name}</option>`).join('')}</select></label></div>
      ${pickWay('paid', Object.entries(PAY), 'cash')}
      <label><span>Izoh</span><input name="note" maxlength="200" autocomplete="off" placeholder="${k === 'out' ? 'Masalan: go‘sht, 12 kg' : 'Masalan: mayda pul'}"></label>
      ${me.role === 'owner' ? `<label><span>Kun</span><input type="date" name="day" value="${feed.today}" max="${feed.today}"></label>` : ''}</div>
      <p class="hint">${k === 'out' ? '“Egasi oldi” chiqim hisoblanmaydi: u faqat kassadagi pulni kamaytiradi.' : 'Mehmonlar to‘lagan pulni bu yerga yozmang: u hisob yopilganda o‘zi qo‘shiladi.'}</p></div>
    <footer><p class="fault" role="alert"></p><button class="btn gold">Saqlash</button></footer></form>`;
  edit.first = formNow();
  $('form').showModal(); field('sum').focus();
};
SUBMIT.money = async () => {
  if ($('form').dataset.busy) return;
  const k = edit.k, s = digits(field('sum').value), c = field('cat').value, p = $('form').querySelector('[name="paid"]:checked').value, d = field('day')?.value;
  if (!s) return fail('money', 'sum');
  if (field('day') && !d) return fail('date', 'day');
  busy(true);
  try {
    till = await call('money-add', { k, c, s, p, m: field('note').value.trim(), d, key: entryKey }); tillOld = false; flowAged();
    busy(false); edit = null; $('form').close(); draw(); toast(`${CATS[k][c]}: ${money(s)} yozildi.`);
  } catch (e) { if ($('app').hidden) return; busy(false); fail(e.message === 'day' ? 'date' : e.message); }
};
CLICK.unmoney = async el => {
  const { unmoney: id, d } = el.dataset, x = [...(till?.list || []), ...[...flowBook.values()].flatMap(b => b.out?.list || [])].find(y => y.id === id);
  if (!x || !await ask(`${CATS[x.k][x.c]}, ${money(x.s)}: yozuv o‘chirilsinmi? Harakatlar tarixida izi qoladi.`, 'O‘chirish', 'Yo‘q')) return;
  try { till = await call('money-drop', { id, d }); toast('Yozuv o‘chirildi.'); } catch (e) { toast(why(e), null, true); tillOld = true; }
  flowAged(); forget(); draw();
};

/* ---------- Kirim-chiqim ---------- */
const flowBook = new Map();
const flowOf = () => {
  const [a, b] = rangeOf('flow'), key = a + b, had = flowBook.get(key) || { out: null, bad: '', old: true };
  flowBook.set(key, had);
  if (had.old) {
    had.old = false;
    call('money', { from: a, to: b }).then(out => { had.out = out; had.bad = ''; }, e => { had.bad = why(e); }).then(() => { if (tab === 'flow') draw(); });
  }
  return had;
};
/* Eski ro‘yxat yangisi kelguncha ekranda turadi */
const flowAged = () => flowBook.forEach(b => { b.old = true; });
const flowSums = (b, list) => {
  const of = (k, own) => list.filter(x => x.k === k && (x.c === 'own') === own).reduce((a, x) => a + x.s, 0);
  const paid = Object.values(b.now.p).reduce((a, r) => a + r[1], 0), more = of('in', false), out = of('out', false);
  const cats = Object.entries(CATS.out).filter(([c]) => c !== 'own').map(([c, name]) => { const mine = list.filter(x => x.k === 'out' && x.c === c); return [name, mine.reduce((a, x) => a + x.s, 0), `${mine.length} ta yozuv`]; }).filter(r => r[1]).sort((x, y) => y[1] - x[1]);
  return { paid, more, out, cats, left: paid + more - out, took: of('out', true), gave: of('in', true), unpaid: b.now.sum - paid };
};
let allEntries = false;
VIEWS.flow = {
  name: 'Kirim-chiqim', icon: 'flow', part: 2, who: ['owner'],
  open() { allEntries = false; },
  draw() {
    const b = bookOf('flow'), m = flowOf(), [a, z] = rangeOf('flow'), s = b && m.out ? flowSums(b, m.out.list) : null, list = m.out?.list.slice().sort((x, y) => y.d.localeCompare(x.d) || y.at - x.at) || [], cut = allEntries ? list : list.slice(0, 40);
    const row = (name, v, sign) => `<div><dt>${name}</dt><dd>${sign}${num(v)}</dd></div>`;
    paint(`<div class="head"><h1>Kirim-chiqim</h1><p>${a === z ? dayName(a, true) : `${dayName(a, true)} – ${dayName(z, true)}`}</p><button type="button" class="btn line small" data-flowcsv${s ? '' : ' disabled'}>Excel uchun yuklash</button>${addButtons}</div>
      ${whenBar('flow')}
      ${s ? `<div class="till"><section class="sales"><p class="cap">Kirimdan chiqim ayrilgach</p><p class="hero${s.left < 0 ? ' down' : ''}">${s.left < 0 ? '−' : ''}${money(Math.abs(s.left))}</p>
          <dl class="sumup">${row('Savdodan tushgan', s.paid, '+')}${s.more ? row('Boshqa kirim', s.more, '+') : ''}${row('Chiqim', s.out, '−')}</dl>
          ${s.unpaid > 0 ? `<p class="hint">Yana ${money(s.unpaid)} savdoning hisobi yopilmagan, u bu yerga kirmagan.</p>` : ''}${s.took || s.gave ? `<p class="hint">Egasi ${[s.took && `${money(s.took)} oldi`, s.gave && `${money(s.gave)} qo‘ydi`].filter(Boolean).join(', ')}. Bu kirim ham, chiqim ham hisoblanmaydi.</p>` : ''}</section>
        <section class="came"><h2>Savdo puli qanday tushgan</h2>${bars(byWay(b.now.p), 'Bu davrda yopilgan hisob yo‘q.')}</section></div>
      <section class="lane narrow"><h2>Chiqim nimaga ketgan</h2>${bars(s.cats, 'Bu davrda chiqim yozilmagan.')}</section>
      <section class="lane"><h2>Yozuvlar <small>${list.length}</small></h2>${list.length ? `<ul class="rows">${cut.map(x => entry(x, true)).join('')}</ul>${list.length > cut.length ? `<button type="button" class="quiet" data-allentries>Hammasini ko‘rsatish: ${list.length} ta</button>` : ''}` : '<p class="none">Bu davrda yozuv yo‘q.</p>'}</section>`
      : `<p class="none">${esc(m.bad || books.flowbad || 'Hisoblanmoqda…')}${m.bad || books.flowbad ? ' <button type="button" class="link" data-reflow>Qayta yuklash</button>' : ''}</p>`}`);
  },
};
CLICK.allentries = () => { allEntries = true; draw(); };
CLICK.reflow = () => { flowBook.clear(); books.flowbad = ''; readBook('flow', true); draw(); };
CLICK.flowcsv = () => {
  const b = bookOf('flow'), m = flowOf(); if (!b || !m.out) return;
  const s = flowSums(b, m.out.list);
  saveCsv([['Gavhar kirim-chiqim'], ['Davr', `${b.from} – ${b.to}`], ['Savdodan tushgan, so‘m', s.paid], ...byWay(b.now.p).map(r => [r[0], r[1]]), ['Boshqa kirim, so‘m', s.more], ['Chiqim, so‘m', s.out], ['Kirimdan chiqim ayrilgach, so‘m', s.left], ['Egasi oldi, so‘m', s.took], ['Egasi qo‘ydi, so‘m', s.gave], [],
    ['Kun', 'Kirim yoki chiqim', 'Turi', 'Summa, so‘m', 'To‘lov turi', 'Izoh', 'Kim yozgan'], ...m.out.list.map(x => [x.d, x.k === 'in' ? 'Kirim' : 'Chiqim', CATS[x.k][x.c], x.s, PAY[x.p], x.m || '', x.w])], `gavhar-kirim-chiqim-${b.from}${b.from === b.to ? '' : `-${b.to}`}.csv`);
};
