import { h } from './dom';
import { renderQuestion, dots } from './question';
import { hero } from './hero';
import { radar } from './radar';
import { ico } from './icons';
import { rich } from './tex';
import { go, query } from './nav';
import { QUESTIONS, LESSONS } from '../content';
import { AREAS, AREA_IDS, type AreaId } from '../adaptive/areas';
import { eap, pickItem, type Resp } from '../adaptive/irt';
import { areaScore, areaSE, globalScore, globalSE } from '../adaptive/score';
import { NIVELES, nivelIndex } from '../content/niveles';
import { nivelesPanel } from './niveles';
import { record, itemOf, summary, load, save, hasAccess, dueCards, syncSoon, day, touch } from '../state/store';
import { DIAG_MAX, diagEstado, diagIniciar, diagElegida, diagTerminar } from '../state/diag';
import { temaDe, siguientePaso } from './contexto';
import { conGuia } from '../content/guias';
import { misionesDe } from '../content/misiones';
import { mountMisiones } from './mision';
import { estado } from './ruta';
import { unidadesDe } from '../content/unidades';
import { listSims, getSim } from '../core/registry';
import { mountSim } from '../core/engine';
import { drawThumb } from '../core/thumb';
import type { SimConfig } from '../core/types';
import type { Question } from '../content/schema';

export const DISCLAIMER = 'Plataforma independiente: no es oficial del ICFES. Los puntajes son estimaciones orientativas, no resultados oficiales.';
export const rnd = () => Math.random();
export const mcs = (a?: AreaId) => QUESTIONS.filter((q) => q.tipo !== 'reto' && (!a || q.area === a));
export const icon = (n: string, s = 26) => h('span', { html: ico(n, s) });
const SUBS: Record<string, string> = { fisica: 'Física', quimica: 'Química', biologia: 'Biología' };
const grupo = (s: SimConfig) => (s.subarea ? SUBS[s.subarea] ?? s.subarea : AREAS[s.area].nombre);
const sheetNo = (s: SimConfig) => String(listSims().findIndex((x) => x.id === s.id) + 1).padStart(2, '0');
export const head = (title: string, lede?: string, extra?: Node | null) => h('div', { class: 'pagehead' }, h('h1', {}, title), lede ? h('p', { class: 'lede' }, lede) : null, extra);
export const ruler = (total: number, done: number) => h('div', { class: 'ruler', role: 'img', 'aria-label': `${done} de ${total}` }, ...Array.from({ length: total }, (_, i) => h('i', { class: i < done ? 'on' : i === done ? 'now' : '' })));

