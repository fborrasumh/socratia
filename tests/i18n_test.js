/* Todas las frases de la interfaz deben estar en inglés y portugués:  node tests/i18n_test.js [--lista] */
const vm = require('vm'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(R, f), 'utf8');
const c = vm.createContext({window: {addEventListener() {}}, document: {}, localStorage: {}, console});
vm.runInContext(lee('forja/js/65-i18n.js') + '\n' + lee('src/i18n.js') + '\nthis.B=I18N_BASE;this.I=I18N;', c);
const src = ['app', 'estudiante', 'arranque', 'grafo', 'material'].map(f => lee(`src/${f}.js`)).join('\n'), html = lee('src/body.html'), K = new Set();
const un = s => s.replace(/\\'/g, "'");
for (const m of src.matchAll(/(?<![\w.$])t\('((?:[^'\\]|\\.)*)'/g)) K.add(un(m[1]));
for (const m of src.matchAll(/\? '((?:[^'\\]|\\.){2,})' : /g)) if (/t\([^)]*$/.test(src.slice(Math.max(0, m.index - 60), m.index))) K.add(un(m[1]));
for (const m of html.matchAll(/data-i18n="([^"]*)"/g)) K.add(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#x27;/g, "'"));
for (const m of html.matchAll(/data-i18n-attr="[^":]*:([^"]*)"/g)) K.add(m[1]);
const nom = ['PROF', 'ESTU', 'GLOS', 'FILT', 'ETAPAS', 'EST_TXT', 'LENTE', 'MAL_TXT', 'PARO_TXT', 'TXT_E', 'CONF'];
for (const n of nom) { const i = src.indexOf(`const ${n} = `), j = src.slice(i).search(/[\]}];/); const o = vm.runInNewContext('(' + src.slice(i + n.length + 9, i + j + 1) + ')'); const rec = v => { if (typeof v === 'string') K.add(v); else if (Array.isArray(v)) (n === 'ETAPAS' && v.length === 4 && typeof v[0] === 'string' ? v.slice(1) : v).forEach(rec); else if (v && typeof v === 'object') Object.values(v).forEach(rec); }; rec(o); }
['Corrección a ciegas', 'Redacción', 'Alineación'].forEach(x => K.add(x));
const f = l => [...K].filter(k => c.B[l][k] === undefined && (c.I[l] || {})[k] === undefined);
if (process.argv[2] === '--lista') console.log(f('pt').join('\n')); else {
  let mal = 0; for (const l of ['en', 'pt']) { const x = f(l); if (x.length) { mal = 1; console.log(l, 'faltan', x.length, x); } const h = k => (k.match(/\{\d\}/g) || []).sort().join(); for (const [k, v] of Object.entries(c.I[l])) if (K.has(k) && h(k) !== h(v)) { mal = 1; console.log(l, 'huecos distintos:', k); } }
  const so = Object.keys(c.I.en).filter(k => !K.has(k) && k !== 'title'); if (so.length) console.log('sin usar:', so); console.log(`${K.size} frases · ${mal ? 'HAY FALTAS' : 'completas en en y pt'}`); process.exit(mal);
}
