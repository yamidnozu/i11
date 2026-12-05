# Rediseño UX · fase 1: flujo central de estudio

Rama `rediseno/ux-fase1`, 2026-12-05. Aplica parte de la especificación de rediseño UI/UX de i11. Esta fase cubre el recorrido principal: **Hoy → diagnóstico o tema → actividad → práctica → explicación → resultado → siguiente paso**. No se tocaron `src/adaptive`, `src/math`, `src/sims`, `src/lab`, pagos ni los flags de contenido.

## Qué cambió

| Área | Antes | Ahora |
|---|---|---|
| Pregunta en práctica | El primer clic enviaba la respuesta | Elegir solo selecciona; «Comprobar respuesta» registra una sola vez. Se puede cambiar antes de comprobar |
| Feedback | «¡Bien!» / «Todavía no»; en celular el texto se ocultaba | «Respuesta correcta» / «Revisemos esta respuesta», opción elegida, opción correcta y motivo, también en celular |
| Textos «Pendiente…» | Se mostraban como explicación | Se omiten y se remite al paso a paso |
| Diagnóstico | Mostraba ayudas y corrección; perdía el avance al salir | Sin ayudas ni corrección; cada respuesta se guarda al confirmar; se puede salir y retomar; revisión al final que no suma intentos |
| Hoy, primer uso | «Tu ruta al Saber 11» y tres tarjetas | «Prepárate para el Saber 11», «Conocer mi nivel» empieza el diagnóstico en un clic, «Explorar temas sin diagnóstico» |
| Hoy, recurrente | Lista de 3 acciones, botón «Continuar», cifras, accesos y nivel por área | Una acción concreta con su motivo, hasta dos alternativas y una línea de progreso |
| Tema | Laboratorio → lección → práctica; abrir el laboratorio contaba como hecho | Entiende (lección) → Explora (laboratorio) → Practica; marcas «Leída», «Visto», «Dominado» |
| Continuidad | El laboratorio llevaba al siguiente del catálogo | Desde un tema (`?u=`), el botón principal lleva al siguiente paso de ese tema y las migas muestran el tema |
| Lección dentro de un tema | Repetía el laboratorio incrustado | Si el tema tiene ese laboratorio como paso propio, no se repite |
| Sesión de práctica | Escuchaba `hoja:fin` sin soltarlo; resumen genérico | Suelta el evento en cada pregunta; «Siguiente pregunta» / «Ver resumen»; avisa si el banco se agotó; vuelve al tema |
| Simulacros | «Empezar de nuevo» era el botón principal | «Continuar donde iba» es el principal; reiniciar pide confirmación. Un intento entregado ya no figura «en curso» |
| Navegación | Iconos de mapa y paletas sueltos | Menú «Más» con Todo el contenido, Mapa y Colores (Escape cierra y devuelve el foco) |
| Celular | Paneles con desplazamiento interno y feedback recortado | Desplazamiento normal; barra de sesión fija arriba; «Siguiente pregunta» fija abajo cuando ya se puede usar; dock oculto durante una sesión |
| Progreso | Radar, barras y cifras primero; sin recomendación clara | Primero «Lo que más te conviene ahora» con su motivo y botón «Practicar {área}»; por área, puntaje solo con 3 o más respuestas y temas vistos / practicados / dominados sobre el total real; radar, fecha y compartir en secciones desplegables |
| Laboratorio | Cinco pestañas, todos los controles, gráficas, tabla y cajetín a la vez | Modo guiado: pregunta de exploración, 2 controles clave y secciones «Predice y comprueba», «Entender la idea y la fórmula», «Resolver paso a paso con tus valores», «Más controles y casos típicos» y «Retos»; gráficas y tabla en «Ver datos y gráficas» salvo donde son centrales (Lotka-Volterra); botón para explorar libremente y volver. Los retos dentro de preguntas siguen igual |
| Recorrido del laboratorio | Experimentos sueltos en una pestaña | En modo guiado, los experimentos del laboratorio forman un recorrido: «paso N de M», predicción antes de ver, el escenario aplica el cambio, tabla antes/después, explicación y «Siguiente paso». Se guarda en `saber11.guia.<id>`; se puede saltar o repetir. Aplica a los 11 laboratorios |
| Guion de laboratorio | No existía | `content/guias/<id>.json` define pasos con predicción, cambio, controles activos y una **meta medible** que se comprueba sola al terminar la simulación, con pista y «Ver cómo se logra». Escritos: proyectil y Ohm (4 pasos cada uno). `npm run validar` comprueba que cada meta se pueda lograr y no venga lograda |
| Lenguaje de los laboratorios | Medidas como «Equilibrio de presas γ/δ» con 3 decimales; gráficas «x (m) vs t (s)» con ejes `t`; escena sin explicación | En los 11 laboratorios: «Qué estás viendo» bajo la escena; medidas con nombre sencillo, unidad aparte, ayuda de una línea y números redondeados (13,671 → 13,7); gráficas con título en palabras, ejes con nombre y «Cómo leerla»; tablas con columnas en palabras. Todo en `content/guias/<id>.json` |
| Dibujos, controles y experimentos | Rótulos como «vx: horizontal, constante», «aquí vy = 0», «x* =», «plano de fases», «gametos del padre», «1x² + -4x + 3»; experimentos y «Observa» con fórmulas ($\sin2\theta$, $P\propto 1/V$) | Rótulos en palabras («hacia adelante: no cambia», «punto más alto», «equilibrio: 25 presas», «lo que puede dar el papá», «x² − 4x + 3»); controles con nombre y ayuda sencillos (`controles` en el guion); preguntas, explicaciones, casos típicos y «Observa» de los 11 laboratorios reescritos para estudiantes, con la misma respuesta correcta. Se quitaron las flechas del campo de direcciones en Lotka. El proyectil se edita en `content/labs/proyectil.json`. Las fórmulas siguen en «Entender la idea» y «Resolver paso a paso» |
| Misiones (Lotka) | Página de laboratorio con escena abstracta, cifras, gráficas y recorrido al final | «Presas y depredadores»: 5 preguntas tipo Saber 11 (Explicación, Indagación con tabla y con gráfica en blanco y negro, Uso comprensivo) en la misma vista de la práctica, con explicación y porqué de cada distractor. Después, «Compruébalo en el laboratorio» con conejos y zorros dibujados, contadores y gráfica; en la última, un botón «Probar» por opción. Al final, aciertos y «Practicar más preguntas del tema». El laboratorio completo queda desplegable. Formato en `content/misiones/`; `tests/misiones.test.ts` comprueba con la simulación que la correcta sea lo que pasa |
| Texto de pago obsoleto | «Contenido de pago… COP 29.900» | Mensaje neutral; el contenido sigue gratis |

