/* Gavhar boshqaruvi: kirish, chap menyu, umumiy oynalar. Boshqa fayllar o‘z ekranini VIEWS ga, tugmalarini CLICK ga,
   shakllarini SUBMIT ga qo‘shadi. Fayllar bitta umumiy maydonda ishlaydi, tartibi admin.html da. */
lang = 'uz';
const $ = id => document.getElementById(id);
const base = window.GAVHAR_BASE;
const tell = o => o.uz || o.ru || o.en || '';
const digits = s => +String(s).replace(/\D/g, '');

/* VIEWS.kalit = { name, icon, part, who: [vazifalar], draw(), badge?() }; CLICK.kalit: data-kalit bosilganda */
const VIEWS = {}, CLICK = {}, SUBMIT = {};
const JOBS = { owner: 'Boshqaruvchi', hall: 'Ofitsiant', cash: 'Kassir', kitchen: 'Oshpaz', tg: 'Telegram guruhi' };
let me = { role: '', name: '' };

const WHY = {
  login: 'Kirish muddati tugagan. Qayta kiring.',
  password: 'Parol yoki kod noto‘g‘ri. Qayta kiriting.',
  often: 'Juda ko‘p urinish bo‘ldi. 15 daqiqadan keyin qayta kiriting.',
  setup: 'Panel hali Vercel’da sozlanmagan. Sahifani yangilab, ko‘rsatmani bajaring.',
  role: 'Bu ish sizning kodingizga ochilmagan. Boshqaruvchiga ayting.',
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
  long: 'Matn juda uzun. Nomi 120, tarkibi 600, izoh 200 belgidan oshmasin.',
  photo: 'Surat yuklanmadi. Boshqa JPG yoki PNG surat tanlang.',
  closed: 'Bu buyurtma yopilgan. Avval hisobini qayta oching.',
  changed: 'Menyu yangilandi: taom tugagan yoki narxi o‘zgargan. Ro‘yxatni tekshirib, qayta yuboring.',
  table: 'Bunday raqamli stol yo‘q.',
  big: 'Buyurtma juda katta. Uni ikkiga bo‘lib yuboring.',
  tables: 'Stollar soni 1 dan 300 gacha bo‘ladi.',
  service: 'Xizmat to‘lovi 0 dan 30 foizgacha bo‘ladi.',
  person: 'Xodimning ismini yozing.',
  staff: 'Xodimlar soni 60 taga yetdi. Ishlamayotganlarini olib tashlang.',
  day: 'Bu davrni ochib bo‘lmaydi. Ko‘pi bilan bir yilni tanlang.',
  date: 'Kunni tanlang: bugun yoki o‘tgan bir yil ichidagi kun.',
  money: 'Summani so‘mda yozing, masalan 120 000.',
  pay: 'To‘lovlar yig‘indisi hisobga teng emas. Summalarni tekshiring.',
  short: 'Pul yetmaydi, hisob yopilmadi. Qolgani karta yoki ilovada to‘lansa, “Bo‘lib to‘lash”ni tanlang.',
  moved: 'Hisob shu orada o‘zgardi: uni boshqa odam yopgan yoki buyurtma bekor qilingan. Ro‘yxat yangilandi, summani tekshiring.',
  'tg-off': 'Telegram ulanmagan: Vercel’da TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID yo‘q.',
  'tg-token': 'Telegram bot kalitini tanimadi. TELEGRAM_BOT_TOKEN qiymatini tekshiring.',
  'tg-chat': 'Bot guruhga yoza olmadi. Bot guruhga qo‘shilganini va TELEGRAM_CHAT_ID to‘g‘riligini tekshiring.',
  'tg-network': 'Telegram javob bermadi. Bir ozdan keyin qayta sinang.',
  'tg-busy': 'Telegram sekinroq bosishni so‘radi. Bir daqiqadan keyin qayta urinib ko‘ring.',
  'tg-no': 'Telegram bu so‘rovni qabul qilmadi. Bir ozdan keyin qayta bosing.',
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

/* ---------- Belgilar ---------- */
const ICONS = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  chart: 'M4 20h16M7 16v-5m5 5V5m5 11V9',
  hall: 'M4 10h16M12 10v9m-4 0h8M5 10l1-4h12l1 4',
  kitchen: 'M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2 11h3m14 0h3M9 7c0-1.5 1-1.500 1-3m4 3c0-1.500 1-1.500 1-3',
  list: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6',
  dish: 'M3 17h18M5 17a7 7 0 0 1 14 0M12 10V8m-1 0h2',
  group: 'M4 5h7v6H4zm9 0h7v6h-7zM4 13h7v6H4zm9 0h7v6h-7z',
  qr: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h2v2h-2zm4 0h2m-6 4v2m4-2h2v2h-2z',
  cash: 'M4 7h16v12H4zM4 7l2-3h12l2 3M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  flow: 'M7 20V5M3.500 8.500 7 5l3.500 3.500M17 4v15m-3.500-3.500L17 19l3.500-3.500',
  log: 'M12 21a9 9 0 1 0-8.500-6M3 9v6h6M12 7.500V12l3.200 2',
  staff: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6m1-15.500a3.500 3.500 0 0 1 0 6.500m2 3.500c2 .8 3 2.700 3 5.500',
  gear: 'M4 7h9m5 0h2M4 17h3m5 0h8M15.500 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zm-6 10a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  more: 'M4 7h16M4 12h16M4 17h16',
  plus: 'M12 5v14M5 12h14',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4',
};
const ico = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`;

/* ---------- Kirish va sozlash ---------- */
const LOGO = '<img src="images/brand/logo.png" width="544" height="143" alt="Gavhar restaurant">';
const drawGate = (note = '') => {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  $('app').hidden = true; $('gate').hidden = false;
  $('gate').innerHTML = `<form class="enter" id="enter" data-form="enter">${LOGO}
    <h1>Boshqaruv</h1><input type="text" name="username" value="admin" autocomplete="username" hidden>
    <label for="pass">Parol yoki xodim kodi</label><input id="pass" type="password" autocomplete="current-password" autocapitalize="none" required>
    <button class="btn gold">Kirish</button><p class="fault" role="alert">${esc(note)}</p></form>`;
  $('pass').focus();
};
const drawSetup = s => {
  const row = (ok, name, text) => `<li class="${ok ? 'done' : ''}"><b>${name}${ok ? ': tayyor' : ''}</b>${ok ? '' : `<p>${text}</p>`}</li>`;
  $('gate').innerHTML = `<section class="enter setup">${LOGO}<h1>Panelni ulash</h1>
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
    await enter(s);
  } catch (e) {
    $('gate').innerHTML = `<section class="enter">${LOGO}<h1>Server javob bermadi</h1><p>Internetni tekshirib, qayta urinib ko‘ring.</p><button type="button" class="btn gold" data-again>Qayta urinish</button></section>`;
  }
};
const enter = async s => {
  me = { role: s.role, name: s.name };
  await Promise.all([loadMenu(), readFeed()]);
  $('gate').hidden = true; $('app').hidden = false;
  $('app').dataset.role = me.role;
  drawNav();
  show(location.hash.slice(1), true);
  watch();
};
CLICK.again = () => begin();
CLICK.logout = async () => { stopWatch(); await call('logout').catch(() => {}); history.replaceState(null, '', location.pathname); document.title = 'Gavhar boshqaruvi'; drawGate(); };
SUBMIT.enter = async form => {
  const b = form.querySelector('.btn'), note = form.querySelector('.fault');
  b.disabled = true; note.textContent = '';
  try { await enter(await call('login', { password: $('pass').value })); }
  catch (x) { if ($('gate').hidden) return; b.disabled = false; note.textContent = why(x); $('pass')?.select(); }
};

