# Análisis: ¿sirve esta plataforma para preparar el Saber 11 al 100 %?

Fecha: 2026-12-05. Rama `main` (`328c571`), ejecutada con `VITE_ICFES=1`.

## Veredicto

**Todavía no.** La estructura es muy buena (diagnóstico, ruta, práctica adaptativa, simulacro de dos sesiones, laboratorios, explicación paso a paso), pero hay un error en el puntaje, explicaciones sin escribir, figuras faltantes y poco material propio. Hoy sirve como apoyo de práctica, no como preparación única.

## 1. Qué ofrece

| Componente | Estado |
|---|---|
| Diagnóstico | 15 preguntas adaptativas, 3 por área |
| Ruta de estudio y temas | 40 unidades |
| Lecciones escritas | Solo 2 (función cuadrática y proyectil) |
| Laboratorios | 11 simuladores |
| Práctica adaptativa | Sesiones cortas con repaso espaciado |
| Simulacro completo | 2 sesiones de 270 min, 254 preguntas |
| Progreso | Guardado en el navegador (`localStorage`) |

## 2. Banco de preguntas

| Área | Total | ICFES | Propias | Sin repetir | Por prueba completa | Niveles 1/2/3/4 |
|---|---|---|---|---|---|---|
| Matemáticas | 135 | 123 | 12 | 119 | 50 | 8/99/23/5 |
| Lectura Crítica | 81 | 73 | 8 | 73 | 41 | 7/51/15/8 |
| Sociales y Ciudadanas | 128 | 122 | 6 | 75 | 50 | 27/87/5/9 |
| Ciencias Naturales | 135 | 124 | 11 | 85 | 58 | 1/96/21/17 |
| Inglés | 181 | 175 | 6 | 92 | 55 | 49/132/0/0 |
| **Total** | **660** | **617** | **43** | **444** | **254** | |

- "Sin repetir" compara el texto exacto del enunciado y las opciones. Sobran unas 216 copias. Ejemplo: Ciencias 2025 y 2026 comparten 46 preguntas idénticas.
- Alcanza para cerca de **un simulacro y medio** completo sin repetir (Sociales y Ciencias son el límite). Las copias podrían salir juntas en un mismo simulacro; no lo comprobé en la interfaz.
- Hay muy pocas preguntas difíciles: Inglés no tiene ninguna de nivel 3 o 4.
- Los niveles son estimaciones del proyecto, no calibración oficial.
- El número de preguntas por prueba es el que usa el simulacro del proyecto.

## 3. Problemas encontrados

### 3.1 Críticos

1. **El puntaje global estaba mal calculado (corregido el 2026-12-05, sin commit).** `src/adaptive/areas.ts` daba peso 1 a Sociales. La fórmula del ICFES es `(3·LC + 3·MA + 3·SC + 3·CN + 1·IN) / 13 × 5`. Ejemplo: con 30 en Sociales y 70 en las demás, la plataforma muestra 365 y la fórmula oficial da 304.
2. **Explicaciones sin escribir.** 213 de las 617 preguntas del ICFES (35 %) tienen textos "Pendiente…": 175 en la explicación corta y 211 en el "Por qué tienta". Afecta a Lectura Crítica (62), Sociales (68), Ciencias (74), Matemáticas (6) e Inglés (1). Lo comprobé en pantalla en `lec-i001`. El panel lateral del profe sí tiene contenido.
3. **43 preguntas con figuras faltantes** marcadas como pendientes: 33 del cuadernillo de 2014 (`cfi`), 9 de Matemáticas 2018 (`mth`) y 1 de Sociales 2018 (`scc`). Algunas pueden quedar imposibles de responder.

### 3.2 Calidad

- 310 preguntas del ICFES repiten el mismo texto de descarte en varias opciones (incluye los "Pendiente…").
- 164 hojas contienen la construcción "Pero, …" seguida de mayúscula, que se lee mal.
- Al menos 4 preguntas repiten la tabla dentro del enunciado: `mat-i001`, `mat-i020`, `mat-i028`, `mth-i003`.
- La documentación dice que 614 de 617 hojas están revisadas. Eso no refleja los textos pendientes de las explicaciones.
- 4 preguntas siguen marcadas para revisar: `cfi-i101`, `cfi-i105`, `eng-i018`, `mat-i038`.

### 3.3 Medición

- El puntaje por área es `media + desviación × habilidad`, con solo 4 niveles de dificultad asignados a mano. Es orientativo y no predice el resultado real.
- Con 3 preguntas por área, el margen de error del diagnóstico es grande.

## 4. Qué falta para llegar al 100 %

| Prioridad | Tarea | Criterio de terminado |
|---|---|---|
| 1 | Corregir el peso de Sociales (hecho) | Prueba automática con el ejemplo de arriba |
| 2 | Escribir las 213 explicaciones pendientes | Ningún texto "Pendiente" visible, y una prueba que lo impida |
| 3 | Completar las 43 figuras | Ninguna figura pendiente |
| 4 | Quitar duplicados y enunciados con tablas repetidas | Un simulacro nunca repite pregunta |
| 5 | Revisión docente de claves y explicaciones | Una muestra por área firmada por un profesor |
| 6 | Banco propio original | Meta sugerida: 3 simulacros completos sin repetir (unas 760 preguntas) |
| 7 | Lecciones por unidad | De 2 a 40 |
| 8 | Más preguntas difíciles | Niveles 3 y 4 en todas las áreas, sobre todo Inglés |
| 9 | Cuentas y sincronización entre dispositivos | El progreso no se pierde al cambiar de equipo |
| 10 | Probar en celulares reales | Voz, pantalla pequeña e instalación |

## 5. Condición legal para publicar

Según `docs/CONTEXTO.md`, publicar preguntas literales del ICFES en una plataforma con ingresos requiere permiso escrito. Sin ese contenido, el banco publicado queda en **43 preguntas propias**, muy lejos de lo necesario. El banco propio (o el permiso) es el mayor obstáculo para lanzar.

## 6. Qué no se verificó

La corrección de las claves y el contenido pedagógico pregunta por pregunta, un simulacro completo de principio a fin, la voz, los pagos y Cloudflare.

## Fuentes

- [Resolución ICFES 0503 de 2014](https://normograma.icfes.gov.co/docs/pdf/resolucion_icfes_0503_2014.pdf)
- [Resolución ICFES 0161 de 2017](https://normograma.icfes.gov.co/docs/pdf/resolucion_icfes_0161_2017.pdf)

La fórmula la confirmé con el resultado de búsqueda sobre estas resoluciones; no abrí los PDF completos.
