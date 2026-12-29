/* Gavhar: asosiy menyu (data/menu.js) ustiga admin paneldagi o‘zgarishlarni qo‘yadi. Sahifalar ham, server ham shu faylni ishlatadi.
   O‘zgarishlar kalitlari: i215 taom, o215 tugagan, x215 olib tashlangan, c30 bo‘lim, cx30, b48 ichki bo‘lim, bx48,
   oc bo‘limlar tartibi, ob30 ichki bo‘limlar tartibi, oi48 taomlar tartibi */
(root => {
  const sort = (list, ids) => {
    if (!Array.isArray(ids)) return list;
    const at = new Map(ids.map((id, i) => [id, i]));
    return list.map((x, i) => [at.get(x.id) ?? ids.length + i, x]).sort((a, b) => a[0] - b[0]).map(r => r[1]);
  };
  const extra = (live, letter, known) => Object.keys(live).filter(k => new RegExp(`^${letter}\\d+$`).test(k) && !known.has(+k.slice(1))).map(k => live[k]).sort((a, b) => a.id - b.id);

  /* Hammasi: olib tashlanganlari ham (x belgisi bilan). Admin panel uchun */
  const full = (base, live) => {
    const baseSubs = base.cats.flatMap(c => c.subs.map(s => ({ ...s, c: c.id })));
    const subs = [...baseSubs, ...extra(live, 'b', new Set(baseSubs.map(s => s.id)))]
      .map(s => ({ ...s, ...live['b' + s.id], x: live['bx' + s.id] ? 1 : 0 }));
    const cats = [...base.cats, ...extra(live, 'c', new Set(base.cats.map(c => c.id)))]
      .map(c => ({ id: c.id, n: c.n, ...live['c' + c.id], x: live['cx' + c.id] ? 1 : 0, subs: sort(subs.filter(s => s.c === c.id), live['ob' + c.id]) }));
    const all = [...base.items, ...extra(live, 'i', new Set(base.items.map(x => x.id)))]
      .map(x => ({ ...(live['i' + x.id] || x), o: live['o' + x.id] ? 1 : 0, x: live['x' + x.id] ? 1 : 0 }));
    const order = sort(cats, live.oc);
    return { cats: order, items: order.flatMap(c => c.subs.flatMap(s => sort(all.filter(x => x.s === s.id), live['oi' + s.id]))) };
  };

  /* Mehmon ko‘radigan menyu: olib tashlanganlari va bo‘sh bo‘limlarsiz, tarjimasi yo‘q joyda o‘zbekchasi */
  const speak = o => ({ uz: o.uz, ru: o.ru || o.uz, en: o.en || o.uz });
  const open = (base, live) => {
    const all = full(base, live || {});
    const items = all.items.filter(x => !x.x).map(x => ({ ...x, n: speak(x.n), ...(x.d?.uz ? { d: speak(x.d) } : { d: undefined }) }));
    const used = new Set(items.map(x => x.s));
    const cats = all.cats.filter(c => !c.x).map(c => ({ ...c, n: speak(c.n), subs: c.subs.filter(s => !s.x && used.has(s.id)).map(s => ({ ...s, n: speak(s.n) })) })).filter(c => c.subs.length);
    const live_ = new Set(cats.flatMap(c => c.subs.map(s => s.id)));
    return cats.length ? { cats, items: items.filter(x => live_.has(x.s)) } : base;
  };

  const api = { full, open };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MENU = api;
})(globalThis);
