# 🗼 WISP Runner — Build the Network. Conquer the City.

**WISP Runner** es un juego isométrico de estrategia-acción donde juegas como un técnico WISP instalando antenas en azoteas reales a lo largo de 10 ciudades en América Latina y Estados Unidos.

Está diseñado como una carta de amor a la industria de fixed wireless — y como una herramienta divertida para **WISPs, asociaciones y ferias** (WISPA, WISPMX, ABRINT y más).

- 🎮 **Juego 100% en el navegador** — un solo archivo HTML, sin dependencias
- 🌎 **10 ciudades reales · 30 niveles** con landmarks icónicos
- 📡 **Conceptos RF reales** (dBm, señal, clima, interferencia)
- 🌐 **Trilingüe**: Español / English / Português
- 🏢 **Pensado para stands de feria y páginas de ISP** (con permiso previo, ver [LICENSE.md](LICENSE.md))

---

## 🎮 Cómo jugar

1. Descarga o clona el repositorio.
2. Abre `wisp_runner_2.html` en cualquier navegador moderno.
3. Listo — no se requiere instalación, servidor ni dependencias.

### Controles

- **Flechas**: Mover al técnico
- **Space**: Subir al techo, agarrarse en la zona amarilla, fijar la antena, negociar. La bajada es automática al fijar
- **Q / E**: Rotar la cámara (las flechas siguen a la pantalla)
- **H**: Mostrar ayuda en pantalla
- **P / ESC**: Pausa (desde la pausa, **M** sale al menú). Al alinear una antena, ESC baja del techo
- **↑ / ↓ en el mapa de ciudades**: Elegir nivel; los ya terminados se pueden repetir
- **L**: Cambiar idioma (EN / ES / PT)
- **`?lang=en|es|pt`** en la dirección: idioma inicial, si el jugador aún no eligió uno
- **Efectos completos o reducidos**: última opción del menú; por omisión sigue la preferencia de movimiento del sistema

---

### Vidas

Empiezas con 3 corazones. Quedarte sin tiempo cuesta uno y reinicia el nivel. En tormenta eléctrica, un rayo cuesta uno si te alcanza subiendo o en el techo (máximo uno por tormenta).

---

## 🏢 Modo stand

Para dejar el juego solo en una feria: tabla del día, cualquier tecla empieza, turnos de 150 segundos, iniciales, y vuelta a la tabla tras 30 segundos sin teclas. No lee ni escribe las partidas normales. Necesita Google Chrome; no necesita internet.

- **Abrir**: doble clic en `booth.command` (macOS) o `booth.bat` (Windows). El idioma inicial se cambia en la línea `LANGUAGE` de ese archivo. Si el juego se cierra, se abre otra vez en 5 segundos.
- **Panel del personal**: mantener **Ctrl+Shift+B** 2 segundos. ← → muestra la tabla de otros días; borrar la de hoy pide ENTER dos veces.
- **Cerrar**: mantener **Cmd+Q** (macOS) o **Alt+F4** (Windows), y luego **S** en la ventana del lanzador antes de 5 segundos.
- **Control (gamepad)**: cruceta o palanca para moverse, A es ESPACIO, B es ESC, LB y RB giran la cámara, START pausa.
- Las tablas viven en la carpeta `booth-data`, junto al juego: no la borres durante la feria.

---

## 🌎 Ciudades y progresión

WISP Runner recorre 10 ciudades reales, cada una con 3 niveles y retos distintos:

1. Monterrey, México 🏔️ Cerro de la Silla · Faro del Comercio  
2. Ciudad de México, México 🌆 Ángel de la Independencia  
3. Guadalajara, México ⛪ Catedral · Minerva  
4. Rio de Janeiro, Brasil 🗿 Cristo Redentor · playa y morros  
5. São Paulo, Brasil 🏙️ Skyline denso  
6. Dallas, Texas, USA 🗼 Reunion Tower · puente Margaret Hunt Hill  
7. Bogotá, Colombia ⛰️ Andes y altura  
8. Buenos Aires, Argentina 🗽 Obelisco · La Boca  
9. Miami, Florida, USA 🌴 Art Deco · palmeras  
10. Grand Finale 🌎 Conecta toda la red

La dificultad sube a lo largo del recorrido con:
- Zonas de agarre y de negociación más estrechas
- Más antenas por instalar y menos tiempo
- Competidores más rápidos y numerosos

El clima varía según la ciudad (no siempre va a peor); las tormentas eléctricas aparecen a partir de Dallas.

---

## 📡 Fixed Wireless convertido en juego

WISP Runner convierte el trabajo diario de un técnico WISP en un juego arcade:

- **Alineación de antenas**  
  Mini-juego de azimuth/elevación con feedback de señal (dBm, barras de intensidad).
- **Clima dinámico**  
  Lluvia, viento, tormentas eléctricas y olas de calor afectan la velocidad, la subida, la señal o tus vidas.
- **Competidores**  
  Vans de cable, cuadrillas de fibra y jammers de interferencia pelean por las azoteas.
- **Progresión de carrera**  
  De Técnico Jr a Senior, Ingeniero RF y finalmente dueño del WISP.

Todo con un tono ligero, humor y muchos guiños a la comunidad WISP.

---

## 🧩 Pensado para stands de feria y páginas de ISP

Si eres un ISP u organizas eventos y quieres alojar el juego, ponerle tu marca o mostrarlo, pide permiso primero a través de https://github.com/mrhobbes79.

