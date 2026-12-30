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

## Referencia de la física

Medido en vídeo de un juego de motos de agua de PS2 (velocímetro fotograma a fotograma) y reproducido aquí:

- Salida: 0 a 60 km/h en 1,1 s; 90 en 2,2 s.
- Salto: en el aire frena hasta unos 66 km/h y vuelve a ganar al caer (`frenaAire`).
- Caída: se clava de morro, se hunde bajo la espuma y tarda algo más de 1 s en recuperarse (`golpe`, `zambulle`). Inclinarse hacia atrás antes de caer reduce la pérdida.
- Cámara: pegada a la moto parada, se aleja con la velocidad y se queda alta en la caída (`camCerca`).

El escenario, los nombres y las marcas son propios (`js/decorado.js`).

## Gráficos y rendimiento

Lo caro se calcula una vez al cargar (`js/horno.js`): cielo HDR con nubes iluminadas, mapas de normales, rugosidad y oclusión a partir de ruido, y mapa de sombras blandas del terreno. En cada fotograma solo se añade el mapa de sombras de la moto (512 px) y una pasada final (`js/post.js`) con luz volumétrica, resplandor, desenfoque de movimiento, gotas en la lente y color. Con «Más fluido» la pasada final se queda en color y gotas.

## Técnica

- **Tumbarla en la rampa**: salto bajo que conserva la velocidad. Hay que enderezarla antes de caer.
- **Precarga**: peso adelante en la rampa, salto más alto.
- **Transferencia de peso**: soltar gas un instante mete más el morro en la curva.

## Moto y piloto

`js/modelo.js` construye tres motos (Levante, Garbí, Mestral) y el piloto; `js/taller.js` tiene las opciones y las guarda en el móvil. Solo cambian el aspecto: la física es la misma, así que los tiempos se pueden comparar. Prueba: `node pruebas/taller.mjs <carpeta>`.

## Modos

- **Contrarreloj**: una vuelta contra tu fantasma; al acabar sale el tiempo, con «Volver a jugar» y «Menú principal». Guarda tus diez mejores vueltas (`js/carrera.js`).
- **Carrera**: 3 vueltas contra 5 rivales (`js/rivales.js`), niveles Amateur, Pro y Élite.
- **Gran Premio**: 4 pruebas, una por estado del mar. Puntos 10-7-5-3-2-1 y un trofeo por nivel.

Pruebas: `node pruebas/carrera.mjs` (sin gráficos) y `node pruebas/modos.mjs <carpeta>`. El icono de la pantalla de inicio se dibuja con `node pruebas/icono.mjs`.

## Circuitos

`js/circuito.js` guarda los cinco: **Cala Bruma**, **Coliseo** (canales elevados, peraltes y cruces por debajo; trazado propio) y **Río Guacamayo** (río de selva, acueducto en ruinas y cascada), **Bahía Tobogán** (`js/parque.js`: parque acuático con toboganes en cuesta) y **Venecia** (`js/venecia.js`: canales, puentes y laguna). Un canal con cuesta se declara en `ponCanales` con una lista `[s, altura]`. Las fotos del selector se rehacen con `node pruebas/fotos.mjs`. `usa(id)` deja puesto uno; `js/coliseo.js` y `js/selva.js` dibujan los suyos. Cada circuito tiene su récord y su fantasma.
Pruebas: `node pruebas/coliseo.mjs [coliseo|selva|parque|venecia]` (`--fantasma` rehace la marca de la casa), `node pruebas/carrera.mjs [coliseo|selva|parque|venecia]` y `node pruebas/ver2.mjs <carpeta> <coliseo|selva|parque|venecia> 0|1|2`.

## Impulso y carga

Hay ocho trucos (`TRUCOS` en `js/moto.js`): cuatro gestos y, repitiendo el gesto, su versión difícil (Trompo, Tonel, Superman, Doble mortal). Cada uno tiene su impulso: `imp` segundos y `f` fuerza. Si la moto toca el agua a medio truco, frena según lo torcida que esté, pierde el impulso y tarda en enderezarse; no tira al piloto.
Un truco completo llama a `moto.impulsa()`: hasta 3,6 s con más aceleración y unos 10 km/h más de punta. Se gasta solo en el agua. Se regula en el panel (Motor, «Impulso al hacer un truco»; 0 lo quita).
La pantalla de carga (`#carga`) avanza con pasos reales (`avance()` en `js/main.js`) y también sale al cambiar de circuito.

## Nitidez

`js/nitidez.js` decide la resolución: empieza a 2 puntos por punto de pantalla, nunca baja de 1 y, si bajar no mejora los fps (ahorro de batería), vuelve a subir. Prueba: `node pruebas/nitidez.mjs`.
