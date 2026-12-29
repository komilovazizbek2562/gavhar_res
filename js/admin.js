/* Gavhar: admin panel. Buyurtmalar, taomlar va bo‘limlar. Hamma yozuv api/admin orqali o‘tadi. */
{
  lang = 'uz';
  const $ = id => document.getElementById(id);
  const base = window.GAVHAR_BASE;
  const tell = o => o.uz || o.ru || o.en || '';
  const digits = s => +String(s).replace(/\D/g, '');

  const WHY = {
    login: 'Kirish muddati tugagan. Parolni qayta kiriting.',
    password: 'Parol noto‘g‘ri. Qayta kiriting.',
    often: 'Juda ko‘p urinish bo‘ldi. 15 daqiqadan keyin qayta kiriting.',
    setup: 'Panel hali Vercel’da sozlanmagan. Sahifani yangilab, ko‘rsatmani bajaring.',
    store: 'Baza javob bermadi, o‘zgarish saqlanmadi. Bir ozdan keyin qayta bosing.',
    net: 'Internet yo‘q yoki server javob bermadi. O‘zgarish saqlanmadi.',
    stale: 'Bu taomni boshqa qurilmadan ham o‘zgartirishgan. Yangi holati yuklandi, o‘zgarishingizni qayta kiriting.',
    gone: 'Bu yozuv endi yo‘q. Ro‘yxat yangilandi.',
    name: 'O‘zbekcha nomini yozing.',
    contents: 'Tarkibini o‘zbekcha ham yozing yoki uchalasini bo‘sh qoldiring.',
    price: 'Narxini so‘mda yozing, masalan 45 000.',
    weight: 'Og‘irligi 1 dan 100 000 grammgacha bo‘ladi.',
    time: 'Tayyorlash vaqti 1 dan 1440 daqiqagacha bo‘ladi.',
    section: 'Bo‘limni tanlang.',
    long: 'Matn juda uzun. Nomi 120, tarkibi 600 belgidan oshmasin.',
    photo: 'Surat yuklanmadi. Boshqa JPG yoki PNG surat tanlang.',
    'tg-off': 'Telegram ulanmagan: Vercel’da TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID yo‘q.',
    'tg-token': 'Telegram bot kalitini tanimadi. TELEGRAM_BOT_TOKEN qiymatini tekshiring.',
    'tg-chat': 'Bot guruhga yoza olmadi. Bot guruhga qo‘shilganini va TELEGRAM_CHAT_ID to‘g‘riligini tekshiring.',
    'tg-network': 'Telegram javob bermadi. Bir ozdan keyin qayta sinang.',
  };
  const why = e => WHY[e.message] || 'Kutilmagan xato. Sahifani yangilab, qayta urinib ko‘ring.';

  const call = async (what, data = {}) => {
    let r, out;
    try {
      r = await fetch('api/admin', what ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, do: what }), signal: AbortSignal.timeout(30000) } : { signal: AbortSignal.timeout(15000) });
      out = await r.json();
    } catch { throw new Error('net'); }
    if (out.ok) return out;
    if (out.error === 'login') { stopWatch(); drawGate(WHY.login); }
    throw new Error(out.error);
  };

  /* ---------- Kirish va sozlash ---------- */
  const drawGate = (note = '') => {
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    $('app').hidden = true; $('gate').hidden = false;
    $('gate').innerHTML = `<form class="enter" id="enter"><img src="images/brand/logo.png" width="544" height="143" alt="Gavhar restaurant">
      <h1>Boshqaruv</h1><input type="text" name="username" value="admin" autocomplete="username" hidden>
      <label for="pass">Parol</label><input id="pass" type="password" autocomplete="current-password" required>
      <button class="btn gold">Kirish</button><p class="fault" role="alert">${esc(note)}</p></form>`;
    $('pass').focus();
  };
  const drawSetup = s => {
    const row = (ok, name, text) => `<li class="${ok ? 'done' : ''}"><b>${name}${ok ? ': tayyor' : ''}</b>${ok ? '' : `<p>${text}</p>`}</li>`;
    $('gate').innerHTML = `<section class="enter setup"><img src="images/brand/logo.png" width="544" height="143" alt="Gavhar restaurant"><h1>Panelni ulash</h1>
      <p>Vercel’da gavhar-res loyihasini oching va shu ishlarni bajaring.</p><ol>
      ${row(s.store, 'Baza', '<b>Storage</b> bo‘limida <b>Create Database</b> ni bosing, <b>Upstash for Redis</b> ni tanlang. Bepul reja va Frankfurt hududini belgilab, loyihaga ulang.')}
      ${row(s.password === 'ok', 'Parol', s.password === 'short' ? '<b>ADMIN_PASSWORD</b> juda qisqa. Kamida 8 belgili parol yozing.' : '<b>Settings → Environment Variables</b> bo‘limida <b>ADMIN_PASSWORD</b> nomi bilan o‘zingiz o‘ylagan parolni saqlang. Kamida 8 belgi bo‘lsin.')}
      ${row(false, 'Qayta yig‘ish', '<b>Deployments</b> bo‘limida eng yuqoridagi yozuv yonidagi <b>⋯</b> ni bosib, <b>Redeploy</b> ni tanlang.')}</ol>
      <button type="button" class="btn gold" data-again>Tekshirish</button></section>`;
  };
  const begin = async () => {
    try {
      const s = await call('');
      setup = s.setup;
      if (!s.setup.store || s.setup.password !== 'ok') return drawSetup(s.setup);
      if (!s.in) return drawGate();
      await enter();
    } catch (e) {
      $('gate').innerHTML = `<section class="enter"><img src="images/brand/logo.png" width="544" height="143" alt="Gavhar restaurant"><h1>Server javob bermadi</h1><p>Internetni tekshirib, qayta urinib ko‘ring.</p><button type="button" class="btn gold" data-again>Qayta urinish</button></section>`;
    }
  };
  const enter = async () => {
    await loadMenu();
    $('gate').hidden = true; $('app').hidden = false;
    show(location.hash.slice(1));
    watch();
  };

  /* ---------- Umumiy ---------- */
  let setup = {}, live = {}, menu = { cats: [], items: [] }, tab = 'orders', readAt = 0;
  const subs = () => menu.cats.flatMap(c => c.subs.map(s => ({ ...s, cat: c })));
  const rebuild = () => { menu = window.MENU.full(base, live); OWN.clear(); menu.items.forEach(x => { if (x.f) OWN.set(x.id, x.f); }); };
  const loadMenu = async () => { live = (await call('menu')).live; readAt = Date.now(); rebuild(); };
  /* Server saqlagan kalitlarni o‘zimizdagi nusxaga qo‘yadi */
  const take = out => { for (const [k, v] of Object.entries(out.set || {})) if (v === null) delete live[k]; else live[k] = v; rebuild(); return out; };
  /* Ro‘yxat qayta chizilganda bosilgan tugma joyida qoladi */
  const draw = () => {
    const f = document.activeElement?.dataset?.f;
    ({ orders: drawOrders, dishes: drawDishes, groups: drawGroups })[tab]();
    if (f) $('view').querySelector(`[data-f="${f}"]`)?.focus({ preventScroll: true });
  };
  const show = next => {
    tab = ['orders', 'dishes', 'groups'].includes(next) ? next : 'orders';
    history.replaceState(null, '', '#' + tab);
    $('tabs').querySelectorAll('button').forEach(b => { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    draw();
    scrollTo({ top: 0, behavior: 'instant' });
  };

  let gone;
  const toast = (text, undo, bad) => {
    clearTimeout(gone);
    $('toast').hidden = false;
    $('toast').className = bad ? 'bad' : '';
    $('toast').innerHTML = `<p>${esc(text)}</p>${undo ? '<button type="button">Qaytarish</button>' : ''}`;
    if (undo) $('toast').querySelector('button').onclick = () => { $('toast').hidden = true; undo(); };
    gone = setTimeout(() => { $('toast').hidden = true; }, undo || bad ? 9000 : 4000);
  };
  /* Bajaradi, natijani aytadi, xato bo‘lsa sababini ko‘rsatadi */
  const act = async (job, text, undo) => {
    try { take(await job()); draw(); if (text) toast(text, undo); return true; }
    catch (e) {
      if (['stale', 'gone'].includes(e.message)) await loadMenu().catch(() => {});
      if (!$('app').hidden) draw();
      toast(why(e), null, true);
      return false;
    }
  };
  const ask = (text, yes, no = 'Bekor qilish') => new Promise(done => {
    $('ask').innerHTML = `<p id="ask-text">${esc(text)}</p><div class="acts"><button type="button" class="btn gold" value="1">${esc(yes)}</button><button type="button" class="btn line">${esc(no)}</button></div>`;
    $('ask').onclick = e => { const b = e.target.closest('button'); if (b) { $('ask').close(); done(b.value === '1'); } };
    $('ask').onclose = () => done(false); /* Esc bosilsa */
    $('ask').showModal();
  });

  /* ---------- Buyurtmalar ---------- */
  const EVERY = 8000;
  let feed = { orders: [] }, other = null, timer = 0, offline = false, sound = store.get('gavhar-sound') !== 'off', audio, lock;
  const names = new Map(base.items.map(x => [x.id, x.n.uz]));
  const clock = at => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit' }).format(at);
  const ago = at => { const m = Math.floor((Date.now() - at) / 60000); return m < 1 ? 'hozirgina' : m < 60 ? `${m} daqiqa oldin` : `${Math.floor(m / 60)} soat oldin`; };
  const full = o => o.sum * (1 + (o.s || 0) / 100);

  const ring = () => {
    if (!sound || audio?.state !== 'running') return;
    [0, .22, .44].forEach((at, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), from = audio.currentTime + at;
      o.frequency.value = [880, 1175, 1480][i];
      g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(.5, from + .02); g.gain.exponentialRampToValueAtTime(.001, from + .5);
      o.connect(g).connect(audio.destination); o.start(from); o.stop(from + .55);
    });
  };
  /* Brauzer ovozga faqat sahifa bosilgandan keyin ruxsat beradi */
  const wake = () => {
    if (sound) { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume().then(drawState, () => {}); }
    if (!lock && navigator.wakeLock && document.visibilityState === 'visible' && !$('app').hidden) navigator.wakeLock.request('screen').then(l => { lock = l; l.onrelease = () => { lock = null; }; }, () => {});
  };

  const fresh = () => feed.orders.filter(o => o.st === 'new').length;
  const badge = () => {
    const n = fresh();
    $('badge').hidden = !n; $('badge').textContent = n;
    document.title = n ? `(${n}) yangi buyurtma, Gavhar` : 'Gavhar boshqaruvi';
  };
  const stopWatch = () => { clearTimeout(timer); timer = 0; feed = { orders: [] }; other = null; };
  const watch = async () => {
    clearTimeout(timer);
    timer = setTimeout(watch, EVERY);
    try {
      const out = await call('orders', { known: feed.known, watch: true });
      if (!timer) return;
      const was = offline; offline = false;
      if (!out.same) { feed = out; badge(); if (tab === 'orders' && !other) draw(); }
      if (was) drawState();
    } catch (e) { if (!timer) return; offline = true; drawState(); }
    if (fresh()) ring();
    document.querySelectorAll('[data-at]').forEach(el => { el.textContent = ago(+el.dataset.at); });
  };

  const stateHtml = () => {
    const mute = sound && audio?.state !== 'running';
    return `<p class="${offline ? 'bad' : 'good'}"><b>${offline ? 'Aloqa yo‘q, qayta ulanmoqda.' : 'Buyurtmalar qabul qilinmoqda.'}</b> ${offline ? 'Yangi buyurtmalar hozir ko‘rinmaydi.' : setup.telegram ? 'Telegram guruhiga ham yuboriladi.' : 'Telegram ulanmagan, shuning uchun shu sahifa ochiq tursin: yopilsa, mehmon saytdan buyurtma yubora olmaydi.'}</p>
      <div>${setup.telegram ? '<button type="button" class="btn line small" data-tg>Telegramni sinash</button>' : ''}<button type="button" class="btn ${mute ? 'gold' : 'line'} small" data-sound="${mute || !sound ? 'on' : 'off'}">${mute ? 'Ovozni yoqish' : sound ? 'Ovoz yoqilgan' : 'Ovoz o‘chirilgan'}</button></div>`;
  };
  const drawState = () => { const box = document.querySelector('.state'); if (box) box.innerHTML = stateHtml(); };

  const ticket = o => {
    const call = o.k === 'waiter', name = r => esc(r[3] || names.get(r[0]) || '№ ' + r[0]);
    const move = (st, text, cls) => `<button type="button" class="btn ${cls} small" data-st="${st}" data-key="${o.key}" data-f="${o.key}${st}">${text}</button>`;
    return `<article class="ticket ${o.st}${call ? ' call' : ''}">
      <header><h3>${esc(o.t)}-stol</h3><p>${clock(o.at)}${other ? '' : `, <span data-at="${o.at}">${ago(o.at)}</span>`}</p></header>
      ${call ? '<p class="what">Ofitsiant chaqiryapti</p>' : ''}
      <ul>${o.i.map(r => `<li><b>${r[1]} ×</b><span>${name(r)}</span><i>${num(r[1] * r[2])}</i></li>`).join('')}</ul>
      <p class="due"><span>${call ? 'Savatida, hali buyurtma emas' : o.s ? `Jami, ${o.s}% xizmat bilan` : 'Jami'}</span><b>${money(full(o))}</b></p>
      <p class="no">№ ${esc(o.key.slice(-4))}${o.st === 'no' ? ', bekor qilingan' : ''}${o.tg ? ', Telegram guruhiga bormagan' : ''}</p>
      <div class="acts">${o.st === 'new' ? (call ? move('done', 'Bordim', 'gold') : move('ok', 'Qabul qilish', 'gold') + move('no', 'Bekor qilish', 'line'))
        : o.st === 'ok' ? move('done', 'Berildi', 'gold') + move('no', 'Bekor qilish', 'line') : move(call ? 'new' : 'ok', 'Qaytarish', 'line')}</div></article>`;
  };
  const drawOrders = () => {
    const f = other || feed, by = st => f.orders.filter(o => st.includes(o.st));
    const sold = f.orders.filter(o => o.k === 'order' && o.st !== 'no');
    const part = (name, list, none) => list.length || none ? `<section class="lane"><h2>${name} <small>${list.length}</small></h2>${list.length ? `<div class="tickets">${list.map(ticket).join('')}</div>` : `<p class="none">${none}</p>`}</section>` : '';
    $('view').innerHTML = `<div class="state">${stateHtml()}</div>
      <div class="head"><h1>${other ? 'Buyurtmalar tarixi' : 'Bugungi buyurtmalar'}</h1><p>${sold.length} ta buyurtma, ${money(sold.reduce((a, o) => a + full(o), 0))}</p>
      <label class="day">Kun <input type="date" id="day" data-f="day" value="${f.day || ''}" max="${feed.today || ''}"></label></div>
      <div class="board">${part('Yangi', by(['new']).reverse(), other ? '' : 'Yangi buyurtma kelsa, shu yerda ko‘rinadi va ovoz chiqadi.')}
      ${part('Tayyorlanmoqda', by(['ok']).reverse(), other ? '' : 'Qabul qilingan buyurtmalar shu yerga o‘tadi.')}</div>${part('Yopilgan', by(['done', 'no']))}
      ${other && !f.orders.length ? '<p class="none">Bu kuni saytdan buyurtma bo‘lmagan. Tarix 90 kun saqlanadi.</p>' : ''}`;
  };
  const openDay = async day => {
    if (!day || day === feed.today) { other = null; return draw(); }
    try { other = await call('orders', { day }); } catch (e) { toast(why(e), null, true); }
    draw();
  };
  const move = async (key, st) => {
    const day = (other || feed).day;
    try {
      const out = await call('status', { key, st, day });
      if (other) other = out; else feed = out;
      badge();
    } catch (e) { toast(why(e), null, true); }
    draw();
  };

  /* ---------- Taomlar ---------- */
  let q = '', sec = '', kind = '', size = 60;
  const inSec = x => !sec || (sec[0] === 'c' ? subs().find(s => s.id === x.s)?.cat.id === +sec.slice(1) : x.s === +sec.slice(1));
  /* Taomning o‘zi yoki bo‘limi olib tashlangan bo‘lsa, mehmon uni ko‘rmaydi */
  const hidden = () => { const off = new Set(subs().filter(s => s.x || s.cat.x).map(s => s.id)); return x => x.x || off.has(x.s); };
  const chosen = () => {
    const words = plain(q).split(/\s+/).filter(Boolean), out = hidden();
    return menu.items.filter(x => inSec(x) && (kind === 'x' ? out(x) : !out(x)) && (kind === 'o' ? x.o : kind === 'r' ? !x.r : true)
      && words.every(w => plain(Object.values(x.n).join(' ')).includes(w)));
  };
  const sections = (value, all) => `${all ? '<option value="">Hamma bo‘limlar</option>' : ''}${menu.cats.filter(c => !c.x || c.subs.some(s => value === 's' + s.id)).map(c => `<optgroup label="${esc(tell(c.n))}">${all ? `<option value="c${c.id}"${value === 'c' + c.id ? ' selected' : ''}>${esc(tell(c.n))}: hammasi</option>` : ''}${c.subs.filter(s => value === 's' + s.id || !s.x && !c.x).map(s => `<option value="s${s.id}"${value === 's' + s.id ? ' selected' : ''}>${esc(tell(s.n))}</option>`).join('')}</optgroup>`).join('')}`;
  const pic = x => x.r ? `<img src="${thumb(x.id)}" alt="" loading="lazy" decoding="async">` : '<span class="nopic">Rasm yo‘q</span>';
  const canSort = () => sec[0] === 's' && !q && !kind;
  const row = (x, i, list) => {
    const n = esc(tell(x.n));
    if (x.x) return `<li class="row out"><span class="th">${pic(x)}</span><span class="nm"><b>${n}</b><span>${money(x.p)}</span></span><button type="button" class="btn line small" data-back="${x.id}" data-f="b${x.id}">Menyuga qaytarish</button></li>`;
    return `<li class="row${x.o ? ' sold' : ''}"><button type="button" class="th" data-edit="${x.id}" tabindex="-1" aria-hidden="true">${pic(x)}</button>
      <button type="button" class="nm" data-edit="${x.id}" data-f="e${x.id}" aria-label="${n}: tahrirlash"><b>${n}</b><span>${[x.w && `${num(x.w)} g`, x.t && `${x.t} daqiqa`, !x.n.ru && 'ruschasi yo‘q', !x.n.en && 'inglizchasi yo‘q'].filter(Boolean).join(', ')} <u>Tahrirlash</u></span></button>
      ${canSort() ? `<span class="mv"><button type="button" data-mv="-1" data-id="${x.id}" data-f="u${x.id}"${i ? '' : ' disabled'} aria-label="${n}: yuqoriga">↑</button><button type="button" data-mv="1" data-id="${x.id}" data-f="d${x.id}"${i < list.length - 1 ? '' : ' disabled'} aria-label="${n}: pastga">↓</button><button type="button" data-mv="0" data-id="${x.id}" data-f="t${x.id}"${i ? '' : ' disabled'}>Boshiga</button></span>` : ''}
      <label class="pr"><input inputmode="numeric" maxlength="13" value="${num(x.p)}" data-price="${x.id}" data-f="p${x.id}" aria-label="${n}: narxi"><span>so‘m</span></label>
      <button type="button" class="sw" role="switch" aria-checked="${!x.o}" data-sold="${x.id}" data-f="o${x.id}" aria-label="${n}: sotuvda bor"><i></i>${x.o ? 'Tugadi' : 'Bor'}</button></li>`;
  };
  const listHtml = () => {
    const list = chosen(), all = subs(), cut = list.slice(0, size);
    if (!list.length) return `<p class="none">${kind === 'o' ? 'Tugagan taom yo‘q.' : kind === 'x' ? 'Olib tashlangan taom yo‘q.' : kind === 'r' ? 'Hamma taomning rasmi bor.' : q ? 'Bunday taom topilmadi. Boshqa nom bilan qidiring.' : 'Bu bo‘limda hali taom yo‘q.'}</p>`;
    return all.map(s => {
      const mine = cut.filter(x => x.s === s.id), of = list.filter(x => x.s === s.id);
      return mine.length ? `<section class="lane"><h2>${esc(tell(s.n))} <small>${of.length}</small>${s.x || s.cat.x ? '<em>bo‘lim menyudan olingan</em>' : ''}</h2><ul class="rows">${mine.map((x, i) => row(x, i, mine)).join('')}</ul></section>` : '';
    }).join('') + (list.length > size ? '<p class="none" id="more">Yana yuklanmoqda…</p>' : '');
  };
  let spy;
  const drawList = () => {
    $('rows').innerHTML = listHtml();
    spy?.disconnect();
    if ($('more')) { spy = new IntersectionObserver(e => { if (e[0].isIntersecting) { size += 60; drawList(); } }, { rootMargin: '900px' }); spy.observe($('more')); }
  };
  const drawDishes = () => {
    if (!$('rows')) {
      $('view').innerHTML = `<div class="head"><h1>Taomlar</h1><p id="count"></p><button type="button" class="btn gold" data-new>Taom qo‘shish</button></div>
        <div class="tools"><input type="search" id="q" placeholder="Nomi bo‘yicha qidirish" aria-label="Nomi bo‘yicha qidirish" value="${esc(q)}" autocomplete="off">
        <select id="sec" aria-label="Bo‘lim"></select>
        <select id="kind" aria-label="Holati">${[['', 'Menyudagilar'], ['o', 'Tugaganlar'], ['r', 'Rasmsizlar'], ['x', 'Olib tashlanganlar']].map(([v, s]) => `<option value="${v}"${v === kind ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
        <div id="rows"></div>`;
    }
    $('sec').innerHTML = sections(sec, true);
    if ($('sec').value !== sec) sec = '';
    const out = hidden(), on = menu.items.filter(x => !out(x)), sold = on.filter(x => x.o).length;
    $('count').textContent = `Menyuda ${on.length} ta${sold ? `, ${sold} tasi tugagan` : ''}`;
    drawList();
  };

  const own = x => ({ id: x.id, s: x.s, p: x.p, n: x.n, d: x.d, w: x.w, t: x.t, r: x.r, f: x.f });
  const saveItem = (x, change) => call('item', { item: { ...own(x), ...change }, v: live['i' + x.id]?.v });
  const itemOf = id => menu.items.find(x => x.id === id);
  const setPrice = async (id, p) => {
    const x = itemOf(id), was = x.p;
    if (p === was) return draw();
    if (!p) { toast(WHY.price, null, true); return draw(); }
    await act(() => saveItem(x, { p }), `${tell(x.n)}: ${money(was)} edi, endi ${money(p)}.`, () => act(() => saveItem(itemOf(id), { p: was }), 'Eski narx qaytarildi.'));
  };
  const setFlag = (what, id, on) => call('flag', { what, id, on });
  const shift = (list, id, by) => {
    const ids = list.map(x => x.id), at = ids.indexOf(id);
    ids.splice(at, 1); ids.splice(by === 0 ? 0 : at + by, 0, id);
    return ids;
  };

  /* Taom oynasi */
  let edit = null;
  const drawPhoto = () => {
    const src = edit.shot?.url || (edit.r ? edit.f ? `api/photo?k=${edit.f}` : `images/menu/${edit.id}.webp` : '');
    const first = base.items.find(x => x.id === edit.id);
    $('shot').innerHTML = `<div class="view">${src ? `<img src="${src}" alt="Taom rasmi">` : '<span>Rasm yo‘q</span>'}</div>
      <label class="btn line small">${src ? 'Rasmni almashtirish' : 'Rasm tanlash'}<input type="file" id="file" accept="image/*" class="sr"></label>
      ${src ? '<button type="button" class="quiet" data-nopic>Rasmni olib tashlash</button>' : ''}
      ${first?.r && (edit.shot || edit.f || !edit.r) ? '<button type="button" class="quiet" data-oldpic>Asl rasmga qaytarish</button>' : ''}`;
  };
  const three = (name, title, o, long, max = 120) => `<fieldset><legend>${title}</legend>${[['uz', 'O‘zbekcha'], ['ru', 'Ruscha'], ['en', 'Inglizcha']].map(([l, s]) => `<label><span>${s}</span>${long ? `<textarea name="${name}-${l}" rows="2" maxlength="600">${esc(o?.[l] || '')}</textarea>` : `<input name="${name}-${l}" maxlength="${max}" autocomplete="off" value="${esc(o?.[l] || '')}">`}</label>`).join('')}</fieldset>`;
  const openDish = id => {
    const x = id ? itemOf(id) : null;
    edit = x ? { ...own(x), v: live['i' + id]?.v } : { r: 0 };
    $('form').className = 'wide';
    $('form').innerHTML = `<form novalidate data-dish><header><h2 id="form-name">${x ? esc(tell(x.n)) : 'Yangi taom'}</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
      <div class="body"><div id="shot"></div><div class="fields">
      ${three('n', 'Nomi', x?.n)}
      <div class="pair"><label><span>Narxi, so‘m</span><input name="p" inputmode="numeric" maxlength="13" autocomplete="off" value="${x ? num(x.p) : ''}"></label>
      <label><span>Bo‘lim</span><select name="s">${x ? '' : '<option value="">Tanlang</option>'}${sections(x ? 's' + x.s : sec[0] === 's' ? sec : '')}</select></label></div>
      <div class="pair"><label><span>Og‘irligi, gramm</span><input name="w" inputmode="numeric" maxlength="7" autocomplete="off" value="${x?.w ? num(x.w) : ''}"></label>
      <label><span>Tayyorlanishi, daqiqa</span><input name="t" inputmode="numeric" maxlength="5" autocomplete="off" value="${x?.t || ''}"></label></div>
      ${three('d', 'Tarkibi', x?.d, true)}
      <p class="hint">Ruscha yoki inglizchasi bo‘sh qolsa, mehmonga o‘zbekchasi ko‘rinadi.</p></div></div>
      <footer><p class="fault" role="alert"></p><button class="btn gold">${x ? 'Saqlash' : 'Menyuga qo‘shish'}</button>${x ? '<button type="button" class="quiet" data-drop>Menyudan olib tashlash</button>' : ''}</footer></form>`;
    drawPhoto();
    edit.first = stamp();
    if (!$('form').open) $('form').showModal();
    if (!x) $('form').querySelector('[name="n-uz"]').focus();
  };
  const field = n => $('form').querySelector(`[name="${n}"]`);
  const stamp = () => JSON.stringify([[...$('form').querySelectorAll('input:not([type=file]), textarea, select')].map(i => i.value), edit?.f, edit?.r, edit?.shot?.url]);
  const shut = async () => {
    if ($('form').dataset.busy) return;
    if (edit && stamp() !== edit.first && !await ask('O‘zgarishlar saqlanmagan. Baribir yopilsinmi?', 'Saqlamay yopish', 'Davom etish')) return;
    $('form').close();
  };
  const fail = (error, name) => {
    $('form').querySelector('.fault').textContent = why({ message: error });
    if (name) { field(name)?.setAttribute('aria-invalid', 'true'); field(name)?.focus(); }
    return false;
  };
  const busy = on => { const b = $('form').querySelector('footer .btn'); b.disabled = on; if (on) { $('form').dataset.busy = '1'; b.dataset.text = b.textContent; b.textContent = 'Saqlanmoqda…'; } else { delete $('form').dataset.busy; b.textContent = b.dataset.text || b.textContent; } };
  const read = n => ({ uz: field(n + '-uz').value.trim(), ru: field(n + '-ru').value.trim(), en: field(n + '-en').value.trim() });
  const saveDish = async () => {
    if ($('form').dataset.busy) return;
    $('form').querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
    $('form').querySelector('.fault').textContent = '';
    const item = { id: edit.id, n: read('n'), d: read('d'), p: digits(field('p').value), s: +field('s').value.slice(1), w: digits(field('w').value) || undefined, t: digits(field('t').value) || undefined, r: edit.r, f: edit.f };
    if (!item.n.uz) return fail('name', 'n-uz');
    if (!item.p || item.p > 1e8) return fail('price', 'p');
    if (!item.s) return fail('section', 's');
    if (item.w > 100000) return fail('weight', 'w');
    if (item.t > 1440) return fail('time', 't');
    if (!item.d.uz && (item.d.ru || item.d.en)) return fail('contents', 'd-uz');
    busy(true);
    try {
      if (edit.shot) {
        if (!edit.shot.key) edit.shot.key = (await call('photo', { big: edit.shot.big, small: edit.shot.small })).key;
        item.f = edit.shot.key; item.r = edit.shot.r;
      }
      take(await call('item', { item, v: edit.v }));
      busy(false);
      $('form').close();
      draw();
      toast(edit.id ? `${item.n.uz} saqlandi. Menyuda 10 soniya ichida yangilanadi.` : `${item.n.uz} menyuga qo‘shildi.`);
    } catch (e) {
      if ($('app').hidden) return;
      busy(false);
      fail(e.message);
      if (e.message === 'stale') { await loadMenu().catch(() => {}); draw(); openDish(edit.id); fail('stale'); }
    }
  };

  /* Surat: brauzerning o‘zida kichraytiriladi, serverga katta (1400) va kichik (720) nusxasi boradi */
  const shrink = async (pic, max) => {
    const k = Math.min(1, max / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    const make = (type, ql) => new Promise(done => c.toBlob(done, type, ql));
    g.drawImage(pic, 0, 0, c.width, c.height);
    let blob = null;
    for (const ql of [.84, .72, .55]) {
      blob = await make('image/webp', ql);
      if (blob?.type !== 'image/webp') { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); blob = await make('image/jpeg', ql); }
      if (blob && blob.size < 1_300_000) break;
    }
    if (!blob || blob.size >= 1_450_000) throw new Error('photo');
    const text = await new Promise((done, no) => { const f = new FileReader(); f.onload = () => done(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });
    return { blob, text };
  };
  const pickPhoto = async file => {
    if (!file) return;
    $('form').querySelector('.fault').textContent = '';
    const mine = edit;
    try {
      const pic = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const [big, small] = await Promise.all([shrink(pic, 1400), shrink(pic, 720)]);
      if (edit !== mine) return;
      edit.shot = { big: big.text, small: small.text, url: URL.createObjectURL(big.blob), r: Math.round(pic.width / pic.height * 1000) / 1000 };
      drawPhoto();
    } catch { fail('photo'); }
  };

  /* ---------- Bo‘limlar ---------- */
  const drawGroups = () => {
    const count = id => menu.items.filter(x => x.s === id && !x.x).length;
    const tools = (what, x, i, list, parent = '') => `<span class="mv"><button type="button" data-gm="-1" data-what="${what}" data-id="${x.id}" data-parent="${parent}" data-f="${what}u${x.id}"${i ? '' : ' disabled'} aria-label="${esc(tell(x.n))}: yuqoriga">↑</button><button type="button" data-gm="1" data-what="${what}" data-id="${x.id}" data-parent="${parent}" data-f="${what}d${x.id}"${i < list.length - 1 ? '' : ' disabled'} aria-label="${esc(tell(x.n))}: pastga">↓</button></span>
      <button type="button" class="btn line small" data-ge="${what}" data-id="${x.id}" data-f="${what}e${x.id}" aria-label="${esc(tell(x.n))}: nomini o‘zgartirish">Tahrirlash</button>`;
    const on = menu.cats.filter(c => !c.x), off = [...menu.cats.filter(c => c.x).map(c => ['cx', c]), ...on.flatMap(c => c.subs.filter(s => s.x).map(s => ['bx', s]))];
    $('view').innerHTML = `<div class="head"><h1>Bo‘limlar</h1><p>Menyuda shu tartibda ko‘rinadi. Taomi yo‘q bo‘lim mehmonga ko‘rinmaydi.</p><button type="button" class="btn gold" data-ge="c">Bo‘lim qo‘shish</button></div>
      ${on.map((c, i) => { const list = c.subs.filter(s => !s.x); return `<section class="lane group"><div class="g"><h2>${esc(tell(c.n))}</h2>${tools('c', c, i, on)}</div>
        <ul class="rows">${list.map((s, k) => `<li class="g"><button type="button" class="nm" data-see="${s.id}"><b>${esc(tell(s.n))}</b><span>${count(s.id)} ta taom</span></button>${tools('b', s, k, list, c.id)}</li>`).join('')}</ul>
        <button type="button" class="quiet" data-ge="b" data-parent="${c.id}">Ichki bo‘lim qo‘shish</button></section>`; }).join('')}
      ${off.length ? `<section class="lane"><h2>Olib tashlanganlar <small>${off.length}</small></h2><ul class="rows">${off.map(([w, x]) => `<li class="g"><span class="nm"><b>${esc(tell(x.n))}</b></span><button type="button" class="btn line small" data-gback="${w}" data-id="${x.id}">Menyuga qaytarish</button></li>`).join('')}</ul></section>` : ''}`;
  };
  const openGroup = (what, id, parent) => {
    const x = id && (what === 'c' ? menu.cats : subs()).find(g => g.id === id);
    edit = { group: what, id, parent };
    $('form').className = '';
    $('form').innerHTML = `<form novalidate data-group><header><h2 id="form-name">${x ? esc(tell(x.n)) : what === 'c' ? 'Yangi bo‘lim' : 'Yangi ichki bo‘lim'}</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
      <div class="body"><div class="fields">${three('n', 'Nomi', x?.n, false, 80)}</div></div>
      <footer><p class="fault" role="alert"></p><button class="btn gold">${x ? 'Saqlash' : 'Qo‘shish'}</button>${x ? '<button type="button" class="quiet" data-gdrop>Menyudan olib tashlash</button>' : ''}</footer></form>`;
    edit.first = stamp();
    $('form').showModal();
    field('n-uz').focus();
  };
  const saveGroup = async () => {
    if ($('form').dataset.busy) return;
    const n = read('n');
    if (!n.uz) return fail('name', 'n-uz');
    busy(true);
    try {
      take(await call('group', { what: edit.group, id: edit.id, parent: edit.parent, n }));
      busy(false); $('form').close(); draw();
      toast(edit.id ? `${n.uz} saqlandi.` : `${n.uz} qo‘shildi. Endi unga taom qo‘shing, shunda menyuda ko‘rinadi.`);
    } catch (e) { if ($('app').hidden) return; busy(false); fail(e.message); }
  };
  const drop = async (what, id, name, note = '') => {
    if (!await ask(`${name} menyudan olib tashlansinmi? ${note}Keyin qaytarsa bo‘ladi.`, 'Olib tashlash')) return;
    $('form').close();
    await act(() => setFlag(what, id, true), `${name} menyudan olib tashlandi.`, () => act(() => setFlag(what, id, false), `${name} menyuga qaytdi.`));
  };

  /* ---------- Hodisalar ---------- */
  document.addEventListener('click', async e => {
    wake();
    const hit = sel => e.target.closest(sel);
    let el;
    if ((el = hit('[data-tab]'))) show(el.dataset.tab);
    else if (hit('[data-again]')) begin();
    else if (hit('[data-logout]')) { stopWatch(); await call('logout').catch(() => {}); badge(); drawGate(); }
    /* Buyurtmalar */
    else if ((el = hit('[data-st]'))) { el.disabled = true; move(el.dataset.key, el.dataset.st); }
    else if ((el = hit('[data-sound]'))) { sound = el.dataset.sound === 'on'; store.set('gavhar-sound', el.dataset.sound); wake(); drawState(); setTimeout(ring, 200); }
    else if ((el = hit('[data-tg]'))) { el.disabled = true; try { await call('telegram'); toast('Sinov xabari Telegram guruhiga yuborildi.'); } catch (x) { toast(why(x), null, true); } drawState(); }
    /* Taomlar */
    else if (hit('[data-new]')) openDish();
    else if ((el = hit('[data-edit]'))) openDish(+el.dataset.edit);
    else if ((el = hit('[data-sold]'))) { const x = itemOf(+el.dataset.sold); el.disabled = true; act(() => setFlag('o', x.id, !x.o), `${tell(x.n)}: ${x.o ? 'sotuvga qaytdi' : 'tugagan deb belgilandi'}.`); }
    else if ((el = hit('[data-back]'))) { const x = itemOf(+el.dataset.back); act(() => setFlag('x', x.id, false), `${tell(x.n)} menyuga qaytdi.`); }
    else if ((el = hit('[data-mv]'))) { const x = itemOf(+el.dataset.id); act(() => call('order', { what: 'oi', id: x.s, ids: shift(chosen(), x.id, +el.dataset.mv) })); }
    else if (hit('[data-nopic]')) { edit.shot = null; edit.f = undefined; edit.r = 0; drawPhoto(); }
    else if (hit('[data-oldpic]')) { edit.shot = null; edit.f = undefined; edit.r = base.items.find(x => x.id === edit.id).r; drawPhoto(); }
    else if (hit('[data-drop]')) drop('x', edit.id, tell(itemOf(edit.id).n));
    else if (hit('[data-shut]')) shut();
    /* Bo‘limlar */
    else if ((el = hit('[data-ge]'))) openGroup(el.dataset.ge, +el.dataset.id || undefined, +el.dataset.parent || undefined);
    else if (hit('[data-gdrop]')) {
      const sub = edit.group === 'b' ? [edit.id] : menu.cats.find(c => c.id === edit.id).subs.map(s => s.id), n = menu.items.filter(x => sub.includes(x.s) && !x.x).length;
      drop(edit.group + 'x', edit.id, tell((edit.group === 'c' ? menu.cats : subs()).find(g => g.id === edit.id).n), n ? `Ichidagi ${n} ta taom ham ko‘rinmaydi. ` : '');
    }
    else if ((el = hit('[data-gback]'))) act(() => setFlag(el.dataset.gback, +el.dataset.id, false), 'Menyuga qaytdi.');
    else if ((el = hit('[data-gm]'))) {
      const c = el.dataset.what === 'c', list = c ? menu.cats.filter(x => !x.x) : menu.cats.find(x => x.id === +el.dataset.parent).subs.filter(s => !s.x);
      act(() => call('order', { what: c ? 'oc' : 'ob', id: c ? undefined : +el.dataset.parent, ids: shift(list, +el.dataset.id, +el.dataset.gm) }));
    }
    else if ((el = hit('[data-see]'))) { sec = 's' + el.dataset.see; q = kind = ''; size = 60; show('dishes'); }
  });
  document.addEventListener('submit', async e => {
    e.preventDefault();
    if (e.target.id === 'enter') {
      const b = e.target.querySelector('.btn'), note = e.target.querySelector('.fault');
      b.disabled = true; note.textContent = '';
      try { await call('login', { password: $('pass').value }); await enter(); }
      catch (x) { if ($('gate').hidden) return; b.disabled = false; note.textContent = why(x); $('pass').select(); }
    } else if ('dish' in e.target.dataset) saveDish();
    else saveGroup();
  });
  let slow;
  document.addEventListener('input', e => {
    if (e.target.id === 'q') { clearTimeout(slow); slow = setTimeout(() => { q = $('q')?.value.trim() || ''; size = 60; drawList(); }, 160); }
    else if (e.target.dataset.price || ['p', 'w'].includes(e.target.name)) {
      const el = e.target, right = el.value.length - el.selectionStart;
      el.value = digits(el.value) ? num(digits(el.value)) : '';
      el.setSelectionRange(Math.max(0, el.value.length - right), Math.max(0, el.value.length - right));
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'sec') { sec = e.target.value; size = 60; drawList(); }
    else if (e.target.id === 'kind') { kind = e.target.value; size = 60; drawList(); }
    else if (e.target.id === 'day') openDay(e.target.value);
    else if (e.target.id === 'file') pickPhoto(e.target.files[0]);
    else if (e.target.dataset.price) setPrice(+e.target.dataset.price, digits(e.target.value));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.price) e.target.blur(); });
  $('form').addEventListener('cancel', e => { e.preventDefault(); shut(); });
  $('form').addEventListener('close', () => { if (edit?.shot) URL.revokeObjectURL(edit.shot.url); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || $('app').hidden) return;
    wake(); watch();
    if (Date.now() - readAt > 60000 && !$('form').open) loadMenu().then(() => { if (tab !== 'orders' && !document.activeElement?.dataset?.price) draw(); }, () => {});
  });
  addEventListener('beforeunload', e => { if ($('form').open && edit && stamp() !== edit.first) e.preventDefault(); });

  begin();
}
