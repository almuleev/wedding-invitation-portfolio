import { unlockAudio } from './audio.ts';

// A quiet friction texture generated locally; no recordings or network requests.
export class ScratchSound {
  private context: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;

  begin() {
    this.stop();
    try {
      const context = unlockAudio();
      if (!context) return;
      this.context = context;
      const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2300;
      filter.Q.value = 0.65;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(context.destination);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
      source.start();
      this.source = source;
      this.gain = gain;
    } catch { this.stop(); }
  }

  stroke(distance: number, elapsed: number) {
    if (!this.context || !this.gain || distance < 0.6) return;
    const now = this.context.currentTime;
    const speed = distance / Math.max(8, elapsed);
    const level = Math.min(0.15, 0.055 + speed * 0.045);
    const volume = this.gain.gain;
    volume.cancelScheduledValues(now);
    volume.setValueAtTime(volume.value, now);
    volume.linearRampToValueAtTime(level, now + 0.012);
    // Silence automatically when the pointer stops, even while still pressed.
    volume.linearRampToValueAtTime(0, now + 0.095);
  }

  stop() {
    if (!this.source || !this.context || !this.gain) return;
    const now = this.context.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setTargetAtTime(0, now, 0.008);
    this.source.stop(now + 0.04);
    this.source = null;
    this.gain = null;
  }

  dispose() {
    this.stop();
    this.context = null;
  }
}
