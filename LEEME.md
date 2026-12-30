# Splash Jet

Carreras de motos de agua para móvil (Three.js). Fase 1: prototipo de conducción, contrarreloj en Cala Bruma.

- Jugar en local: `python3 -m http.server` en esta carpeta y abrir `index.html`.
- Pruebas de física sin gráficos: `node pruebas/sim.mjs` (`--fantasma` regenera el fantasma de la casa, `-v` detalla choques).
- Pruebas en navegador (Playwright): `node pruebas/controles.mjs /tmp`, `node pruebas/contrarreloj.mjs /tmp`, capturas con `node pruebas/ver.mjs /tmp`.
- Un solo archivo: `node construye.mjs` crea `dist/splash-jet.html`.

| Archivo | Qué hace |
|---|---|
| `js/ajustes.js` | todos los valores del panel |
| `js/agua.js` | olas (iguales en física y dibujo) y malla de estelas |
| `js/circuito.js` | trazado, relieve, boyas, rampas, obstáculos |
| `js/moto.js` | física de la moto y trucos |
| `js/carrera.js` | vueltas, medidor, fantasma |
| `js/piloto.js` | piloto automático |
| `js/mar.js`, `escena.js`, `modelo.js`, `efectos.js` | gráficos |
