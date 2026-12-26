/* Gavhar: menyu sahifasi */
{
  const $ = id => document.getElementById(id);
  const { cats, items } = window.GAVHAR;
  const byId = new Map(items.map(x => [x.id, x]));
  const catOf = new Map(cats.flatMap(c => c.subs.map(s => [s.id, c])));
  const subOf = new Map(cats.flatMap(c => c.subs.map(s => [s.id, s])));
  const inSub = new Map([...subOf.keys()].map(id => [id, items.filter(x => x.s === id)]));
  const count = c => c.subs.reduce((n, s) => n + inSub.get(s.id).length, 0);
  const PACKED = new Set([35, 36, 37, 38]); /* zavod ichimliklari va shokoladlar */
  const EMPTY = '<span class="none"><img src="images/brand/logo-mini.png" alt=""></span>';

  /* ?service=15 bo‘lsa, savatda xizmat to‘lovi hisoblanadi (eski saytdagidek) */
  const service = Math.min(Math.max(parseFloat(params.get('service')) || 0, 0), 100);

  let cat = cats.find(c => c.id === +params.get('category_id')) || catOf.get(+params.get('subcategory_id')) || cats[0];
  let query = params.get('search') || '';
  let shown = null;

  /* Savat */
  let cart = new Map();
  try { cart = new Map(JSON.parse(store.get('gavhar-cart') || '[]').filter(([id, n]) => byId.has(id) && n > 0)); } catch { /* buzilgan yozuv: bo‘sh savat */ }
  const pieces = () => [...cart.values()].reduce((a, b) => a + b, 0);
  const sum = () => [...cart].reduce((a, [id, n]) => a + byId.get(id).p * n, 0);

  /* Qidiruv: lotin va kirill yozuvini bitta ko‘rinishga keltiradi */
  const ABC = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'k', ғ: 'g', ҳ: 'h', x: 'h', q: 'k' };
  const plain = s => s.toLowerCase().replace(/[‘’'`ʻʼ]/g, '').replace(/c(?=[eiy])/g, 's').replace(/c(?!h)/g, 'k').replace(/./gu, c => ABC[c] ?? c).replace(/(.)\1/g, '$1');
  /* Nomi faqat ruscha yozilgan taomlar o‘zbekcha so‘z bilan ham topilsin */
  const ALSO = [['lagman', 'lagmon'], ['plov', 'palov osh'], ['palov', 'plov osh'], [' sup', 'shorva'], ['kurits', 'tovuk'], ['kurin', 'tovuk'], ['chiken', 'tovuk'], ['govya', 'mol goshti'], ['baranin', 'koy goshti'], [' rib', 'balik'], ['sazan', 'balik'], ['laka', 'balik'], ['losos', 'balik'], ['grib', 'kozikorin'], ['klubni', 'kulupnay'], ['morojen', 'muzkaymok'], ['krevet', 'krevetka'], ['pitsa', 'pizza'], ['pizza', 'pitsa'], ['piza', 'pitsa'], ['pisa', 'pitsa pizza'], ['sok', 'sharbat']];
  const wide = s => ALSO.reduce((a, [k, v]) => (' ' + s).includes(k) ? a + ' ' + plain(v) : a, s);
  const index = items.map(x => [x, wide(plain(Object.values(x.n).join(' ') + ' ' + Object.values(subOf.get(x.s).n).join(' '))), plain(Object.values(x.d || {}).join(' '))]);
  const find = q => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    const starts = (text, w) => new RegExp('(^|[^a-z0-9])' + w.replace(/[^a-z0-9]/g, '\\$&')).test(text);
    /* 0: nomi shu so‘zdan boshlanadi, 1: nomida bor, 2: tarkibida bor */
    const rank = r => words.every(w => starts(r[1], w)) ? 0 : words.every(w => r[1].includes(w)) ? 1 : words.every(w => (r[1] + ' ' + r[2]).includes(w)) ? 2 : 3;
    return index.map(r => [rank(r), r[0]]).filter(r => r[0] < 3).sort((a, b) => a[0] - b[0]).map(r => r[1]);
  };

  /* Bo‘laklar */
  const name = x => esc(x.n[lang]);
  const stepper = id => `<div class="step"><button type="button" data-less="${id}" aria-label="${t('remove')}">−</button><b>${cart.get(id)}</b><button type="button" data-more="${id}" aria-label="${t('add')}">+</button></div>`;
  const control = id => cart.has(id) ? stepper(id) : `<button type="button" class="kite plus" data-more="${id}" aria-label="${t('add')}: ${name(byId.get(id))}"></button>`;
  const meta = x => [x.w && `${num(x.w)} ${t('g')}`, x.t && `${x.t} ${t('min')}`].filter(Boolean).join(', ');
  const card = (x, lead) => `<article class="dish${lead ? ' lead' : ''}" data-id="${x.id}">
    <div class="pic"><button type="button" class="open frame" data-open="${x.id}" aria-label="${name(x)}">${x.r ? `<img src="${lead ? photo(x.id) : thumb(x.id)}" alt="" loading="lazy" decoding="async">` : EMPTY}</button><span class="ctl" style="display:contents">${control(x.id)}</span></div>
    <h3 data-open="${x.id}">${name(x)}</h3>${meta(x) ? `<p class="meta">${meta(x)}</p>` : ''}<p class="price">${money(x.p)}</p></article>`;

  const drawCats = () => {
    $('cats').innerHTML = `<button type="button" class="to-q" data-find aria-label="${t('search')}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button>` + cats.map(c => {
      const on = c === cat && !query;
      return `<a href="?category_id=${c.id}" data-cat="${c.id}"${on ? ' aria-current="true"' : ''}>${esc(c.n[lang])} <small>${count(c)}</small></a>` +
        (on && c.subs.length > 1 ? `<ul>${c.subs.map(s => `<li><a href="#s${s.id}" data-sub="${s.id}">${esc(s.n[lang])}</a></li>`).join('')}</ul>` : '');
    }).join('');
    $('chips').innerHTML = !query && cat.subs.length > 1 ? cat.subs.map(s => `<a href="#s${s.id}" data-sub="${s.id}">${esc(s.n[lang])}</a>`).join('') : '';
    const on = $('cats').querySelector(':scope > [aria-current]');
    if (on && $('cats').scrollWidth > $('cats').clientWidth) $('cats').scrollLeft = on.offsetLeft - 60;
  };

  const drawList = () => {
    if (query) {
      const found = find(query);
      $('list').innerHTML = `<header><h1>${t('results')}</h1><small>${found.length}</small></header>` +
        (found.length ? `<div class="grid">${found.map(x => card(x)).join('')}</div>` : `<p class="empty">${t('nothing')}</p>`);
      return;
    }
    $('list').innerHTML = `<header><h1>${esc(cat.n[lang])}</h1><small>${count(cat)}</small></header>` + cat.subs.map(s => {
      const list = inSub.get(s.id), packed = PACKED.has(s.id);
      return `<section class="kind" id="s${s.id}">${cat.subs.length > 1 ? `<h2>${esc(s.n[lang])} <small>${list.length}</small></h2>` : ''}
        <div class="grid${packed ? ' rows' : ''}">${list.map((x, i) => card(x, i === 0 && !packed && list.length > 4)).join('')}</div></section>`;
    }).join('');
    watch();
  };

  /* Qaysi bo‘lim ko‘rinib turganini belgilaydi */
  const mark = id => {
    if (id === shown) return;
    shown = id;
    document.querySelectorAll('[data-sub]').forEach(a => {
      const on = +a.dataset.sub === id;
      a.toggleAttribute('aria-current', on);
      if (on) a.setAttribute('aria-current', 'true');
      if (on && a.parentElement === $('chips')) $('chips').scrollTo({ left: a.offsetLeft - 60, behavior: 'smooth' });
    });
  };
  let spy;
  const watch = () => {
    spy?.disconnect();
    shown = null;
    mark(cat.subs[0].id);
    spy = new IntersectionObserver(list => {
      const top = list.filter(e => e.isIntersecting).at(-1);
      if (top) mark(+top.target.id.slice(1));
    }, { rootMargin: '-22% 0px -72% 0px' });
    document.querySelectorAll('.kind').forEach(s => spy.observe(s));
  };

  const drawBar = () => {
    $('bar').hidden = !cart.size;
    $('bar-count').textContent = pieces();
    $('bar-total').textContent = money(sum());
  };

  const drawCart = () => {
    const fee = sum() * service / 100;
    const total = `<div class="all"><span>${t('total')}</span><span class="price">${money(sum() + fee)}</span></div>`;
    $('cart').innerHTML = `<header><h2 id="cart-name">${t('cart')}</h2><button type="button" class="x" data-close aria-label="${t('close')}">×</button></header>` + (step === 'sent' ? receipt() : cart.size
      ? `<ul>${[...cart].map(([id, n]) => { const x = byId.get(id); return `<li><img src="${x.r ? thumb(id) : 'images/brand/logo-mini.png'}" alt=""><p>${name(x)}<span>${money(x.p * n)}</span></p>${stepper(id)}</li>`; }).join('')}</ul>
        <div class="sum">${service ? `<div><span>${t('subtotal')}</span><span class="price">${money(sum())}</span></div><div><span>${t('service')} (${service}%)</span><span class="price">${money(fee)}</span></div>` : ''}
        ${total}${foot()}</div>`
      : `<p class="empty">${t('cartEmpty')}</p>`);
  };

  /* Buyurtma: savat -> ofitsiant kerakmi? -> stol raqami -> yuborildi.
     step: '' savat, 'ask' savol, 'waiter' yoki 'order' stol raqami, 'called' ofitsiant chaqirildi, 'sent' buyurtma ketdi */
  const TABLE = /^[1-9]\d{0,2}$/;
  let step = '', busy = false, fault = '', done = null, ticket = {};
  let table = TABLE.test(params.get('table')) ? params.get('table') : ''; /* stoldagi QR kod: menu.html?table=5 */
  const tableName = n => esc(t('tableN').replace('{n}', n));
  const foot = () => {
    const back = `<button type="button" class="quiet" data-step="${step === 'ask' ? '' : 'ask'}"${busy ? ' disabled' : ''}>${t('back')}</button>`;
    if (step === 'ask') return `<h3 tabindex="-1">${t('askWaiter')}</h3>
      <button type="button" class="choice" data-step="waiter"><b>${t('yesWaiter')}</b>${t('yesHint')}</button>
      <button type="button" class="choice" data-step="order"><b>${t('noWaiter')}</b>${t('noHint')}</button>${back}`;
    if (step === 'waiter' || step === 'order') return `<form novalidate>
      <label for="table">${t('table')}</label>
      <input id="table" name="table" inputmode="numeric" autocomplete="off" maxlength="3" value="${esc(table)}"${fault === 'tableBad' ? ' aria-invalid="true"' : ''}${fault ? ' aria-describedby="fault"' : ''}${busy ? ' readonly' : ''}>
      <button class="btn gold"${busy ? ' disabled' : ''}>${t(busy ? 'sending' : step === 'order' ? 'sendOrder' : 'callWaiter')}</button>
      ${fault ? `<p class="fault" id="fault" role="alert">${t(fault)}</p>` : ''}</form>${back}`;
    if (step === 'called') return `<div class="told" role="status"><h3 tabindex="-1">${t('waiterSent')}</h3><p>${tableName(done.table)}. ${t('waiterShow')}</p></div>
      <button type="button" class="btn line" data-close>${t('toMenu')}</button>`;
    return `<button type="button" class="btn gold" data-step="ask">${t('order')}</button><button type="button" class="quiet" data-wipe>${t('clearCart')}</button>`;
  };
  const receipt = () => `<div class="receipt" role="status"><span class="kite" aria-hidden="true"></span><h3 tabindex="-1">${t('orderSent')}</h3>
      <p class="which">${tableName(done.table)}, ${money(done.total)}</p><p>№ ${done.no}</p><p>${t('orderMore')}</p>
      <button type="button" class="btn line" data-close>${t('toMenu')}</button></div>`;
  const setStep = next => {
    step = next; fault = '';
    drawCart();
    const box = $('cart');
    box.querySelector('.sum')?.scrollIntoView({ block: 'end' });
    (step === 'waiter' || step === 'order' ? box.querySelector(table ? 'form .btn' : '#table') : box.querySelector('.sum h3, .receipt h3, .sum .btn'))?.focus({ preventScroll: true });
  };
  const send = async () => {
    if (busy) return;
    if (!TABLE.test(table)) { fault = 'tableBad'; drawCart(); $('table').focus(); return; }
    const kind = step, body = JSON.stringify({ kind, table, service, items: [...cart] });
    /* Javob kelmay qayta yuborilsa raqam o‘zgarmaydi: server bitta buyurtmani ikki marta qabul qilmaydi */
    if (ticket.body !== body) ticket = { body, key: Date.now().toString(36) + String(Math.floor(Math.random() * 1e4)).padStart(4, '0') };
    busy = true; fault = '';
    drawCart();
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      const r = await fetch('api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...JSON.parse(body), key: ticket.key }), signal: stop.signal });
      const answer = await r.json().catch(() => null);
      if (!answer?.ok) fault = { setup: 'sendOff', big: 'sendBig' }[answer?.error] || 'sendFail';
    } catch { fault = 'sendFail'; }
    clearTimeout(timer);
    busy = false;
    if (!$('cart').open) { $('cart').showModal(); document.body.classList.add('lock'); }
    if (fault) { drawCart(); $('cart').querySelector('.sum').scrollIntoView({ block: 'end' }); $('cart').querySelector('form .btn')?.focus({ preventScroll: true }); return; }
    done = { table, total: sum() * (1 + service / 100), no: ticket.key.slice(-4) };
    ticket = {};
    if (kind === 'order') { cart.clear(); save(); drawList(); }
    setStep(kind === 'order' ? 'sent' : 'called');
  };

  const buy = id => cart.has(id) ? stepper(id) : `<button type="button" class="btn gold" data-more="${id}">${t('add')}</button>`;
  let current = null;
  const drawDish = () => {
    const x = byId.get(current), s = subOf.get(x.s);
    $('dish').className = x.r && x.r < 1.15 ? 'tall' : '';
    $('dish').innerHTML = `<div class="full">${x.r ? `<img src="${photo(x.id)}" alt="${name(x)}">` : EMPTY}</div>
      <div class="info"><p class="in">${esc(s.n[lang])}</p><h2 id="dish-name">${name(x)}</h2><p class="price">${money(x.p)}</p>
      <dl>${x.d ? `<div><dt>${t('contents')}</dt><dd>${esc(x.d[lang] || x.d.uz)}</dd></div>` : ''}${x.w ? `<div class="short"><dt>${t('weight')}</dt><dd>${num(x.w)} ${t('g')}</dd></div>` : ''}${x.t ? `<div class="short"><dt>${t('time')}</dt><dd>${x.t} ${t('min')}</dd></div>` : ''}</dl>
      <div class="buy">${buy(x.id)}</div></div><button type="button" class="x" data-close aria-label="${t('close')}">×</button>`;
  };
  const openDish = id => {
    current = id;
    drawDish();
    if (!$('dish').open) $('dish').showModal();
    $('dish').scrollTop = 0;
    document.body.classList.add('lock');
  };

  const change = (id, by) => {
    if (busy) return; /* buyurtma yuborilayotganda savat o‘zgarmaydi */
    if (step === 'sent' || step === 'called') step = '';
    const n = (cart.get(id) || 0) + by, focus = document.activeElement?.closest('dialog, .dish');
    if (n > 0) cart.set(id, n); else cart.delete(id);
    save();
    document.querySelectorAll(`.dish[data-id="${id}"] .ctl`).forEach(el => { el.innerHTML = control(id); });
    if ($('dish').open && current === id) $('dish').querySelector('.buy').innerHTML = buy(id);
    if ($('cart').open) {
      const y = $('cart').querySelector('ul')?.scrollTop || 0;
      drawCart();
      const ul = $('cart').querySelector('ul');
      if (ul) ul.scrollTop = y;
    }
    (focus?.querySelector(`[data-${by > 0 ? 'more' : 'less'}="${id}"]`) || focus?.querySelector(`[data-more="${id}"], [data-close]`))?.focus({ preventScroll: true });
    $('say').textContent = `${byId.get(id).n[lang]}: ${Math.max(n, 0)}. ${t('total')}: ${money(sum())}`;
  };
  const save = () => { store.set('gavhar-cart', JSON.stringify([...cart])); drawBar(); };

  /* Manzil satri: eski saytdagi parametr nomlari saqlangan */
  const address = (sub, push) => {
    const p = new URLSearchParams({ category_id: cat.id });
    if (sub) p.set('subcategory_id', sub);
    p.set('locale', lang);
    if (service) p.set('service', service);
    if (params.has('table') && TABLE.test(table)) p.set('table', table);
    try { history[push ? 'pushState' : 'replaceState']({ cat: cat.id }, '', '?' + p); } catch { /* fayldan ochilganda ruxsat bo‘lmasligi mumkin */ }
  };
  const jump = sub => {
    const el = $('s' + sub);
    const near = Math.abs(el.getBoundingClientRect().top) < innerHeight * 1.6 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: near ? 'smooth' : 'instant', block: 'start' });
  };
  const go = (id, push) => {
    cat = cats.find(c => c.id === id) || cats[0];
    query = $('q').value = '';
    drawCats(); drawList();
    if (push) address(null, true);
    scrollTo({ top: 0, behavior: 'instant' });
  };

  document.addEventListener('click', e => {
    const hit = sel => e.target.closest(sel);
    let el;
    if ((el = hit('[data-more]'))) change(+el.dataset.more, 1);
    else if ((el = hit('[data-less]'))) change(+el.dataset.less, -1);
    else if ((el = hit('[data-open]'))) openDish(+el.dataset.open);
    else if ((el = hit('[data-close]'))) el.closest('dialog').close();
    else if (hit('[data-find]')) { scrollTo({ top: 0, behavior: 'instant' }); $('q').focus(); }
    else if ((el = hit('[data-step]'))) setStep(el.dataset.step);
    else if (hit('[data-wipe]')) { cart.clear(); save(); drawCart(); drawList(); }
    else if (e.target.nodeName === 'DIALOG') e.target.close();
    else if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    else if ((el = hit('[data-cat]'))) { e.preventDefault(); go(+el.dataset.cat, true); }
    else if ((el = hit('[data-sub]'))) { e.preventDefault(); jump(+el.dataset.sub); address(+el.dataset.sub); }
  });
  $('bar').addEventListener('click', () => { drawCart(); $('cart').showModal(); document.body.classList.add('lock'); });
  for (const id of ['dish', 'cart']) $(id).addEventListener('close', () => document.body.classList.remove('lock'));
  $('cart').addEventListener('close', () => { if (!busy) step = fault = ''; });
  $('cart').addEventListener('input', e => { if (e.target.id === 'table') table = e.target.value.trim(); });
  $('cart').addEventListener('submit', e => { e.preventDefault(); send(); });
  addEventListener('popstate', e => go(e.state?.cat ?? +new URLSearchParams(location.search).get('category_id')));

  let wait;
  $('q').addEventListener('input', () => {
    clearTimeout(wait);
    wait = setTimeout(() => {
      const was = query;
      query = $('q').value.trim();
      if (query === was) return;
      drawCats(); drawList();
      scrollTo({ top: 0, behavior: 'instant' });
    }, 140);
  });

  const draw = () => {
    drawCats(); drawList(); drawBar();
    if ($('dish').open) drawDish();
    if ($('cart').open) drawCart();
  };
  mountLang(() => { draw(); address(); });
  applyLang();
  $('q').value = query;
  draw();

  const sub = +params.get('subcategory_id'), dish = +params.get('item');
  if (!query && cat.subs.some(s => s.id === sub) && cat.subs[0].id !== sub) { jump(sub); mark(sub); }
  if (byId.has(dish)) openDish(dish);
}
