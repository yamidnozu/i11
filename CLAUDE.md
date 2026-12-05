# Saber 11 · contexto para Claude

Léelo antes de explorar el repositorio. Estado verificado el 2026-12-05. Si cambias algo descrito aquí, actualiza este archivo.

## Cómo trabajar con el dueño

- Responde **siempre en español** (informal, de "tú"). No entiende inglés.
- Mensajes finales concisos: resultado y un siguiente paso. Ahorra tokens.
- Di claramente qué no probaste (en especial la voz en un dispositivo real).
- No guardes memoria sin preguntar. Pide permiso antes de commit, push o publicar.

## Qué es

Plataforma web de preparación para el examen **Saber 11** (Colombia). **No es oficial del ICFES**; los puntajes son estimaciones.

Modelo de negocio (decisión del dueño): **todo el contenido es gratis**; lo único de pago son las paletas de color (`hasAccess = () => true`, `hasPremium = () => FREE_MODE || paid`). Quedan textos antiguos de "contenido de pago" (README, bloqueo en `src/ui/pages.ts`).

Repositorio: `https://github.com/yamidnozu/i11` (rama principal `main`; existe además `antigravity/v1`, sin revisar).

## Tecnología y comandos

SPA en Vite 5 + TypeScript, sin framework de interfaz. Rutas por hash. Progreso en `localStorage`. Backend previsto: Cloudflare Pages Functions + D1. Pagos: Wompi. PWA. Entorno usado: Windows 11, Node 20, Python 3.11.

```powershell
npm install
```

```powershell
npm run typecheck
```

```powershell
npm test
```

```powershell
$env:VITE_FREE_MODE = '1'; $env:VITE_ICFES = '1'; npm run dev
```

- `VITE_FREE_MODE=1`: desbloquea las paletas.
- `VITE_ICFES=1`: incluye el contenido oficial. **Solo para uso local** (ver Licencia).
- Pruebas: 235 sin contenido ICFES, 852 con él (`$env:VITE_ICFES='1'; npx vitest run`).
- `npm run validar`: revisa el contenido. `npm run build`: compila a `dist/`.
- Vista previa en la app de escritorio: configuración `saber11` en `.claude/launch.json` (local, sin versionar, puerto 5173, activa ambas variables).
- `npm run gen` y `npm run queue` no funcionan: `tools/generate/` está vacío.

## Mapa del código

| Ruta | Contenido |
|---|---|
| `src/main.ts` | Cabecera, navegación, migas y tabla de rutas |
| `src/ui/` | Vistas: `ruta` (Hoy, Aprender, Practicar), `pages` (diagnóstico, práctica, panel, pago), `question`, `hoja` (explicación del profe), `examen` y `simulacro`, `biblioteca`, `voz` |
| `src/content/` | `index.ts` carga y valida los JSON; `schema.ts` define tipos; `simulacros.ts` arma exámenes |
| `src/adaptive/` | IRT 3PL + EAP (`irt`), puntajes (`score`, `areas`), Elo, repaso espaciado, racha |
| `src/state/store.ts` | Estado local (`saber11.v1`), dificultad por nivel, sincronización |
| `src/core/`, `src/sims/`, `src/learn/` | Motor de laboratorios, 11 simuladores y su parte pedagógica |
| `src/lab/` | Laboratorios definidos 100 % en JSON |
| `content/misiones/`, `src/ui/mision.ts` | Misiones de laboratorio: preguntas tipo Saber 11 que se comprueban en la simulación (hoy solo Lotka); el laboratorio completo queda al final |
| `content/guias/` | Guiones del recorrido guiado de cada laboratorio (formato en `content/README.md`) |
| `src/math/`, `src/render/` | Cálculo (parser seguro, fracciones, RK4) y gráficas |
| `functions/` | API: `entitlement`, `progress`, `pay/{checkout,status,webhook}` |
| `content/` | Todo el contenido en JSON; formato en `content/README.md` |
| `tools/pipeline/` | Convierte los PDF de `docus/` en contenido; guía en su README |
| `tests/` | Vitest |

Rutas principales: `#/`, `#/aprender`, `#/unidad/<id>`, `#/practicar`, `#/diag`, `#/sesion[?area=|?modo=repaso]`, `#/simulacro[/<id>]`, `#/sims`, `#/sim/<id>`, `#/lecciones`, `#/panel`, `#/mapa`, `#/contenido`, `#/pregunta/<id>`, `#/extras`, `#/pago`.

## Cómo funciona

1. **Diagnóstico:** 15 preguntas adaptativas, 3 por área.
2. **Ruta:** ordena los temas desde el área más baja (laboratorio → lección → práctica).
3. **Práctica:** elige por información de Fisher y programa repasos.
4. **Simulacro:** modo examen con reloj por sesión, paleta de preguntas y revisión final. El completo son 2 sesiones de 270 min y 254 preguntas.
5. **Puntaje:** área = `mu + sigma·θ` (0–100). Global = `(3·LC + 3·MA + 3·SC + 3·CN + 1·IN) / 13 × 5`. La dificultad sale de 4 niveles asignados a mano, sin calibración.

