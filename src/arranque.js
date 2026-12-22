/* ── arranque: si la página lleva un curso dentro, es la app del estudiante ── */
(async () => {
  const emb = $('CURSO_EMB');
  if (emb) { await entraEst(JSON.parse(emb.textContent), false); if (!localStorage.getItem(APP + '_lang') && !/[?&]lang=/.test(location.search) && langsOn().includes(C.asig.idioma)) localStorage.setItem(APP + '_lang', C.asig.idioma); }
  else { ponModo('prof'); const p = await cargaEstado(); if (p) { S = {...S, ...p, cfg: {...S.cfg, ...p.cfg}}; if (S.run && S.run.est === 'marcha') { S.run.est = 'parcial'; S.run.nodos.forEach(n => { if (['marcha', 'cola'].includes(n.est)) n.est = 'pend'; }); } } }
  MASK = MODO === 'prof' ? S.apuntes.reduce((n, a) => n + scrub(compone(a.texto, S.imgs)).n, 0) : 0;
  const tit = () => { if (MODO === 'est') document.title = `${C.asig.nombre} · SocratIA`; }; iniciaUI(); window.addEventListener('langchange', tit); tit();
  if (!emb && !lleno()) S.asig.idioma = LANG;
  go(0);
})();
