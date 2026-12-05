import { h } from './dom';
import { renderQuestion } from './question';
import { hero } from './hero';
import { go, query } from './nav';
import { head, ruler, gate, icon, mcs, rnd, DISCLAIMER } from './pages';
import { AREAS, AREA_IDS, type AreaId } from '../adaptive/areas';
import { pickItem } from '../adaptive/irt';
import { QUESTIONS, SIMULACROS_ALL } from '../content';
import { UNIDADES, unidad, unidadesDe, preguntasDe, tieneSim, tieneLeccion, type Unidad } from '../content/unidades';
import { summary, load, record, itemOf, dueCards, syncSoon, hasAccess, seen, day } from '../state/store';
import { diagEstado, DIAG_MAX } from '../state/diag';
import { simulacroTarjetas, simulacroEnCurso } from './simulacro';
import { hrefLab, hrefLeccion } from './contexto';
import type { Question } from '../content/schema';

/* ───────── Estado de cada unidad, calculado a partir de las respuestas ───────── */
export interface Estado { total: number; hechas: number; ok: number; lab: boolean; lec: boolean; nivel: 'nueva' | 'curso' | 'dominada' }
export function estado(u: Unidad): Estado {
  const ult = new Map<string, boolean>();
  for (const a of load().answers) if (u.preguntas.includes(a.qid)) ult.set(a.qid, a.ok);
  const ok = [...ult.values()].filter(Boolean).length, hechas = ult.size, total = u.preguntas.length;
  const lab = !!u.sim && seen('sim:' + u.sim), lec = !!u.leccion && seen('les:' + u.leccion);
  const nivel = hechas === total && ok / total >= 0.8 ? 'dominada' : hechas || lab || lec ? 'curso' : 'nueva';
  return { total, hechas, ok, lab, lec, nivel };
}
const ETQ = { nueva: 'Sin empezar', curso: 'En curso', dominada: 'Dominada' } as const;
const aviso = () => h('p', { class: 'fine' }, DISCLAIMER);

/** Siguiente unidad que conviene estudiar: la del área más baja que todavía no domina. */
export function recomendada(): Unidad | undefined {
  const s = summary();
  const orden = [...AREA_IDS].sort((a, b) => (s.sc[a] ?? AREAS[a].mu - 1) - (s.sc[b] ?? AREAS[b].mu - 1));
  for (const a of orden) { const u = unidadesDe(a).find((x) => estado(x).nivel !== 'dominada'); if (u) return u; }
  return undefined;
}

/* ───────── Hoy ───────── */
interface Accion { t: string; por: string; href: string; corto: string }
export function hoy(): HTMLElement {
  const dg = diagEstado(), d = load();
  return !d.answers.length && dg.estado === 'nuevo' && !simulacroEnCurso() ? bienvenida() : tablero();
}

function bienvenida(): HTMLElement {
  return h('div', {},
    h('section', { class: 'hero' },
      h('div', {}, h('h1', {}, 'Prepárate para el Saber 11'),
        h('p', { class: 'lede' }, 'Primero vemos cómo vas en cada área. Con eso te proponemos qué estudiar primero, con explicaciones paso a paso, laboratorios y preguntas tipo examen.'),
        h('div', { class: 'cta' }, h('a', { class: 'btn primary big', href: '#/diag?empezar=1' }, 'Conocer mi nivel'), h('a', { class: 'btn', href: '#/aprender' }, 'Explorar temas sin diagnóstico')),
        h('p', { class: 'fine' }, `El diagnóstico tiene ${DIAG_MAX} preguntas, tres por área, y toma unos 20 minutos. No es una nota oficial: al final ves tu nivel estimado por área y qué estudiar primero. Puedes salir y seguir después.`)),
      hero()));
}

