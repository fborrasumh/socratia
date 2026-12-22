"""Prueba completa con IA simulada:  NODE_MODULES=/ruta/node_modules python3 tests/app_test.py [carpeta_de_capturas]"""
import asyncio, json, re, sys, pathlib, csv, io, zipfile, os
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from forja_test import Harness
R = pathlib.Path(__file__).resolve().parent.parent; IDX = R/'index.html'; CAP = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None; T = pathlib.Path('/tmp/socratia_t'); T.mkdir(exist_ok=True)
if CAP: CAP.mkdir(exist_ok=True)
N = [0, 0]
def ok(b, m):
    N[0] += 1
    if not b: N[1] += 1; print('  ✗', m)
def sec(s): print('·', s)
AXE = pathlib.Path(os.environ.get('NODE_MODULES', ''))/'axe-core'/'axe.min.js'
async def axe(p, n):
    if not AXE.exists(): return
    await p.wait_for_timeout(600); await p.evaluate(AXE.read_text())
    r = await p.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target+' '+(n.any[0]?n.any[0].message:'')).join(' | ')))")
    ok(not r, f'accesibilidad {n}: {r}')
async def cap(h, n, p=None):
    if CAP: await (p or h.page).screenshot(path=str(CAP/(n+'.png')), full_page=True)

# ── IA simulada que se equivoca a propósito ──
FALLA = {}; TUTOR = []
def frag(u): return u.split('FRAGMENTO:\n')[-1].strip()
def reply_de(modo=None):
    async def reply(prov, system, user, info):
        await asyncio.sleep(0.01)
        if FALLA.get('siempre'): return ('err', 401, '{"error":{"message":"bad key","code":"invalid_api_key"}}')
        if 'GUÍA DOCENTE:' in user:
            return ('j', {'asignatura': 'Botánica General', 'titulacion': 'Grado en Biología', 'universidad': 'Universidad Inventada', 'ra': [{'texto': 'Explicar la fotosíntesis y sus fases', 'cita': 'Explicar la fotosíntesis y sus fases'}, {'texto': 'Describir el transporte de savia en las plantas', 'cita': 'Describir el transporte de savia en las plantas'}, {'texto': 'Resultado inventado', 'cita': 'Dominar la genética molecular de los musgos'}]})
        if 'Clasifica cada fragmento' in user:
            ids = re.findall(r'^\[(F\d+)\]', user, re.M); return ('j', {'f': [{'id': i, 'tipo': 'concepto', 'ra': ['RA1' if n % 2 == 0 else 'RA2']} for n, i in enumerate(ids)]})
        if 'Prepara una micropíldora' in user:
            f = frag(user); w = f.split(); k = re.search(r'número (\d+)', f); k = k.group(1) if k else '0'; ra = re.search(r'"ra" debe ser uno de estos:\n(RA\d+)', user).group(1)
            if FALLA.pop('roto', 0): return ('t', '{"t": "cortado')
            cita = 'Esta frase no está en ninguna parte de los apuntes' if FALLA.pop('cita', 0) else ' '.join(w[:12])
            return ('j', {'t': f'Tema {k}', 'idea': f'Idea de la sección {k}', 'ra': ra, 'p': f'Pregunta {k} sobre planta{k}a hoja{k}b tallo{k}c raiz{k}d?', 'o': [f'Opción acertada {k}', f'Opción errónea {k}', f'Opción confusa {k}'], 'c': 0, 'fb': ['Bien', 'Mal', 'Tampoco'], 'pistas': ['Mira el principio', 'Mira el final'], 'sol': 'Porque lo dice el fragmento', 'cita': cita})
        if 'Nadie te dice' in user:
            i = int(re.search(r'^(\d)\) Opción acertada', user, re.M).group(1)); return ('j', {'respuesta': i, 'unica': True, 'motivo': 'Se deduce'})
        if '"pasa"' in user: return ('j', {'pasa': True, 'motivo': 'Bien'})
        if 'Organiza estas' in user: return ('j', {'modulos': [{'t': 'Todo', 'ids': re.findall(r'^(M\d+) ·', user, re.M)}]})
        if 'tutor socrático' in system: TUTOR.append((system, user)); return ('t', TUTOR_DICE[0])
        return ('t', '?')
    return reply