/* ───────── Miniaturas de las láminas (se dibujan de a una por cuadro) ───────── */
const thumbQueue: [SimConfig, HTMLCanvasElement][] = [];
let pumping = false;
function pump() {
  if (pumping) return;
  pumping = true;
  const step = () => {
    const it = thumbQueue.shift();
    if (!it) { pumping = false; return; }
    if (it[1].isConnected) { try { drawThumb(it[0], it[1]); } catch { /* miniatura opcional */ } }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function plate(s: SimConfig): HTMLElement {
  const c = h('canvas', { 'aria-hidden': 'true' });
  thumbQueue.push([s, c]); pump();
  document.fonts?.ready.then(() => { thumbQueue.push([s, c]); pump(); });
  const sum = (s.learn?.resumen ?? '').replace(/\$/g, '');
  return h('a', { class: 'plate', href: `#/sim/${s.id}` },
    h('div', { class: 'plate-fig' }, c),
    h('div', { class: 'plate-body' }, h('span', { class: 'plate-no' }, grupo(s)), h('h3', {}, s.title), h('p', {}, sum.length > 130 ? sum.slice(0, sum.lastIndexOf(' ', 128)) + '…' : sum),
      h('div', { class: 'plate-meta' }, dots(s.nivel), h('span', {}, `~${s.tiempoMin} min`))));
}

/** «Continuar» va primero si hay un intento guardado; empezar de nuevo pide confirmación porque borra ese intento. */
export const botonesInicio = (hay: boolean, seguir: () => void, empezar: () => void) => h('div', { class: 'row' }, ...(hay
  ? [h('button', { class: 'btn primary', type: 'button', onclick: seguir }, 'Continuar donde iba'), h('button', { class: 'btn', type: 'button', onclick: () => { if (confirm('¿Empezar de nuevo? Se borra el intento guardado y sus respuestas.')) empezar(); } }, 'Empezar de nuevo')]
  : [h('button', { class: 'btn primary', type: 'button', onclick: empezar }, 'Empezar')]));
export function gate(content: () => HTMLElement): HTMLElement {
  if (hasAccess()) return content();
  return h('div', { class: 'box' }, h('h2', {}, 'Esta sección no está disponible ahora'), h('p', {}, 'Todo el contenido de estudio es gratuito. Mientras se restablece, puedes seguir con los temas.'), h('a', { class: 'btn primary', href: '#/aprender' }, 'Ir a Aprender'));
}

export function home(): HTMLElement {
  const s = summary(), sims = listSims();
  const paths: [string, string, string, string][] = [
    ['#/diag', 'target', 'Diagnóstico gratis', 'Quince preguntas que se adaptan a tu nivel. Dura unos 20 minutos.'],
    ['#/practica', 'pencil', 'Práctica adaptativa', 'Preguntas a tu medida y repaso espaciado de lo que se te olvida.'],
    ['#/simulacro', 'clock', 'Simulacro cronometrado', 'Sin ayudas, con puntaje estimado por área.'],
    ['#/panel', 'chart', 'Mi progreso', s.global ? `Estimado actual: ${s.global} de 500.` : 'Racha, radar de áreas y recomendaciones.'],
    ['#/lecciones', 'book', 'Lecciones', 'Cada tema visto desde cinco ángulos distintos.'],
    ['#/contenido', 'book', 'Todo el contenido', 'Simulacros, laboratorios, lecciones y todas las preguntas, gratis y sin orden fijo.'],
    ['#/extras', 'ruler', 'Actividades', 'Lectura, inglés, ciudadanía y línea de tiempo.'],
  ];
  return h('div', {},
    h('section', { class: 'hero' },
      h('div', {}, h('h1', {}, 'Aprende el Saber 11 probando tú mismo'),
        h('p', { class: 'lede' }, 'Once laboratorios donde cambias un valor y ves por qué cambia el resultado. Cada uno explica la idea, resuelve un ejemplo contigo y te pide predecir antes de mostrarte la respuesta.'),
        h('div', { class: 'cta' }, h('a', { class: 'btn primary', href: '#/diag' }, 'Hacer el diagnóstico gratis'), h('a', { class: 'btn', href: '#/sims' }, 'Ver los laboratorios')),
        h('p', { class: 'fine' }, DISCLAIMER)),
      hero()),
    h('ul', { class: 'method' },
      ...[['01', 'Mira', 'Cada concepto se dibuja con sus cotas y vectores, no se queda en una fórmula.'], ['02', 'Predice', 'Antes de cada experimento eliges qué crees que pasará. Equivocarse enseña más que acertar a ciegas.'], ['03', 'Resuelve', 'El paso a paso usa los números que tienes en pantalla, así que puedes verificar a mano.']]
        .map(([n, t, d]) => h('li', {}, h('h3', {}, h('span', {}, n), t), h('p', {}, d)))),
    h('div', { class: 'sectionhead' }, h('h2', {}, 'Laboratorios'), h('a', { href: '#/sims' }, `Ver las ${sims.length}`)),
    h('div', { class: 'plates', style: 'margin-bottom:46px' }, ...sims.slice(0, 6).map(plate)),
    h('div', { class: 'sectionhead' }, h('h2', {}, 'Después, a practicar')),
    h('div', { class: 'paths' }, ...paths.map(([href, ic, t, d]) => h('a', { class: 'path', href }, icon(ic), h('b', {}, t), h('span', {}, d)))));
}

export function simsList(): HTMLElement {
  const sims = listSims(), groups = ['Todas', ...new Set(sims.map(grupo))];
  let sel = 'Todas';
  const grid = h('div', { class: 'plates' });
  const chips = h('div', { class: 'chips filters', role: 'group', 'aria-label': 'Filtrar por materia' });
  const draw = () => {
    chips.replaceChildren(...groups.map((g) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(g === sel), onclick: () => { sel = g; draw(); } }, g)));
    grid.replaceChildren(...sims.filter((s) => sel === 'Todas' || grupo(s) === sel).map(plate));
  };
  draw();
  return h('div', {}, head('Laboratorios', 'Elige uno. Todas se pueden usar gratis: tocan los conceptos que más se preguntan en Matemáticas y Ciencias Naturales.'), chips, grid);
}

