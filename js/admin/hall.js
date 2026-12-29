/* Gavhar boshqaruvi: zal, stol oynasi, yangi buyurtma, oshxona va buyurtmalar ro‘yxati */
const names = new Map(base.items.map(x => [x.id, x]));
const dishOf = id => menu.items.find(x => x.id === id);
const nameOf = r => esc(r[3] || (names.get(r[0]) ? tell(names.get(r[0]).n) : '№ ' + r[0]));
const STATE = { new: 'Yangi', ok: 'Pishyapti', ready: 'Tayyor', done: 'Berildi', no: 'Bekor qilingan' };
const move = (o, st, text, cls = 'gold') => `<button type="button" class="btn ${cls} small" data-st="${st}" data-key="${o.key}" data-day="${o.day || ''}" data-f="${o.key}${st}">${text}</button>`;
const from = o => o.w ? esc(o.w) : 'Mehmon o‘zi';
const note = o => o.m ? `<p class="note">${esc(o.m)}</p>` : '';

CLICK.st = async el => {
  el.disabled = true;
  const { key, st, day } = el.dataset;
  try { const out = await call('status', { key, st, day: day || undefined }); if (past && day) past = out; setFeed(out); }
  catch (e) { toast(why(e), null, true); if (e.message === 'gone') await readFeed().catch(() => {}); forget(); }
  draw();
};

/* ---------- Zal ---------- */
const TABLES = 20; /* sozlamada aytilmagan bo‘lsa */
const tableCount = () => live.tb || TABLES;
const openOf = t => feed.orders.filter(o => o.t === t && !o.cl && (o.k === 'order' ? o.st !== 'no' : o.st === 'new'));
const stateOf = list => !list.length ? 'free' : list.some(o => o.k === 'waiter') ? 'call' : list.some(o => o.st === 'ready') ? 'ready' : list.some(o => o.st === 'new' || o.st === 'ok') ? 'busy' : 'fed';
const SAYS = { free: 'Bo‘sh', call: 'Chaqiryapti', ready: 'Tayyor', busy: 'Kutyapti', fed: 'Berilgan' };
const total = list => list.reduce((a, o) => a + (o.k === 'order' ? full(o) : 0), 0);
const allTables = () => {
  const list = Array.from({ length: tableCount() }, (_, i) => String(i + 1));
  for (const o of feed.orders) if (!list.includes(o.t) && openOf(o.t).length) list.push(o.t); /* sozlamadan katta raqam bilan kelgan bo‘lsa ham ko‘rinadi */
  return list.sort((a, b) => a - b);
};
const hallNow = () => { const s = allTables().map(t => stateOf(openOf(t))), n = k => s.filter(x => x === k).length; return { all: s.length, busy: s.length - n('free'), ready: n('ready'), call: n('call') }; };

VIEWS.hall = {
  name: 'Zal', icon: 'hall', part: 1, who: ['owner', 'hall'], quick: true, badge: () => hallNow().call + hallNow().ready,
  draw() {
    const now = hallNow(), shut = new Set(feed.orders.filter(o => o.cl).map(o => o.t + o.cl)).size;
    paint(`<div class="head"><h1>Zal</h1><p>${now.all} ta stoldan ${now.busy} tasi band${now.call ? `, <b>${now.call} tasi ofitsiant chaqiryapti</b>` : ''}${now.ready ? `, <b>${now.ready} tasiga taom tayyor</b>` : ''}. Bugun ${shut} ta hisob yopilgan.</p>${bell()}</div>
      ${live.tb || me.role !== 'owner' ? '' : `<p class="tip">Stollar soni kiritilmagan, hozircha ${TABLES} ta ko‘rsatilyapti. <button type="button" class="link" data-tab="settings">Sonini kiritish</button></p>`}
      <div class="tables">${allTables().map(t => {
        const list = openOf(t), st = stateOf(list), first = Math.min(...list.map(o => o.at));
        return `<button type="button" class="table ${st}" data-table="${t}" data-f="t${t}"><b>${t}</b><span class="is">${SAYS[st]}</span>${st === 'free' ? '' : `<span>${total(list) ? `${num(total(list))}<u> so‘m</u>` : 'Hisobi yo‘q'}</span><span>${span(minutes(first)).replace('daqiqa', 'daq')}</span>`}</button>`;
      }).join('')}</div>`);
  },
};

