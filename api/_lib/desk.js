/* Buyurtmaning yo‘li: menyuga solishtirish, bazaga yozish, xodimlar guruhiga yuborish va holatini almashtirish.
   Sayt, Telegram bot va admin panel shu bitta joydan o‘tadi, shuning uchun qoidalar hammasida bir xil. */
const store = require('./store.js');
const telegram = require('./telegram.js');
const menu = require('./menu.js');
const orders = require('./orders.js');
const words = require('./words.js');
const { full } = require('../../js/sums.js');
const { KEY, run } = store;

const STATE = { new: 'Yangi', ok: 'Pishyapti', ready: 'Tayyor', done: 'Berildi', no: 'Bekor qilingan' };
/* Guruhdagi tugmalar: hozirgi holat -> qaysi holatga o‘tadi. ask: avval "rostdan ham" deb so‘raladi */
const NEXT = {
  new: [['ok', '✅ Qabul qilish'], ['ask', '✖️ Bekor qilish']],
  ok: [['ready', '🍽 Tayyor'], ['ask', '✖️ Bekor qilish']],
  ready: [['done', '☑️ Berildi']],
  done: [], no: [['new', '↩️ Qaytarish']],
};
const CALL = { new: [['done', '🙋 Men boraman']], done: [] };
const key64 = (date, key, st) => `g:${date}:${key}:${st}`;

/* Guruhdagi xabar: matni va tugmalari. by: holatni kim almashtirgani, shut: hisobi yopilgan */
function card(o, key, st = 'new', { by = '', shut = false, sure = false } = {}) {
  const date = store.day(o.at), label = shut ? 'Hisobi yopilgan' : o.k === 'waiter' && st === 'done' ? 'Ofitsiant boryapti' : STATE[st];
  const state = st === 'new' && !by && !shut ? '' : `\n\nHolati: <b>${label}</b>${by ? ` (${orders.esc(by)}, ${orders.clock()})` : ''}`;
  const steps = shut ? [] : (o.k === 'waiter' ? CALL : NEXT)[st] || [];
  const row = sure ? [['no', 'Ha, bekor qilinsin'], ['see', 'Yo‘q, qolsin']] : steps;
  return {
    text: orders.compose(o, key, st === 'new' && !shut) + state,
    parse_mode: 'HTML',
    reply_markup: { inline_keyboard: row.length ? [row.map(([to, text]) => ({ text, callback_data: key64(date, key, to) }))] : [] },
  };
}

/* Guruhga yuboradi. on: bot tugmalari yoqilgan. Javob: '' yetdi, aks holda sababi */
async function tell(o, key, on) {
  const { reply_markup, ...plain } = card(o, key), r = await telegram.api('sendMessage', { chat_id: telegram.crew(), ...plain, ...(on ? { reply_markup } : {}) });
  /* Xabar raqami saqlanadi: panelda holat almashsa, guruhdagi xabar ham yangilanadi */
  if (r.ok && on && r.result?.message_id) await run([['HSET', KEY.orders(store.day(o.at)), `mid:${key}`, String(r.result.message_id)]]).catch(e => console.error(e.message));
  return r.ok ? '' : r.why;
}