export function simPage(id: string): HTMLElement {
  const s = getSim(id);
  if (!s) return h('div', {}, head('Laboratorio no encontrado'), h('a', { class: 'btn', href: '#/sims' }, 'Volver a los laboratorios'));
  const sims = listSims(), nx = sims[(sims.findIndex((x) => x.id === s.id) + 1) % sims.length];
  const u = temaDe('sim', s.id), sig = u ? siguientePaso(u, 'sim') : null;
  const host = h('div');
  // Desde un tema: el botón principal lleva al siguiente paso de ese tema. Exploración libre: al siguiente laboratorio.
  const pie = u && sig
    ? h('div', { class: 'row between', style: 'margin-top:34px' }, h('a', { class: 'btn', href: `#/unidad/${u.id}` }, `Volver a ${u.titulo}`), h('a', { class: 'btn primary', href: sig.href }, sig.texto))
    : h('div', { class: 'row between', style: 'margin-top:34px' }, h('a', { class: 'btn', href: '#/sims' }, 'Todos los laboratorios'), h('a', { class: 'btn primary', href: `#/sim/${nx.id}` }, `Siguiente laboratorio: ${nx.title.split(':')[0]}`));
  const mis = misionesDe(s.id);
  const page = h('div', {},
    h('div', { class: 'pagehead' }, h('h1', {}, mis ? mis.titulo : s.title),
      mis ? h('p', { class: 'lede' }, mis.intro) : s.learn ? h('p', { class: 'lede', html: rich(s.learn.resumen) }) : null,
      h('div', { class: 'meta' }, u ? h('span', { class: 'tag', style: 'margin:0' }, `Paso del tema: ${u.titulo}`) : h('span', { class: 'sheetno' }, `Laboratorio ${sheetNo(s)}`), h('span', { class: 'tag', style: 'margin:0' }, grupo(s)), dots(s.nivel), h('span', {}, `~${s.tiempoMin} min`))),
    host, pie);
  touch('sim:' + s.id);
  // Con misiones, el estudiante empieza por ellas; el laboratorio completo queda al final, desplegable.
  if (mis) mountMisiones(s, mis, host, (el) => mountSim(conGuia(s), el, { sheet: sheetNo(s) }));
  else mountSim(conGuia(s), host, { sheet: sheetNo(s), guiado: true });
  return page;
}

export function lessons(id?: string): HTMLElement {
  return gate(() => {
    if (!id) return h('div', {}, head('Lecciones', 'Cada tema se explica desde cinco ángulos: la calle, un dato real, un gráfico, la versión formal y el error típico.'), h('div', { class: 'lessonlist' }, ...LESSONS.map((l) => h('a', { class: 'path', href: `#/leccion/${l.id}` }, icon('book'), h('b', {}, l.titulo), h('span', {}, AREAS[l.area].nombre)))));
    const l = LESSONS.find((x) => x.id === id);
    if (!l) return h('div', {}, head('Lección no encontrada'), h('a', { class: 'btn', href: '#/lecciones' }, 'Volver'));
    const names: Record<string, string> = { cotidiano: 'En la calle', dato_real: 'Con datos reales', grafico_tabla: 'En un gráfico o tabla', formal: 'La versión formal', error_tipico: 'El error típico' };
    touch('les:' + l.id);
    const u = temaDe('les', l.id), sig = u ? siguientePaso(u, 'les') : null;
    // Si el tema ya tiene su propio paso de laboratorio, no se repite aquí: el botón final lleva a él.
    const labPropio = !!sig && sig.href.startsWith('#/sim/') && l.sim?.id === u?.sim;
    const host = h('div');
    if (l.sim && !labPropio) { const s = getSim(l.sim.id); if (s) mountSim(conGuia(s), host, { guiado: true }); }
    return h('div', {}, h('div', { class: 'pagehead' }, h('h1', {}, l.titulo), u ? h('p', { class: 'lede' }, `Paso del tema: ${u.titulo}`) : null),
      ...l.ejemplos.map((e, i) => h('article', { class: 'view-card' }, h('span', { class: 'sheetno' }, `Vista ${i + 1} · ${names[e.angulo] ?? e.angulo}`), h('h3', { style: 'margin-top:10px' }, e.titulo), h('p', {}, e.texto))),
      ...(host.childElementCount ? [h('h2', { style: 'margin-top:34px' }, 'Pruébalo tú'), host] : []), h('div', { class: 'box trick' }, h('span', { class: 'hand' }, 'Truco'), h('p', { style: 'margin:6px 0 0' }, l.truco)),
      u && sig ? h('div', { class: 'row between', style: 'margin-top:28px' }, h('a', { class: 'btn', href: `#/unidad/${u.id}` }, `Volver a ${u.titulo}`), h('a', { class: 'btn primary', href: sig.href }, sig.texto)) : null);
  });
}