TUTOR_DICE = ['¿Qué parte de la lectura te hace pensar eso?']
def notas(n): return '\n\n'.join(f'## Sección número {i}\nLa sección número {i} explica la fotosíntesis y el transporte de savia en las plantas de la parcela {i}. ' + ' '.join(f'La planta {i} de la parcela tiene hojas y raíces que crecen con la luz del día {j}.' for j in range(6)) for i in range(1, n+1))
GUIA = 'Guía docente de Botánica General, Grado en Biología. Contacto: profe@uni.es, teléfono 612345678. Resultados de aprendizaje: Explicar la fotosíntesis y sus fases. Describir el transporte de savia en las plantas. Evaluación mediante examen final.'

async def ejemplo():
    async with Harness(IDX, reply_de()) as h:
        p = h.page
        for l in ['es', 'en', 'pt']:
            sec(f'ejemplo sin clave · {l}'); await h.idioma(l); await p.evaluate('go(0)'); await cap(h, f'0_portada_{l}'); await axe(p, 'portada '+l)
            await p.click('#btnEjemplo'); await p.wait_for_timeout(700)
            if l == 'es': await cap(h, '3_grafo_en_marcha')
            await h.esp("!RUN.on && S.run && S.run.est==='fin'"); await p.wait_for_timeout(200)
            ok(await p.evaluate("S.items.length===4 && S.items.every(i=>i.estado==='ok') && S.inf.huecos.length===1 && S.asig.idioma===LANG"), 'resultado del ejemplo '+l)
            await p.click('[data-nodo="gen:F2"]'); ok(await p.evaluate("$('nodoDet').textContent.includes(t(MAL_TXT.cita))"), 'explica la cita inventada'); await cap(h, f'3_grafo_{l}'); await axe(p, 'grafo '+l)
            await p.click('[data-nodo="cor:F4"]'); ok(await p.evaluate("$('nodoDet').textContent.includes(t(MAL_TXT.revisor))"), 'explica el rechazo')
            await p.click('#grafoFin [data-ir="4"]'); await cap(h, f'4_revision_{l}'); await axe(p, 'revisión '+l)
            await p.evaluate("go(5)"); ok(await p.evaluate("$('btnHtml').disabled && $('btnPrueba').disabled"), 'sin aprobar no hay entrega'); await p.evaluate("go(4)")
            for _ in range(4): await p.click('#btnApr')
            ok(await p.evaluate("aprob().length===4 && !!document.querySelector('#revCuerpo .okbox')"), 'cuatro aprobadas'); await p.evaluate('go(5)'); await axe(p, 'entrega '+l); await cap(h, f'5_entrega_{l}')
            await p.click('#btnPrueba'); await p.wait_for_timeout(300); ok(await p.evaluate("MODO==='est' && step===0"), 'vista previa'); await cap(h, f'e0_{l}'); await axe(p, 'e-portada '+l)
            await p.evaluate("S.cur=C.items.find(i=>i.f==='F2').id;go(2)"); await cap(h, f'e2_predice_{l}'); await axe(p, 'e-predice '+l); await p.click('input[name=pred] >> nth=0'); await p.click('#btnPred')
            ok(await p.evaluate("document.querySelectorAll('#chat .nu-msg').length===5"), 'conversación de ejemplo'); await cap(h, f'e2_{l}'); await axe(p, 'e-micro '+l)
            await p.evaluate('go(3)'); await axe(p, 'e-progreso '+l); await p.click('#btnSalir'); await p.wait_for_timeout(200); ok(await p.evaluate("MODO==='prof' && step===5 && aprob().length===4"), 'vuelve sin perder nada')
            ok(await h.faltan_traducciones() == [], 'traducciones prof')
        ok(h.seen == [], 'el ejemplo no llama a la IA'); ok(h.errors == [], h.errors); ok(await h.csp_bloquea(), 'CSP')
        for i in range(6): await p.evaluate(f'go({i})'); await axe(p, f'pantalla {i}')
        await p.evaluate('go(1)'); await cap(h, '1_asignatura'); await p.evaluate('go(2)'); await cap(h, '2_plan')