/** Acciones posibles en orden de prioridad, solo con datos reales. La primera es la acción principal. */
function acciones(): Accion[] {
  const out: Accion[] = [], dg = diagEstado(), due = dueCards().length, rec = recomendada(), s = summary(), sim = simulacroEnCurso();
  if (sim) out.push({ t: `Continuar el simulacro «${sim.nombre}»`, por: 'Tienes un intento guardado sin entregar.', href: `#/simulacro/${sim.id}`, corto: 'Continuar el simulacro' });
  if (dg.estado === 'curso') out.push({ t: `Continuar diagnóstico (pregunta ${dg.respuestas.length + 1} de ${DIAG_MAX})`, por: 'Al terminarlo te proponemos una ruta según tu nivel en cada área.', href: '#/diag?empezar=1', corto: 'Continuar el diagnóstico' });
  if (due) out.push({ t: `Repasar ${due} ${due === 1 ? 'pregunta' : 'preguntas'}`, por: 'Son preguntas que toca recordar hoy, sobre todo las que fallaste.', href: '#/sesion?modo=repaso', corto: `Repasar ${due} ${due === 1 ? 'pregunta' : 'preguntas'}` });
  if (dg.estado === 'nuevo' && !dg.algunaVez) out.push({ t: 'Conocer mi nivel', por: `Un diagnóstico de ${DIAG_MAX} preguntas para ordenar tus temas.`, href: '#/diag', corto: 'Hacer el diagnóstico' });
  if (rec) {
    const e = estado(rec), medida = s.sc[rec.area] !== undefined;
    out.push({ t: `${e.nivel === 'curso' ? 'Continuar con' : 'Empezar'} ${rec.titulo}`, por: medida ? `Es el siguiente tema sin dominar de ${AREAS[rec.area].nombre}, tu área con el puntaje estimado más bajo.` : `Es el siguiente tema sin dominar de ${AREAS[rec.area].nombre}, un área que aún no hemos medido.`, href: `#/unidad/${rec.id}`, corto: `Estudiar ${rec.titulo}` });
  }
  if (mcs().length) out.push({ t: 'Hacer una práctica de 8 preguntas', por: 'Preguntas de todas las áreas, ajustadas a tu nivel.', href: '#/sesion', corto: 'Práctica mixta' });
  out.push({ t: 'Explorar los temas', por: 'Elige libremente qué estudiar.', href: '#/aprender', corto: 'Explorar los temas' });
  return out.filter((a, i) => out.findIndex((b) => b.href === a.href) === i);
}

function tablero(): HTMLElement {
  const d = load(), s = summary(), [principal, ...resto] = acciones(), otras = resto.slice(0, 2);
  const falta = d.examDay ? d.examDay - day() : null;
  const medidas = AREA_IDS.filter((a) => s.sc[a] !== undefined).length;
  const resumen = [
    d.streak.count ? `${d.streak.count} ${d.streak.count === 1 ? 'día' : 'días'} seguidos estudiando` : null,
    medidas === AREA_IDS.length && s.global !== null ? `puntaje global estimado: ${s.global} de 500 (± ${Math.round(s.gse)}, orientativo)` : 'aún no tenemos suficiente información para estimar tu puntaje global',
    falta !== null && falta >= 0 ? `faltan ${falta} días para el examen` : null,
  ].filter(Boolean).join(' · ');
  return h('div', {},
    h('section', { class: 'hoymain', 'aria-labelledby': 'hoy-t' },
      h('p', { class: 'eyebrow' }, 'Tu siguiente paso'),
      h('h1', { id: 'hoy-t' }, principal.t),
      h('p', { class: 'lede' }, principal.por),
      h('a', { class: 'btn primary big', href: principal.href }, principal.corto)),
    otras.length ? h('nav', { class: 'hoyalt', 'aria-label': 'Otras opciones' }, h('span', {}, 'También puedes:'), ...otras.map((a) => h('a', { href: a.href }, a.corto))) : null,
    h('p', { class: 'hoyres' }, resumen.charAt(0).toUpperCase() + resumen.slice(1) + '. ', h('a', { href: '#/panel' }, 'Ver tu progreso')));
}