/* ───────── Resultados por área ───────── */
export function resultView(): HTMLElement {
  const s = summary();
  const rows = AREA_IDS.map((a) => {
    const v = s.sc[a], A = AREAS[a], lvl = v === undefined ? '—' : NIVELES[a][nivelIndex(a, Math.round(v))].nombre;
    return h('div', { class: 'arow' }, h('b', {}, A.nombre, h('small', {}, v === undefined ? 'sin datos todavía' : lvl)), h('div', { class: 'bar', role: 'img', 'aria-label': `${A.nombre}: ${v ?? 0} de 100` }, h('i', { style: `width:${v ?? 0}%` }), h('u', { style: `left:${A.mu}%`, title: 'Media nacional' })), h('span', { class: 'num' }, v === undefined ? '—' : `${v} ± ${Math.round(s.se[a]!)}`));
  });
  return h('div', {},
    h('div', { class: 'panelgrid' }, h('figure', { class: 'radar' }, h('div', { html: radar(s.sc) }), h('figcaption', {}, 'Relleno: tu puntaje (0–100). Línea punteada: media nacional.')),
      h('div', {}, h('h2', {}, 'Por área'), ...rows, h('p', { class: 'fine', style: 'margin-top:10px' }, 'La marca vertical de cada barra es la media nacional.'))),
    s.global === null ? null : h('div', { class: 'bigscore' }, h('b', {}, String(s.global)), h('span', {}, `de 500 · estimado ± ${Math.round(s.gse)}`)),
    nivelesPanel(s.sc),
    h('p', { class: 'fine' }, DISCLAIMER));
}