async def real():
    sec('asignatura propia con IA simulada'); FALLA.clear(); FALLA.update(cita=1, roto=1)
    async with Harness(IDX, reply_de(), init_scripts=["if(!localStorage.getItem('ia_openai_key'))localStorage.setItem('ia_openai_key','sk-test-clave-larga-12345')"]) as h:
        p = h.page; await p.click('#btnStart'); await p.click('#navNext'); ok(await p.evaluate('step===1'), 'no avanza sin datos')
        (T/'apuntes.md').write_text(notas(9) + '\n\nEscribe a ana.perez@uni.es si tienes dudas.'); await p.fill('#guiaTxt', GUIA); await p.click('#btnGuia'); await p.wait_for_selector('#mEnvio.on')
        mu = await p.inner_text('#envioTxt'); ok('profe@uni.es' not in mu and '612345678' not in mu, 'muestra enmascarada'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp('S.ra.length===3')
        ok(await p.evaluate("S.ra.map(r=>r.on).join()==='true,true,false'"), 'RA inventado queda desmarcado'); ok(await p.evaluate("S.asig.nombre==='Botánica General' && S.asig.univ===''"), 'universidad inventada no se rellena')
        ok('profe@uni.es' not in h.seen[-1]['user'], 'la guía viaja enmascarada')
        await p.set_input_files('#fApu', str(T/'apuntes.md')); await h.esp('S.frags.length>=9'); nf = await p.evaluate('S.frags.length')
        await p.fill('#aProf', 'Ana Pérez Gil'); await p.fill('#aOrc', '0000-0002-5519-4574'); ok('no es válido' in await p.inner_text('#orcEst'), 'ORCID malo'); await p.fill('#aOrc', '0000-0002-5519-4573'); ok('✓' in await p.inner_text('#orcEst'), 'ORCID bueno')
        await p.click('#navNext'); await p.wait_for_timeout(200); await p.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        for i, v in enumerate(['1', '2', '3', '4,5']): await p.fill(f'#p{i}', v)
        ok('Coste estimado' in await p.inner_text('#costeEst'), 'coste'); await cap(h, '2_plan_real'); await p.click('#btnLanza'); await h.esp("!RUN.on && S.run && S.run.est!=='marcha'")
        ok(await p.evaluate("S.run.est==='fin'"), 'termina: '+str(await p.evaluate('S.run.err')))
        n = await p.evaluate('S.items.length'); ok(n == nf, f'{n} micropíldoras de {nf} fragmentos'); ok(await p.evaluate("S.run.nodos.some(n=>(n.mal||[]).includes('cita'))"), 'cita inventada detectada y repetida')
        ok(all('ana.perez' not in x['user'] for x in h.seen), 'correo de los apuntes no sale'); ok(await p.evaluate("!JSON.stringify(S.frags).includes('ana.perez')"), 'ni llega al estudiante')
        ll = len(h.seen); sec('relanzar no paga dos veces'); await p.evaluate("S.items[0].apr=true; S.items[1].apr=true; S.run.est='parcial'; pintaGrafo()"); await p.click('#btnSigue'); await h.esp('!RUN.on'); ok(len(h.seen) == ll, f'llamadas nuevas: {len(h.seen)-ll}'); ok(await p.evaluate('aprob().length===2'), 'conserva lo aprobado')
        sec('persistencia'); await p.reload(); await p.wait_for_timeout(600); ok(await p.evaluate(f"S.items.length==={n} && aprob().length===2 && Object.keys(S.memo).length>0"), 'recargar conserva el trabajo')
        sec('editar'); await p.evaluate("go(4)"); await p.click('#btnEd'); await axe(p, 'edición'); await cap(h, '4_edicion'); await p.fill('#ed_cita', 'Una cita que no existe en los apuntes de nadie'); await p.click('#btnEdOk'); ok('cita no aparece' in await p.inner_text('#revCuerpo'), 'el código también comprueba al profesor')
        await p.evaluate("$('ed_cita').value=S.frags.find(f=>f.id===S.items.find(i=>i.id===VER.id).f).x.split(' ').slice(0,9).join(' ')"); await p.fill('#ed_p', '¿Pregunta </script><img src=x onerror=alert(1)> editada por mí?'); await p.click('#btnEdOk'); ok(await p.evaluate("S.items.some(i=>i.ed)"), 'edición guardada'); await p.click('#btnApr'); await p.click('#btnDes')
        ok(await p.evaluate("aprob().length===3 && S.items.filter(i=>i.des).length===1"), 'aprobar y descartar')
        sec('entrega'); await p.evaluate('go(5)'); ok(await p.evaluate("$('btnHtml').disabled"), 'exige la casilla de derechos'); await p.check('#chkDer')
        ok(await h.descarga('#btnHtml', T/'est.html') == 'index.html', 'nombre'); await h.descarga('#btnZip', T/'e.zip'); z = zipfile.ZipFile(T/'e.zip'); ok(sorted(z.namelist()) == ['CITATION.cff', 'README.md', 'index.html'], 'ZIP'); cff = z.read('CITATION.cff').decode(); ok('Pérez Gil' in cff and '0000-0002-5519-4573' in cff, cff)
        try:
            import yaml; ok(yaml.safe_load(cff)['authors'][0]['given-names'] == 'Ana', 'CFF válido')
        except ImportError: pass
        await h.descarga('#btnGuarda', T/'t.json'); tx = (T/'t.json').read_text() + (T/'est.html').read_text(); ok('sk-test' not in tx, 'sin claves en lo descargado')
        d = await p.evaluate("S.items.find(i=>i.des).p"); m = re.search(r'id="CURSO_EMB">(.*?)</script>', (T/'est.html').read_text(), re.S); cu = json.loads(m.group(1)); ok(len(cu['items']) == 3 and d not in m.group(1), 'solo lo aprobado'); ok('memo' not in cu, 'sin datos internos')
        await p.evaluate("S=VACIO(); guardaYa()"); await p.set_input_files('#fProy', str(T/'t.json')); await h.esp('S.items.length>0'); ok(await p.evaluate('aprob().length===3'), 'reabrir el trabajo')
        ok(h.errors == [], h.errors); await h.descarga('#btnGuarda', T/'t2.json') if await p.evaluate('step===5') else None

async def fallos():
    sec('clave mala, tope y detener'); FALLA.clear()
    async with Harness(IDX, reply_de(), init_scripts=["localStorage.setItem('ia_openai_key','sk-test-clave-larga-12345')"]) as h:
        p = h.page
        async def prep(): await p.evaluate("n=>{S=VACIO();S.asig.nombre='X';S.apuntes=[{id:'a',nombre:'a',texto:n}];S.ra=[{id:'RA1',texto:'Explicar la fotosíntesis',on:true},{id:'RA2',texto:'Describir la savia',on:true}];trocear();ENVIO_OK=true;go(2)}", notas(20))
        await prep(); FALLA['siempre'] = 1; await p.click('#btnLanza'); await h.esp("!RUN.on && S.run.est==='parcial'"); n = len(h.seen); ok(n <= 8, f'para tras los primeros fallos ({n} llamadas)'); ok('no reconoce tu clave' in await p.inner_text('#grafoFin'), 'mensaje claro'); await cap(h, '3_fallo')
        FALLA.clear(); await p.click('#btnSigue'); await h.esp("!RUN.on"); ok(await p.evaluate("S.run.est==='fin' && S.items.length===20"), 'continúa y termina: '+str(await p.evaluate('S.items.length')))
        await prep()
        h.uso = (700, 200); await p.evaluate("S.cfg.tope=20000;S.cfg.topeAuto=false"); await p.evaluate('go(3)'); await p.evaluate('lanza()'); await h.esp('!RUN.on'); g = await p.evaluate('gasto()')
        ok(await p.evaluate("S.inf.parcial==='tope'") and 20000 <= g <= 20000 + 4*900, f'tope respetado: {g}'); k = await p.evaluate('S.items.length'); ok(k > 0, 'lo hecho se conserva'); await cap(h, '3_tope')
        await p.evaluate("S.cfg.tope=0"); await p.click('#btnSigue'); await h.esp('!RUN.on'); ok(await p.evaluate("S.items.length===20 && S.run.est==='fin'"), 'sigue tras subir el tope'); ok(await p.evaluate("S.run.nodos.some(n=>n.memo)"), 'reutiliza lo pagado')
        await prep(); await p.evaluate("go(3);lanza();0"); await p.evaluate("$('btnPara').click()"); await h.esp('!RUN.on'); ok(await p.evaluate("S.inf.parcial==='tu'"), 'detener'); ok(h.errors == [], h.errors)
    sec('los tres proveedores')
    for pv, k in [('gemini', 'socratia_key_gemini'), ('anthropic', 'socratia_key_anthropic')]:
        async with Harness(IDX, reply_de(), init_scripts=[f"localStorage.setItem('socratia_prov','{pv}');localStorage.setItem('{k}','k-test-clave-larga-12345')"]) as h:
            p = h.page; h.uso = (700, 200); ops = await h.modelos(pv); ok(len(ops) >= 3, 'modelos '+pv); await p.keyboard.press('Escape')
            await p.evaluate("n=>{S.asig.nombre='X';S.apuntes=[{id:'a',nombre:'a',texto:n}];S.ra=[{id:'RA1',texto:'Explicar la fotosíntesis',on:true}];S.cfg.min=1;trocear();ENVIO_OK=true;go(2)}", notas(4)); v = await p.evaluate("[...$('selBue').options].map(o=>o.value).find(x=>x!==modEco())"); await p.select_option('#selBue', v); await p.click('#btnLanza'); await h.esp('!RUN.on && S.run'); ok(await p.evaluate("S.run.est==='fin' && S.items.length===2 && Object.values(S.inf.rutas).filter(x=>x==='sinra').length===2"), 'grafo con '+pv+str(await p.evaluate("[S.run.est,S.run.err,S.items.length,S.inf.rutas]")))   # dos fragmentos son del RA2, que no está marcado; ok(await p.evaluate("gasto()===900*S.run.nodos.filter(n=>n.tk).length && gasto()>0"), 'consumo real '+pv)
            ms = {x['model'] for x in h.seen if 'Nadie te dice' in x['user']}; me = {x['model'] for x in h.seen if 'Prepara una' in x['user']}; ok(ms == {v} and v not in me, f'modelos separados {ms} {me}')

async def estudiante():
    sec('app del estudiante descargada')
    async with Harness(T/'est.html', reply_de()) as h:
        p = h.page; ok(await p.evaluate("MODO==='est' && document.title.startsWith('Botánica General')"), 'arranca en modo estudiante'); ok(await p.evaluate("getComputedStyle(document.querySelector('.solo-p')).display==='none'"), 'pie')
        await p.click('#e0 [data-ir="2"]'); await p.click('input[name=pred] >> nth=1'); await p.click('#btnPred'); await h.ctx.set_offline(True)
        tot = await p.evaluate('CO().length')
        for k in range(tot):
            if k: await p.evaluate(f"S.cur=CO()[{k}];go(2)"); await p.click('#btnSalta')
            c = await p.evaluate('deC(S.cur).c'); 
            if k == 0:
                await p.click('#btnPista'); ok(await p.evaluate("document.querySelectorAll('.sg-pis li').length===1"), 'pista sin clave'); await p.click(f'input[name=resp] >> nth={(c+1)%3}'); await p.click('#btnResp'); ok(await p.evaluate("pr(S.cur).ok===undefined"), 'pide la confianza'); await p.click('[data-conf=s]'); await p.click('#btnResp'); ok(await p.evaluate("pr(S.cur).ok===false"), 'fallo'); ok(await p.evaluate("!$('respFb').textContent.includes(deC(S.cur).idea)"), 'un fallo no revela la idea')
            await p.click(f'input[name=resp] >> nth={c}'); await p.click('[data-conf=d]'); await p.click('#btnResp'); ok(await p.evaluate("pr(S.cur).ok===true"), 'acierto')
        await p.fill('#expl', 'La planta usa la luz para fabricar su alimento y lo reparte'); await p.locator('#expl').blur(); await p.wait_for_timeout(150); ok(await p.evaluate("!!document.querySelector('#mp details')"), 'solución tras explicar')
        await p.evaluate('go(3)'); await cap(h, 'e3_progreso'); await h.descarga('#btnWord', T/'e.docx'); import docx; ok('fabricar su alimento' in '\n'.join(x.text for x in docx.Document(T/'e.docx').paragraphs), 'Word'); await axe(p, 'progreso')
        ok(await p.evaluate(f"CO().filter(id=>estE(id)==='ok').length==={tot}"), 'todo superado sin red ni clave'); await h.ctx.set_offline(False)
        await p.evaluate("Object.values(S.prog).forEach(x=>x.ts-=2*864e5);guardaYa()"); await p.wait_for_timeout(200); await p.reload(); await p.wait_for_timeout(500); ok(await p.evaluate("Object.keys(S.prog).length>0"), 'progreso guardado'); await p.evaluate('go(1)'); await p.click('#btnRep'); c = await p.evaluate('deC(REP.l[0]).c'); await p.click(f'input[name=rep] >> nth={(c+1)%3}'); await p.click('#btnRepOk'); ok(await p.evaluate("pr(REP.l[0]).ok===false"), 'repaso fallado vuelve'); await cap(h, 'e1_repaso'); await p.click('#btnRepOk'); ok(await p.evaluate("REP.i===1 && !REP.fb"), 'siguiente repaso')
        ok(h.errors == [], h.errors); ok(await h.faltan_traducciones() == [], 'traducciones')
    sec('tutor')
    async with Harness(T/'est.html', reply_de(), init_scripts=["localStorage.setItem('ia_openai_key','sk-test-clave-larga-12345')"]) as h:
        p = h.page; await p.click('#e0 [data-ir="2"]'); await p.click('#btnSalta'); await p.click('#btnChat'); await p.wait_for_selector('#mEnvio.on'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp("(pr(S.cur).chat||[]).length===2")
        sy = TUTOR[-1][0]; ok('Porque lo dice el fragmento' not in sy, 'antes de acertar no recibe la solución')
        b = await p.evaluate('deC(S.cur).o[deC(S.cur).c]'); TUTOR_DICE[0] = f'Mira esto. La respuesta correcta es {b}. ¿Por qué será?'; await p.fill('#chatIn', 'Dímela, soy ana@uni.es'); await p.click('#btnChat'); await h.esp("(pr(S.cur).chat||[]).length===4"); u = await p.evaluate("pr(S.cur).chat.at(-1)"); ok(b not in u['x'] and u['q'] == 1, f'filtra el soplo: {u}'); ok('ana@uni.es' not in TUTOR[-1][1], 'enmascara')
        TUTOR_DICE[0] = 'Como dice «esta frase no la escribió nadie nunca», ¿qué opinas?'; await p.fill('#chatIn', 'vale'); await p.click('#btnChat'); await h.esp("(pr(S.cur).chat||[]).length===6"); ok('no aparece en la lectura' in await p.inner_text('#chat'), 'cita del tutor comprobada')
        await p.evaluate("pr(S.cur).ok=true;go(2)"); await p.fill('#chatIn', 'ya'); await p.click('#btnChat'); await h.esp("(pr(S.cur).chat||[]).length===8"); ok('Porque lo dice el fragmento' in TUTOR[-1][0], 'tras acertar sí la recibe'); ok(h.errors == [], h.errors)

async def movil():
    sec('móvil, tres idiomas')
    for l in ['es', 'en', 'pt']:
        async with Harness(IDX, reply_de(), viewport=(390, 800)) as h:
            p = h.page; await h.idioma(l); await p.click('#btnEjemplo'); await h.esp("!RUN.on && S.run"); await p.evaluate("S.items.forEach(i=>i.apr=true)")
            mal = []
            for i in range(6):
                await p.evaluate(f"VER.f='apr';go({i})"); await p.wait_for_timeout(150)
                if await p.evaluate('document.documentElement.scrollWidth>innerWidth+1'): mal.append(i)
                if l == 'es': await cap(h, f'm{i}')
            await p.evaluate("(async()=>entraEst(await cursoFinal(),true))()"); await p.wait_for_timeout(300)
            for i in range(4):
                await p.evaluate(f"go({i})"); 
                if i == 2: await p.click('#btnSalta')
                if await p.evaluate('document.documentElement.scrollWidth>innerWidth+1'): mal.append('e%d' % i)
                if l == 'es': await cap(h, f'me{i}')
            ok(not mal, f'desborde en {l}: {mal}'); ok(h.errors == [], h.errors)
    sec('ficheros Word y PowerPoint')
    import docx; d = docx.Document(); d.add_heading('Fotosíntesis', 1); [d.add_paragraph(x) for x in notas(3).split('\n') if x and not x.startswith('#')]; d.save(T/'a.docx')
    async with Harness(IDX, reply_de()) as h:
        await h.page.evaluate('go(1)'); await h.page.set_input_files('#fApu', str(T/'a.docx')); await h.esp('S.frags.length>0'); ok(await h.page.evaluate("S.frags[0].x.includes('fotosíntesis')"), 'Word'); ok(h.errors == [], h.errors)

async def main():
    for f in [ejemplo, real, fallos, estudiante, movil]:
        try: await f()
        except Exception as e: N[0] += 1; N[1] += 1; print('  ✗', f.__name__, type(e).__name__, str(e)[:500])
    print(f'{N[0]-N[1]}/{N[0]} correctas'); sys.exit(1 if N[1] else 0)
asyncio.run(main())
