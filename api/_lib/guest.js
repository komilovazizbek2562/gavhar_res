/* Bot: mehmon bilan suhbat. Har bir ekran shu yerda yasaladi va bitta xabar ichida almashadi.
   Tugma ichida tili ham, nima ochilishi ham yoziladi (masalan "uz:s:48:0"), shuning uchun ko‘p bosishda baza kerak bo‘lmaydi. */
const crypto = require('crypto');
const store = require('./store.js');
const telegram = require('./telegram.js');
const menu = require('./menu.js');
const orders = require('./orders.js');
const desk = require('./desk.js');
const { PLACE, LANGS, say } = require('./words.js');
const { KEY, run } = store;

const PAGE = 8, FOUND = 10, KINDS = 60, EACH = 99;       /* sahifada, qidiruvda, savatda nechta */
const GRID = 40;                                         /* stol shundan ko‘p bo‘lsa, raqami yozdiriladi */
const HOLD = 60 * 60 * 24 * 60, MINE = 5;                /* mehmon yozuvi necha soniya turadi, nechta buyurtmasi eslab qolinadi */
const ORDERS = 6, PAUSE = 600;                           /* bitta odamdan 10 daqiqada nechta buyurtma va chaqiruv */
const FRESH = 20000;                                     /* menyu xotirada necha millisoniya turadi */

const { esc } = orders;
const num = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ' ');
const newKey = () => crypto.randomBytes(8).toString('hex').slice(0, 12);
const two = list => list.reduce((rows, x, i) => (i % 2 ? rows.at(-1).push(x) : rows.push([x]), rows), []);

/* ---------- Menyu ---------- */
let known = { at: 0 };
async function readMenu() {
  if (Date.now() - known.at < FRESH) return known;
  let live = known.live || {};
  /* Baza javob bermasa ham menyu ochiladi: oxirgi ma’lum holati bilan */
  if (store.ready()) try { live = store.table((await run([['HGETALL', KEY.menu]]))[0]); } catch (e) { console.error(e.message); }
  const all = menu.open(menu.base, live);
  known = { at: Date.now(), live, ...all, find: menu.finder(all), dish: new Map(all.items.map(x => [x.id, x])), sub: new Map(all.cats.flatMap(c => c.subs.map(s => [s.id, { ...s, cat: c }]))) };
  return known;
}
const inSub = (m, id) => m.items.filter(x => x.s === id);

/* ---------- Mehmon yozuvi ---------- */
const guest = flat => { const u = store.table(flat); return { ...u, cart: Object.keys(u).filter(k => /^c\d+$/.test(k) && u[k] > 0).map(k => [+k.slice(1), Math.min(u[k], EACH)]) }; };
const read = async c => guest((await run([['HGETALL', KEY.guest(c.uid)]]))[0]);
const save = (c, ...fields) => run([['HSET', KEY.guest(c.uid), ...fields], ['EXPIRE', KEY.guest(c.uid), HOLD]]);
/* Savatdagi taomlar tasdiqlash ekranidan keyin o‘zgarmaganini shu iz bilan bilamiz */
const mark = cart => crypto.createHash('sha256').update(JSON.stringify([...cart].sort((a, b) => a[0] - b[0]))).digest('hex').slice(0, 6);

/* ---------- Ekranlar ---------- */
/* c: { chat, uid, name, lang, host, msg: { id, photo } }. Ekran: { text, keys, photo, keep: shu taomning o‘zi yangilanyapti } */
const W = (c, key, vars) => say(c.lang, key, vars);
const b = (c, text, go) => ({ text, callback_data: `${c.lang}:${go}` });
const money = (c, n) => `${num(n)} ${W(c, 'som')}`;
const isOpen = () => { const [h, m] = orders.clock().split(':').map(Number), now = h * 60 + m; return now >= PLACE.open && now < PLACE.close; };
const langs = c => Object.entries(LANGS).map(([l, name]) => ({ text: l === c.lang ? `• ${name}` : name, callback_data: `${l}:l` }));

