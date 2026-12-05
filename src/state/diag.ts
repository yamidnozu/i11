import { load, type Answer } from './store';

/** Estado del diagnóstico. Las respuestas ya viven en `saber11.v1`; aquí solo se guarda dónde empieza el intento actual. */
const KEY = 'saber11.diag';
export const DIAG_MAX = 15;
interface Marca { inicio: number; fin?: boolean; previo?: boolean; elegidas?: Record<string, number> }
export type DiagEstado = 'nuevo' | 'curso' | 'hecho';

const lee = (): Marca | null => { try { const s = localStorage.getItem(KEY); return s ? (JSON.parse(s) as Marca) : null; } catch { return null; } };
const escribe = (m: Marca) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* sin almacenamiento */ } };

export function diagEstado(): { estado: DiagEstado; respuestas: Answer[]; algunaVez: boolean; elegidas: Record<string, number> } {
  const m = lee(), r = load().answers.slice(m?.inicio ?? 0).filter((a) => a.mode === 'diag');
  // Sin marca: datos anteriores a esta versión. Se toma todo el historial de diagnóstico.
  const estado: DiagEstado = m?.fin || r.length >= DIAG_MAX ? 'hecho' : r.length ? 'curso' : 'nuevo';
  return { estado, respuestas: r, algunaVez: estado === 'hecho' || !!m?.previo, elegidas: m?.elegidas ?? {} };
}
/** Empieza un intento nuevo. Las respuestas anteriores se conservan en el historial. */
export function diagIniciar() { escribe({ inicio: load().answers.length, previo: diagEstado().algunaVez }); }
export function diagElegida(qid: string, i: number) { const m = lee() ?? { inicio: 0 }; escribe({ ...m, elegidas: { ...(m.elegidas ?? {}), [qid]: i } }); }
export function diagTerminar() { const m = lee() ?? { inicio: 0 }; escribe({ ...m, fin: true }); }
