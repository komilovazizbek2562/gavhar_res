/* Gavhar boshqaruvi: chek. Yopilgan hisobniki “Chek”, hali to‘lanmagan stolniki “Hisob”.
   Ekrandagi ko‘rinishning o‘zi 80 yoki 58 mm qog‘ozga chiqadi */
const ROLLS = [80, 58];
const rollNow = () => { try { return +localStorage.getItem('gavhar-roll') === 58 ? 58 : 80; } catch { return 80; } };
let check = null; /* { t, list, bill } */

/* Bir xil taom bir nechta buyurtmada bo‘lsa, chekda bitta qator. Narxi orada o‘zgargan bo‘lsa, alohida turadi */
const joinRows = list => {
  const by = new Map();
  for (const o of list) for (const r of o.i) { const k = `${r[0]}|${r[2]}|${r[3] || ''}`, was = by.get(k); by.set(k, was ? [r[0], was[1] + r[1], r[2], r[3]] : [...r]); }
  return [...by.values()];
};
const checkHtml = ({ t, list, bill }, roll) => {
  const food = list.reduce((a, o) => a + o.sum, 0), sum = total(list), rates = [...new Set(list.map(o => o.s || 0))], at = bill ? bill.at : Date.now();
  const line = (name, v) => `<div class="ln"><span>${name}</span><b>${v}</b></div>`;
  return `<div class="check w${roll}">
    <div class="top"><strong>Gavhar</strong>restoran<br>Urganch shahri, Lazgi muzeyi yonida<br>${PHONE}</div>
    <div class="part">${line(bill ? 'Chek' : 'Hisob', bill ? `№ ${esc(bill.id.slice(-4))}` : 'to‘lanmagan')}${line('Stol', esc(t))}${line('Vaqti', `${tashkent(at).split('-').reverse().join('.')} ${clock(at)}`)}${bill?.w ? line('Hisobni yopgan', esc(bill.w)) : ''}</div>
    <div class="part">${joinRows(list).map(r => `<div class="dish">${nameOf(r)}</div>${line(`${r[1]} × ${num(r[2])}`, num(r[1] * r[2]))}`).join('')}</div>
    <div class="part">${sum === food ? '' : line('Taomlar', num(food)) + line(rates.length === 1 ? `Xizmat ${rates[0]}%` : 'Xizmat to‘lovi', num(sum - food))}<div class="ln all"><span>Jami</span><b>${money(sum)}</b></div>${bill ? Object.entries(bill.p).map(([k, v]) => line(PAY[k], num(v))).join('') + (bill.gave ? line('Mehmon berdi', num(bill.gave)) + line('Qaytim', num(bill.gave - sum)) : '') : ''}</div>
    <div class="end">Rahmat, yana keling!<small>Fiskal chek emas</small></div></div>`;
};
const drawCheck = () => {
  const roll = rollNow();
  $('form').querySelector('.body').innerHTML = checkHtml(check, roll);
  $('form').querySelectorAll('[data-roll]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.roll === roll));
};
const showCheck = job => {
  if (!job.list.length) return toast(WHY.gone, null, true);
  check = job; edit = null; pay = null;
  $('form').className = 'slipbox';
  $('form').innerHTML = `<form novalidate data-form="check"><header><h2 id="form-name">${job.bill ? 'Chek' : `${esc(job.t)}-stol hisobi`}</h2><button type="button" class="x" data-shut aria-label="Yopish">×</button></header>
    <div class="body" tabindex="0" role="group" aria-label="Chekning ko‘rinishi"></div>
    <footer><p class="fault" role="alert"></p><div class="spans" role="group" aria-label="Qog‘oz eni">${ROLLS.map(w => `<button type="button" data-roll="${w}">${w} mm</button>`).join('')}</div><button class="btn gold">Chop etish</button></footer></form>`;
  drawCheck();
  if (!$('form').open) $('form').showModal();
  $('form').querySelector('footer .btn').focus();
};
const openCheck = bill => {
  if (!bill) return toast(WHY.gone, null, true);
  const f = [feed, past, cashDay].find(x => x?.bills?.includes(bill));
  showCheck({ t: bill.t, bill, list: f.orders.filter(o => o.k === 'order' && bill.keys.includes(o.key)).sort((a, b) => a.at - b.at) });
};
CLICK.check = el => openCheck(billOf(el.dataset.check));
CLICK.precheck = () => showCheck({ t: sheet, list: openOf(sheet).filter(o => o.k === 'order').sort((a, b) => a.at - b.at) });
CLICK.roll = el => { try { localStorage.setItem('gavhar-roll', el.dataset.roll); } catch { /* xotira yopiq bo‘lsa, 80 mm qoladi */ } drawCheck(); };
SUBMIT.check = async () => {
  await document.fonts?.ready;
  const paper = $('form').querySelector('.check'), roll = rollNow();
  /* Varaq bo‘yi chekning o‘ziga teng: ortiqcha qog‘oz chiqmaydi. Bo‘yi enidan kichik bo‘lsa, printer uni yonboshlatib qo‘yadi */
  const long = Math.max(Math.ceil(paper.offsetHeight * 25.4 / 96) + 2, roll + 1);
  $('paper').className = 'roll';
  $('paper').innerHTML = `<style>@page { size: ${roll}mm ${long}mm; margin: 0; }</style>${paper.outerHTML}`;
  print();
};
