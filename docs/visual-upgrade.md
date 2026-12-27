# WISP Runner 2: especificación de la mejora visual

Base: `8da26d5` (fix/playability). Aplicada en la rama `feat/visual-upgrade`. Lo que cambió al implementarla está en la sección 9; donde difiera del resto, manda la 9. Las rutas `../shots` y `../perf` eran del prototipo y no están en el repositorio.

## 1. La decisión

**Un juego de PC de 1994 con más mano de obra, no un juego moderno.** El mundo se pinta en píxel gordo (480x320, duplicado en pantalla), con rampas de material y tramado ordenado, y menos de 256 colores por ciudad, el límite de una tarjeta VGA. El distrito es una maqueta: se ve el corte de tierra con el ducto de fibra enterrado, sobre un valle de azoteas en bruma.

Orden de lectura: 1) puntos de instalación (globo verde con tinta), 2) técnico, 3) camionetas rivales (doble contorno), 4) torres y enlaces, 5) ciudad, 6) valle.

El texto y el HUD siguen a resolución completa: la nostalgia no cuesta legibilidad.

**Se conserva:** un solo archivo, sin peticiones ni recursos, sin dependencias. Movimiento, tiempos, clima y mapas no cambian. La campaña automática da los mismos corazones perdidos (3 y 1) y fines de partida (1 y 0) que el original.

## 2. Técnicas

| Pedida por el dueño | Qué es aquí | Cómo y dónde | Parámetros |
|---|---|---|---|
| Geometría procedural | **Real** | `bakeMap`: suelo, edificios, techos, árboles, torres y corte de tierra por píxel. `building` elige entre casa, departamentos, comercio, oficina y nave según una semilla por casilla: el mismo edificio en las 4 cámaras. | `walls`, `roof`, `ground`, `nave`, `lit`, `palm` |
| Texturas PBR | **Equivalente de época** | Rampas de 7 tonos por material (`RAMPS`), de sombra fría a luz cálida. La luz elige el tono y el tramado mezcla vecinos. Un PBR real produce miles de colores y rompe la década. | 20 rampas; `tint` las adapta a cada ciudad (cambio de paleta) |
| (sombras) | **Reales, precalculadas** | Cada píxel de suelo, muro y techo marcha hacia el sol sobre el mapa de alturas (`shaded`). | `sun`: 32° a 56° |
| Dispersión atmosférica | **Equivalente 2D** | Cielo de 30 tonos tramados; cerros y valle mezclados hacia el horizonte. Calcularla de verdad daría degradados lisos, ajenos a la época. | `sky` (4 paradas), `far` |
| Nubes volumétricas | **Equivalente** | `bakeCloud`: esferas fundidas en una superficie, luz por altura, base disuelta con tramado. 4 nubes a la deriva. | |
| Partículas en GPU | **Equivalente** | Lluvia, viento, calor y salpicaduras sin estado: posición = f(tiempo, índice). El navegador ya compone el canvas. | 116 gotas, 34 de viento |
| Desenfoque de movimiento | **Equivalente de época** | Dos copias al 50 % en rejilla detrás del técnico cuando su rango lo hace rápido; lluvia en dos largos según velocidad; partículas con una copia tenue detrás. | `moveSpeed() > 3` |
| | **Descartado: pantalla completa** | No existía en los 90 y emborrona el píxel. | |

**WebGL: no se justifica.** El cuadro pasa de 2.2 a 0.3 ms con canvas 2D. WebGL solo haría falta para luz dinámica por píxel, que además contradice la década.

## 3. Las 10 ciudades

