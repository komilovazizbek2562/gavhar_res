/* Gavhar: admin panel serveri. Vercel sozlamalarida ADMIN_PASSWORD (kamida 8 belgi) va ulangan baza kerak. */
const crypto = require('crypto');
const store = require('./_lib/store.js');
const telegram = require('./_lib/telegram.js');
const menu = require('./_lib/menu.js');

const { KEY, run } = store;
const COOKIE = 'gavhar_admin', DAYS = 30, SEEN = 180;     /* SEEN: panel oxirgi marta ko‘ringandan keyin necha soniya "ochiq" hisoblanadi */
const TRIES = 10, TRIES_ALL = 300, PAUSE = 900;          /* 15 daqiqada noto‘g‘ri parollar: bitta manzildan va jami */
const PHOTO_KEEP = 86400, PHOTO_MAX = 2_000_000;

class Bad extends Error { constructor(code, error) { super(error); this.code = code; } }
const need = (ok, error, code = 400) => { if (!ok) throw new Bad(code, error); };

/* ---------- Kirish ---------- */
const password = () => (process.env.ADMIN_PASSWORD || '').trim();
const secret = () => crypto.createHash('sha256').update(`gavhar|${password()}|${store.token()}`).digest();
const sign = text => crypto.createHmac('sha256', secret()).update(text).digest('base64url');
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());
const makeToken = () => { const head = `${Date.now() + DAYS * 864e5}.${crypto.randomBytes(9).toString('base64url')}`; return `${head}.${sign(head)}`; };
function inside(req) {
  if (password().length < 8) return false;
  const raw = (req.headers.cookie || '').split(';').map(c => c.trim()).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  const [until, salt, mark] = (raw || '').split('.');
  return Boolean(mark) && same(mark, sign(`${until}.${salt}`)) && Number(until) > Date.now();
}
const setCookie = (res, value, age) => res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/api/admin; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`);
const setup = () => ({ password: !password() ? 'none' : password().length < 8 ? 'short' : 'ok', store: store.ready(), telegram: telegram.ready() });

async function login(body, req, res) {
  need(setup().password === 'ok' && store.ready(), 'setup', 503);
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  /* Urinish parol tekshirilishidan oldin sanaladi */
  const [mine, , all] = await run([['INCR', KEY.tries(ip)], ['EXPIRE', KEY.tries(ip), PAUSE, 'NX'], ['INCR', KEY.tries('*')], ['EXPIRE', KEY.tries('*'), PAUSE, 'NX']]);
  need(mine <= TRIES && all <= TRIES_ALL, 'often', 429);
  need(same(String(body.password || '').trim(), password()), 'password', 401);
  await run([['DEL', KEY.tries(ip)]]);
  setCookie(res, makeToken(), DAYS * 86400);
  return {};
}

/* ---------- Menyu ---------- */
const readMenu = async () => { const live = store.table((await run([['HGETALL', KEY.menu]]))[0]); return { live, all: menu.full(menu.base, live) }; };
/* {kalit: qiymat} yozadi, null bo‘lsa o‘chiradi. Javobni panel o‘zidagi nusxaga qo‘yadi */
async function save(fields, more = []) {
  await run([...Object.entries(fields).map(([k, v]) => v === null ? ['HDEL', KEY.menu, k] : ['HSET', KEY.menu, k, JSON.stringify(v)]), ...more], true);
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
async function flag({ what, id, on }) {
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

/* ---------- Buyurtmalar ---------- */
let rev = { n: 0, at: 0 }, seenAt = 0;
async function orders({ day, known, watch }) {
  need(/^\d{4}-\d\d-\d\d$/.test(day || store.day()), 'day');
  const date = day || store.day(), now = Date.now();
  const todo = [];
  if (now - rev.at > 3000) todo.push(['GET', KEY.rev]);
  /* Panel ochiq turganini bildiradi: shu belgi bo‘lsagina mehmon buyurtmasi qabul qilinadi */
  if (watch && now - seenAt > 60000) todo.push(['SET', KEY.seen, '1', 'EX', SEEN]);
  if (todo.length) {
    const out = await run(todo);
    if (todo[0][0] === 'GET') rev = { n: Number(out[0]) || 0, at: now };
    if (todo.at(-1)[0] === 'SET') seenAt = now;
  }
  const stamp = `${date}:${rev.n}`;
  if (known === stamp) return { known, same: true };
  const all = store.table((await run([['HGETALL', KEY.orders(date)]]))[0]);
  const list = Object.keys(all).filter(k => !k.includes(':')).map(k => ({ key: k, ...all[k], st: all['st:' + k] || 'new', tg: all['tg:' + k] ? 1 : 0 })).sort((a, b) => b.at - a.at);
  return { known: stamp, day: date, today: store.day(), orders: list };
}
async function setStatus({ day, key, st }) {
  need(/^\d{4}-\d\d-\d\d$/.test(day) && /^[a-z0-9]{8,24}$/.test(key) && ['new', 'ok', 'done', 'no'].includes(st), 'status');
  const [there] = await run([['HEXISTS', KEY.orders(day), key]]);
  need(there, 'gone', 404);
  await run([['HSET', KEY.orders(day), 'st:' + key, JSON.stringify(st)], ['INCR', KEY.rev]], true);
  rev.at = 0;
  return orders({ day });
}
async function testTelegram() {
  need(telegram.ready(), 'tg-off');
  const why = await telegram.send('✅ Gavhar: sinov xabari. Saytdagi buyurtmalar shu guruhga keladi.');
  need(!why, 'tg-' + why);
  return {};
}

const WORK = { menu: async () => ({ live: (await readMenu()).live }), item: saveItem, flag, group: saveGroup, order: saveOrder, photo: savePhoto, orders, status: setStatus, telegram: testTelegram };

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const reply = (code, data) => res.status(code).json({ ok: code === 200, ...data });
  try {
    if (req.method === 'GET') return reply(200, { in: inside(req), setup: setup() });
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
    need(inside(req), 'login', 401);
    need(store.ready(), 'setup', 503);
    need(Object.hasOwn(WORK, body.do), 'do');
    return reply(200, await WORK[body.do](body));
  } catch (e) {
    if (e instanceof Bad) return reply(e.code, { error: e.message });
    console.error(e.message);
    return reply(502, { error: 'store' });
  }
};
