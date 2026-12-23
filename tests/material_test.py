"""Lectura de material con ficheros de verdad (Word con ecuaciones, PowerPoint, PDF de LaTeX, escaneado, foto, SRT, audio) e IA simulada."""
import asyncio, json, re, sys, os, pathlib, subprocess, wave, struct, math
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from forja_test import Harness
import docx, pptx
from docx.oxml import parse_xml
from PIL import Image, ImageDraw
R = pathlib.Path(__file__).resolve().parent.parent; T = pathlib.Path('/tmp/socratia_m'); T.mkdir(exist_ok=True); CAP = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
N = [0, 0]
def ok(b, m):
    N[0] += 1
    if not b: N[1] += 1; print('  ✗', m)
M = 'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"'
def r(t): return f'<m:r><m:t>{t}</m:t></m:r>'
OM = f'<m:oMath {M}>{r("SE")}{r("=")}<m:f><m:num>{r("s")}</m:num><m:den><m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>{r("n")}</m:e></m:rad></m:den></m:f></m:oMath>'
ON = f'<m:oMath {M}><m:nary><m:naryPr><m:chr m:val="∑"/></m:naryPr><m:sub>{r("i=1")}</m:sub><m:sup>{r("n")}</m:sup><m:e><m:sSub><m:e>{r("x")}</m:e><m:sub>{r("i")}</m:sub></m:sSub></m:e></m:nary></m:oMath>'
PAR = 'El error estándar indica cuánto varía la media entre muestras del mismo tamaño y se calcula con la desviación típica y la raíz del tamaño de la muestra, como se ve en la figura de esta sección de los apuntes de la asignatura.'
def foto(p, w=700, h=400, c='#1F6FB2'):
    i = Image.new('RGB', (w, h), 'white'); d = ImageDraw.Draw(i); d.rectangle([w*.2, h*.3, w*.35, h*.9], fill=c); d.rectangle([w*.5, h*.6, w*.65, h*.9], fill=c); i.save(p)
def crea():
    foto(T/'fig.png'); foto(T/'logo.png', 60, 40); foto(T/'fig2.png', 500, 300, '#E4572E')
    d = docx.Document(); d.add_heading('Error estándar', 1); d.add_paragraph(PAR); p = d.add_paragraph('La fórmula es '); p._p.append(parse_xml(OM)); p.add_run(' para una media.'); p = d.add_paragraph('Y la suma es '); p._p.append(parse_xml(ON)); d.add_picture(str(T/'logo.png')); d.add_picture(str(T/'fig.png')); d.add_paragraph(PAR); d.add_heading('Otra parte', 1); d.add_paragraph(PAR + ' ' + PAR); d.save(T/'a.docx')
    s = pptx.Presentation()
    for i in range(4):
        x = s.slides.add_slide(s.slide_layouts[1]); x.shapes.title.text = f'Idea {i}'; x.placeholders[1].text = PAR; x.shapes.add_picture(str(T/'fig2.png'), 0, 0)   # repetida: decoración
        if i == 2: x.shapes.add_picture(str(T/'fig.png'), 0, 0)
    s.save(T/'b.pptx')
    (T/'c.tex').write_text(r'''\documentclass{article}\usepackage[utf8]{inputenc}\begin{document}Esta primera pagina solo tiene texto corriente sobre la media y las muestras, sin nada que haya que mirar en una imagen ni en un dibujo de ningun tipo.\newpage Esta segunda pagina explica la varianza con su formula y varias palabras mas para comparar luego la transcripcion obtenida contra el fichero original. \[ \sigma^2 = \frac{\sum (x_i-\bar x)^2}{n} \]\end{document}''')
    subprocess.run(['pdflatex', '-interaction=batchmode', '-output-directory', str(T), str(T/'c.tex')], capture_output=True)
    Image.open(T/'fig.png').save(T/'esc.pdf'); (T/'d.srt').write_text('\n\n'.join(f'{i+1}\n00:{i//6:02d}:{i%6*10:02d},000 --> 00:{i//6:02d}:{i%6*10+9:02d},000\nEn este momento {i} hablamos de la media y de cómo cambia entre muestras distintas.' for i in range(40)))
    w = wave.open(str(T/'v.wav'), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000); w.writeframes(b''.join(struct.pack('<h', int(3000*math.sin(k/9))) for k in range(8000*200))); w.close()
