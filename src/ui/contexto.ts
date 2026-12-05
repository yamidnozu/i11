import { query } from './nav';
import { unidad, tieneSim, tieneLeccion, type Unidad } from '../content/unidades';

/**
 * Contexto de tema: al entrar a un laboratorio o lección desde un tema se añade `?u=<id del tema>`.
 * Solo se acepta si el tema existe y de verdad contiene ese laboratorio o esa lección.
 */
export function temaDe(tipo: 'sim' | 'les', id: string): Unidad | undefined {
  const u = unidad(query().get('u') ?? '');
  return u && (tipo === 'sim' ? u.sim === id : u.leccion === id) ? u : undefined;
}
export const hrefLeccion = (u: Unidad) => `#/leccion/${u.leccion}?u=${u.id}`;
export const hrefLab = (u: Unidad) => `#/sim/${u.sim}?u=${u.id}`;
export const hrefPractica = (u: Unidad) => `#/unidad/${u.id}/practica`;

/** Orden de los pasos de un tema: entiende (lección) → explora (laboratorio) → practica. Solo los que existen. */
export function siguientePaso(u: Unidad, desde: 'les' | 'sim'): { href: string; texto: string } {
  if (desde === 'les' && tieneSim(u)) return { href: hrefLab(u), texto: 'Seguir: explorar en el laboratorio' };
  return { href: hrefPractica(u), texto: 'Seguir: practicar con preguntas' };
}
export { tieneSim, tieneLeccion };
