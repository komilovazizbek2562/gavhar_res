/* Buyurtmalar: mehmon savati ham, ofitsiant kiritgani ham shu yerdan o‘tadi */
const store = require('./store.js');
const { full } = require('../../js/sums.js');
const { KEY, run } = store;

const MAX_KINDS = 60, MAX_EACH = 99;                     /* bitta buyurtmada: taom turi va har biridan nechta */
const TABLE = /^[1-9]\d{0,2}$/, CODE = /^[a-z0-9]{8,24}$/;

const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const money = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ' ') + ' so‘m';
const clock = (at = Date.now()) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at);

/* [[taom raqami, soni]] -> narxi va nomi menyudan olingan qatorlar. Noto‘g‘ri bo‘lsa null */
function rowsOf(items, dishes) {
  if (!Array.isArray(items) || !items.length || items.length > 5000) return null;
  const rows = [], used = new Set();
  let changed = false;
  for (const row of items) {
    const [id, n] = Array.isArray(row) ? row : [];
    if (!Number.isInteger(id) || used.has(id) || !Number.isInteger(n) || n < 1) return null;
    used.add(id);
    const x = dishes.get(id);
    if (!x || x.o) changed = true; else rows.push([x.id, n, x.p, x.n.uz]);
  }
  return { rows, changed, sum: rows.reduce((a, r) => a + r[1] * r[2], 0), big: rows.length > MAX_KINDS || rows.some(r => r[1] > MAX_EACH) };
}

/* o: { k: order | waiter, t: stol, i: qatorlar, sum, s: xizmat foizi, at, w: kim kiritgan, m: izoh,
   u: [Telegram raqami, tili] va g: ismi, buyurtma botdan kelgan bo‘lsa } */
function compose(o, key, fresh = true) {
  const fee = o.sum * (o.s || 0) / 100, rows = [];
  /* Telegram bitta xabarga 4096 belgidan ortig‘ini olmaydi */
  let size = 0;
  for (const r of o.i.slice(0, MAX_KINDS)) { const line = `<b>${r[1]} ×</b> ${esc(r[3])}, ${money(r[1] * r[2])}`; if ((size += line.length) > 3400) break; rows.push(line); }
  const more = o.i.length - rows.length;
  return [
    o.k === 'order' ? `🧾 <b>${o.t}-stol: ${fresh ? 'yangi buyurtma' : 'buyurtma'}</b>` : `🙋 <b>${o.t}-stol ofitsiant ${fresh ? 'chaqiryapti' : 'chaqirdi'}</b>`,
    o.k === 'order' ? '' : o.i.length ? '\nSavatida (hali buyurtma emas):' : null,
    ...rows,
    more > 0 ? `va yana ${more} xil taom` : null,
    o.m ? `\n✍️ <b>${esc(o.m)}</b>` : null,
    '',
    o.s ? `Xizmat to‘lovi (${o.s}%): ${money(fee)}` : null,
    o.i.length ? `<b>Jami: ${money(o.sum + fee)}</b>` : null,
    `№ ${key.slice(-4)}, soat ${clock(o.at)}${o.w ? `, ${esc(o.w)}` : o.g !== undefined ? `, botdan: ${esc(o.g || 'mehmon')}` : ''}`,
  ].filter(line => line !== null).join('\n');
}

/* HSETNX: bir xil raqamli buyurtma ikkinchi marta yozilmaydi */
async function add(key, o, more = []) {
  const list = KEY.orders(store.day(o.at));
  const [fresh] = await run([['HSETNX', list, key, JSON.stringify(o)], ['EXPIRE', list, store.KEEP], ['INCR', KEY.rev], ...more], true);
  return Boolean(fresh);
}

/* Kun yozuvlari: raqam -> buyurtma, st: holati (new, ok pishyapti, ready tayyor, done berildi, no bekor), rd: tayyor bo‘lgan vaqti,
   cl: hisobi yopilgan [vaqti, oldingi holati, kim, hisob raqami, mehmon bergan naqd], pay: hisob to‘lovi { cash, card, app }, no: bekor qilgan [vaqti, kim], tg: guruhga bormagan,
   mid: guruhdagi xabar raqami. Mehmonning Telegram raqami (u) panelga berilmaydi */
function listOf(all) {
  return Object.keys(all).filter(k => !k.includes(':')).map(k => ({
    key: k, ...all[k], u: undefined, st: all['st:' + k] || 'new', tg: all['tg:' + k] ? 1 : 0, cl: all['cl:' + k]?.[0] || 0, rd: all['rd:' + k] || 0, no: all['no:' + k],
  })).sort((a, b) => b.at - a.at);
}

/* Yopilgan hisoblar. Bitta hisobda bir nechta buyurtma bo‘ladi, raqami shulardan birinchisiniki.
   To‘lov turi yozilmagan eski hisob naqd deb olinadi */
function billsOf(all) {
  const out = new Map();
  for (const key of Object.keys(all).filter(k => k.startsWith('cl:')).map(k => k.slice(3)).sort()) {
    const o = all[key], [at, , w, id, gave] = all['cl:' + key];
    if (!o) continue;
    const box = id || `${o.t}-${at}`, b = out.get(box) || { id: id || key, t: o.t, at, w, gave, sum: 0, keys: [] };
    b.keys.push(key); b.sum += full(o);
    out.set(box, b);
  }
  /* Mehmon bergan pul faqat hammasi naqd to‘langanda ma’noli: to‘lov turi keyin kartaga tuzatilgan bo‘lishi mumkin */
  return [...out.values()].map(b => { const p = all['pay:' + b.id] || { cash: b.sum }; return { ...b, p, gave: p.cash === b.sum ? b.gave : undefined }; }).sort((a, b) => b.at - a.at);
}

module.exports = { billsOf, TABLE, CODE, rowsOf, compose, add, listOf, money, esc, clock };
