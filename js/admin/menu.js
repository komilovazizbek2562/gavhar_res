/* Gavhar boshqaruvi: taomlar va bo‘limlar */
/* ---------- Taomlar ---------- */
let q = '', sec = '', kind = '', size = 60;
const inSec = x => !sec || (sec[0] === 'c' ? subs().find(s => s.id === x.s)?.cat.id === +sec.slice(1) : x.s === +sec.slice(1));
/* Taomning o‘zi yoki bo‘limi olib tashlangan bo‘lsa, mehmon uni ko‘rmaydi */
const hidden = () => { const off = new Set(subs().filter(s => s.x || s.cat.x).map(s => s.id)); return x => x.x || off.has(x.s); };
const chosen = () => {
  const words = plain(q).split(/\s+/).filter(Boolean), out = hidden();
  return menu.items.filter(x => inSec(x) && (kind === 'x' ? out(x) : !out(x)) && (kind === 'o' ? x.o : kind === 'r' ? !x.r : true)
    && words.every(w => plain(Object.values(x.n).join(' ')).includes(w)));
};
const sections = (value, every) => `${every ? '<option value="">Hamma bo‘limlar</option>' : ''}${menu.cats.filter(c => !c.x || c.subs.some(s => value === 's' + s.id)).map(c => `<optgroup label="${esc(tell(c.n))}">${every ? `<option value="c${c.id}"${value === 'c' + c.id ? ' selected' : ''}>${esc(tell(c.n))}: hammasi</option>` : ''}${c.subs.filter(s => value === 's' + s.id || !s.x && !c.x).map(s => `<option value="s${s.id}"${value === 's' + s.id ? ' selected' : ''}>${esc(tell(s.n))}</option>`).join('')}</optgroup>`).join('')}`;
const pic = x => x.r ? `<img src="${thumb(x.id)}" alt="" loading="lazy" decoding="async">` : '<span class="nopic">Rasm yo‘q</span>';
const canSort = () => sec[0] === 's' && !q && !kind;
const row = (x, i, list) => {
  const n = esc(tell(x.n));
  const sw = `<button type="button" class="sw" role="switch" aria-checked="${!x.o}" data-sold="${x.id}" data-f="o${x.id}" aria-label="${n}: sotuvda bor"><i></i>${x.o ? 'Tugadi' : 'Bor'}</button>`;
  if (me.role !== 'owner') return `<li class="row${x.o ? ' sold' : ''}"><span class="th">${pic(x)}</span><span class="nm"><b>${n}</b></span>${sw}</li>`;
  if (x.x) return `<li class="row out"><span class="th">${pic(x)}</span><span class="nm"><b>${n}</b><span>${money(x.p)}</span></span><button type="button" class="btn line small" data-back="${x.id}" data-f="b${x.id}">Menyuga qaytarish</button></li>`;
  return `<li class="row${x.o ? ' sold' : ''}"><button type="button" class="th" data-edit="${x.id}" tabindex="-1" aria-hidden="true">${pic(x)}</button>
    <button type="button" class="nm" data-edit="${x.id}" data-f="e${x.id}" aria-label="${n}: tahrirlash"><b>${n}</b><span>${[x.w && `${num(x.w)} g`, x.t && `${x.t} daqiqa`, !x.n.ru && 'ruschasi yo‘q', !x.n.en && 'inglizchasi yo‘q'].filter(Boolean).join(', ')} <u>Tahrirlash</u></span></button>
    ${canSort() ? `<span class="mv"><button type="button" data-mv="-1" data-id="${x.id}" data-f="u${x.id}"${i ? '' : ' disabled'} aria-label="${n}: yuqoriga">↑</button><button type="button" data-mv="1" data-id="${x.id}" data-f="d${x.id}"${i < list.length - 1 ? '' : ' disabled'} aria-label="${n}: pastga">↓</button><button type="button" data-mv="0" data-id="${x.id}" data-f="t${x.id}"${i ? '' : ' disabled'}>Boshiga</button></span>` : ''}
    <label class="pr"><input inputmode="numeric" maxlength="13" value="${num(x.p)}" data-money data-price="${x.id}" data-f="p${x.id}" aria-label="${n}: narxi"><span>so‘m</span></label>
    ${sw}</li>`;
};
const listHtml = () => {
  const list = chosen(), all = subs(), cut = list.slice(0, size);
  if (!list.length) return `<p class="none">${kind === 'o' ? 'Tugagan taom yo‘q.' : kind === 'x' ? 'Olib tashlangan taom yo‘q.' : kind === 'r' ? 'Hamma taomning rasmi bor.' : q ? 'Bunday taom topilmadi. Boshqa nom bilan qidiring.' : 'Bu bo‘limda hali taom yo‘q.'}</p>`;
  return all.map(s => {
    const mine = cut.filter(x => x.s === s.id), of = list.filter(x => x.s === s.id);
    return mine.length ? `<section class="lane"><h2>${esc(tell(s.n))} <small>${of.length}</small>${s.x || s.cat.x ? '<em>bo‘lim menyudan olingan</em>' : ''}</h2><ul class="rows">${mine.map((x, i) => row(x, i, mine)).join('')}</ul></section>` : '';
  }).join('') + (list.length > size ? '<p class="none" id="more">Yana yuklanmoqda…</p>' : '');
};
let spy;
const drawList = () => {
  if (!fill($('rows'), listHtml())) return;
  spy?.disconnect();
  if ($('more')) { spy = new IntersectionObserver(e => { if (e[0].isIntersecting) { size += 60; drawList(); } }, { rootMargin: '900px' }); spy.observe($('more')); }
};
const drawDishes = () => {
  if (!$('rows')) {
    const boss = me.role === 'owner';
    $('view').innerHTML = `<div class="head"><h1>Taomlar</h1><p id="count"></p>${boss ? '<button type="button" class="btn gold" data-new>Taom qo‘shish</button>' : ''}</div>
      <div class="tools"><input type="search" id="q" placeholder="Nomi bo‘yicha qidirish" aria-label="Nomi bo‘yicha qidirish" value="${esc(q)}" autocomplete="off">
      <select id="sec" aria-label="Bo‘lim"></select>
      <select id="kind" aria-label="Holati">${[['', 'Menyudagilar'], ['o', 'Tugaganlar'], ...(boss ? [['r', 'Rasmsizlar'], ['x', 'Olib tashlanganlar']] : [])].map(([v, s]) => `<option value="${v}"${v === kind ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
      <div id="rows"></div>`;
  }
  fill($('sec'), sections(sec, true));
  if ($('sec').value !== sec) sec = '';
  const out = hidden(), on = menu.items.filter(x => !out(x)), sold = on.filter(x => x.o).length;
  $('count').textContent = `Menyuda ${on.length} ta${sold ? `, ${sold} tasi tugagan` : ''}`;
  drawList();
};
VIEWS.dishes = { name: 'Taomlar', icon: 'dish', part: 3, who: ['owner', 'kitchen'], draw: drawDishes };

const goods = x => ({ id: x.id, s: x.s, p: x.p, n: x.n, d: x.d, w: x.w, t: x.t, r: x.r, f: x.f });
const saveItem = (x, change) => call('item', { item: { ...goods(x), ...change }, v: live['i' + x.id]?.v });
const itemOf = id => menu.items.find(x => x.id === id);
const redo = () => { forget(); drawList(); };
const setPrice = async (id, p) => {
  const x = itemOf(id), was = x.p;
  if (p === was) return;
  if (!p) { toast(WHY.price, null, true); return redo(); }
  /* Bitta nol ortiq yoki kam yozilgan bo‘lishi mumkin */
  if ((p >= was * 4 || p <= was / 4) && !await ask(`${tell(x.n)}: ${money(was)} o‘rniga ${money(p)}. Narx to‘g‘rimi?`, 'Ha, to‘g‘ri', 'Yo‘q')) return redo();
  await act(() => saveItem(x, { p }), `${tell(x.n)}: ${money(was)} edi, endi ${money(p)}.`, () => act(() => saveItem(itemOf(id), { p: was }), 'Eski narx qaytarildi.'));
};
const setFlag = (what, id, on) => call('flag', { what, id, on });
const shift = (list, id, by) => {
  const ids = list.map(x => x.id), at = ids.indexOf(id);
  ids.splice(at, 1); ids.splice(by === 0 ? 0 : at + by, 0, id);
  return ids;
};

/* Taom oynasi */
let edit = null;
const drawPhoto = () => {
  const src = edit.shot?.url || (edit.r ? edit.f ? `api/photo?k=${edit.f}` : `images/menu/${edit.id}.webp` : '');
  const first = base.items.find(x => x.id === edit.id);
  $('shot').innerHTML = `<div class="view">${src ? `<img src="${src}" alt="Taom rasmi">` : '<span>Rasm yo‘q</span>'}</div>
    <label class="btn line small">${src ? 'Rasmni almashtirish' : 'Rasm tanlash'}<input type="file" id="file" accept="image/*" class="sr"></label>
    ${src ? '<button type="button" class="quiet" data-nopic>Rasmni olib tashlash</button>' : ''}
    ${first?.r && (edit.shot || edit.f || !edit.r) ? '<button type="button" class="quiet" data-oldpic>Asl rasmga qaytarish</button>' : ''}`;
};
const three = (name, title, o, long, max = 120) => `<fieldset><legend>${title}</legend>${[['uz', 'O‘zbekcha'], ['ru', 'Ruscha'], ['en', 'Inglizcha']].map(([l, s]) => `<label><span>${s}</span>${long ? `<textarea name="${name}-${l}" rows="2" maxlength="600">${esc(o?.[l] || '')}</textarea>` : `<input name="${name}-${l}" maxlength="${max}" autocomplete="off" value="${esc(o?.[l] || '')}">`}</label>`).join('')}</fieldset>`;
const openDish = id => {
  const x = id ? itemOf(id) : null;
  edit = x ? { ...goods(x), v: live['i' + id]?.v } : { r: 0 };
  $('form').className = 'wide';
  $('form').innerHTML = `<form novalidate data-form="dish"><header><h2 id="form-name">${x ? esc(tell(x.n)) : 'Yangi taom'}</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
    <div class="body"><div id="shot"></div><div class="fields">
    ${three('n', 'Nomi', x?.n)}
    <div class="pair"><label><span>Narxi, so‘m</span><input name="p" data-money inputmode="numeric" maxlength="13" autocomplete="off" value="${x ? num(x.p) : ''}"></label>
    <label><span>Bo‘lim</span><select name="s">${x ? '' : '<option value="">Tanlang</option>'}${sections(x ? 's' + x.s : sec[0] === 's' ? sec : '')}</select></label></div>
    <div class="pair"><label><span>Og‘irligi, gramm</span><input name="w" data-money inputmode="numeric" maxlength="7" autocomplete="off" value="${x?.w ? num(x.w) : ''}"></label>
    <label><span>Tayyorlanishi, daqiqa</span><input name="t" inputmode="numeric" maxlength="5" autocomplete="off" value="${x?.t || ''}"></label></div>
    ${three('d', 'Tarkibi', x?.d, true)}
    <p class="hint">Ruscha yoki inglizchasi bo‘sh qolsa, mehmonga o‘zbekchasi ko‘rinadi.</p></div></div>
    <footer><p class="fault" role="alert"></p><button class="btn gold">${x ? 'Saqlash' : 'Menyuga qo‘shish'}</button>${x ? '<button type="button" class="quiet" data-drop>Menyudan olib tashlash</button>' : ''}</footer></form>`;
  drawPhoto();
  edit.first = formNow();
  if (!$('form').open) $('form').showModal();
  if (!x) $('form').querySelector('[name="n-uz"]').focus();
};
const field = n => $('form').querySelector(`[name="${n}"]`);
const formNow = () => JSON.stringify([[...$('form').querySelectorAll('input:not([type=file]), textarea, select')].map(i => i.value), edit?.f, edit?.r, edit?.shot?.url]);
const shut = async () => {
  if ($('form').dataset.busy) return;
  if (edit && formNow() !== edit.first && !await ask('O‘zgarishlar saqlanmagan. Baribir yopilsinmi?', 'Saqlamay yopish', 'Davom etish')) return;
  $('form').close();
};
const fail = (error, name) => {
  $('form').querySelector('.fault').textContent = why({ message: error });
  if (name) { field(name)?.setAttribute('aria-invalid', 'true'); field(name)?.focus(); }
  return false;
};
const busy = on => { const b = $('form').querySelector('footer .btn'); b.disabled = on; if (on) { $('form').dataset.busy = '1'; b.dataset.text = b.textContent; b.textContent = 'Saqlanmoqda…'; } else { delete $('form').dataset.busy; b.textContent = b.dataset.text || b.textContent; } };
const readThree = n => ({ uz: field(n + '-uz').value.trim(), ru: field(n + '-ru').value.trim(), en: field(n + '-en').value.trim() });
const saveDish = async () => {
  if ($('form').dataset.busy) return;
  $('form').querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
  $('form').querySelector('.fault').textContent = '';
  const item = { id: edit.id, n: readThree('n'), d: readThree('d'), p: digits(field('p').value), s: +field('s').value.slice(1), w: digits(field('w').value) || undefined, t: digits(field('t').value) || undefined, r: edit.r, f: edit.f };
  if (!item.n.uz) return fail('name', 'n-uz');
  if (!item.p || item.p > 1e8) return fail('price', 'p');
  if (!item.s) return fail('section', 's');
  if (item.w > 100000) return fail('weight', 'w');
  if (item.t > 1440) return fail('time', 't');
  if (!item.d.uz && (item.d.ru || item.d.en)) return fail('contents', 'd-uz');
  busy(true);
  try {
    if (edit.shot) {
      if (!edit.shot.key) edit.shot.key = (await call('photo', { big: edit.shot.big, small: edit.shot.small })).key;
      item.f = edit.shot.key; item.r = edit.shot.r;
    }
    take(await call('item', { item, v: edit.v }));
    busy(false);
    $('form').close();
    draw();
    toast(edit.id ? `${item.n.uz} saqlandi. Menyuda yarim daqiqada yangilanadi.` : `${item.n.uz} menyuga qo‘shildi.`);
  } catch (e) {
    if ($('app').hidden) return;
    busy(false);
    fail(e.message);
    if (e.message === 'stale') { await loadMenu().catch(() => {}); draw(); openDish(edit.id); fail('stale'); }
  }
};

/* Surat: brauzerning o‘zida kichraytiriladi, serverga katta (1400) va kichik (720) nusxasi boradi */
const shrink = async (pic, max) => {
  const k = Math.min(1, max / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  const make = (type, ql) => new Promise(done => c.toBlob(done, type, ql));
  g.drawImage(pic, 0, 0, c.width, c.height);
  let blob = null;
  for (const ql of [.84, .72, .55]) {
    blob = await make('image/webp', ql);
    if (blob?.type !== 'image/webp') { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); blob = await make('image/jpeg', ql); }
    if (blob && blob.size < 1_300_000) break;
  }
  if (!blob || blob.size >= 1_450_000) throw new Error('photo');
  const text = await new Promise((done, no) => { const f = new FileReader(); f.onload = () => done(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });
  return { blob, text };
};
const pickPhoto = async file => {
  if (!file) return;
  $('form').querySelector('.fault').textContent = '';
  const mine = edit;
  try {
    const pic = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const [big, small] = await Promise.all([shrink(pic, 1400), shrink(pic, 720)]);
    if (edit !== mine) return;
    edit.shot = { big: big.text, small: small.text, url: URL.createObjectURL(big.blob), r: Math.round(pic.width / pic.height * 1000) / 1000 };
    drawPhoto();
  } catch { fail('photo'); }
};

/* ---------- Bo‘limlar ---------- */
const drawGroups = () => {
  const count = id => menu.items.filter(x => x.s === id && !x.x).length;
  const tools = (what, x, i, list, parent = '') => `<span class="mv"><button type="button" data-gm="-1" data-what="${what}" data-id="${x.id}" data-parent="${parent}" data-f="${what}u${x.id}"${i ? '' : ' disabled'} aria-label="${esc(tell(x.n))}: yuqoriga">↑</button><button type="button" data-gm="1" data-what="${what}" data-id="${x.id}" data-parent="${parent}" data-f="${what}d${x.id}"${i < list.length - 1 ? '' : ' disabled'} aria-label="${esc(tell(x.n))}: pastga">↓</button></span>
    <button type="button" class="btn line small" data-ge="${what}" data-id="${x.id}" data-f="${what}e${x.id}" aria-label="${esc(tell(x.n))}: nomini o‘zgartirish">Tahrirlash</button>`;
  const on = menu.cats.filter(c => !c.x), off = [...menu.cats.filter(c => c.x).map(c => ['cx', c]), ...on.flatMap(c => c.subs.filter(s => s.x).map(s => ['bx', s]))];
  paint(`<div class="head"><h1>Bo‘limlar</h1><p>Menyuda shu tartibda ko‘rinadi. Taomi yo‘q bo‘lim mehmonga ko‘rinmaydi.</p><button type="button" class="btn gold" data-ge="c">Bo‘lim qo‘shish</button></div>
    ${on.map((c, i) => { const list = c.subs.filter(s => !s.x); return `<section class="lane group"><div class="g"><h2>${esc(tell(c.n))}</h2>${tools('c', c, i, on)}</div>
      <ul class="rows">${list.map((s, k) => `<li class="g"><button type="button" class="nm" data-see="${s.id}"><b>${esc(tell(s.n))}</b><span>${count(s.id)} ta taom</span></button>${tools('b', s, k, list, c.id)}</li>`).join('')}</ul>
      <button type="button" class="quiet" data-ge="b" data-parent="${c.id}">Ichki bo‘lim qo‘shish</button></section>`; }).join('')}
    ${off.length ? `<section class="lane"><h2>Olib tashlanganlar <small>${off.length}</small></h2><ul class="rows">${off.map(([w, x]) => `<li class="g"><span class="nm"><b>${esc(tell(x.n))}</b></span><button type="button" class="btn line small" data-gback="${w}" data-id="${x.id}">Menyuga qaytarish</button></li>`).join('')}</ul></section>` : ''}`);
};
VIEWS.groups = { name: 'Bo‘limlar', icon: 'group', part: 3, who: ['owner'], draw: drawGroups };
const openGroup = (what, id, parent) => {
  const x = id && (what === 'c' ? menu.cats : subs()).find(g => g.id === id);
  edit = { group: what, id, parent };
  $('form').className = '';
  $('form').innerHTML = `<form novalidate data-form="group"><header><h2 id="form-name">${x ? esc(tell(x.n)) : what === 'c' ? 'Yangi bo‘lim' : 'Yangi ichki bo‘lim'}</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
    <div class="body"><div class="fields">${three('n', 'Nomi', x?.n, false, 80)}</div></div>
    <footer><p class="fault" role="alert"></p><button class="btn gold">${x ? 'Saqlash' : 'Qo‘shish'}</button>${x ? '<button type="button" class="quiet" data-gdrop>Menyudan olib tashlash</button>' : ''}</footer></form>`;
  edit.first = formNow();
  $('form').showModal();
  field('n-uz').focus();
};
const saveGroup = async () => {
  if ($('form').dataset.busy) return;
  const n = readThree('n');
  if (!n.uz) return fail('name', 'n-uz');
  busy(true);
  try {
    take(await call('group', { what: edit.group, id: edit.id, parent: edit.parent, n }));
    busy(false); $('form').close(); draw();
    toast(edit.id ? `${n.uz} saqlandi.` : `${n.uz} qo‘shildi. Endi unga taom qo‘shing, shunda menyuda ko‘rinadi.`);
  } catch (e) { if ($('app').hidden) return; busy(false); fail(e.message); }
};
const drop = async (what, id, name, note = '') => {
  if (!await ask(`${name} menyudan olib tashlansinmi? ${note}Keyin qaytarsa bo‘ladi.`, 'Olib tashlash')) return;
  $('form').close();
  await act(() => setFlag(what, id, true), `${name} menyudan olib tashlandi.`, () => act(() => setFlag(what, id, false), `${name} menyuga qaytdi.`));
};

/* ---------- Hodisalar ---------- */
SUBMIT.dish = () => saveDish();
SUBMIT.group = () => saveGroup();
CLICK.new = () => openDish();
CLICK.edit = el => openDish(+el.dataset.edit);
CLICK.sold = el => { const x = itemOf(+el.dataset.sold); el.disabled = true; act(() => setFlag('o', x.id, !x.o), `${tell(x.n)}: ${x.o ? 'sotuvga qaytdi' : 'tugagan deb belgilandi'}.`); };
CLICK.back = el => { const x = itemOf(+el.dataset.back); act(() => setFlag('x', x.id, false), `${tell(x.n)} menyuga qaytdi.`); };
CLICK.mv = el => { const x = itemOf(+el.dataset.id); act(() => call('order', { what: 'oi', id: x.s, ids: shift(chosen(), x.id, +el.dataset.mv) })); };
CLICK.nopic = () => { edit.shot = null; edit.f = undefined; edit.r = 0; drawPhoto(); };
CLICK.oldpic = () => { edit.shot = null; edit.f = undefined; edit.r = base.items.find(x => x.id === edit.id).r; drawPhoto(); };
CLICK.drop = () => drop('x', edit.id, tell(itemOf(edit.id).n));
CLICK.shut = () => shut();
CLICK.ge = el => openGroup(el.dataset.ge, +el.dataset.id || undefined, +el.dataset.parent || undefined);
CLICK.gdrop = () => {
  const sub = edit.group === 'b' ? [edit.id] : menu.cats.find(c => c.id === edit.id).subs.map(s => s.id), n = menu.items.filter(x => sub.includes(x.s) && !x.x).length;
  drop(edit.group + 'x', edit.id, tell((edit.group === 'c' ? menu.cats : subs()).find(g => g.id === edit.id).n), n ? `Ichidagi ${n} ta taom ham ko‘rinmaydi. ` : '');
};
CLICK.gback = el => act(() => setFlag(el.dataset.gback, +el.dataset.id, false), 'Menyuga qaytdi.');
CLICK.gm = el => {
  const c = el.dataset.what === 'c', list = c ? menu.cats.filter(x => !x.x) : menu.cats.find(x => x.id === +el.dataset.parent).subs.filter(s => !s.x);
  act(() => call('order', { what: c ? 'oc' : 'ob', id: c ? undefined : +el.dataset.parent, ids: shift(list, +el.dataset.id, +el.dataset.gm) }));
};
CLICK.see = el => { sec = 's' + el.dataset.see; q = kind = ''; size = 60; show('dishes'); };

let slow;
document.addEventListener('input', e => { if (e.target.id === 'q') { clearTimeout(slow); slow = setTimeout(() => { q = $('q')?.value.trim() || ''; size = 60; if ($('rows')) drawList(); }, 160); } });
document.addEventListener('change', e => {
  if (e.target.id === 'sec') { sec = e.target.value; size = 60; drawList(); }
  else if (e.target.id === 'kind') { kind = e.target.value; size = 60; drawList(); }
  else if (e.target.id === 'file') pickPhoto(e.target.files[0]);
  else if (e.target.dataset.price) setPrice(+e.target.dataset.price, digits(e.target.value));
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.price) e.target.blur(); });
$('form').addEventListener('cancel', e => { e.preventDefault(); shut(); });
$('form').addEventListener('close', () => { if (edit?.shot) URL.revokeObjectURL(edit.shot.url); });
addEventListener('beforeunload', e => { if ($('form').open && edit && formNow() !== edit.first) e.preventDefault(); });
