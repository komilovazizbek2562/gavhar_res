/* Gavhar boshqaruvi: stollar uchun QR kodlar, xodimlar, sozlamalar */
const linkOf = t => new URL(`menu.html?table=${t}`, location.href.split(/[?#]/)[0].replace(/\/admin$/, '/')).href;
const codes = new Map();
const codeOf = t => { if (!codes.has(t)) codes.set(t, QR.make(linkOf(t))); return codes.get(t); };
const qrSvg = (t, size = '') => { const m = codeOf(t), n = m.length + 8; return `<svg viewBox="-4 -4 ${n} ${n}" role="img" aria-label="${t}-stol QR kodi" shape-rendering="crispEdges"${size}><path fill="#fff" d="M-4-4h${n}v${n}h-${n}z"/><path fill="#033425" d="${QR.path(m)}"/></svg>`; };
const CARD = [['uz', 'Menyu va buyurtma uchun kamerani tuting'], ['ru', 'Наведите камеру: меню и заказ'], ['en', 'Scan for the menu and to order']];

let picked = null, large = true;
VIEWS.qr = {
  name: 'QR kodlar', icon: 'qr', part: 3, who: ['owner'],
  open() { picked = null; },
  draw() {
    const list = Array.from({ length: tableCount() }, (_, i) => i + 1), on = t => !picked || picked.has(t), n = list.filter(on).length;
    paint(`<div class="head"><h1>QR kodlar</h1><p>Mehmon kodni telefoni bilan ochsa, menyu stol raqami yozilgan holda chiqadi.</p></div>
      ${live.tb ? '' : `<p class="tip">Stollar soni kiritilmagan, hozircha ${TABLES} ta. <button type="button" class="link" data-tab="settings">Sonini kiritish</button></p>`}
      <div class="when"><div class="spans" role="group" aria-label="O‘lchami"><button type="button" data-size="1" data-f="big" aria-pressed="${large}">Katta, varaqda 4 ta</button><button type="button" data-size="" data-f="small" aria-pressed="${!large}">Kichik, varaqda 9 ta</button></div>
        <button type="button" class="btn gold small" data-print${n ? '' : ' disabled'}>${picked ? `Tanlangan ${n} tasini` : `Hammasini, ${n} ta,`} chop etish</button>
        <button type="button" class="quiet" data-pickall>${picked ? 'Hammasini tanlash' : 'Tanlovni bo‘shatish'}</button></div>
      <ul class="codes">${list.map(t => `<li class="${on(t) ? '' : 'off'}"><button type="button" class="code" data-pick="${t}" data-f="k${t}" aria-pressed="${on(t)}" aria-label="${t}-stol, chop etishga ${on(t) ? 'tanlangan' : 'tanlanmagan'}">${qrSvg(t)}</button><b>${t}-stol</b><span><button type="button" data-png="${t}">PNG</button><button type="button" data-svg="${t}">SVG</button><a href="${esc(linkOf(t))}" target="_blank" rel="noopener">Ochish</a></span></li>`).join('')}</ul>`);
  },
};
CLICK.size = el => { large = Boolean(el.dataset.size); draw(); };
CLICK.pickall = () => { picked = picked ? null : new Set(); draw(); };
CLICK.pick = el => {
  const t = +el.dataset.pick, all = Array.from({ length: tableCount() }, (_, i) => i + 1);
  picked ||= new Set(all);
  if (picked.has(t)) picked.delete(t); else picked.add(t);
  if (picked.size === all.length) picked = null;
  draw();
};
CLICK.svg = el => saveFile(new Blob([qrSvg(el.dataset.svg, ' xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"')], { type: 'image/svg+xml' }), `gavhar-stol-${el.dataset.svg}.svg`);
const cardHtml = t => `<article><header><img src="images/brand/logo.png" alt=""></header><div class="q">${qrSvg(t)}</div><h2>${t}-stol</h2>${CARD.map(([l, s]) => `<p lang="${l}">${s}</p>`).join('')}</article>`;
CLICK.print = async () => {
  const list = Array.from({ length: tableCount() }, (_, i) => i + 1).filter(t => !picked || picked.has(t)), per = large ? 4 : 9;
  $('paper').className = large ? 'four' : 'nine';
  $('paper').innerHTML = Array.from({ length: Math.ceil(list.length / per) }, (_, i) => `<section>${list.slice(i * per, i * per + per).map(cardHtml).join('')}</section>`).join('');
  await Promise.all([...$('paper').querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  print();
};
/* PNG: xuddi chop etiladigan kartaning o‘zi, 1200 × 1640 */
CLICK.png = async el => {
  const t = el.dataset.png, c = document.createElement('canvas'), g = c.getContext('2d'), logo = new Image(), W = 1200, H = 1640;
  el.disabled = true;
  try {
    logo.src = 'images/brand/logo.png';
    await Promise.all([logo.decode(), document.fonts.load('500 150px "STIX Two Text"'), document.fonts.load('400 40px "Onest"', 'Меню')]);
    c.width = W; c.height = H;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#033425'; g.fillRect(0, 0, W, 300);
    g.fillStyle = '#d9ad55'; g.fillRect(0, 300, W, 8);
    g.drawImage(logo, (W - 684) / 2, 60, 684, 180);
    const m = codeOf(t), k = Math.floor(860 / m.length), x0 = Math.round((W - k * m.length) / 2), y0 = 370;
    g.fillStyle = '#033425';
    m.forEach((r, y) => r.forEach((on, x) => { if (on) g.fillRect(x0 + x * k, y0 + y * k, k, k); }));
    g.textAlign = 'center'; g.font = '500 150px "STIX Two Text", serif'; g.fillText(`${t}-stol`, W / 2, 1390);
    g.font = '400 38px "Onest", sans-serif'; CARD.forEach(([, s], i) => g.fillText(s, W / 2, 1470 + i * 54));
    saveFile(await new Promise(done => c.toBlob(done, 'image/png')), `gavhar-stol-${t}.png`);
  } catch { toast('Rasm tayyorlanmadi. Internetni tekshirib, qayta bosing.', null, true); }
  el.disabled = false;
};

/* ---------- Xodimlar ---------- */
let team = null, teamBad = '';
const loadTeam = async () => { try { team = (await call('staff')).staff; teamBad = ''; } catch (e) { teamBad = why(e); } if (tab === 'staff') draw(); };
const DOES = { hall: 'Zal va buyurtmalarni ko‘radi, stolga buyurtma kiritadi, hisobni yopadi. Kassa, narx va hisobotlar yopiq.', cash: 'Hisoblarni yopadi, kassani sanaydi, kirim-chiqimni yozadi. Stolga buyurtma ham kirita oladi. Narx, hisobot va harakatlar tarixi yopiq.', kitchen: 'Faqat oshxona ekranini ko‘radi va taomni “tugadi” deb belgilaydi. Pul va narxlar ko‘rinmaydi.' };
VIEWS.staff = {
  name: 'Xodimlar', icon: 'staff', part: 4, who: ['owner'],
  open() { loadTeam(); },
  draw() {
    paint(`<div class="head"><h1>Xodimlar</h1><p>Har biri o‘z kodi bilan kiradi. Sizning parolingizni hech kimga bermang.</p><button type="button" class="btn gold" data-person>Xodim qo‘shish</button></div>
      ${!team ? `<p class="none">${esc(teamBad) || 'Yuklanmoqda…'}</p>` : !team.length ? `<div class="empty"><p>Hali xodim qo‘shilmagan. Ofitsiant, kassir yoki oshpazga kod bersangiz, u telefonidan <b>${esc(location.host)}/admin</b> ga kiradi va faqat o‘z ishini ko‘radi.</p></div>`
        : `<ul class="rows">${team.map(x => `<li class="g"><span class="nm"><b>${esc(x.n)}</b><span>${JOBS[x.r]}, ${dayName(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent' }).format(x.at))}dan beri</span></span><button type="button" class="btn line small" data-person="${x.id}">Tahrirlash</button></li>`).join('')}</ul>`}`);
  },
};
CLICK.person = el => {
  const x = team?.find(p => p.id === el.dataset.person);
  edit = { person: x?.id };
  $('form').className = '';
  $('form').innerHTML = `<form novalidate data-form="person"><header><h2 id="form-name">${x ? esc(x.n) : 'Yangi xodim'}</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
    <div class="body"><div class="fields"><label><span>Ismi</span><input name="who" maxlength="40" autocomplete="off" value="${esc(x?.n || '')}"></label>
    <fieldset class="jobs"><legend>Vazifasi</legend>${['hall', 'cash', 'kitchen'].map(k => `<label><input type="radio" name="job" value="${k}"${(x?.r || 'hall') === k ? ' checked' : ''}><span><b>${JOBS[k]}</b>${DOES[k]}</span></label>`).join('')}</fieldset></div></div>
    <footer><p class="fault" role="alert"></p><button class="btn gold">${x ? 'Saqlash' : 'Qo‘shish va kod olish'}</button>${x ? '<button type="button" class="quiet" data-newcode>Yangi kod berish</button><button type="button" class="quiet" data-fire>Ro‘yxatdan olish</button>' : ''}</footer></form>`;
  edit.first = formNow();
  $('form').showModal();
  if (!x) field('who').focus();
};
const savePerson = async code => {
  if ($('form').dataset.busy) return;
  const n = field('who').value.trim(), r = $('form').querySelector('[name="job"]:checked').value;
  if (!n) return fail('person', 'who');
  busy(true);
  try {
    const out = await call('staff-save', { id: edit.person, n, r, code });
    team = out.staff; busy(false); draw();
    if (out.code) showCode(n, out.code); else { $('form').close(); toast(`${n} saqlandi.`); }
  } catch (e) { if ($('app').hidden) return; busy(false); fail(e.message); }
};
/* Kod faqat shu yerda ko‘rinadi: bazada uning izi turadi, o‘zi emas */
const showCode = (n, code) => {
  edit = null;
  $('form').innerHTML = `<form novalidate data-form="seen"><header><h2 id="form-name">${esc(n)} uchun kod</h2></header>
    <div class="body"><p class="codeword" translate="no">${esc(code)}</p><p>${esc(n)} telefonida <b>${esc(location.host)}/admin</b> sahifasini ochib, shu kodni yozadi. Kod boshqa ko‘rsatilmaydi: hozir yozib oling yoki yuboring. Yo‘qolsa, yangisini berasiz.</p></div>
    <footer><p class="fault" role="alert"></p><button class="btn gold">Yozib oldim</button><button type="button" class="btn line" data-copy="${esc(code)}">Nusxalash</button></footer></form>`;
};
SUBMIT.person = () => savePerson(false);
SUBMIT.seen = () => $('form').close();
CLICK.newcode = async () => { if (await ask('Eski kod shu zahoti ishlamay qoladi. Yangi kod berilsinmi?', 'Yangi kod berish')) savePerson(true); };
CLICK.copy = async el => { try { await navigator.clipboard.writeText(`${location.origin}/admin\nKod: ${el.dataset.copy}`); el.textContent = 'Nusxalandi'; } catch { toast('Nusxalab bo‘lmadi, kodni qo‘lda yozib oling.', null, true); } };
CLICK.fire = async () => {
  const x = team.find(p => p.id === edit.person);
  if (!await ask(`${x.n} ro‘yxatdan olinsinmi? Kodi ishlamay qoladi, kiritgan buyurtmalari tarixda qoladi.`, 'Ro‘yxatdan olish')) return;
  try { team = (await call('staff-drop', { id: x.id })).staff; edit = null; $('form').close(); draw(); toast(`${x.n} ro‘yxatdan olindi.`); } catch (e) { fail(e.message); }
};

/* ---------- Telegram bot ---------- */
let robot = null, robotBad = '';
const loadRobot = async () => { if (!setup.telegram) return; try { robot = (await call('bot')).bot; robotBad = ''; } catch (e) { robotBad = why(e); } if (tab === 'settings') draw(); };
const robotNow = () => {
  if (!setup.telegram) return '<p>Avval Telegram guruhi ulanadi: bot o‘sha kalit bilan ishlaydi.</p>';
  if (robotBad) return `<p class="fault">${esc(robotBad)}</p><button type="button" class="btn line small" data-robot="look">Qayta tekshirish</button>`;
  if (!robot) return '<p>Holati tekshirilyapti…</p>';
  const late = robot.err && Date.now() - robot.errAt < 864e5;
  return robot.on
    ? `<p><b class="lit">Yoqilgan.</b> Mehmonlar <a href="https://t.me/${esc(robot.u)}" target="_blank" rel="noopener">@${esc(robot.u)}</a> orqali menyuni ko‘radi, stolidan buyurtma beradi, ofitsiantni chaqiradi. Saytda ham botga havola chiqib turadi.</p>
      <p>Guruhdagi har bir buyurtma tagida tugmalar bor: Qabul qilish, Tayyor, Berildi. Guruh buyruqlari: /navbat va /bugun.</p>
      ${robot.wait ? `<p>Navbatda ${robot.wait} ta xabar kutyapti.</p>` : ''}${late ? `<p class="fault">Telegram bugun soat ${clock(robot.errAt)} da ulana olmagan: ${esc(robot.err)}</p>` : ''}
      <div class="acts"><button type="button" class="btn line small" data-robot="look">Holatini tekshirish</button><button type="button" class="quiet" data-robot="off">Botni o‘chirish</button></div>`
    : `<p>Hozir bot faqat guruhga xabar yuboradi. Yoqsangiz, mehmonlar <b>@${esc(robot.u)}</b> ichida menyuni ko‘radi, stolidan buyurtma beradi va ofitsiantni chaqiradi, guruhda esa har bir buyurtma tagida Qabul qilish, Tayyor, Berildi tugmalari chiqadi.</p>
      ${robot.other ? `<p class="fault">Bu bot hozir boshqa dasturga ulangan: ${esc(robot.other)}. Yoqsangiz, u yerda ishlamay qoladi.</p>` : ''}
      <button type="button" class="btn gold small" data-robot="on">Botni yoqish</button>`;
};
CLICK.robot = async el => {
  const what = el.dataset.robot;
  if (what === 'off' && !await ask('Bot mehmonlarga javob bermay qo‘yadi, guruhdagi tugmalar ishlamaydi. Yangi buyurtmalar guruhga avvalgidek boraveradi. O‘chirilsinmi?', 'Botni o‘chirish')) return;
  if (what === 'on' && robot?.other && !await ask(`Bot ${robot.other} dan uzilib, shu panelga ulanadi. Davom etilsinmi?`, 'Ulash')) return;
  el.disabled = true;
  if (what === 'look') { await loadRobot(); if (!robotBad) toast(robot.on ? 'Bot ishlab turibdi.' : 'Bot yoqilmagan.'); return; }
  await act(async () => { const out = await call('bot-' + what); robot = out.bot; return out; }, what === 'on' ? 'Bot yoqildi. Telegram’da ochib, /start bosing.' : 'Bot o‘chirildi.');
};

/* ---------- Sozlamalar ---------- */
VIEWS.settings = {
  name: 'Sozlamalar', icon: 'gear', part: 4, who: ['owner'],
  open() { loadRobot(); },
  draw() {
    if (['tb', 'sv'].some(id => $(id) && $(id).value !== $(id).defaultValue)) return; /* yozilayotgan raqam o‘chib ketmasin */
    paint(`<div class="head"><h1>Sozlamalar</h1></div>
      <form class="settings" novalidate data-form="settings"><h2>Zal</h2>
        <label><span>Stollar soni</span><input id="tb" inputmode="numeric" maxlength="3" autocomplete="off" value="${live.tb || ''}" placeholder="Masalan: ${TABLES}"></label>
        <p class="hint">Zal ekrani va QR kodlar shunga qarab tuziladi. Mehmon bundan katta raqam yoza olmaydi.</p>
        <label><span>Xizmat to‘lovi, foizda</span><input id="sv" inputmode="numeric" maxlength="2" autocomplete="off" value="${live.sv || 0}"></label>
        <p class="hint">0 bo‘lsa, hisobga hech narsa qo‘shilmaydi. Mehmon ham savatda shu foizni ko‘radi.</p>
        <p class="fault" role="alert"></p><button class="btn gold">Saqlash</button></form>
      <section class="settings"><h2>Telegram guruhi</h2><p>${setup.telegram ? 'Ulangan. Har bir yangi buyurtma va ofitsiant chaqiruvi guruhga ham boradi.' : 'Ulanmagan. Panel hech qayerda ochiq turmasa, mehmon saytdan buyurtma yubora olmaydi.'}</p>${setup.telegram ? '<button type="button" class="btn line small" data-tg data-f="tg">Sinov xabarini yuborish</button>' : ''}</section>
      <section class="settings"><h2>Telegram bot</h2>${robotNow()}</section>
      <section class="settings"><h2>Ovoz</h2><p>Yangi buyurtma kelganda shu qurilmada jiringlaydi. Har bir qurilmada alohida yoqiladi.</p>${bell()}</section>
      <section class="settings"><h2>Sizning parolingiz</h2><p>Vercel’da, loyihaning Settings → Environment Variables bo‘limida ADMIN_PASSWORD nomi bilan turadi. Almashtirsangiz, hamma qurilma qayta kirishi kerak bo‘ladi.</p></section>`);
  },
};
SUBMIT.settings = async form => {
  const fault = form.querySelector('.fault'), tb = digits($('tb').value), sv = digits($('sv').value), stop = (e, id) => { fault.textContent = why({ message: e }); $(id).focus(); };
  if (!(tb >= 1 && tb <= 300)) return stop('tables', 'tb');
  if (sv > 30) return stop('service', 'sv');
  fault.textContent = '';
  await act(async () => { const out = await call('settings', { tb, sv }); $('tb').value = $('tb').defaultValue; $('sv').value = $('sv').defaultValue; forget(); return out; }, 'Sozlamalar saqlandi. Mehmon sahifasida yarim daqiqada yangilanadi.');
};
CLICK.tg = async el => { el.disabled = true; try { await call('telegram'); toast('Sinov xabari Telegram guruhiga yuborildi.'); } catch (x) { toast(why(x), null, true); } el.disabled = false; };

begin();