El motor (`src/core/engine.ts`, `types.ts`) se editó con permiso del dueño y quedó otra vez de solo lectura. Archivos nuevos: `src/state/diag.ts` (estado del diagnóstico en `saber11.diag`) y `src/ui/contexto.ts` (contexto de tema y siguiente paso).

## Decisiones

- **Modo sin desplazamiento solo en escritorio (≥1000 px).** En celular dos paneles con scroll propio dejaban texto diminuto y ocultaban el feedback.
- **El diagnóstico no corrige durante la medición.** Solo cambia la presentación; el cálculo (IRT/EAP) y el registro son los mismos.
- **Compatibilidad de datos.** `saber11.v1` no cambia. Sin `saber11.diag` (datos antiguos), 15 o más respuestas de diagnóstico cuentan como terminado y menos, como en curso.
- **Ver la solución antes de responder** sigue contando como intento no acertado, como antes.

## Criterios de aceptación

PASÓ = comprobado en esta fase. NO VERIFICADO = no se probó o falta trabajo.

| ID | Estado | Evidencia o pendiente |
|---|---|---|
| UX-01 | PASÓ | Sin datos, Hoy muestra el propósito; «Conocer mi nivel» abre la pregunta 1; «Explorar temas sin diagnóstico» va a Aprender |
| UX-02 | PASÓ | Con diagnóstico a medias: «Continuar diagnóstico (pregunta 3 de 15)». Terminado: «Continuar con Constitución y poderes» con su motivo. Un solo botón principal |
| UX-03 | PASÓ (parcial) | Cuatro destinos; migas con el tema de origen. No se revisaron todas las rutas una por una |
| UX-04 | PASÓ | Tema → lección → laboratorio → práctica → resumen → volver al tema, comprobado con `u-proyectil` |
| UX-05 | PASÓ | Cambiar de C a B antes de comprobar; doble clic en «Comprobar» registró 1 respuesta |
| UX-06 | NO VERIFICADO | La hoja del profe, guía, voz, pizarra y borrador no se tocaron, pero no se recorrieron completas |
| UX-07 | PASÓ | Proyectil y Lotka en modo guiado: pregunta, 2 controles, paso a paso que se recalcula, experimento con tabla, cambio a modo libre y regreso. Lecciones con laboratorio también. Las pruebas de laboratorio pasan |
| UX-08 | PASÓ | Diagnóstico sin pista ni corrección; parcial se muestra como «en curso» |
| UX-09 | PASÓ (parcial) | Botones de inicio corregidos. No se hizo un simulacro completo |
| UX-10 | PASÓ (parcial) | Diagnóstico: salir y volver retoma sin duplicar. La sesión de práctica no se guarda a mitad, y la interfaz no lo promete |
| UX-11 | PASÓ (parcial) | 375 px sin desplazamiento horizontal en sesión. No se probaron 320, 768, 1024 ni zoom 200 % |
| UX-12 | NO VERIFICADO | Mejoras: foco visible, flechas en opciones, Escape en «Más», objetivos de 44 px. Sin lector de pantalla ni auditoría de contraste |
| UX-13 | PASÓ | Progreso: área con menos de 3 respuestas dice «aún no tenemos suficiente información»; el global solo con las 5 áreas medidas. Hoy dice «aún no tenemos suficiente información» si faltan áreas; el global se muestra con margen y «orientativo» |
| UX-14 | PASÓ | `hasAccess` sin cambios; las paletas siguen siendo lo único premium; Wompi sin tocar |
| UX-15 | NO VERIFICADO | Rutas antiguas conservadas; falta recorrer todas con y sin `VITE_ICFES` |
| UX-16 | PASÓ | `typecheck`, `npm test` (195), `VITE_ICFES=1` (812), `validar` (76) y `build` pasan |
| UX-17 | NO VERIFICADO | Falta en laboratorios |
| UX-18 | NO VERIFICADO | No se midió rendimiento |
| UX-19 | PASÓ (parcial) | Tema inexistente y tema sin preguntas explican qué pasa. Falta red caída |
| UX-20 | NO VERIFICADO | No se revisaron tema claro ni todas las paletas |

## Pendiente para las siguientes fases

1. Laboratorios: escribir guiones para los 9 laboratorios restantes y adaptar el recorrido al nivel y a los errores del estudiante. También escribir `guia.pregunta` a mano en cada uno (hoy se arma con la etiqueta del control y la primera medida) y marcar `guia.graficas` en MRUA (`src/sims/mrua.ts` es de solo lectura).
3. Aprender: lista por áreas con búsqueda, en lugar de rejilla de tarjetas (sección 5).
4. Sistema de diseño: tokens y limpieza de la cascada de `style.css` (sección 11).
5. Accesibilidad: lector de pantalla, contraste en claro y oscuro con todas las paletas, zoom 200 % y 320 px (sección 12).
6. Pruebas automatizadas de interfaz (no hay infraestructura E2E en el proyecto) y prueba con 5–8 estudiantes (sección 17).
7. Guardar la sesión de práctica a mitad de camino, con identificador de intento.
