/* ==========================================================================
   Datos de la app (sin base de datos).
   Para añadir palabras: agrega un objeto al array `items` del nivel.
   Para activar un nivel: pon `available: true` y rellena `items`.
   ========================================================================== */

const APP_DATA = {
  pointsPerWord: 10, // puntos por palabra grabada con voz
  recordSeconds: 4, // duración de la grabación (3-5 s)

  levels: [
    {
      id: 'animales',
      number: 1,
      title: 'Animales',
      emoji: '🐾',
      available: true,
      items: [
        {
          id: 'perro',
          name: 'Perro',
          emoji: '🐶',
          color: '#ffe3c4',
          syllables: ['pe', 'rro'],
          sound: { text: '¡Guau, guau!', say: 'guau guau', synth: 'dog' },
        },
        {
          id: 'gato',
          name: 'Gato',
          emoji: '🐱',
          color: '#e7ddff',
          syllables: ['ga', 'to'],
          sound: { text: '¡Miau!', say: 'miau', synth: 'cat' },
        },
        {
          id: 'pajaro',
          name: 'Pájaro',
          emoji: '🐦',
          color: '#d3efff',
          syllables: ['pá', 'ja', 'ro'],
          sound: { text: '¡Pío, pío!', say: 'pío pío', synth: 'bird' },
        },
        {
          id: 'pez',
          name: 'Pez',
          emoji: '🐟',
          color: '#cdf5e3',
          syllables: ['pez'],
          sound: { text: '¡Glu, glu!', say: 'glu glu', synth: 'fish' },
        },
        {
          id: 'caballo',
          name: 'Caballo',
          emoji: '🐴',
          color: '#f7e6cc',
          syllables: ['ca', 'ba', 'llo'],
          sound: { text: '¡Iiiih!', say: 'jiii', synth: 'horse' },
        },
      ],
    },
    {
      id: 'colores',
      number: 2,
      title: 'Colores',
      emoji: '🎨',
      available: false,
      items: [],
    },
    {
      id: 'objetos',
      number: 3,
      title: 'Objetos',
      emoji: '🧸',
      available: false,
      items: [],
    },
  ],

  messages: {
    success: ['¡Excelente!', '¡Muy bien!', '¡Genial!', '¡Bravo!', '¡Lo hiciste muy bien!', '¡Fantástico!'],
    silent: ['¡Sigue intentando! No te escuché', '¡Casi! Habla un poquito más fuerte', '¡Sigue intentando! Acércate al micrófono'],
    end: {
      3: '¡Eres una estrella!',
      2: '¡Muy bien hecho!',
      1: '¡Buen trabajo!',
      0: '¡Sigue intentando!',
    },
  },
};
