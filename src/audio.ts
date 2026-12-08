// All devices share the same live effects and unlock them during a user gesture.
let context: AudioContext | null = null;
const glassBuffers = new WeakMap<AudioContext, AudioBuffer>();

export function unlockAudio() {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session && session.type !== 'playback') session.type = 'playback';
  } catch { /* Optional session modes must not block native letter/music playback. */ }
  try {
    if (!context || context.state === 'closed') {
      const Audio = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) return null;
      context = new Audio({ latencyHint: 'interactive' });
    }
    if (context.state !== 'running') void context.resume().catch(() => {});
    return context;
  } catch { return null; }
}

export function playClickSound() {
  const ctx = unlockAudio();
  if (!ctx) return;
  try {
    let buffer = glassBuffers.get(ctx);
    if (!buffer) {
      buffer = ctx.createBuffer(1, Math.floor(0.23 * ctx.sampleRate), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate;
        samples[i] = Math.min(1, t / 0.005) * (
          0.050 * Math.sin(2 * Math.PI * 1320 * t) * Math.exp(-t / 0.042) +
          0.014 * Math.sin(2 * Math.PI * 2090 * t) * Math.exp(-t / 0.024)
        );
      }
      glassBuffers.set(ctx, buffer);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => source.disconnect();
    source.start();
  } catch { /* Audio must never block a button. */ }
}