/** Diagnóstico adaptativo: gratis. Round-robin por área, ítem de máxima información (top-3 aleatorio). */
/** Sin ayudas ni corrección durante la medición; cada respuesta se guarda al confirmarla, así que se puede salir y retomar. */
export function diagnostic(): HTMLElement {
  const root = h('div'), MAX = DIAG_MAX;
  const resp: Record<string, Resp[]> = {};
  const used = new Set<string>();
  let n = 0;
  const reconstruir = () => {
    for (const k of Object.keys(resp)) delete resp[k];
    used.clear();
    const r = diagEstado().respuestas;
    for (const a of r) { const q = QUESTIONS.find((x) => x.id === a.qid); if (!q) continue; used.add(q.id); (resp[q.area] ??= []).push({ item: itemOf(q), correct: a.ok }); }
    n = r.length;
  };
  function next() {
    root.replaceChildren();
    if (n >= MAX) return finish();
    const area = AREA_IDS[n % AREA_IDS.length];
    const pool = mcs(area).filter((q) => !used.has(q.id)).map((q) => ({ q, item: itemOf(q) }));
    const th = resp[area]?.length ? eap(resp[area]).theta : 0;
    const pick = pickItem(th, pool, rnd) ?? pickItem(0, mcs().filter((q) => !used.has(q.id)).map((q) => ({ q, item: itemOf(q) })), rnd);
    if (!pick) return finish();
    used.add(pick.q.id);
    const bar = h('div', { class: 'sesionbar' }, h('a', { class: 'btn sm', href: '#/' }, 'Salir y seguir después'), h('div', { class: 'sinfo' }, h('b', {}, 'Diagnóstico'), ruler(MAX, n), h('span', {}, `Pregunta ${n + 1} de ${MAX}`)));
    root.append(bar, h('p', { class: 'fine diagnota' }, 'Sin ayudas ni corrección por ahora: al final ves tu nivel y puedes revisar cada respuesta. Tus respuestas se guardan al confirmarlas.'),
      renderQuestion(pick.q, (ok) => { (resp[pick.q.area] ??= []).push({ item: pick.item, correct: ok }); record(pick.q, ok, 'diag'); syncSoon(); n++; next(); },
        { feedback: false, confirmar: n + 1 >= MAX ? 'Confirmar y ver resultado' : 'Confirmar y seguir', onAnswer: (i) => diagElegida(pick.q.id, i) }));
    root.querySelector<HTMLElement>('.opt')?.focus({ preventScroll: true });
  }
  function finish() {
    diagTerminar();
    const { respuestas, elegidas } = diagEstado();
    const rev = h('details', { class: 'diagrev' }, h('summary', {}, `Revisar tus ${respuestas.length} respuestas`),
      h('p', { class: 'fine' }, 'Abre cada pregunta para ver la correcta y su explicación. Revisar no cambia tu resultado.'),
      ...respuestas.map((a, i) => {
        const q = QUESTIONS.find((x) => x.id === a.qid); if (!q) return null;
        const d = h('details', { class: 'diagq' }, h('summary', {}, `${i + 1}. ${AREAS[q.area].nombre} · ${a.ok ? 'Correcta' : 'Incorrecta'}`));
        d.addEventListener('toggle', () => { if (d.open && d.childElementCount === 1) d.append(renderQuestion(q, () => undefined, { revisar: { elegida: elegidas[q.id] ?? -1 }, ayuda: 'siempre' })); });
        return d;
      }));
    root.replaceChildren(head('Tu diagnóstico', 'Este es tu punto de partida, no una nota. Con más práctica la estimación se vuelve más precisa.'), resultView(), h('div', { class: 'row' }, h('a', { class: 'btn primary', href: '#/' }, 'Ver mi siguiente paso'), h('a', { class: 'btn', href: '#/panel' }, 'Ver mi progreso')), rev);
  }
  const ini = diagEstado();
  const intro = (d: typeof ini) => {
    const curso = d.estado === 'curso', hechas = d.respuestas.length;
    root.replaceChildren(head('Diagnóstico', curso ? `Llevas ${hechas} de ${MAX} preguntas. Sigue donde ibas.` : 'Responde sin buscar nada: queremos saber dónde estás hoy. Si no sabes una, elige la que creas más probable.'),
      h('div', { class: 'diagintro' },
        h('p', {}, h('b', {}, 'Qué vas a hacer: '), `responder ${MAX} preguntas, tres por cada área. Toma unos 20 minutos.`),
        h('p', {}, h('b', {}, 'Para qué: '), 'no es una nota oficial. Sirve para saber en qué área vas mejor y armar tu ruta de estudio.'),
        h('p', {}, h('b', {}, 'Al final: '), 'ves tu nivel estimado por área, qué estudiar primero y puedes revisar tus respuestas.'),
        h('p', { class: 'fine' }, 'Con teclado: A, B, C o D para elegir y Enter para confirmar.')),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => { if (!curso) diagIniciar(); reconstruir(); next(); } }, curso ? `Continuar diagnóstico (pregunta ${hechas + 1} de ${MAX})` : d.estado === 'hecho' ? 'Repetir el diagnóstico' : 'Empezar el diagnóstico'),
        curso ? h('button', { class: 'btn', type: 'button', onclick: () => { if (confirm('¿Empezar de nuevo? Las respuestas que ya diste se conservan en tu historial, pero este intento vuelve a la pregunta 1.')) { diagIniciar(); reconstruir(); next(); } } }, 'Empezar de nuevo') : null));
  };
  // Desde Hoy («Conocer mi nivel» / «Continuar diagnóstico») se entra directo a la pregunta, sin repetir la explicación.
  if (query().get('empezar') === '1' && ini.estado !== 'hecho') { if (ini.estado === 'nuevo') diagIniciar(); reconstruir(); next(); }
  else intro(ini);
  return root;
}

