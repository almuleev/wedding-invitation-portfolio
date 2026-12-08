import { unlockAudio } from './audio';
import { InvitationSoundtrack } from './soundtrack';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import './background-music.css';

export type MusicHandle = { prepare: () => Promise<void>; cancelIntro: () => void };

const BackgroundMusic = forwardRef<MusicHandle, { revealed: boolean }>(function BackgroundMusic({ revealed }, ref) {
  const audio = useRef<HTMLAudioElement>(null);
  const sequence = useRef<InvitationSoundtrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  function player() {
    if (!audio.current) return null;
    return sequence.current ??= new InvitationSoundtrack(audio.current);
  }
  function playbackFailed() { setPlaying(false); setFailed(true); }

  function prepare() {
    // Start the single native player directly in the seal click. Its file contains
    // a silent opening interval followed by synthetic tones, with levels/fade baked in for iOS.
    unlockAudio();
    setFailed(false);
    try { return player()?.start().catch(() => { playbackFailed(); sequence.current?.cancelIntro(); }) ?? Promise.resolve(); }
    catch { playbackFailed(); return Promise.resolve(); }
  }
  useImperativeHandle(ref, () => ({ prepare, cancelIntro: () => { sequence.current?.cancelIntro(); setPlaying(false); } }));

  function toggle() {
    unlockAudio();
    setFailed(false);
    try { void player()?.toggle().catch(playbackFailed); }
    catch { playbackFailed(); }
  }

  function repeatMusic() {
    try { void player()?.loopMusic().catch(playbackFailed); }
    catch { playbackFailed(); }
  }

  return <>
    <audio ref={audio} src={`${import.meta.env.BASE_URL}audio/demo-soundtrack.wav`} preload="auto" aria-hidden="true"
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={repeatMusic} onError={playbackFailed}/>
    {revealed && <button type="button" className={`music-toggle ${playing ? 'is-playing' : ''}`} onClick={toggle}
      aria-label={playing ? 'Приостановить музыку' : 'Включить музыку'} aria-pressed={playing}
      title={failed ? 'Не удалось воспроизвести. Нажмите, чтобы повторить.' : 'Синтезированная демонстрационная мелодия'}>
      <span className="music-bars" aria-hidden="true"><i/><i/><i/><i/></span>
      <span>{playing ? 'Пауза' : failed ? 'Повторить' : 'Музыка'}</span>
    </button>}
  </>;
});

export default BackgroundMusic;