Con ese permiso, WISP Runner está diseñado para ser:

- **Fácil de desplegar**
  - Un solo archivo `wisp_runner_2.html`.
  - Con permiso, se puede alojar en cualquier web estática.
  - Funciona sin conexión: no carga nada de la red.

- **Ideal para stands en eventos**
  - Modo “kiosk” (demo) para pantallas de stands: **planeado, aún no existe** (ver roadmap).
  - Loop de juego corto (sesiones de 3–5 minutos).
  - Excelente para:
    - WISPA
    - WISPMX
    - ABRINT
    - Eventos regionales WISP

- **Personalizable para tu ISP** (**planeado, aún no existe**; ver roadmap)
  - Colores y branding configurables.
  - Mensajes de “Powered by <tu ISP>”.
  - Hooks opcionales de telemetría.

---

## ⚙️ Roadmap WISP Runner — Versión 2.0

WISP Runner ya es totalmente jugable, pero el foco de la versión 2.0 es dejarlo **listo para evento/feria**.

### 1. Mejor onboarding y tutorial

- [ ] Menú principal con:
  - [ ] **Play**
  - [ ] **Controles**
  - [ ] **Idioma** (EN/ES/PT)
- [ ] Pantalla clara de controles con iconos/teclas.
- [ ] Nivel 0 de entrenamiento:
  - Un solo edificio y antena.
  - Mensajes guiados (“acércate”, “sube”, “instala”, “alinea”).
  - Difícil perder; diseñado para explicar.

### 2. Curva de dificultad y balance

- [ ] Tabla de parámetros por ciudad:
  - Velocidad de competidores.
  - Frecuencia de clima.
  - Tolerancia de error en alineación.
- [ ] Modo “Training”:
  - Más tiempo para alinear.
  - Menos castigo por fallar.
  - Feedback más explícito de señal.
- [ ] Barra de señal más clara:
  - Colores (rojo/amarillo/verde).
  - Mensajes tipo “Señal perfecta / aceptable / mala”.

### 3. Modo stand / demo (kiosk)

- [ ] Modo “kiosk/demo” (activable vía configuración o query string):
  - Auto-demo cuando no hay input por X segundos.
  - Auto-reset tras inactividad prolongada.
  - Mensajes tipo “Presiona cualquier tecla para jugar”.
- [ ] Atract mode:
  - Animaciones ligeras en menú.
  - Posible mini-replay de un run grabado.

### 4. Branding para ISPs y asociaciones

Planeado, aún no existe. Usar tu marca requiere permiso por escrito.

- [ ] Objeto `ISP_CONFIG` con:
  - Nombre del ISP/asociación.
  - Slogan corto.
  - Colores primario/acento.
  - Logo (opcional).
- [ ] UI usa estos colores y textos:
  - HUD, menús, barra de señal.
  - “Powered by <ISP>” en footer.
- [ ] Pantallas finales personalizables:
  - Mensaje de agradecimiento.
  - Llamado a acción (visitar web, escanear QR, etc.).

### 5. Telemetría ligera (opt-in)

- [ ] Almacenar en `localStorage`:
  - Nivel máximo alcanzado.
  - Tiempo total jugado.
  - Idioma elegido.
- [ ] Hook opcional de analytics:
  - Función `reportTelemetry(eventName, data)` que se puede conectar a un endpoint HTTP si el ISP lo desea y tiene permiso.
  - Eventos recomendados:
    - `level_completed`
    - `city_unlocked`
    - `game_over`
    - `session_started` / `session_ended`

---

## 🧱 Stack técnico

- **Single HTML file** (`wisp_runner_2.html`)
- **HTML5 Canvas** + JavaScript (ES6+)
- **Web Audio API** (audio sintetizado, sin archivos externos)
- Funciona en cualquier navegador moderno de escritorio
- Sin dependencias ni build-step
- Autoprueba (solo Node, sin instalar nada): `node selfcheck.js` juega los 30 niveles con un bot

---

## ❤️ Comunidad

WISP Runner fue creado como un homenaje a la industria WISP y sus comunidades:

- [WISPA](https://www.wispa.org) — Wireless Internet Service Providers Association  
- [WISPMX](https://wisp.mx) — Comunidad WISP México  
- [ABRINT](https://abrint.com.br) — Associação Brasileira de Provedores de Internet  

Si eres parte de un WISP o asociación y quieres:
- Alojar el juego en tu sitio web,
- Mostrarlo en un stand de feria,
- O proponer la personalización con tu marca (planeada),

pide permiso a través de https://github.com/mrhobbes79.

---

## 📄 Licencia

[PolyForm Strict 1.0.0](LICENSE.md). Copyright 2026 Mesquite Tech S.A. de C.V. (Rigel Open Labs).

- Gratis para jugar con fines no comerciales.
- Sin permiso por escrito no se puede redistribuir el juego, crear versiones modificadas ni darle uso comercial.
- Si eres un ISP u organizas eventos y quieres alojar el juego, ponerle tu marca o mostrarlo, pide permiso a través de https://github.com/mrhobbes79.

Aplica a partir de esta versión: las copias publicadas antes bajo MIT conservan sus términos. Esto es un resumen; el texto que vale es el de [LICENSE.md](LICENSE.md).

---

_© 2026 WISP Runner | Hecho con ❤️ para la comunidad WISP._
