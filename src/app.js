/* ══ SocratIA · app del profesorado: asignatura → plan → grafo → revisión → entrega.
      Las pantallas llevan data-p (profesorado) o data-e (estudiante); ponModo() decide cuáles están en uso. ══ */
let MODO = 'prof', STEPS = [], NAV = [], RENDER = {};
const PROF = {
  steps: ['Inicio', 'Asignatura', 'Plan', 'Grafo', 'Revisión', 'Entrega'],
  nav: [['Empezar', 'El ejemplo no necesita clave.'], ['Ver el plan', 'Guía, apuntes y resultados de aprendizaje.'], ['Ir al grafo', 'Comprueba el coste antes de empezar.'], ['Ir a la revisión', 'Puedes detenerlo y seguir después sin pagar dos veces.'], ['Ir a la entrega', 'Solo lo que apruebes llega a tus estudiantes.'], ['Volver al inicio', 'Pruébala como estudiante antes de compartirla.']]
};
const GLOS = [
  ['¿Qué hace SocratIA?', 'Convierte tus apuntes en micropíldoras: leer un fragmento, predecir, responder y pensar con un tutor que pregunta en lugar de contestar. El resultado es una página web para tus estudiantes.'],
  ['¿Qué es el grafo?', 'El trabajo se reparte en tareas pequeñas (nodos) unidas por los datos que se pasan. Las que no dependen unas de otras se hacen a la vez. Si una falla, las demás siguen.'],
  ['Los tres revisores', 'Cada pregunta la revisan tres llamadas independientes a la IA. La primera la contesta sin saber cuál es la opción marcada y el código compara; si no coinciden, la pregunta no pasa. Las otras dos miran la redacción y si mide el resultado de aprendizaje.'],
  ['Lo que comprueba el código', 'Que la cita aparece literalmente en tus apuntes, que hay tres opciones distintas, que ninguna pista contiene la respuesta, que no hay preguntas repetidas y qué resultados de aprendizaje quedan sin cubrir.'],
  ['Los huecos', 'Si un resultado de aprendizaje se queda sin preguntas, el grafo vuelve a buscar en tus apuntes, como mucho tres veces. Si no hay material, te lo dice: no se lo inventa.'],
  ['Tu aprobación', 'Los revisores también son IA y pueden equivocarse. Nada llega a tus estudiantes sin que lo apruebes. Puedes aprobarlas todas de una vez, pero entonces nadie las habrá leído antes que ellos.'],
  ['Imágenes, fórmulas y vídeos', 'Las ecuaciones de Word y PowerPoint las lee el código. Las figuras, las fórmulas dibujadas y las páginas escaneadas las transcribe una IA con visión, y tú compruebas el resultado junto a la imagen. Los vídeos se transcriben con OpenAI o Gemini, o se usa su fichero de subtítulos.'],
  ['Cuadernos Jupyter', 'Se leen las celdas de texto, el código y las salidas guardadas, también los gráficos. La app no ejecuta el código: guarda el cuaderno con sus salidas antes de subirlo.'],
  ['Coste', 'Pagas a tu proveedor de IA por los tokens que uses, con tu clave. Antes de empezar ves una estimación y puedes fijar un tope. El tutor lo paga cada estudiante con su clave; sin clave tiene las lecturas, las preguntas y las pistas.'],
  ['Privacidad', 'La guía, los apuntes y las preguntas se guardan solo en este navegador. Al proveedor de IA salen los apuntes y la guía, con correos, teléfonos y documentos de identidad enmascarados. En las imágenes y el audio no se puede enmascarar nada. Los nombres de personas no se detectan: quítalos tú.'],
  ['Base científica', 'Bastani et al. (2025) PNAS, doi:10.1073/pnas.2422633122 · Kestin et al. (2025) Scientific Reports, doi:10.1038/s41598-025-97652-6 · Kulik y Fletcher (2016) Review of Educational Research, doi:10.3102/0034654315581420. Son estudios de otros cursos: SocratIA aplica sus principios y no promete los mismos resultados.']
];
const VACIO = () => ({asig: {nombre: '', titulacion: '', univ: '', prof: '', orcid: '', idioma: LANG}, guia: {nombre: '', texto: ''}, apuntes: [], ra: [], frags: [], imgs: {}, cfg: {eco: '', bueno: '', conc: 4, min: 2, tope: 0, pr: ['', '', '', '']}, memo: {}, run: null, items: [], mods: [], inf: null, derechos: false, esEjemplo: false});
let S = VACIO();
let ENVIO_OK = false;
const BUENO = {openai: '', gemini: '', anthropic: 'claude-sonnet-5-6'};
const modEco = () => S.cfg.eco || getMod(), modBueno = () => S.cfg.bueno || BUENO[getProv()] || getMod();
const vivas = () => S.items.filter(i => i.estado !== 'rechazada' && !i.des), aprob = () => S.items.filter(i => i.apr);
const lleno = () => !!(S.apuntes.length || S.guia.texto || S.items.length);

/* ── 0 · inicio ── */
function pintaInicio() {
  $('inicioProj').innerHTML = lleno() && !S.esEjemplo ? `${esc(t('Tienes una asignatura a medias: {0}.', S.asig.nombre || t('sin nombre')))} <button class="btn btn-ghost btn-sm" data-ir="${S.items.length ? 4 : 1}" type="button">${esc(t('Seguir'))}</button>` : '';
}
$('btnStart').onclick = async () => { if (S.esEjemplo) { await corta(); S = VACIO(); guarda(); } go(1); };
$('btnEjemplo').onclick = async () => {
  if (lleno() && !S.esEjemplo && !confirm(t('El ejemplo sustituye la asignatura que tienes a medias. ¿Continuar? Puedes descargarla antes en «Entrega».'))) return;
  await corta(); cargaEjemplo(); go(3); await lanza();
};
function cargaEjemplo() {
  const e = ejDe(LANG); S = VACIO(); S.esEjemplo = true; S.asig = {...e.asig}; S.guia = {nombre: e.guia, texto: guiaEj(e)};
  S.apuntes = [{id: 'a1', nombre: e.doc, texto: e.tx.join('\n\n')}]; S.ra = e.ras.map((x, i) => ({id: 'RA' + (i + 1), texto: x, ok: true, on: true})); S.cfg.min = 1; trocear();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) go(+b.dataset.ir); });

