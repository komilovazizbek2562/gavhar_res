/* Baza: Upstash Redis (Vercel > Storage). REST orqali ishlaydi, kutubxona kerak emas.
   Baza loyihaga ulanganda Vercel manzil va kalitni o‘zi qo‘yadi. */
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

const day = (at = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent' }).format(at);
const KEY = { menu: 'gavhar:menu', rev: 'gavhar:rev', seen: 'gavhar:seen', seq: 'gavhar:seq', orders: d => `gavhar:orders:${d}`, photo: (k, s) => `gavhar:photo:${k}:${s}`, tries: ip => `gavhar:try:${ip}` };

module.exports = { ready, run, table, day, KEY, token };