## Qué contenido hay

- 660 preguntas: 617 del ICFES y 43 propias. Solo 444 son distintas por texto.
- Por área (total / distintas): Matemáticas 135/119, Lectura 81/73, Sociales 128/75, Ciencias 135/85, Inglés 181/92.
- 40 unidades, 2 lecciones, 11 simuladores.
- IDs: `tres letras-número` (`mat-101`; ICFES `mat-i001`). Áreas: `matematicas`, `lectura_critica`, `sociales`, `ciencias`, `ingles`.
- Las preguntas pueden llevar `bloque` (contexto compartido), `figuras`, `opcionesFig` y `hoja` (pasos y guion del profe en 3 niveles).
- 38 PDF fuente en `docus/` y artefactos en `work/`; **ninguno se versiona**.

## Trampas conocidas

- **No edites `content/icfes/<prefijo>/preguntas.json`**: el pipeline lo regenera. Corrige en `overrides.json` y en `hojas/<id>.json` de la misma carpeta.
- El laboratorio del proyectil que se muestra sale de `content/labs/proyectil.json` (dibujo, experimentos, casos y «Observa»), no de `src/learn/projectile.ts`.
- Los textos que ve el estudiante en los laboratorios van en lenguaje sencillo; nombres y ayudas de controles, medidas y gráficas se ponen en `content/guias/<id>.json`.
- El contenido mal formado se omite en silencio (queda en `CONTENT_WARNINGS`); usa `npm run validar`.
- `src/adaptive/areas.ts` está marcado como solo lectura en este equipo. Para editarlo hay que quitar la marca y volver a ponerla.
- `docs/CONTEXTO.md`, `README.md` e `informe_icfes.md` tienen cifras antiguas (pruebas, hojas "revisadas"). Ante una diferencia, mide en el código.
- `saber11-repo.tar.gz` en la raíz está sin versionar; no lo incluyas en commits.
- GitHub: en este proyecto se sube **siempre con la cuenta `yamidnozu` (yamidnozu@gmail.com)**, nunca con `eynoguer_cib`. La configuración local del repositorio (`credential.https://github.com.helper`, que pide el token a `gh auth token --user yamidnozu`) lo hace sola: basta `git push`, sin cambiar la cuenta activa de `gh`. Para comandos `gh` (PR, issues) usa `GH_TOKEN=$(gh auth token --user yamidnozu)`.

## Licencia ICFES

Los términos del ICFES permiten uso académico y prohíben transformar o lucrarse con su material. Publicar sus preguntas o imágenes requiere **permiso escrito**. Sin él, `content/icfes/` queda fuera del build publicado y solo quedan las 43 preguntas propias. Tampoco están acreditadas las licencias de la guía de SED Cartagena ni del libro Pre-ICFES.

## Pendientes y plan

Veredicto actual: sirve como apoyo de práctica, todavía no como preparación completa. Detalle en `docs/ANALISIS_PREPARACION_ICFES.md`.

Hecho: pipeline de los 38 PDF; corrección del peso de Sociales en el puntaje global (`a651f86`).

En orden de prioridad:

1. Escribir las explicaciones "Pendiente…" de 213 preguntas ICFES (175 en `explicacion`, 211 en `distractores`) y agregar una prueba que lo impida.
2. Completar 43 preguntas con figuras `pendiente` (33 `cfi`, 9 `mth`, 1 `scc`).
3. Quitar duplicados y garantizar que un simulacro no repita pregunta.
4. Corregir enunciados que repiten la tabla (`mat-i001`, `mat-i020`, `mat-i028`, `mth-i003`) y la redacción "Pero, …" en 164 hojas.
5. Revisión docente de claves y explicaciones. Marcadas: `cfi-i101`, `cfi-i105`, `eng-i018`, `mat-i038`.
6. Ampliar el banco propio (meta sugerida: unas 760 preguntas, 3 simulacros sin repetir), las lecciones y las preguntas difíciles (Inglés no tiene niveles 3–4).
7. Cuentas y sincronización; pruebas en celulares (voz, pantalla angosta, PWA).
8. Antes de lanzar: `database_id` y `SITE_URL` en `wrangler.toml`, secretos de Wompi, prueba en sandbox y revisión legal (Habeas Data, retracto).

No implementado: geometría arrastrable, simuladores de energía, ondas, átomo, célula y redes tróficas, mapa de Colombia, IndexedDB e icono PNG (según `README.md`).

## Objetivos de calidad del dueño

Pedagogía de 9/10 o más (español colombiano natural, profe en 3 niveles, explicaciones gráficas); vista de pregunta sin desplazar la página; diseño plano y premium; contenido controlable por JSON.

## Sin verificar

Corrección de las claves una por una, un simulacro completo de principio a fin, voz, pagos, Cloudflare y base de datos.