const home = (c, table) => ({
  text: `<b>${W(c, 'name')}</b>\n${W(c, isOpen() ? 'openNow' : 'closedNow')}\n\n${W(c, 'hello')}${table ? `\n\n${W(c, 'yourTable', { t: table })}` : ''}`,
  keys: [[b(c, W(c, 'menu'), 'm')], [b(c, W(c, 'cart'), 'b'), b(c, W(c, 'mine'), 'my')], [b(c, W(c, 'waiter'), 'w')], [b(c, W(c, 'address'), 'a')],
    [{ text: W(c, 'site'), web_app: { url: `https://${c.host}/menu.html?locale=${c.lang}${table ? `&table=${table}` : ''}` } }], langs(c)],
});
const sections = async c => {
  const m = await readMenu();
  return { text: W(c, 'pickSection'), keys: [...two(m.cats.map(x => b(c, `${x.n[c.lang]} (${x.subs.reduce((a, s) => a + inSub(m, s.id).length, 0)})`, x.subs.length > 1 ? `c:${x.id}` : `s:${x.subs[0].id}:0`))), [b(c, W(c, 'home'), 'h'), b(c, W(c, 'cart'), 'b')]] };
};
const section = async (c, id) => {
  const m = await readMenu(), x = m.cats.find(y => y.id === id);
  if (!x) return sections(c);
  return { text: `<b>${esc(x.n[c.lang])}</b>`, keys: [...two(x.subs.map(s => b(c, s.n[c.lang], `s:${s.id}:0`))), [b(c, W(c, 'sections'), 'm'), b(c, W(c, 'cart'), 'b')]] };
};
const dishRow = (c, x) => [b(c, `${x.n[c.lang]}, ${x.o ? W(c, 'gone') : num(x.p)}`, `d:${x.id}`)];
const list = async (c, id, page) => {
  const m = await readMenu(), s = m.sub.get(id);
  if (!s) return sections(c);
  const all = inSub(m, id), pages = Math.ceil(all.length / PAGE), at = Math.min(Math.max(page || 0, 0), pages - 1), many = s.cat.subs.length > 1;
  return {
    text: `<b>${esc(s.n[c.lang])}</b>\n${W(c, 'pickDish')}`,
    keys: [...all.slice(at * PAGE, at * PAGE + PAGE).map(x => dishRow(c, x)),
      ...(pages > 1 ? [[b(c, '‹', `s:${id}:${(at + pages - 1) % pages}`), b(c, `${at + 1} / ${pages}`, 'n'), b(c, '›', `s:${id}:${(at + 1) % pages}`)]] : []),
      [b(c, W(c, 'sections'), many ? `c:${s.cat.id}` : 'm'), b(c, W(c, 'cart'), 'b')]],
  };
};
const dish = async (c, id, n) => {
  const m = await readMenu(), x = m.dish.get(id);
  if (!x) return { ...await sections(c), toast: W(c, 'goneMenu') };
  const page = Math.floor(inSub(m, x.s).findIndex(y => y.id === id) / PAGE), facts = [x.w && `${num(x.w)} ${W(c, 'gram')}`, x.t && `${x.t} ${W(c, 'min')}`].filter(Boolean).join(', ');
  return {
    text: [`<b>${esc(x.n[c.lang])}</b>`, `${money(c, x.p)}${facts ? `, ${facts}` : ''}`, x.d && `\n${W(c, 'contents')}: ${esc(x.d[c.lang])}`, x.o ? `\n<b>${W(c, 'goneNow')}</b>` : n ? `\n${W(c, 'inCart', { n })}, ${money(c, n * x.p)}` : ''].filter(Boolean).join('\n'),
    photo: x.r ? `https://${c.host}/${x.f ? `api/photo?k=${x.f}` : `images/menu/${id}.webp`}` : '',
    keys: [...(x.o ? [] : [n ? [b(c, '➖', `q:${id}`), b(c, String(n), 'n'), b(c, '➕', `p:${id}`)] : [b(c, W(c, 'add'), `p:${id}`)]]), [b(c, `‹ ${m.sub.get(x.s).n[c.lang]}`, `s:${x.s}:${page}`), b(c, W(c, 'cart'), 'b')]],
  };
};

