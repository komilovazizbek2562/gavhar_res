/* Gavhar: admin paneldagi o‘zgarishlarni sahifalarga beradi. Sahifa buni <script> qilib yuklaydi. */
const store = require('./_lib/store.js');
let last = null;

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
  if (!store.ready()) return res.status(200).send('/* admin panel bazasi hali ulanmagan */');
  try {
    last = store.table((await store.run([['HGETALL', store.KEY.menu]]))[0]);
  } catch (e) {
    console.error(e.message);
    res.setHeader('Cache-Control', 'no-store');
    if (!last) return res.status(200).send('/* baza javob bermadi: sahifa oxirgi eslab qolgan menyuni ko‘rsatadi */');
  }
  return res.status(200).send(`window.GAVHAR_LIVE=${JSON.stringify(last).replace(/</g, '\\u003c')};`);
};
