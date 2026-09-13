/* ==========================================================================
   Persistencia en localStorage: mejores puntuaciones, últimas partidas
   y ajustes. Todo va bajo una única clave con versión.
   ========================================================================== */

const Storage = (() => {
  const KEY = 'elartedehablar.v1';
  const DEFAULTS = {
    best: {}, // levelId -> { points, stars, date }
    last: {}, // levelId -> { points, stars, date }
    sessions: [], // últimas 20 partidas
    settings: { voiceURI: '', music: false },
  };

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      const data = raw ? JSON.parse(raw) : {};
      return {
        ...DEFAULTS,
        ...data,
        settings: { ...DEFAULTS.settings, ...(data.settings || {}) },
      };
    } catch (err) {
      return { ...DEFAULTS, settings: { ...DEFAULTS.settings } };
    }
  }

  function save(data) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      return false; // modo privado o almacenamiento bloqueado: seguimos sin guardar
    }
  }

  function getBest(levelId) {
    return load().best[levelId] || null;
  }

  function recordSession({ levelId, points, stars }) {
    const data = load();
    const date = new Date().toISOString();
    const prev = data.best[levelId];
    const isRecord = !prev || points > prev.points || (points === prev.points && stars > prev.stars);

    if (isRecord) data.best[levelId] = { points, stars, date };
    data.last[levelId] = { points, stars, date };
    data.sessions = [{ levelId, points, stars, date }, ...data.sessions].slice(0, 20);
    save(data);

    return { isRecord, best: data.best[levelId] };
  }

  function getSettings() {
    return load().settings;
  }

  function setSettings(partial) {
    const data = load();
    data.settings = { ...data.settings, ...partial };
    save(data);
    return data.settings;
  }

  return { getBest, recordSession, getSettings, setSettings };
})();