const sent = new Map();
let live = null;                                          /* oxirgi o‘qilgan o‘zgarishlar */
/* Mehmon buyurtmasi yoki ofitsiant chaqiruvi. guest: { id, l, n } botdan kelgan bo‘lsa. Javob: '' yoki xato nomi */
async function place({ kind, table, key, items, sum, service, guest }) {
  if (!['order', 'waiter'].includes(kind) || !orders.TABLE.test(String(table)) || !orders.CODE.test(String(key))) return 'order';

  /* Menyuning hozirgi holati va admin panel ochiqmi */
  let base = store.ready(), panel = false;
  if (base) {
    try {
      const [flat, seen] = await run([['HGETALL', KEY.menu], ['EXISTS', KEY.seen]]);
      live = store.table(flat);
      panel = Boolean(seen);
    } catch (e) { console.error(e.message); base = false; }
  }
  /* Narx va nom mijozdan emas, menyudan olinadi. Botda ofitsiantni savatsiz ham chaqirsa bo‘ladi */
  const bare = guest && kind === 'waiter' && Array.isArray(items) && !items.length;
  const want = bare ? { rows: [], sum: 0 } : orders.rowsOf(items, new Map(menu.open(menu.base, live).items.map(x => [x.id, x])));
  if (!want) return 'order';
  if (live?.tb && Number(table) > live.tb) return 'table';
  const down = store.ready() && !base;
  /* Mehmon ko‘rib turgan narx eskirgan yoki taom tugagan bo‘lsa, buyurtma emas, ogohlantirish qaytadi.
     Ofitsiant chaqiruvi esa ketaveradi: savatni ofitsiantning o‘zi ko‘radi */
  if (kind === 'order') {
    if (want.changed || sum !== undefined && sum !== want.sum) return down ? 'store' : 'changed';
    if (want.big) return 'big';
  }
  if (!telegram.ready() && !panel) return down ? 'store' : 'setup';
  if (sent.has(key)) return ''; /* javob yo‘lda yo‘qolib, mijoz qayta bosgan */

  const o = { k: kind, t: String(table), i: want.rows, sum: want.sum, s: live?.sv ?? Math.min(Math.max(Number(service) || 0, 0), 100), at: Date.now(), ...(guest ? { u: [guest.id, guest.l], g: guest.n } : {}) };
  let saved = false;
  if (base) {
    try {
      if (!await orders.add(key, o)) return '';
      saved = true;
    } catch (e) { console.error(e.message); }
  }
  const list = KEY.orders(store.day(o.at));
  const fail = telegram.ready() ? await tell(o, key, saved && Boolean(live?.bt)) : 'off';
  if (fail && !(saved && panel)) {
    /* Hech kimga yetmadi: yozuv olib tashlanadi, mehmon qayta yuborsa yangidan qabul qilinadi */
    if (saved) await run([['HDEL', list, key], ['INCR', KEY.rev]], true).catch(e => console.error(e.message));
    return 'telegram';
  }
  if (fail && fail !== 'off') await run([['HSET', list, `tg:${key}`, '1'], ['INCR', KEY.rev]], true).catch(e => console.error(e.message));
  sent.set(key, true);
  if (sent.size > 500) sent.delete(sent.keys().next().value);
  return '';
}

/* Holatni almashtirish buyruqlari. o: buyurtma, was: oldingi holati, rd: tayyor bo‘lgan vaqti bormi */
function step({ date, key, o, was, rd, st, who }) {
  const list = KEY.orders(date), set = [`st:${key}`, JSON.stringify(st)], drop = [];
  if (st === 'ready') set.push(`rd:${key}`, Date.now()); else if (rd && ['new', 'ok'].includes(st)) drop.push(`rd:${key}`);
  if (st === 'no') set.push(`no:${key}`, JSON.stringify([Date.now(), who.n])); else if (was === 'no') drop.push(`no:${key}`);
  /* Bekor qilish va undan qaytarish tarixga yoziladi, oshxonaning odatdagi bosqichlari emas */
  const told = o.k === 'order' && was !== st && (st === 'no' || was === 'no') ? store.trace(who, st === 'no' ? 'cancel' : 'uncancel', { t: o.t, s: full(o), was, no: key.slice(-4), ...(date === store.day() ? {} : { d: date }) }) : [];
  return [['HSET', list, ...set], ...(drop.length ? [['HDEL', list, ...drop]] : []), ...told];
}

/* Holat almashganini guruhdagi xabarga va botdan buyurtma bergan mehmonga yetkazadi. Xato bo‘lsa ish to‘xtamaydi */
async function spread({ o, key, date, st, who, mid }) {
  if (!telegram.ready()) return;
  const news = date === store.day() && Array.isArray(o.u) && words.WORDS[`${o.k}_${st}`];
  await Promise.all([
    mid && telegram.api('editMessageText', { chat_id: telegram.crew(), message_id: Number(mid), ...card(o, key, st, { by: who.n }) }, 4000),
    news && telegram.api('sendMessage', { chat_id: o.u[0], parse_mode: 'HTML', text: words.say(o.u[1], `${o.k}_${st}`, { t: o.t, no: key.slice(-4) }) }, 4000),
  ]);
}

module.exports = { STATE, NEXT, CALL, card, tell, place, step, spread };