/* Savat: hozir yo‘q taomlar undan olib tashlanadi va mehmonga aytiladi */
async function basket(c, u) {
  const m = await readMenu(), lost = u.cart.filter(([id]) => !m.dish.get(id) || m.dish.get(id).o), rows = u.cart.filter(r => !lost.includes(r)).map(([id, n]) => [m.dish.get(id), n]);
  if (lost.length) await run([['HDEL', KEY.guest(c.uid), ...lost.map(([id]) => 'c' + id)]]);
  const sum = rows.reduce((a, [x, n]) => a + x.p * n, 0), fee = sum * (m.live.sv || 0) / 100;
  const names = lost.map(([id]) => m.dish.get(id)?.n[c.lang] || menu.base.items.find(x => x.id === id)?.n[c.lang]).filter(Boolean).join(', ');
  return {
    rows, sum, lost: lost.length ? `${W(c, 'cartLost', { list: esc(names) || '…' })}\n\n` : '',
    lines: [...rows.slice(0, 40).map(([x, n]) => `<b>${n} ×</b> ${esc(x.n[c.lang])}, ${num(x.p * n)}`), rows.length > 40 && W(c, 'more', { n: rows.length - 40 }), '',
      fee && `${W(c, 'service', { n: m.live.sv })}: ${num(fee)}`, `<b>${W(c, 'total')}: ${money(c, sum + fee)}</b>`].filter(x => x || x === '').join('\n'),
    full: sum + fee, tables: m.live.tb || 0,
  };
}
const cart = async (c, u, note = '') => {
  const k = await basket(c, u), top = (note ? `${note}\n\n` : '') + k.lost;
  if (!k.rows.length) return { text: top + W(c, 'cartEmpty'), keys: [[b(c, W(c, 'menu'), 'm')], [b(c, W(c, 'home'), 'h')]] };
  /* Telegram bitta xabarda 100 tagacha tugma ko‘rsatadi */
  return { text: `${top}${W(c, 'cartHead')}\n${k.lines}`, keys: [...k.rows.slice(0, 30).map(([x, n]) => [b(c, '➖', `Q:${x.id}`), b(c, `${n} × ${x.n[c.lang]}`, `d:${x.id}`), b(c, '➕', `P:${x.id}`)]),
    [b(c, W(c, 'order'), 'o')], [b(c, W(c, 'waiter'), 'w')], [b(c, W(c, 'clear'), 'x'), b(c, W(c, 'menu'), 'm')]] };
};
/* Stol raqami. what: o buyurtma uchun, w ofitsiant uchun */
const pickTable = async (c, to, note = '') => {
  const what = to === 'w' ? 'w' : 'o';
  const n = (await readMenu()).live.tb || 0, top = note ? `${note}\n\n` : '', last = [b(c, W(c, 'back'), what === 'o' ? 'b' : 'h')];
  await save(c, 'w', JSON.stringify(what));
  if (!n || n > GRID) return { text: top + W(c, 'typeTable'), keys: [last] };
  const rows = []; for (let t = 1; t <= n; t++) { if (t % 5 === 1) rows.push([]); rows.at(-1).push(b(c, String(t), `t:${what}:${t}`)); }
  return { text: top + W(c, 'pickTable'), keys: [...rows, last] };
};
const noTable = async c => { const n = (await readMenu()).live.tb; return n ? W(c, 'noTable', { n }) : ''; };
const fits = async t => { const n = (await readMenu()).live.tb; return orders.TABLE.test(String(t)) && (!n || Number(t) <= n); };
const confirm = async (c, u, note = '') => {
  const k = await basket(c, u);
  if (!k.rows.length) return cart(c, { ...u, cart: [] }, k.lost.trim());
  if (!await fits(u.t)) return pickTable(c, 'o', note);
  const now = u.cart.filter(([id]) => k.rows.some(([x]) => x.id === id));
  return { text: `${note ? `${note}\n\n` : ''}${k.lost}<b>${W(c, 'tableN', { t: u.t })}</b>\n${k.lines}\n\n${W(c, 'check')}`, keys: [[b(c, W(c, 'sendOrder'), `go:${u.t}:${k.sum}:${mark(now)}:${newKey()}`)], [b(c, W(c, 'otherTable'), 'T:o'), b(c, W(c, 'cart'), 'b')]] };
};
const callWaiter = async (c, u, note = '') => await fits(u.t)
  ? { text: `${note ? `${note}\n\n` : ''}${W(c, 'askWaiter', { t: u.t })}${u.cart.length ? `\n${W(c, 'withCart')}` : ''}`, keys: [[b(c, W(c, 'yesWaiter'), `wg:${u.t}:${newKey()}`)], [b(c, W(c, 'otherTable'), 'T:w'), b(c, W(c, 'home'), 'h')]] }
  : pickTable(c, 'w', note);
