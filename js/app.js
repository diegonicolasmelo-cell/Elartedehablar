/* ==========================================================================
   Lógica de la app: pantallas, flujo de juego, puntos y estrellas.
   Depende de: APP_DATA, Storage, Sound, Speech, Recorder, Confetti.
   ========================================================================== */

(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const SYL_COLORS = ['#ffd9e3', '#d9f0ff', '#dff7e8', '#fff1c9', '#e8e0ff'];

  /* ---------- Elementos ---------- */
  const el = {
    screens: { start: $('#screen-start'), game: $('#screen-game'), end: $('#screen-end') },

    // inicio
    levelList: $('#level-list'),
    bestScore: $('#best-score'),
    startBtn: $('#btn-start'),
    voiceSelect: $('#voice-select'),
    musicSetting: $('#music-setting'),
    supportHint: $('#support-hint'),

    // juego
    homeBtn: $('#btn-home'),
    hudLevel: $('#hud-level'),
    pointsValue: $('#points-value'),
    pointsPop: $('#points-pop'),
    musicBtn: $('#btn-music'),
    progressBar: $('#progress-bar'),
    progressFill: $('#progress-fill'),
    progressText: $('#progress-text'),
    card: $('#animal-card'),
    emoji: $('#animal-emoji'),
    name: $('#animal-name'),
    syllables: $('#syllables'),
    stars: $$('#stars .star'),
    bubble: $('#bubble'),
    listenBtn: $('#btn-listen'),
    slowBtn: $('#btn-slow'),
    animalSoundBtn: $('#btn-animal-sound'),
    recordBtn: $('#btn-record'),
    recordLabel: $('#record-label'),
    playbackBtn: $('#btn-playback'),
    feedback: $('#feedback'),
    nextBtn: $('#btn-next'),
    nextLabel: $('#next-label'),
    skipBtn: $('#btn-skip'),

    // overlay de grabación
    overlay: $('#record-overlay'),
    overlayEmoji: $('#record-emoji'),
    overlayPrompt: $('#record-prompt'),
    overlayHint: $('#record-hint'),
    micBox: $('#mic-box'),
    micHalo: $('#mic-halo'),
    ring: $('#ring-fg'),

    // confirmar salida
    confirm: $('#confirm-exit'),
    exitYes: $('#btn-exit-yes'),
    exitNo: $('#btn-exit-no'),

    // fin
    endStars: $$('#end-stars .big-star'),
    endMessage: $('#end-message'),
    endPoints: $('#end-points'),
    endRecord: $('#end-record'),
    endSummary: $('#end-summary'),
    replayBtn: $('#btn-replay'),
    changeLevelBtn: $('#btn-change-level'),

    player: $('#player'),
  };

  /* ---------- Estado ---------- */
  const state = {
    levelId: APP_DATA.levels.find((l) => l.available).id,
    level: null,
    index: 0,
    progress: {}, // wordId -> { listened, recorded, voiced, points }
    phase: 'idle', // idle | recording | done
    recordingUrl: null,
    settings: Storage.getSettings(),
    bubbleTimer: null,
  };

  const currentWord = () => state.level.items[state.index];

  function wordProgress(word = currentWord()) {
    if (!state.progress[word.id]) {
      state.progress[word.id] = { listened: false, recorded: false, voiced: false, points: 0 };
    }
    return state.progress[word.id];
  }

  const wordStars = (p) => (p.listened ? 1 : 0) + (p.recorded ? 1 : 0) + (p.voiced ? 1 : 0);
  const totalPoints = () => Object.values(state.progress).reduce((sum, p) => sum + p.points, 0);
  const totalStars = () => Object.values(state.progress).reduce((sum, p) => sum + wordStars(p), 0);

  /* ---------- Utilidades de interfaz ---------- */
  function showScreen(name) {
    Object.entries(el.screens).forEach(([key, section]) => {
      section.hidden = key !== name;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Aplica una clase con animación CSS y la quita al terminar (solo si la animación es del propio nodo). */
  function animate(node, className) {
    node.classList.remove(className);
    void node.offsetWidth; // reinicia la animación
    node.classList.add(className);
    const onEnd = (e) => {
      if (e.target !== node) return;
      node.classList.remove(className);
      node.removeEventListener('animationend', onEnd);
    };
    node.addEventListener('animationend', onEnd);
  }

  /** Efecto de botón pulsado (sin animación CSS, por tiempo). */
  function press(btn) {
    btn.classList.add('is-active');
    setTimeout(() => btn.classList.remove('is-active'), 160);
  }

  function showBubble(text) {
    clearTimeout(state.bubbleTimer);
    el.bubble.textContent = text;
    el.bubble.hidden = true;
    void el.bubble.offsetWidth; // vuelve a lanzar la animación de entrada
    el.bubble.hidden = false;
    state.bubbleTimer = setTimeout(() => {
      el.bubble.hidden = true;
    }, 2600);
  }

  function showFeedback(text, kind) {
    el.feedback.textContent = text;
    el.feedback.className = 'feedback' + (kind ? ` is-${kind}` : '');
  }

  function setMusicButtons() {
    const on = !!state.settings.music;
    el.musicBtn.textContent = on ? '🎵' : '🔇';
    el.musicBtn.setAttribute('aria-pressed', String(on));
    el.musicSetting.checked = on;
  }

  function applyMusic() {
    if (state.settings.music && !el.screens.game.hidden) Sound.music.start();
    else Sound.music.stop();
  }

  function toggleMusic(value) {
    state.settings = Storage.setSettings({ music: value });
    setMusicButtons();
    applyMusic();
  }

  /* ---------- Pantalla inicial ---------- */
  function renderLevels() {
    el.levelList.innerHTML = '';
    APP_DATA.levels.forEach((level) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-card';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(level.id === state.levelId));
      btn.disabled = !level.available;
      btn.dataset.level = level.id;
      btn.style.setProperty('--tint', level.available ? '#fff4d6' : '#f1efe9');
      const meta = level.available ? `${level.items.length} palabras` : 'Próximamente';
      btn.innerHTML = `
        <span class="level-card__emoji" aria-hidden="true">${level.emoji}</span>
        <span class="level-card__text">
          <span class="level-card__title">Nivel ${level.number} · ${level.title}</span>
          <span class="level-card__meta">${meta}</span>
        </span>
        <span class="level-card__check" aria-hidden="true">${level.available ? '' : '🔒'}</span>`;
      btn.addEventListener('click', () => selectLevel(level.id));
      el.levelList.appendChild(btn);
    });
    renderBest();
  }

  function selectLevel(id) {
    state.levelId = id;
    $$('.level-card').forEach((card) => {
      const selected = card.dataset.level === id;
      card.setAttribute('aria-checked', String(selected));
      card.querySelector('.level-card__check').textContent = selected ? '✅' : card.disabled ? '🔒' : '';
    });
    renderBest();
  }

  function renderBest() {
    const best = Storage.getBest(state.levelId);
    el.bestScore.textContent = best ? `🏆 Mejor puntuación: ${best.points} puntos · ${best.stars} estrellas` : '¡Juega para conseguir tu primera puntuación!';
  }

  function renderVoices() {
    const voices = Speech.getVoices();
    const currentValue = state.settings.voiceURI || '';
    el.voiceSelect.innerHTML = '<option value="">Automática (español)</option>';
    voices.forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      el.voiceSelect.appendChild(opt);
    });
    el.voiceSelect.value = voices.some((v) => v.voiceURI === currentValue) ? currentValue : '';
    Speech.setVoice(el.voiceSelect.value);
  }

  function renderSupportHint() {
    const notes = [];
    if (!Speech.supported) notes.push('Este navegador no puede leer las palabras en voz alta.');
    if (!Recorder.supported) notes.push('Sin micrófono: el niño podrá decir la palabra en voz alta igualmente.');
    if (!Sound.supported) notes.push('Este navegador no puede reproducir los sonidos.');
    el.supportHint.textContent = notes.join(' ');
    el.supportHint.hidden = notes.length === 0;
  }

  /* ---------- Juego ---------- */
  function startGame() {
    Sound.init();
    Speech.warmUp();

    state.level = APP_DATA.levels.find((l) => l.id === state.levelId);
    state.index = 0;
    state.progress = {};
    state.phase = 'idle';

    el.hudLevel.textContent = `${state.level.emoji} ${state.level.title}`;
    el.hudLevel.title = `Nivel ${state.level.number} · ${state.level.title}`;
    el.progressBar.setAttribute('aria-valuemax', String(state.level.items.length));
    showScreen('game');
    applyMusic();
    renderWord();
  }

  function renderHud() {
    const total = state.level.items.length;
    const done = state.index + (state.phase === 'done' ? 1 : 0);
    el.pointsValue.textContent = String(totalPoints());
    el.progressText.textContent = `${state.index + 1} / ${total}`;
    el.progressFill.style.width = `${(done / total) * 100}%`;
    el.progressBar.setAttribute('aria-valuenow', String(done));
  }

  function renderStars() {
    const p = wordProgress();
    const flags = [p.listened, p.recorded, p.voiced];
    el.stars.forEach((star, i) => {
      const wasOn = star.classList.contains('is-on');
      star.classList.toggle('is-on', flags[i]);
      if (flags[i] && !wasOn) animate(star, 'is-pop');
    });
  }

  function revokeRecording() {
    if (state.recordingUrl) URL.revokeObjectURL(state.recordingUrl);
    state.recordingUrl = null;
    el.player.removeAttribute('src');
  }

  function renderWord() {
    const word = currentWord();
    state.phase = 'idle';
    revokeRecording();
    Speech.cancel();

    el.card.style.setProperty('--tint', word.color);
    el.emoji.textContent = word.emoji;
    el.name.textContent = word.name.toUpperCase();

    el.syllables.innerHTML = '';
    word.syllables.forEach((syl, i) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'syl';
      chip.textContent = syl.toUpperCase();
      chip.style.setProperty('--syl-bg', SYL_COLORS[i % SYL_COLORS.length]);
      chip.setAttribute('aria-label', `Escuchar sílaba ${syl}`);
      chip.addEventListener('click', () => {
        animate(chip, 'is-pulse');
        Speech.speak(syl, { rate: 0.7 });
      });
      el.syllables.appendChild(chip);
    });

    el.animalSoundBtn.hidden = !word.sound;
    el.playbackBtn.hidden = true;
    el.nextBtn.hidden = true;
    el.skipBtn.hidden = false;
    el.recordLabel.textContent = 'GRABAR MI VOZ';
    el.bubble.hidden = true;
    showFeedback('', null);

    renderHud();
    renderStars();
    animate(el.card, 'is-enter');
  }

  function addPoints(points) {
    const p = wordProgress();
    const before = p.points;
    p.points = Math.max(p.points, points);
    const delta = p.points - before;
    if (delta > 0) {
      el.pointsPop.textContent = `+${delta}`;
      animate(el.pointsPop, 'is-pop');
    }
    renderHud();
  }

  function onListen(slow) {
    Sound.init();
    const word = currentWord();
    animate(el.emoji, 'is-wiggle');
    press(slow ? el.slowBtn : el.listenBtn);
    Speech.speak(word.name, slow ? { rate: 0.55, pitch: 1 } : { rate: 0.85 });
    wordProgress().listened = true;
    renderStars();
  }

  async function onAnimalSound() {
    const word = currentWord();
    if (!word.sound) return;
    Speech.cancel();
    animate(el.emoji, 'is-jump');
    showBubble(word.sound.text);
    const duration = Sound.playAnimal(word.sound.synth);
    await wait(duration + 150);
    // Solo leemos la onomatopeya si el niño sigue en la misma palabra
    if (currentWord() === word && state.phase !== 'recording') {
      Speech.speak(word.sound.say, { rate: 0.9, pitch: 1.15 });
    }
  }

  /* --- Grabación --- */
  function setMicLevel(level) {
    const scale = 1 + Math.min(level * 6, 1.4);
    el.micHalo.style.transform = `scale(${scale})`;
  }

  function startRing(seconds) {
    el.ring.style.setProperty('--ring-duration', `${seconds}s`);
    el.ring.classList.remove('is-running');
    void el.ring.getBoundingClientRect();
    el.ring.classList.add('is-running');
  }

  function openOverlay(word) {
    el.overlayEmoji.textContent = word.emoji;
    el.overlayPrompt.textContent = 'Preparando el micrófono…';
    el.overlayHint.textContent = 'Un momento…';
    el.micBox.classList.add('is-waiting');
    el.ring.classList.remove('is-running');
    el.micHalo.style.transform = 'scale(1)';
    el.overlay.hidden = false;
  }

  function setOverlayRecording(word, fallback) {
    el.micBox.classList.remove('is-waiting');
    el.overlayPrompt.textContent = `¡Di: ${word.name.toUpperCase()}!`;
    el.overlayHint.textContent = fallback ? 'Sin micrófono · ¡Dilo en voz alta!' : 'Te escucho… 🎧';
  }

  function closeOverlay() {
    el.overlay.hidden = true;
    el.ring.classList.remove('is-running');
  }

  async function onRecord() {
    if (state.phase === 'recording') return;
    state.phase = 'recording';
    Sound.init();
    Speech.cancel();
    Sound.music.duck(true);

    const word = currentWord();
    const seconds = APP_DATA.recordSeconds;
    el.recordBtn.classList.add('is-recording');
    openOverlay(word);

    let result = null;
    if (Recorder.supported) {
      try {
        result = await Recorder.record({
          durationMs: seconds * 1000,
          onStart: () => {
            setOverlayRecording(word, false);
            Sound.beep();
            startRing(seconds);
          },
          onLevel: setMicLevel,
        });
      } catch (err) {
        console.warn('Micrófono no disponible, modo sin micrófono:', err && err.name);
        result = null;
      }
    }

    if (!result) {
      // Modo sin micrófono: el niño dice la palabra en voz alta con la cuenta atrás
      setOverlayRecording(word, true);
      Sound.beep();
      startRing(seconds);
      await wait(seconds * 1000);
      result = { fallback: true, hadVoice: true, url: null };
    }

    Sound.ding();
    closeOverlay();
    el.recordBtn.classList.remove('is-recording');
    Sound.music.duck(false);
    finishRecording(result);
  }

  function finishRecording(result) {
    const p = wordProgress();
    p.recorded = true;

    revokeRecording();
    state.recordingUrl = result.url || null;
    el.playbackBtn.hidden = !state.recordingUrl;
    if (state.recordingUrl) el.player.src = state.recordingUrl;

    if (result.hadVoice) {
      p.voiced = true;
      addPoints(APP_DATA.pointsPerWord);
      const message = rand(APP_DATA.messages.success);
      showFeedback(message, 'success');
      Sound.success();
      Confetti.burst(90);
      setTimeout(() => Speech.speak(message, { rate: 1 }), 450);
    } else {
      addPoints(APP_DATA.pointsPerWord / 2);
      const message = rand(APP_DATA.messages.silent);
      showFeedback(message, 'gentle');
      Sound.sparkle();
      setTimeout(() => Speech.speak(message, { rate: 1 }), 350);
    }

    state.phase = 'done';
    el.recordLabel.textContent = 'GRABAR OTRA VEZ';
    const isLast = state.index >= state.level.items.length - 1;
    el.nextLabel.textContent = isLast ? 'TERMINAR' : 'SIGUIENTE';
    el.nextBtn.hidden = false;
    el.skipBtn.hidden = true;
    renderStars();
    renderHud();
  }

  function onPlayback() {
    if (!state.recordingUrl) return;
    Speech.cancel();
    el.player.currentTime = 0;
    const promise = el.player.play();
    if (promise && promise.catch) promise.catch(() => {});
    press(el.playbackBtn);
    animate(el.emoji, 'is-wiggle');
  }

  function onNext() {
    Speech.cancel();
    if (state.index >= state.level.items.length - 1) {
      endGame();
      return;
    }
    state.index++;
    renderWord();
  }

  /* ---------- Fin ---------- */
  function endGame() {
    const points = totalPoints();
    const stars = totalStars();
    const maxStars = state.level.items.length * 3;
    const rating = stars >= maxStars ? 3 : stars >= Math.ceil(maxStars * 0.66) ? 2 : stars >= Math.ceil(maxStars * 0.33) ? 1 : 0;
    const { isRecord } = Storage.recordSession({ levelId: state.level.id, points, stars });

    el.endPoints.textContent = String(points);
    el.endMessage.textContent = APP_DATA.messages.end[rating];
    el.endRecord.hidden = !isRecord;
    el.endStars.forEach((star, i) => star.classList.toggle('is-on', i < rating));

    el.endSummary.innerHTML = '';
    state.level.items.forEach((word) => {
      const p = wordProgress(word);
      const n = wordStars(p);
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="summary__emoji" aria-hidden="true">${word.emoji}</span>
        <span class="summary__name">${word.name}</span>
        <span class="summary__stars" aria-label="${n} de 3 estrellas">${'★'.repeat(n)}<span class="off">${'★'.repeat(3 - n)}</span></span>`;
      el.endSummary.appendChild(li);
    });

    revokeRecording();
    showScreen('end');
    Sound.fanfare();
    Confetti.burst(160);
    setTimeout(() => {
      Speech.speak(`¡Terminaste! Conseguiste ${points} puntos. ${APP_DATA.messages.end[rating]}`, { rate: 0.95 });
    }, 900);
  }

  function goHome() {
    Speech.cancel();
    Sound.music.stop();
    revokeRecording();
    state.phase = 'idle';
    el.confirm.hidden = true;
    renderBest();
    showScreen('start');
  }

  /* ---------- Eventos ---------- */
  function bindEvents() {
    el.startBtn.addEventListener('click', startGame);

    el.voiceSelect.addEventListener('change', () => {
      state.settings = Storage.setSettings({ voiceURI: el.voiceSelect.value });
      Speech.setVoice(el.voiceSelect.value);
      Speech.warmUp();
      Speech.speak('Hola, vamos a jugar', { rate: 0.9 });
    });
    el.musicSetting.addEventListener('change', () => toggleMusic(el.musicSetting.checked));
    el.musicBtn.addEventListener('click', () => toggleMusic(!state.settings.music));

    el.listenBtn.addEventListener('click', () => onListen(false));
    el.slowBtn.addEventListener('click', () => onListen(true));
    el.animalSoundBtn.addEventListener('click', onAnimalSound);
    el.recordBtn.addEventListener('click', onRecord);
    el.playbackBtn.addEventListener('click', onPlayback);
    el.nextBtn.addEventListener('click', onNext);
    el.skipBtn.addEventListener('click', onNext);

    el.homeBtn.addEventListener('click', () => {
      if (state.phase === 'recording') return;
      el.confirm.hidden = false;
      el.exitNo.focus();
    });
    el.exitNo.addEventListener('click', () => {
      el.confirm.hidden = true;
    });
    el.exitYes.addEventListener('click', goHome);

    el.replayBtn.addEventListener('click', startGame);
    el.changeLevelBtn.addEventListener('click', goHome);

    Speech.onVoices(renderVoices);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        Speech.cancel();
        Sound.music.duck(true);
      } else {
        Sound.music.duck(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.confirm.hidden) el.confirm.hidden = true;
    });
  }

  /* ---------- Arranque ---------- */
  function init() {
    Speech.setVoice(state.settings.voiceURI);
    renderLevels();
    renderVoices();
    renderSupportHint();
    setMusicButtons();
    bindEvents();
    showScreen('start');
  }

  init();
})();
