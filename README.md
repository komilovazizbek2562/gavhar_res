# Gavhar restorani: sayt, Telegram bot va boshqaruv paneli

Urganchdagi Gavhar restorani uchun bitta tizim. Mehmon saytda yoki Telegram botda buyurtma beradi, xodimlar uni guruhda yoki panelda qabul qiladi, boshqaruvchi menyu, kassa, chek va hisobotlarni yuritadi.

- Sayt: https://gavhar-res.vercel.app
- Menyu: https://gavhar-res.vercel.app/menu.html
- Panel: https://gavhar-res.vercel.app/admin

## Nimadan tuzilgan

| Qism | Fayllar | Vazifasi |
|---|---|---|
| Landing | `index.html`, `js/home.js`, `css/home.css` | Restoran haqida, uch tilda, xarita, bot havolasi |
| Menyu va savat | `menu.html`, `js/menu.js`, `css/menu.css` | 436 taom, qidiruv, savat, stoldan buyurtma |
| Panel | `admin.html`, `js/admin/*`, `css/admin.css` | Zal, oshxona, buyurtma, kassa, chek, menyu, hisobot, xodimlar |
| Server | `api/*.js` | Vercel Functions, Node.js |
| Umumiy qoidalar | `api/_lib/*`, `js/merge.js`, `js/sums.js` | Sayt, bot va panel bir xil hisoblashi uchun |

Kutubxona va yig‘ish bosqichi yo‘q: HTML, CSS, JavaScript va Node.js’ning o‘zi. Baza Upstash Redis, unga REST orqali ulanadi.

```
mehmon ─ sayt ──────► /api/order ─┐
mehmon ─ Telegram ──► /api/bot ───┼─► desk.js ─► Redis ─► panel ekranlari
xodim ── guruh tugmasi ► /api/bot ┤       └────► Telegram guruhi, mehmonga xabar
xodim ── panel ─────► /api/admin ─┘
```

## API

| Manzil | Usul | Nima qiladi |
|---|---|---|
| `/api/order` | POST | Saytdan buyurtma yoki ofitsiant chaqiruvi |
| `/api/live` | GET | Paneldagi menyu o‘zgarishlari (narx, tugagan taom) |
| `/api/photo` | GET | Paneldan yuklangan taom surati |
| `/api/pulse` | GET | "Biror narsa o‘zgardimi?" belgisi, panel ekranlari uchun |
| `/api/admin` | GET, POST | Panelning hamma amali. Kirgan odam va vazifasi tekshiriladi |
| `/api/bot` | POST | Telegram webhook |

Xatolar bir xil shaklda qaytadi: `{ "ok": false, "error": "changed" }`. HTTP kodlari: 400 noto‘g‘ri ma’lumot, 401 kirilmagan, 403 ruxsat yo‘q, 409 menyu yoki holat o‘zgargan, 413 juda katta, 429 juda tez, 502 baza yoki Telegram javob bermadi, 503 sozlanmagan.

## Baza (Redis kalitlari)

| Kalit | Turi | Ichida |
|---|---|---|
| `gavhar:menu` | hash | Menyudagi o‘zgarishlar, stollar soni, xizmat foizi, bot nomi |
| `gavhar:orders:<kun>` | hash | Kunning buyurtmalari, holati, hisobi, to‘lovi |
| `gavhar:u:<raqam>` | hash | Bot mehmonining tili, stoli, savati, 60 kun |
| `gavhar:purse:<oy>`, `gavhar:till` | hash, matn | Kirim-chiqim va kassa sanog‘i |
| `gavhar:log:<kun>` | ro‘yxat | Harakatlar tarixi: kim, qachon, nima qildi |
| `gavhar:staff` | hash | Xodimlar. Kodning o‘zi emas, izi saqlanadi |
| `gavhar:photo:<kalit>` | matn | Yuklangan suratlar |
| `gavhar:try:<manzil>` | son | Parol va buyurtma urinishlari, 10–15 daqiqa |

Buyurtma `HSETNX` bilan yoziladi: tugma ikki marta bosilsa ham bitta buyurtma bo‘ladi. Naqd pul hisobga yetmasa, hisob yopilmaydi: buni panel ham, server ham tekshiradi. Bog‘liq yozuvlar `MULTI/EXEC` ichida: yo hammasi yoziladi, yo hech biri.

## Telegram bot

Mehmonga (o‘zbek, rus, ingliz): menyu bo‘limlari, taom surati, narxi va tarkibi, nom bo‘yicha qidiruv, savat, stol tanlab buyurtma berish, ofitsiantni chaqirish, buyurtma holati, qabul qilinganda va tayyor bo‘lganda xabar, manzil va xarita.

Xodimlar guruhiga: har bir buyurtma tagida **Qabul qilish, Tayyor, Berildi, Bekor qilish** tugmalari, `/navbat` va `/bugun` buyruqlari. Guruhda bosilgan tugma panelda, panelda bosilgani guruhda ko‘rinadi.

Bot panelda yoqiladi: Sozlamalar → Telegram bot → **Botni yoqish**.

## Himoyasi

- Narx va taom nomi doim serverdagi menyudan olinadi, mehmon yuborgan narxga ishonilmaydi.
- Webhook faqat maxfiy sarlavhali so‘rovni qabul qiladi, guruh tugmalari faqat o‘sha guruhdan ishlaydi.
- Panel: `HttpOnly`, `Secure`, `SameSite=Strict` cookie, HMAC imzo, noto‘g‘ri parolga chegara, har vazifaga o‘z ruxsati.
- Bot kaliti, parol va baza kaliti faqat Vercel sozlamalarida, kodda yo‘q.
- Panelda Content-Security-Policy, hamma sahifada `nosniff` va `Referrer-Policy`.

## Internetga joylash

1. GitHub’dagi `main` tarmog‘i Vercel loyihasiga ulangan: har `push` dan keyin sayt o‘zi yangilanadi.
2. Vercel → Storage orqali Upstash Redis ulanadi, `KV_REST_API_URL` va `KV_REST_API_TOKEN` o‘zi qo‘yiladi.
3. Vercel → Settings → Environment Variables: `ADMIN_PASSWORD` (kamida 8 belgi), `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
4. Loyiha qayta yig‘iladi, keyin panelga kirib stollar soni yoziladi va bot yoqiladi.
