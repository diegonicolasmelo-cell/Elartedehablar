/* Juegos breves de vocales, números y palabras. Sin cuentas ni envío de datos. */
(() => {
  'use strict';
  const vowels = [
    { letter: 'A', word: 'avión', icon: '✈️' },
    { letter: 'E', word: 'estrella', icon: '⭐' },
    { letter: 'I', word: 'isla', icon: '🏝️' },
    { letter: 'O', word: 'oso', icon: '🐻' },
    { letter: 'U', word: 'uva', icon: '🍇' }
  ];
  const words = [
    { name: 'barco', icon: '⛵', syllables: 'bar-co' },
    { name: 'gato', icon: '🐱', syllables: 'ga-to' },
    { name: 'luna', icon: '🌙', syllables: 'lu-na' },
    { name: 'perro', icon: '🐶', syllables: 'pe-rro' },
    { name: 'pelota', icon: '⚽', syllables: 'pe-lo-ta' },
    { name: 'sol', icon: '☀️', syllables: 'sol' }
  ];
  const games = {
    vowels: { title: 'Las vocales', icon: '🔤', total: 5 },
    numbers: { title: 'Los números', icon: '🔢', total: 5 },
    words: { title: 'Las palabras', icon: '🖼️', total: 6 }
  };
  const screen = document.getElementById('learning-screen');
  const title = document.getElementById('learning-title');
  const counter = document.getElementById('learning-counter');
  const prompt = document.getElementById('learning-prompt');
  const visual = document.getElementById('learning-visual');
  const choices = document.getElementById('learning-choices');
  const feedback = document.getElementById('learning-feedback');
  const next = document.getElementById('learning-next');
  const replay = document.getElementById('learning-replay');
  const home = document.getElementById('learning-home');
  let mode = null;
  let index = 0;
  let solved = false;
  let timer = null;
  let generation = 0;
  let attempts = 0;
  const say = (message) => {
    if (typeof Speech !== 'undefined' && Speech.supported) Speech.speak(message, { rate: 0.8 });
  };
  const clearVoice = () => {
    if (typeof Speech !== 'undefined') Speech.cancel();
    clearTimeout(timer);
  };
  const shuffled = (items) => items.slice().sort(() => Math.random() - 0.5);
  function question() {
    if (mode === 'vowels') {
      const item = vowels[index];
      return { instruction: 'Toca la vocal ' + item.letter,
        prompt: '¿Dónde está la ' + item.letter + '?', visual: item.icon + '  ' + item.word,
        options: shuffled(vowels.map(v => ({ label: v.letter, value: v.letter }))),
        answer: item.letter };
    }
    if (mode === 'numbers') {
      const n = index + 1;
      const distractors = [n - 1, n + 1, n - 2, n + 2].filter(v => v >= 1 && v <= 5 && v !== n);
      const nums = shuffled([n, ...distractors.slice(0, 2)]);
      return { instruction: 'Cuenta los barcos. ¿Cuántos hay?',
        prompt: '¿Cuántos barcos hay?', visual: Array(n).fill('⛵').join(' '),
        options: nums.map(v => ({ label: String(v), value: String(v) })),
        answer: String(n) };
    }
    const item = words[index];
    const other = shuffled(words.filter(v => v !== item)).slice(0, 2);
    return { instruction: 'Busca ' + item.name,
      prompt: 'Toca ' + item.name, visual: 'Escucha y busca la imagen',
      options: shuffled([item, ...other]).map(v => ({
        label: v.icon, value: v.name, accessible: v.name
      })), answer: item.name };
  }
  function render() {
    clearVoice();
    generation++;
    solved = false;
    attempts = 0;
    const token = generation;
    const q = question();
    title.textContent = games[mode].icon + ' ' + games[mode].title;
    counter.textContent = (index + 1) + ' de ' + games[mode].total;
    prompt.textContent = q.prompt;
    visual.textContent = q.visual;
    feedback.textContent = '';
    next.hidden = true;
    choices.replaceChildren();
    q.options.forEach(opt => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'learning-choice';
      button.textContent = opt.label;
      button.setAttribute('aria-label', opt.accessible || opt.label);
      button.addEventListener('click', () => {
        if (solved || token !== generation) return;
        if (opt.value === q.answer) {
          solved = true;
          button.classList.add('is-right');
          choices.querySelectorAll('button').forEach(b => { b.disabled = true; });
          feedback.textContent = '¡Sí! ' + (mode === 'vowels' ? q.answer + ' de ' + vowels[index].word : mode === 'numbers' ? q.answer + ' barcos' : q.answer);
          feedback.dataset.kind = 'right';
          if (typeof Sound !== 'undefined') { Sound.init(); Sound.success(); }
          say(feedback.textContent);
          next.hidden = false;
          next.focus();
        } else {
          attempts++;
          button.classList.add('is-try');
          feedback.textContent = 'Probemos otra vez. Puedes escuchar la pista.';
          feedback.dataset.kind = 'try';
          say('Probemos otra vez');
          if (attempts >= 2) {
            const clue = choices.querySelectorAll('button');
            clue.forEach(b => { if (b.getAttribute('aria-label') === q.answer) b.classList.add('is-hint'); });
          }
        }
      });
      choices.appendChild(button);
    });
    timer = setTimeout(() => { if (token === generation && !screen.hidden) say(q.instruction); }, 250);
  }
  function open(which) {
    clearVoice();
    mode = which;
    index = 0;
    document.getElementById('screen-start').hidden = true;
    screen.hidden = false;
    window.scrollTo(0, 0);
    render();
  }
  function finish() {
    clearVoice();
    generation++;
    title.textContent = '🎉 ¡Terminaste!';
    counter.textContent = '';
    prompt.textContent = '¡Jugaste todas las rondas!';
    visual.textContent = '🌟';
    choices.replaceChildren();
    feedback.textContent = 'Puedes volver a jugar cuando quieras.';
    feedback.dataset.kind = 'right';
    replay.hidden = false;
    next.hidden = true;
    say('¡Terminaste! Muy bien.');
  }
  function close() {
    clearVoice();
    generation++;
    mode = null;
    screen.hidden = true;
    replay.hidden = true;
    document.getElementById('screen-start').hidden = false;
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('[data-learning-game]').forEach(button => {
    button.addEventListener('click', () => open(button.dataset.learningGame));
  });
  document.getElementById('learning-listen').addEventListener('click', () => {
    if (mode && !solved) say(question().instruction);
  });
  next.addEventListener('click', () => {
    if (!solved) return;
    index++;
    if (index < games[mode].total) render();
    else finish();
  });
  replay.addEventListener('click', () => { if (mode) open(mode); });
  home.addEventListener('click', close);
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode) clearVoice(); });
})();