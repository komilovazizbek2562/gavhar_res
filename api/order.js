/* Gavhar: savatdagi buyurtmani yoki ofitsiant chaqiruvini qabul qiladi: admin panelga yozadi va xodimlarning Telegram guruhiga yuboradi.
   Ikkalasidan bittasi ulangan bo‘lsa ham ishlaydi. Panel ochiq turmagan va Telegram ulanmagan bo‘lsa, mehmonga "yuborildi" deyilmaydi. */
const store = require('./_lib/store.js');
const telegram = require('./_lib/telegram.js');
const menu = require('./_lib/menu.js');
const orders = require('./_lib/orders.js');

const PER_MINUTE = 40;                     /* bitta internet manzilidan; restoran Wi-Fi’si hamma uchun bitta */
const visits = new Map(), sent = new Map();
let live = null;                           /* oxirgi o‘qilgan o‘zgarishlar */

function tooMany(ip) {
  const now = Date.now(), list = (visits.get(ip) || []).filter(x => now - x < 60000);
  list.push(now);
  visits.set(ip, list);
  if (visits.size > 500) visits.delete(visits.keys().next().value);
  return list.length > PER_MINUTE;
}

module.exports = async (req, res) => {
  const reply = (code, error) => res.status(code).json(error ? { ok: false, error } : { ok: true });
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(405, 'method'); }
  if (!/^application\/json/i.test(req.headers['content-type'] || '')) return reply(415, 'type');

  let body;
  try { body = req.body; } catch { return reply(400, 'json'); }
  if (!store.ready() && !telegram.ready()) return reply(503, 'setup');
  if (tooMany(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim())) return reply(429, 'often');

  const { kind, table, key, items } = body || {};
  if (!['order', 'waiter'].includes(kind) || !orders.TABLE.test(String(table)) || !orders.CODE.test(String(key))) return reply(400, 'order');

  /* Menyuning hozirgi holati va admin panel ochiqmi */
  let base = store.ready(), panel = false;
  if (base) {
    try {
      const [flat, seen] = await store.run([['HGETALL', store.KEY.menu], ['EXISTS', store.KEY.seen]]);
      live = store.table(flat);
      panel = Boolean(seen);
    } catch (e) { console.error(e.message); base = false; }
  }
  /* Narx va nom mijozdan emas, menyudan olinadi */
  const want = orders.rowsOf(items, new Map(menu.open(menu.base, live).items.map(x => [x.id, x])));
  if (!want) return reply(400, 'order');
  if (live?.tb && Number(table) > live.tb) return reply(400, 'table');
  const down = store.ready() && !base;
  /* Mehmon ko‘rib turgan narx eskirgan yoki taom tugagan bo‘lsa, buyurtma emas, ogohlantirish qaytadi.
     Ofitsiant chaqiruvi esa ketaveradi: savatni ofitsiantning o‘zi ko‘radi */
  if (kind === 'order') {
    if (want.changed || body.sum !== undefined && body.sum !== want.sum) return down ? reply(502, 'store') : reply(409, 'changed');
    if (want.big) return reply(413, 'big');
  }
  if (!telegram.ready() && !panel) return down ? reply(502, 'store') : reply(503, 'setup');
  if (sent.has(key)) return reply(200); /* javob yo‘lda yo‘qolib, mijoz qayta bosgan */

  const o = { k: kind, t: String(table), i: want.rows, sum: want.sum, s: live?.sv ?? Math.min(Math.max(Number(body.service) || 0, 0), 100), at: Date.now() };
  let saved = false;
  if (base) {
    try {
      if (!await orders.add(key, o)) return reply(200);
      saved = true;
    } catch (e) { console.error(e.message); }
  }
  const list = store.KEY.orders(store.day(o.at));
  const fail = telegram.ready() ? await telegram.send(orders.compose(o, key)) : 'off';
  if (fail && !(saved && panel)) {
    /* Hech kimga yetmadi: yozuv olib tashlanadi, mehmon qayta yuborsa yangidan qabul qilinadi */
    if (saved) await store.run([['HDEL', list, key], ['INCR', store.KEY.rev]], true).catch(e => console.error(e.message));
    return reply(502, 'telegram');
  }
  if (fail && fail !== 'off') await store.run([['HSET', list, `tg:${key}`, '1'], ['INCR', store.KEY.rev]], true).catch(e => console.error(e.message));
  sent.set(key, true);
  if (sent.size > 500) sent.delete(sent.keys().next().value);
  return reply(200);
};
