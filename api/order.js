/* Gavhar: savatdagi buyurtmani yoki ofitsiant chaqiruvini qabul qiladi: admin panelga yozadi va xodimlarning Telegram guruhiga yuboradi.
   Ikkalasidan bittasi ulangan bo‘lsa ham ishlaydi. Panel ochiq turmagan va Telegram ulanmagan bo‘lsa, mehmonga "yuborildi" deyilmaydi. */
const store = require('./_lib/store.js');
const telegram = require('./_lib/telegram.js');
const menu = require('./_lib/menu.js');

const MAX_KINDS = 60, MAX_EACH = 99;       /* bitta buyurtmada: taom turi va har biridan nechta */
const PER_MINUTE = 40;                     /* bitta internet manzilidan; restoran Wi-Fi’si hamma uchun bitta */
const KEEP = 60 * 60 * 24 * 90;             /* buyurtmalar tarixi 90 kun saqlanadi */
const visits = new Map(), sent = new Map();
let live = null;                           /* oxirgi o‘qilgan o‘zgarishlar */

const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const money = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ' ') + ' so‘m';
const clock = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());

function tooMany(ip) {
  const now = Date.now(), list = (visits.get(ip) || []).filter(x => now - x < 60000);
  list.push(now);
  visits.set(ip, list);
  if (visits.size > 500) visits.delete(visits.keys().next().value);
  return list.length > PER_MINUTE;
}

/* So‘rovni tekshiradi. Narx va nom mijozdan emas, menyudan olinadi. */
function read(body, dishes) {
  const { kind, table, key, items } = body || {};
  if (kind !== 'order' && kind !== 'waiter') return null;
  if (!/^[1-9]\d{0,2}$/.test(String(table)) || !/^[a-z0-9]{8,24}$/.test(String(key))) return null;
  if (!Array.isArray(items) || !items.length || items.length > 5000) return null;
  const rows = [], used = new Set();
  let changed = false;
  for (const row of items) {
    const [id, n] = Array.isArray(row) ? row : [];
    if (!Number.isInteger(id) || used.has(id) || !Number.isInteger(n) || n < 1) return null;
    used.add(id);
    const x = dishes.get(id);
    if (!x || x.o) changed = true; else rows.push({ x, n });
  }
  const service = Math.min(Math.max(Number(body.service) || 0, 0), 100);
  const sum = rows.reduce((a, r) => a + r.x.p * r.n, 0);
  /* Mehmon ko‘rib turgan narx eskirgan yoki taom tugagan bo‘lsa, buyurtma emas, ogohlantirish qaytadi */
  if (body.sum !== undefined && body.sum !== sum) changed = true;
  return { kind, table: String(table), key: String(key), rows, service, sum, changed };
}

function compose({ kind, table, key, rows, service, sum }) {
  const fee = sum * service / 100;
  const more = rows.length - MAX_KINDS;
  return [
    kind === 'order' ? `🧾 <b>${table}-stol: yangi buyurtma</b>` : `🙋 <b>${table}-stol ofitsiant chaqiryapti</b>`,
    kind === 'order' ? '' : '\nSavatida (hali buyurtma emas):',
    ...rows.slice(0, MAX_KINDS).map(r => `<b>${r.n} ×</b> ${esc(r.x.n.uz)}, ${money(r.x.p * r.n)}`),
    more > 0 ? `va yana ${more} xil taom` : null,
    '',
    service ? `Xizmat to‘lovi (${service}%): ${money(fee)}` : null,
    `<b>Jami: ${money(sum + fee)}</b>`,
    `№ ${key.slice(-4)}, soat ${clock()}`,
  ].filter(line => line !== null).join('\n');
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

  /* Menyuning hozirgi holati va admin panel ochiqmi */
  let base = store.ready(), panel = false;
  if (base) {
    try {
      const [flat, seen] = await store.run([['HGETALL', store.KEY.menu], ['EXISTS', store.KEY.seen]]);
      live = store.table(flat);
      panel = Boolean(seen);
    } catch (e) { console.error(e.message); base = false; }
  }
  const order = read(body, new Map(menu.open(menu.base, live).items.map(x => [x.id, x])));
  if (!order) return reply(400, 'order');
  /* Ofitsiant chaqiruvi narx o‘zgargan bo‘lsa ham ketaveradi: savatni ofitsiantning o‘zi ko‘radi */
  if (order.changed && order.kind === 'order') return store.ready() && !base ? reply(502, 'store') : reply(409, 'changed');
  if (order.kind === 'order' && (order.rows.length > MAX_KINDS || order.rows.some(r => r.n > MAX_EACH))) return reply(413, 'big');
  if (!telegram.ready() && !panel) return reply(store.ready() && !base ? 502 : 503, store.ready() && !base ? 'store' : 'setup');
  if (sent.has(order.key)) return reply(200); /* javob yo‘lda yo‘qolib, mijoz qayta bosgan */

  /* Bazaga yozish. HSETNX: bir xil raqamli buyurtma ikkinchi marta yozilmaydi */
  const list = store.KEY.orders(store.day());
  let saved = false;
  if (base) {
    const row = { k: order.kind, t: order.table, i: order.rows.map(r => [r.x.id, r.n, r.x.p, r.x.n.uz]), sum: order.sum, s: order.service, at: Date.now() };
    try {
      const [fresh] = await store.run([['HSETNX', list, order.key, JSON.stringify(row)], ['EXPIRE', list, KEEP], ['INCR', store.KEY.rev]], true);
      if (!fresh) return reply(200);
      saved = true;
    } catch (e) { console.error(e.message); }
  }
  const fail = telegram.ready() ? await telegram.send(compose(order)) : 'off';
  if (fail && !(saved && panel)) {
    /* Hech kimga yetmadi: yozuv olib tashlanadi, mehmon qayta yuborsa yangidan qabul qilinadi */
    if (saved) await store.run([['HDEL', list, order.key], ['INCR', store.KEY.rev]], true).catch(e => console.error(e.message));
    return reply(502, 'telegram');
  }
  if (fail && fail !== 'off') await store.run([['HSET', list, `tg:${order.key}`, '1']]).catch(e => console.error(e.message));
  sent.set(order.key, true);
  if (sent.size > 500) sent.delete(sent.keys().next().value);
  return reply(200);
};
