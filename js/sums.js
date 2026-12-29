/* Gavhar: kunlik hisob. Server hisobot uchun, panel esa bugungi raqamlar uchun shu faylni ishlatadi.
   n buyurtma, sum tushum, no va noSum bekor qilingani, call chaqiruvlar, c [nechta, jami daqiqa] tayyorlash vaqti,
   h soat bo‘yicha, i taom bo‘yicha, t stol bo‘yicha, w kim kiritgani bo‘yicha: kalit -> [soni, summa, nomi] */
(root => {
  const full = o => Math.round(o.sum * (1 + (o.s || 0) / 100));
  const hour = at => new Date(at + 5 * 36e5).getUTCHours(); /* Toshkent vaqti */
  const blank = () => ({ n: 0, sum: 0, no: 0, noSum: 0, call: 0, c: [0, 0], h: {}, i: {}, t: {}, w: {} });
  const put = (box, key, n, sum, name) => {
    if (!Object.hasOwn(box, key)) Object.defineProperty(box, key, { value: name === undefined ? [0, 0] : [0, 0, name], enumerable: true, writable: true, configurable: true });
    box[key][0] += n; box[key][1] += sum;
    if (name !== undefined) box[key][2] = name;
  };

  const day = orders => {
    const out = blank();
    for (const o of orders) {
      if (o.k === 'waiter') { out.call++; continue; }
      const sum = full(o);
      if (o.st === 'no') { out.no++; out.noSum += sum; continue; }
      out.n++; out.sum += sum;
      put(out.h, hour(o.at), 1, sum);
      put(out.t, o.t, 1, sum);
      put(out.w, o.w || '', 1, sum);
      for (const [id, n, p, name] of o.i) put(out.i, id, n, n * p, name);
      if (o.rd > o.at) { out.c[0]++; out.c[1] += Math.round((o.rd - o.at) / 6e4); }
    }
    return out;
  };
  const merge = list => {
    const out = blank();
    for (const d of list) {
      for (const k of ['n', 'sum', 'no', 'noSum', 'call']) out[k] += d[k];
      out.c[0] += d.c[0]; out.c[1] += d.c[1];
      for (const k of ['h', 'i', 't', 'w']) for (const [key, r] of Object.entries(d[k])) put(out[k], key, r[0], r[1], r[2]);
    }
    return out;
  };

  const api = { full, hour, blank, day, merge };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SUMS = api;
})(globalThis);
