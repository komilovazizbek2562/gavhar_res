/* Gavhar: savatdagi buyurtmani yoki ofitsiant chaqiruvini xodimlarning Telegram guruhiga yuboradi.
   Vercel sozlamalarida ikkita maxfiy qiymat kerak: TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID. */
globalThis.window = {};
require('../data/menu.js');
const dishes = new Map(globalThis.window.GAVHAR.items.map(x => [x.id, x]));
delete globalThis.window;

const MAX_KINDS = 60, MAX_EACH = 99;       /* bitta buyurtmada: taom turi va har biridan nechta */
const PER_MINUTE = 40;                     /* bitta internet manzilidan; restoran Wi-Fi’si hamma uchun bitta */
const visits = new Map(), sent = new Map();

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
function read(body) {
  const { kind, table, key, items } = body || {};
  if (kind !== 'order' && kind !== 'waiter') return null;
  if (!/^[1-9]\d{0,2}$/.test(String(table)) || !/^[a-z0-9]{8,24}$/.test(String(key))) return null;
  if (!Array.isArray(items) || !items.length || items.length > dishes.size) return null;
  const rows = [], used = new Set();
  for (const row of items) {
    const [id, n] = Array.isArray(row) ? row : [];
    if (!dishes.has(id) || used.has(id) || !Number.isInteger(n) || n < 1) return null;
    used.add(id);
    rows.push({ x: dishes.get(id), n });
  }
  const service = Math.min(Math.max(Number(body.service) || 0, 0), 100);
  return { kind, table: String(table), key: String(key), rows, service };
}

function compose({ kind, table, key, rows, service }) {
  const sum = rows.reduce((a, r) => a + r.x.p * r.n, 0), fee = sum * service / 100;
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

async function telegram(text, chat = process.env.TELEGRAM_CHAT_ID.trim(), again = true) {
  const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN.trim()}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML' }),
    signal: AbortSignal.timeout(8000),
  });
  const answer = await r.json().catch(() => ({}));
  if (answer.ok) return true;
  /* Guruh superguruhga aylansa, Telegram uning raqamini almashtiradi */
  const moved = answer.parameters?.migrate_to_chat_id;
  if (moved && again) {
    console.warn(`TELEGRAM_CHAT_ID eskirgan, yangisi: ${moved}`);
    return telegram(text, moved, false);
  }
  console.error('Telegram rad etdi:', r.status, answer.description || '');
  return false;
}

module.exports = async (req, res) => {
  const reply = (code, error) => res.status(code).json(error ? { ok: false, error } : { ok: true });
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(405, 'method'); }
  if (!/^application\/json/i.test(req.headers['content-type'] || '')) return reply(415, 'type');

  let body;
  try { body = req.body; } catch { return reply(400, 'json'); }
  const order = read(body);
  if (!order) return reply(400, 'order');
  if (order.kind === 'order' && (order.rows.length > MAX_KINDS || order.rows.some(r => r.n > MAX_EACH))) return reply(413, 'big');
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) return reply(503, 'setup');
  if (sent.has(order.key)) return reply(200); /* javob yo‘lda yo‘qolib, mijoz qayta bosgan */
  if (tooMany(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim())) return reply(429, 'often');

  try {
    if (!await telegram(compose(order))) return reply(502, 'telegram');
  } catch (e) {
    console.error('Telegramga ulanib bo‘lmadi:', e.name);
    return reply(502, 'telegram');
  }
  sent.set(order.key, true);
  if (sent.size > 500) sent.delete(sent.keys().next().value);
  return reply(200);
};
