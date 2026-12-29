/* Gavhar: admin paneldan yuklangan taom suratlari. /api/photo?k=KALIT katta, &s=1 kichik.
   Yangi surat doim yangi kalit oladi, shuning uchun brauzer uni abadiy eslab qolsa bo‘ladi. */
const store = require('./_lib/store.js');

module.exports = async (req, res) => {
  const { k, s } = req.query || {};
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (!/^[a-z0-9]{12,24}$/.test(String(k)) || !store.ready()) return res.status(404).send('');
  let text;
  try { [text] = await store.run([['GET', store.KEY.photo(k, s === '1' ? 's' : 'b')]]); } catch (e) { console.error(e.message); return res.status(502).send(''); }
  if (!text) return res.status(404).send('');
  const data = Buffer.from(text, 'base64');
  res.setHeader('Content-Type', data[0] === 0xff ? 'image/jpeg' : 'image/webp');
  res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
  return res.status(200).send(data);
};
