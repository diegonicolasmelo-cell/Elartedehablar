# El Arte de Hablar 🗣️

App web interactiva para **estimulación del lenguaje infantil**. El niño ve un animal, escucha cómo se pronuncia su nombre, lo repite grabando su voz y recibe un refuerzo positivo. Pensada para niños en edad preescolar/escolar con dificultades del lenguaje.

> Estado actual: **Animales** con 5 palabras y tres juegos breves: **Vocales**, **Números (1 a 5)** y **Palabras**. Colores y Objetos siguen preparados como futuros niveles.

## Cómo usarla

No necesita instalación ni servidor: es HTML, CSS y JavaScript sin dependencias.

- **Opción 1:** abre `index.html` directamente en el navegador.
- **Opción 2 (recomendada para el micrófono):** sírvela desde cualquier servidor estático, por ejemplo:

  ```bash
  python3 -m http.server 8000
  # luego abre http://localhost:8000
  ```

  Los navegadores solo permiten el micrófono en `localhost` o en páginas `https://`. GitHub Pages, Netlify o Vercel funcionan sin configuración.

Funciona en móvil y escritorio. Probada en Chrome/Edge y Safari.

## Juegos breves

Desde la pantalla inicial se accede a tres actividades sin lectura previa ni cuenta:

- **Vocales:** escucha una vocal y tócala entre las cinco opciones; muestra un ejemplo visual (A de avión, E de estrella, I de isla, O de oso y U de uva).
- **Números:** cuenta barcos y escoge el número del 1 al 5 entre tres opciones.
- **Palabras:** escucha una palabra y escoge entre tres dibujos (barco, gato, luna, perro, pelota y sol).

Cada actividad ofrece **Escuchar otra vez**, permite reintentar las respuestas y da una pista visual después de dos intentos. Al terminar, **Volver a jugar** reinicia las rondas. Los juegos usan la voz del navegador y los sonidos que ya existen en la app. Los emoji pueden variar según el dispositivo.

## Flujo de juego

1. **Inicio:** elegir nivel y pulsar **EMPEZAR**. Se muestra la mejor puntuación guardada.
2. **Juego:** por cada palabra
   - Imagen grande (emoji), nombre en mayúsculas y sílabas (tocar una sílaba la lee por separado).
   - 🔊 **ESCUCHAR** lee la palabra en español. 🐢 la lee despacio.
   - 🐾 **SONIDO DEL ANIMAL** reproduce el sonido sintetizado y la onomatopeya ("¡Guau, guau!").
   - 🎤 **GRABAR MI VOZ** abre el micrófono 4 segundos con cuenta atrás visual y medidor de volumen.
   - Refuerzo positivo: sonido alegre, confeti, mensaje ("¡Excelente!", "¡Muy bien!"…) y **+10 puntos**.
   - ▶️ **ESCUCHAR MI VOZ** reproduce la grabación. **SIGUIENTE** pasa a la palabra siguiente.
3. **Fin:** puntos totales, estrellas (0-3), resumen por palabra, "¡Nuevo récord!" y botones **Volver a jugar** / **Cambiar nivel**.

### Estrellas por palabra (participación)

| Estrella | Se consigue al… |
| --- | --- |
| ★ | escuchar la palabra |
| ★ | grabar la voz |
| ★ | escucharse voz en la grabación |

No hay análisis de pronunciación: solo se detecta si hubo sonido mientras se grababa. Si la grabación fue silenciosa se muestra "¡Sigue intentando!", se dan 5 puntos y se puede volver a grabar.

Si el micrófono no está disponible o el permiso se deniega, la app pasa a **modo sin micrófono**: el niño dice la palabra en voz alta durante la cuenta atrás y recibe el refuerzo igualmente.

## Tecnología

| Función | API |
| --- | --- |
| Pronunciación | Web Speech API (`speechSynthesis`), voz en español elegida automáticamente o desde Ajustes |
| Captura de voz | `getUserMedia` + `MediaRecorder` (sin análisis) |
| Medidor de volumen y detección de sonido | Web Audio API (`AnalyserNode`) |
| Efectos, sonidos de animales y música de fondo | Web Audio API, todo sintetizado (sin archivos de audio ni red) |
| Confeti | `<canvas>` |
| Puntuaciones y ajustes | `localStorage` (clave `elartedehablar.v1`) |

Accesibilidad: botones de 64-88 px, texto grande, `aria-live` para mensajes, sin efectos estroboscópicos y soporte de `prefers-reduced-motion`.

## Estructura

```
index.html        Pantallas (inicio, juego, fin) y overlays
css/styles.css    Estilos: paleta pastel, botones redondos, animaciones
js/data.js        Niveles, palabras, sílabas, onomatopeyas y mensajes
js/storage.js     localStorage (mejor puntuación, partidas, ajustes)
js/audio.js       Web Audio: efectos, sonidos de animales, música de fondo
js/speech.js      Web Speech API: lectura de palabras y elección de voz
js/recorder.js    Grabación con MediaRecorder y medidor de nivel
js/confetti.js    Confeti en canvas
js/app.js         Lógica de pantallas, flujo de juego, puntos y estrellas
js/learning.js    Actividades de vocales, conteo y palabras
css/learning.css  Estilos de las nuevas actividades
```

## Añadir palabras o niveles

Todo está en `js/data.js`. Cada palabra es un objeto:

```js
{
  id: 'vaca',
  name: 'Vaca',
  emoji: '🐮',
  color: '#ffe3c4',                 // fondo de la tarjeta
  syllables: ['va', 'ca'],
  sound: { text: '¡Muuu!', say: 'muuu', synth: 'cow' }, // opcional (solo animales)
}
```

Para activar un nivel, pon `available: true` y rellena `items`. Los sonidos sintetizados disponibles están en `js/audio.js` (`dog`, `cat`, `bird`, `fish`, `horse`); para un animal sin sintetizador basta con omitir `synth` y se leerá solo la onomatopeya.
