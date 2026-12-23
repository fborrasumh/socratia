/* ══ SocratIA · app del estudiante (la misma página, con el curso incrustado en #CURSO_EMB, o la vista previa del profesor).
      Ciclo: predecir → leer → comprobar (lo corrige el código) → pensar con el tutor → explicar con sus palabras → repaso a los 1, 3, 7 y 21 días. ══ */
const ESTU = {
  steps: ['Inicio', 'Itinerario', 'Micropíldora', 'Mi progreso'],
  nav: [['Empezar', 'Lecturas de 1 a 3 minutos, a tu ritmo.'], ['Abrir la micropíldora', 'Sigue donde lo dejaste o elige otra.'], ['Ver mi progreso', 'Predice, lee, responde y piensa con el tutor.'], ['Volver al inicio', 'Tu progreso se guarda solo en este navegador.']]
};
let C = null, PREVIA = false, S_PROF = null, REP = null;
const CO = () => C.mods.flatMap(m => m.ids), deC = id => C.items.find(i => i.id === id), frC = it => C.frags[it.f];
const pr = id => S.prog[id] || (S.prog[id] = {});
const lista1 = () => CO().find(id => (S.prog[id] || {}).ok !== true);
const KEYP = () => MODO === 'est' ? (PREVIA ? 'previa_' : 'alu_') + C.id : 'main';

function ponModo(m) {
  MODO = m; const d = m === 'est' ? ESTU : PROF; STEPS = d.steps; NAV = d.nav;
  RENDER = m === 'est' ? {0: pintaE0, 1: pintaItin, 2: pintaMicro, 3: pintaProg} : {0: pintaInicio, 1: pintaAsig, 2: pintaPlan, 3: pintaGrafo, 4: pintaRev, 5: pintaEntrega};
  $$('.screen').forEach(s => { s.dataset.step = (m === 'est' ? s.dataset.e : s.dataset.p) ?? '99'; });
  document.body.classList.toggle('est', m === 'est'); $('btnHelp').hidden = m === 'est'; $('previa').hidden = !(m === 'est' && PREVIA);
}
async function entraEst(curso, previa) {
  if (previa) { await guardaYa(); S_PROF = S; }
  C = curso; PREVIA = previa; ponModo('est'); S = {prog: {}, cur: null, ...(previa ? {} : await cargaEstado() || {})}; if (previa) go(0);
}
$('btnSalir').onclick = () => { clearTimeout(_g); S = S_PROF; C = null; PREVIA = false; REP = null; ponModo('prof'); go(5); };

/* ── portada ── */
function pintaE0() {
  const a = C.asig, n = CO().length, h = CO().filter(id => (S.prog[id] || {}).ok === true).length;
  $('e0').innerHTML = `<p class="eyebrow">${esc([a.titulacion, a.univ].filter(Boolean).join(' · '))}</p><h1>${esc(a.nombre)}</h1><p class="lede">${esc(t('{0} micropíldoras: lee un fragmento, responde y piensa con un tutor que pregunta en lugar de contestar.', n))}</p>
    <div class="actions"><button class="btn btn-primary btn-big" data-ir="${h ? 1 : 2}" type="button">${ico('play')}<span>${esc(h ? t('Seguir') : t('Empezar'))}</span></button><button class="btn btn-ghost btn-big" data-ir="1" type="button">${ico('grid')}<span>${esc(t('Ver el itinerario'))}</span></button></div>${h ? `<p class="fa-inicio">${esc(t('Llevas {0} de {1}.', h, n))}</p>` : ''}
    ${a.prof ? `<div class="fa-autores"><span class="fa-autores-cap">${esc(t('Asignatura de'))}</span><div class="fa-autor"><span class="fa-av" style="--c:#0E7C6B">${esc(a.prof.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase())}</span><div><b>${esc(a.prof)}</b><small>${esc(a.univ)}</small>${orcidOK(a.orcid) ? `<a class="fa-orcid" href="https://orcid.org/${orcidN(a.orcid)}" target="_blank" rel="noopener">ORCID ${orcidN(a.orcid)}</a>` : ''}</div></div></div>` : ''}`;
  $('e0ra').innerHTML = C.ra.map(r => `<li>${esc(r.texto)}</li>`).join('');
}

