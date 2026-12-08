// The intro and music are one file: never seek when the curtains finish opening.
export const MUSIC_START_SECONDS = 2.8;
type Player = Pick<HTMLAudioElement, 'play' | 'pause' | 'paused' | 'currentTime'>;

export class InvitationSoundtrack {
  private started = false;
  private skipIntro = false;
  private audio: Player;
  constructor(audio: Player) { this.audio = audio; }

  start() {
    if (this.started) return Promise.resolve();
    this.started = true;
    return this.audio.play();
  }

  toggle() {
    if (!this.audio.paused) { this.audio.pause(); return Promise.resolve(); }
    if (this.skipIntro) { this.audio.currentTime = MUSIC_START_SECONDS; this.skipIntro = false; }
    return this.audio.play();
  }

  cancelIntro() { this.audio.pause(); this.skipIntro = true; }

  loopMusic() {
    // Repeat only the song; the paper sound belongs to the first opening.
    this.audio.currentTime = MUSIC_START_SECONDS;
    return this.audio.play();
  }
}

// play() resolves when native playback starts, not merely when it is requested.
// A blocked/stalled player must never trap the guest behind the envelope.
export function waitForOpeningAudio(playback: Promise<void>, cancel: () => void, maximumWait = 1200) {
  return new Promise<void>(resolve => {
    let finished = false;
    const finish = () => { if (!finished) { finished = true; clearTimeout(timer); resolve(); } };
    const timer = setTimeout(() => { if (!finished) { try { cancel(); } catch { /* Continue opening even if the player fails. */ } finish(); } }, maximumWait);
    playback.then(finish, finish);
  });
}