/* ───────── Aprender ───────── */
export function aprender(): HTMLElement {
  const sel = query().get('area') as AreaId | null;
  const areas = sel && AREAS[sel] ? [sel] : AREA_IDS;
  // Las preguntas oficiales solo llegan a QUESTIONS cuando VITE_ICFES=1;
  // por eso esta biblioteca desaparece por completo en el build publicado normal.
  const oficiales = QUESTIONS.filter((q) => q.origen === 'icfes');
  const banco = oficiales.length ? h('section', { class: 'official-bank' },
    h('div', { class: 'sectionhead' }, h('h2', {}, 'Preguntas oficiales'), h('span', { class: 'tag' }, `${oficiales.length} preguntas · ${UNIDADES.filter((u) => u.id.startsWith('u-icfes-')).length} rutas · ${SIMULACROS_ALL.filter((s) => s.id.startsWith('sim-icfes-')).length} simulacros`)),
    h('p', { class: 'fine' }, 'Abre un área y entra a cualquier pregunta para ver su explicación pedagógica completa.'),
    ...areas.filter((a) => oficiales.some((q) => q.area === a)).map((a) => {
      const qs = oficiales.filter((q) => q.area === a);
      return h('details', { class: 'official-area' }, h('summary', {}, h('b', {}, AREAS[a].nombre), h('small', {}, `${qs.length} preguntas`)),
        h('div', { class: 'official-question-list' }, ...qs.map((q) => h('a', { class: 'path', href: `#/pregunta/${q.id}` },
          h('b', {}, q.id.toUpperCase()), h('span', {}, q.enunciado.replace(/\s+/g, ' ').slice(0, 180) + (q.enunciado.length > 180 ? '…' : ''))))));
    })) : null;
  const chips = h('div', { class: 'chips filters', role: 'group', 'aria-label': 'Filtrar por área' },
    h('a', { class: 'chip', href: '#/aprender', 'aria-pressed': String(!sel) }, 'Todas'), ...AREA_IDS.map((a) => h('a', { class: 'chip', href: `#/aprender?area=${a}`, 'aria-pressed': String(sel === a) }, AREAS[a].nombre)));
  const rec = recomendada();
  return h('div', {},
    head('Aprender', 'Elige un tema y estúdialo en tres pasos: míralo en el laboratorio, léelo y practícalo con preguntas. Si no sabes cuál, empieza por el recomendado.'),
    rec && !sel ? h('a', { class: 'startcard', href: `#/unidad/${rec.id}` }, h('small', {}, 'Tu siguiente tema'), h('b', {}, rec.titulo), h('span', {}, `${AREAS[rec.area].nombre} · unos ${rec.min} minutos`), h('i', { class: 'go' }, 'Empezar →')) : null,
    chips,
    banco,
    ...areas.map((a) => {
      const us = unidadesDe(a), hechos = us.filter((u) => estado(u).nivel === 'dominada').length;
      return h('details', { class: 'areasec', open: !!sel || (rec ? rec.area === a : a === areas[0]) },
        h('summary', {}, h('h2', {}, AREAS[a].nombre), h('small', {}, `${hechos} de ${us.length} dominados`), h('span', { class: 'areabar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(100 * hechos / Math.max(1, us.length))}%` }))),
        h('div', { class: 'unitgrid' }, ...us.map((u) => tarjeta(u, rec?.id === u.id))));
    }),
    h('p', { class: 'fine' }, 'También puedes ', h('a', { href: '#/sims' }, 'ver todos los laboratorios'), ' sueltos.'));
}

function tarjeta(u: Unidad, recomendado: boolean): HTMLElement {
  const e = estado(u);
  return h('a', { class: `unit n-${e.nivel}`, href: `#/unidad/${u.id}` },
    h('div', { class: 'ubadges' }, recomendado ? h('span', { class: 'rec' }, 'Recomendado') : null, e.nivel === 'nueva' ? null : h('span', { class: `est ${e.nivel}` }, ETQ[e.nivel])),
    h('h3', {}, u.titulo), h('p', {}, u.resumen),
    h('div', { class: 'usteps' }, tieneSim(u) ? h('span', { class: e.lab ? 'ok' : '' }, 'Laboratorio') : null, tieneLeccion(u) ? h('span', { class: e.lec ? 'ok' : '' }, 'Lección') : null, h('span', { class: e.hechas === e.total ? 'ok' : '' }, `${e.hechas}/${e.total} preguntas`)),
    h('div', { class: 'bar thin' }, h('i', { style: `width:${(e.ok / e.total) * 100}%` })));
}

/* ───────── Unidad ───────── */
export function unidadPage(id: string, modo?: string): HTMLElement {
  const u = unidad(id);
  if (!u) return h('div', {}, head('Tema no encontrado', 'Puede que el enlace sea antiguo o que este contenido no esté activo.'), h('a', { class: 'btn primary', href: '#/aprender' }, 'Ver los temas'));
  if (modo === 'practica') {
    const qs = preguntasDe(u);
    if (!qs.length) return h('div', {}, head(u.titulo, 'Este tema todavía no tiene preguntas para practicar.'), h('a', { class: 'btn primary', href: `#/unidad/${u.id}` }, `Volver a ${u.titulo}`));
    return gate(() => sesion({ titulo: u.titulo, volver: `#/unidad/${u.id}`, preguntas: qs, tema: u.titulo }));
  }
  const e = estado(u), pasos: { n: string; t: string; d: string; hecho: boolean; marca: string; href: string; cta: string }[] = [];
  // Orden pedagógico: entiende → explora → practica. Solo aparecen los pasos que el tema tiene de verdad.
  if (tieneLeccion(u)) pasos.push({ n: 'Entiende', t: 'Lección', d: 'La idea en lenguaje sencillo, con un ejemplo cotidiano, un dato real, un gráfico, la versión formal y el error típico.', hecho: e.lec, marca: 'Leída', href: hrefLeccion(u), cta: e.lec ? 'Leer otra vez' : 'Leer la lección' });
  if (tieneSim(u)) pasos.push({ n: 'Explora', t: 'Laboratorio', d: 'Cambia un valor, predice qué pasará y compruébalo.', hecho: e.lab, marca: 'Visto', href: hrefLab(u), cta: e.lab ? 'Abrir otra vez' : 'Abrir el laboratorio' });
  const dominada = e.total > 0 && e.hechas === e.total && e.ok / e.total >= 0.8;
  if (e.total) pasos.push({ n: 'Practica', t: `Preguntas · ${e.hechas} de ${e.total} respondidas`, d: 'Primero la intentas tú; si lo necesitas, pides una pista o la explicación paso a paso.', hecho: dominada, marca: 'Dominado', href: `#/unidad/${u.id}/practica`, cta: e.hechas ? 'Practicar otra vez' : 'Empezar a practicar' });
  const sig = pasos.find((p) => !p.hecho);
  return h('div', {},
    h('div', { class: 'pagehead' }, h('p', { class: 'eyebrow' }, AREAS[u.area].nombre), h('h1', {}, u.titulo), h('p', { class: 'lede' }, u.resumen), h('p', { class: 'fine' }, `Estado: ${ETQ[e.nivel]}${u.min ? ` · unos ${u.min} minutos` : ''}`)),
    pasos.length ? h('ol', { class: 'ustages' }, ...pasos.map((p, i) => h('li', { class: `${p.hecho ? 'done' : ''} ${p === sig ? 'now' : ''}` },
      h('span', { class: 'mk', 'aria-hidden': 'true' }, p.hecho ? '✓' : String(i + 1)),
      h('div', {}, h('small', {}, p.n + (p.hecho ? ` · ${p.marca}` : '')), h('b', {}, p.t), h('p', {}, p.d), h('a', { class: `btn ${p === sig ? 'primary' : ''}`, href: p.href }, p.cta))))) : h('p', {}, 'Este tema todavía no tiene lección, laboratorio ni preguntas.'),
    sig ? null : h('div', { class: 'box trick' }, h('span', { class: 'hand' }, 'Tema dominado'), h('p', { style: 'margin:6px 0 0' }, 'Respondiste todas sus preguntas y acertaste al menos 8 de cada 10. Para no olvidarlo, volverá en tus repasos.'), h('a', { class: 'btn primary', href: '#/' }, 'Ver mi siguiente paso')));
}

/* ───────── Practicar (menú) ───────── */
export function practicar(): HTMLElement {
  const due = dueCards().length;
  const op = (href: string, ic: string, t: string, d: string, tag?: string) => h('a', { class: 'path', href }, icon(ic), h('b', {}, t, tag ? h('em', { class: 'tag2' }, tag) : null), h('span', {}, d));
  return h('div', {}, head('Practicar', 'Aquí pones a prueba lo aprendido: práctica según tu nivel, simulacros cronometrados o el diagnóstico. Si apenas empiezas, hazlo primero.'),
    h('div', { class: 'paths' },
      op('#/sesion', 'pencil', 'Sesión de práctica', '8 preguntas adaptadas a tu nivel. Dura unos 15 minutos y termina con un resumen.', due ? `${due} repasos pendientes` : undefined),
      op('#/simulacro', 'clock', 'Simulacros', 'Pruebas completas como el examen real: tiempo por sección, sin ayudas y con puntaje estimado.'),
      op('#/diag', 'target', 'Repetir el diagnóstico', '15 preguntas para actualizar tu nivel en cada área.'),
      op('#/contenido', 'book', 'Todo el contenido', 'Entra directo a cualquier simulacro, laboratorio, lección o pregunta, sin seguir la ruta.'),
      op('#/extras', 'ruler', 'Actividades', 'Lectura, inglés, ciudadanía y línea de tiempo para practicar sueltos.')),
    h('h2', {}, 'Practicar una sola materia'),
    h('div', { class: 'chips' }, ...AREA_IDS.map((a) => h('a', { class: 'chip', href: `#/sesion?area=${a}` }, AREAS[a].nombre))),
    h('h2', {}, 'Simulacros disponibles'), simulacroTarjetas());
}

/* ───────── Sesión de preguntas con resumen ───────── */
interface SesionOpts { titulo: string; volver: string; preguntas?: Question[]; total?: number; repaso?: boolean; area?: AreaId; tema?: string }
export function sesion(o: SesionOpts): HTMLElement {
  const root = h('div'), res: { q: Question; ok: boolean }[] = [], visto = new Set<string>();
  const total = o.preguntas?.length ?? o.total ?? 8;
  let n = 0;
  const elegir = (): Question | undefined => {
    if (o.preguntas) return o.preguntas[n];
    const due = dueCards().map((id) => QUESTIONS.find((q) => q.id === id)).filter((q): q is Question => !!q && !visto.has(q.id));
    if (due.length && (!o.area || due[0].area === o.area)) return due[0];
    const s = summary(), orden = [...AREA_IDS].sort((a, b) => (s.sc[a] ?? 0) - (s.sc[b] ?? 0));
    const area = o.area ?? orden[n % 3];
    const th = ((s.sc[area] ?? AREAS[area].mu) - AREAS[area].mu) / AREAS[area].sigma;
    return pickItem(th, mcs(area).filter((x) => !visto.has(x.id)).map((x) => ({ x, item: itemOf(x) })), rnd)?.x ?? mcs().find((x) => !visto.has(x.id));
  };
  let soltar: (() => void) | null = null;
  function paso() {
    soltar?.(); soltar = null;
    const q = elegir();
    if (!q || n >= total) return fin();
    visto.add(q.id);
    const ultima = n + 1 >= total;
    const sig = h('button', { class: 'btn next', type: 'button', disabled: true, onclick: () => { n++; paso(); } }, ultima ? 'Ver resumen' : 'Siguiente pregunta') as HTMLButtonElement;
    const barra = h('div', { class: 'sesionbar' }, h('a', { class: 'btn sm', href: o.volver }, o.tema ? `Salir a ${o.tema}` : 'Salir'), h('div', { class: 'sinfo' }, h('b', {}, o.titulo), ruler(total, n), h('span', {}, `Pregunta ${n + 1} de ${total}`)), sig);
    const hint = h('p', { class: 'sighint', role: 'status' }, '') as HTMLElement;
    hint.hidden = true;
    let hecha = false;
    const listo = (ok: boolean, nota?: string) => { if (hecha) return; hecha = true; res.push({ q, ok }); record(q, ok, 'prac'); syncSoon(); sig.disabled = false; sig.classList.add('primary'); hint.textContent = nota ?? ''; hint.hidden = !nota; };
    // Ver la solución antes de responder cuenta como intento asistido: no suma acierto y la pregunta vuelve en los repasos.
    const alVer = () => { if (!hecha) listo(false, 'Viste la solución antes de responder: no cuenta como acierto y esta pregunta volverá en tus repasos.'); };
    document.addEventListener('hoja:fin', alVer, { once: true });
    soltar = () => document.removeEventListener('hoja:fin', alVer);
    root.replaceChildren(barra, hint, renderQuestion(q, (ok) => { listo(ok); sig.focus({ preventScroll: true }); }));
  }
  function fin() {
    soltar?.(); soltar = null;
    const ok = res.filter((r) => r.ok).length, mal = res.filter((r) => !r.ok);
    const corto = res.length < total && !o.preguntas ? h('p', { class: 'fine' }, `No hay más preguntas nuevas disponibles: hiciste ${res.length} de ${total}.`) : null;
    const desdeTema = o.volver.startsWith('#/unidad/');
    root.replaceChildren(head('Sesión terminada', o.titulo),
      res.length ? h('div', { class: 'bigscore' }, h('b', {}, `${ok} de ${res.length}`), h('span', {}, ok === res.length ? 'correctas: todas bien' : 'correctas')) : h('p', {}, 'No respondiste preguntas en esta sesión.'),
      ...(corto ? [corto] : []),
      ...(mal.length ? [h('div', { class: 'box' }, h('h2', { style: 'font-size:1.2rem' }, 'Para revisar'), h('ul', {}, ...mal.map((r) => h('li', {}, h('a', { href: `#/pregunta/${r.q.id}` }, `${AREAS[r.q.area].nombre}: `, h('span', { html: r.q.enunciado.replace(/\s+/g, ' ').slice(0, 90) + '…' }))))), h('p', { class: 'fine' }, 'Estas preguntas volverán en tus repasos.'))] : []),
      h('div', { class: 'row' },
        desdeTema ? h('a', { class: 'btn primary', href: o.volver }, `Volver a ${o.tema ?? 'el tema'}`) : h('a', { class: 'btn primary', href: '#/' }, 'Ver mi siguiente paso'),
        desdeTema ? null : h('button', { class: 'btn', type: 'button', onclick: () => go(location.hash.slice(1) || '/sesion') }, 'Hacer otra sesión')));
  }
  paso();
  return root;
}
export function sesionGeneral(repaso = false): HTMLElement {
  const a = query().get('area') as AreaId | null, area = a && AREAS[a] ? a : undefined;
  return gate(() => sesion({ titulo: repaso ? 'Repaso' : area ? `Práctica de ${AREAS[area].nombre}` : 'Práctica mixta', volver: '#/practicar', total: 8, repaso, area }));
}
void UNIDADES;
