/* Telegram Bot API. Vercel sozlamalarida TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID (xodimlar guruhi) kerak. */
const crypto = require('crypto');
const token = () => (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const crew = () => (process.env.TELEGRAM_CHAT_ID || '').trim();
const ready = () => Boolean(token() && crew());
/* Webhook kaliti: Telegram uni har so‘rovda qaytaradi. Bot kalitidan hisoblanadi, alohida saqlash shart emas */
const secret = () => crypto.createHmac('sha256', token()).update('gavhar-webhook').digest('base64url');

/* Bitta so‘rov. Hech qachon xato otmaydi: { ok, result } yoki { ok: false, why }.
   why: network ulanmadi, token kalit xato, old xabar eskirgan, busy juda tez, chat boshqa rad javobi */
async function api(method, data = {}, ms = 8000, again = true) {
  let r, answer;
  try {
    r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(ms),
    });
    answer = await r.json().catch(() => ({}));
  } catch (e) {
    console.error(`Telegramga ulanib bo‘lmadi (${method}):`, e.name);
    return { ok: false, why: 'network' };
  }
  if (answer.ok) return { ok: true, result: answer.result };
  const note = String(answer.description || ''), pause = answer.parameters?.retry_after, moved = answer.parameters?.migrate_to_chat_id;
  if (/message is not modified/i.test(note)) return { ok: true };
  /* Guruh superguruhga aylansa, Telegram uning raqamini almashtiradi */
  if (moved && again) {
    console.warn(`TELEGRAM_CHAT_ID eskirgan, yangisi: ${moved}`);
    return api(method, { ...data, chat_id: moved }, ms, false);
  }
  /* Telegram "sekinroq" desa, xabar yo‘qolmasligi uchun bir marta kutib qayta yuboriladi */
  if (pause && pause <= 3 && again && /^send/.test(method)) {
    await new Promise(done => setTimeout(done, pause * 1000));
    return api(method, data, ms, false);
  }
  if (!/query is too old/i.test(note)) console.error(`Telegram rad etdi (${method}):`, r.status, note);
  return { ok: false, note, why: r.status === 401 || r.status === 404 ? 'token' : r.status === 429 ? 'busy' : /message (to edit|to delete|can't be|is not)|MESSAGE_ID_INVALID/i.test(note) ? 'old' : 'chat' };
}

/* Xodimlar guruhiga oddiy xabar. Javob: '' yuborildi, aks holda sababi */
const send = async text => { const r = await api('sendMessage', { chat_id: crew(), text, parse_mode: 'HTML' }); return r.ok ? '' : r.why; };

module.exports = { ready, crew, secret, api, send };
