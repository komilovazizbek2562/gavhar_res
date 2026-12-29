/* Xodimlarning Telegram guruhiga xabar. Vercel sozlamalarida TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID kerak. */
const ready = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);

/* Javob: '' yuborildi, aks holda sababi */
async function send(text, chat = process.env.TELEGRAM_CHAT_ID.trim(), again = true) {
  let r, answer;
  try {
    r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN.trim()}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(8000),
    });
    answer = await r.json().catch(() => ({}));
  } catch (e) {
    console.error('Telegramga ulanib bo‘lmadi:', e.name);
    return 'network';
  }
  if (answer.ok) return '';
  /* Guruh superguruhga aylansa, Telegram uning raqamini almashtiradi */
  const moved = answer.parameters?.migrate_to_chat_id;
  if (moved && again) {
    console.warn(`TELEGRAM_CHAT_ID eskirgan, yangisi: ${moved}`);
    return send(text, moved, false);
  }
  console.error('Telegram rad etdi:', r.status, answer.description || '');
  return r.status === 401 || r.status === 404 ? 'token' : 'chat';
}

module.exports = { ready, send };
