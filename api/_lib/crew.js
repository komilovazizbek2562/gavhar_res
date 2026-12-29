/* Bot: xodimlar guruhi. Buyurtma tagidagi tugmalar va ikkita buyruq. Faqat TELEGRAM_CHAT_ID guruhidan qabul qilinadi */
const store = require('./store.js');
const telegram = require('./telegram.js');
const orders = require('./orders.js');
const desk = require('./desk.js');
const { KEY, run } = store;
const { esc } = orders;

const ours = chat => String(chat?.id) === telegram.crew();
const nameOf = from => [from?.first_name, from?.last_name].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Guruh a’zosi';
const answer = (q, text, alert = false) => telegram.api('answerCallbackQuery', { callback_query_id: q.id, text, show_alert: alert }, 4000);

/* Ma’lumot: g:<kun>:<buyurtma>:<holat>. ask: "rostdan ham bekor qilinsinmi", see: xabarni yangilash */
async function press(q) {
  const [, date, key, st] = q.data.split(':'), m = q.message;
  if (!ours(m?.chat) || !orders.CODE.test(String(key))) return answer(q);
  if (date !== store.day()) return answer(q, 'Bu o‘tgan kunning buyurtmasi. Uni boshqaruvchi panelda o‘zgartiradi.', true);
  const [[raw, before, shut, rd]] = await run([['HMGET', KEY.orders(date), key, `st:${key}`, `cl:${key}`, `rd:${key}`]]);
  if (!raw) return answer(q, 'Bu buyurtma topilmadi.', true);
  const o = JSON.parse(raw), was = before ? JSON.parse(before) : 'new', who = { n: nameOf(q.from), role: 'tg' }, steps = (o.k === 'waiter' ? desk.CALL : desk.NEXT)[was] || [];
  const put = (st, more) => telegram.api('editMessageText', { chat_id: m.chat.id, message_id: m.message_id, ...desk.card(o, key, st, more) });
  if (shut) return Promise.all([answer(q, 'Bu stolning hisobi yopilgan.'), put(was, { shut: true })]);
  if (st === 'see') return Promise.all([answer(q), put(was)]);
  /* Tugma eskirgan: shu orada panelda yoki boshqa odam holatini almashtirgan */
  if (!steps.some(([to]) => to === (st === 'no' ? 'ask' : st))) return Promise.all([answer(q, `Holati allaqachon o‘zgargan: ${o.k === 'waiter' ? 'ofitsiant boryapti' : desk.STATE[was].toLowerCase()}.`), put(was)]);
  if (st === 'ask') return Promise.all([answer(q), put(was, { sure: true })]);
  await run([...desk.step({ date, key, o, was, rd, st, who }), ['INCR', KEY.rev]], true);
  await Promise.all([answer(q, o.k === 'waiter' ? 'Yozildi: siz boryapsiz' : `Yozildi: ${desk.STATE[st].toLowerCase()}`), desk.spread({ o, key, date, st, who, mid: m.message_id })]);
}

const ago = at => { const n = Math.max(Math.round((Date.now() - at) / 6e4), 0); return n < 60 ? `${n} daqiqa` : `${Math.floor(n / 60)} soat ${n % 60} daqiqa`; };
const SAY = {
  /* Hali tugamagan buyurtmalar, eskisi birinchi */
  async navbat() {
    const all = orders.listOf(store.table((await run([['HGETALL', KEY.orders(store.day())]]))[0])).filter(o => !o.cl && (o.k === 'waiter' ? o.st === 'new' : !['done', 'no'].includes(o.st))).reverse();
    if (!all.length) return 'Kutayotgan buyurtma yo‘q.';
    return [`<b>Navbatda ${all.length} ta</b>`, ...all.slice(0, 30).map(o => `${o.k === 'waiter' ? '🙋' : { new: '🆕', ok: '👨‍🍳', ready: '🍽' }[o.st]} <b>${esc(o.t)}-stol</b>, ${o.k === 'waiter' ? 'ofitsiant chaqiryapti' : `№ ${o.key.slice(-4)}, ${desk.STATE[o.st].toLowerCase()}`}, ${ago(o.at)} oldin`), all.length > 30 ? `va yana ${all.length - 30} ta` : ''].filter(Boolean).join('\n');
  },
  /* Kunlik holat. Tushum guruhga yozilmaydi: u faqat boshqaruvchining panelida */
  async bugun() {
    const [flat, live] = await run([['HGETALL', KEY.orders(store.day())], ['HGETALL', KEY.menu]]), all = orders.listOf(store.table(flat)), list = all.filter(o => o.k === 'order'), of = st => list.filter(o => !o.cl && o.st === st).length;
    const menu = require('./menu.js'), gone = menu.open(menu.base, store.table(live)).items.filter(x => x.o).map(x => x.n.uz), busy = new Set(list.filter(o => !o.cl && o.st !== 'no').map(o => o.t));
    return [`<b>Bugun, soat ${orders.clock()} holatiga</b>`, `Buyurtmalar: ${list.filter(o => o.st !== 'no').length}, bekor qilingani: ${list.filter(o => o.st === 'no').length}`, `Yangi: ${of('new')}, pishyapti: ${of('ok')}, tayyor: ${of('ready')}`,
      `Band stollar: ${busy.size}${busy.size ? ` (${[...busy].sort((a, b) => a - b).join(', ')})` : ''}`, `Ofitsiant chaqiruvlari: ${all.length - list.length}`, gone.length ? `Tugagan taomlar: ${gone.slice(0, 20).map(esc).join(', ')}${gone.length > 20 ? ` va yana ${gone.length - 20} ta` : ''}` : ''].filter(Boolean).join('\n');
  },
};
/* Javob: true bo‘lsa, buyruq shu yerda bajarildi */
async function hear(m) {
  const cmd = String(m.text || '').match(/^\/([a-z]+)/i)?.[1].toLowerCase();
  if (!ours(m.chat) || !Object.hasOwn(SAY, cmd || '')) return false;
  await telegram.api('sendMessage', { chat_id: m.chat.id, parse_mode: 'HTML', text: await SAY[cmd]() });
  return true;
}

module.exports = { press, hear };