/* ── 1 · asignatura ── */
const CAMPOS = {aNom: 'nombre', aTit: 'titulacion', aUni: 'univ', aProf: 'prof', aOrc: 'orcid', aIdi: 'idioma'};
function pintaAsig() {
  Object.entries(CAMPOS).forEach(([id, k]) => { $(id).value = S.asig[k]; });
  $('guiaTxt').value = S.guia.texto; pintaApuntes(); pintaRA(); pintaOrcid();
}
Object.entries(CAMPOS).forEach(([id, k]) => $(id).addEventListener('input', e => { S.asig[k] = e.target.value; toca(); if (k === 'orcid') pintaOrcid(); }));
const toca = () => { S.esEjemplo = false; guarda(); };
function orcidOK(o) { const d = String(o).replace(/^https?:\/\/orcid\.org\//, '').replace(/-/g, '').trim().toUpperCase(); if (!/^\d{15}[\dX]$/.test(d)) return false; let s = 0; for (const c of d.slice(0, 15)) s = (s + +c) * 2; const r = (12 - s % 11) % 11; return (r === 10 ? 'X' : String(r)) === d[15]; }
const orcidN = o => { const d = String(o).replace(/^https?:\/\/orcid\.org\//, '').replace(/-/g, '').trim().toUpperCase(); return d.replace(/(.{4})(?=.)/g, '$1-'); };
function pintaOrcid() { const o = S.asig.orcid.trim(); $('orcEst').textContent = !o ? t('Opcional. Sirve para que te citen como autor de la app.') : orcidOK(o) ? '✓ ' + t('El dígito de control es correcto.') : '⚠ ' + t('Este ORCID no es válido: revisa las cifras.'); }
$('guiaTxt').addEventListener('input', e => { S.guia = {nombre: '', texto: e.target.value}; toca(); });
async function leeFicheros(fs, est, fn) {
  for (const f of fs) {
    const di = x => { est.innerHTML = `<span class="spin"></span> ${esc(x)}`; }; di(t('Leyendo «{0}»…', f.name));
    try {
      if (esMedia(f)) { if (!trProv()) pideClave(); if (trProv() && !(await pideEnvio(f.name, 0, {audio: true}))) continue; }
      const d = await leeDoc(f, (i, n) => di(t('Leyendo «{0}»: {1} de {2}', f.name, i, n)), S.asig.idioma);
      for (const [id, x] of Object.entries(d.datos)) await imgPut(id, x);
      Object.assign(S.imgs, d.imgs); await fn(d);
    } catch (e) { toast(e.message, 8000); }
  }
}
/* las imágenes se guardan aparte del estado: si no, cada guardado del grafo las reescribiría todas */
const IMG = {}, imgPut = (id, d) => { IMG[id] = d; return kv('readwrite', s => s.put(d, 'img:' + id)).catch(() => {}); };
const imgCarga = async ids => { for (const id of ids) if (!IMG[id]) IMG[id] = await cargaEstado('img:' + id); };
const imgLimpia = ids => { ids.forEach(id => { delete IMG[id]; kv('readwrite', s => s.delete('img:' + id)).catch(() => {}); }); };
const urlOK = u => { try { const x = new URL(String(u || '').trim()); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const idsDe = a => [...a.texto.matchAll(RE_IMG)].map(m => m[1]).filter(id => S.imgs[id]);
$('fGuia').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; await leeFicheros(fs, $('guiaEst'), async d => { const ids = Object.keys(d.imgs); if (ids.length && wc(compone(d.texto, S.imgs)) < 60) await leeVisual(ids, $('guiaEst')); S.guia = {nombre: d.nombre, texto: compone(d.texto, S.imgs).replace(RE_IMG, '').trim()}; ids.forEach(id => delete S.imgs[id]); imgLimpia(ids); }); $('guiaEst').textContent = ''; toca(); pintaAsig(); };
$('fApu').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; await leeFicheros(fs, $('apuEst'), async d => { CLAVES = 0; const limpio = sinClaves(d.texto), nk = CLAVES; S.apuntes.push({id: uid('a'), nombre: d.nombre, texto: limpio, raras: d.raras, sobran: d.sobran, tr: d.tr, enlaces: d.enlaces, nb: /\.ipynb$/i.test(d.nombre), url: ''}); S.esEjemplo = false; trocear(); await guardaYa(); if (nk) toast(t('Hay {0} claves de API en tus apuntes. No se enviarán ni se publicarán, pero revócalas: ese fichero las lleva a la vista.', nk), 9000); }); pintaApuntes(); };
$('btnApuTxt').onclick = () => { const x = $('apuTxt').value.trim(); if (wc(x) < 40) return toast(t('Pega al menos unas 40 palabras')); S.apuntes.push({id: uid('a'), nombre: t('Texto pegado {0}', S.apuntes.length + 1), texto: x}); $('apuTxt').value = ''; toca(); trocear(); pintaApuntes(); };
function cuentaApu() { $('apuEst').textContent = S.apuntes.length ? t('{0} fragmentos de lectura, unas {1} palabras.', S.frags.length, nf(S.frags.reduce((a, f) => a + f.w, 0))) : ''; }
function pintaApuntes() {
  cuentaApu(); $('apuLista').innerHTML = S.apuntes.map(a => `<li><span><b>${esc(a.nombre)}</b> <small class="muted">${esc(t('{0} palabras', nf(wc(compone(a.texto, S.imgs).replace(/⟦\w:\w+⟧/g, '')))))}${a.tr ? ' · ' + esc(t('transcripción automática')) : ''}</small></span><button class="btn btn-ghost btn-sm" data-quita="${a.id}" type="button" aria-label="${esc(t('Quitar {0}', a.nombre))}">${ico('trash')}</button>${visualDe(a)}</li>`).join('');
  imgCarga(S.apuntes.flatMap(idsDe)).then(() => $$('#apuLista img[data-img]').forEach(x => { if (IMG[x.dataset.img]) x.src = IMG[x.dataset.img]; }));
}
/* lo que solo se puede ver: qué hay, leerlo con IA y revisar lo leído */
const LEE = {on: false, paro: false}, DET = new Set(), sinLeer = g => g.tx === null && !g.dec;
function visualDe(a) {
  const ids = idsDe(a), leidas = ids.filter(id => !sinLeer(S.imgs[id])), faltan = ids.length - leidas.length, pag = ids.some(id => S.imgs[id].tipo === 'pag'), vid = a.tr || /⟦t:\d+⟧/.test(a.texto);
  const una = id => { const g = S.imgs[id], n = g.pg ? t('Página {0}', g.pg) : t('Imagen'); return `<div class="sg-leida"><img data-img="${id}" alt="${esc(n)}"><div><label for="tx_${id}">${esc(n)}${g.dec ? ' · ' + esc(t('decorativa, no se usará')) : ''}</label><textarea id="tx_${id}" data-tx="${id}" rows="5">${esc(g.tx || '')}</textarea>${g.par != null && g.par < 0.7 ? `<p class="help">⚠ ${esc(t('Solo coincide el {0} % de las palabras que trae el PDF: revísala con cuidado.', Math.round(g.par * 100)))}</p>` : ''}</div></div>`; };
  return `${ids.length ? `<div class="sg-vis"><p>${esc(pag ? t('Páginas con imágenes, fórmulas o texto escaneado: {0}', ids.length) : t('Imágenes: {0}', ids.length))} · ${esc(t('leídas: {0}', leidas.length))}</p>${faltan ? `<div class="actions"><button class="btn btn-primary btn-sm" data-lee="${a.id}" type="button" ${LEE.on ? 'disabled' : ''}>${ico('eye')}<span>${esc(t('Leerlas con IA ({0})', faltan))}</span></button></div><p class="help">${esc(t('Hasta que se lean, las preguntas no podrán usar lo que muestran.'))}</p>` : ''}
    ${leidas.length ? `<details class="nu-tr" data-det="${a.id}" ${DET.has(a.id) ? 'open' : ''}><summary>${esc(t('Comprobar lo que ha leído la IA'))}</summary>${leidas.map(una).join('')}</details>` : ''}</div>` : ''}
    ${a.raras ? `<p class="help">⚠ ${esc(t('{0} imágenes en un formato que el navegador no abre (EMF, WMF). Guarda el documento como PDF y súbelo así.', a.raras))}</p>` : ''}${a.sobran ? `<p class="help">⚠ ${esc(t('{0} páginas con imágenes han quedado fuera: el máximo por documento es 60. Divide el PDF.', a.sobran))}</p>` : ''}
    ${a.enlaces ? `<p class="help">⚠ ${esc(t('Imágenes enlazadas desde internet que no se han podido incluir: {0}.', a.enlaces))}</p>` : ''}${a.nb ? `<div class="field sg-vis"><label for="url_${a.id}">${esc(t('Enlace al cuaderno, por ejemplo en Colab (opcional): el estudiante podrá abrirlo y ejecutarlo'))}</label><input type="url" id="url_${a.id}" data-url="${a.id}" value="${esc(a.url || '')}" placeholder="https://"></div>` : ''}
    ${vid ? `<div class="field sg-vis"><label for="url_${a.id}">${esc(t('Enlace al vídeo (opcional): el estudiante podrá abrirlo en el momento de cada lectura'))}</label><input type="url" id="url_${a.id}" data-url="${a.id}" value="${esc(a.url || '')}" placeholder="https://"></div><details class="nu-tr" data-det="v${a.id}" ${DET.has('v' + a.id) ? 'open' : ''}><summary>${esc(t('Corregir la transcripción'))}</summary><textarea class="sg-trx" data-trx="${a.id}" rows="8" aria-label="${esc(t('Corregir la transcripción'))}">${esc(a.texto)}</textarea><p class="help">${esc(t('Deja las marcas ⟦t:…⟧: señalan el segundo del vídeo.'))}</p></details>` : ''}`;
}
$('apuLista').addEventListener('toggle', e => { const k = e.target.dataset?.det; if (k) DET[e.target.open ? 'add' : 'delete'](k); }, true);
let _rt;
$('apuLista').addEventListener('input', e => {
  const d = e.target.dataset, de = id => S.apuntes.find(a => a.id === id);
  if (d.tx) { const g = S.imgs[d.tx], v = e.target.value; g.dec = !v.trim(); g.tx = g.dec ? null : v; g.mano = true; } else if (d.url) de(d.url).url = e.target.value; else if (d.trx) de(d.trx).texto = e.target.value; else return;
  S.esEjemplo = false; clearTimeout(_rt); _rt = setTimeout(() => { trocear(); guarda(); cuentaApu(); }, 400);
});
async function leeVisual(ids, est) {
  if (LEE.on || !pideClave()) return false; await imgCarga(ids);
  if (!(await pideEnvio('', 0, {imgs: ids}))) return false;
  LEE.on = true; let hechas = 0, seguidos = 0, tk = 0, err = ''; const cola = ids.slice(), pinta = () => { est.innerHTML = `<span class="spin"></span> ${esc(t('Leyendo imágenes: {0} de {1}', hechas, ids.length))}`; }; pinta();
  await Promise.all(Array.from({length: Math.min(S.cfg.conc, cola.length)}, async () => {
    while (cola.length && seguidos < 3 && !LEE.paro) {
      const id = cola.shift(), g = S.imgs[id]; if (!g || !IMG[id]) continue;
      try {
        const r = String(await llm([{role: 'user', content: [{t: 'text', v: P_VER(g, S.asig.idioma)}, {t: 'img', mime: IMG[id].slice(5, IMG[id].indexOf(';')), data: IMG[id]}]}], {max: getProv() === 'anthropic' ? 4000 : 7000, mod: modBueno(), onUso: (a, b) => { tk += a + b; }})).trim().replace(/^```\w*\n?|\n?```$/g, '').replace(/[⟦⟧]/g, '');
        if (!r) throw new Error(t('La IA no ha devuelto nada.'));
        g.dec = /^\W*DECORATIVA\W*$/i.test(r); g.tx = g.dec ? null : r; g.par = g.dec || g.tipo !== 'pag' ? null : parecePagina(g.orig, r); hechas++; seguidos = 0; await guardaYa();
      } catch (e) { seguidos++; err = e.message; }
      pinta();
    }
  }));
  LEE.on = false; LEE.paro = false; est.textContent = '';
  if (hechas < ids.length) toast(t('Han quedado {0} imágenes sin leer. {1}', ids.length - hechas, err), 9000); else toast(t('Imágenes leídas: {0} ({1} tokens). Compruébalas.', hechas, nf(tk)));
  return hechas > 0;
}
$('apuLista').addEventListener('click', async e => {
  const b = e.target.closest('[data-lee]'); if (!b) return; const a = S.apuntes.find(x => x.id === b.dataset.lee); b.disabled = true;
  if (await leeVisual(idsDe(a).filter(id => sinLeer(S.imgs[id])), $('apuEst'))) { DET.add(a.id); toca(); }
  trocear(); if (MODO === 'prof' && step === 1) pintaApuntes();
});
$('apuLista').addEventListener('click', e => { const b = e.target.closest('[data-quita]'); if (b) { if (LEE.on) return toast(t('Espera a que termine la lectura')); const ids = idsDe(S.apuntes.find(a => a.id === b.dataset.quita)); ids.forEach(id => delete S.imgs[id]); imgLimpia(ids); S.apuntes = S.apuntes.filter(a => a.id !== b.dataset.quita); toca(); trocear(); pintaApuntes(); } });
/* los fragmentos se guardan ya enmascarados: son lo que se envía y lo que verá el estudiante */
let MASK = 0;
/* claves olvidadas en un cuaderno: ni se envían ni llegan al estudiante */
let CLAVES = 0;
const sinClaves = s => s.replace(/\b(sk-[\w-]{16,}|AIza[\w-]{30,}|gh[pousr]_\w{30,}|hf_\w{25,}|AKIA[A-Z\d]{16})/g, () => { CLAVES++; return '[CLAVE]'; });
function trocear() { MASK = 0; CLAVES = 0; const r = trocea(S.apuntes.map(a => { const x = scrub(sinClaves(compone(a.texto, S.imgs))); MASK += x.n; return {nombre: a.nombre, texto: x.t, url: a.tr || a.nb || /⟦t:/.test(a.texto) ? urlOK(a.url) : '', tr: a.tr}; })); S.frags = r.frags; }
function pintaRA() {
  $('raLista').innerHTML = S.ra.length ? S.ra.map((r, i) => `<li><input type="checkbox" id="raon${i}" data-raon="${i}" ${r.on ? 'checked' : ''} aria-label="${esc(t('Usar {0}', r.id))}"><b>${r.id}</b><textarea rows="2" data-ratx="${i}" aria-label="${esc(t('Texto de {0}', r.id))}">${esc(r.texto)}</textarea><small>${r.ok ? '✓ ' + esc(t('en la guía')) : r.mano ? esc(t('escrito por ti')) : '⚠ ' + esc(t('no se ha encontrado en la guía'))}</small></li>`).join('') : `<li class="empty">${esc(t('Aún no hay resultados de aprendizaje. Léelos de la guía o escríbelos.'))}</li>`;
}
$('raLista').addEventListener('change', e => { const i = e.target.dataset.raon; if (i !== undefined) { S.ra[+i].on = e.target.checked; toca(); } });
$('raLista').addEventListener('input', e => { const i = e.target.dataset.ratx; if (i !== undefined) { S.ra[+i].texto = e.target.value; S.ra[+i].ok = false; S.ra[+i].mano = true; toca(); } });
$('btnRaMas').onclick = () => { const n = Math.max(0, ...S.ra.map(r => +r.id.slice(2))) + 1; S.ra.push({id: 'RA' + n, texto: '', ok: false, mano: true, on: true}); toca(); pintaRA(); $$('#raLista textarea').at(-1).focus(); };
let ocupado = false;
$('btnGuia').onclick = async () => {
  if (ocupado) return; if (wc(S.guia.texto) < 20) return toast(t('Sube o pega antes la guía docente'));
  if (!pideClave()) return;
  const {t: gx, n} = scrub(S.guia.texto.slice(0, 40000));
  if (!(await pideEnvio(gx, n))) return;
  ocupado = true; $('btnGuia').disabled = true; $('guiaEst').innerHTML = `<span class="spin"></span> ${esc(t('Leyendo la guía…'))}`;
  try {
    const r = await llmJSON([{role: 'system', content: SYS_JSON}, {role: 'user', content: P.ra(gx, S.asig.idioma)}], {max: 6000, mod: modEco()});
    const l = (Array.isArray(r.ra) ? r.ra : []).map(x => ({texto: String(x?.texto || '').trim(), cita: String(x?.cita || '')})).filter(x => x.texto).slice(0, 15);
    S.ra = l.map((x, i) => { const ok = esFiel(gx, x.cita); return {id: 'RA' + (i + 1), texto: x.texto, ok, on: ok}; });
    [['nombre', 'asignatura'], ['titulacion', 'titulacion'], ['univ', 'universidad']].forEach(([k, q]) => { const v = String(r[q] || '').trim(); if (!S.asig[k] && v && norm(gx).includes(norm(v))) S.asig[k] = v; });
    S.esEjemplo = false; await guardaYa(); pintaAsig();
    $('guiaEst').textContent = l.length ? t('{0} resultados de aprendizaje; {1} comprobados en la guía. Revisa los que llevan ⚠.', l.length, S.ra.filter(x => x.ok).length) : t('La guía no trae resultados de aprendizaje: escríbelos tú.');
  } catch (e) { $('guiaEst').textContent = e.message; toast(e.message, 8000); } finally { ocupado = false; $('btnGuia').disabled = false; }
};
const raOn = () => S.ra.filter(r => r.on && r.texto.trim());
const falta1 = () => !S.asig.nombre.trim() ? t('Escribe el nombre de la asignatura') : !S.frags.length ? t('Añade tus apuntes') : !raOn().length ? t('Hace falta al menos un resultado de aprendizaje') : '';
const CAN_NEXT = i => MODO !== 'prof' ? true : i === 1 || i === 2 ? falta1() || true : i === 3 && RUN.on ? t('El grafo está en marcha') : i === 4 && !aprob().length ? t('Aprueba al menos una micropíldora') : true;

/* ── 2 · plan ── */
const usd = (tk, pr) => { const v = pr.map(x => parseFloat(String(x).replace(',', '.'))); return v.every(x => x >= 0) ? (tk[0] * v[0] + tk[1] * v[1] + tk[2] * v[2] + tk[3] * v[3]) / 1e6 : null; };
const din = v => v.toLocaleString(locale(), {minimumFractionDigits: 2, maximumFractionDigits: v < 0.1 ? 3 : 2});
function pintaPlan() {
  const e = estima(S.frags, raOn()), f = falta1();
  $('planRes').innerHTML = f ? `<div class="aviso">${esc(f)}. <button class="btn btn-ghost btn-sm" data-ir="1" type="button">${esc(t('Completar'))}</button></div>` : `<div class="sg-cifras"><div><b>${S.frags.length}</b><span>${esc(t('fragmentos'))}</span></div><div><b>${raOn().length}</b><span>${esc(t('resultados de aprendizaje'))}</span></div><div><b>≈ ${nf(e.ll)}</b><span>${esc(t('llamadas a la IA'))}</span></div><div><b>≈ ${nf(e.total / 1000)} k</b><span>tokens</span></div></div>`;
  const ml = (() => { try { return JSON.parse(localStorage.getItem(APP + '_models_' + getProv()) || '[]'); } catch { return []; } })();
  [['selEco', modEco()], ['selBue', modBueno()]].forEach(([id, v]) => { $(id).innerHTML = [...new Set([v, getMod(), ...ml])].filter(Boolean).map(m => `<option>${esc(m)}</option>`).join(''); $(id).value = v; });
  $('modAviso').textContent = !getKey() ? t('Pon tu clave en el botón «IA» para elegir entre tus modelos.') : modEco() === modBueno() ? t('Usas el mismo modelo para escribir y para revisar. Un revisor más capaz detecta más errores.') : '';
  if (S.frags.length && (!S.cfg.tope || S.cfg.topeAuto)) { S.cfg.tope = Math.ceil(e.total * 2 / 10000) * 10000; S.cfg.topeAuto = true; }
  $('cMin').value = S.cfg.min; $('cConc').value = S.cfg.conc; $('cTope').value = S.cfg.tope || ''; ['p0', 'p1', 'p2', 'p3'].forEach((id, i) => { $(id).value = S.cfg.pr[i]; });
  pintaCoste();
  $('fragLista').innerHTML = S.frags.map(x => `<details><summary><b>${x.id}</b> ${esc(x.t)} <small class="muted">${esc(t('{0} palabras', x.w))}</small></summary><p>${fm(x.x)}</p></details>`).join('');
  $('fragMask').textContent = MASK ? t('Se han enmascarado {0} datos personales en los apuntes.', MASK) : '';
}
function pintaCoste() { const e = estima(S.frags, raOn()), v = usd([...e.eco, ...e.bueno], S.cfg.pr); $('costeEst').textContent = v === null ? t('Escribe los precios de tu proveedor si quieres ver el coste en dinero.') : t('Coste estimado: {0} (en la moneda de los precios). El real puede ser distinto.', din(v)); }
$('selEco').onchange = e => { S.cfg.eco = e.target.value; guarda(); pintaPlan(); }; $('selBue').onchange = e => { S.cfg.bueno = e.target.value; guarda(); pintaPlan(); };
$('cMin').onchange = e => { S.cfg.min = +e.target.value; guarda(); }; $('cConc').onchange = e => { S.cfg.conc = +e.target.value; guarda(); };
$('cTope').oninput = e => { S.cfg.tope = Math.max(0, +e.target.value || 0); S.cfg.topeAuto = !S.cfg.tope; guarda(); };
['p0', 'p1', 'p2', 'p3'].forEach((id, i) => $(id).addEventListener('input', e => { S.cfg.pr[i] = e.target.value; guarda(); pintaCoste(); }));
$('btnLanza').onclick = async () => { const f = falta1(); if (f) return toast(f); if (!S.esEjemplo) { if (!pideClave()) return; const tx = S.frags.map(x => x.x).join('\n\n'); if (!(await pideEnvio(tx, MASK))) return; } go(3); await lanza(); };

/* ── aviso previo al envío (una vez por sesión) ── */
let envioRes = null;
/* las imágenes y el audio no se pueden enmascarar: tienen su propio aviso, cada vez */
let envioTexto = true;
function pideEnvio(tx, masks, {imgs = null, audio = false} = {}) {
  envioTexto = !imgs && !audio; if (envioTexto && ENVIO_OK) return Promise.resolve(true);
  $('envioInfo').innerHTML = audio ? `<div class="aviso">${esc(t('Se enviará a {0} el audio de «{1}». Las voces no se pueden enmascarar.', PROV[trProv()].n, tx))}</div>` : imgs ? `<div class="aviso">${esc(t('Imágenes que se enviarán a {1}: {0}. En ellas no se pueden enmascarar nombres, caras ni otros datos: comprueba que no los hay.', imgs.length, PROV[getProv()].n))}</div><div class="sg-mini">${imgs.slice(0, 12).map(id => `<img src="${IMG[id] || ''}" alt="">`).join('')}${imgs.length > 12 ? `<span>+${imgs.length - 12}</span>` : ''}</div>` : `<p class="sub" style="margin-top:0">${esc(t('Se enviarán unos {0} caracteres a {1}. Se han enmascarado {2} dato(s) personales.', nf(tx.length), PROV[getProv()].n, masks))}</p><p class="help">${esc(t('Muestra del envío:'))}</p>`;
  $('envioTxt').hidden = !envioTexto; $('envioTxt').textContent = tx.slice(0, 3000) + (tx.length > 3000 ? '\n…' : ''); $('envioOk').checked = false; $('envioSi').disabled = true; $('mEnvio').classList.add('on');
  return new Promise(r => { envioRes = r; });
}
function cierraEnvio(v) { $('mEnvio').classList.remove('on'); if (envioRes) { const r = envioRes; envioRes = null; if (v && envioTexto) ENVIO_OK = true; r(v); } }
_cierres.mEnvio = () => cierraEnvio(false);
$('envioOk').onchange = () => { $('envioSi').disabled = !$('envioOk').checked; }; $('envioSi').onclick = () => cierraEnvio(true); $('envioNo').onclick = () => cierraEnvio(false);

/* ── 3 · grafo: ejecutor de nodos (turnos, tope, memoria) y vista en vivo ── */
const RUN = {on: false, paro: null, act: 0, cola: [], fallos: 0, sel: null};
const plaza = () => RUN.act < RUN.max ? (RUN.act++, Promise.resolve()) : new Promise(r => RUN.cola.push(r));
const libera = () => { const s = RUN.cola.shift(); if (s) s(); else RUN.act--; };
const fnv = s => { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/* antes de cambiar de asignatura hay que dejar terminar lo que está en curso: si no, se mezclarían */
async function corta() { if (RUN.on) RUN.paro = 'tu'; if (LEE.on) LEE.paro = true; while (RUN.on || LEE.on) await sleep(50); }
const gasto = () => S.run.tk.reduce((a, b) => a + b, 0);
function marca(id, m) { let n = S.run.nodos.find(x => x.id === id); if (!n) S.run.nodos.push(n = {id}); Object.assign(n, m); pintaVivo(); return n; }
/* un nodo: si ya se pagó (misma instrucción, mismo modelo) se reutiliza; si falla devuelve null; si hay que parar, lanza Paro */
function haceNodo(ia) {
  return async q => {
    const mod = q.nivel === 'bueno' ? modBueno() : modEco(), k = q.id + '|' + fnv(mod + q.prompt);
    marca(q.id, {etapa: q.etapa, f: q.f, est: 'cola'});
    if (S.memo[k]) { marca(q.id, {est: 'ok', memo: true}); return S.memo[k]; }
    await plaza();
    try {
      if (!RUN.paro && S.cfg.tope && gasto() >= S.cfg.tope && !S.esEjemplo) RUN.paro = 'tope';
      if (RUN.paro) { marca(q.id, {est: 'pend'}); throw new Paro(RUN.paro); }
      marca(q.id, {est: 'marcha'}); const j = q.nivel === 'bueno' ? 2 : 0;
      let hay = false; const suma = (a, b) => { if (a + b) hay = true; S.run.tk[j] += a; S.run.tk[j + 1] += b; const n = marca(q.id, {}); n.tk = (n.tk || 0) + a + b; };
      const r = await ia(q, mod, suma); if (!hay && !S.esEjemplo) suma(TK(q.prompt), TK(JSON.stringify(r)));   // si el proveedor no informa del consumo, se estima: el tope tiene que funcionar igual
      RUN.fallos = 0; S.memo[k] = r; marca(q.id, {est: 'ok'}); if (S.esEjemplo) guarda(); else await guardaYa(); return r;
    } catch (e) {
      if (e instanceof Paro) throw e;
      marca(q.id, {est: 'mal', err: e.message}); S.run.err = e.message;
      if (++RUN.fallos >= 3) { RUN.paro = 'fallos'; }   // tres fallos seguidos: es la clave, el saldo o la red, no la pregunta
      return null;
    } finally { libera(); }
  };
}
const iaReal = (q, mod, uso) => llmJSON([{role: 'system', content: SYS_JSON}, {role: 'user', content: q.prompt}], {max: q.max + (getProv() === 'anthropic' ? 0 : 2000), mod, onUso: uso});   // OpenAI y Gemini cuentan el razonamiento dentro del límite de salida
const LENTO = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 260;
const iaEjemplo = () => { const a = agenteEjemplo(ejDe(S.asig.idioma)); return async q => { await sleep(LENTO * (0.7 + (fnv(q.id).length % 5) / 4)); const r = a(q); if (!r) throw new Error('ejemplo: ' + q.id); return JSON.parse(JSON.stringify(r)); }; };
async function lanza() {
  if (RUN.on) return; if (!S.frags.length) trocear();
  const antes = S.items, dueno = S; S.memo = S.memo || {};
  Object.assign(RUN, {on: true, paro: null, act: 0, cola: [], fallos: 0, max: S.cfg.conc, sel: null});
  S.run = {nodos: [], tk: [0, 0, 0, 0], est: 'marcha', previo: S.run ? (S.run.previo || 0) + S.run.tk.reduce((a, b) => a + b, 0) : 0}; pintaGrafo();
  marca('trocear', {etapa: 'trocear', est: 'ok', n: S.frags.length});
  try {
    const r = await corre({frags: S.frags, ras: raOn(), cfg: {idioma: S.asig.idioma, min: S.cfg.min, ctx: {nombre: S.asig.nombre, titulacion: S.asig.titulacion}}, nodo: haceNodo(S.esEjemplo ? iaEjemplo() : iaReal),
      ev: x => { if (S !== dueno) return; if (x.mal) marca(x.id, {mal: x.mal}); else marca(x.id, {etapa: x.etapa, est: x.estado, n: x.n}); }});
    /* lo que ya habías aprobado o editado se conserva si la pregunta sigue siendo la misma */
    r.items = r.items.map(i => { const a = antes.find(x => (x.p0 || x.p) === i.p); if (a) a.sigue = true; return a ? {...a, id: i.id, k: i.k, f: i.f, sigue: undefined} : i; });
    antes.filter(a => (a.apr || a.ed) && !a.sigue).forEach(a => { const f = S.frags.find(x => esFiel(x.x, a.cita)); if (f) r.items.push({...a, id: 'M' + (r.items.length + 1), f: f.id}); });
    S.items = r.items; S.mods = r.mods; S.inf = r.inf; S.run.est = r.inf.parcial ? 'parcial' : 'fin'; S.run.paro = r.inf.parcial; await guardaYa();
  } catch (e) { S.run.est = 'parcial'; S.run.err = e.message; toast(e.message, 9000); console.error(e); }
  finally { RUN.on = false; if (MODO === 'prof') { if (step === 3) pintaGrafo(); updateNav(); } }
}
$('btnPara').onclick = () => { RUN.paro = 'tu'; $('btnPara').disabled = true; toast(t('Se detiene al terminar las tareas en curso')); };
$('btnSigue').onclick = async () => { if (!S.esEjemplo) { if (!pideClave()) return; if (!(await pideEnvio(S.frags.map(x => x.x).join('\n\n'), MASK))) return; } lanza(); };
const ETAPAS = [
  ['trocear', 'Trocear', 'Código', 'Divide los apuntes en lecturas de 1 a 3 minutos.'], ['enrutar', 'Enrutar', 'IA', 'Asocia cada fragmento a sus resultados de aprendizaje y aparta lo que no es contenido.'],
  ['generar', 'Generar', 'IA', 'Escribe la micropíldora. El código comprueba la cita y el formato; si falla, pide otra.'], ['verificar', 'Verificar', 'IA revisora', 'Tres revisores a la vez: corrección a ciegas, redacción y alineación.'],
  ['reparar', 'Reparar', 'IA', 'Corrige una vez lo que no ha pasado y vuelve a revisarlo.'], ['unir', 'Unir', 'Código', 'Espera a todas, quita las repetidas y mira qué falta.'],
  ['huecos', 'Cubrir huecos', 'IA', 'Vuelve a los apuntes solo para los resultados sin cubrir.'], ['ordenar', 'Ordenar', 'IA revisora', 'Agrupa en módulos. El código comprueba que están todas.']];
const carril = n => n.etapa === 'huecos' ? 'huecos' : /(^|:)H\d/.test(n.id) ? 'huecos' : n.etapa;
const EST_TXT = {cola: 'en espera', marcha: 'en marcha', ok: 'hecho', mal: 'ha fallado', pend: 'sin hacer', rev: 'no ha pasado'};
const estN = n => n.mal && n.est === 'ok' ? 'rev' : n.est;
const LENTE = {cor: 'corrección a ciegas', cla: 'redacción', ali: 'alineación'};
const MAL_TXT = {pregunta: 'Falta la pregunta.', opciones: 'No trae tres opciones distintas.', correcta: 'No indica bien la opción correcta.', comentarios: 'Faltan comentarios de las opciones.', pistas: 'Faltan pistas.', solucion: 'Falta la solución o la idea clave.', cita: 'La cita no aparece en tus apuntes.', ra: 'No indica un resultado de aprendizaje válido.', sopla: 'Una pista contiene la respuesta.', revisor: 'El revisor no la da por buena.', orden: 'El orden propuesto no incluía todas las micropíldoras: se usa el de tus apuntes.'};
let _pv = 0;
function pintaVivo() { if (_pv || step !== 3 || MODO !== 'prof') return; _pv = setTimeout(() => { _pv = 0; pintaCarriles(); }, 120); }
function pintaGrafo() {
  const r = S.run; $('btnPara').hidden = !RUN.on; $('btnPara').disabled = false; $('btnSigue').hidden = RUN.on || !r || r.est === 'fin';
  $('grafoVacio').hidden = !!r; $('grafoCaja').hidden = !r; if (!r) { $('grafoFin').innerHTML = ''; return; }
  pintaCarriles(); pintaFin();
}
function pintaCarriles() {
  const r = S.run, foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.nodo : null;
  const tk = gasto(), v = usd(r.tk, S.cfg.pr), act = r.nodos.filter(n => n.est === 'marcha').length;
  $('grafoEst').innerHTML = `${RUN.on ? `<span class="spin"></span> ${esc(t('{0} tareas a la vez', act))}` : esc(r.est === 'fin' ? t('Terminado') : t('Detenido'))}${S.esEjemplo ? ` · ${esc(t('ejemplo sin IA, coste cero'))}` : ` · ${nf(tk)} tokens${v !== null ? ' · ' + din(v) : ''}${S.cfg.tope ? ` · ${esc(t('tope {0}', nf(S.cfg.tope)))}` : ''}`}`;
  $('carriles').innerHTML = ETAPAS.map(([k, n, q, d]) => {
    const ns = r.nodos.filter(x => carril(x) === k && !(k === 'huecos' && x.id === 'huecos')), cod = q === 'Código';
    const es = ns.some(x => x.est === 'marcha') ? 'marcha' : ns.length && ns.every(x => ['ok', 'mal'].includes(x.est)) ? 'ok' : '';
    return `<li class="sg-c ${cod ? 'cod' : q === 'IA revisora' ? 'rev' : ''} ${es}"><div class="sg-ct"><b>${esc(t(n))}</b><span class="fa-chip">${esc(t(q))}</span></div><p>${esc(t(d))}</p><div class="sg-ns">${ns.map(x => { const e = estN(x); return `<button type="button" class="sg-n ${e}" data-nodo="${esc(x.id)}" aria-pressed="${RUN.sel === x.id}" aria-label="${esc(x.id)} · ${esc(t(EST_TXT[e]))}" title="${esc(x.id)}"></button>`; }).join('') || `<span class="sg-nada">${esc(RUN.on ? t('esperando') : t('no ha hecho falta'))}</span>`}</div></li>`;
  }).join('');
  if (foco) { const b = document.querySelector(`[data-nodo="${CSS.escape(foco)}"]`); if (b) b.focus({preventScroll: true}); }
  pintaNodo();
}
$('carriles').addEventListener('click', e => { const b = e.target.closest('[data-nodo]'); if (b) { RUN.sel = b.dataset.nodo; pintaCarriles(); } });
function pintaNodo() {
  const n = S.run.nodos.find(x => x.id === RUN.sel); if (!n) { $('nodoDet').innerHTML = `<p class="help">${esc(t('Pulsa un punto para ver qué hace esa tarea.'))}</p>`; return; }
  const f = S.frags.find(x => x.id === n.f), l = LENTE[n.id.slice(0, 3)], et = ETAPAS.find(x => x[0] === n.etapa);
  const it = l && S.items.find(i => n.id.slice(4).replace(/:2$/, '') === i.k), mot = it && it.ver.mot[n.id.slice(0, 3)] && (/:2$/.test(n.id) === !!it.rep) ? it.ver.mot[n.id.slice(0, 3)] : '';
  $('nodoDet').innerHTML = `<div class="sg-det"><b>${esc(t(et ? et[1] : n.etapa))}${l ? ' · ' + esc(t(l)) : ''}</b> <span class="fa-chip ${{ok: 'ok', mal: 'error', rev: 'aviso'}[estN(n)] || ''}">${esc(t(EST_TXT[estN(n)]))}</span>${n.etapa === 'enrutar' ? '' : f ? `<p>${esc(f.id)} · ${esc(f.t)}</p>` : ''}${(n.mal || []).map(m => `<p>⚠ ${esc(t(MAL_TXT[m] || m))}</p>`).join('')}${n.err ? `<p>⚠ ${esc(n.err)}</p>` : ''}${mot ? `<p class="muted">${esc(mot)}</p>` : ''}<p class="help">${n.memo ? esc(t('Reutilizado: ya estaba pagado.')) : n.tk ? nf(n.tk) + ' tokens' : ''}</p></div>`;
}
const PARO_TXT = {tu: 'Lo has detenido tú. Al continuar no se repite ni se paga lo que ya está hecho.', tope: 'Se ha alcanzado el tope de tokens. Súbelo en «Plan» si quieres continuar; lo hecho no se paga otra vez.', fallos: 'Tres llamadas seguidas han fallado, así que el grafo se ha parado para no insistir.'};
const nomRA = id => { const r = S.ra.find(x => x.id === id); return r ? `${r.id} · ${r.texto}` : id; };
function pintaFin() {
  const r = S.run, i = S.inf; if (RUN.on || !i) { $('grafoFin').innerHTML = RUN.on || !r.err ? '' : `<div class="aviso">${esc(r.err)}</div>`; return; }
  const ok = S.items.filter(x => x.estado === 'ok').length, du = S.items.filter(x => x.estado === 'dudosa').length, re = S.items.filter(x => x.estado === 'rechazada').length;
  const fr = k => S.frags.filter(f => i.rutas[f.id] === k);
  $('grafoFin').innerHTML = `${i.parcial ? `<div class="aviso">${esc(t(PARO_TXT[i.parcial] || i.parcial))}${i.parcial === 'fallos' && r.err ? ` <br>${esc(r.err)}` : ''}</div>` : ''}
    <div class="card"><h3>${ico('check')} ${esc(t('Lo que ha salido'))}</h3><div class="sg-cifras"><div><b>${ok}</b><span>${esc(t('superan la revisión'))}</span></div><div><b>${du}</b><span>${esc(t('sin revisar del todo'))}</span></div><div><b>${re + i.descartes.length}</b><span>${esc(t('rechazadas'))}</span></div><div><b>${i.dup}</b><span>${esc(t('repetidas'))}</span></div></div>
    ${i.huecos.length ? `<div class="aviso"><b>${esc(t('Tus apuntes no dan para cubrir:'))}</b><ul class="fa-ul">${i.huecos.map(h => `<li>${esc(nomRA(h.ra))} <small>(${esc(t('{0} de {1}', h.hay, S.cfg.min))})</small></li>`).join('')}</ul>${esc(t('Añade material sobre ellos y vuelve a lanzar el grafo: solo pagarás lo nuevo.'))}</div>` : `<div class="okbox">✓ ${esc(t('Todos los resultados de aprendizaje tienen micropíldoras.'))}</div>`}
    ${fr('descartar').length ? `<p class="help">${esc(t('Apartados por no ser contenido: {0}.', fr('descartar').map(f => f.t).join(' · ')))}</p>` : ''}${fr('sinra').length ? `<p class="help">${esc(t('Sin relación con los resultados de aprendizaje: {0}.', fr('sinra').map(f => f.t).join(' · ')))}</p>` : ''}
    <div class="actions"><button class="btn btn-primary" data-ir="4" type="button">${ico('right')}<span>${esc(t('Revisar las micropíldoras'))}</span></button></div></div>`;
}

/* ── 4 · revisión ── */
let VER = {f: 'pend', id: null, ed: false, errs: []};
const FILT = {pend: ['Por revisar', i => i.estado !== 'rechazada' && !i.apr && !i.des], apr: ['Aprobadas', i => i.apr], rec: ['Descartadas', i => !i.apr && (i.estado === 'rechazada' || i.des)]};
const enOrden = () => { const o = S.mods.flatMap(m => m.ids); return S.items.slice().sort((a, b) => (o.indexOf(a.id) + 1 || 999) - (o.indexOf(b.id) + 1 || 999)); };
function pintaRev() {
  if (!S.items.length) { $('revCab').innerHTML = ''; $('revCuerpo').innerHTML = `<div class="card"><p class="empty">${esc(t('Aún no hay micropíldoras. Lanza el grafo primero.'))}</p></div>`; return; }
  const ls = enOrden().filter(FILT[VER.f][1]); if (!ls.some(i => i.id === VER.id)) { VER.id = ls[0] ? ls[0].id : null; VER.ed = false; }
  $('revCab').innerHTML = `<div class="tabs sg-tabs" role="group" aria-label="${esc(t('Filtrar'))}">${Object.entries(FILT).map(([k, [n, f]]) => `<button type="button" data-filt="${k}" aria-pressed="${VER.f === k}">${esc(t(n))} · ${S.items.filter(f).length}</button>`).join('')}</div>${VER.f === 'pend' && ls.length > 1 ? `<div class="actions sg-lote"><button class="btn btn-ghost btn-sm" id="btnTodas" type="button">${ico('check')}<span>${esc(t('Aprobar todas ({0})', ls.length))}</span></button></div>` : ''}${VER.f === 'apr' && S.items.some(i => i.lote) ? `<div class="actions sg-lote"><button class="btn btn-ghost btn-sm" id="btnNoTodas" type="button">${ico('refresh')}<span>${esc(t('Deshacer la aprobación en bloque ({0})', S.items.filter(i => i.lote).length))}</span></button></div>` : ''}`;
  const it = S.items.find(i => i.id === VER.id);
  if (!it) { $('revCuerpo').innerHTML = `<div class="card">${VER.f === 'pend' ? `<div class="okbox">✓ ${esc(t('Has revisado todas las micropíldoras.'))}</div><div class="actions"><button class="btn btn-primary" data-ir="5" type="button">${esc(t('Ir a la entrega'))}</button></div>` : `<p class="empty">${esc(t('No hay ninguna aquí.'))}</p>`}</div>`; return; }
  const n = ls.indexOf(it), f = S.frags.find(x => x.id === it.f) || {t: '', x: ''}, md = S.mods.find(m => m.ids.includes(it.id));
  const lente = k => { const v = it.ver[k]; return `<li class="${v === true ? 'si' : v === false ? 'no' : 'nd'}"><b>${v === true ? '✓' : v === false ? '✗' : '?'} ${esc(t({cor: 'Corrección a ciegas', cla: 'Redacción', ali: 'Alineación'}[k]))}</b><span>${esc(v === null ? t('No ha contestado.') : it.ver.mot[k] || '')}</span></li>`; };
  $('revCuerpo').innerHTML = `<div class="card sg-rev"><div class="sg-rn"><button class="btn btn-ghost btn-sm" data-mv="-1" type="button" ${n ? '' : 'disabled'} aria-label="${esc(t('Anterior'))}">${ico('left')}</button><span>${n + 1} / ${ls.length}${md ? ' · ' + esc(md.t) : ''}</span><button class="btn btn-ghost btn-sm" data-mv="1" type="button" ${n < ls.length - 1 ? '' : 'disabled'} aria-label="${esc(t('Siguiente'))}">${ico('right')}</button></div>
    ${VER.ed ? formEd(it) : `<h3 class="sg-h">${fm(it.t)}</h3><p class="muted sg-ra">${esc(nomRA(it.ra))}</p>
    <p class="sg-p">${fm(it.p)}</p><ol class="sg-ops">${it.o.map((o, i) => `<li class="${i === it.c ? 'bien' : ''}"><b>${i === it.c ? '✓ ' : ''}${fm(o)}</b><span>${fm(it.fb[i] || '')}</span></li>`).join('')}</ol>
    <p><b>${esc(t('Idea clave'))}.</b> ${fm(it.idea)}</p><p><b>${esc(t('Solución'))}.</b> ${fm(it.sol)}</p><p><b>${esc(t('Pistas'))}.</b></p><ol class="sg-pis">${it.pistas.map(p => `<li>${fm(p)}</li>`).join('')}</ol>
    <p class="sg-cita">✓ «${fm(it.cita)}» <small>${esc(t('cita comprobada en tus apuntes'))}</small></p>${citaIA(it) ? `<div class="aviso">${esc(t('Esta frase no la escribiste tú: la IA la leyó de una imagen o de un vídeo. Compárala con el original.'))}</div>` : ''}
    <details class="nu-tr"><summary>${esc(t('Lectura que verá el estudiante'))}: ${esc(f.t)}</summary><div class="sg-lec" id="revLec"></div></details>`}
    ${(it.avisos || []).map(a => `<div class="aviso">${esc(a[0] === 'cifras' ? t('Hay cifras que no están en el fragmento: {0}.', a[1]) : t('La opción correcta es bastante más larga que las otras y puede delatarse.'))}</div>`).join('')}
    <h4 class="sg-h4">${esc(t('Qué han dicho los revisores'))}${it.rep ? ` <span class="fa-chip">${esc(t('reparada una vez'))}</span>` : ''}${it.ed ? ` <span class="fa-chip aviso">${esc(t('la has editado después'))}</span>` : ''}</h4><ul class="sg-len">${['cor', 'cla', 'ali'].map(lente).join('')}</ul>
    ${VER.ed ? '' : `<div class="actions"><button class="btn btn-primary" id="btnApr" type="button">${ico('check')}<span>${esc(it.apr ? t('Quitar la aprobación') : t('Aprobar'))}</span></button><button class="btn btn-ghost" id="btnEd" type="button">${ico('pencil')}<span>${esc(t('Editar'))}</span></button>${it.apr || it.des || it.estado === 'rechazada' ? '' : `<button class="btn btn-ghost" id="btnDes" type="button">${ico('trash')}<span>${esc(t('Descartar'))}</span></button>`}</div>`}</div>`;
  const lec = $('revLec'); if (lec) imgCarga((f.im || []).map(x => x[1])).then(() => { lec.innerHTML = lectura(f, id => IMG[id] && {d: IMG[id], p: (S.imgs[id] || {}).tipo === 'pag'}); });
}
/* ¿la cita sale de algo que leyó la IA (figura, página escaneada, vídeo) y no del texto del profesor? */
function citaIA(it) { const f = S.frags.find(x => x.id === it.f); return !!f && (!!f.tr || (f.im || []).some(([, id]) => { const g = S.imgs[id]; return !!g && g.tx !== null && !g.mano && esFiel(g.tx, it.cita) && !esFiel(g.orig || '', it.cita); })); }
function formEd(it) {
  const c = (k, n, v, r = 2) => `<div class="field"><label for="ed_${k}">${esc(n)}</label><textarea id="ed_${k}" rows="${r}">${esc(v)}</textarea></div>`;
  return `${VER.errs.length ? `<div class="aviso">${VER.errs.map(x => esc(t(MAL_TXT[x]))).join('<br>')}</div>` : ''}${c('t', t('Título'), it.t, 1)}<div class="field"><label for="ed_ra">${esc(t('Resultado de aprendizaje'))}</label><select id="ed_ra">${raOn().map(r => `<option value="${r.id}" ${r.id === it.ra ? 'selected' : ''}>${esc(r.id + ' · ' + r.texto.slice(0, 80))}</option>`).join('')}</select></div>${c('p', t('Pregunta'), it.p)}
    ${it.o.map((o, i) => `<fieldset class="sg-eo"><legend><label class="fa-chk"><input type="radio" name="ed_c" value="${i}" ${i === it.c ? 'checked' : ''}> ${esc(t('Opción {0} · es la correcta', i + 1))}</label></legend>${c('o' + i, t('Texto'), o)}${c('f' + i, t('Comentario'), it.fb[i] || '')}</fieldset>`).join('')}
    ${c('idea', t('Idea clave'), it.idea)}${c('sol', t('Solución'), it.sol, 3)}${[0, 1, 2].map(i => c('h' + i, t('Pista {0}', i + 1), it.pistas[i] || '', 1)).join('')}${c('cita', t('Cita literal de tus apuntes'), it.cita)}
    <div class="actions"><button class="btn btn-primary" id="btnEdOk" type="button">${esc(t('Guardar los cambios'))}</button><button class="btn btn-ghost" id="btnEdNo" type="button">${esc(t('Cancelar'))}</button></div>`;
}
$('revCab').addEventListener('click', e => {
  const q = e.target.closest('#btnTodas, #btnNoTodas');
  if (q) {
    if (q.id === 'btnNoTodas') S.items.forEach(i => { if (i.lote) { i.apr = false; i.lote = false; } });
    else {
      const l = S.items.filter(FILT.pend[1]), d = l.filter(i => i.estado === 'dudosa' || (i.avisos || []).length || citaIA(i)).length;
      if (!confirm([t('Vas a aprobar {0} micropíldoras sin leerlas una a una.', l.length), d ? t('Con algún aviso: {0}.', d) : '', t('Podrás deshacerlo. ¿Continuar?')].filter(Boolean).join(' '))) return;
      l.forEach(i => { i.apr = true; i.lote = true; });
    }
    VER = {f: 'pend', id: null, ed: false, errs: []}; guarda(); return pintaRev();
  }
  const b = e.target.closest('[data-filt]'); if (b) { VER = {f: b.dataset.filt, id: null, ed: false, errs: []}; pintaRev(); } });
$('revCuerpo').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const it = S.items.find(i => i.id === VER.id), ls = enOrden().filter(FILT[VER.f][1]), n = ls.indexOf(it);
  const sig = () => { VER.id = (ls[n + 1] || ls[n - 1] || {}).id || null; };
  if (b.dataset.mv) { VER.id = ls[n + +b.dataset.mv].id; VER.ed = false; }
  else if (b.id === 'btnApr') { it.lote = false; if (it.apr) it.apr = false; else { it.apr = true; it.des = false; } sig(); }
  else if (b.id === 'btnDes') { it.des = true; sig(); }
  else if (b.id === 'btnEd') { VER.ed = true; VER.errs = []; }
  else if (b.id === 'btnEdNo') VER.ed = false;
  else if (b.id === 'btnEdOk') {
    const v = k => $('ed_' + k).value, f = S.frags.find(x => x.id === it.f), raw = {t: v('t'), ra: v('ra'), p: v('p'), idea: v('idea'), sol: v('sol'), cita: v('cita'), c: +document.querySelector('input[name=ed_c]:checked').value, o: [0, 1, 2].map(i => v('o' + i)), fb: [0, 1, 2].map(i => v('f' + i)), pistas: [0, 1, 2].map(i => v('h' + i))};
    const r = contrato(raw, f, raOn().map(x => x.id)); VER.errs = r.errs;
    if (r.errs.length) { const tmp = {...it, ...r.it, o: raw.o, fb: raw.fb}; $('revCuerpo').querySelector('.sg-rev').innerHTML = formEd(tmp); return window.scrollTo({top: 0}); }
    Object.assign(it, r.it, {avisos: r.avisos, ed: true, p0: it.p0 || it.p}); VER.ed = false;
  } else return;
  guarda(); pintaRev(); if (!VER.ed && b.id !== 'btnEdNo') window.scrollTo({top: 0, behavior: 'instant'});
});

/* ── 5 · entrega ── */
function pintaEntrega() {
  const ap = aprob(), sin = raOn().filter(r => !ap.some(i => i.ra === r.id)), pend = S.items.filter(FILT.pend[1]).length, o = S.asig.orcid.trim();
  const lo = ap.filter(i => i.lote).length, sl = Object.values(S.imgs).filter(sinLeer).length;
  const L = [[ap.length > 0, t('{0} micropíldoras aprobadas por ti', ap.length)], ...(lo ? [[false, t('{0} aprobadas en bloque, sin leerlas una a una', lo)]] : []), ...(sl ? [[false, t('{0} imágenes o páginas de los apuntes sin leer', sl)]] : []), [pend === 0, pend ? t('{0} sin revisar: no se incluirán', pend) : t('No queda ninguna por revisar')], [!sin.length, sin.length ? t('Sin micropíldoras: {0}', sin.map(r => r.id).join(', ')) : t('Todos los resultados de aprendizaje están cubiertos')], [!!S.asig.prof.trim(), S.asig.prof.trim() ? t('Autoría: {0}', S.asig.prof) : t('Falta tu nombre en «Asignatura»')], [!o || orcidOK(o), !o ? t('Sin ORCID (es opcional)') : orcidOK(o) ? 'ORCID ' + orcidN(o) : t('El ORCID no es válido')]];
  $('entLista').innerHTML = L.map(([b, x]) => `<li>${b ? '✓' : '⚠'} ${esc(x)}</li>`).join('');
  $('chkDer').checked = S.derechos; const no = !ap.length || !S.derechos; ['btnHtml', 'btnZip'].forEach(id => { $(id).disabled = no; }); $('btnPrueba').disabled = !ap.length;
}
$('chkDer').onchange = e => { S.derechos = e.target.checked; guarda(); pintaEntrega(); };
const cursoFinal = async () => { const c = curso(S), ids = Object.values(c.frags).flatMap(f => (f.im || []).map(x => x[1])).filter(id => S.imgs[id]); await imgCarga(ids); c.imgs = Object.fromEntries(ids.filter(id => IMG[id]).map(id => [id, {d: IMG[id], p: S.imgs[id].tipo === 'pag' ? 1 : 0}])); c.id = fnv(JSON.stringify([c.asig.nombre, c.asig.prof, c.asig.univ])); if (S.esEjemplo) c.ej = LANG in EJ ? S.asig.idioma : 'es'; return c; };
/* la app del estudiante es esta misma página con el curso dentro: sin clave, sin borradores y sin lo que no se aprobó */
async function paginaEst() {
  const c = await cursoFinal(), json = JSON.stringify(c).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'), A = '<scr' + 'ipt>', tit = `${c.asig.nombre} · SocratIA`;
  let h = SRC.replace(/<title[^>]*>[\s\S]*?<\/title>/, () => `<title>${esc(tit)}</title>`).replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(c.asig.nombre)}">`);
  if (c.asig.prof) h = h.replace(/<meta name="author" content="([^"]*)">/, (m, a) => `<meta name="author" content="${esc(c.asig.prof)}"><meta name="generator" content="SocratIA (${a})">`);
  const i = h.indexOf(A); return h.slice(0, i) + `<scr` + `ipt type="application/json" id="CURSO_EMB">${json}</scr` + `ipt>\n` + h.slice(i) + (/<\/html>\s*$/.test(h) ? '' : '</body></html>');
}
const nomF = () => slug(S.asig.nombre).replace(/_/g, '-');
$('btnHtml').onclick = async () => { dl('index.html', await paginaEst(), 'text/html;charset=utf-8'); toast(t('App descargada')); };
const q2 = s => JSON.stringify(String(s));
$('btnZip').onclick = async () => {
  const a = S.asig, hoy = new Date().toISOString().slice(0, 10), pt = a.prof.trim().split(/\s+/), nom = pt.length > 2 ? pt.slice(0, -2).join(' ') : pt[0] || '', ape = pt.length > 2 ? pt.slice(-2).join(' ') : pt[1] || '';
  const cff = ['cff-version: 1.2.0', 'message: "Si usas esta app, cítala así."', 'type: software', `title: ${q2(a.nombre)}`, 'version: 1.0.0', `date-released: ${hoy}`, 'authors:', `  - family-names: ${q2(ape || nom)}`, `    given-names: ${q2(nom)}`, ...(orcidOK(a.orcid) ? [`    orcid: "https://orcid.org/${orcidN(a.orcid)}"`] : []), ...(a.univ ? [`    affiliation: ${q2(a.univ)}`] : []), ''].join('\n');
  const rd = `# ${a.nombre}\n\n${[a.titulacion, a.univ].filter(Boolean).join(' · ')}\n\n${t('{0} micropíldoras con lectura, pregunta, pistas y tutor socrático. Las preguntas las propuso una IA a partir de los apuntes, y las aprobó {1}.', aprob().length, a.prof)}\n\n${t('Las lecturas y las preguntas funcionan sin clave. Para hablar con el tutor, cada estudiante usa su propia clave de OpenAI, Google Gemini o Anthropic Claude, que se guarda solo en su navegador.')}\n\n## ${t('Resultados de aprendizaje')}\n\n${(await cursoFinal()).ra.map(r => `- ${r.id}. ${r.texto}`).join('\n')}\n\n## ${t('Autoría')}\n\n${a.prof}${orcidOK(a.orcid) ? ` · https://orcid.org/${orcidN(a.orcid)}` : ''}\n\n${t('Hecha con SocratIA, de Fernando Borrás Rocher (Universidad Miguel Hernández de Elche), licencia MIT. Los apuntes y las preguntas pertenecen a su autor o autora.')}\n`;
  dl(`${nomF()}.zip`, await zipDe({'index.html': await paginaEst(), 'README.md': rd, 'CITATION.cff': cff}));
};
$('btnGuarda').onclick = async () => { const {memo, ...r} = S, ids = Object.keys(S.imgs); await imgCarga(ids); const datos = Object.fromEntries(ids.filter(id => IMG[id]).map(id => [id, IMG[id]])); dl(`${nomF()}-socratia.json`, JSON.stringify({formato: 'socratia-proyecto/1', S: r, datos}), 'application/json'); };
$('fProy').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()); if (j.formato !== 'socratia-proyecto/1' || !Array.isArray(j.S?.items) || !Array.isArray(j.S?.frags)) throw 0; await corta(); for (const [id, d] of Object.entries(j.datos || {})) if (/^\w+$/.test(id) && /^data:image\/(jpeg|png|webp|gif);base64,[\w+\/=]+$/.test(d)) await imgPut(id, d); S = {...VACIO(), ...j.S, memo: {}}; await guardaYa(); toast(t('Asignatura cargada')); go(S.items.length ? 4 : 1); } catch { toast(t('Ese fichero no es una asignatura de SocratIA')); } };
$('btnNueva').onclick = async () => { if (!confirm(t('Se borrará de este navegador la asignatura actual. ¿Continuar?'))) return; await corta(); imgLimpia(Object.keys(S.imgs)); S = VACIO(); await guardaYa(); go(1); };
$('btnPrueba').onclick = async () => RUN.on || LEE.on ? toast(t('Espera a que termine el trabajo en marcha')) : entraEst(await cursoFinal(), true);
/* con el ejemplo en pantalla, cambiar de idioma carga el ejemplo en ese idioma */
window.addEventListener('langchange', () => { if (MODO === 'prof' && S.esEjemplo && !RUN.on && S.asig.idioma !== LANG && EJ[LANG]) { const habia = !!S.items.length, st = step; cargaEjemplo(); if (habia && st >= 3) lanza(); } });