def cuaderno():
    import base64; b = base64.b64encode((T/'fig.png').read_bytes()).decode(); md = lambda s, **k: {'cell_type': 'markdown', 'metadata': {}, 'source': s.splitlines(True), **k}
    co = lambda s, *o: {'cell_type': 'code', 'metadata': {}, 'execution_count': 1, 'source': s.splitlines(True), 'outputs': list(o)}
    nb = {'nbformat': 4, 'nbformat_minor': 5, 'metadata': {'kernelspec': {'language': 'python', 'name': 'python3'}}, 'cells': [
        md('# Media y error estándar\nCalculamos la **media** de una muestra con [numpy](https://numpy.org) y vemos cuánto cambia al repetir el muestreo muchas veces en la misma población.\n\n$$\nSE = \\frac{s}{\\sqrt{n}}\n$$\n\n![f](attachment:f.png)\n![red](https://example.org/a.png)', attachments={'f.png': {'image/png': b}}),
        co('!pip install numpy\nimport numpy as np\nclave = "sk-proj-abcdefghijklmnopqrstuvwxyz123456"\n\n# Media de cada muestra\ndef media(x):\n    if len(x) == 0:\n        return None\n    return x.sum() / len(x)  # <b>ojo</b> $a$ y $b$\nmedia(np.array([1, 2, 3]))', {'output_type': 'stream', 'name': 'stderr', 'text': ['AVISO molesto']}, {'output_type': 'execute_result', 'data': {'text/plain': ['2.0'], 'text/html': ['<b>2</b>']}, 'metadata': {}}, {'output_type': 'display_data', 'data': {'image/png': b, 'text/plain': ['<Figure size 640x480>']}, 'metadata': {}}),
        md('## Interpretación\nCon más datos, el error estándar baja porque el denominador crece. ' + PAR), co('for i in range(60):\n    print(i)', {'output_type': 'stream', 'name': 'stdout', 'text': [f'{i}\n' for i in range(60)]})]}
    (T/'n.ipynb').write_text(json.dumps(nb)); (T/'malo.ipynb').write_text('{"a":1}')
VE = []
FALLO = [0]
async def reply(prov, system, user, info):
    if info['imgs']:
        VE.append((prov, info['model'], user)); await asyncio.sleep(.02)
        if FALLO[0]: return ('err', 400, '{"error":{"message":"this model does not support image input"}}')
        if 'Transcribe esta página' in user: return ('t', 'Esta segunda pagina explica la varianza con su formula y varias palabras mas para comparar luego la transcripcion obtenida contra el fichero original.\n\n$\\sigma^2 = \\frac{\\sum (x_i-\\bar x)^2}{n}$\n\nEscribe a ana@uni.es' if len(VE) % 2 else 'Texto que no tiene nada que ver ' * 5)
        return ('t', 'Figura: diagrama de dos barras azules de distinta altura, la primera el doble de alta que la segunda, sin rótulos en los ejes.')
    if 'Clasifica cada' in user: return ('j', {'f': [{'id': i, 'tipo': 'concepto', 'ra': ['RA1']} for i in re.findall(r'^\[(F\d+)\]', user, re.M)]})
    if 'Prepara una micropíldora' in user:
        f = user.split('FRAGMENTO:\n')[-1]; k = re.search(r'Figura: [^.]*', f); q = k.group(0) if k else ' '.join(f.split()[:12]); n = len(VE) + len(f)
        return ('t', json.dumps({'t': 'Con $\\sigma^2$', 'idea': 'Idea', 'ra': 'RA1', 'p': f'Pregunta {n} alfa{n} beta{n} gamma{n}?', 'o': ['Vale $x^2$', 'Vale $x_2$', 'Vale $\\frac{1}{x}$'], 'c': 0, 'fb': ['a', 'b', 'c'], 'pistas': ['p1', 'p2'], 'sol': 'Sale 5 $ y 10 $ y $\\sqrt{n}$', 'cita': q}).replace('\\\\frac', '\\frac'))   # \frac mal escapado, como hacen los modelos
    if 'Nadie te dice' in user: return ('j', {'respuesta': int(re.search(r'^(\d)\) Vale \$x\^2', user, re.M).group(1)), 'unica': True, 'motivo': ''})
    if 'Organiza' in user: return ('j', {'modulos': [{'t': 'Todo', 'ids': re.findall(r'^(M\d+) ·', user, re.M)}]})
    return ('j', {'pasa': True, 'motivo': ''})
