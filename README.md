# SocratIA

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25547250.svg)](https://doi.org/10.5281/zenodo.25547250)

Convierte los apuntes de una asignatura universitaria en micropíldoras con tutor socrático. Aplicación web de un solo fichero, para profesorado de cualquier universidad.

**Usar la app:** https://fborrasumh.github.io/socratia/

**Idiomas:** español (por defecto), inglés y portugués; selector en la barra superior (o `?lang=en` / `?lang=pt` en la URL).

## Qué hace

1. **Asignatura.** Se suben la guía docente y los apuntes: Word, PDF, PowerPoint, cuadernos Jupyter, texto, fotos, subtítulos (SRT, VTT), audio o vídeo. La IA extrae los resultados de aprendizaje y el código comprueba que cada uno aparece en la guía.
2. **Plan.** Estimación de llamadas, tokens y coste antes de gastar nada, con tope de tokens. Se elige un modelo para escribir y otro para revisar.
3. **Grafo.** Se ve trabajar en directo y se puede detener y continuar sin pagar dos veces lo hecho.
4. **Revisión.** El profesorado lee, edita, aprueba o descarta cada micropíldora. Se pueden aprobar todas de una vez; la app lo avisa, lo deja anotado en la entrega y permite deshacerlo.
5. **Entrega.** Un `index.html` para el estudiante con solo lo aprobado, o un ZIP con README y `CITATION.cff` para publicarlo.

El **estudiante** predice, lee el fragmento de los apuntes, responde (corrige el código), pide pistas, piensa con un tutor que pregunta y lo explica con sus palabras. Las preguntas acertadas vuelven a los 1, 3, 7 y 21 días. Todo funciona sin clave y sin conexión, salvo el tutor.

## Imágenes, fórmulas y vídeos

- **Ecuaciones de Word y PowerPoint:** las convierte el código a LaTeX, sin IA. Se muestran como MathML.
- **Figuras, fórmulas dibujadas, fotos y páginas escaneadas:** el código las detecta; con permiso expreso, una IA con visión las transcribe. El profesorado corrige el texto junto a la imagen. En las páginas de PDF, el código compara la transcripción con el texto que trae el fichero y avisa si coincide menos del 70 % de las palabras.
- **Cuadernos Jupyter (.ipynb):** celdas de texto con sus fórmulas, código y salidas guardadas, incluidos los gráficos. No se ejecuta nada. Se omiten errores y avisos, y las salidas largas se recortan a 25 líneas. Las claves de API que aparezcan se tapan. Con un enlace (Colab), el estudiante abre el cuaderno.
- **Audio y vídeo:** se transcriben con OpenAI o Gemini (Claude no transcribe), en tramos de 3 minutos. Con un enlace al vídeo, el estudiante lo abre en ese momento.
- **En la app del estudiante** se ven las figuras en su sitio y la página original de los PDF leídos así.
- Si la cita de una pregunta sale de algo que leyó la IA, la revisión lo avisa: la comprobación literal es entonces contra la transcripción, no contra el original.

## El grafo

```
trocear ─┬─ enrutar ─ generar ─ verificar (3 a la vez) ─ reparar ─┬─ unir ─ huecos ⟲ ─ ordenar
         └─ cada fragmento avanza solo, sin esperar a los demás ──┘
```

| Nodo | Quién | Qué garantiza |
|---|---|---|
| Trocear | código | Lecturas de hasta 420 palabras, con correos, teléfonos y DNI enmascarados |
| Enrutar | IA económica | Asocia fragmentos y resultados de aprendizaje; aparta lo que no es contenido |
| Generar | IA económica | Contrato JSON que valida el código: cita literal, tres opciones distintas, pistas que no soplan |
| Verificar | IA revisora | Tres llamadas independientes. La primera contesta **sin saber la opción marcada** y el código compara: tiene veto. Las otras miran la redacción y la alineación |
| Reparar | IA económica | Un intento con los motivos del rechazo, y nueva revisión |
| Unir | código | Quita preguntas repetidas y cuenta la cobertura. Es la única barrera |
| Huecos | IA económica | Vuelve a los apuntes para los resultados sin cubrir. Termina siempre: sin candidatos, dos rondas sin novedades o tres rondas |
| Ordenar | IA revisora | Propone módulos; si falta o sobra alguna micropíldora, el código usa el orden de los apuntes |

Un nodo que falla no detiene a los demás. Tres fallos seguidos detienen el grafo.

## Cómo se usa la IA

Con la propia clave de OpenAI, Google Gemini o Anthropic Claude, guardada solo en el navegador. No hace falta servidor. El profesorado paga la creación; cada estudiante, su tutor.

## Privacidad

La guía, los apuntes, las micropíldoras y el progreso se guardan en el navegador (IndexedDB). Hacia el proveedor salen la guía, los apuntes y lo que se escribe al tutor, con correos, teléfonos y documentos de identidad enmascarados, y antes del primer envío de cada sesión se muestra una muestra. **Los nombres de personas no se detectan, y en imágenes y audio no se enmascara nada.** La página del estudiante contiene los fragmentos de apuntes usados: solo debe hacerse con material que se pueda compartir.

## Límites

- Los tres revisores son IA y pueden equivocarse a la vez, sobre todo si usan el mismo modelo que escribe. Por eso la aprobación es humana, y conviene leerlas una a una.
- La cita literal prueba que la frase está en los apuntes, no que la pregunta sea buena ni que los apuntes sean correctos.
- La lectura de imágenes puede equivocarse, sobre todo en subíndices, signos y letra manuscrita: hay que comprobarla.
- No se abren imágenes EMF o WMF (ecuaciones antiguas de Word): hay que guardar el documento como PDF. Máximo, 60 páginas con imágenes por PDF. De un vídeo solo se usa el audio, no lo que se ve. No se pueden leer enlaces de YouTube: hay que subir el vídeo o sus subtítulos.
- La detección de páginas con fórmulas en un PDF usa las fuentes y los símbolos; alguna puede escaparse.
- La respuesta correcta está dentro del fichero del estudiante: sirve para aprender, no para examinar.
- El filtro del tutor quita frases que dicen la respuesta de forma directa; no puede detectar todas las insinuaciones.
- Probado con IA simulada de los tres proveedores; **no** con claves reales ni con estudiantes. No hay datos sobre su efecto en el aprendizaje.

## Base científica

Bastani et al. (2025), *PNAS*, doi:10.1073/pnas.2422633122 · Kestin et al. (2025), *Scientific Reports*, doi:10.1038/s41598-025-97652-6 · Kulik y Fletcher (2016), *Review of Educational Research*, doi:10.3102/0034654315581420. Son estudios de otros cursos y poblaciones: SocratIA aplica sus principios y no promete los mismos resultados.

El ciclo de aprendizaje procede de [AprendIA](https://campusia-hub.github.io/aprendia/). La organización en grafo parte de las ideas de «Graph Engineering with Claude» (Codez, @0xCodez), llevadas al navegador con código propio.

## Desarrollo

`python3 build.py` monta `index.html` a partir de `src/` y `forja/`. Pruebas: `node tests/grafo_test.js`, `node tests/i18n_test.js` , `NODE_MODULES=… python3 tests/app_test.py` y `tests/material_test.py`.

## Autoría

Fernando Borrás Rocher (Universidad Miguel Hernández de Elche), ORCID [0000-0002-5519-4573](https://orcid.org/0000-0002-5519-4573).

## Cómo citar

Borrás Rocher, F. (2026). *SocratIA* (v1.2.0) [Software]. https://doi.org/10.5281/zenodo.25547250

## Licencia

MIT. Véase [LICENSE](LICENSE).
