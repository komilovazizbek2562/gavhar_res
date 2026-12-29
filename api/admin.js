/* Gavhar: admin panel serveri. Vercel sozlamalarida ADMIN_PASSWORD (kamida 8 belgi) va ulangan baza kerak.
   ADMIN_PASSWORD bilan boshqaruvchi kiradi, xodimlar esa paneldan berilgan o‘z kodi bilan. Kim nima qila olishi CAN jadvalida. */
const crypto = require('crypto');
const store = require('./_lib/store.js');
const telegram = require('./_lib/telegram.js');
const menu = require('./_lib/menu.js');
const book = require('./_lib/orders.js');
const sums = require('../js/sums.js');

const { KEY, run } = store;
const COOKIE = 'gavhar_admin', DAYS = 30, SEEN = 300;     /* SEEN: panel oxirgi marta ko‘ringandan keyin necha soniya "ochiq" hisoblanadi */
const TRIES = 10, TRIES_ALL = 300, PAUSE = 900;          /* 15 daqiqada noto‘g‘ri parollar: bitta manzildan va jami */
const PHOTO_KEEP = 86400, PHOTO_MAX = 2_000_000;
const FIRST = '2026-12-01';                              /* bundan oldin saytdan buyurtma olinmagan */
const STAFF_MAX = 60;

const CAN = {
  owner: null,                                           /* hammasi */
  hall: ['menu', 'orders', 'status', 'add', 'bill', 'beat'],
  kitchen: ['menu', 'orders', 'status', 'flag', 'beat'],
};

class Bad extends Error { constructor(code, error) { super(error); this.code = code; } }
const need = (ok, error, code = 400) => { if (!ok) throw new Bad(code, error); };

/* ---------- Kirish ---------- */
const password = () => (process.env.ADMIN_PASSWORD || '').trim();
const secret = () => crypto.createHash('sha256').update(`gavhar|${password()}|${store.token()}`).digest();
const sign = text => crypto.createHmac('sha256', secret()).update(text).digest('base64url');
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());
const makeToken = (...who) => { const head = [Date.now() + DAYS * 864e5, crypto.randomBytes(9).toString('base64url'), ...who].join('.'); return `${head}.${sign(head)}`; };

