/* Gavhar: "biror narsa o‘zgardimi?" Hamma ekran shuni so‘raydi. Javob CDN’da 8 soniya turadi, shuning uchun
   nechta ekran ochiq bo‘lsa ham bazaga bitta so‘rov ketadi. */
const store = require('./_lib/store.js');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!store.ready()) return res.status(503).json({ ok: false, error: 'setup' });
  try {
    const [[orders, menu, cash]] = await store.run([['MGET', store.KEY.rev, store.KEY.mrev, store.KEY.crev]]);
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=8');
    return res.status(200).json({ ok: true, o: store.stamp('o', orders || 0, store.day()), m: store.stamp('m', menu || 0), c: store.stamp('c', cash || 0) });
  } catch (e) {
    console.error(e.message);
    return res.status(502).json({ ok: false, error: 'store' });
  }
};