const sentScreen = (c, text) => ({ text, keys: [[b(c, W(c, 'mine'), 'my')], [b(c, W(c, 'again'), 'm'), b(c, W(c, 'home'), 'h')]] });

const mine = async c => {
  const u = await read(c), list = Array.isArray(u.o) ? u.o : [], days = [...new Set(list.map(x => x[0]))], back = [b(c, W(c, 'menu'), 'm'), b(c, W(c, 'home'), 'h')];
  if (!list.length) return { text: W(c, 'mineNone'), keys: [back] };
  const out = await run(days.map(d => ['HMGET', KEY.orders(d), ...list.filter(x => x[0] === d).flatMap(([, k]) => [k, `st:${k}`])])), got = new Map();
  days.forEach((d, i) => list.filter(x => x[0] === d).forEach(([, k], j) => got.set(k, [out[i][j * 2], out[i][j * 2 + 1]])));
  const lines = list.map(([, k]) => [k, ...got.get(k)]).filter(r => r[1]).map(([k, raw, st]) => {
    const o = JSON.parse(raw), at = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit' }).format(o.at);
    return `<b>№ ${k.slice(-4)}</b>, ${W(c, 'tableN', { t: o.t })}, ${at} ${orders.clock(o.at)}\n${o.i.slice(0, 6).map(r => `${r[1]} × ${esc(r[3])}`).join(', ')}${o.i.length > 6 ? `, ${W(c, 'more', { n: o.i.length - 6 })}` : ''}\n${money(c, o.sum * (1 + (o.s || 0) / 100))}, <b>${W(c, 'st_' + (st ? JSON.parse(st) : 'new'))}</b>`;
  });
  return { text: `${W(c, 'mineHead')}\n\n${lines.join('\n\n') || W(c, 'mineNone')}`, keys: [[b(c, W(c, 'refresh'), 'my')], back] };
};
const address = c => ({ text: `${W(c, 'addressText')}\n${W(c, isOpen() ? 'openNow' : 'closedNow')}`, keys: [[b(c, W(c, 'onMap'), 'v'), { text: W(c, 'route'), url: PLACE.map }], [b(c, W(c, 'home'), 'h')]] });
const search = async (c, text) => {
  const q = text.replace(/\s+/g, ' ').trim().slice(0, 60), all = (await readMenu()).find(q), n = all.length;
  return { text: W(c, !n ? 'nothing' : n > FOUND ? 'foundMore' : 'found', { q: esc(q), n, m: FOUND }), keys: [...all.slice(0, FOUND).map(x => dishRow(c, x)), [b(c, W(c, 'menu'), 'm'), b(c, W(c, 'cart'), 'b')]] };
};

/* ---------- Yuborish ---------- */
/* Bir xil turdagi xabar o‘rnida almashadi. Matnli xabar suratliga aylanmaydi, shuning uchun yangisi yuborilib, eskisi o‘chiriladi */
async function show(c, s) {
  const m = c.msg, id = m && { message_id: m.id }, base = { chat_id: c.chat, parse_mode: 'HTML', reply_markup: { inline_keyboard: s.keys } }, words = { text: s.text, link_preview_options: { is_disabled: true } };
  if (m && (s.keep || !m.photo && !s.photo)) {
    const r = await (m.photo ? telegram.api('editMessageCaption', { ...base, ...id, caption: s.text.slice(0, 1000) }) : telegram.api('editMessageText', { ...base, ...id, ...words }));
    if (r.ok || r.why !== 'old') return;
  }
  let r = { ok: false };
  if (s.photo) r = await telegram.api('sendPhoto', { ...base, photo: s.photo, caption: s.text.length > 1000 ? s.text.replace(/<[^>]+>/g, '').slice(0, 1000) : s.text });
  /* Surat ochilmasa, taom suratsiz chiqadi */
  if (!r.ok && r.why !== 'network') r = await telegram.api('sendMessage', { ...base, ...words });
  if (r.ok && m) await telegram.api('deleteMessage', { chat_id: c.chat, ...id }, 4000);
}
const toast = (id, text, alert = false) => telegram.api('answerCallbackQuery', { callback_query_id: id, ...(text ? { text, show_alert: alert } : {}) }, 4000);