/* Xodimlar: { id, n: ismi, r: vazifasi, h: kodining izi, v: kod yangilansa almashadi, at }. Kodning o‘zi hech qayerda saqlanmaydi */
const mark = code => crypto.createHmac('sha256', `gavhar-staff|${store.token()}`).update(String(code).toLowerCase().replace(/[^a-z0-9]/g, '')).digest('base64url');
let team = { at: 0, list: {} };
const readTeam = async (old = 0) => {
  if (Date.now() - team.at >= old) team = { list: store.table((await run([['HGETALL', KEY.staff]]))[0]), at: Date.now() };
  return team.list;
};
/* Kirgan odam: { role, n } yoki null. Xodim ro‘yxatdan olinsa yoki kodi yangilansa, ko‘pi bilan bir daqiqada chiqib qoladi */
async function person(req) {
  if (password().length < 8) return null;
  const raw = (req.headers.cookie || '').split(';').map(c => c.trim()).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || '';
  const cut = raw.lastIndexOf('.'), head = raw.slice(0, Math.max(cut, 0)), [until, , id, v] = head.split('.');
  if (!head || !same(raw.slice(cut + 1), sign(head)) || !(Number(until) > Date.now())) return null;
  if (id === undefined) return { role: 'owner', n: 'Boshqaruvchi' };
  const x = store.ready() && (await readTeam(60000))[id];
  return x && x.v === v && Object.hasOwn(CAN, x.r) ? { role: x.r, n: x.n } : null;
}
const setCookie = (res, value, age) => res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/api/admin; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`);
const setup = () => ({ password: !password() ? 'none' : password().length < 8 ? 'short' : 'ok', store: store.ready(), telegram: telegram.ready() });

async function login(body, req, res) {
  need(setup().password === 'ok' && store.ready(), 'setup', 503);
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  /* Urinish parol tekshirilishidan oldin sanaladi */
  const [mine, , all] = await run([['INCR', KEY.tries(ip)], ['EXPIRE', KEY.tries(ip), PAUSE, 'NX'], ['INCR', KEY.tries('*')], ['EXPIRE', KEY.tries('*'), PAUSE, 'NX']]);
  need(mine <= TRIES && all <= TRIES_ALL, 'often', 429);
  const word = String(body.password || '').trim();
  let x = null;
  if (!same(word, password())) {
    const h = mark(word);
    x = Object.values(await readTeam()).find(y => same(y.h, h));
    need(x, 'password', 401);
  }
  await run([['DEL', KEY.tries(ip)]]);
  setCookie(res, x ? makeToken(x.id, x.v) : makeToken(), DAYS * 86400);
  return x ? { role: x.r, name: x.n } : { role: 'owner', name: 'Boshqaruvchi' };
}

/* ---------- Menyu ---------- */
const readMenu = async () => { const live = store.table((await run([['HGETALL', KEY.menu]]))[0]); return { live, all: menu.full(menu.base, live) }; };
/* {kalit: qiymat} yozadi, null bo‘lsa o‘chiradi. Javobni panel o‘zidagi nusxaga qo‘yadi */
async function save(fields, more = []) {
  await run([...Object.entries(fields).map(([k, v]) => v === null ? ['HDEL', KEY.menu, k] : ['HSET', KEY.menu, k, JSON.stringify(v)]), ['INCR', KEY.mrev], ...more], true);
  return { set: fields };
}
const line = (v, max) => { const s = String(v ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim(); need(s.length <= max, 'long'); return s; };
const words = (o, max) => ({ uz: line(o?.uz, max), ru: line(o?.ru, max), en: line(o?.en, max) });
const whole = (v, min, max, error) => { need(Number.isInteger(v) && v >= min && v <= max, error); return v; };
const newId = async () => 10000 + (await run([['INCR', KEY.seq]]))[0];

async function saveItem({ item, v }) {
  need(item && typeof item === 'object', 'item');
  const { live, all } = await readMenu();
  const old = item.id === undefined ? null : all.items.find(x => x.id === item.id) || menu.base.items.find(x => x.id === item.id);
  need(item.id === undefined || old, 'gone', 404);
  /* Shu taomni boshqa qurilmadan ham o‘zgartirishgan bo‘lsa, ustidan yozib yuborilmaydi */
  if (old) need((live['i' + old.id]?.v || 0) === (v || 0), 'stale', 409);
  const sub = all.cats.flatMap(c => c.subs).find(s => s.id === item.s);
  need(sub, 'section');
  const next = { id: old ? old.id : await newId(), s: sub.id, p: whole(item.p, 1, 100_000_000, 'price'), n: words(item.n, 120) };
  need(next.n.uz, 'name');
  const d = words(item.d, 600);
  if (d.uz || d.ru || d.en) { need(d.uz, 'contents'); next.d = d; }
  if (item.w) next.w = whole(item.w, 1, 100_000, 'weight');
  if (item.t) next.t = whole(item.t, 1, 1440, 'time');

  /* Surat: yangi yuklangan (f), asl fayl (f yo‘q, r bor) yoki suratsiz (r = 0) */
  const more = [], was = live['i' + next.id]?.f, first = menu.base.items.find(x => x.id === next.id);
  if (item.f) {
    need(/^[a-z0-9]{12,24}$/.test(item.f) && Number(item.r) > 0.1 && Number(item.r) < 10, 'photo');
    next.f = item.f; next.r = Math.round(item.r * 1000) / 1000;
    if (item.f !== was) {
      const [big, small] = await run([['EXISTS', KEY.photo(item.f, 'b')], ['EXISTS', KEY.photo(item.f, 's')]]);
      need(big && small, 'photo');
      more.push(['PERSIST', KEY.photo(item.f, 'b')], ['PERSIST', KEY.photo(item.f, 's')]);
    }
  } else next.r = item.r && first?.r ? first.r : 0;
  if (was && was !== next.f) more.push(['EXPIRE', KEY.photo(was, 'b'), PHOTO_KEEP], ['EXPIRE', KEY.photo(was, 's'), PHOTO_KEEP]);
  next.v = Date.now();
  return { id: next.id, ...await save({ ['i' + next.id]: next }, more) };
}

/* Tugagan (o), olib tashlangan (x), bo‘limni olib tashlash (cx, bx) */
async function flag({ what, id, on }, who) {
  need(who.role === 'owner' || what === 'o', 'role', 403);
  need(['o', 'x', 'cx', 'bx'].includes(what) && Number.isInteger(id), 'flag');
  const { all } = await readMenu();
  const list = what === 'cx' ? all.cats : what === 'bx' ? all.cats.flatMap(c => c.subs) : all.items;
  need(list.some(x => x.id === id), 'gone', 404);
  return save({ [what + id]: on ? 1 : null });
}

/* Bo‘lim (c) yoki ichki bo‘lim (b): yangi yoki nomini o‘zgartirish */
async function saveGroup({ what, id, parent, n }) {
  need(what === 'c' || what === 'b', 'group');
  const name = words(n, 80);
  need(name.uz, 'name');
  const { all } = await readMenu();
  if (id !== undefined) {
    const old = (what === 'c' ? all.cats : all.cats.flatMap(c => c.subs)).find(x => x.id === id);
    need(old, 'gone', 404);
    return { id, ...await save({ [what + id]: what === 'c' ? { id, n: name } : { id, c: old.c, n: name } }) };
  }
  const fresh = await newId();
  if (what === 'b') {
    need(all.cats.some(c => c.id === parent), 'section');
    return { id: fresh, ...await save({ ['b' + fresh]: { id: fresh, c: parent, n: name } }) };
  }
  /* Taom ichki bo‘limga qo‘shiladi, shuning uchun yangi bo‘lim bitta ichki bo‘lim bilan ochiladi */
  const inner = await newId();
  return { id: fresh, ...await save({ ['c' + fresh]: { id: fresh, n: name }, ['b' + inner]: { id: inner, c: fresh, n: name } }) };
}

async function saveOrder({ what, id, ids }) {
  need(['oc', 'ob', 'oi'].includes(what) && Array.isArray(ids) && ids.length <= 1000 && ids.every(Number.isInteger) && new Set(ids).size === ids.length, 'order');
  need(what === 'oc' || Number.isInteger(id), 'order');
  return save({ [what === 'oc' ? 'oc' : what + id]: ids });
}

/* Surat brauzerda kichraytirilib keladi. Taom saqlanmasa, bir kundan keyin o‘zi o‘chadi */
async function savePhoto({ big, small }) {
  const check = text => {
    need(typeof text === 'string' && text.length < PHOTO_MAX && /^[A-Za-z0-9+/]+=*$/.test(text), 'photo');
    const head = Buffer.from(text.slice(0, 24), 'base64');
    need(head.toString('latin1', 0, 4) === 'RIFF' && head.toString('latin1', 8, 12) === 'WEBP' || head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff, 'photo');
    return text;
  };
  const key = Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
  await run([['SET', KEY.photo(key, 'b'), check(big), 'EX', PHOTO_KEEP], ['SET', KEY.photo(key, 's'), check(small), 'EX', PHOTO_KEEP]], true);
  return { key };
}

/* Stollar soni (tb) va xizmat foizi (sv): mehmon sahifasi ham shularni o‘qiydi */
const saveSettings = ({ tb, sv }) => save({ tb: whole(tb, 1, 300, 'tables'), sv: whole(sv, 0, 30, 'service') || null });

/* ---------- Buyurtmalar ---------- */
const DAY = /^\d{4}-\d\d-\d\d$/;
let last = { known: '' }, seenAt = 0;                    /* bugungi ro‘yxatning oxirgi o‘qilgani: ekranlar shuni bo‘lishadi */

const keep = (date, rev, flat) => {
  const today = store.day(), out = { known: store.stamp('o', rev || 0, today), day: date, today, orders: book.listOf(store.table(flat)) };
  if (date === today) last = out;
  return out;
};
/* Oshxonaga pul va chaqiruvlar bormaydi */
const view = (out, who) => who.role !== 'kitchen' ? out : { ...out, orders: out.orders.filter(o => o.k === 'order').map(({ sum, s, ...o }) => ({ ...o, i: o.i.map(r => [r[0], r[1], 0, r[3]]) })) };
const dayOf = (day, who) => {
  const date = day || store.day();
  need(DAY.test(date), 'day');
  need(who.role === 'owner' || date === store.day(), 'role', 403);
  return date;
};

/* want: ekran api/pulse’dan olgan belgi. Shu holat xotirada bo‘lsa, bazaga bormaymiz */
async function orders({ day, known, want }, who) {
  const date = dayOf(day, who), today = date === store.day();
  if (today && want && last.known === want && last.day === date) return want === known ? { known, same: true } : view(last, who);
  const [rev, flat] = await run([['GET', KEY.rev], ['HGETALL', KEY.orders(date)]], true);
  const out = keep(date, rev, flat);
  return today && out.known === known ? { known, same: true } : view(out, who);
}
/* Yozadi va shu zahoti yangi ro‘yxatni qaytaradi */
async function write(date, todo, who) {
  const old = date !== store.day() ? [['HDEL', KEY.sums, date]] : [];
  const out = await run([...todo, ...old, ['INCR', KEY.rev], ['HGETALL', KEY.orders(date)]], true);
  return view(keep(date, out.at(-2), out.at(-1)), who);
}
/* Panel ochiq turganini bildiradi: Telegram ishlamay qolsa, mehmon buyurtmasi shu belgiga qarab qabul qilinadi */
async function beat() {
  if (Date.now() - seenAt > 100000) { await run([['SET', KEY.seen, '1', 'EX', SEEN]]); seenAt = Date.now(); }
  return {};
}

const STEPS = { owner: ['new', 'ok', 'ready', 'done', 'no'], hall: ['new', 'ok', 'ready', 'done', 'no'], kitchen: ['new', 'ok', 'ready'] };
async function setStatus({ day, key, st }, who) {
  const date = dayOf(day, who), list = KEY.orders(date);
  need(book.CODE.test(String(key)) && STEPS[who.role].includes(st), 'status');
  const [[raw, was, closed, ready]] = await run([['HMGET', list, key, `st:${key}`, `cl:${key}`, `rd:${key}`]]);
  need(raw, 'gone', 404);
  need(!closed, 'closed', 409);
  if (who.role === 'kitchen') need(JSON.parse(raw).k === 'order' && !['"done"', '"no"'].includes(was), 'closed', 409);
  const set = [`st:${key}`, JSON.stringify(st)], drop = [];
  if (st === 'ready') set.push(`rd:${key}`, Date.now()); else if (ready && ['new', 'ok'].includes(st)) drop.push(`rd:${key}`);
  if (st === 'no') set.push(`no:${key}`, JSON.stringify([Date.now(), who.n])); else if (was === '"no"') drop.push(`no:${key}`);
  return write(date, [['HSET', list, ...set], ...(drop.length ? [['HDEL', list, ...drop]] : [])], who);
}

/* Ofitsiant yoki boshqaruvchi kiritgan buyurtma */
async function addOrder({ t, items, sum, m, key }, who) {
  need(book.TABLE.test(String(t)) && book.CODE.test(String(key)), 'order');
  const live = store.table((await run([['HGETALL', KEY.menu]]))[0]);
  need(!live.tb || Number(t) <= live.tb, 'table');
  const want = book.rowsOf(items, new Map(menu.open(menu.base, live).items.map(x => [x.id, x])));
  need(want, 'order');
  need(!want.changed && sum === want.sum, 'changed', 409);
  need(!want.big, 'big', 413);
  const note = line(m, 200), o = { k: 'order', t: String(t), i: want.rows, sum: want.sum, s: live.sv || 0, at: Date.now(), w: who.n, ...(note ? { m: note } : {}) };
  if (await book.add(key, o) && telegram.ready() && await telegram.send(book.compose(o, key)))
    await run([['HSET', KEY.orders(store.day(o.at)), `tg:${key}`, '1'], ['INCR', KEY.rev]], true);
  return orders({}, who);
}

/* Stol hisobi: keys dagi buyurtmalar yopiladi (on) yoki qayta ochiladi. Ekranda ko‘rinmagan yangi buyurtma yopilib ketmaydi */
async function bill({ day, keys, on }, who) {
  const date = dayOf(day, who), list = KEY.orders(date);
  need(Array.isArray(keys) && keys.length && keys.length <= 200 && keys.every(k => book.CODE.test(String(k))), 'order');
  const all = store.table((await run([['HGETALL', list]]))[0]), set = [], drop = [];
  for (const k of new Set(keys)) {
    need(all[k], 'gone', 404);
    const st = all[`st:${k}`] || 'new', closed = all[`cl:${k}`];
    if (on && !closed && st !== 'no') { set.push(`st:${k}`, '"done"'); if (all[k].k === 'order') set.push(`cl:${k}`, JSON.stringify([Date.now(), st, who.n])); }
    if (!on && closed) { set.push(`st:${k}`, JSON.stringify(closed[1])); drop.push(`cl:${k}`); }
  }
  if (!set.length) return orders({ day: date }, who);
  return write(date, [['HSET', list, ...set], ...(drop.length ? [['HDEL', list, ...drop]] : [])], who);
}

/* ---------- Hisobot ---------- */
const shift = (day, by) => new Date(Date.parse(day + 'T00:00:00Z') + by * 864e5).toISOString().slice(0, 10);
const count = flat => sums.day(book.listOf(store.table(flat)));
/* Tugagan kunlar hisobi bir marta sanaladi va gavhar:sums da turadi */
async function pastDays(days) {
  const out = {}, miss = [];
  for (let i = 0; i < days.length; i += 60) {
    const part = days.slice(i, i + 60), [rows] = await run([['HMGET', KEY.sums, ...part]]);
    part.forEach((d, k) => { if (rows[k]) out[d] = JSON.parse(rows[k]); else miss.push(d); });
  }
  for (let i = 0; i < miss.length; i += 60) {
    const part = miss.slice(i, i + 60), rows = await run(part.map(d => ['HGETALL', KEY.orders(d)]));
    part.forEach((d, k) => { out[d] = count(rows[k]); });
    await run([['HSET', KEY.sums, ...part.flatMap(d => [d, JSON.stringify(out[d])])]]);
  }
  return out;
}
/* from..to davri va undan oldingi xuddi shuncha kun. Davr bugun bilan tugasa, oldingisining oxirgi kuni ham shu soatgacha olinadi */
async function report({ from, to }) {
  const today = store.day();
  need(DAY.test(from) && DAY.test(to) && from <= to && to <= today && shift(from, 366) > to, 'day');
  const days = []; for (let d = from; d <= to; d = shift(d, 1)) days.push(d);
  const n = days.length, before = days.map(d => shift(d, -n)), half = to === today ? before.at(-1) : '';
  const [past, [now, cut]] = await Promise.all([
    pastDays([...before, ...days].filter(d => d >= FIRST && d !== today && d !== half)),
    half ? run([['HGETALL', KEY.orders(today)], ['HGETALL', KEY.orders(half)]]) : [],
  ]);
  if (half) {
    past[today] = count(now);
    const until = Date.now() - n * 864e5;
    past[half] = sums.day(book.listOf(store.table(cut)).filter(o => o.at <= until));
  }
  const of = d => past[d] || sums.blank(), was = sums.merge(before.map(of));
  return { from, to, today, days: days.map(d => [d, of(d).n, of(d).sum]), now: sums.merge(days.map(of)), was: before.at(-1) < FIRST ? null : { n: was.n, sum: was.sum, no: was.no } };
}

/* ---------- Xodimlar ---------- */
const newCode = () => { const pick = (from, n) => Array.from({ length: n }, () => from[crypto.randomInt(from.length)]).join(''); return `${pick('abcdefghjkmnpqrstuvwxyz', 4)}-${pick('23456789', 4)}`; };
const staff = async () => ({ staff: Object.values(await readTeam()).map(({ id, n, r, at }) => ({ id, n, r, at })).sort((a, b) => a.at - b.at) });
/* Yangi xodim yoki code = true bo‘lsa, yangi kod qaytadi: u faqat shu javobda ko‘rinadi */
async function saveStaff({ id, n, r, code }) {
  const list = await readTeam(), old = id === undefined ? null : list[id];
  need(id === undefined || old, 'gone', 404);
  need(old || Object.keys(list).length < STAFF_MAX, 'staff');
  const name = line(n, 40);
  need(name, 'person');
  need(r !== 'owner' && Object.hasOwn(CAN, r), 'job');
  const word = old && !code ? null : newCode();
  const x = { id: old ? old.id : String(await newId()), n: name, r, h: word ? mark(word) : old.h, v: word ? crypto.randomBytes(5).toString('hex') : old.v, at: old ? old.at : Date.now() };
  await run([['HSET', KEY.staff, x.id, JSON.stringify(x)]]);
  return { ...await staff(), ...(word ? { code: word, name } : {}) };
}
async function dropStaff({ id }) {
  await run([['HDEL', KEY.staff, String(id)]]);
  return staff();
}

async function testTelegram() {
  need(telegram.ready(), 'tg-off');
  const why = await telegram.send('✅ Gavhar: sinov xabari. Saytdagi buyurtmalar shu guruhga keladi.');
  need(!why, 'tg-' + why);
  return {};
}

const WORK = {
  menu: async () => ({ live: (await readMenu()).live }), item: saveItem, flag, group: saveGroup, order: saveOrder, photo: savePhoto, settings: saveSettings,
  orders, status: setStatus, add: addOrder, bill, beat, report, staff, 'staff-save': saveStaff, 'staff-drop': dropStaff, telegram: testTelegram,
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const reply = (code, data) => res.status(code).json({ ok: code === 200, ...data });
  try {
    if (req.method === 'GET') { const who = await person(req); return reply(200, { in: Boolean(who), role: who?.role, name: who?.n, setup: setup() }); }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); throw new Bad(405, 'method'); }
    need(/^application\/json/i.test(req.headers['content-type'] || ''), 'type', 415);
    /* Boshqa saytdan yuborilgan so‘rov qabul qilinmaydi */
    const from = req.headers.origin;
    if (from) { let host = ''; try { host = new URL(from).host; } catch { /* noto‘g‘ri manzil: pastda rad etiladi */ } need(host === req.headers.host, 'origin', 403); }
    let body;
    try { body = req.body; } catch { throw new Bad(400, 'json'); }
    need(body && typeof body === 'object', 'json');
    if (body.do === 'login') return reply(200, await login(body, req, res));
    if (body.do === 'logout') { setCookie(res, '', 0); return reply(200, {}); }
    const who = await person(req);
    need(who, 'login', 401);
    need(store.ready(), 'setup', 503);
    need(Object.hasOwn(WORK, body.do), 'do');
    need(!CAN[who.role] || CAN[who.role].includes(body.do), 'role', 403);
    return reply(200, await WORK[body.do](body, who));
  } catch (e) {
    if (e instanceof Bad) return reply(e.code, { error: e.message });
    console.error(e.message);
    return reply(502, { error: 'store' });
  }
};