/* ── itinerario ── */
const TXT_E = {ok: 'superada', mal: 'para repasar', '': 'sin empezar'};
const estE = id => { const p = S.prog[id] || {}; return p.ok === true ? 'ok' : p.ok === false ? 'mal' : ''; };
function pintaItin() {
  pintaRep(); let n = 0;
  $('itin').innerHTML = C.mods.map(m => `<div class="card"><h3 class="sg-h">${esc(m.t)}</h3><ul class="sg-it">${m.ids.map(id => { const i = deC(id), e = estE(id); n++; return `<li><button type="button" data-abre="${id}" class="${e}"><span class="sg-num" aria-hidden="true">${e === 'ok' ? '✓' : e === 'mal' ? '!' : n}</span><span><b>${fm(i.t)}</b><small>${esc(t(TXT_E[e]))}</small></span></button></li>`; }).join('')}</ul></div>`).join('');
}
function pintaRep() {
  const box = $('repaso'), pend = CO().filter(id => tocaRepaso(S.prog[id], Date.now())).slice(0, 5);
  if (REP && REP.i < REP.l.length) { const i = deC(REP.l[REP.i]); box.hidden = false; box.innerHTML = `<h3>${esc(t('Repaso de hoy'))} <span class="fa-chip">${REP.i + 1}/${REP.l.length}</span></h3>${preg(i, 'rep')}<div class="actions"><button class="btn btn-primary btn-sm" id="btnRepOk" type="button">${esc(REP.fb ? t('Siguiente') : t('Comprobar'))}</button></div><div aria-live="polite">${REP.fb || ''}</div>`; return; }
  REP = null; box.hidden = !pend.length; box.innerHTML = pend.length ? `<h3>${esc(t('Repaso de hoy'))}</h3><p>${esc(t('{0} preguntas que acertaste hace días vuelven para fijarlas.', pend.length))}</p><div class="actions"><button class="btn btn-primary btn-sm" id="btnRep" type="button">${esc(t('Repasar ahora'))}</button></div>` : '';
  box.dataset.l = pend.join(',');
}
$('repaso').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'btnRep') { REP = {l: $('repaso').dataset.l.split(','), i: 0}; return pintaRep(); }
  if (REP.fb) { REP.fb = ''; REP.i++; if (REP.i >= REP.l.length) { REP = null; toast(t('Repaso terminado')); } return pintaItin(); }
  const s = document.querySelector('input[name=rep]:checked'); if (!s) return toast(t('Elige una respuesta'));
  const i = deC(REP.l[REP.i]), p = pr(i.id), bien = +s.value === i.c; p.ts = Date.now(); if (bien) p.rv = (p.rv || 0) + 1; else { p.ok = false; p.rv = 0; }
  REP.fb = `<div class="${bien ? 'okbox' : 'aviso'}">${bien ? '✓ ' + esc(t('Correcto. Volverá más adelante.')) : '✗ ' + esc(t('No era esa. Vuelve a tu itinerario para repasarla.'))}<br>${fm(i.fb[+s.value])}</div>`; guarda(); pintaRep(); document.querySelectorAll('input[name=rep]')[+s.value].checked = true;
});
document.addEventListener('click', e => { const b = e.target.closest('[data-abre]'); if (b && MODO === 'est') { S.cur = b.dataset.abre; guarda(); go(2); } });

