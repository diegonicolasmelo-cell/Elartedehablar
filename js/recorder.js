/* ==========================================================================
   Grabación de la voz del niño (solo captura, sin análisis de pronunciación).
   - getUserMedia + MediaRecorder para guardar el audio y poder reproducirlo.
   - Un AnalyserNode (Web Audio) mide el volumen para animar el micrófono y
     saber si se escuchó algo (no evalúa cómo se dijo la palabra).
   ========================================================================== */

const Recorder = (() => {
  const hasMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const hasRecorder = typeof window.MediaRecorder !== 'undefined';

  const VOICE_THRESHOLD = 0.025; // RMS mínimo para considerar que hubo voz (ruido de fondo ≈ 0.005)
  const VOICE_FRAMES = 3; // cuadros seguidos por encima del umbral (~50 ms), descarta golpes sueltos

  /**
   * Graba durante `durationMs`. Resuelve con:
   *   { blob, url, peak, hadVoice }
   * Rechaza si el micrófono no está disponible o el permiso fue denegado.
   */
  async function record({ durationMs = 4000, onLevel, onStart } = {}) {
    if (!hasMedia) throw new Error('getUserMedia no disponible');

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });

    // Medidor de nivel
    const ctx = Sound.init();
    let source = null;
    let raf = null;
    let peak = 0;
    let voicedFrames = 0;
    let hadVoice = false;

    if (ctx) {
      try {
        source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          peak = Math.max(peak, rms);
          if (rms > VOICE_THRESHOLD) {
            voicedFrames++;
            if (voicedFrames >= VOICE_FRAMES) hadVoice = true;
          } else {
            voicedFrames = 0;
          }
          if (onLevel) onLevel(rms);
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch (err) {
        source = null;
      }
    }

    // Grabación para poder escucharse después
    let rec = null;
    const chunks = [];
    if (hasRecorder) {
      try {
        rec = new MediaRecorder(stream);
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
      } catch (err) {
        rec = null;
      }
    }

    return new Promise((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (raf) cancelAnimationFrame(raf);
        if (source) source.disconnect();
        stream.getTracks().forEach((t) => t.stop());
        const blob = chunks.length ? new Blob(chunks, { type: (rec && rec.mimeType) || 'audio/webm' }) : null;
        // Sin analizador (navegadores antiguos) damos la voz por válida
        const voiced = ctx ? hadVoice : true;
        resolve({ blob, url: blob ? URL.createObjectURL(blob) : null, peak, hadVoice: voiced });
      };

      if (rec) {
        rec.onstop = finish;
        rec.onerror = finish;
        try {
          rec.start();
        } catch (err) {
          rec = null;
        }
      }
      if (onStart) onStart();

      setTimeout(() => {
        if (rec && rec.state !== 'inactive') {
          rec.stop(); // onstop -> finish
          setTimeout(finish, 1500); // por si onstop nunca llega
        } else {
          finish();
        }
      }, durationMs);
    });
  }

  return { supported: hasMedia, canPlayback: hasMedia && hasRecorder, record };
})();
