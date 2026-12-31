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

Hay cuatro trucos (`TRUCOS` en `js/moto.js`). Superman y Doble mortal siguen en el código pero desactivados (`off: true`): al quitar ese `off` vuelven, repitiendo el gesto de Pino o Mortal. Cada uno tiene su impulso: `imp` segundos y `f` fuerza. Si la moto toca el agua a medio truco, frena según lo torcida que esté, pierde el impulso y tarda en enderezarse; no tira al piloto.
Un truco completo llama a `moto.impulsa()`: hasta 3,6 s con más aceleración y unos 10 km/h más de punta. Se gasta solo en el agua. Se regula en el panel (Motor, «Impulso al hacer un truco»; 0 lo quita).
La pantalla de carga (`#carga`) avanza con pasos reales (`avance()` en `js/main.js`) y también sale al cambiar de circuito.

## Nitidez

`js/nitidez.js` decide la resolución: empieza a 2 puntos por punto de pantalla, nunca baja de 1 y, si bajar no mejora los fps (ahorro de batería), vuelve a subir. Prueba: `node pruebas/nitidez.mjs`.

## Garaje

Piezas y colores en `js/taller.js` (solo aspecto: todas las motos corren igual). `Xaloc` es la moto de pie: su casco y su brazo están en `cascoPie`/`brazo` de `js/modelo.js` y sus posturas en `DE_PIE`. Los dibujos y acabados se pintan en `hazPintura`, los accesorios en `extra`, y el torso sin chaleco (bañador o bikini) en `lienzoPiel`.

Las naves que no son motos están en `js/raras.js`: tabla eFoil (`llebeig`), hovercraft (`migjorn`) y flyboard (`ponent`). `ALZA` dice cuánto suben sobre el agua y `POSTURA` cómo va el piloto. La física es la de siempre.

La nitidez automática (`js/nitidez.js`) empieza a 2 puntos por punto de pantalla y prueba 2,5 cuando el móvil va sobrado; si pierde fluidez vuelve enseguida, y a la segunda deja de probar.

## Monedas, tienda y misiones

`js/cartera.js` tiene los precios (`PRECIOS`), los premios (`PREMIO`) y las misiones (`DIA`, `SEMANA`). Conchas: la moneda fácil. Perlas: la difícil, la que se venderá al lanzar. Solo compran aspecto; nada de ahí toca la física. Lo que no está en `PRECIOS` es gratis.

En carrera, icono de ajustes: los botones «+5000 conchas y +100 perlas» y «+1 día de racha» son solo para probar.

**Racha** (`corre()` en `js/cartera.js`): acabar una vuelta o carrera al día. Los días 10, 20 y 30 dan el dibujo Arcoíris, el Flotador Tramuntana y la Lancha Ostro (`PREMIO_RACHA`), que no se compran; después, perlas cada diez días. Se perdona un día por semana. Las naves salen tapadas con una lona hasta ganarlas.

**Retos** (`js/retos.js`): cada día y cada semana salen un circuito y un mar de la fecha, iguales para todos, sin servidor. Las medallas salen de lo que tarda el piloto automático (`TIEMPO`): si cambia un circuito o la física, hay que volver a medirlo. No tocan los récords.

**Garaje**: flechas para pasar de nave, sobre una plataforma con reflejo (`js/plataforma.js`). Prueba de todo: `node pruebas/retos.mjs`.

Los botones de prueba y las naves libres solo salen en `*.github.io` (`LIBRE` y `PRUEBAS` en `js/cartera.js`); en el dominio final desaparecen solos.

## Lanzamiento

`js/lanzamiento.js` decide qué está abierto. **Para lanzar algo, se borra de `PRONTO`** y se sube: circuitos, naves u objetos del piloto. `CAMINO` dice cómo se abre cada circuito jugando. En `*.github.io` o con `?todo` está todo abierto. Prueba, como lo ve la gente: `node pruebas/lanzamiento.mjs`.

## Sombras y giro

En contrarreloj la sombra es tu mejor vuelta; sin marca no hay sombra. Desde el Ranking se reta a otra persona. Las vueltas `js/casa*.js` ya no se enseñan: solo sirven de base para los tiempos y la sombra de los retos (medallas). En vertical el juego tiene su propio diseño (clase `vert`, final de `estilo.css`; cámara más abierta). En Android el primer toque pide pantalla completa y horizontal (`tumba`); en iPhone no se puede. Prueba: `node pruebas/vertical.mjs <carpeta> 390 844`. Al girar el móvil (`alGirar`, `vigila` en `js/main.js`) se tapa el cambio, se miden las medidas hasta que se quedan quietas y la carrera espera. Prueba: `node pruebas/girar.mjs`.

