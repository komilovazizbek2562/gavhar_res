/* Baza: Upstash Redis (Vercel > Storage). REST orqali ishlaydi, kutubxona kerak emas.
   Baza loyihaga ulanganda Vercel manzil va kalitni o‘zi qo‘yadi. */
const crypto = require('crypto');
const pick = end => {
  const name = Object.keys(process.env).find(k => k.endsWith(end) && process.env[k]);
  return name ? process.env[name].trim() : '';
};
const url = () => (pick('KV_REST_API_URL') || pick('REDIS_REST_URL')).replace(/\/+$/, '');
const token = () => pick('KV_REST_API_TOKEN') || pick('REDIS_REST_TOKEN');
const ready = () => Boolean(url() && token());

/* Buyruqlar ro‘yxati. whole = true bo‘lsa, yo hammasi bajariladi, yo hech biri */
async function run(commands, whole = false) {
  const r = await fetch(`${url()}/${whole ? 'multi-exec' : 'pipeline'}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(6000),
  });
  const out = await r.json().catch(() => null);
  if (!r.ok || !Array.isArray(out)) throw new Error(`baza ${r.status}`);
  return out.map(x => { if (x.error) throw new Error(`baza: ${x.error}`); return x.result; });
}

/* HGETALL javobi: [kalit, qiymat, kalit, qiymat...] */
const table = flat => {
  const out = {};
  for (let i = 0; i < (flat || []).length; i += 2) { try { out[flat[i]] = JSON.parse(flat[i + 1]); } catch { /* buzilgan yozuv: tashlab ketiladi */ } }
  return out;
};

/* Ish kuni ertalab soat 4 da almashadi: yarim tundan o‘tgan mehmon va kechki kassa sanog‘i o‘sha kunning hisobida qoladi */
const NIGHT = 4 * 36e5;
const day = (at = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent' }).format(at - NIGHT);
const KEEP = 60 * 60 * 24 * 400;                         /* buyurtmalar tarixi: bir yildan ko‘proq */
const KEY = {
  menu: 'gavhar:menu', seq: 'gavhar:seq', staff: 'gavhar:staff', sums: 'gavhar:sums2', seen: 'gavhar:seen',
  rev: 'gavhar:rev', mrev: 'gavhar:mrev', crev: 'gavhar:crev', /* buyurtmalar, menyu va kassa necha marta o‘zgargani */
  till: 'gavhar:till',                                  /* kassaning oxirgi sanog‘i: { sum, at, w } */
  purse: month => `gavhar:purse:${month}`, log: d => `gavhar:log:${d}`, /* oylik kirim-chiqim, kunlik harakatlar tarixi */
  orders: d => `gavhar:orders:${d}`, photo: (k, s) => `gavhar:photo:${k}:${s}`, tries: ip => `gavhar:try:${ip}`,
  guest: id => `gavhar:u:${id}`,                         /* bot mehmoni: l tili, t stoli, w nima kutilyapti, o buyurtmalari, c215 savatda nechta */
};
/* Harakatlar tarixi: kim, qachon, nima qildi. Amalning o‘zi bilan bitta buyruqda yoziladi, shuning uchun biri bor, ikkinchisi yo‘q bo‘lib qolmaydi */
const trace = (who, a, data = {}) => { const list = KEY.log(day()); return [['RPUSH', list, JSON.stringify({ at: Date.now(), w: who.n, r: who.role, a, ...data })], ['EXPIRE', list, KEEP]]; };
/* Ekranlar o‘zgarish bor-yo‘qligini shu belgidan biladi. Undan buyurtmalar sonini bilib bo‘lmaydi */
const stamp = (...parts) => crypto.createHash('sha256').update([token(), ...parts].join('|')).digest('base64url').slice(0, 10);

module.exports = { ready, run, table, day, stamp, trace, KEEP, KEY, token };