async def sube(h, f, n=1):
    a = await h.page.evaluate('S.apuntes.length'); await h.page.set_input_files('#fApu', str(T/f)); await h.esp(f'S.apuntes.length==={a+n}')
async def lee(h, sel='[data-lee]'):
    await h.page.click(sel); await h.page.wait_for_selector('#mEnvio.on'); ok('no se pueden enmascarar' in await h.page.inner_text('#envioInfo'), 'aviso de imágenes'); await h.page.check('#envioOk'); await h.page.click('#envioSi'); await h.esp('!LEE.on'); await h.page.wait_for_timeout(200)
async def main():
    crea(); cuaderno()
    async with Harness(R/'index.html', reply, init_scripts=["localStorage.setItem('ia_openai_key','sk-test-clave-larga-12345')"]) as h:
        p = h.page; audios = []
        async def tr(x): audios.append(len(x.request.post_data_buffer or b'')); await x.fulfill(status=200, content_type='application/json', body=json.dumps({'text': f'Tramo {len(audios)}. ' + 'En clase hablamos de la media y de las muestras. ' * 12}))
        await h.ctx.route('**/v1/audio/transcriptions', tr)
        await p.evaluate("go(1);S.asig.nombre='E';S.asig.prof='Ana Gil';S.ra=[{id:'RA1',texto:'Interpretar el error estándar',on:true}];S.cfg.min=1")
        print('· Word'); await sube(h, 'a.docx'); x = await p.evaluate('S.apuntes[0].texto')
        ok('$SE=\\frac{s}{\\sqrt{n}}$' in x, 'ecuación → LaTeX: ' + x[250:420]); ok('$∑_{i=1}^{n}{{x}_{i}}$' in x, 'sumatorio'); ok('## Error estándar' in x, 'títulos'); ok(x.count('⟦i:') == 1, 'figura sí, logotipo diminuto no'); ok(len(VE) == 0, 'sin permiso no sale nada')
        await p.evaluate("S.cfg.bueno='modelo-vision'"); await lee(h); ok(len(VE) == 1 and VE[0][1] == 'modelo-vision', 'lee con el modelo revisor'); ok(await p.evaluate("S.frags[0].x.includes('Figura: diagrama') && S.frags[0].im.length===1 && !S.frags.some(f=>/⟦/.test(f.x))"), 'descripción e imagen en el fragmento')
        if CAP: await p.wait_for_timeout(300); await p.screenshot(path=str(CAP/'1_material.png'), full_page=True)
        await p.fill('[data-tx]', 'Figura: dos barras azules corregidas por el profesor, una más alta que la otra en el dibujo.'); await p.wait_for_timeout(600); ok(await p.evaluate("S.frags[0].x.includes('corregidas por el profesor')"), 'la corrección llega al fragmento'); await p.evaluate("Object.values(S.imgs)[0].mano=false")
        print('· PowerPoint'); await sube(h, 'b.pptx'); ok(await p.evaluate("idsDe(S.apuntes[1]).length===1"), 'imagen repetida en todas = decoración')
        print('· PDF'); await sube(h, 'c.pdf'); ok(await p.evaluate("idsDe(S.apuntes[2]).length===1 && S.imgs[idsDe(S.apuntes[2])[0]].pg===2"), 'aparta solo la página con fórmula: ' + str(await p.evaluate("idsDe(S.apuntes[2]).map(i=>S.imgs[i].pg)"))); ok(await p.evaluate("S.frags.some(f=>f.x.includes('segunda pagina'))"), 'sin leerla, usa el texto del PDF')
        VE.clear(); i = await p.evaluate('S.apuntes[2].id'); await lee(h, f'[data-lee="{i}"]'); g = await p.evaluate("S.imgs[idsDe(S.apuntes[2])[0]]"); ok(g['par'] > .9, f"coincidencia {g['par']}"); ok(await p.evaluate("S.frags.some(f=>f.x.includes('sigma^2')) && !JSON.stringify(S.frags).includes('ana@uni.es')"), 'fórmula leída y correo enmascarado')
        await sube(h, 'c.pdf'); i = await p.evaluate('S.apuntes[3].id'); await lee(h, f'[data-lee="{i}"]'); ok('revísala con cuidado' in await p.inner_text('#apuLista'), 'una transcripción que no se parece se avisa'); await p.click(f'[data-quita="{i}"]')
        FALLO[0] = 1; await sube(h, 'esc.pdf'); await p.click('[data-lee]:last-of-type >> nth=-1'); await p.wait_for_selector('#mEnvio.on'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp('!LEE.on'); await p.wait_for_timeout(200); ok('no admite imágenes' in await p.inner_text('#toast'), 'modelo sin visión: ' + await p.inner_text('#toast')); FALLO[0] = 0
        print('· cuaderno Jupyter'); await sube(h, 'n.ipynb'); a = await p.evaluate('S.apuntes.at(-1)'); x = a['texto']
        ok('claves de API' in await p.inner_text('#toast'), 'avisa de la clave'); ok('sk-proj' not in x and '[CLAVE]' in x and not await p.evaluate("JSON.stringify(S).includes('sk-proj')"), 'clave tapada'); ok('    if len(x) == 0:\n        return None' in x and 'pip install' not in x, 'sangría intacta'); ok('AVISO' not in x and 'Figure size' not in x and '```text\n2.0\n```' in x, 'salidas'); ok('[…]' in x and '\n40\n' not in x, 'salida larga recortada'); ok('$$SE = \\frac{s}{\\sqrt{n}}$$' in x and '**' not in x and 'numpy.org' not in x, 'markdown limpio: ' + x[:300]); ok(x.count('⟦i:') == 2 and a['enlaces'] == 1, 'imagen adjunta, gráfico y enlace')
        fr = await p.evaluate("S.frags.filter(f=>f.doc==='n.ipynb')"); ok(len(fr) >= 2 and fr[0]['t'] == 'Media y error estándar' and all(f['x'].count('```') % 2 == 0 for f in fr), 'fragmentos: ' + str([(f['t'], f['w']) for f in fr])); await p.fill(f"#url_{a['id']}", 'https://colab.research.google.com/x'); await p.wait_for_timeout(500)
        await p.set_input_files('#fApu', str(T/'malo.ipynb')); await p.wait_for_timeout(300); ok('no es un cuaderno' in await p.inner_text('#toast'), 'cuaderno roto')
        print('· foto, subtítulos y audio'); await sube(h, 'fig.png'); ok(await p.evaluate("idsDe(S.apuntes.at(-1)).length===1"), 'foto'); await sube(h, 'd.srt'); ok(await p.evaluate("S.frags.filter(f=>f.tm!==undefined).length>=2"), 'momentos del vídeo'); i = await p.evaluate('S.apuntes.at(-1).id'); await p.fill(f'#url_{i}', 'https://youtu.be/abc?x=1'); await p.wait_for_timeout(500)
        await p.set_input_files('#fApu', str(T/'v.wav')); await p.wait_for_selector('#mEnvio.on'); ok('voces' in await p.inner_text('#envioInfo'), 'aviso de audio'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp('S.apuntes.at(-1).tr===true'); ok(len(audios) == 2, f'dos tramos de audio: {len(audios)}'); ok(await p.evaluate("S.frags.some(f=>f.tr&&f.tm===0)"), 'audio con su momento')
        print('· persistencia y grafo'); await p.evaluate('guardaYa()'); await p.reload(); await p.wait_for_timeout(600); await p.evaluate("ENVIO_OK=true;go(1)"); await p.wait_for_timeout(300); ok(await p.evaluate("[...document.querySelectorAll('#apuLista img')].every(i=>i.src.startsWith('data:'))"), 'imágenes recuperadas'); ok(await p.evaluate("!JSON.stringify(S).includes('data:image')"), 'el estado no carga con las imágenes')
        await p.evaluate("S.cfg.tope=0;S.cfg.topeAuto=false;go(3);lanza();0"); await h.esp('!RUN.on'); n = await p.evaluate("S.items.filter(i=>i.estado==='ok').length"); ok(n > 5, f'{n} micropíldoras, {await p.evaluate("JSON.stringify(S.inf.descartes.slice(0,2))")}')
        await p.evaluate('go(4)'); ok(await p.evaluate("document.querySelectorAll('#revCuerpo math').length>=4 && !!document.querySelector('#revCuerpo mfrac')"), 'fórmulas pintadas'); ok('5 $ y 10 $' in await p.inner_text('#revCuerpo'), 'dinero no es fórmula'); ok(await p.evaluate("S.items.some(citaIA)"), 'avisa de cita leída por la IA')
        print('· aprobar todas'); await p.click('#btnTodas'); ok(await p.evaluate("aprob().length>5 && aprob().every(i=>i.lote)"), 'aprobadas'); await p.evaluate('go(5)'); ok('en bloque' in await p.inner_text('#entLista'), 'consta en la entrega'); await p.evaluate("go(4)"); await p.click('[data-filt=apr]'); await p.click('#btnNoTodas'); ok(await p.evaluate("aprob().length===0"), 'se deshace'); await p.click('#btnApr'); await p.click('#btnTodas'); ok(await p.evaluate("aprob().filter(i=>!i.lote).length===1"), 'distingue las leídas'); await p.evaluate("go(5)"); await p.check('#chkDer'); await h.descarga('#btnHtml', T/'est.html'); await h.descarga('#btnGuarda', T/'t.json')
        await p.evaluate("imgLimpia(Object.keys(S.imgs));S=VACIO();0"); await p.set_input_files('#fProy', str(T/'t.json')); await h.esp('S.items.length>0'); ok(await p.evaluate("Object.keys(IMG).length>=4"), 'el trabajo descargado lleva las imágenes'); ok(await h.faltan_traducciones() == [], 'traducciones'); ok(h.errors == [], h.errors)
    print('· estudiante')
    async with Harness(T/'est.html', reply, viewport=(390, 800)) as h:
        p = h.page; v = {'fig': 0, 'pag': 0, 'url': 0, 'des': 0, 'cod': 0, 'nb': 0}
        for k in range(await p.evaluate('CO().length')):
            await p.evaluate(f"S.cur=CO()[{k}];pr(S.cur).salta=true;go(2)"); v['fig'] += await p.evaluate("document.querySelectorAll('#mp figure img').length"); v['pag'] += await p.evaluate("document.querySelectorAll('#mp .sg-lec details img').length"); v['url'] += await p.evaluate("document.querySelectorAll('#mp a[href*=\"youtu.be/abc?x=1&t=\"]').length"); v['des'] += await p.evaluate('document.documentElement.scrollWidth>innerWidth+1')
            v['cod'] += await p.evaluate("[...document.querySelectorAll('#mp pre.sg-cod')].filter(x=>x.textContent.includes('    if len(x) == 0:\\n        return None')&&!x.querySelector('math,b')).length"); v['nb'] += await p.evaluate("document.querySelectorAll('#mp a[href*=\"colab.research\"]').length")
            if CAP and await p.evaluate("!!document.querySelector('#mp pre')"): await p.wait_for_timeout(500); await p.screenshot(path=str(CAP/'e_codigo.png'), full_page=True)
            if CAP and k == 0: await p.wait_for_timeout(500); await p.screenshot(path=str(CAP/'e_lectura.png'), full_page=True)
        ok(v['fig'] >= 1 and v['pag'] >= 1 and v['url'] >= 2 and v['des'] == 0 and v['cod'] == 1 and v['nb'] >= 1, f'figuras, página original, vídeo y sin desbordes: {v}'); ok(h.errors == [], h.errors)
        q = await p.evaluate(r"""[String.raw`$\begin{pmatrix}a & b \\ c & d\end{pmatrix}$`,String.raw`$$\sum_{i=1}^{n} x_i$$`,String.raw`$\text{si } x<0 \inventado$`,'<img src=x onerror=1> $<b>^2$',String.raw`$\frac{1}{$`,'$x$ y $H_0$'].map(fm)"""); ok('mtable' in q[0] and 'munderover' in q[1] and '\\inventado' in q[2] and '<img' not in q[3] and '<b>' not in q[3] and q[5].count('<math') == 2, q)
        ok(await p.evaluate("(h=>{const d=document.createElement('div');d.innerHTML=h;return d.innerHTML.split('<mfrac>').length})(fm(String.raw`$\\frac{a}{b}$`))===2"), 'MathML bien formado')
    print(f'{N[0]-N[1]}/{N[0]} correctas'); sys.exit(1 if N[1] else 0)
asyncio.run(main())
