import { describe, it, expect, beforeAll } from 'vitest';
import { registerAll } from '../src/sims';
import { getSim } from '../src/core/registry';
import { defaults, runHeadless } from '../src/core/thumb';
import { evaluateChallenge } from '../src/core/engine';
import { GUIONES } from '../src/content/guias';

/** Cada guion debe apuntar a controles y medidas reales, y cada meta debe poderse lograr sin venir lograda. */
describe('guiones de laboratorio', () => {
  beforeAll(() => registerAll());
  it('hay al menos un guion', () => expect(GUIONES.length).toBeGreaterThan(0));
  for (const g of GUIONES) {
    describe(g.sim, () => {
      it('el laboratorio existe y los controles clave también', () => {
        const cfg = getSim(g.sim);
        expect(cfg, `no existe el laboratorio ${g.sim}`).toBeTruthy();
        const keys = cfg!.params.map((p) => p.key);
        for (const k of g.claves ?? []) expect(keys).toContain(k);
        for (const k of Object.keys(g.controles ?? {})) expect(keys, `control «${k}»`).toContain(k);
        expect(new Set((g.pasos ?? []).map((p) => p.id)).size).toBe((g.pasos ?? []).length);
      });
      it('las medidas y gráficas en palabras apuntan a medidas y gráficas reales', () => {
        const cfg = getSim(g.sim)!;
        const m = runHeadless(cfg, defaults(cfg)).measures;
        for (const k of Object.keys(g.medidas ?? {})) expect(Object.keys(m), `medida «${k}»`).toContain(k);
        const ids = (cfg.graphs ?? []).map((x) => x.id);
        for (const k of Object.keys(g.lecturas ?? {})) expect(ids, `gráfica «${k}»`).toContain(k);
        for (const v of Object.values(g.medidas ?? {})) expect(v.nombre.trim().length).toBeGreaterThan(0);
      });
      for (const p of g.pasos ?? []) {
        it(`paso «${p.id}»`, () => {
          const cfg = getSim(g.sim)!;
          const keys = cfg.params.map((x) => x.key);
          for (const k of [...Object.keys(p.setup ?? {}), ...Object.keys(p.cambio ?? {}), ...(p.controles ?? []), ...Object.keys(p.meta?.solucion ?? {})]) expect(keys, `control «${k}» en ${p.id}`).toContain(k);
          expect(p.titulo && p.pregunta && p.explicacion).toBeTruthy();
          if (p.prediccion) { expect(p.prediccion.opciones.length).toBeGreaterThanOrEqual(2); expect(p.prediccion.correcta).toBeGreaterThanOrEqual(0); expect(p.prediccion.correcta).toBeLessThan(p.prediccion.opciones.length); }
          if (!p.meta) return;
          expect(p.controles?.length, `la meta de ${p.id} necesita controles`).toBeGreaterThan(0);
          const inicio = { ...defaults(cfg), ...p.setup, ...p.cambio };
          const m0 = runHeadless(cfg, inicio).measures;
          for (const c of p.meta.checks) expect(Object.keys(m0), `medida «${c.measure}» en ${p.id}`).toContain(c.measure);
          const ch = { id: p.id, prompt: '', checks: p.meta.checks };
          expect(evaluateChallenge(ch, m0), `la meta de ${p.id} ya viene cumplida`).toBe(false);
          expect(p.meta.solucion, `la meta de ${p.id} necesita una solución de referencia`).toBeTruthy();
          const m1 = runHeadless(cfg, { ...inicio, ...p.meta.solucion }).measures;
          expect(evaluateChallenge(ch, m1), `la solución de ${p.id} no cumple la meta: ${JSON.stringify(m1)}`).toBe(true);
          // La solución solo puede mover los controles que el paso deja activos.
          for (const k of Object.keys(p.meta.solucion!)) expect(p.controles).toContain(k);
        });
      }
    });
  }
});
