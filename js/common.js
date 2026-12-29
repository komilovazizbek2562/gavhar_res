/* Gavhar: til, narx formati, ish vaqti. Ikkala sahifa ham shu faylni ishlatadi. */
const PHONE = '+998 62 224 17 17';
const HOURS = { open: 10 * 60 + 30, close: 23 * 60 };

const TEXT = {
  menu:        { uz: 'Menyu', ru: 'Меню', en: 'Menu' },
  openMenu:    { uz: 'Menyuni ochish', ru: 'Открыть меню', en: 'Open the menu' },
  call:        { uz: 'Qo‘ng‘iroq qilish', ru: 'Позвонить', en: 'Call us' },
  som:         { uz: 'so‘m', ru: 'сум', en: 'UZS' },
  g:           { uz: 'g', ru: 'г', en: 'g' },
  min:         { uz: 'daqiqa', ru: 'мин', en: 'min' },
  openNow:     { uz: 'Hozir ochiq, 23:00 gacha', ru: 'Сейчас открыто, до 23:00', en: 'Open now, until 23:00' },
  closedNow:   { uz: 'Hozir yopiq, 10:30 da ochiladi', ru: 'Сейчас закрыто, откроется в 10:30', en: 'Closed now, opens at 10:30' },

  /* Bosh sahifa */
  navKhorezm:  { uz: 'Xorazm taomlari', ru: 'Хорезмские блюда', en: 'Khorezm dishes' },
  navKitchen:  { uz: 'Oshxonalar', ru: 'Кухни', en: 'Kitchens' },
  navFeast:    { uz: 'Davra uchun', ru: 'Для компании', en: 'For a group' },
  navVisit:    { uz: 'Manzil', ru: 'Адрес', en: 'Visit' },
  heroTitle:   { uz: 'Shovot kanali bo‘yida *Xorazm* taomlari', ru: '*Хорезмская* кухня у\u00a0канала Шават', en: '*Khorezm* cooking by the Shavat canal' },
  heroText:    { uz: 'Urganchdagi Gavhar restorani: barak va shivit oshi, mangal, tandir va baliq. Har kuni 10:30 dan 23:00 gacha.', ru: 'Ресторан Гавхар в Ургенче: бараки и шивит оши, мангал, тандыр и рыба. Ежедневно с 10:30 до 23:00.', en: 'Gavhar restaurant in Urgench: barak dumplings and shivit oshi, charcoal grill, tandoor and river fish. Daily from 10:30 to 23:00.' },
  fDishes:     { uz: 'taom va ichimlik menyuda', ru: 'блюд и напитков в меню', en: 'dishes and drinks on the menu' },
  fRating:     { uz: 'Google baholari, 428 ta sharh', ru: 'оценка в Google, 428 отзывов', en: 'on Google, 428 reviews' },
  fKitchens:   { uz: 'bo‘lim: milliy taomdan sushigacha', ru: 'разделов: от нацио\u00adнальных блюд до суши', en: 'sections, from national dishes to sushi' },
  quoteBy:     { uz: 'Aivaras Lileika, Google Maps', ru: 'Aivaras Lileika, Google Maps', en: 'Aivaras Lileika, Google Maps' },
  khTitle:     { uz: 'Xorazmda shuni yeyishadi', ru: 'То, что едят в Хорезме', en: 'What Khorezm eats' },
  khText:      { uz: 'Bularning ko‘pini O‘zbekistonning boshqa viloyatlarida kam uchratasiz. Birinchi marta kelgan bo‘lsangiz, shulardan boshlang.', ru: 'Многие из этих блюд в других областях Узбекистана встретишь редко. Если вы у нас впервые, начните с них.', en: 'Most of these are hard to find elsewhere in Uzbekistan. If it is your first visit, start here.' },
  d269:        { uz: 'Shivit qo‘shib yoyilgan yashil ugra. Ustida mol go‘shti, kartoshka va sabzavotli qayla.', ru: 'Зелёная лапша с укропом в тесте. Сверху подлива из говядины, картофеля и овощей.', en: 'Green noodles with dill worked into the dough, topped with a stew of beef, potato and vegetables.' },
  d278:        { uz: 'Yupqa xamir ichida tuxum, yonida qaymoq.', ru: 'Яйцо в тонком тесте, рядом сметана.', en: 'Egg sealed in thin dough, with sour cream.' },
  d423:        { uz: 'Qiymalangan mol go‘shti, piyoz va tuz. Pishirilmasdan tortiladi.', ru: 'Рубленая говядина с луком и солью. Подаётся сырой.', en: 'Minced beef with onion and salt, served raw.' },
  d272:        { uz: 'Go‘sht va piyozli qovurma somsa.', ru: 'Жареный пирожок с мясом и луком.', en: 'A fried half-moon pie with beef and onion.' },
  d200:        { uz: 'Xamir, mol go‘shti va piyozli quyuq sho‘rva.', ru: 'Густой суп с тестом, говядиной и луком.', en: 'A thick soup of dough, beef and onion.' },
  d261:        { uz: 'Ko‘katli barak, qaymoq bilan.', ru: 'Барак с зеленью и сметаной.', en: 'Barak dumplings filled with greens, with sour cream.' },
  kiTitle:     { uz: 'Bitta stolda bir nechta oshxona', ru: 'Несколько кухонь за одним столом', en: 'Several kitchens at one table' },
  from:        { uz: 'dan', ru: 'от', en: 'from' },
  dishes:      { uz: 'taom', ru: 'блюд', en: 'dishes' },
  allMenu:     { uz: 'To‘liq menyu', ru: 'Всё меню', en: 'Full menu' },
  feTitle:     { uz: 'Necha kishisiz?', ru: 'Сколько вас?', en: 'How many of you?' },
  feText:      { uz: 'Gavhar mangal assortisi uch xil hajmda tayyorlanadi.', ru: 'Гавхар Мангал Ассорти готовим в трёх размерах.', en: 'The Gavhar grill platter comes in three sizes.' },
  people:      { uz: 'kishi', ru: 'чел.', en: 'people' },
  perHead:     { uz: 'Kishi boshiga', ru: 'На человека', en: 'Per person' },
  seeInMenu:   { uz: 'Menyuda ko‘rish', ru: 'Смотреть в меню', en: 'See it on the menu' },
  tgBot:       { uz: 'Telegram bot', ru: 'Telegram-бот', en: 'Telegram bot' },
  tgTitle:     { uz: 'Buyurtma *Telegram*da ham', ru: 'Закажите в *Telegram*', en: 'Order in *Telegram* too' },
  tgText:      { uz: 'Botimizda butun menyu bor: narxi, rasmi va tarkibi bilan. Stolingizdan turmay buyurtma berasiz.', ru: 'В боте всё меню: с ценами, фото и составом. Закажите, не вставая из-за стола.', en: 'The bot has the whole menu with prices, photos and ingredients. Order without leaving your table.' },
  tg1:         { uz: 'Taomni tanlang yoki nomini yozing', ru: 'Выберите блюдо или напишите название', en: 'Pick a dish or type its name' },
  tg2:         { uz: 'Stol raqamini belgilab, buyurtmani yuboring', ru: 'Укажите номер стола и отправьте заказ', en: 'Choose your table and send the order' },
  tg3:         { uz: 'Taom tayyor bo‘lganda bot o‘zi yozadi', ru: 'Бот сам напишет, когда всё готово', en: 'The bot writes to you when it is ready' },
  tgOpen:      { uz: 'Botni ochish', ru: 'Открыть бот', en: 'Open the bot' },
  tgCart:      { uz: 'Savatda: 2 ta, {s}', ru: 'В корзине: 2, {s}', en: 'In your cart: 2, {s}' },
  tgSend:      { uz: 'Buyurtmani yuborish', ru: 'Отправить заказ', en: 'Send the order' },
  tgDone:      { uz: '*5-stol, № 4f2a* Buyurtmangiz tayyor, hozir olib kelishadi.', ru: '*Стол 5, № 4f2a* Заказ готов, сейчас принесут.', en: '*Table 5, no. 4f2a* Your order is ready and on its way.' },
  viTitle:     { uz: 'Lazgi muzeyi yonidamiz', ru: 'Мы рядом с музеем Лазги', en: 'Find us near the Lazgi Museum' },
  addressL:    { uz: 'Manzil', ru: 'Адрес', en: 'Address' },
  address:     { uz: 'Urganch shahri, Xorazm viloyati. Plus kod: GJWF+52X', ru: 'г. Ургенч, Хорезмская область. Plus-код: GJWF+52X', en: 'Urgench, Khorezm region, Uzbekistan. Plus code: GJWF+52X' },
  hoursL:      { uz: 'Ish vaqti', ru: 'Часы работы', en: 'Hours' },
  hours:       { uz: 'Har kuni 10:30 dan 23:00 gacha', ru: 'Ежедневно с 10:30 до 23:00', en: 'Every day, 10:30 to 23:00' },
  phoneL:      { uz: 'Joy band qilish', ru: 'Бронь столика', en: 'Reservations' },
  accessL:     { uz: 'Qulaylik', ru: 'Доступность', en: 'Access' },
  access:      { uz: 'Nogironlik aravachasi uchun kirish, joy, avtoturargoh va hojatxona bor', ru: 'Вход, места, парковка и туалет доступны для гостей на коляске', en: 'Wheelchair-accessible entrance, seating, parking and restroom' },
  route:       { uz: 'Yo‘l ko‘rsatish', ru: 'Построить маршрут', en: 'Get directions' },
  mapTitle:    { uz: 'Gavhar restorani xaritada', ru: 'Ресторан Гавхар на карте', en: 'Gavhar restaurant on the map' },

  /* Menyu */
  search:      { uz: 'Taom qidirish', ru: 'Найти блюдо', en: 'Find a dish' },
  results:     { uz: 'Qidiruv natijasi', ru: 'Результаты поиска', en: 'Search results' },
  nothing:     { uz: 'Bunday taom topilmadi. Boshqa nom bilan urinib ko‘ring yoki bo‘limni tanlang.', ru: 'Такого блюда нет. Попробуйте другое название или выберите раздел.', en: 'No dish by that name. Try another word or pick a section.' },
  clear:       { uz: 'Tozalash', ru: 'Очистить', en: 'Clear' },
  add:         { uz: 'Savatga qo‘shish', ru: 'Добавить в корзину', en: 'Add to cart' },
  remove:      { uz: 'Bittaga kamaytirish', ru: 'Убрать одну порцию', en: 'Remove one' },
  cart:        { uz: 'Savat', ru: 'Корзина', en: 'Cart' },
  cartEmpty:   { uz: 'Savat hozircha bo‘sh. Taom rasmidagi + belgisini bosing.', ru: 'Корзина пока пуста. Нажмите + на фото блюда.', en: 'Your cart is empty. Tap + on a dish photo.' },
  order:       { uz: 'Buyurtma berish', ru: 'Сделать заказ', en: 'Place an order' },
  askWaiter:   { uz: 'Sizga ofitsiant kerakmi?', ru: 'Вам нужен официант?', en: 'Do you need a waiter?' },
  yesWaiter:   { uz: 'Ha, kerak', ru: 'Да, нужен', en: 'Yes, please' },
  yesHint:     { uz: 'Ofitsiant kelib, savatingizni ko‘rib chiqadi', ru: 'Официант подойдёт и посмотрит вашу корзину', en: 'A waiter comes over and goes through your cart' },
  noWaiter:    { uz: 'Yo‘q, kerak emas', ru: 'Нет, не нужен', en: 'No, thanks' },
  noHint:      { uz: 'Buyurtmani savatdan o‘zingiz yuborasiz', ru: 'Вы отправите заказ прямо из корзины', en: 'You send the order from the cart yourself' },
  table:       { uz: 'Stol raqami', ru: 'Номер стола', en: 'Table number' },
  tableN:      { uz: '{n}-stol', ru: 'Стол {n}', en: 'Table {n}' },
  tableBad:    { uz: 'Stol raqamini yozing, masalan 5.', ru: 'Введите номер стола, например 5.', en: 'Enter your table number, for example 5.' },
  tableNo:     { uz: 'Bizda {n} ta stol bor. Stolingizdagi raqamni yozing.', ru: 'У нас {n} столов. Введите номер вашего стола.', en: 'We have {n} tables. Enter the number on your table.' },
  callWaiter:  { uz: 'Ofitsiantni chaqirish', ru: 'Позвать официанта', en: 'Call the waiter' },
  sendOrder:   { uz: 'Buyurtmani yuborish', ru: 'Отправить заказ', en: 'Send the order' },
  sending:     { uz: 'Yuborilmoqda…', ru: 'Отправляем…', en: 'Sending…' },
  back:        { uz: 'Orqaga', ru: 'Назад', en: 'Back' },
  orderSent:   { uz: 'Buyurtma yuborildi', ru: 'Заказ отправлен', en: 'Order sent' },
  orderMore:   { uz: 'Yana biror narsa kerak bo‘lsa, menyudan tanlab, yangi buyurtma yuboring.', ru: 'Если захотите что-то ещё, выберите в меню и отправьте новый заказ.', en: 'If you want anything else, pick it on the menu and send a new order.' },
  waiterSent:  { uz: 'Ofitsiantga xabar berildi', ru: 'Официанту сообщили', en: 'The waiter has been told' },
  waiterShow:  { uz: 'Ofitsiant kelganda shu savatni ko‘rsating.', ru: 'Когда официант подойдёт, покажите эту корзину.', en: 'Show this cart when the waiter arrives.' },
  toMenu:      { uz: 'Menyuga qaytish', ru: 'Вернуться в меню', en: 'Back to the menu' },
  sendFail:    { uz: 'Yuborilmadi. Qayta urinib ko‘ring yoki savatni ofitsiantga ko‘rsating.', ru: 'Не отправлено. Попробуйте ещё раз или покажите корзину официанту.', en: 'It was not sent. Try again, or show the cart to a waiter.' },
  sendOff:     { uz: 'Saytdan yuborish hozircha ishlamayapti. Savatni ofitsiantga ko‘rsating.', ru: 'Отправка с сайта пока не работает. Покажите корзину официанту.', en: 'Sending from the site is not working yet. Show the cart to a waiter.' },
  soldOut:     { uz: 'Hozir tugagan', ru: 'Сейчас нет в наличии', en: 'Sold out for now' },
  sendOld:     { uz: 'Menyu yangilandi: savatdagi taom tugagan yoki narxi o‘zgargan. Sahifani yangilab, savatni tekshiring.', ru: 'Меню обновилось: блюдо закончилось или изменилась цена. Обновите страницу и проверьте корзину.', en: 'The menu has changed: a dish sold out or its price is different. Refresh the page and check your cart.' },
  refresh:     { uz: 'Sahifani yangilash', ru: 'Обновить страницу', en: 'Refresh the page' },
  sendBig:     { uz: 'Buyurtma juda katta. Orqaga qaytib, ofitsiantni chaqiring.', ru: 'Заказ слишком большой. Вернитесь назад и позовите официанта.', en: 'This order is too large. Go back and call a waiter.' },
  subtotal:    { uz: 'Oraliq jami', ru: 'Сумма', en: 'Subtotal' },
  service:     { uz: 'Xizmat to‘lovi', ru: 'Обслуживание', en: 'Service' },
  total:       { uz: 'Jami', ru: 'Итого', en: 'Total' },
  clearCart:   { uz: 'Savatni tozalash', ru: 'Очистить корзину', en: 'Clear the cart' },
  close:       { uz: 'Yopish', ru: 'Закрыть', en: 'Close' },
  contents:    { uz: 'Tarkibi', ru: 'Состав', en: 'Ingredients' },
  weight:      { uz: 'Og‘irligi', ru: 'Вес', en: 'Weight' },
  time:        { uz: 'Tayyorlanishi', ru: 'Приготовление', en: 'Cooking time' },
  home:        { uz: 'Bosh sahifa', ru: 'Главная', en: 'Home' },
};

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* xotira yopiq bo‘lsa, shunchaki eslab qolmaydi */ } },
};