/* Stol oynasi */
let sheet = null;
const drawSheet = () => {
  if (!sheet || !$('sheet').open) return;
  const list = openOf(sheet).sort((a, b) => a.at - b.at), orders = list.filter(o => o.k === 'order'), sum = orders.reduce((a, o) => a + o.sum, 0), fee = total(orders) - sum;
  const html = `<header><h2 id="sheet-name">${sheet}-stol</h2><button type="button" class="x" data-unsheet aria-label="Yopish">×</button></header>
    <div class="body">${list.length ? list.map(o => o.k === 'waiter' ? `<section class="slip call"><header><b>Ofitsiant chaqiryapti</b><span>${ago(o.at)}</span></header>
        ${o.i.length ? `<p>Mehmon savatida turganlar, hali buyurtma emas:</p>${rows(o)}` : ''}
        <div class="acts">${o.i.length ? `<button type="button" class="btn gold small" data-fromcall="${o.key}">Buyurtma qilish</button>` : ''}${move(o, 'done', 'Bordim', o.i.length ? 'line' : 'gold')}</div></section>`
      : `<section class="slip ${o.st}"><header><b>${STATE[o.st]}</b><span>${clock(o.at)}, ${from(o)}</span></header>${note(o)}${rows(o)}
        <div class="acts">${o.st === 'ready' ? move(o, 'done', 'Berildi') : ''}${o.st === 'new' || o.st === 'ok' ? move(o, 'done', 'Berildi', 'line') + `<button type="button" class="btn line small" data-cancel="${o.key}">Bekor qilish</button>` : ''}</div></section>`).join('') : '<p class="none">Stol bo‘sh.</p>'}</div>
    <footer>${orders.length ? `<p class="due"><span>${fee ? `Jami, ${orders[0].s}% xizmat bilan` : 'Jami'}</span><b>${money(sum + fee)}</b></p>` : ''}
      <button type="button" class="btn ${orders.length ? 'line' : 'gold'}" data-sell="${sheet}">Buyurtma qo‘shish</button>${orders.length ? '<button type="button" class="btn gold" data-bill>Hisobni yopish</button>' : ''}</footer>`;
  const y = $('sheet').querySelector('.body')?.scrollTop;
  if (fill($('sheet'), html) && y) $('sheet').querySelector('.body').scrollTop = y;
};
const rows = o => `<ul>${o.i.map(r => `<li><b>${r[1]} ×</b><span>${nameOf(r)}</span>${o.sum === undefined ? '' : `<i>${num(r[1] * r[2])}</i>`}</li>`).join('')}</ul>`;
CLICK.table = el => { sheet = el.dataset.table; $('sheet').showModal(); drawSheet(); };
CLICK.unsheet = () => $('sheet').close();
CLICK.cancel = async el => {
  const o = [...feed.orders, ...(past?.orders || [])].find(x => x.key === el.dataset.cancel);
  if (o && await ask(`${o.t}-stolning ${money(full(o))} buyurtmasi bekor qilinsinmi?`, 'Bekor qilish', 'Yo‘q')) CLICK.st({ dataset: { key: o.key, st: 'no', day: past ? past.day : '' } });
};
CLICK.bill = async () => {
  const t = sheet, orders = openOf(t), keys = orders.map(o => o.key), wait = orders.filter(o => o.k === 'order' && o.st !== 'done').length;
  if (!await ask(`${t}-stol: ${money(total(orders))} to‘landimi?${wait ? ` Hali berilmagan ${wait} ta buyurtma ham yopiladi.` : ''}`, 'Ha, hisobni yopish')) return;
  try {
    setFeed(await call('bill', { keys, on: true }));
    $('sheet').close(); draw();
    toast(`${t}-stol hisobi yopildi.`, async () => { try { setFeed(await call('bill', { keys, on: false })); draw(); toast(`${t}-stol hisobi qayta ochildi.`); } catch (e) { toast(why(e), null, true); } });
  } catch (e) { toast(why(e), null, true); await readFeed().catch(() => {}); draw(); }
};

