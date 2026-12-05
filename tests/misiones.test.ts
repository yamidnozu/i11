import { describe, it, expect, beforeAll } from 'vitest';
import { registerAll } from '../src/sims';
import { getSim } from '../src/core/registry';
import { MISIONES, correr, cumple, paramsDe, preguntaDe, muestrear } from '../src/content/misiones';
import { validateQuestion } from '../src/content/schema';
import { QUESTIONS } from '../src/content';

/**
 * Cada misión es una pregunta tipo Saber 11 que debe ser verdad según la simulación:
 * la respuesta correcta se cumple, y si las opciones son valores, solo el de la correcta cumple la meta.
 */
describe('misiones de laboratorio', () => {
  beforeAll(() => registerAll());
  it('hay al menos un laboratorio con misiones', () => expect(MISIONES.length).toBeGreaterThan(0));
  it('los códigos de las preguntas no chocan con el banco ni entre laboratorios', () => {
    const banco = new Set(QUESTIONS.map((q) => q.id.slice(0, 3)));
    for (const lab of MISIONES) expect(banco.has(lab.codigo), `«${lab.codigo}» ya lo usa el banco`).toBe(false);
    expect(new Set(MISIONES.map((l) => l.codigo)).size).toBe(MISIONES.length);
  });
  for (const lab of MISIONES) {
    describe(lab.sim, () => {
      it('el laboratorio, las series y los controles existen', () => {
        const cfg = getSim(lab.sim)!;
        expect(cfg, `no existe ${lab.sim}`).toBeTruthy();
        const keys = cfg.params.map((p) => p.key);
        const series = Object.keys(correr(cfg, paramsDe(cfg, lab, lab.misiones[0]), 0.1)[0]);
        for (const a of lab.escena.actores) expect(series, `serie «${a.serie}»`).toContain(a.serie);
        for (const k of Object.keys(lab.base ?? {})) expect(keys).toContain(k);
        expect(new Set(lab.misiones.map((m) => m.id)).size).toBe(lab.misiones.length);
        for (const m of lab.misiones) {
          for (const k of Object.keys(m.params ?? {})) expect(keys, `${m.id}: control «${k}»`).toContain(k);
          if (m.porOpcion) expect(keys).toContain(m.porOpcion.param);
        }
      });
      for (const m of lab.misiones) {
        it(`pregunta «${m.id}»`, () => {
          const cfg = getSim(lab.sim)!;
          const q = preguntaDe(cfg, lab, m);
          expect(validateQuestion(q), 'la pregunta debe ser válida como las del banco').toEqual([]);
          expect(m.opciones).toHaveLength(4);
          expect(m.distractores).toHaveLength(4);
          m.distractores.forEach((d, i) => (i === m.correcta ? expect(d).toBe('') : expect(d.trim().length, `falta el porqué de la ${'ABCD'[i]}`).toBeGreaterThan(20)));
          expect(m.explicacion.trim().length).toBeGreaterThan(40);
          if (m.porOpcion) {
            const ok = m.porOpcion.valores.map((v) => cumple(correr(cfg, paramsDe(cfg, lab, m, { [m.porOpcion!.param]: v }), m.duracion), m.meta!));
            expect(ok, 'solo la opción correcta debe cumplir la meta').toEqual(ok.map((_, i) => i === m.correcta));
          } else {
            expect(cumple(correr(cfg, paramsDe(cfg, lab, m), m.duracion), m.resultado!), 'la simulación no muestra lo que dice la respuesta correcta').toBe(true);
          }
        });
      }
    });
  }
  it('la tabla de «tabla-zorros» trae los datos que cita la explicación', () => {
    const lab = MISIONES.find((x) => x.sim === 'bio.lotka')!, cfg = getSim('bio.lotka')!, m = lab.misiones.find((x) => x.id === 'tabla-zorros')!;
    const f = muestrear(correr(cfg, paramsDe(cfg, lab, m), 3), 1, 3).map((x) => [Math.round(x.presas), Math.round(x.depredadores)]);
    expect(f).toEqual([[10, 10], [11, 7], [16, 6], [25, 5]]);
  });
});
