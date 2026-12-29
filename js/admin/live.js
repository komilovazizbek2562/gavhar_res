/* Gavhar boshqaruvi: ekranlarni yangilab turish va ovoz.
   Har 10 soniyada api/pulse so‘raladi: u CDN’dan keladi va deyarli bazaga bormaydi. Ro‘yxat faqat biror narsa o‘zgarsa o‘qiladi. */
const EVERY = 10000, NIGHT = 60000, BEAT = 120000, RING = 20000;
let feed = { orders: [] }, pulse = { o: '', m: '', c: '' }, timer = 0, beatAt = 0, offline = false;
let sound = store.get('gavhar-sound') !== 'off', audio, lock, rung = new Set(), rungAt = 0;

const clock = at => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit' }).format(at);
const minutes = at => Math.max(0, Math.floor((Date.now() - at) / 60000));
const span = m => m < 60 ? `${m} daqiqa` : `${Math.floor(m / 60)} soat${m % 60 ? ` ${m % 60} daqiqa` : ''}`;
const ago = at => minutes(at) < 1 ? 'hozirgina' : `${span(minutes(at))} oldin`;
const full = window.SUMS.full;

const readFeed = async want => { const out = await call('orders', { known: feed.known, want }); if (!out.same) feed = out; };
/* Yozilgan zahoti server yangi ro‘yxatni qaytaradi */
const setFeed = out => { if (out.orders && out.day === out.today) feed = out; return out; };

const stopWatch = () => { clearTimeout(timer); timer = 0; feed = { orders: [] }; pulse = { o: '', m: '', c: '' }; rung.clear(); till = diary = team = null; tillOld = diaryOld = true; flowBook.clear(); shelf.clear(); books = {}; };
const resting = () => { const h = window.SUMS.hour(Date.now()); return h >= 1 && h < 9; };
const watch = async () => {
  clearTimeout(timer);
  timer = setTimeout(watch, resting() ? NIGHT : EVERY);
  const was = offline;
  try {
    const r = await fetch('api/pulse', { signal: AbortSignal.timeout(9000) }), p = await r.json();
    if (!p.ok) throw new Error(p.error);
    if (!timer) return;
    if (!diaryDay && (p.o !== pulse.o || p.m !== pulse.m || p.c !== pulse.c)) diaryOld = true;
    if (p.o !== pulse.o) { if (p.o !== feed.known) await readFeed(p.o); pulse.o = p.o; }
    /* Birinchi belgi: menyu kirishda o‘qilgan. Keyin almashsa, kimdir menyuni o‘zgartirgan */
    if (p.m !== pulse.m) { if (pulse.m) await loadMenu(); pulse.m = p.m; }
    /* Kassa boshqa qurilmada o‘zgargan */
    if (p.c !== pulse.c) { if (till && p.c !== till.c) tillOld = true; flowAged(); pulse.c = p.c; }
    if (Date.now() - beatAt > BEAT) { await call('beat'); beatAt = Date.now(); }
    offline = false;
  } catch { offline = true; }
  if (!timer) return;
  if (offline !== was) $('offline').hidden = !offline;
  if (!document.activeElement?.dataset?.price) draw();
  ringIf();
  const n = VIEWS.orders.badge() || (me.role === 'kitchen' ? VIEWS.kitchen.badge() : 0);
  document.title = n ? `(${n}) Gavhar boshqaruvi` : 'Gavhar boshqaruvi';
};

/* ---------- Ovoz ---------- */
/* Kimga nima jiringlaydi: oshpazga yangi buyurtma; ofitsiant va kassirga chaqiruv, tayyor taom va 3 daqiqadan beri olinmagan buyurtma; boshqaruvchiga hamma yangisi */
const loud = () => feed.orders.filter(o => !o.cl && (['hall', 'cash'].includes(me.role) ? o.st === 'ready' || o.st === 'new' && (o.k === 'waiter' || minutes(o.at) >= 3) : o.st === 'new'));
const ringIf = () => {
  const list = loud(), key = o => o.key + o.st, fresh = list.some(o => !rung.has(key(o)));
  if (!list.length || !fresh && Date.now() - rungAt < RING) return;
  rung = new Set(list.map(key)); rungAt = Date.now();
  ring();
};
const ring = () => {
  if (!sound || audio?.state !== 'running') return;
  [0, .22, .44].forEach((at, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), from = audio.currentTime + at;
    o.frequency.value = [880, 1175, 1480][i];
    g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(.5, from + .02); g.gain.exponentialRampToValueAtTime(.001, from + .5);
    o.connect(g).connect(audio.destination); o.start(from); o.stop(from + .55);
  });
};
/* Brauzer ovozga faqat sahifa bosilgandan keyin ruxsat beradi */
const wake = () => {
  if (sound) { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume().then(draw, () => {}); }
  if (!lock && navigator.wakeLock && document.visibilityState === 'visible' && !$('app').hidden) navigator.wakeLock.request('screen').then(l => { lock = l; l.onrelease = () => { lock = null; }; }, () => {});
};
const bell = () => {
  const mute = sound && audio?.state !== 'running';
  return `<button type="button" class="btn ${mute ? 'gold' : 'line'} small" data-sound="${mute || !sound ? 'on' : 'off'}" data-f="sound">${ico('bell')}${mute ? 'Ovozni yoqish' : sound ? 'Ovoz yoqilgan' : 'Ovoz o‘chirilgan'}</button>`;
};
CLICK.sound = el => { sound = el.dataset.sound === 'on'; store.set('gavhar-sound', el.dataset.sound); wake(); draw(); if (sound) setTimeout(ring, 200); };

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('app').hidden) { wake(); watch(); } });
