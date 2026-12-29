/* Gavhar: bosh sahifa */
{
  const $ = id => document.getElementById(id);
  const { cats, items } = window.GAVHAR;
  const item = new Map(items.map(x => [x.id, x]));
  const subs = new Map(cats.flatMap(c => c.subs.map(s => [s.id, { ...s, cat: c.id }])));
  const inSub = id => items.filter(x => x.s === id);
  const link = (sub, id) => `menu.html?category_id=${subs.get(sub).cat}&subcategory_id=${sub}${id ? `&item=${id}` : ''}`;

  /* Tosh qirralari: har bir qirra menyuning bitta bo‘limiga olib boradi.
     pts = qirra burchaklari, box = rasm joylashadigan to‘rtburchak */
  const facets = [
    { sub: 50, id: 261, pts: '500,0 0,316 175,382 500,178',        box: [-60, -46, 640, 450], x: '-30px', y: '-40px', shade: 0 },
    { sub: 34, id: 109, pts: '500,0 1000,316 830,382 500,178',     box: [430, -90, 640, 520], x: '30px',  y: '-40px', shade: .06 },
    { sub: 53, id: 301, pts: '0,316 500,1016 500,828 175,382',     box: [-150, 280, 1000, 760], x: '-40px', y: '30px', shade: .06 },
    { sub: 55, id: 694, pts: '1000,316 500,1016 500,828 830,382',  box: [330, 270, 900, 780], x: '40px',  y: '30px', shade: .06 },
    { sub: 48, id: 215, pts: '500,178 830,382 500,828 175,382',    box: [-112, 36, 1240, 827], x: '0px',   y: '26px', shade: 0 },
  ];
  const FACETS = facets.filter(f => subs.has(f.sub));
  const KITE = '500,0 1000,316 500,1016 0,316';
  const drawGem = () => {
    $('gem').innerHTML = `<svg viewBox="-24 -24 1048 1064" role="group">
      <defs><linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e3a8"/><stop offset=".3" stop-color="#d9ad55"/><stop offset=".52" stop-color="#9c6c27"/><stop offset=".72" stop-color="#f3d58c"/><stop offset="1" stop-color="#d9ad55"/></linearGradient></defs>
      <polygon class="halo" points="${KITE}"/>` + FACETS.map((f, n) => `
      <a href="${link(f.sub)}" aria-label="${esc(subs.get(f.sub).n[lang])}">
        <title>${esc(subs.get(f.sub).n[lang])}</title>
        <g class="facet" style="--n:${n};--x:${f.x};--y:${f.y}">
          <clipPath id="f${n}"><polygon points="${f.pts}"/></clipPath>
          <g clip-path="url(#f${n})">
            <image href="${photo(f.id)}" x="${f.box[0]}" y="${f.box[1]}" width="${f.box[2]}" height="${f.box[3]}" preserveAspectRatio="xMidYMid slice"/>
            <polygon class="shade" points="${f.pts}" opacity="${f.shade}"/>
            <polygon class="gap" points="${f.pts}"/>
          </g>
          <polygon class="edge" points="${f.pts}"/>
        </g>
      </a>`).join('') + `<polygon class="rim" points="${KITE}"/><polygon class="run" points="${KITE}" pathLength="100"/></svg>`;
  };

  const drawFacts = () => {
    const rows = [[items.length, 'fDishes'], [lang === 'en' ? '4.5' : '4,5', 'fRating'], [subs.size, 'fKitchens']];
    $('facts').innerHTML = rows.map(([n, k]) => `<div><dt>${t(k)}</dt><dd>${n}</dd></div>`).join('');
  };

  const drawKhorezm = () => {
    $('khorezm').innerHTML = [269, 278, 423, 261, 272, 200].filter(id => item.has(id)).map((id, i) => {
      const x = item.get(id);
      return `<a href="${link(x.s, id)}"><div class="pic frame"><img src="${i < 2 ? photo(id) : thumb(id)}" alt="${esc(x.n[lang])}" loading="lazy"></div>
        <div class="row"><h3>${esc(x.n[lang])}</h3><span class="price">${money(x.p)}</span></div><p>${t('d' + id)}</p></a>`;
    }).join('');
  };

  const KITCHENS = [[53, 304], [49, 245], [48, 215], [50, 278], [52, 283], [51, 729], [54, 308], [55, 694], [45, 620], [60, 146]];
  const drawKitchens = () => {
    $('kitchens').innerHTML = KITCHENS.filter(([sub]) => subs.has(sub)).map(([sub, id]) => {
      const list = inSub(sub), low = money(Math.min(...list.map(x => x.p)));
      const price = lang === 'uz' ? `${low}dan` : `${t('from')} ${low}`;
      return `<li><a href="${link(sub)}" data-photo="${id}"><img src="${thumb(id)}" alt="" loading="lazy"><b>${esc(subs.get(sub).n[lang])}</b><span>${list.length} ${t('dishes')}, ${price}</span></a></li>`;
    }).join('');
  };
  const swap = e => {
    const a = e.target.closest('[data-photo]');
    if (a) $('kitchen-photo').src = photo(+a.dataset.photo);
  };
  $('kitchens').addEventListener('pointerover', swap);
  $('kitchens').addEventListener('focusin', swap);

  const SETS = [[2, 246], [4, 245], [6, 244]].filter(([, id]) => item.has(id));
  let size = SETS.some(s => s[0] === 4) ? 4 : SETS[0]?.[0];
  const drawFeast = () => {
    $('davra').hidden = !SETS.length;
    if (!SETS.length) return;
    const [n, id] = SETS.find(s => s[0] === size), x = item.get(id);
    $('sizes').innerHTML = SETS.map(([k]) => `<button type="button" id="size-${k}" data-n="${k}" aria-pressed="${k === size}"><b>${k}</b>${t('people')}</button>`).join('');
    const parts = (x.d?.[lang] || '').split(', ').filter(Boolean).map(p => {
      const [name, qty] = p.split(' - ');
      return `<li>${esc(name[0].toUpperCase() + name.slice(1))}${qty ? ` <b>${esc(qty)}</b>` : ''}</li>`;
    }).join('');
    $('feast').innerHTML = `<p class="big">${money(x.p)}</p><p class="each">${t('perHead')}: ${money(x.p / n)}</p><a class="btn gold" href="${link(x.s, id)}">${t('seeInMenu')}</a><ul>${parts}</ul>`;
    $('feast-photo').src = photo(id);
    $('feast-photo').alt = x.n[lang];
  };
  $('sizes').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    size = +b.dataset.n;
    drawFeast();
    $(`size-${size}`).focus({ preventScroll: true });
  });

  /* Telegram bot: suhbatning haqiqiy ko‘rinishi, taom va narxi menyudan */
  const drawBot = () => {
    if (!RULES.bt) return;
    document.querySelectorAll('[data-bot]').forEach(el => { el.hidden = false; });
    document.querySelectorAll('[data-bot-link]').forEach(a => { a.href = `https://t.me/${RULES.bt}`; });
    document.querySelectorAll('[data-bot-name]').forEach(a => { a.textContent = '@' + RULES.bt; });
    const x = [269, 278, 261].map(id => item.get(id)).find(Boolean) || items.find(i => i.r), gold = s => esc(s).replace(/\*(.+?)\*/g, '<b>$1</b>');
    $('tg-steps').innerHTML = ['tg1', 'tg2', 'tg3'].map(k => `<li>${t(k)}</li>`).join('');
    $('chat').innerHTML = `<div class="msg"><img src="${photo(x.id)}" alt="" loading="lazy"><p><b>${esc(x.n[lang])}</b><br>${money(x.p)}<br><br>${t('tgCart').replace('{s}', money(x.p * 2))}</p></div>
      <div class="keys"><span>−</span><span>2</span><span>+</span></div><div class="keys"><span>${t('tgSend')}</span></div><div class="msg late"><p>${gold(t('tgDone'))}</p></div>`;
  };

  const draw = () => {
    drawGem(); drawFacts(); drawKhorezm(); drawKitchens(); drawFeast(); drawBot();
    document.querySelector('[data-title]').title = t('mapTitle');
  };
  mountLang(draw);
  applyLang();
  draw();

  /* Yuqori qator: birinchi ekranda shaffof, pastga tushganda zich */
  const stick = () => $('top').classList.toggle('stuck', scrollY > 24);
  addEventListener('scroll', stick, { passive: true });
  stick();

  /* Bo‘limlar ekranga kirganda ohista ko‘tariladi. Harakat o‘chirilgan bo‘lsa, hammasi darrov ko‘rinadi */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rise = [...document.querySelectorAll('.facts > *, .kh-head, #khorezm, .arch, .ki-list, .fe-text, .fe-photo, .tg-text, .chat, .vi-text, .map')].filter(el => el.getBoundingClientRect().top > innerHeight);
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.remove('wait');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    rise.forEach(el => { el.classList.add('rise', 'wait'); io.observe(el); });
  }
}