/* ---------- Savatni o‘zgartirish va yuborish ---------- */
async function change(c, id, by) {
  const m = await readMenu(), x = m.dish.get(id), k = KEY.guest(c.uid), f = 'c' + id;
  if (by > 0 && (!x || x.o)) return { u: await read(c), n: 0, note: W(c, x ? 'goneNow' : 'goneMenu') };
  const [left, , flat] = await run([['HINCRBY', k, f, by], ['EXPIRE', k, HOLD], ['HGETALL', k]]), u = guest(flat);
  if (left <= 0) { await run([['HDEL', k, f]]); return { u, n: 0, note: W(c, 'outCart') }; }
  const over = left > EACH ? ['limit', EACH] : left === 1 && by > 0 && u.cart.length > KINDS ? ['kinds', KINDS] : null;
  if (!over) return { u, n: left, note: W(c, 'inCart', { n: left }) };
  await run([left === 1 ? ['HDEL', k, f] : ['HSET', k, f, String(EACH)]]);
  return { u: { ...u, cart: u.cart.filter(r => left > 1 || r[0] !== id) }, n: left === 1 ? 0 : EACH, note: W(c, over[0], { n: over[1] }), alert: true };
}

const FAULT = { changed: 'changed', big: 'big', often: 'often' };
async function submit(c, kind, table, key, sum, was) {
  const u = await read(c), no = key.slice(-4), history = Array.isArray(u.o) ? u.o : [];
  /* Tugma ikki marta bosilgan: buyurtma allaqachon ketgan */
  if (kind === 'order' && history.some(x => x[1] === key)) return mine(c);
  if (kind === 'order' && (!u.cart.length || mark(u.cart) !== was)) return u.cart.length ? confirm(c, { ...u, t: table }, W(c, 'changed')) : cart(c, u);
  const tries = KEY.tries('tg' + c.uid), [n] = await run([['INCR', tries], ['EXPIRE', tries, PAUSE, 'NX']]);
  const error = n > ORDERS ? 'often' : await desk.place({ kind, table, key, items: u.cart, sum: kind === 'order' ? sum : undefined, guest: { id: c.uid, l: c.lang, n: c.name } });
  if (error === 'table') return pickTable(c, kind === 'order' ? 'o' : 'w', await noTable(c));
  if (error) {
    known.at = 0; /* menyu eskirgan bo‘lishi mumkin: keyingi ekran uni yangidan o‘qiydi */
    const note = W(c, FAULT[error] || 'failed');
    return error === 'changed' ? cart(c, u, note) : { toast: note, alert: true };
  }
  if (kind === 'waiter') return { ...sentScreen(c, W(c, 'sentWaiter', { t: table })), keys: [[b(c, W(c, 'menu'), 'm'), b(c, W(c, 'home'), 'h')]] };
  const sv = (await readMenu()).live.sv || 0;
  await run([['HDEL', KEY.guest(c.uid), 'w', ...u.cart.map(([id]) => 'c' + id)], ['HSET', KEY.guest(c.uid), 'o', JSON.stringify([[store.day(), key], ...history].slice(0, MINE))], ['EXPIRE', KEY.guest(c.uid), HOLD]]).catch(e => console.error(e.message));
  return sentScreen(c, W(c, 'sentOrder', { t: table, no, sum: money(c, sum * (1 + sv / 100)) }));
}

