import type { Params, SimConfig } from '../core/types';
import type { Figura, Question } from './schema';
import { defaults } from '../core/thumb';

/**
 * Misiones de laboratorio: cada una es una pregunta tipo Saber 11 (contexto, tabla o gráfica, opciones A–D,
 * explicación y por qué falla cada distractor) que después se comprueba en el laboratorio.
 * Se escriben en `content/misiones/<id del laboratorio>.json`; formato en `content/README.md`.
 * Las tablas y gráficas salen de la simulación, y las pruebas comprueban que la respuesta correcta sea lo que pasa.
 */
export interface Actor { serie: string; nombre: string; emoji: string; color?: string }
export interface Resultado {
  /** Serie de la simulación (clave de `sample`). */
  serie?: string;
  /** Qué hace la serie entre el inicio y el final. */
  es?: 'sube' | 'baja' | 'igual' | 'oscila';
  /** Para «igual»: diferencia máxima entre el mayor y el menor valor. */
  tol?: number;
  /** La primera serie llega a su máximo antes que la segunda. */
  pico?: [string, string];
}
/** Tabla o gráfica del enunciado, calculada con la simulación. */
export interface FiguraMision { tipo: 'tabla' | 'grafica'; hasta: number; cada?: number; cols?: string[]; titulo?: string; pie?: string }
export interface Mision {
  id: string;
  /** Competencia del Saber 11 que trabaja (Uso comprensivo del conocimiento científico, Explicación de fenómenos o Indagación). */
  competencia: string;
  nivel: 1 | 2 | 3 | 4;
  contexto: string;
  figura?: FiguraMision;
  pregunta: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
  /** Por qué es incorrecta cada opción; vacío en la correcta. */
  distractores: string[];
  params?: Params;
  /** Tiempo de simulación que se muestra al comprobar. */
  duracion: number;
  /** Lo que la simulación debe mostrar para que la respuesta correcta sea cierta. */
  resultado?: Resultado;
  /** Si cada opción es un valor de un control: al comprobar se prueba cada uno; solo el de la correcta cumple `meta`. */
  porOpcion?: { param: string; valores: number[] };
  meta?: Resultado;
  /** Qué mirar al comprobar en el laboratorio. */
  comprobar: string;
}
export interface Escena { tipo: 'poblaciones'; lugar?: string; tiempo?: string; actores: Actor[] }
export interface MisionesLab { sim: string; /** Tres letras para los id de sus preguntas (`lot-001`); no debe usarlas el banco. */ codigo: string; titulo: string; intro: string; unidad?: string; escena: Escena; base?: Params; misiones: Mision[]; cierre?: string }

const mm = import.meta.glob('../../content/misiones/*.json', { eager: true, import: 'default' }) as Record<string, MisionesLab>;
export const MISIONES: MisionesLab[] = Object.values(mm);
const porSim = new Map(MISIONES.map((m) => [m.sim, m]));
export const misionesDe = (simId: string) => porSim.get(simId);

export type Fila = Record<string, number>;
export const paramsDe = (cfg: SimConfig, lab: MisionesLab, m: Mision, extra: Params = {}): Params => ({ ...defaults(cfg), ...lab.base, ...m.params, ...extra });

/** Corre la simulación sin dibujar y devuelve una fila por paso (incluye `t`). Para al terminar la simulación. */
export function correr(cfg: SimConfig, p: Params, duracion: number, dt = 0.02): Fila[] {
  let s = cfg.logic.init(p);
  const fila = (st: unknown): Fila => ({ t: (st as { t?: number }).t ?? 0, ...(cfg.logic.sample?.(st as never) ?? {}) });
  const out = [fila(s)];
  const n = Math.round(duracion / dt);
  for (let i = 0; i < n && cfg.logic.step && !cfg.logic.done?.(s, p); i++) { s = cfg.logic.step(s, p, dt); out.push(fila(s)); }
  return out;
}

/** ¿La simulación cumple lo que dice la misión? */
export function cumple(filas: Fila[], r: Resultado): boolean {
  if (r.pico) {
    const t = (k: string) => filas.reduce((a, f) => (f[k] > a[k] ? f : a), filas[0]).t;
    return t(r.pico[0]) < t(r.pico[1]);
  }
  if (!r.serie || !r.es) return false;
  const v = filas.map((f) => f[r.serie!]), a = v[0], z = v[v.length - 1];
  const max = Math.max(...v), min = Math.min(...v);
  switch (r.es) {
    case 'sube': return z > a * 1.05;
    case 'baja': return z < a * 0.95;
    case 'igual': return max - min <= (r.tol ?? 1);
    case 'oscila': {
      let cambios = 0, dir = 0;
      for (let i = 1; i < v.length; i++) { const d = Math.sign(v[i] - v[i - 1]); if (d && dir && d !== dir) cambios++; if (d) dir = d; }
      return cambios >= 2 && max - min > 0.2 * Math.max(Math.abs(a), 1);
    }
  }
}