export function practice(): HTMLElement {
  return gate(() => {
    const root = h('div');
    const seen = new Set<string>();
    function next() {
      root.replaceChildren(head('Práctica adaptativa'));
      const due = dueCards().map((id) => QUESTIONS.find((q) => q.id === id)).filter((q): q is Question => !!q);
      let q: Question | undefined = due.find((x) => !seen.has(x.id));
      if (!q) {
        const s = summary();
        const weakest = [...AREA_IDS].sort((a, b) => (s.sc[a] ?? 0) - (s.sc[b] ?? 0))[0];
        const th = (s.sc[weakest] ?? AREAS[weakest].mu) - AREAS[weakest].mu;
        const pool = mcs(weakest).filter((x) => !seen.has(x.id));
        q = pickItem(th / AREAS[weakest].sigma, pool.map((x) => ({ x, item: itemOf(x) })), rnd)?.x ?? QUESTIONS.find((x) => !seen.has(x.id));
      }
      if (!q) { root.append(h('div', { class: 'box' }, h('p', {}, 'Completaste todo el banco disponible. Vuelve mañana para repasar lo que toque.'), h('a', { class: 'btn', href: '#/panel' }, 'Ver mi panel'))); return; }
      seen.add(q.id);
      root.append(h('p', { class: 'fine' }, `Repasos pendientes hoy: ${due.length}`)); const sh = h('p', { class: 'sighint', role: 'status' }, 'Elige una respuesta para continuar'); root.append(sh); root.append(renderQuestion(q, (ok) => { sh.remove(); record(q!, ok, 'prac'); syncSoon(); root.append(h('button', { class: 'btn primary next', type: 'button', onclick: next }, 'Siguiente')); }));
    }
    next();
    return root;
  });
}