/* ---------- Tugmalar ---------- */
const GO = {
  h: c => home(c), m: c => sections(c), c: (c, id) => section(c, +id), s: (c, id, page) => list(c, +id, +page), a: c => address(c), my: c => mine(c), n: () => ({}),
  l: async c => { await save(c, 'l', JSON.stringify(c.lang)).catch(e => console.error(e.message)); return home(c); },
  d: async (c, id) => dish(c, +id, (await read(c)).cart.find(r => r[0] === +id)?.[1] || 0),
  p: async (c, id) => { const r = await change(c, +id, 1); return { ...await dish(c, +id, r.n), keep: true, toast: r.note, alert: r.alert }; },
  q: async (c, id) => { const r = await change(c, +id, -1); return { ...await dish(c, +id, r.n), keep: true, toast: r.note }; },
  b: async c => cart(c, await read(c)),
  P: async (c, id) => { const r = await change(c, +id, 1); return { ...await cart(c, r.u), toast: r.note, alert: r.alert }; },
  Q: async (c, id) => { const r = await change(c, +id, -1); return { ...await cart(c, r.u), toast: r.note }; },
  x: async c => { const u = await read(c); if (u.cart.length) await run([['HDEL', KEY.guest(c.uid), ...u.cart.map(([id]) => 'c' + id)]]); return cart(c, { cart: [] }); },
  o: async c => confirm(c, await read(c)),
  w: async c => callWaiter(c, await read(c)),
  T: (c, what) => pickTable(c, what),
  t: async (c, what, t) => {
    if (!await fits(t)) return pickTable(c, what, await noTable(c));
    await save(c, 't', JSON.stringify(t), 'w', '""');
    const u = await read(c);
    return what === 'w' ? callWaiter(c, u) : confirm(c, u);
  },
  go: (c, t, sum, was, key) => submit(c, 'order', t, String(key), +sum, was),
  wg: (c, t, key) => submit(c, 'waiter', t, String(key)),
  v: async c => { await telegram.api('sendVenue', { chat_id: c.chat, latitude: PLACE.lat, longitude: PLACE.lon, title: 'Gavhar', address: W(c, 'street') }); return {}; },
};
async function press(c, q) {
  const [, go, ...rest] = q.data.split(':');
  const s = Object.hasOwn(GO, go) ? await GO[go](c, ...rest) : home(c);
  /* Tugmadagi "soat" belgisi va ekran bir vaqtda yangilanadi */
  await Promise.all([toast(q.id, s.toast, s.alert), s.text && show(c, s)]);
}

/* ---------- Yozilgan xabar ---------- */
const SAID = {
  menu: 'm', menyu: 'm', cart: 'b', savat: 'b', orders: 'my', buyurtmalar: 'my', waiter: 'w', ofitsiant: 'w', address: 'a', manzil: 'a',
};
async function hear(c, m) {
  const text = String(m.text || '').trim(), [, word, more] = text.match(/^\/([a-z_]+)(?:@\w+)?(?:\s+(\S+))?/i) || [];
  if (!text) return show(c, { text: W(c, 'onlyText'), keys: [[b(c, W(c, 'menu'), 'm')]] });
  const cmd = word?.toLowerCase();
  if (Object.hasOwn(SAID, cmd || '')) return show(c, await GO[SAID[cmd]](c));
  if (['language', 'til'].includes(cmd)) return show(c, { text: W(c, 'pickLang'), keys: [langs(c)] });
  if (['help', 'yordam'].includes(cmd)) return show(c, { text: W(c, 'help'), keys: [[b(c, W(c, 'menu'), 'm')]] });
  if (cmd) {
    /* /start t5: stoldagi QR kod yoki havola orqali kelgan, stoli ma’lum */
    const t = more?.match(/^t(\d{1,3})$/)?.[1], good = t && await fits(t);
    await save(c, 'l', JSON.stringify(c.lang), ...(good ? ['t', JSON.stringify(t)] : [])).catch(e => console.error(e.message));
    return show(c, home(c, good ? t : c.u?.t));
  }
  /* Faqat raqam: stol raqami */
  if (/^\d{1,4}$/.test(text)) {
    const u = c.u || await read(c), what = u.w === 'w' ? 'w' : 'o';
    if (!await fits(text)) return show(c, await pickTable(c, what, await noTable(c)));
    await save(c, 't', JSON.stringify(text), 'w', '""');
    const next = { ...u, t: text };
    return show(c, u.w === 'w' ? await callWaiter(c, next) : next.cart.length ? await confirm(c, next) : { ...home(c, text), text: `${W(c, 'tableSet', { t: text })}\n\n${home(c).text}` });
  }
  return show(c, await search(c, text));
}

module.exports = { press, hear, toast, read, home };