/** Filas en los instantes 0, cada, 2·cada… hasta `hasta`. */
export function muestrear(filas: Fila[], cada: number, hasta: number): Fila[] {
  const out: Fila[] = [];
  for (let t = 0; t <= hasta + 1e-9; t += cada) out.push(filas.reduce((a, f) => (Math.abs(f.t - t) < Math.abs(a.t - t) ? f : a), filas[0]));
  return out;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Gráfica de líneas en blanco y negro, como en el cuadernillo: una línea continua y otra punteada. */
function svgGrafica(filas: Fila[], lab: MisionesLab, f: FiguraMision): string {
  const W = 520, H = 270, pl = 46, pr = 18, pt = 34, pb = 44, act = lab.escena.actores;
  const vis = filas.filter((x) => x.t <= f.hasta + 1e-9);
  const top = Math.ceil((Math.max(...vis.flatMap((x) => act.map((a) => x[a.serie]))) * 1.1) / 10) * 10;
  const X = (t: number) => pl + (t / f.hasta) * (W - pl - pr), Y = (v: number) => H - pb - (v / top) * (H - pt - pb);
  const paso = f.hasta > 8 ? 2 : 1, ticks: string[] = [];
  for (let t = 0; t <= f.hasta + 1e-9; t += paso) ticks.push(`<line x1="${X(t)}" y1="${H - pb}" x2="${X(t)}" y2="${H - pb + 5}" stroke="currentColor"/><text x="${X(t)}" y="${H - pb + 18}" text-anchor="middle">${t}</text>`);
  for (let v = 0; v <= top; v += top / 4) ticks.push(`<line x1="${pl - 5}" y1="${Y(v)}" x2="${W - pr}" y2="${Y(v)}" stroke="currentColor" stroke-opacity="${v ? 0.15 : 1}"/><text x="${pl - 8}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`);
  const lineas = act.map((a, k) => `<polyline fill="none" stroke="currentColor" stroke-width="2.4" ${k ? 'stroke-dasharray="7 5"' : ''} points="${vis.map((x) => `${X(x.t).toFixed(1)},${Y(x[a.serie]).toFixed(1)}`).join(' ')}"/>`);
  const ley = act.map((a, k) => `<line x1="${pl + 10 + k * 150}" y1="14" x2="${pl + 44 + k * 150}" y2="14" stroke="currentColor" stroke-width="2.4" ${k ? 'stroke-dasharray="7 5"' : ''}/><text x="${pl + 50 + k * 150}" y="18">${esc(a.nombre)}</text>`);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;font:13px system-ui,sans-serif;fill:currentColor" xmlns="http://www.w3.org/2000/svg"><line x1="${pl}" y1="${pt - 6}" x2="${pl}" y2="${H - pb}" stroke="currentColor"/>${ticks.join('')}${lineas.join('')}${ley.join('')}<text x="${(pl + W - pr) / 2}" y="${H - 6}" text-anchor="middle">Tiempo (${esc(lab.escena.tiempo ?? '')})</text><text x="12" y="${(pt + H - pb) / 2}" text-anchor="middle" transform="rotate(-90 12 ${(pt + H - pb) / 2})">Número de individuos</text></svg>`;
}

export function figuraDe(cfg: SimConfig, lab: MisionesLab, m: Mision): Figura | undefined {
  const f = m.figura;
  if (!f) return undefined;
  const filas = correr(cfg, paramsDe(cfg, lab, m), f.hasta);
  const act = lab.escena.actores;
  if (f.tipo === 'tabla') {
    const cols = f.cols ?? [`Tiempo (${lab.escena.tiempo ?? ''})`, ...act.map((a) => a.nombre)];
    return { tipo: 'tabla', cols, filas: muestrear(filas, f.cada ?? 1, f.hasta).map((x) => [String(Math.round(x.t)), ...act.map((a) => String(Math.round(x[a.serie])))]), alt: f.titulo ?? 'Tabla de datos', pie: f.pie };
  }
  return { tipo: 'svg', svg: svgGrafica(filas, lab, f), alt: f.titulo ?? `Gráfica de ${act.map((a) => a.nombre.toLowerCase()).join(' y ')} con el tiempo`, pie: f.pie };
}

/** La misión como pregunta del banco (misma vista y misma retroalimentación que la práctica). */
export function preguntaDe(cfg: SimConfig, lab: MisionesLab, m: Mision): Question {
  const fig = figuraDe(cfg, lab, m);
  return {
    id: `${lab.codigo}-${String(lab.misiones.indexOf(m) + 1).padStart(3, '0')}`, area: cfg.area, evidencia: cfg.evidencias[0] ?? '', nivel: m.nivel, competencia: m.competencia,
    enunciado: `${m.contexto}\n\n${m.pregunta}`, opciones: m.opciones, correcta: m.correcta, explicacion: m.explicacion, distractores: m.distractores,
    figuras: fig ? [fig] : undefined, origen: 'propio',
  };
}
