/* Gavhar: savatdagi buyurtmani yoki ofitsiant chaqiruvini qabul qiladi: admin panelga yozadi va xodimlarning Telegram guruhiga yuboradi.
   Ikkalasidan bittasi ulangan bo‘lsa ham ishlaydi. Panel ochiq turmagan va Telegram ulanmagan bo‘lsa, mehmonga "yuborildi" deyilmaydi. */
const store = require('./_lib/store.js');
const telegram = require('./_lib/telegram.js');
const { place } = require('./_lib/desk.js');

const PER_MINUTE = 40;                     /* bitta internet manzilidan; restoran Wi-Fi’si hamma uchun bitta */
const CODES = { order: 400, table: 400, changed: 409, big: 413, telegram: 502, store: 502, setup: 503 };
const visits = new Map();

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

  const { kind, table, key, items, sum, service } = body || {};
  const error = await place({ kind, table, key, items, sum, service });
  return reply(error ? CODES[error] : 200, error);
};
