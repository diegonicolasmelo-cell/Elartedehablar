/* ==========================================================================
   Sonidos con Web Audio API. Todo se sintetiza en el navegador:
   no hay archivos de audio ni dependencias de red.
   - Efectos: beep, ding, éxito, fanfarria, brillo
   - Sonidos de animales: perro, gato, pájaro, pez, caballo
   - Música de fondo suave (bucle de arpegios)
   ========================================================================== */

const Sound = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;
  let musicBus = null;
  let noiseBuffer = null;

  /** Crea (o reanuda) el AudioContext. Llamar siempre desde un gesto del usuario. */
  function init() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);

      const musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.value = 1800;
      musicBus = ctx.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(musicFilter).connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function now() {
    return ctx.currentTime;
  }

  /** Nota simple con envolvente. */
  function tone(freq, t, dur, type = 'sine', vol = 0.3, dest = null, opts = {}) {
    const { attack = 0.01, release = 0.1 } = opts;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(dest || master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function getNoise() {
    if (!noiseBuffer) {
      const len = ctx.sampleRate;
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  function noise(t, dur, vol, cutoff) {
    const src = ctx.createBufferSource();
    src.buffer = getNoise();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  /* ---------- Efectos ---------- */

  function beep() {
    if (!init()) return;
    tone(880, now(), 0.12, 'sine', 0.25);
  }

  function ding() {
    if (!init()) return;
    const t = now();
    tone(1318.5, t, 0.45, 'sine', 0.25, null, { release: 0.35 });
    tone(2637, t, 0.3, 'sine', 0.06, null, { release: 0.25 });
  }

  function success() {
    if (!init()) return;
    const t = now();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, t + i * 0.09, 0.4, 'triangle', 0.22, null, { release: 0.25 });
    });
    tone(1567.98, t + 0.4, 0.5, 'sine', 0.12, null, { release: 0.4 });
  }

  function fanfare() {
    if (!init()) return;
    const t = now();
    const melody = [523.25, 523.25, 523.25, 659.25, 783.99, 659.25, 1046.5];
    const times = [0, 0.15, 0.3, 0.45, 0.65, 0.85, 1.05];
    melody.forEach((f, i) => {
      tone(f, t + times[i], i === melody.length - 1 ? 0.9 : 0.25, 'triangle', 0.22, null, { release: 0.2 });
      tone(f / 2, t + times[i], i === melody.length - 1 ? 0.9 : 0.25, 'sine', 0.12, null, { release: 0.2 });
    });
  }

  function sparkle() {
    if (!init()) return;
    const t = now();
    tone(987.77, t, 0.25, 'sine', 0.18, null, { release: 0.2 });
    tone(1318.5, t + 0.12, 0.35, 'sine', 0.18, null, { release: 0.3 });
  }

  /* ---------- Animales (devuelven la duración aproximada en ms) ---------- */

  function dog(t) {
    for (let i = 0; i < 2; i++) {
      const t0 = t + i * 0.3;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(430, t0);
      osc.frequency.exponentialRampToValueAtTime(150, t0 + 0.2);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = 4;
      f.frequency.setValueAtTime(1500, t0);
      f.frequency.exponentialRampToValueAtTime(450, t0 + 0.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.55, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.connect(f).connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.25);
      noise(t0, 0.07, 0.2, 1400);
    }
    return 650;
  }

  function cat(t) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(840, t + 0.35);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.95);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 7;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain).connect(osc.frequency);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1100;
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.1);
    g.gain.setValueAtTime(0.5, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    osc.connect(f).connect(g).connect(master);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 1.05);
    lfo.stop(t + 1.05);
    return 1050;
  }

  function bird(t) {
    const times = [0, 0.16, 0.32, 0.6, 0.76];
    times.forEach((dt, i) => {
      const t0 = t + dt;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2300 + (i % 2) * 300, t0);
      osc.frequency.exponentialRampToValueAtTime(3700, t0 + 0.06);
      osc.frequency.exponentialRampToValueAtTime(2500, t0 + 0.13);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    });
    return 950;
  }

  function fish(t) {
    const times = [0, 0.18, 0.33, 0.55, 0.68, 0.9];
    times.forEach((dt, i) => {
      const t0 = t + dt;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240 + i * 40, t0);
      osc.frequency.exponentialRampToValueAtTime(720, t0 + 0.1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    });
    return 1050;
  }

  function horse(t) {
    const make = (mult, vol) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1000 * mult, t);
      osc.frequency.exponentialRampToValueAtTime(1300 * mult, t + 0.15);
      osc.frequency.exponentialRampToValueAtTime(450 * mult, t + 1.1);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 80 * mult;
      lfo.connect(lfoGain).connect(osc.frequency);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 900;
      f.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
      g.gain.setValueAtTime(vol, t + 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      osc.connect(f).connect(g).connect(master);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 1.2);
      lfo.stop(t + 1.2);
    };
    make(1, 0.32);
    make(0.5, 0.14);
    return 1200;
  }

  const animals = { dog, cat, bird, fish, horse };

  /** Reproduce el sonido de un animal y devuelve su duración en ms (0 si no hay audio). */
  function playAnimal(kind) {
    if (!init()) return 0;
    const fn = animals[kind];
    if (!fn) return 0;
    return fn(now() + 0.02);
  }

  /* ---------- Música de fondo ---------- */

  const music = (() => {
    // Do – La menor – Fa – Sol (arpegios suaves)
    const chords = [
      [261.63, 329.63, 392.0, 523.25],
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ];
    const pattern = [0, 2, 1, 3, 2, 1, 0, 2];
    const STEP = 0.5; // segundos por nota
    const TARGET = 0.1; // volumen del bus de música
    let timer = null;
    let nextTime = 0;
    let step = 0;
    let running = false;

    function schedule() {
      if (!ctx) return;
      while (nextTime < ctx.currentTime + 0.6) {
        const chord = chords[Math.floor(step / pattern.length) % chords.length];
        const note = chord[pattern[step % pattern.length]];
        tone(note * 2, nextTime, STEP * 1.6, 'sine', 0.5, musicBus, { attack: 0.08, release: 0.5 });
        if (step % pattern.length === 0) {
          tone(chord[0] / 2, nextTime, STEP * pattern.length, 'triangle', 0.25, musicBus, { attack: 0.5, release: 1.5 });
        }
        nextTime += STEP;
        step++;
      }
    }

    function setGain(value) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setTargetAtTime(value, ctx.currentTime, 0.4);
    }

    function start() {
      if (!init() || running) return;
      running = true;
      nextTime = ctx.currentTime + 0.1;
      step = 0;
      schedule();
      timer = setInterval(schedule, 200);
      setGain(TARGET);
    }

    function stop() {
      if (!running) return;
      running = false;
      clearInterval(timer);
      timer = null;
      setGain(0);
    }

    /** Baja la música temporalmente (p. ej. mientras se graba). */
    function duck(on) {
      if (!running) return;
      setGain(on ? 0 : TARGET);
    }

    return {
      start,
      stop,
      duck,
      get running() {
        return running;
      },
    };
  })();

  return {
    get supported() {
      return !!AC;
    },
    get context() {
      return ctx;
    },
    init,
    beep,
    ding,
    success,
    fanfare,
    sparkle,
    playAnimal,
    music,
  };
})();
