import { h } from './dom';
import { renderQuestion } from './question';
import type { SimConfig } from '../core/types';
import { correr, cumple, paramsDe, preguntaDe, type Fila, type Mision, type MisionesLab, type Escena } from '../content/misiones';

/**
 * Misiones de un laboratorio: cada una es una pregunta tipo Saber 11 (la misma vista que la práctica) y,
 * después de responder, «Compruébalo en el laboratorio» muestra la misma situación animada.
 * Las gráficas técnicas, fórmulas y todos los controles quedan en «Laboratorio completo», al final.
 */
const L = ['A', 'B', 'C', 'D'];
const clave = (id: string) => `saber11.mision.${id}`;
interface Avance { i: number; hechas: string[]; aciertos: string[] }
function leer(id: string): Avance {
  try { const v = JSON.parse(localStorage.getItem(clave(id)) ?? ''); if (typeof v?.i === 'number' && Array.isArray(v.hechas)) return { aciertos: [], ...v }; } catch { /* sin avance guardado */ }
  return { i: 0, hechas: [], aciertos: [] };
}
const guardar = (id: string, a: Avance) => { try { localStorage.setItem(clave(id), JSON.stringify(a)); } catch { /* almacenamiento lleno o bloqueado */ } };
const css = (v: string, d: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || d;
const redondo = (v: number) => Math.max(0, Math.round(v));
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Posiciones fijas (pseudoaleatorias) para que cada animal no salte de sitio entre cuadros. */
function puntos(n: number, semilla: number): [number, number][] {
  let s = semilla * 9301 + 49297;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: n }, () => [r(), r()]);
}
const PUNTOS = [puntos(120, 7), puntos(120, 31)];

/** Lienzo que se dibuja al ancho real en pantalla, para que en el celular los dibujos no se encojan. */
function lienzo(w: number, hgt: number, etiqueta: string, alto: (ancho: number) => number) {
  const c = h('canvas', { class: 'mis-canvas', role: 'img', 'aria-label': etiqueta });
  const ctx = c.getContext('2d')!;
  const lz = { c, ctx, w, h: hgt, encajar() {
    const ancho = Math.round(c.clientWidth || w), H = Math.round(alto(ancho)), r = devicePixelRatio || 1;
    if (ancho === lz.w && H === lz.h && c.width === Math.round(ancho * r)) return;
    lz.w = ancho; lz.h = H; c.width = Math.round(ancho * r); c.height = Math.round(H * r); c.style.height = `${H}px`; ctx.setTransform(r, 0, 0, r, 0, 0);
  } };
  c.width = w; c.height = hgt;
  return lz;
}

