/* Gavhar: Telegram bot (webhook). Telegram har bir xabar va tugma bosilganini shu manzilga yuboradi.
   Panelda "Botni yoqish" bosilganda ulanadi. So‘rov Telegram’dan kelganini maxfiy sarlavha isbotlaydi.
   Xato bo‘lsa ham 200 qaytadi: aks holda Telegram o‘sha xabarni qayta-qayta yuborib, navbat to‘xtab qoladi. */
const crypto = require('crypto');
const telegram = require('./_lib/telegram.js');
const guest = require('./_lib/guest.js');
const crew = require('./_lib/crew.js');
const { LANGS, say } = require('./_lib/words.js');

const PER_MINUTE = 90;                                   /* bitta odamdan */
const seen = new Set(), visits = new Map();
const hash = s => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));

function tooMany(id) {
  const now = Date.now(), list = (visits.get(id) || []).filter(x => now - x < 60000);
  list.push(now);
  visits.set(id, list);
  if (visits.size > 1000) visits.delete(visits.keys().next().value);
  return list.length > PER_MINUTE;
}
const langOf = code => ['ru', 'en'].includes(String(code || '').slice(0, 2)) ? code.slice(0, 2) : 'uz';

async function route(up, host) {
  const q = up.callback_query, m = q ? q.message : up.message, from = (q || m)?.from;
  if (!m?.chat || !from) return;
  if (q && String(q.data || '').startsWith('g:')) return crew.press(q);
  if (!q && await crew.hear(m)) return;
  if (m.chat.type !== 'private' || from.is_bot) return q && guest.toast(q.id);   /* guruhda oddiy gaplarga aralashmaydi */

  const c = { chat: m.chat.id, uid: from.id, name: String(from.first_name || '').replace(/\s+/g, ' ').trim().slice(0, 40), host, lang: langOf(from.language_code) };
  if (q) {
    const l = String(q.data || '').split(':')[0];
    if (Object.hasOwn(LANGS, l)) c.lang = l;
    c.msg = { id: m.message_id, photo: Boolean(m.photo?.length) };
  }
  if (tooMany(from.id)) return q && guest.toast(q.id, say(c.lang, 'slow'));
  try {
    if (q) return await guest.press(c, q);
    /* Yozilgan xabarda til ko‘rinmaydi, mehmon yozuvidan olinadi */
    c.u = await guest.read(c).catch(e => { console.error(e.message); return null; });
    if (Object.hasOwn(LANGS, c.u?.l || '')) c.lang = c.u.l;
    return await guest.hear(c, m);
  } catch (e) {
    console.error('Bot:', e.message);
    return q ? guest.toast(q.id, say(c.lang, 'oops'), true) : telegram.api('sendMessage', { chat_id: c.chat, text: say(c.lang, 'oops') });
  }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const reply = (code, ok) => res.status(code).json({ ok });
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(405, false); }
  if (!telegram.ready() || !same(req.headers['x-telegram-bot-api-secret-token'] || '', telegram.secret())) return reply(401, false);
  let up;
  try { up = req.body; } catch { /* buzilgan so‘rov: pastda tashlab ketiladi */ }
  if (!Number.isInteger(up?.update_id) || seen.has(up.update_id)) return reply(200, true);
  seen.add(up.update_id);
  if (seen.size > 2000) seen.delete(seen.values().next().value);
  try { await route(up, req.headers.host); } catch (e) { console.error('Bot:', e.message); }
  return reply(200, true);
};