## Ranking limpio

`js/seguro.js`: nicks ofensivos (`feo`), tiempo mínimo por circuito (`MINIMO`, igual en las reglas) y comprobación de la sombra al retar (`creible`). Para moderar: en Firebase, Authentication, copiar tu UID y crear en la base de datos `admins/<UID>` = `true`; en el Ranking sale «Echar», que borra las marcas de esa cuenta y la apunta en `vetados`. Para perdonar, borrar su línea de `vetados`. El panel de física y los botones de prueba solo salen en local y en `*.github.io`; `?final` enseña el juego como en el dominio. Prueba: `node pruebas/trampas.mjs` (con el emulador). El móvil calcula el tiempo: esto frena trampas sencillas, no a alguien que fabrique una vuelta creíble.

## Amigos y salas privadas

`js/red.js` lleva los amigos (código de 6 letras, petición y aceptación, invitaciones) y `js/sala.js` las carreras en directo de hasta seis. Cada móvil calcula su moto y manda su posición 8 veces por segundo por Firebase; `Remotos` pinta a los demás con 0,3 s de retraso y no hay choques entre jugadores. Los puestos salen de la hora del servidor. En la sala se corre con los ajustes de serie. El plan gratuito de Firebase admite 100 conexiones en directo a la vez (solo cuentan quienes están en una sala). Enlaces: `?sala=CÓDIGO` y `?amigo=CÓDIGO`.

Cada cambio en `reglas-firebase.json` hay que pegarlo en la consola. Se prueba en local con el emulador de Firebase: `node pruebas/amigos.mjs` (dentro explica cómo arrancarlo). Contra el de verdad, con cuentas que se borran solas: `node pruebas/real-amigos.mjs`.

**Menús** (`estilo.css`, sección «menús»): están dibujados para 844×390 y `--z` los agranda o encoge según la pantalla, así que ahí no se usan `vw`, `vh` ni `vmin`.

**Publicar**: `wrangler.jsonc` sirve para Cloudflare Workers (archivos estáticos) conectado a este repositorio.

**Antes de lanzar:** antes de vender perlas, pasar el saldo y las compras a un servidor: ahora los lleva el propio navegador y cualquiera con conocimientos puede cambiarlos.

## Partida y cuentas

`js/partida.js` guarda una partida por cuenta (garaje, monedas, misiones, trofeos) en el móvil y en `partidas/<uid>` de Firebase; gana la más nueva. Al crear una cuenta se hereda lo del invitado. El invitado con nick también sube sus récords, con una identidad anónima (`red.invitado`, `subeInv`); al entrar con cuenta se borra. Prueba: `node pruebas/invitados.mjs`, con el emulador; contra el de verdad, `node pruebas/real-invitado.mjs`. En Firebase hay que activar los accesos «Google», «Correo electrónico/contraseña» y «Anónimo» y pegar `reglas-firebase.json`.

## Marcas, ranking y retos

De cada circuito se guarda solo la mejor vuelta de cada cuenta, con su sombra y el aspecto de la moto y el piloto. Solo cuentan las vueltas con el mar Normal y los ajustes sin tocar (`limpia()` en `js/carrera.js`). En «Ranking» cada fila tiene «Retar»: se corre una contrarreloj contra esa sombra.

El ranking entre jugadores (`js/red.js`) usa Firebase (proyecto `splash-jet`, ya conectado). Para montarlo de cero:

1. En console.firebase.google.com, crear un proyecto y una app web, y copiar su `firebaseConfig` (con `databaseURL`) en `js/cuenta.js`.
2. Authentication → Sign-in method: activar Google. En Settings → Authorized domains, añadir `marcllop-hub.github.io`.
3. Realtime Database: crearla y pegar `reglas-firebase.json` en la pestaña Reglas. Cada cuenta solo puede escribir su marca, y solo si mejora.

`node pruebas/ranking.mjs` lo prueba con un Firebase de mentira. `node pruebas/real.mjs` lo prueba contra el de verdad con una cuenta de usar y tirar, que borra al acabar. El tiempo lo calcula el móvil de cada uno: las reglas evitan tocar las marcas ajenas, pero no que alguien con conocimientos mande un tiempo inventado.
