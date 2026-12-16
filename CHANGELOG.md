# Changelog

## [1.1.5]

### Fixed

- Escritorio: la app no arrancaba. La ventana principal se creaba dos
  veces —la definía `tauri.conf.json` (Tauri la crea automáticamente) y
  el setup de Rust la volvía a construir para enganchar el control de
  navegación— y el arranque moría con «a webview with label `main`
  already exists». La ventana se construye ahora una sola vez, en el
  setup, que es donde la navegación se engancha.
- Linux: el AppImage pedía glibc 2.43 (las librerías empaquetadas
  salían de la imagen más reciente de Ubuntu del job de CI) y no
  cargaba en Ubuntu 24.04 LTS. El job de Linux queda fijado a la
  imagen LTS (ubuntu-24.04, glibc 2.39).

## [1.1.4]

### Fixed

- Frío: el pitido periódico de aviso en la ducha del reto de 20 días
  suena ahora también cada 60 segundos, completando el cambio de
  cadencia anunciado en la 1.1.3 (que solo había alcanzado a las
  sesiones de contraste). Los avisos de los últimos segundos y la
  fanfarria de fin no cambian.

## [1.1.3]

### Fixed

- Respiración: la animación de la cápsula ya no se queda congelada durante
  la primera inhalación de la segunda ronda en adelante cuando se completa
  la recuperación entera: la primera inhalación se anima como todas las
  demás respiraciones.

### Changed

- Frío: el pitido periódico de aviso durante la fase fría suena ahora cada
  60 segundos en vez de cada 15 segundos. Los avisos de los últimos
  segundos y la fanfarria de fin quedan como estaban.

## [1.1.2]

### Fixed

- El botón «Entrar ya» de la preparación del Reto ya no se estira ocupando
  media pantalla: mantiene su tamaño normal de botón.
- El botón «Finalizar» de la cabecera en las sesiones de respiración y de
  frío vuelve a ser una píldora de texto legible, sin el círculo deformado.
- Tema claro legible de punta a punta: el temporizador del Reto, las
  etiquetas de los días del Reto, el indicador de fases de la respiración
  (Respiración · Apnea · Recuperación), el panel «Acerca de», la pantalla
  de Progreso (fechas, valores e insignias) y las opciones seleccionadas
  en Respiración, Frío y Progreso ya se leen con normalidad.
- En los resultados de respiración, el título «Retención por Ronda» y el
  promedio ya no se solapan.
- Plurales correctos en los seis idiomas: «1 día» y «1 ronda» en vez de
  «1 días» y «1 rondas», también en la Actividad Reciente.
- Frío: las descripciones de los ajustes «Choque Frío» y «Personalizado»
  ya aparecen traducidas en todos los idiomas.
- Respiración: «ronda» y «rondas» se escriben completas en español en las
  estadísticas y en el gráfico de retención (antes salían «ron»/«rons»).
- El panel «Acerca de» muestra la versión instalada real y la licencia
  correcta: GPL-3.0.

## [Unreleased]

### Changed

- **License: MIT → GPL-3.0-only** (December 2026). Zen's own code is
  relicensed under the GNU General Public License v3.0 only (see
  `LICENSE`). The vendored Bubble-Breathing and Hydrocicle modules
  keep their Apache-2.0 license — their `LICENSE` files are unchanged
  and they are combined, not relicensed. All bundled dependencies and
  content are GPL-3.0 compatible; the compatibility map is recorded in
  `THIRD-PARTY-NOTICES.md` and `fdroid/AUDIT.md`.