const LANGS = ['uz', 'ru', 'en'];
const params = new URLSearchParams(location.search);
let lang = [params.get('locale'), store.get('gavhar-lang'), 'uz'].find(l => LANGS.includes(l));

const t = key => TEXT[key][lang];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const money = n => `${num(n)}\u00a0${t('som')}`;

/* Menyu = data/menu.js + admin paneldagi o‘zgarishlar (api/live). Server javob bermasa, oxirgi eslab qolingani ishlatiladi */
let RULES = {}; /* tb: stollar soni, sv: xizmat to‘lovi foizi, bt: Telegram bot nomi. Admin panelning Sozlamalar bo‘limidan */
const OWN = new Map(); /* admin paneldan yuklangan suratlar: taom raqami -> surat kaliti */
if (window.GAVHAR && window.MENU) {
  let live = window.GAVHAR_LIVE;
  if (live) store.set('gavhar-live', JSON.stringify(live));
  else try { live = JSON.parse(store.get('gavhar-live') || '{}'); } catch { live = {}; }
  RULES = { tb: live.tb, sv: live.sv, bt: /^\w{5,32}$/.test(live.bt || '') ? live.bt : '' };
  window.GAVHAR_BASE = window.GAVHAR;
  window.GAVHAR = window.MENU.open(window.GAVHAR, live);
  window.GAVHAR.items.forEach(x => { if (x.f) OWN.set(x.id, x.f); });
}
const thumb = id => OWN.has(id) ? `api/photo?s=1&k=${OWN.get(id)}` : `images/menu/s/${id}.webp`;
const photo = id => OWN.has(id) ? `api/photo?k=${OWN.get(id)}` : `images/menu/${id}.webp`;

