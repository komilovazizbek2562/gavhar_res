/* Botning mehmonga aytadigan gaplari uch tilda. Manzil, telefon va ish vaqti saytdagi js/common.js bilan bir xil bo‘lishi kerak */
const PLACE = { phone: '+998 62 224 17 17', lat: 41.5454952, lon: 60.6226101, open: 10 * 60 + 30, close: 23 * 60, map: 'https://www.google.com/maps/dir/?api=1&destination=41.5454952,60.6226101' };
const LANGS = { uz: 'O‘zbekcha', ru: 'Русский', en: 'English' };

const WORDS = {
  name:       { uz: 'Gavhar restorani, Urganch', ru: 'Ресторан Гавхар, Ургенч', en: 'Gavhar restaurant, Urgench' },
  hello:      { uz: 'Menyudan taom tanlang va stol raqamini belgilang: buyurtma to‘g‘ri oshxonaga boradi.\n\nTaom nomini yozib yuborsangiz ham topib beraman, masalan: <i>lag‘mon</i>.', ru: 'Выберите блюда в меню и укажите номер стола: заказ сразу уйдёт на кухню.\n\nМожно просто написать название блюда, например: <i>лагман</i>.', en: 'Pick dishes from the menu and choose your table: the order goes straight to the kitchen.\n\nYou can also type the name of a dish, for example <i>lagman</i>.' },
  openNow:    { uz: 'Hozir ochiq, 23:00 gacha', ru: 'Сейчас открыто, до 23:00', en: 'Open now, until 23:00' },
  closedNow:  { uz: 'Hozir yopiq, 10:30 da ochiladi', ru: 'Сейчас закрыто, откроется в 10:30', en: 'Closed now, opens at 10:30' },
  yourTable:  { uz: 'Stolingiz: <b>{t}</b>', ru: 'Ваш стол: <b>{t}</b>', en: 'Your table: <b>{t}</b>' },

  menu:       { uz: '🍽 Menyu', ru: '🍽 Меню', en: '🍽 Menu' },
  cart:       { uz: '🛒 Savat', ru: '🛒 Корзина', en: '🛒 Cart' },
  mine:       { uz: '🧾 Buyurtmalarim', ru: '🧾 Мои заказы', en: '🧾 My orders' },
  waiter:     { uz: '🙋 Ofitsiantni chaqirish', ru: '🙋 Позвать официанта', en: '🙋 Call a waiter' },
  address:    { uz: '📍 Manzil va aloqa', ru: '📍 Адрес и контакты', en: '📍 Address and contacts' },
  site:       { uz: '🌐 Saytdagi menyu', ru: '🌐 Меню на сайте', en: '🌐 Menu on the site' },
  home:       { uz: '‹ Bosh sahifa', ru: '‹ Главная', en: '‹ Home' },
  sections:   { uz: '‹ Bo‘limlar', ru: '‹ Разделы', en: '‹ Sections' },
  back:       { uz: '‹ Orqaga', ru: '‹ Назад', en: '‹ Back' },

  pickSection:{ uz: '<b>Menyu</b>\nBo‘limni tanlang yoki taom nomini yozing.', ru: '<b>Меню</b>\nВыберите раздел или напишите название блюда.', en: '<b>Menu</b>\nPick a section or type the name of a dish.' },
  pickDish:   { uz: 'Narxlar so‘mda.', ru: 'Цены в сумах.', en: 'Prices in UZS.' },
  gone:       { uz: 'tugagan', ru: 'нет', en: 'sold out' },
  goneNow:    { uz: 'Bu taom hozir tugagan', ru: 'Этого блюда сейчас нет', en: 'This dish is sold out for now' },
  goneMenu:   { uz: 'Bu taom menyudan olingan', ru: 'Этого блюда больше нет в меню', en: 'This dish is no longer on the menu' },
  found:      { uz: '«{q}» bo‘yicha topilgani: {n}', ru: 'По запросу «{q}» найдено: {n}', en: 'Found for “{q}”: {n}' },
  foundMore:  { uz: '«{q}» bo‘yicha {n} ta topildi, birinchi {m} tasi:', ru: 'По запросу «{q}» найдено {n}, первые {m}:', en: '{n} dishes match “{q}”, the first {m}:' },
  nothing:    { uz: '«{q}» degan taom topilmadi. Boshqa nom bilan urinib ko‘ring yoki menyuni oching.', ru: 'Блюда «{q}» нет. Попробуйте другое название или откройте меню.', en: 'No dish matches “{q}”. Try another word or open the menu.' },

  som:        { uz: 'so‘m', ru: 'сум', en: 'UZS' },
  gram:       { uz: 'g', ru: 'г', en: 'g' },
  min:        { uz: 'daqiqa', ru: 'мин', en: 'min' },
  contents:   { uz: 'Tarkibi', ru: 'Состав', en: 'Ingredients' },
  add:        { uz: '➕ Savatga qo‘shish', ru: '➕ В корзину', en: '➕ Add to cart' },
  inCart:     { uz: 'Savatda: {n} ta', ru: 'В корзине: {n}', en: 'In your cart: {n}' },
  outCart:    { uz: 'Savatdan olindi', ru: 'Убрано из корзины', en: 'Removed from the cart' },
  limit:      { uz: 'Bitta taomdan {n} tadan ko‘p bo‘lmaydi', ru: 'Не больше {n} порций одного блюда', en: 'No more than {n} of one dish' },
  kinds:      { uz: 'Savatda {n} xildan ko‘p taom bo‘lmaydi', ru: 'В корзине не больше {n} разных блюд', en: 'No more than {n} different dishes in a cart' },

  cartHead:   { uz: '<b>Savatingiz</b>', ru: '<b>Ваша корзина</b>', en: '<b>Your cart</b>' },
  cartEmpty:  { uz: 'Savat hozircha bo‘sh. Menyudan taom tanlang.', ru: 'Корзина пока пуста. Выберите блюда в меню.', en: 'Your cart is empty. Pick something from the menu.' },
  cartLost:   { uz: 'Savatdan olindi, hozir yo‘q: {list}', ru: 'Убрано из корзины, сейчас нет: {list}', en: 'Taken out of your cart, not available now: {list}' },
  more:       { uz: 'va yana {n} xil taom', ru: 'и ещё {n}', en: 'and {n} more' },
  service:    { uz: 'Xizmat to‘lovi ({n}%)', ru: 'Обслуживание ({n}%)', en: 'Service ({n}%)' },
  total:      { uz: 'Jami', ru: 'Итого', en: 'Total' },
  clear:      { uz: '🗑 Tozalash', ru: '🗑 Очистить', en: '🗑 Clear' },
  order:      { uz: '✅ Buyurtma berish', ru: '✅ Оформить заказ', en: '✅ Place the order' },

  pickTable:  { uz: 'Qaysi stoldasiz? Raqam stolda yozilgan.', ru: 'За каким вы столом? Номер указан на столе.', en: 'Which table are you at? The number is on the table.' },
  typeTable:  { uz: 'Stol raqamini yozib yuboring, masalan <b>5</b>.', ru: 'Напишите номер стола, например <b>5</b>.', en: 'Send your table number, for example <b>5</b>.' },
  noTable:    { uz: 'Bizda {n} ta stol bor. Stolingizdagi raqamni yozing.', ru: 'Столов у нас: {n}. Напишите номер вашего стола.', en: 'We have {n} tables. Send the number on your table.' },
  tableSet:   { uz: '{t}-stol yozib qo‘yildi.', ru: 'Стол {t} записан.', en: 'Table {t} is set.' },
  tableN:     { uz: '{t}-stol', ru: 'Стол {t}', en: 'Table {t}' },
  otherTable: { uz: 'Boshqa stol', ru: 'Другой стол', en: 'Another table' },
  check:      { uz: 'Tekshirib, yuboring. Buyurtma darrov oshxonaga boradi.', ru: 'Проверьте и отправьте. Заказ сразу уйдёт на кухню.', en: 'Check it and send. The order goes straight to the kitchen.' },
  sendOrder:  { uz: '✅ Buyurtmani yuborish', ru: '✅ Отправить заказ', en: '✅ Send the order' },
  sentOrder:  { uz: '✅ <b>Buyurtma yuborildi</b>\n{t}-stol, № {no}, jami {sum}.\n\nQabul qilinganda va tayyor bo‘lganda shu yerga yozaman.', ru: '✅ <b>Заказ отправлен</b>\nСтол {t}, № {no}, итого {sum}.\n\nНапишу сюда, когда его примут и когда он будет готов.', en: '✅ <b>Order sent</b>\nTable {t}, no. {no}, total {sum}.\n\nI will write here when it is accepted and when it is ready.' },
  again:      { uz: 'Yana tanlash', ru: 'Выбрать ещё', en: 'Order more' },
  askWaiter:  { uz: '<b>{t}-stolga</b> ofitsiant chaqirilsinmi?', ru: 'Позвать официанта к столу <b>{t}</b>?', en: 'Call a waiter to table <b>{t}</b>?' },
  withCart:   { uz: 'Savatingizdagi taomlarni ofitsiant ham ko‘radi.', ru: 'Официант увидит и вашу корзину.', en: 'The waiter will see your cart too.' },
  yesWaiter:  { uz: '🙋 Ha, chaqirish', ru: '🙋 Да, позвать', en: '🙋 Yes, call' },
  sentWaiter: { uz: '🙋 <b>Ofitsiantga xabar berildi</b>\n{t}-stolga chaqirildi.', ru: '🙋 <b>Официанту сообщили</b>\nОн подойдёт к столу {t}.', en: '🙋 <b>The waiter has been told</b>\nThey will come to table {t}.' },

  changed:    { uz: 'Menyu yangilandi: narx o‘zgargan yoki taom tugagan. Savatni tekshirib, qayta yuboring.', ru: 'Меню обновилось: изменилась цена или блюдо закончилось. Проверьте корзину и отправьте снова.', en: 'The menu has changed: a price is different or a dish sold out. Check your cart and send again.' },
  big:        { uz: 'Buyurtma juda katta. Ofitsiantni chaqiring.', ru: 'Заказ слишком большой. Позовите официанта.', en: 'This order is too large. Please call a waiter.' },
  failed:     { uz: 'Yuborilmadi. Birozdan keyin qayta bosing yoki ofitsiantga ayting.', ru: 'Не отправлено. Нажмите ещё раз чуть позже или скажите официанту.', en: 'It was not sent. Try again in a moment or tell a waiter.' },
  often:      { uz: 'Juda ko‘p buyurtma yuborildi. 10 daqiqadan keyin urinib ko‘ring yoki ofitsiantga ayting.', ru: 'Слишком много заказов подряд. Попробуйте через 10 минут или скажите официанту.', en: 'Too many orders in a row. Try again in 10 minutes or tell a waiter.' },
  slow:       { uz: 'Sekinroq bosing', ru: 'Нажимайте помедленнее', en: 'Please slow down' },
  oops:       { uz: 'Hozir ishlamay qoldi. Birozdan keyin qayta urinib ko‘ring.', ru: 'Сейчас не получилось. Попробуйте чуть позже.', en: 'That did not work. Please try again in a moment.' },
  onlyText:   { uz: 'Men taom nomini yoki tugmalarni tushunaman. Menyuni ochaymi?', ru: 'Я понимаю названия блюд и кнопки. Открыть меню?', en: 'I understand dish names and the buttons. Shall I open the menu?' },

  mineHead:   { uz: '<b>Oxirgi buyurtmalaringiz</b>', ru: '<b>Ваши последние заказы</b>', en: '<b>Your latest orders</b>' },
  mineNone:   { uz: 'Botdan hali buyurtma bermagansiz.', ru: 'Вы ещё не делали заказов через бота.', en: 'You have not ordered through the bot yet.' },
  refresh:    { uz: '🔄 Yangilash', ru: '🔄 Обновить', en: '🔄 Refresh' },
  st_new:     { uz: 'yuborildi, qabul qilinishini kutyapti', ru: 'отправлен, ждёт подтверждения', en: 'sent, waiting to be accepted' },
  st_ok:      { uz: 'tayyorlanyapti', ru: 'готовится', en: 'being cooked' },
  st_ready:   { uz: 'tayyor', ru: 'готов', en: 'ready' },
  st_done:    { uz: 'berildi', ru: 'подан', en: 'served' },
  st_no:      { uz: 'bekor qilingan', ru: 'отменён', en: 'cancelled' },

  order_ok:   { uz: '👨‍🍳 <b>{t}-stol, № {no}</b>\nBuyurtmangiz qabul qilindi, tayyorlanyapti.', ru: '👨‍🍳 <b>Стол {t}, № {no}</b>\nЗаказ принят, готовим.', en: '👨‍🍳 <b>Table {t}, no. {no}</b>\nYour order is accepted and being cooked.' },
  order_ready:{ uz: '🍽 <b>{t}-stol, № {no}</b>\nBuyurtmangiz tayyor, hozir olib kelishadi.', ru: '🍽 <b>Стол {t}, № {no}</b>\nЗаказ готов, сейчас принесут.', en: '🍽 <b>Table {t}, no. {no}</b>\nYour order is ready and on its way.' },
  order_no:   { uz: '✖️ <b>{t}-stol, № {no}</b>\nBuyurtma bekor qilindi. Sababini ofitsiantdan so‘rang yoki qo‘ng‘iroq qiling: ' + PLACE.phone, ru: '✖️ <b>Стол {t}, № {no}</b>\nЗаказ отменён. Причину подскажет официант, или позвоните: ' + PLACE.phone, en: '✖️ <b>Table {t}, no. {no}</b>\nThe order was cancelled. Ask a waiter why, or call ' + PLACE.phone },
  waiter_done:{ uz: '🙋 Ofitsiant {t}-stolga kelyapti.', ru: '🙋 Официант идёт к столу {t}.', en: '🙋 A waiter is on the way to table {t}.' },

  addressText:{ uz: '<b>Gavhar restorani</b>\nUrganch shahri, Lazgi muzeyi yonida, Shovot kanali bo‘yida\n\nIsh vaqti: har kuni 10:30 dan 23:00 gacha\nTelefon va joy band qilish: ' + PLACE.phone, ru: '<b>Ресторан Гавхар</b>\nг. Ургенч, рядом с музеем Лазги, у канала Шават\n\nЧасы работы: ежедневно с 10:30 до 23:00\nТелефон и бронь столика: ' + PLACE.phone, en: '<b>Gavhar restaurant</b>\nUrgench, next to the Lazgi Museum, by the Shavat canal\n\nHours: every day, 10:30 to 23:00\nPhone and reservations: ' + PLACE.phone },
  onMap:      { uz: '🗺 Xaritada', ru: '🗺 На карте', en: '🗺 On the map' },
  route:      { uz: 'Yo‘l ko‘rsatish', ru: 'Построить маршрут', en: 'Get directions' },
  street:     { uz: 'Urganch, Lazgi muzeyi yonida', ru: 'Ургенч, рядом с музеем Лазги', en: 'Urgench, next to the Lazgi Museum' },
  pickLang:   { uz: 'Tilni tanlang', ru: 'Выберите язык', en: 'Choose a language' },
  help:       { uz: '<b>Bot nima qila oladi</b>\n/menyu: taomlar, narxi, rasmi va tarkibi\n/savat: tanlangan taomlar va buyurtma berish\n/buyurtmalar: buyurtmangiz holati\n/ofitsiant: ofitsiantni stolga chaqirish\n/manzil: manzil, telefon, ish vaqti\n/til: tilni almashtirish\n\nTaom nomini yozsangiz, topib beraman.', ru: '<b>Что умеет бот</b>\n/menu: блюда, цены, фото и состав\n/cart: корзина и оформление заказа\n/orders: состояние вашего заказа\n/waiter: позвать официанта к столу\n/address: адрес, телефон, часы работы\n/language: сменить язык\n\nНапишите название блюда, и я его найду.', en: '<b>What this bot can do</b>\n/menu: dishes with prices, photos and ingredients\n/cart: your cart and ordering\n/orders: the status of your order\n/waiter: call a waiter to your table\n/address: address, phone, hours\n/language: change the language\n\nType the name of a dish and I will find it.' },
};