/* la lectura: párrafos, fórmulas, figuras en su sitio y, si salió de una página escaneada o con dibujos, el original a un toque */
function lectura(f, img) {
  const nb = f.url && f.tm === undefined, u = nb ? f.url : f.url ? f.url + (/youtu\.?be/.test(f.url) ? (f.url.includes('?') ? '&' : '?') + `t=${f.tm}s` : `#t=${f.tm}`) : '';
  const fig = k => (f.im || []).filter(x => x[0] === k).map(([, id]) => { const g = img(id); return !g ? '' : g.p ? `<details class="nu-tr"><summary>${esc(t('Ver la página original'))}</summary><img src="${g.d}" alt="${esc(t('Página original de los apuntes; su texto está en la lectura'))}"></details>` : `<figure><img src="${g.d}" alt="${esc(t('Figura de los apuntes'))}"></figure>`; }).join('');
  return (u ? `<p><a class="btn btn-ghost btn-sm" href="${esc(u)}" target="_blank" rel="noopener">${ico('play')}<span>${esc(nb ? t('Abrir el cuaderno') : t('Ver el vídeo desde {0}', mmss(f.tm)))}</span></a></p>` : '') + fig(0) + f.x.split('\n\n').map((p, k) => (/^```/.test(p) ? fm(p) : `<p>${fm(p)}</p>`) + fig(k + 1)).join('');
}

/* ── micropíldora ── */
const CONF = {s: 'Seguro', d: 'Con dudas', a: 'Lo adivino'};
const preg = (i, nom, val, bloq) => `<fieldset class="nu-q"><legend>${fm(i.p)}</legend>${i.o.map((o, j) => `<label class="nu-op"><input type="radio" name="${nom}" value="${j}" ${val === j ? 'checked' : ''} ${bloq ? 'disabled' : ''}> <span>${fm(o)}</span></label>`).join('')}</fieldset>`;
const ejChat = i => PREVIA && S_PROF && S_PROF.esEjemplo && i.f === 'F2' ? ejDe(C.asig.idioma).chat.map(([r, x]) => ({r, x})) : null;
function pintaMicro() {
  if (!deC(S.cur)) S.cur = lista1() || CO()[0];
  const i = deC(S.cur), g = pr(i.id), f = frC(i), o = CO(), k = o.indexOf(i.id), md = C.mods.find(m => m.ids.includes(i.id)), fase1 = g.pred === undefined && !g.salta && g.ok === undefined, ch = g.chat || ejChat(i) || [];
  $('mpRuta').textContent = `${md.t} · ${k + 1} / ${o.length}`; $('mpTit').innerHTML = fm(i.t);
  $('mp').innerHTML = `${fase1 ? `<div class="card"><h3>${ico('bulb')} ${esc(t('1 · Antes de leer: ¿qué crees?'))}</h3>${preg(i, 'pred')}<div class="actions"><button class="btn btn-primary" id="btnPred" type="button">${esc(t('Guardar mi predicción y leer'))}</button><button class="btn btn-ghost" id="btnSalta" type="button">${esc(t('Prefiero leer primero'))}</button></div><p class="help">${esc(t('Aún no se corrige. Intentar responder antes de leer ayuda a recordar después, aunque falles.'))}</p></div>` : `
    <div class="card"><h3>${ico('book')} ${esc(t('2 · Lee'))} <span class="fa-chip">${esc(t('{0} min', Math.max(1, Math.round(wc(f.x) / 180))))}</span></h3><div class="sg-lec">${lectura(f, id => (C.imgs || {})[id])}</div></div>
    <div class="card"><h3>${ico('check')} ${esc(t('3 · Comprueba lo que has entendido'))}</h3>${preg(i, 'resp', g.resp, g.ok === true)}
      ${g.ok === true ? '' : `<div class="nu-conf" role="group" aria-label="${esc(t('¿Cómo de seguro estás?'))}"><span>${esc(t('¿Cómo de seguro estás?'))}</span>${Object.entries(CONF).map(([q, v]) => `<button type="button" class="nu-cb" data-conf="${q}" aria-pressed="${g.conf === q}">${esc(t(v))}</button>`).join('')}</div><div class="actions"><button class="btn btn-primary" id="btnResp" type="button">${esc(t('Comprobar'))}</button>${(g.pi || 0) < i.pistas.length ? `<button class="btn btn-ghost" id="btnPista" type="button">${ico('bulb')}<span>${esc(t('Dame una pista ({0} de {1})', (g.pi || 0) + 1, i.pistas.length))}</span></button>` : ''}</div>`}
      ${g.pi ? `<ol class="sg-pis">${i.pistas.slice(0, g.pi).map(p => `<li>${fm(p)}</li>`).join('')}</ol>` : ''}<div id="respFb" aria-live="polite">${fbE(i, g)}</div></div>
    <div class="card nu-tutor"><h3>${ico('chat')} ${esc(t('4 · Piensa con el tutor'))}</h3><p class="help">${esc(ejChat(i) && !g.chat ? t('Conversación de ejemplo, escrita de antemano. Con una clave, el tutor responde a lo que escribas.') : getKey() ? t('Te hace una pregunta cada vez. No te dará la solución.') : t('Necesita tu clave de IA (botón «IA»). Sin ella puedes usar las pistas y todo lo demás.'))}</p>
      <div class="nu-chat" id="chat" aria-live="polite">${ch.filter(m => m.r !== 'h').map(msgE).join('')}</div><div class="nu-in"><textarea id="chatIn" rows="2" aria-label="${esc(t('Tu mensaje al tutor'))}" placeholder="${esc(ch.length ? t('Responde al tutor…') : t('Escribe tu duda, o deja que empiece él…'))}"></textarea><button class="btn btn-primary btn-sm" id="btnChat" type="button">${esc(ch.length ? t('Enviar') : t('Empezar'))}</button></div></div>
    <div class="card"><h3>${ico('pencil')} ${esc(t('5 · Explícalo con tus palabras'))}</h3><div class="field"><label for="expl">${esc(t('En dos o tres frases, como si se lo contaras a alguien de clase.'))}</label><textarea id="expl" rows="3">${esc(g.expl || '')}</textarea></div>${g.ok === true && g.expl && wc(g.expl) >= 8 ? `<details class="nu-tr"><summary>${esc(t('Comparar con la solución'))}</summary><p>${fm(i.sol)}</p></details>` : `<p class="help">${esc(t('Cuando aciertes la pregunta y lo hayas explicado, podrás compararlo con la solución.'))}</p>`}</div>`}
    <div class="nu-nav"><button class="btn btn-ghost" data-abre="${o[k - 1] || ''}" type="button" ${k ? '' : 'disabled'}>${ico('left')}<span>${esc(t('Anterior'))}</span></button><button class="btn btn-primary" data-abre="${o[k + 1] || ''}" type="button" ${k < o.length - 1 ? '' : 'disabled'}><span>${esc(t('Siguiente'))}</span>${ico('right')}</button></div>`;
  const b = $('chat'); if (b) b.scrollTop = b.scrollHeight;
}
const fbE = (i, g) => g.ok === undefined ? '' : `<div class="${g.ok ? 'okbox' : 'aviso'}"><p>${g.ok ? '✓' : '✗'} ${fm(i.fb[g.resp])}</p>${g.ok ? `<p><b>${esc(t('Idea clave'))}.</b> ${fm(i.idea)}</p>${g.pred !== undefined ? `<p>${esc(g.pred === i.c ? t('Tu predicción ya era correcta.') : t('Has corregido tu predicción después de leer: así se aprende.'))}</p>` : ''}` : `<p>${esc(t('Vuelve a la lectura, pide una pista o háblalo con el tutor, y prueba otra vez.'))}</p>`}</div>`;
const msgE = m => `<div class="nu-msg ${m.r === 'u' ? 'yo' : 'tu'}"><b>${esc(m.r === 'u' ? t('Tú') : t('Tutor'))}</b><p>${fm(m.x)}</p>${m.nv && m.nv.length ? `<small class="nu-nv">⚠ ${esc(t('Esta cita no aparece en la lectura: {0}', m.nv.map(q => '«' + q + '»').join(' ')))}</small>` : ''}${m.q ? `<small class="nu-nv">${esc(t('Se ha quitado una frase que podía dar la respuesta.'))}</small>` : ''}</div>`;
$('mp').addEventListener('input', e => { if (e.target.id === 'expl') { pr(S.cur).expl = e.target.value; guarda(); } });
$('mp').addEventListener('change', e => { if (e.target.id === 'expl' && pr(S.cur).ok === true) { const y = scrollY; pintaMicro(); window.scrollTo({top: y, behavior: 'instant'}); } if (e.target.name === 'resp') pr(S.cur).sel = +e.target.value; });
$('mp').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const i = deC(S.cur), g = pr(i.id), y = scrollY, repinta = () => { const s = g.sel; pintaMicro(); if (s !== undefined && g.ok !== true) { const x = document.querySelectorAll('input[name=resp]')[s]; if (x) x.checked = true; } window.scrollTo({top: y, behavior: 'instant'}); };
  if (b.dataset.conf) { g.conf = b.dataset.conf; guarda(); $$('.nu-cb').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (b.id === 'btnPred') { const s = document.querySelector('input[name=pred]:checked'); if (!s) return toast(t('Elige una respuesta')); g.pred = +s.value; guarda(); pintaMicro(); window.scrollTo({top: 0, behavior: 'instant'}); }
  else if (b.id === 'btnSalta') { g.salta = true; guarda(); pintaMicro(); window.scrollTo({top: 0, behavior: 'instant'}); }
  else if (b.id === 'btnPista') { g.pi = (g.pi || 0) + 1; guarda(); repinta(); }
  else if (b.id === 'btnResp') {
    const s = document.querySelector('input[name=resp]:checked'); if (!s) return toast(t('Elige una respuesta')); if (!g.conf) return toast(t('Di cómo de seguro estás antes de comprobar'));
    g.resp = +s.value; g.n = (g.n || 0) + 1; g.ok = g.resp === i.c; if (g.ok1 === undefined) { g.ok1 = g.ok; g.conf1 = g.conf; } g.ts = Date.now(); if (g.ok) g.rv = 0; guarda(); repinta();
  }
  else if (b.id === 'btnChat') await turno(i);
});

/* ── tutor socrático: antes de acertar no recibe la solución, y el código filtra lo que se le escape ── */
const SYS_TUTOR = (i, g) => `Eres el tutor socrático de la asignatura «${C.asig.nombre}»${C.asig.titulacion ? ` (${C.asig.titulacion})` : ''}. Tu objetivo es que el estudiante piense y llegue por sí mismo a la idea.
Reglas:
1. UNA sola pregunta por mensaje, máximo 60 palabras.
2. No digas cuál es la opción correcta ni la descartes por él. Si te pide la respuesta, da una pista un poco más concreta que la anterior.
3. Apóyate SOLO en la lectura. Si te preguntan algo que no está en ella, dilo y vuelve a la lectura.
4. Un error es información: pregunta qué razonamiento le ha llevado hasta ahí.
5. Si citas la lectura, copia las palabras exactas entre comillas «».
6. No escribas textos por él.
${g.ok === true ? `Ya ha acertado. Comprueba que lo entiende de verdad: pídele que lo aplique a un caso nuevo o que lo explique. Solución validada por el profesorado: ${i.sol}` : 'Todavía no ha acertado la pregunta.'}
Pistas validadas por el profesorado, de menos a más concreta: ${i.pistas.join(' | ')}
${INSTR_IDIOMA()} Tu mensaje es texto normal, no JSON; las fórmulas, en LaTeX entre signos $…$.

RESULTADO DE APRENDIZAJE: ${(C.ra.find(r => r.id === i.ra) || {}).texto || ''}
PREGUNTA QUE TIENE DELANTE: ${i.p}
${i.o.map(o => '- ' + o).join('\n')}

LECTURA:
${frC(i).x}`;
let pensando = false;
async function turno(i) {
  if (pensando) return; const g = pr(i.id), x = $('chatIn').value.trim(); if (!pideClave()) return;
  if ((g.chat || []).length && !x) return toast(t('Escribe tu respuesta al tutor'));
  const {t: lim, n} = scrub(x), user = lim || 'Empieza tú: hazme una primera pregunta sobre la idea central de la lectura.', sys = SYS_TUTOR(i, g);
  if (!(await pideEnvio(sys + '\n\n' + user, n))) return;
  pensando = true; g.chat = g.chat || []; g.chat.push({r: x ? 'u' : 'h', x: user}); const yo = S.cur;
  $('chat').innerHTML = g.chat.filter(m => m.r !== 'h').map(msgE).join('') + `<p class="help"><span class="spin"></span> ${esc(t('El tutor está pensando…'))}</p>`; $('chatIn').value = ''; $('btnChat').disabled = true;
  try {
    let tx = String(await llm([{role: 'system', content: sys}, ...g.chat.slice(-12).map(m => ({role: m.r === 'a' ? 'assistant' : 'user', content: m.x}))], {max: getProv() === 'anthropic' ? 600 : 2500})).trim(), q = 0;
    if (g.ok !== true) { const r = sinSoplo(tx, i); tx = r.tx; q = r.quitadas; }
    if (!tx) tx = i.pistas[Math.min(g.chat.filter(m => m.r === 'a').length, i.pistas.length - 1)];
    g.chat.push({r: 'a', x: tx, q, nv: [...tx.matchAll(/«([^»]{12,})»/g)].map(m => m[1]).filter(c => !esFiel(frC(i).x, c))}); await guardaYa();
  } catch (e) { g.chat.pop(); toast(e.message, 8000); }
  finally { pensando = false; if (MODO === 'est' && step === 2 && S.cur === yo) { const y = scrollY; pintaMicro(); window.scrollTo({top: y, behavior: 'instant'}); if (x && !g.chat.some(m => m.x === user)) $('chatIn').value = x; } }
}

/* ── progreso ── */
function pintaProg() {
  const o = CO(), ok = o.filter(id => estE(id) === 'ok').length, r1 = o.map(id => S.prog[id]).filter(p => p && p.ok1 !== undefined);
  const cal = Object.entries(CONF).map(([k, v]) => { const l = r1.filter(p => p.conf1 === k); return [v, l.length, l.filter(p => p.ok1).length]; });
  const sobra = cal[0][1] - cal[0][2];
  $('prog').innerHTML = `<div class="card"><h3>${esc(t('Por resultado de aprendizaje'))}</h3><p>${esc(t('Has superado {0} de {1} micropíldoras.', ok, o.length))}</p><ul class="sg-bar">${C.ra.map(r => { const l = o.filter(id => deC(id).ra === r.id), h = l.filter(id => estE(id) === 'ok').length; return `<li><span>${esc(r.texto)}</span><span class="sg-b"><i style="width:${100 * h / l.length}%"></i></span><b>${h}/${l.length}</b></li>`; }).join('')}</ul></div>
    <div class="card"><h3>${esc(t('¿Sabes cuándo sabes?'))}</h3>${r1.length ? `<div class="table-wrap"><table><thead><tr><th>${esc(t('Decías que estabas'))}</th><th>${esc(t('Respuestas'))}</th><th>${esc(t('Aciertos a la primera'))}</th></tr></thead><tbody>${cal.map(([v, n, h]) => `<tr><td>${esc(t(v))}</td><td>${n}</td><td>${h}</td></tr>`).join('')}</tbody></table></div>${sobra ? `<p class="help">${esc(t('Has fallado {0} en las que decías estar seguro: son las que más conviene repasar.', sobra))}</p>` : ''}` : `<p class="empty">${esc(t('Responde alguna pregunta para verlo.'))}</p>`}</div>
    <div class="card"><h3>${esc(t('Llevarte tu trabajo'))}</h3><p class="help">${esc(t('Un Word con tus explicaciones y tus resultados. No contiene tus conversaciones con el tutor.'))}</p><div class="actions"><button class="btn btn-word" id="btnWord" type="button">${ico('doc')}<span>${esc(t('Descargar Word'))}</span></button></div></div>`;
}
$('prog').addEventListener('click', async e => { if (!e.target.closest('#btnWord')) return;
  const mdx = C.mods.map(m => `## ${m.t}\n` + m.ids.map(id => { const i = deC(id), p = S.prog[id] || {}; return `### ${i.t}\n${t('Estado')}: ${t(TXT_E[estE(id)])}${p.n ? ` · ${t('intentos: {0}', p.n)}` : ''}${p.pi ? ` · ${t('pistas: {0}', p.pi)}` : ''}\n${p.expl ? `\n${t('Mi explicación')}: ${p.expl}\n` : ''}`; }).join('\n')).join('\n\n');
  dl(`${slug(C.asig.nombre)}.docx`, await wordDeMarkdown(mdx, {titulo: C.asig.nombre, subtitulo: new Date().toLocaleDateString(locale()), pie: t('Registro de aprendizaje generado en el navegador. No es una calificación.')})); });