/** Mínimo de respuestas por área para mostrar una estimación. Con menos, se dice que falta información. */
const MIN_AREA = 3;
export function panel(): HTMLElement {
  const d = load(), s = summary(), due = dueCards().length;
  const medidas = AREA_IDS.filter((a) => (s.n[a] ?? 0) >= MIN_AREA);
  const weakest = [...medidas].sort((a, b) => s.sc[a]! - s.sc[b]!)[0];
  const text = `Resumen Saber 11 (estimado, no oficial): ${AREA_IDS.map((a) => `${AREAS[a].nombre} ${medidas.includes(a) ? s.sc[a] : 'sin datos suficientes'}`).join(', ')}. Racha: ${d.streak.count} días.`;
  const left = h('p', { class: 'fine' });
  const paintLeft = () => { left.textContent = d.examDay ? (d.examDay >= day() ? `Faltan ${d.examDay - day()} días para el examen.` : 'La fecha ya pasó.') : ''; };
  paintLeft();
  if (!d.answers.length) return h('div', {}, head('Mi progreso', 'Aquí verás qué has aprendido y qué te conviene reforzar.'),
    h('section', { class: 'hoymain' }, h('h2', {}, 'Aún no tenemos suficiente información'), h('p', { class: 'lede' }, `Con el diagnóstico (${DIAG_MAX} preguntas, unos 20 minutos) estimamos tu nivel en cada área.`), h('a', { class: 'btn primary big', href: '#/diag?empezar=1' }, 'Conocer mi nivel')));

  // 1. Recomendación con su razón y acceso directo.
  const rec = weakest
    ? h('section', { class: 'hoymain' }, h('p', { class: 'eyebrow' }, 'Lo que más te conviene ahora'), h('h2', {}, `Reforzar ${AREAS[weakest].nombre}`),
      h('p', { class: 'lede' }, `Es tu área con el puntaje estimado más bajo: ${s.sc[weakest]} de 100 (± ${Math.round(s.se[weakest]!)}, orientativo).`),
      h('a', { class: 'btn primary big', href: `#/sesion?area=${weakest}` }, `Practicar ${AREAS[weakest].nombre}`),
      due ? h('p', { class: 'hoyres' }, `También tienes ${due} ${due === 1 ? 'pregunta' : 'preguntas'} para repasar hoy. `, h('a', { href: '#/sesion?modo=repaso' }, 'Repasar')) : null)
    : h('section', { class: 'hoymain' }, h('h2', {}, 'Aún no tenemos suficiente información'), h('p', { class: 'lede' }, `Necesitamos al menos ${MIN_AREA} respuestas por área para estimar tu nivel.`), h('a', { class: 'btn primary big', href: '#/diag?empezar=1' }, diagEstado().estado === 'curso' ? 'Continuar el diagnóstico' : 'Hacer el diagnóstico'));

  // 2. Áreas: estimación solo con datos suficientes y temas con denominador real.
  const filas = AREA_IDS.map((a) => {
    const us = unidadesDe(a), es = us.map(estado);
    const visto = es.filter((e) => e.lab || e.lec).length, practicado = es.filter((e) => e.hechas > 0).length, dominado = es.filter((e) => e.nivel === 'dominada').length;
    const v = medidas.includes(a) ? s.sc[a]! : undefined;
    return h('li', { class: 'prow' },
      h('div', { class: 'prow-h' }, h('b', {}, AREAS[a].nombre), h('span', {}, v === undefined ? `Aún no tenemos suficiente información (${s.n[a] ?? 0} de ${MIN_AREA} respuestas)` : `${v} de 100 · ${NIVELES[a][nivelIndex(a, Math.round(v))].nombre}`)),
      v === undefined ? null : h('div', { class: 'bar', role: 'img', 'aria-label': `${AREAS[a].nombre}: ${v} de 100` }, h('i', { style: `width:${v}%` })),
      us.length ? h('p', { class: 'fine' }, `Temas: ${visto} de ${us.length} ${visto === 1 ? 'visto' : 'vistos'} · ${practicado} ${practicado === 1 ? 'practicado' : 'practicados'} · ${dominado} ${dominado === 1 ? 'dominado' : 'dominados'}`) : null);
  });
  const global = medidas.length === AREA_IDS.length && s.global !== null ? h('p', {}, h('b', {}, `Puntaje global estimado: ${s.global} de 500`), ` (± ${Math.round(s.gse)}). Es una estimación orientativa, no un resultado oficial.`) : h('p', { class: 'fine' }, 'El puntaje global se estima cuando hay datos suficientes en las cinco áreas.');

  return h('div', {}, head('Mi progreso', 'Qué has aprendido y qué te conviene reforzar.'),
    rec,
    h('section', { class: 'psec' }, h('h2', {}, 'Por área'), global, h('ul', { class: 'prows' }, ...filas),
      h('p', { class: 'fine' }, '«Visto» es abrir la lección o el laboratorio; «practicado», responder alguna pregunta del tema; «dominado», responderlas todas y acertar al menos 8 de cada 10.')),
    h('p', { class: 'hoyres' }, `${d.streak.count} ${d.streak.count === 1 ? 'día' : 'días'} de racha · ${d.answers.length} preguntas respondidas · ${due} repasos para hoy.`),
    h('details', { class: 'labsec' }, h('summary', {}, 'Ver detalle: radar, márgenes y niveles'), resultView()),
    h('details', { class: 'labsec' }, h('summary', {}, 'Fecha del examen (opcional)'), h('p', { class: 'fine' }, 'Con ella, Hoy te cuenta cuántos días faltan. Se guarda solo en este dispositivo.'), h('div', { style: 'max-width:260px;margin:8px 0' }, h('label', { for: 'exam', class: 'sr-only' }, 'Fecha del examen'), h('input', { id: 'exam', type: 'date', value: d.examDay ? new Date(d.examDay * 86400000).toISOString().slice(0, 10) : '', onchange: (e: Event) => { const v = (e.target as HTMLInputElement).value; d.examDay = v ? Math.floor(Date.parse(v) / 86400000) : undefined; save(); paintLeft(); } })), left),
    h('details', { class: 'labsec' }, h('summary', {}, 'Compartir con tu profe o tu familia'), h('p', {}, 'Solo se comparte si tú copias y envías este resumen:'), h('textarea', { readonly: true, rows: 3, class: 'share', 'aria-label': 'Resumen para compartir' }, text), (() => {
      const msg = h('span', { role: 'status', class: 'fine' });
      return h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: () => { navigator.clipboard?.writeText(text).then(() => { msg.textContent = 'Copiado.'; }, () => { msg.textContent = 'No se pudo copiar; selecciona el texto y cópialo.'; }); } }, 'Copiar resumen'), msg);
    })()),
    h('p', { class: 'fine' }, DISCLAIMER));
}

