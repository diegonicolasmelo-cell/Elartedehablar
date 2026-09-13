/* ==========================================================================
   Pronunciación con Web Speech API (speechSynthesis).
   Elige automáticamente una voz en español y permite fijar una preferida.
   ========================================================================== */

const Speech = (() => {
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const LANG_PREFS = ['es-es', 'es-mx', 'es-us', 'es-ar', 'es-co', 'es-cl', 'es'];
  const NICE_NAMES = /google|monica|mónica|paulina|helena|sabina|lucia|lucía|elvira|marisol|laura|conchita|penélope|penelope|natural|neural|premium|enhanced|online/i;

  let voices = [];
  let preferredURI = '';
  let current = null; // evita que Chrome recoja la utterance antes de terminar
  const listeners = new Set();

  function loadVoices() {
    if (!supported) return [];
    const all = window.speechSynthesis.getVoices() || [];
    voices = all.filter((v) => /^es/i.test(v.lang));
    return voices;
  }

  if (supported) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      loadVoices();
      listeners.forEach((fn) => fn(voices));
    };
  }

  function pickVoice() {
    if (!voices.length) loadVoices();
    if (preferredURI) {
      const v = voices.find((x) => x.voiceURI === preferredURI);
      if (v) return v;
    }
    for (const pref of LANG_PREFS) {
      const candidates = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(pref));
      if (candidates.length) {
        return candidates.find((v) => NICE_NAMES.test(v.name)) || candidates.find((v) => v.default) || candidates[0];
      }
    }
    return null;
  }

  /**
   * Lee un texto en voz alta. Devuelve una promesa que se resuelve al terminar
   * (true) o si no se pudo leer (false).
   */
  function speak(text, options = {}) {
    if (!supported || !text) return Promise.resolve(false);
    const { rate = 0.85, pitch = 1.05, lang = 'es-ES' } = options;
    const synth = window.speechSynthesis;

    return new Promise((resolve) => {
      const go = () => {
        const u = new SpeechSynthesisUtterance(text);
        const voice = pickVoice();
        if (voice) {
          u.voice = voice;
          u.lang = voice.lang;
        } else {
          u.lang = lang;
        }
        u.rate = rate;
        u.pitch = pitch;
        u.volume = 1;

        let done = false;
        const finish = (ok) => {
          if (done) return;
          done = true;
          if (current === u) current = null;
          resolve(ok);
        };
        u.onend = () => finish(true);
        u.onerror = () => finish(false);
        current = u;
        try {
          synth.speak(u);
        } catch (err) {
          finish(false);
        }
        // Red de seguridad por si el navegador nunca dispara onend
        setTimeout(() => finish(false), 8000 + text.length * 120);
      };

      // Cancelar y hablar en el mismo tick falla en algunos Chrome: pequeña espera
      if (synth.speaking || synth.pending) {
        synth.cancel();
        setTimeout(go, 80);
      } else {
        go();
      }
    });
  }

  function cancel() {
    if (supported) window.speechSynthesis.cancel();
  }

  /** Desbloquea la síntesis en iOS/Safari: debe llamarse desde un gesto del usuario. */
  function warmUp() {
    if (!supported) return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch (err) {
      /* ignorar */
    }
  }

  function getVoices() {
    return voices.length ? voices : loadVoices();
  }

  function setVoice(uri) {
    preferredURI = uri || '';
  }

  function onVoices(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  return { supported, speak, cancel, warmUp, getVoices, setVoice, onVoices, get current() { return current; } };
})();