/* Telegram’dagi "/" ro‘yxati */
const COMMANDS = {
  uz: { menyu: 'Menyu, narxlar va rasmlar', savat: 'Savat va buyurtma berish', buyurtmalar: 'Buyurtmam qayerda', ofitsiant: 'Ofitsiantni chaqirish', manzil: 'Manzil, telefon, ish vaqti', til: 'Til / Язык / Language', yordam: 'Bot nima qila oladi' },
  ru: { menu: 'Меню, цены и фото', cart: 'Корзина и заказ', orders: 'Где мой заказ', waiter: 'Позвать официанта', address: 'Адрес, телефон, часы', language: 'Til / Язык / Language', help: 'Что умеет бот' },
  en: { menu: 'Menu with prices and photos', cart: 'Cart and ordering', orders: 'Where is my order', waiter: 'Call a waiter', address: 'Address, phone, hours', language: 'Til / Язык / Language', help: 'What this bot can do' },
  crew: { navbat: 'Kutayotgan buyurtmalar', bugun: 'Bugungi holat' },
};
const ABOUT = {
  uz: 'Gavhar restorani, Urganch. Menyu, narxlar va rasmlar, stoldan buyurtma berish, ofitsiantni chaqirish va buyurtma holati.',
  ru: 'Ресторан Гавхар, Ургенч. Меню с ценами и фото, заказ со стола, вызов официанта и состояние заказа.',
  en: 'Gavhar restaurant, Urgench. Menu with prices and photos, ordering from your table, calling a waiter and order status.',
};

const say = (lang, key, vars = {}) => WORDS[key][LANGS[lang] ? lang : 'uz'].replace(/\{(\w+)\}/g, (all, k) => vars[k] ?? all);

module.exports = { PLACE, LANGS, WORDS, COMMANDS, ABOUT, say };