const plain = s => window.MENU.plain(s); /* qidiruv uchun: lotin va kirill bitta ko‘rinishda */

/* Toshkent vaqti bo‘yicha ochiq yoki yopiq */
function isOpen() {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':').map(Number);
  const now = h * 60 + m;
  return now >= HOURS.open && now < HOURS.close;
}

function applyLang() {
  document.documentElement.lang = lang;
  /* *yulduzcha* ichidagi so‘z oltin rangda chiqadi */
  document.querySelectorAll('[data-i]').forEach(el => { el.innerHTML = esc(t(el.dataset.i)).replace(/\*(.+?)\*/g, '<em>$1</em>'); });
  document.querySelectorAll('[data-i-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.iLabel)); });
  document.querySelectorAll('[data-i-hint]').forEach(el => { el.placeholder = t(el.dataset.iHint); });
  document.querySelectorAll('[data-status]').forEach(el => { el.textContent = t(isOpen() ? 'openNow' : 'closedNow'); });
  document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
}

function setLang(next, after) {
  lang = next;
  store.set('gavhar-lang', next);
  applyLang();
  after?.();
}

function mountLang(after) {
  document.querySelectorAll('.lang').forEach(box => {
    box.innerHTML = [['uz', 'O‘z', 'O‘zbekcha'], ['ru', 'Ру', 'Русский'], ['en', 'En', 'English']]
      .map(([l, s, full]) => `<button type="button" data-lang="${l}" aria-label="${full}">${s}</button>`).join('');
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) setLang(b.dataset.lang, after);
    });
  });
}
