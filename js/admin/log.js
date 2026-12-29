/* Gavhar boshqaruvi: harakatlar tarixi. Yozuvni server amalning o‘zi bilan birga qo‘yadi, uni o‘chirib yoki o‘zgartirib bo‘lmaydi */
let diary = null, diaryDay = '', diaryOld = true, diaryBad = '', diaryPart = 'all', diaryWho = '';
const readDiary = async () => {
  diaryOld = false;
  const day = diaryDay;
  try { const out = await call('log', { day: day || undefined }); if (day === diaryDay) { diary = out; diaryBad = ''; } } catch (e) { diaryBad = why(e); }
  if (tab === 'log') draw();
};
const DIARY = { all: 'Hammasi', care: 'E’tibor bering', bill: 'Buyurtma va hisob', cash: 'Kassa', menu: 'Menyu', team: 'Xodim va sozlama' };
const GROUP = { add: 'bill', cancel: 'bill', uncancel: 'bill', bill: 'bill', reopen: 'bill', repay: 'bill', in: 'cash', out: 'cash', 'money-drop': 'cash', count: 'cash', dish: 'menu', 'dish-new': 'menu', flag: 'menu', group: 'menu', 'group-new': 'menu', sort: 'menu' };
/* Boshqaruvchi ko‘zdan kechirishi kerak bo‘lganlar: pul yoki narxga ta’sir qiladi va suiiste’mol qilinishi mumkin */
const care = x => ['cancel', 'reopen', 'repay', 'money-drop'].includes(x.a) || x.a === 'count' && x.must !== null && x.s !== x.must || x.a === 'dish' && x.p;
const PARTSOF = { name: 'nomi', section: 'bo‘limi', contents: 'tarkibi', weight: 'og‘irligi', time: 'tayyorlash vaqti', photo: 'surati' };
const onDay = x => x.d ? ` (${dayName(x.d)} kuni uchun)` : '';
const SAY = {
  login: () => 'Panelga kirdi',
  add: x => `${x.t}-stolga ${money(x.s)} buyurtma kiritdi, № ${esc(x.no)}`,
  cancel: x => `${x.t}-stolning ${money(x.s)} buyurtmasini bekor qildi, № ${esc(x.no)}. Holati: ${STATE[x.was].toLowerCase()}${onDay(x)}`,
  uncancel: x => `${x.t}-stolning bekor qilingan ${money(x.s)} buyurtmasini qaytardi, № ${esc(x.no)}${onDay(x)}`,
  bill: x => `${x.t}-stol hisobini yopdi: ${money(x.s)}, ${low(x.p)}${onDay(x)}`,
  reopen: x => `${x.t}-stolning ${money(x.s)} hisobini qayta ochdi, to‘lovi ${low(x.p)} edi${onDay(x)}`,
  repay: x => `${x.t}-stol hisobida to‘lov turini o‘zgartirdi, ${money(x.s)}: ${low(x.was)} o‘rniga ${low(x.p)}${onDay(x)}`,
  in: x => `Kirim yozdi: ${CATS.in[x.c].toLowerCase()}, ${money(x.s)}, ${payName(x.p)}${x.m ? `. ${esc(x.m)}` : ''}${onDay(x)}`,
  out: x => `Chiqim yozdi: ${CATS.out[x.c].toLowerCase()}, ${money(x.s)}, ${payName(x.p)}${x.m ? `. ${esc(x.m)}` : ''}${onDay(x)}`,
  'money-drop': x => `${x.k === 'in' ? 'Kirim' : 'Chiqim'} yozuvini o‘chirdi: ${CATS[x.k][x.c].toLowerCase()}, ${money(x.s)}. Uni ${esc(x.by)} yozgan edi`,
  count: x => `Kassani sanadi: ${money(x.s)}, ${gap(x)}`,
  dish: x => `${esc(x.n)}: ${[x.p && `narxi ${money(x.p[0])} o‘rniga ${money(x.p[1])}`, x.f && `${x.f.map(k => PARTSOF[k]).join(', ')} o‘zgardi`].filter(Boolean).join(', ') || 'o‘zgarishsiz saqladi'}`,
  'dish-new': x => `Menyuga yangi taom qo‘shdi: ${esc(x.n)}, ${money(x.p)}`,
  flag: x => x.what === 'o' ? `${esc(x.n)}: ${x.on ? 'tugadi' : 'yana bor'} deb belgiladi` : `${esc(x.n)} ${x.what === 'x' ? 'taomini' : 'bo‘limini'} ${x.on ? 'menyudan oldi' : 'menyuga qaytardi'}`,
  group: x => `Bo‘lim nomini saqladi: ${x.was === x.n ? '' : `${esc(x.was)} o‘rniga `}${esc(x.n)}`,
  'group-new': x => `Yangi bo‘lim qo‘shdi: ${esc(x.n)}`,
  sort: x => x.what === 'oi' ? 'Taomlar tartibini o‘zgartirdi' : 'Bo‘limlar tartibini o‘zgartirdi',
  settings: x => `Sozlamani saqladi: ${[x.tb[0] !== x.tb[1] && `stollar ${x.tb[0] ? `${x.tb[0]} ta o‘rniga ` : ''}${x.tb[1]} ta`, x.sv[0] !== x.sv[1] && `xizmat to‘lovi ${x.sv[0]}% o‘rniga ${x.sv[1]}%`].filter(Boolean).join(', ') || 'o‘zgarishsiz'}`,
  bot: x => x.on ? `Telegram botni yoqdi: @${esc(x.n)}` : 'Telegram botni o‘chirdi',
  'staff-new': x => `Xodim qo‘shdi: ${esc(x.n)}, ${JOBS[x.job].toLowerCase()}`,
  staff: x => `Xodimni tahrirladi: ${x.was ? `${esc(x.was)} o‘rniga ` : ''}${esc(x.n)}, ${JOBS[x.job].toLowerCase()}`,
  'staff-code': x => `${esc(x.n)}ga yangi kod berdi`,
  'staff-drop': x => `Xodimni ro‘yxatdan oldi: ${esc(x.n)}, ${JOBS[x.job].toLowerCase()}`,
};
VIEWS.log = {
  name: 'Harakatlar tarixi', icon: 'log', part: 4.1, who: ['owner'],
  open() { diaryDay = ''; diaryOld = true; diaryPart = 'all'; diaryWho = ''; },
  draw() {
    if (diaryOld) readDiary();
    const all = diary?.log.filter(x => SAY[x.a]) || [], people = [...new Set(all.map(x => x.w))].sort(), of = k => all.filter(x => (!diaryWho || x.w === diaryWho) && (k === 'all' || (k === 'care' ? care(x) : (GROUP[x.a] || 'team') === k))), list = of(diaryPart);
    paint(`<div class="head"><h1>Harakatlar tarixi</h1><p>Kim qachon nima qilgani. Bu yozuvlarni hech kim o‘chira olmaydi.</p>
        <label class="day">Kun <input type="date" id="lday" data-f="lday" value="${diaryDay || feed.today || ''}" min="2026-12-01" max="${feed.today || ''}"></label></div>
      <div class="when"><div class="chips" role="group" aria-label="Bo‘lim">${Object.entries(DIARY).map(([k, name]) => `<button type="button" data-diary="${k}" data-f="d${k}" aria-pressed="${diaryPart === k}">${name}${of(k).length ? ` ${of(k).length}` : ''}</button>`).join('')}</div>
        ${people.length > 1 ? `<label class="day">Kim <select id="lwho" data-f="lwho"><option value="">Hamma</option>${people.map(w => `<option${w === diaryWho ? ' selected' : ''}>${esc(w)}</option>`).join('')}</select></label>` : ''}</div>
      ${!diary ? `<p class="none">${esc(diaryBad) || 'Yuklanmoqda…'}${diaryBad ? ' <button type="button" class="link" data-rediary>Qayta yuklash</button>' : ''}</p>` : list.length ? `<ol class="diary">${list.map(x => `<li class="${care(x) ? 'care' : ''}"><time>${clock(x.at)}</time><span class="who"><b>${esc(x.w)}</b>${x.r === 'owner' ? '' : `<small>${JOBS[x.r]}</small>`}</span><p>${SAY[x.a](x)}</p></li>`).join('')}</ol>` : `<p class="none">${all.length ? 'Bu bo‘limda yozuv yo‘q.' : 'Bu kuni hali harakat yozilmagan.'}</p>`}`);
  },
};
CLICK.rediary = () => { diaryBad = ''; diaryOld = true; draw(); };
CLICK.diary = el => { diaryPart = el.dataset.diary; draw(); };
document.addEventListener('change', e => {
  if (e.target.id === 'lwho') { diaryWho = e.target.value; draw(); }
  if (e.target.id === 'lday' && e.target.value) { diaryDay = e.target.value === feed.today ? '' : e.target.value; diary = null; diaryWho = ''; readDiary(); draw(); }
});
