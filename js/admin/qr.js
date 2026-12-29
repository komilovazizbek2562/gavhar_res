/* QR kod yasovchi: matn (UTF-8), 1–10-versiya, M darajali himoya (15% shikastlansa ham o‘qiladi).
   QR.make(matn) -> true/false katakchalar jadvali, QR.path(jadval) -> SVG yo‘li */
const QR = (() => {
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const raw = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return Math.floor(n / 8); };
  const room = v => raw(v) - ECC[v] * BLOCKS[v];
  /* GF(256) */
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  const divisor = n => { const out = Array(n).fill(0); out[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { out[j] = mul(out[j], root); if (j + 1 < n) out[j] ^= out[j + 1]; } root = mul(root, 2); } return out; };
  const rest = (data, div) => { const out = div.map(() => 0); for (const b of data) { const f = b ^ out.shift(); out.push(0); div.forEach((c, i) => { out[i] ^= mul(c, f); }); } return out; };

  const words = (bytes, v) => {
    const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, room(v) * 8 - bits.length)); put(0, (8 - bits.length % 8) % 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let pad = 0xec; data.length < room(v); pad ^= 0xec ^ 0x11) data.push(pad);
    /* Bloklarga bo‘linadi, har biriga tuzatish kodi qo‘shiladi, keyin aralashtiriladi */
    const n = BLOCKS[v], short = n - raw(v) % n, len = Math.floor(raw(v) / n), div = divisor(ECC[v]), blocks = [];
    for (let i = 0, k = 0; i < n; i++) { const part = data.slice(k, k += len - ECC[v] + (i < short ? 0 : 1)), ecc = rest(part, div); if (i < short) part.push(null); blocks.push(part.concat(ecc)); }
    return blocks[0].flatMap((_, i) => blocks.map(b => b[i])).filter(b => b !== null);
  };

  const build = (code, v, mask) => {
    const size = v * 4 + 17, m = Array.from({ length: size }, () => Array(size).fill(false)), fixed = Array.from({ length: size }, () => Array(size).fill(false));
    const set = (x, y, on) => { m[y][x] = Boolean(on); fixed[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const eye = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
    eye(3, 3); eye(size - 4, 3); eye(3, size - 4);
    if (v > 1) {
      const n = Math.floor(v / 7) + 2, gap = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, at = [6];
      for (let p = size - 7; at.length < n; p -= gap) at.splice(1, 0, p);
      at.forEach((x, i) => at.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    }
    let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const f = (mask << 10 | r) ^ 0x5412, bit = i => (f >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
    if (v >= 7) { let q = v; for (let i = 0; i < 12; i++) q = (q << 1) ^ ((q >>> 11) * 0x1f25); const w = v << 12 | q; for (let i = 0; i < 18; i++) { const on = (w >>> i) & 1, a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, on); set(b, a, on); } }
    const hide = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2][mask];
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let k = 0; k < size; k++) for (let j = 0; j < 2; j++) {
        const x = right - j, y = (right + 1) & 2 ? k : size - 1 - k;
        if (fixed[y][x]) continue;
        const on = i < code.length * 8 && (code[i >>> 3] >>> (7 - (i & 7))) & 1; i++;
        m[y][x] = Boolean(on) !== (hide(x, y) === 0);
      }
    }
    return m;
  };
  /* Qaysi niqob o‘qishga qulayroq: kam ball yaxshi */
  const score = m => {
    const n = m.length, lines = [...m, ...m.map((_, x) => m.map(r => r[x]))]; let s = 0, dark = 0;
    for (const l of lines) {
      let run = 1; for (let i = 1; i <= n; i++) { if (i < n && l[i] === l[i - 1]) run++; else { if (run >= 5) s += run - 2; run = 1; } }
      const text = '0000' + l.map(b => b ? 1 : 0).join('') + '0000';
      for (let i = 0; i + 11 <= text.length; i++) { const p = text.substr(i, 11); if (p === '10111010000' || p === '00001011101') s += 40; }
    }
    for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) s += 3;
    m.forEach(r => r.forEach(b => { if (b) dark++; }));
    return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  };

  const make = text => {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1; while (v <= 10 && bytes.length + (v < 10 ? 2 : 3) > room(v)) v++;
    if (v > 10) throw new Error('uzun');
    const code = words(bytes, v);
    return [0, 1, 2, 3, 4, 5, 6, 7].map(k => build(code, v, k)).map(m => [score(m), m]).sort((a, b) => a[0] - b[0])[0][1];
  };
  /* Yonma-yon qora katakchalar bitta to‘rtburchak bo‘ladi */
  const path = m => m.map((r, y) => { let out = ''; for (let x = 0; x < r.length; x++) if (r[x]) { let n = 1; while (r[x + n]) n++; out += `M${x} ${y}h${n}v1h-${n}z`; x += n; } return out; }).join('');
  return { make, path };
})();
if (typeof module === 'object' && module.exports) module.exports = QR;