/* ---------- Yangi buyurtma ---------- */
let sale = null;
const SEND = '<b><span>Oshxonaga </span>yuborish</b>';
const saleSum = () => [...sale.cart].reduce((a, [id, n]) => a + (dishOf(id)?.p || 0) * n, 0);
const saleList = () => {
  const words = plain(sale.q).split(/\s+/).filter(Boolean), off = new Set(subs().filter(s => s.x || s.cat.x).map(s => s.id));
  return menu.items.filter(x => !x.x && !off.has(x.s) && (words.length ? words.every(w => plain(Object.values(x.n).join(' ')).includes(w)) : x.s === sale.sec));
};
const step = (id, n, off) => `<span class="step">${n ? `<button type="button" data-less="${id}" data-f="l${id}" aria-label="Bittaga kamaytirish">−</button><b>${n}</b>` : ''}<button type="button" data-plus="${id}" data-f="q${id}" aria-label="Qo‘shish"${off ? ' disabled' : ''}>+</button></span>`;
const drawSaleList = () => {
  const list = saleList();
  $('sale-list').innerHTML = list.length ? list.slice(0, 80).map(x => `<li class="${x.o ? 'sold' : ''}${sale.cart.has(x.id) ? ' on' : ''}"><span class="th">${x.r ? `<img src="${thumb(x.id)}" alt="" loading="lazy">` : ''}</span><span class="nm"><b>${esc(tell(x.n))}</b><span>${x.o ? 'Tugagan' : money(x.p)}</span></span>${step(x.id, sale.cart.get(x.id), x.o)}</li>`).join('') : '<li class="none">Bunday taom topilmadi.</li>';
};
const drawSaleCart = () => {
  const n = [...sale.cart.values()].reduce((a, b) => a + b, 0), sum = saleSum(), fee = sum * (live.sv || 0) / 100;
  $('sale-cart').innerHTML = `${sale.cart.size ? `<ul>${[...sale.cart].map(([id, k]) => { const x = dishOf(id); return `<li class="${!x || x.o ? 'sold' : ''}"><span class="nm"><b>${x ? esc(tell(x.n)) : 'Menyudan olingan'}</b><span>${!x || x.o ? 'Tugagan, olib tashlang' : money(x.p * k)}</span></span>${step(id, k, !x || x.o)}</li>`; }).join('')}</ul>` : '<p class="none">Taom yonidagi + ni bosing.</p>'}`;
  $('sale-sum').innerHTML = `<span>${n ? `${n} ta${fee ? `, ${live.sv}% xizmat bilan` : ''}` : 'Jami'}</span><b>${money(sum + fee)}</b>`;
  $('sale').querySelector('[data-cartview]').textContent = $('sale').classList.contains('cart') ? 'Taomlarga qaytish' : `Tanlanganlar: ${n}`;
};
const openSale = (t = '', items = [], callKey = '') => {
  const first = subs().find(s => !s.x && !s.cat.x && menu.items.some(x => x.s === s.id && !x.x));
  sale = { cart: new Map(items), sec: first?.id, q: '', key: '', body: '', call: callKey };
  $('sale').className = items.length ? 'cart' : '';
  $('sale').innerHTML = `<form novalidate data-form="sale"><header><h2 id="sale-name">Yangi buyurtma</h2>
      <label class="which">Stol <select id="sale-t"><option value="">Tanlang</option>${allTables().map(n => `<option${n === t ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <button type="button" class="x" data-unsale aria-label="Yopish">×</button></header>
    <div class="pick"><input type="search" id="sale-q" placeholder="Taom qidirish" aria-label="Taom qidirish" autocomplete="off">
      <div class="chips" role="group" aria-label="Bo‘limlar">${subs().filter(s => !s.x && !s.cat.x && menu.items.some(x => x.s === s.id && !x.x)).map(s => `<button type="button" data-sec="${s.id}" aria-pressed="${s.id === sale.sec}">${esc(tell(s.n))}</button>`).join('')}</div>
      <ul id="sale-list"></ul></div>
    <div class="chosen"><div id="sale-cart"></div><label class="wish"><span>Izoh, oshpaz ko‘radi</span><input id="sale-m" maxlength="200" autocomplete="off" placeholder="Masalan: achchiq bo‘lmasin"></label></div>
    <footer><p class="fault" role="alert"></p><button type="button" class="btn line" data-cartview></button><p class="due" id="sale-sum"></p><button class="btn gold">${SEND}</button></footer></form>`;
  drawSaleList(); drawSaleCart();
  if (!$('sale').open) $('sale').showModal();
};
const change = (id, by) => {
  const n = Math.min(99, (sale.cart.get(id) || 0) + by), f = document.activeElement?.dataset?.f;
  if (n > 0) sale.cart.set(id, n); else sale.cart.delete(id);
  const y = $('sale-list').scrollTop;
  drawSaleList(); drawSaleCart();
  $('sale-list').scrollTop = y;
  if (f) ($('sale').querySelector(`[data-f="${f}"]`) || $('sale').querySelector(`[data-f="q${id}"]`))?.focus({ preventScroll: true });
};
CLICK.sell = el => { if ($('sheet').open) $('sheet').close(); openSale(el.dataset.sell || ''); drawer(false); };
CLICK.fromcall = el => { const o = feed.orders.find(x => x.key === el.dataset.fromcall); $('sheet').close(); if (o) openSale(o.t, o.i.map(r => [r[0], Math.min(99, r[1])]), o.key); };
CLICK.unsale = async () => { if (sale?.cart.size && !await ask('Tanlangan taomlar o‘chib ketadi. Yopilsinmi?', 'Yopish', 'Davom etish')) return; sale = null; $('sale').close(); };
CLICK.plus = el => change(+el.dataset.plus, 1);
CLICK.less = el => change(+el.dataset.less, -1);
CLICK.cartview = () => { $('sale').classList.toggle('cart'); drawSaleCart(); };
CLICK.sec = el => { sale.sec = +el.dataset.sec; sale.q = $('sale-q').value = ''; $('sale').querySelectorAll('[data-sec]').forEach(b => b.setAttribute('aria-pressed', b === el)); drawSaleList(); $('sale-list').scrollTop = 0; };
document.addEventListener('input', e => { if (e.target.id === 'sale-q') { sale.q = e.target.value.trim(); $('sale').classList.remove('cart'); drawSaleList(); drawSaleCart(); } });
SUBMIT.sale = async form => {
  const fault = form.querySelector('.fault'), b = form.querySelector('footer .gold'), t = $('sale-t').value;
  if (document.activeElement?.id === 'sale-q') { $('sale-q').blur(); return; } /* qidiruvda Enter bosilsa, buyurtma ketib qolmasin */
  const stop = (text, el) => { fault.textContent = text; el?.focus(); };
  if (!t) return stop('Stolni tanlang.', $('sale-t'));
  if (!sale.cart.size) return stop('Kamida bitta taom tanlang.');
  const data = { t, items: [...sale.cart], sum: saleSum(), m: $('sale-m').value.trim() }, body = JSON.stringify(data);
  /* Javob kelmay qayta bosilsa raqam o‘zgarmaydi: bitta buyurtma ikki marta yozilmaydi */
  if (sale.body !== body) Object.assign(sale, { body, key: Date.now().toString(36) + String(Math.floor(Math.random() * 1e4)).padStart(4, '0') });
  fault.textContent = ''; b.disabled = true; b.textContent = 'Yuborilmoqda…';
  try {
    setFeed(await call('add', { ...data, key: sale.key }));
    if (sale.call) await call('status', { key: sale.call, st: 'done' }).then(setFeed, () => {});
    sale = null; $('sale').close(); draw();
    toast(`${t}-stol buyurtmasi oshxonaga yuborildi.`);
  } catch (e) {
    if ($('app').hidden) return;
    b.disabled = false; b.innerHTML = SEND;
    if (e.message === 'changed') { await loadMenu().catch(() => {}); $('sale').classList.add('cart'); drawSaleList(); drawSaleCart(); }
    stop(why(e));
  }
};

/* ---------- Oshxona ---------- */
/* Eng uzoq pishadigan taom vaqti + 10 daqiqa. Vaqti yozilmagan bo‘lsa 20 daqiqa deb olinadi */
const dueOf = o => 10 + Math.max(...o.i.map(r => dishOf(r[0])?.t || 20));
const late = o => (o.st === 'new' || o.st === 'ok') && minutes(o.at) > dueOf(o);
const BAR = 27;
const isBar = id => subs().find(s => s.id === dishOf(id)?.s)?.cat.id === BAR;
VIEWS.kitchen = {
  name: 'Oshxona', icon: 'kitchen', part: 1, who: ['owner', 'hall', 'kitchen'], quick: true, badge: () => feed.orders.filter(o => o.k === 'order' && o.st === 'new').length,
  draw() {
    const all = feed.orders.filter(o => o.k === 'order' && !o.cl), of = st => all.filter(o => o.st === st).sort((a, b) => a.at - b.at), slow = all.filter(late).length;
    const card = o => {
      const food = o.i.filter(r => !isBar(r[0])), bar = o.i.filter(r => isBar(r[0]));
      return `<article class="cook ${o.st}${late(o) ? ' late' : ''}"><header><h3>${esc(o.t)}<small>-stol</small></h3><p>${late(o) ? 'Kechikdi, ' : ''}${o.st === 'ready' ? `${clock(o.rd)} da tayyor` : span(minutes(o.at))}</p></header>${note(o)}
        <ul>${food.map(r => `<li><b>${r[1]}</b><span>${nameOf(r)}</span></li>`).join('')}</ul>${bar.length ? `<ul class="bar"><li class="t">Bardan</li>${bar.map(r => `<li><b>${r[1]}</b><span>${nameOf(r)}</span></li>`).join('')}</ul>` : ''}
        <div class="acts">${o.st === 'new' ? move(o, 'ok', 'Pishirishni boshlash') : o.st === 'ok' ? move(o, 'ready', 'Tayyor') + move(o, 'new', 'Qaytarish', 'line') : move(o, 'ok', 'Qaytarish', 'line')}</div></article>`;
    };
    const lane = (name, st, none) => { const list = of(st); return `<section class="lane"><h2>${name} <small>${list.length}</small></h2>${list.length ? `<div class="cooks">${list.map(card).join('')}</div>` : `<p class="none">${none}</p>`}</section>`; };
    paint(`<div class="head"><h1>Oshxona</h1><p>${slow ? `<b class="slow">${slow} ta buyurtma kechikdi</b>` : 'Eng eski buyurtma yuqorida turadi.'}</p>${bell()}</div>
      <div class="lanes">${lane('Pishirish kerak', 'new', 'Yangi buyurtma yo‘q.')}${lane('Pishyapti', 'ok', 'Hozir hech narsa pishmayapti.')}${lane('Tayyor', 'ready', 'Olib ketilmagan taom yo‘q.')}</div>`);
  },
};

/* ---------- Buyurtmalar ---------- */
let past = null; /* boshqaruvchi ochgan o‘tgan kun */
VIEWS.orders = {
  name: 'Buyurtmalar', icon: 'list', part: 1, who: ['owner', 'hall'], quick: true, badge: () => feed.orders.filter(o => o.st === 'new').length,
  open() { past = null; },
  draw() {
    const f = past || feed, sold = f.orders.filter(o => o.k === 'order' && o.st !== 'no');
    const act = o => { const p = { ...o, day: past ? past.day : '' };
      if (o.k === 'waiter') return o.st === 'new' ? move(p, 'done', 'Bordim') : move(p, 'new', 'Qaytarish', 'line');
      if (o.cl) return `<button type="button" class="btn line small" data-reopen="${o.key}">Hisobni qayta ochish</button>`;
      if (o.st === 'no') return move(p, 'new', 'Qaytarish', 'line');
      const next = { new: ['ok', 'Qabul qilish'], ok: ['ready', 'Tayyor'], ready: ['done', 'Berildi'] }[o.st];
      return (next ? move(p, ...next) : move(p, 'ok', 'Oshxonaga qaytarish', 'line')) + `<button type="button" class="btn line small" data-cancel="${o.key}">Bekor qilish</button>`; };
    const line = o => `<details class="line ${o.k === 'waiter' ? 'call' : o.st}" data-line="${o.key}"${opened.has(o.key) ? ' open' : ''}><summary><time>${clock(o.at)}</time><b>${esc(o.t)}-stol</b><span class="is">${o.k === 'waiter' ? o.st === 'new' ? 'Ofitsiant chaqiryapti' : 'Chaqirgan edi' : o.cl ? 'Hisobi yopilgan' : STATE[o.st]}</span><span class="by">${from(o)}</span><i>${o.k === 'waiter' ? '' : money(full(o))}</i></summary>
      <div>${note(o)}${rows(o)}<p class="no">№ ${esc(o.key.slice(-4))}${o.s ? `, xizmat to‘lovi ${o.s}%` : ''}${o.cl ? `, hisob ${clock(o.cl)} da yopilgan` : ''}${o.no ? `, ${clock(o.no[0])} da ${esc(o.no[1])} bekor qilgan` : ''}${o.tg ? ', Telegram guruhiga bormagan' : ''}</p><div class="acts">${act(o)}</div></div></details>`;
    const open = f.orders.filter(o => !o.cl && !['done', 'no'].includes(o.st)), rest = f.orders.filter(o => !open.includes(o));
    paint(`<div class="head"><h1>Buyurtmalar</h1><p>${sold.length} ta buyurtma, ${money(sold.reduce((a, o) => a + full(o), 0))}</p>
      ${me.role === 'owner' ? `<label class="day">Kun <input type="date" id="day" data-f="day" value="${f.day || ''}" max="${feed.today || ''}"></label>` : ''}${bell()}</div>
      <section class="lane"><h2>Ochiq <small>${open.length}</small></h2>${open.length ? open.map(line).join('') : '<p class="none">Kutayotgan buyurtma yo‘q.</p>'}</section>
      ${rest.length ? `<section class="lane"><h2>Tugagan <small>${rest.length}</small></h2>${rest.map(line).join('')}</section>` : ''}`);
  },
};
const opened = new Set();
document.addEventListener('toggle', e => { const k = e.target.dataset?.line; if (k) { if (e.target.open) opened.add(k); else opened.delete(k); } }, true);
CLICK.reopen = async el => {
  el.disabled = true;
  try { const out = await call('bill', { day: past?.day, keys: [el.dataset.reopen], on: false }); if (past) past = out; setFeed(out); toast('Hisob qayta ochildi.'); }
  catch (e) { toast(why(e), null, true); forget(); }
  draw();
};
document.addEventListener('change', async e => {
  if (e.target.id !== 'day') return;
  const day = e.target.value;
  if (!day || day === feed.today) past = null;
  else try { past = await call('orders', { day }); } catch (x) { toast(why(x), null, true); }
  forget(); draw();
});