/* ---------- Menyu va ekranlar ---------- */
let setup = {}, live = {}, menu = { cats: [], items: [] }, tab = '';
const subs = () => menu.cats.flatMap(c => c.subs.map(s => ({ ...s, cat: c })));
const rebuild = () => { menu = window.MENU.full(base, live); OWN.clear(); menu.items.forEach(x => { if (x.f) OWN.set(x.id, x.f); }); };
const loadMenu = async () => { live = (await call('menu')).live; rebuild(); };
/* Server saqlagan kalitlarni o‘zimizdagi nusxaga qo‘yadi */
const take = out => { for (const [k, v] of Object.entries(out.set || {})) if (v === null) delete live[k]; else live[k] = v; rebuild(); return out; };

const PARTS = ['', 'Zal va oshxona', 'Pul', 'Menyu', 'Boshqaruv'];
const mine = () => Object.entries(VIEWS).filter(([, v]) => v.who.includes(me.role)).sort((a, b) => a[1].part - b[1].part);
const drawNav = () => {
  const list = mine(), item = ([k, v]) => `<button type="button" data-tab="${k}">${ico(v.icon)}<span>${v.name}</span><b data-badge="${k}" hidden></b></button>`;
  $('nav').innerHTML = PARTS.map((name, i) => { const part = list.filter(([, v]) => Math.floor(v.part) === i); return part.length ? `<div>${name && list.length > 4 ? `<h2>${name}</h2>` : ''}${part.map(item).join('')}</div>` : ''; }).join('');
  /* Telefonda pastki qator: eng kerakli to‘rttasi, qolgani "Barchasi" da */
  const few = list.filter(([, v]) => v.quick || list.length < 5).slice(0, 4);
  $('dock').innerHTML = few.map(item).join('') + `<button type="button" data-more aria-expanded="false" aria-controls="side">${ico('more')}<span>Barchasi</span></button>`;
  $('sell').hidden = !CAN_SELL();
  $('me').innerHTML = `<b>${esc(me.name)}</b>${me.role === 'owner' ? '' : `<span>${JOBS[me.role]}</span>`}`;
};
const CAN_SELL = () => me.role !== 'kitchen';
const badges = () => {
  document.querySelectorAll('[data-badge]').forEach(b => { const n = VIEWS[b.dataset.badge].badge?.() || 0; b.hidden = !n; b.textContent = n; });
};
/* Bir xil chiqsa qayta chizilmaydi, qayta chizilganda bosilgan tugma joyida qoladi */
let painted = new WeakMap();
const forget = () => { painted = new WeakMap(); };
const fill = (el, html) => {
  if (painted.get(el) === html) return false;
  const f = el.contains(document.activeElement) ? document.activeElement.dataset.f : '';
  el.innerHTML = html; painted.set(el, html);
  if (f) el.querySelector(`[data-f="${f}"]`)?.focus({ preventScroll: true });
  return true;
};
const paint = html => fill($('view'), html);
const draw = () => { if (!tab || $('app').hidden) return; VIEWS[tab].draw(); badges(); drawSheet(); };
const show = (next, replace) => {
  const list = mine().map(([k]) => k);
  tab = list.includes(next) ? next : me.role === 'cash' ? 'cash' : list[0];
  if (location.hash !== '#' + tab) history[replace ? 'replaceState' : 'pushState'](null, '', '#' + tab);
  document.querySelectorAll('[data-tab]').forEach(b => { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  drawer(false);
  forget(); $('view').innerHTML = ''; $('view').dataset.view = tab;
  VIEWS[tab].open?.();
  draw();
  scrollTo({ top: 0, behavior: 'instant' });
};
const drawer = on => { document.body.classList.toggle('nav-open', on); document.querySelector('[data-more]')?.setAttribute('aria-expanded', on); };
CLICK.tab = el => show(el.dataset.tab);
CLICK.more = () => drawer(!document.body.classList.contains('nav-open'));
CLICK.shade = () => drawer(false);
addEventListener('popstate', () => { if (!$('app').hidden) show(location.hash.slice(1), true); });

/* ---------- Umumiy oynalar ---------- */
let gone;
/* undo: “Qaytarish” tugmasi, more: yana bitta tugma [yozuvi, ishi] */
const toast = (text, undo, bad, more) => {
  clearTimeout(gone);
  const box = $('toast');
  /* Ochiq oyna ustida ham ko‘rinsin */
  (document.querySelector('dialog[open]:not(#ask)') || document.body).append(box);
  box.hidden = false;
  box.className = bad ? 'bad' : '';
  box.innerHTML = `<p>${esc(text)}</p>${undo ? '<button type="button">Qaytarish</button>' : ''}${more ? `<button type="button">${more[0]}</button>` : ''}`;
  const jobs = [undo, more?.[1]].filter(Boolean);
  box.querySelectorAll('button').forEach((b, i) => { b.onclick = () => { box.hidden = true; jobs[i](); }; });
  gone = setTimeout(() => { box.hidden = true; }, undo || bad ? 9000 : 4000);
};
document.addEventListener('close', e => { if (e.target.contains($('toast'))) document.body.append($('toast')); }, true);
/* Bajaradi, natijani aytadi, xato bo‘lsa sababini ko‘rsatadi */
const act = async (job, text, undo) => {
  try { take(await job()); draw(); if (text) toast(text, undo); return true; }
  catch (e) {
    if (['stale', 'gone'].includes(e.message)) await loadMenu().catch(() => {});
    if (!$('app').hidden) { forget(); draw(); }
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

/* ---------- Hodisalar ---------- */
document.addEventListener('click', e => {
  wake();
  /* Eng ichkaridagi tanish tugma ishlaydi */
  for (let el = e.target.closest?.('button, a, [data-shade]'); el; el = el.parentElement?.closest('button, a, [data-shade]')) {
    const key = Object.keys(el.dataset).find(k => Object.hasOwn(CLICK, k));
    if (key) return CLICK[key](el, e);
  }
});
document.addEventListener('submit', e => { e.preventDefault(); SUBMIT[e.target.dataset.form]?.(e.target); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('nav-open')) drawer(false); });
/* Pul maydonlari yozilayotganda 45 000 ko‘rinishida turadi */
document.addEventListener('input', e => {
  if (!('money' in e.target.dataset)) return;
  const el = e.target, right = el.value.length - el.selectionStart;
  el.value = digits(el.value) ? num(digits(el.value)) : '';
  el.setSelectionRange(Math.max(0, el.value.length - right), Math.max(0, el.value.length - right));
});