/** Escena «poblaciones»: cada animal se dibuja uno por uno sobre el lugar. */
function dibujarPoblaciones(lz: ReturnType<typeof lienzo>, esc: Escena, f: Fila, t: number) {
  lz.encajar();
  const { ctx, w, h: H } = lz;
  ctx.clearRect(0, 0, w, H);
  ctx.fillStyle = css('--panel2', '#1C242D');
  ctx.beginPath(); ctx.roundRect(0, 0, w, H, 14); ctx.fill();
  ctx.fillStyle = 'rgba(95,203,154,.10)';
  ctx.beginPath(); ctx.roundRect(0, H * 0.18, w, H * 0.82, [0, 0, 14, 14]); ctx.fill();
  // Un color opaco: con uno transparente, los emojis se dibujan pálidos.
  ctx.fillStyle = '#000'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  esc.actores.forEach((a, k) => {
    const base = Math.max(20, Math.min(32, w / 22)), n = Math.min(redondo(f[a.serie] ?? 0), 120), tam = k ? base * 1.2 : base;
    ctx.font = `${tam}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
    for (let i = 0; i < n; i++) {
      const [px, py] = PUNTOS[k % 2][i];
      const x = 22 + px * (w - 44) + Math.sin(t * 2 + i) * 2, y = H * 0.28 + py * (H * 0.64) + Math.cos(t * 3 + i * 1.7) * 1.5;
      ctx.fillText(a.emoji, x, y);
    }
  });
}

/** Gráfica sencilla: cada grupo es una línea de su color, con su dibujito al final. */
function dibujarGrafica(lz: ReturnType<typeof lienzo>, esc: Escena, filas: Fila[], hasta: number, total: number) {
  lz.encajar();
  const { ctx, w, h: H } = lz, pl = 36, pr = 34, pt = 14, pb = 42;
  const ymax = Math.max(10, ...filas.flatMap((f) => esc.actores.map((a) => f[a.serie] ?? 0))) * 1.1;
  const X = (t: number) => pl + (t / total) * (w - pl - pr), Y = (v: number) => H - pb - (v / ymax) * (H - pt - pb);
  ctx.clearRect(0, 0, w, H);
  const mut = css('--mut', '#97A3B1'), line = css('--line2', 'rgba(128,128,128,.3)');
  ctx.strokeStyle = line; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(pl, pt); ctx.lineTo(pl, H - pb); ctx.lineTo(w - pr, H - pb); ctx.stroke();
  ctx.fillStyle = mut; ctx.font = '12px system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (const v of [0, Math.round(ymax / 2)]) ctx.fillText(String(v), pl - 6, Y(v));
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const paso = total > 8 ? 2 : 1;
  for (let m = 0; m <= total + 1e-9; m += paso) ctx.fillText(String(Math.round(m)), X(m), H - pb + 6);
  ctx.textAlign = 'center'; ctx.fillText(`${esc.tiempo ?? 'tiempo'} →`, (pl + w - pr) / 2, H - pb + 22);
  const vis = filas.filter((f) => f.t <= hasta + 1e-9);
  if (vis.length < 2) return;
  esc.actores.forEach((a, k) => {
    // Como en el cuadernillo: la segunda serie va punteada, así se distinguen también sin color.
    ctx.strokeStyle = a.color ?? css('--acc', '#5CC4D2'); ctx.lineWidth = 3; ctx.setLineDash(k ? [8, 6] : []); ctx.beginPath();
    vis.forEach((f, i) => (i ? ctx.lineTo(X(f.t), Y(f[a.serie])) : ctx.moveTo(X(f.t), Y(f[a.serie])))); ctx.stroke(); ctx.setLineDash([]);
    const u = vis[vis.length - 1];
    ctx.fillStyle = '#000'; ctx.font = '20px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(a.emoji, X(u.t) + 6, Y(u[a.serie]));
  });
}

export function mountMisiones(cfg: SimConfig, lab: MisionesLab, host: HTMLElement, completo: (el: HTMLElement) => void) {
  const esc = lab.escena, total = lab.misiones.length;
  let av = leer(cfg.id);
  if (av.i > total) av = { i: 0, hechas: [], aciertos: [] };
  let anim = 0;

  const escena = lienzo(720, 270, '', (a) => Math.max(240, Math.min(300, a * 0.4)));
  const grafica = lienzo(720, 190, 'Gráfica de los grupos con el tiempo', (a) => Math.max(170, Math.min(210, a * 0.28)));
  const cont = h('div', { class: 'mis-cont' });
  const tiempo = h('div', { class: 'mis-tiempo' });
  const cab = h('div', { class: 'mis-cab' });
  const qhost = h('div', { class: 'mis-q' });
  const botones = h('div', { class: 'mis-botones' });
  const nota = h('p', { class: 'mis-nota' });
  const lugar = h('section', { class: 'mis-lab', 'aria-label': 'Compruébalo en el laboratorio' },
    h('h3', {}, 'Compruébalo en el laboratorio'), nota, h('div', { class: 'mis-panel' }, cont, escena.c, tiempo),
    h('figure', { class: 'mis-graf' }, h('figcaption', {}, esc.actores.map((a, k) => `${a.emoji} ${a.nombre}: línea ${k ? 'punteada' : 'continua'}`).join(' · ')), grafica.c), botones);
  const pie = h('div', { class: 'mis-pie' });
  const completoBox = h('details', { class: 'labsec mis-completo' }, h('summary', {}, 'Laboratorio completo: gráficas, fórmulas y todos los controles'));
  let montado = false;
  completoBox.addEventListener('toggle', () => { if (completoBox.open && !montado) { montado = true; const el = h('div'); completoBox.append(el); completo(el); } });
  host.replaceChildren(h('div', { class: 'mis' }, cab, qhost, lugar, pie), completoBox);

  const contadores = (f: Fila, ini?: Fila) => cont.replaceChildren(...esc.actores.map((a) => {
    const v = redondo(f[a.serie]), v0 = ini ? redondo(ini[a.serie]) : v;
    const flecha = v > v0 ? h('span', { class: 'up' }, `▲ subió ${v - v0}`) : v < v0 ? h('span', { class: 'down' }, `▼ bajó ${v0 - v}`) : null;
    return h('div', { class: 'mis-n' }, h('span', { class: 'mis-emo', 'aria-hidden': 'true' }, a.emoji), h('span', {}, a.nombre), h('b', {}, String(v)), flecha);
  }));
  let redibujar = () => {};
  const pinta = (filas: Fila[], k: number, dur: number) => {
    redibujar = () => pinta(filas, k, dur);
    const f = filas[k];
    dibujarPoblaciones(escena, esc, f, f.t);
    escena.c.setAttribute('aria-label', `${esc.lugar ?? 'Escena'}: ${esc.actores.map((a) => `${redondo(f[a.serie])} ${a.nombre.toLowerCase()}`).join(' y ')}`);
    contadores(f, filas[0]);
    const n = Math.round(f.t), u = esc.tiempo ?? '';
    tiempo.textContent = f.t < 0.05 ? 'Al empezar' : n === 1 ? `Ha pasado 1 ${u.replace(/es$|s$/, '')}` : `Han pasado ${n} ${u}`.trim();
    dibujarGrafica(grafica, esc, filas, f.t, dur);
  };
  /** Anima la simulación de principio a fin y luego llama a `fin`. */
  const reproducir = (filas: Fila[], dur: number, fin: () => void) => {
    cancelAnimationFrame(anim);
    const ms = quieto() ? 0 : Math.min(6500, Math.max(1800, dur * 550)), t0 = performance.now();
    const cuadro = (now: number) => {
      // El primer cuadro puede traer una hora anterior a t0: sin el límite inferior, el índice sería negativo.
      const u = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1;
      pinta(filas, Math.round(u * (filas.length - 1)), dur);
      if (u < 1) anim = requestAnimationFrame(cuadro); else { anim = 0; fin(); }
    };
    anim = requestAnimationFrame(cuadro);
  };

  function cabecera(m?: Mision) {
    cab.replaceChildren(
      h('div', { class: 'mis-prog', role: 'img', 'aria-label': `Pregunta ${Math.min(av.i + 1, total)} de ${total}` }, ...lab.misiones.map((x, k) => h('i', { class: av.aciertos.includes(x.id) ? 'on' : av.hechas.includes(x.id) ? 'mal' : k === av.i ? 'now' : '' }))),
      h('p', { class: 'mis-eyebrow' }, m ? `Pregunta ${av.i + 1} de ${total} · tipo Saber 11 · ${m.competencia}` : 'Preguntas completas'));
  }

  const siguiente = (m: Mision) => {
    av.i += 1; guardar(cfg.id, av); mostrar();
    host.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' });
  };

  function mostrar() {
    cancelAnimationFrame(anim);
    const m = lab.misiones[av.i];
    cabecera(m);
    pie.replaceChildren();
    if (!m) return final();
    lugar.hidden = true;
    qhost.replaceChildren(renderQuestion(preguntaDe(cfg, lab, m), (ok) => {
      if (!av.hechas.includes(m.id)) av.hechas.push(m.id);
      if (ok && !av.aciertos.includes(m.id)) av.aciertos.push(m.id);
      guardar(cfg.id, av); cabecera(m);
      comprobar(m);
    }));
  }

  /** Después de responder: la misma situación en el laboratorio, para ver por qué. */
  function comprobar(m: Mision) {
    lugar.hidden = false;
    nota.textContent = m.comprobar;
    const correrCon = (extra = {}) => correr(cfg, paramsDe(cfg, lab, m, extra), m.duracion);
    const filas = correrCon();
    pinta(filas, 0, m.duracion);
    const sig = h('button', { class: 'btn primary big next', type: 'button', onclick: () => siguiente(m) }, av.i + 1 < total ? 'Siguiente pregunta →' : 'Ver mi resultado');
    if (m.porOpcion) {
      const po = m.porOpcion, estado = h('p', { class: 'mis-nota', 'aria-live': 'polite' });
      const bs = po.valores.map((v, k) => h('button', { class: 'btn', type: 'button', onclick: () => {
        bs.forEach((b) => (b.disabled = true));
        const f = correrCon({ [po.param]: v });
        reproducir(f, m.duracion, () => {
          bs.forEach((b) => (b.disabled = false));
          const quieta = cumple(f, m.meta!);
          bs[k].classList.toggle('right', quieta);
          estado.textContent = `Opción ${L[k]} (${m.opciones[k]}): ${quieta ? 'las dos poblaciones se quedan quietas.' : 'las poblaciones suben y bajan.'}`;
        });
      } }, `Probar ${L[k]}: ${m.opciones[k]}`));
      botones.replaceChildren(h('div', { class: 'row' }, ...bs), estado);
      pie.replaceChildren(sig);
    } else {
      const ver = h('button', { class: 'btn primary big', type: 'button', onclick: () => {
        ver.disabled = true; ver.textContent = 'Mirando…';
        reproducir(filas, m.duracion, () => { ver.disabled = false; ver.textContent = '↺ Verlo otra vez'; ver.classList.remove('primary'); });
      } }, '▶ Ver qué pasa');
      botones.replaceChildren(ver);
      pie.replaceChildren(sig);
    }
  }

  function final() {
    lugar.hidden = true;
    const n = av.aciertos.length;
    const practicar = lab.unidad ? h('a', { class: 'btn primary big', href: `#/unidad/${lab.unidad}/practica` }, 'Practicar más preguntas del tema') : null;
    qhost.replaceChildren(h('div', { class: 'mis-fb ok' },
      h('p', { class: 'mis-fb-t' }, `Acertaste ${n} de ${total}`),
      h('p', {}, n === total ? '¡Todas! ' + (lab.cierre ?? '') : (lab.cierre ?? '')),
      h('div', { class: 'row' }, practicar,
        h('button', { class: 'btn', type: 'button', onclick: () => { av = { i: 0, hechas: [], aciertos: [] }; guardar(cfg.id, av); mostrar(); } }, 'Repetir las preguntas'))));
  }

  // Se dibuja cuando la página ya está en pantalla (para medir el ancho real) y otra vez si cambia el tamaño.
  requestAnimationFrame(mostrar);
  const alCambiar = () => { if (!host.isConnected) removeEventListener('resize', alCambiar); else if (!lugar.hidden) redibujar(); };
  addEventListener('resize', alCambiar);
}
