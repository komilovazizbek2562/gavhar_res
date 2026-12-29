/* Serverdagi menyu: data/menu.js + admin paneldagi o‘zgarishlar */
globalThis.window = {};
require('../../data/menu.js');
const base = globalThis.window.GAVHAR;
delete globalThis.window;

module.exports = { base, ...require('../../js/merge.js') };