Los valores exactos están en `LOOK`, `RIDGES` y `LANDMARKS` (los hitos comparten datos con BAND//WIDTH: la misma ciudad en dos épocas). Renderizadas en `../shots/wr-10-ciudades.png`. Si difieren, mandan los datos.

| # | Ciudad | Hora y sol | Cielo: cenit a horizonte | Valle en bruma | Muros | Suelo y techo | Hito | Ventanas con luz | Colores |
|---|---|---|---|---|---|---|---|---|---|
| 0 | Monterrey | Tarde dorada, 44° | `#3F74C8` a `#FFC98E` | `#8F8FB4` a `#EADCC8` | crema, terracota, ocre, ladrillo, turquesa | baldío, pasto; terracota | Cerro de la Silla, Faro con láser; 30 % de naves | 10 % | 183 |
| 1 | CDMX | Media tarde velada, 52° | `#8593A8` a `#EFE0C0` | `#9D99A2` a `#DCCFB6` | ladrillo, terracota, ocre | pasto; terracota | torre escalonada, cúpula, columna; volcanes | 14 % | 212 |
| 2 | Guadalajara | Mañana clara, 56° | `#2F74CC` a `#EEF6E6` | `#8FA4B6` a `#DCE8DC` | crema, blanco, vidrio | verde vivo; terracota | catedral de agujas | 6 % | 216 |
| 3 | Río | Mediodía, 54° | `#1B7FC4` a `#F2F6D8` | `#6FA09C` a `#D2EAD2` | ladrillo, ocre, rosa, azul | verde, palmeras; terracota | Cristo, Pan de Azúcar; mar | 6 % | 198 |
| 4 | São Paulo | Anochecer gris, 38° | `#4A5270` a `#DCB49C` | `#777890` a `#B8A6A4` | concreto, vidrio, metal | pasto; concreto | torre, puente atirantado, edificio ondulado | 42 % | 184 |
| 5 | Dallas | Ocaso, 32° | `#3B5CB4` a `#FF9F66` | `#A07A92` a `#F0B088` | ladrillo, vidrio, metal | pasto; concreto | torre con esfera, rascacielos verde | 22 % | 183 |
| 6 | Bogotá | Mañana fría, 50° | `#5D86AC` a `#E6ECE4` | `#7F98A0` a `#CCD8D2` | ladrillo dominante | verde; terracota | Monserrate con iglesia | 12 % | 192 |
| 7 | Buenos Aires | Tarde, 42° | `#4A86CC` a `#F6D6B8` | `#98A0B2` a `#E6D4C2` | crema, azul, ocre, rojo | pasto; piedra | Obelisco, cúpula, mansarda; río | 10 % | 212 |
| 8 | Miami | Ocaso rosa, 34° | `#3A4AB0` a `#FFC090` | `#9478B0` a `#F4B0A8` | rosa, turquesa, blanco | palmeras; blanco | hoteles art déco; mar ancho | 30 % | 205 |
| 9 | Gran Final | Noche con luna, 46° | `#0A0B26` a `#A03A78` | `#241A4C` a `#4C2A68` | piedra, vidrio, ladrillo | pasto; piedra | torre con anillos, estrellas, valle encendido | 62 % | 189 |

El clima es el del juego, no de la ciudad: lluvia (gotas y salpicaduras), viento (polvo y hojas con cola), tormenta (lluvia y destello), calor (tiembla solo el valle, sube polvo).

## 4. Elementos y estados

| Elemento | Diseño | Estados |
|---|---|---|
| Punto de instalación | globo verde con antena, tinta y anillo que late | libre / tomado (naranja con bandera) / hecho (enlace y mástil) |
| Azotea instalable | siempre despejada, con base de franjas y mástil: se reconoce sin el globo | única |
| Técnico | sprite de 13x22, frente y espalda, espejado para las 4 diagonales; 4 pasos. **El casco toma el color del rango** (naranja, dorado, cian, violeta) y sustituye al punto flotante | quieto / camina / rápido con estela |
| Camioneta rival | 4 direcciones, doble contorno tinta y crema, rótulo en placa, signo de alerta al llegar | cable / fibra / ruido |
| Enlace | trazo de color sobre tinta, con paquetes blancos viajando | excelente / bueno / débil |
| Torre | celosía roja y blanca, sectoriales, gabinete, baliza | encendida / apagada |
| Suelo | baldío con nopales, plaza, cancha, parque; calles con cruces y banqueta | única |
| HUD, minimapa, paneles | sin cambios | |

**Regla:** no hay vehículos decorativos. Todo vehículo en el mapa es un rival.

**Efectos.** Instalación: cuadros verdes con tinta, blancos al nacer, y el enlace aparece con paquetes en marcha. Pisada: sombra en la misma rejilla de píxel. No hay aterrizajes ni jefe en este juego. Para el nivel 30: al conectar la última antena, encender el valle por anillos (4 imágenes del fondo ya horneadas); ver sección 9.

**Efectos reducidos** (última opción del menú; por omisión sigue la preferencia del sistema y se guarda como `fxReduced`):

| Se apaga | Se mantiene |
|---|---|
| deriva de nubes, láser, temblor de calor, estela, vibración de pantalla, latido del anillo, parpadeo de balizas, pasos del sprite | lluvia y viento quietos, como señal de que hay clima; iconos del HUD |
| destello de rayo: opacidad máxima 15 % | |

## 5. Rendimiento

Chromium headless en un M5, nivel 3 de Monterrey, 360 cuadros por corrida, con lectura forzada del canvas (`../perf/wr-rendimiento.txt`):

| CPU | Antes: mediana / p99 | Después: mediana / p99 |
|---|---|---|
| Normal | 2.2 / 2.6 ms | **0.3 / 0.5 ms** |
| 4x más lenta | 8.9 / 10.3 ms | **1.4 / 2.1 ms** |
| 6x más lenta | 13.6 / 15.7 ms | **2.3 / 3.8 ms** |

- **Carga del nivel:** 55 a 90 ms; 260 a 460 ms con CPU 6x más lenta. Se hornean las 4 cámaras juntas, así que girar no produce tirones.
- **Peso:** el archivo pasa de 114 a 137 KB.
- **`selfcheck.js`:** 7.7 s contra 13.5 s del original.

## 6. Contraste

Misma medida que en BAND//WIDTH: porcentaje del contorno que llega a 3:1.

| Elemento | Monterrey | CDMX | Final (noche) |
|---|---|---|---|
| Puntos de instalación | 7 % a **100 %** | 25 % a **99 %** | 37 % a **99 %** |
| Técnico | 49 % a **82 %** | 58 % a **88 %** | 13 % a **77 %** |
| Enlaces | 2 % a **81 %** | 0 % a **92 %** | 83 % a 76 % |
| Camionetas | no hay | 88 % a **95 %** | 38 % a **87 %** |

Única baja: enlaces de noche, 7 puntos; su contraste mediano sube de 4.5 a 5.9:1.

## 7. Orden de implementación

| # | Paso | Aceptación |
|---|---|---|
| 1 | Kit de píxel y datos (`MODULE 14B`), en su cierre | `selfcheck.js` pasa y tarda menos de 20 s |
| 2 | `drawSky` con las 10 ciudades | como en `wr-10-ciudades.png`; mapa y fondo con 256 colores o menos |
| 3 | `drawMap` y borrado de `drawIsoTile`, `drawIsoBuilding`, `drawTower` | las 4 cámaras correctas; girar sin cuadros de más de 16.7 ms |
| 4 | Globos, enlaces, camionetas | 75 % o más del contorno a 3:1; globos, 95 % |
| 5 | Técnico y cascos | 4 direcciones coinciden con las flechas en las 4 cámaras |
| 6 | Clima y partículas | sin `Math.random` nuevo en el dibujo |
| 7 | Efectos reducidos | respeta el sistema; sobrevive a recargar; guardado alterado no falla |
| 8 | Encendido del valle en el nivel 30 | visible en el nivel 30; con efectos reducidos aparece ya encendido |
| 9 | Prueba en navegadores y equipo reales | 60 fps en Chrome, Firefox y Safari |

**Reglas del kit.** Nada en el dibujo llama a `Math.random`: usar `hash(x, y, s)`. Todo se alinea con `snap`. Todo color sale de una rampa.

## 8. Fuera de esta entrega

- El técnico y las camionetas siguen atravesando edificios: la regla no cambia, solo el dibujo (ver "Corte" en la sección 9).
- `wisp_runner.html` (la versión 1) no se toca.

## 9. Decisiones de la implementación

| Tema | Decisión |
|---|---|
| Texto y HUD | Fuente de mapa de bits propia de 5x7 en la misma rejilla (14 px de altura de mayúscula en pantalla), con acentos EN/ES/PT. Sustituye al texto del sistema y a los emoji. |
| Título y menús | El distrito de Monterrey dibujado por el propio juego. |
| Mapa de ciudades | América en relieve con enlaces de fibra; la ficha usa el horizonte de cada ciudad. |
| Escalada | También pasa al nuevo dibujo. La zona amarilla mide lo que acepta la regla, los pisos coinciden con su número y un fallo lo dice en rojo. |
| Pista de ESPACIO | Una sola, sobre el punto en el que ESPACIO actúa (menos de 1.2 casillas). |
| Rótulos | Buscan un hueco libre alrededor de la camioneta; si no hay, se omiten. La pista nunca se omite. |
| Técnico | Línea clara entre dos de tinta y una flecha encima. Al alinear se dibuja en la azotea que subió, y la cámara la lleva a (330, 300). |
| Camionetas | Color sin el tinte de la ciudad, para distinguirlas de noche, y franja de ese color en el rótulo. Si dos coinciden, cada una se dibuja a 20 px de su sitio. |
| Corte | Quien está detrás o dentro de un edificio abre a sus pies un óvalo (72x52 px el técnico, 92x60 las camionetas) con la calle sin edificios, borde de tinta tramado y un aro en el suelo para el técnico. Se abre en 5 cuadros. |
| Negociación fallida | 0.4 s quietos con la marca roja y "MUY BAJA" o "MUY ALTA"; después se mueve la zona. Mismas probabilidades y el reloj no corre. |
| Avisos flotantes | Los resultados (enlace, negociación, nivel) se leen en su panel, sin duplicado flotante. |
| Marcadores | Los que quedarían bajo la barra superior se dibujan justo debajo de ella. |
| Ventana | Se reduce libremente; crece solo a 1.5x o 2x para que los píxeles queden parejos. |
| Enlaces | Tinta continua y opaca; colores de la paleta de la interfaz. |
| Nivel 30 | Cuatro anillos de luces, uno cada 0.3 s; el panel aparece a los 1.2 s. Con efectos reducidos, todo encendido desde el principio. |
| Efectos reducidos | Solo se guarda lo que elija el jugador; sin elección, sigue al sistema aunque cambie. |
