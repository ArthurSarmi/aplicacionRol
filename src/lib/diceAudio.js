/**
 * Sintetiza efectos sutiles de dados mediante Web Audio API sin archivos externos.
 * Falla de forma silenciosa en entornos sin dispositivo de audio.
 */
let audioCtx = null;

function obtenerAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function reproducirSonidoTirada({
  habilitado = true,
  esCritico = false,
  esPifia = false,
} = {}) {
  if (!habilitado) return;

  try {
    const ctx = obtenerAudioContext();
    if (!ctx) return;

    const ahora = ctx.currentTime;

    if (esCritico) {
      // Acorde ascendente breve
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ahora + idx * 0.06);
        gain.gain.setValueAtTime(0.08, ahora + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, ahora + idx * 0.06 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ahora + idx * 0.06);
        osc.stop(ahora + idx * 0.06 + 0.26);
      });
      return;
    }

    if (esPifia) {
      // Tono grave descendente
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, ahora);
      osc.frequency.exponentialRampToValueAtTime(95, ahora + 0.28);
      gain.gain.setValueAtTime(0.06, ahora);
      gain.gain.exponentialRampToValueAtTime(0.001, ahora + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ahora);
      osc.stop(ahora + 0.31);
      return;
    }

    // Dos pequeños chasquidos secos tipo dados en madera
    [0, 0.055].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 320 : 440, ahora + offset);
      osc.frequency.exponentialRampToValueAtTime(140, ahora + offset + 0.045);
      gain.gain.setValueAtTime(0.07, ahora + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ahora + offset + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ahora + offset);
      osc.stop(ahora + offset + 0.055);
    });
  } catch {
    // Entorno sin audio o bloqueado por navegador
  }
}
