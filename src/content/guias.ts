import type { GuiaPaso, SimConfig } from '../core/types';

/** Guion de exploración de un laboratorio. Formato en `content/README.md` (sección «Guiones de laboratorio»). */
export interface Guion { sim: string; pregunta?: string; claves?: string[]; pasos: GuiaPaso[] }

const gm = import.meta.glob('../../content/guias/*.json', { eager: true, import: 'default' }) as Record<string, Guion>;
export const GUIONES: Guion[] = Object.values(gm);
const porSim = new Map(GUIONES.map((g) => [g.sim, g]));

export const guionDe = (simId: string) => porSim.get(simId);

/** Devuelve el laboratorio con su guion, si tiene. La configuración original no se modifica. */
export function conGuia(cfg: SimConfig): SimConfig {
  const g = porSim.get(cfg.id);
  if (!g) return cfg;
  return { ...cfg, guia: { ...cfg.guia, ...(g.pregunta ? { pregunta: g.pregunta } : {}), ...(g.claves ? { claves: g.claves } : {}), pasos: g.pasos } };
}