export async function payPage(): Promise<HTMLElement> {
  const root = h('div');
  const consent = h('input', { type: 'checkbox', id: 'cons' }) as HTMLInputElement;
  const minor = h('input', { type: 'checkbox', id: 'minor' }) as HTMLInputElement;
  const msg = h('p', { role: 'status', class: 'bad' });
  root.append(head('Plataforma personalizada por 12 meses', 'Todo el contenido es gratis para siempre. Premium solo cambia los colores de la plataforma.'),
    h('div', { class: 'box' }, h('div', { class: 'price' }, 'COP 29.900'),
      h('ul', { class: 'include' }, ...['Seis paletas de color para toda la plataforma, en modo claro y oscuro', 'Las preguntas, lecciones, laboratorios y simulacros siguen siendo gratis', 'Tu paleta se guarda en este dispositivo'].map((t) => h('li', {}, t))),
      h('label', { class: 'check', for: 'minor' }, minor, h('span', {}, 'Soy menor de edad y mi acudiente autoriza este pago y el tratamiento de mis datos.')),
      h('label', { class: 'check', for: 'cons' }, consent, h('span', {}, 'Acepto la política de tratamiento de datos y los términos. Tengo derecho de retracto de 5 días hábiles.')),
      h('button', { class: 'btn primary', type: 'button', onclick: async () => {
        if (!consent.checked) { msg.textContent = 'Debes aceptar los términos para continuar.'; return; }
        try {
          const r = await fetch('/api/pay/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: load().uid, minor: minor.checked, guardianConsent: minor.checked }) });
          const c = await r.json();
          if (!r.ok) { msg.textContent = c.error ?? 'No se pudo iniciar el pago.'; return; }
          const u = new URL('https://checkout.wompi.co/p/');
          u.search = new URLSearchParams({ 'public-key': c.publicKey, currency: c.currency, 'amount-in-cents': String(c.amountInCents), reference: c.reference, 'signature:integrity': c.signature, 'redirect-url': c.redirectUrl }).toString();
          location.href = u.toString();
        } catch { msg.textContent = 'No se pudo iniciar el pago (¿sin conexión?).'; }
      } }, 'Pagar con Wompi'), msg),
    h('p', { class: 'fine' }, 'Pago seguro con Wompi. ' + DISCLAIMER));
  return root;
}
export async function payResult(): Promise<HTMLElement> {
  const id = query().get('id') ?? new URLSearchParams(location.search).get('id');
  const out = h('div', {}, head('Resultado del pago'));
  if (!id) { out.append(h('p', {}, 'No encontramos la transacción.')); return out; }
  try {
    const r = await (await fetch(`/api/pay/status?id=${encodeURIComponent(id)}`)).json();
    if (r.status === 'APPROVED') { load().paid = true; save(); out.append(h('div', { class: 'box' }, h('p', { class: 'ok' }, 'Pago aprobado. Ya puedes elegir tus paletas por 12 meses.'), h('a', { class: 'btn primary', href: '#/practica' }, 'Empezar a practicar'))); }
    else out.append(h('p', {}, `Estado: ${r.status ?? 'desconocido'}. Si ya pagaste, se actualizará en unos minutos.`));
  } catch { out.append(h('p', {}, 'No pudimos verificar el pago ahora. Intenta de nuevo en un momento.')); }
  return out;
}
export { go };
