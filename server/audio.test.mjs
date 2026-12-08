import test from 'node:test';
import assert from 'node:assert/strict';
import { unlockAudio, playClickSound } from '../src/audio.ts';
import { ScratchSound } from '../src/scratchSound.ts';

test('touch and desktop share the same glass click and original live scratch', t => {
  let coarse = true;
  let contexts = 0;
  const sources = [], filters = [], gains = [];
  class Param {
    value = 0; ramps = [];
    cancelScheduledValues() {}
    setValueAtTime(value) { this.value = value; }
    linearRampToValueAtTime(value, at) { this.ramps.push({ value, at }); }
    setTargetAtTime() {}
  }
  class Node {
    gain = new Param(); frequency = new Param(); Q = new Param();
    connect() { return this; } disconnect() {}
    start() { this.started = true; }
    stop() { this.stopped = true; }
  }
  class Context {
    state = 'running'; currentTime = 3; sampleRate = 44100; destination = {};
    constructor() { contexts++; }
    resume() { return Promise.resolve(); }
    createBuffer(channels, length) { const data = new Float32Array(length); return { duration: length / this.sampleRate, getChannelData: () => data }; }
    createBufferSource() { const n = new Node(); sources.push(n); return n; }
    createGain() { const n = new Node(); gains.push(n); return n; }
    createBiquadFilter() { const n = new Node(); filters.push(n); return n; }
  }
  globalThis.window = { matchMedia: () => ({ matches: coarse }), AudioContext: Context };
  globalThis.navigator.audioSession = { type: 'auto' };
  t.after(() => { delete globalThis.window; delete navigator.audioSession; });
  const sound = new ScratchSound();
  unlockAudio();
  assert.equal(contexts, 1, 'touch gesture unlocks the shared effects context');
  assert.equal(navigator.audioSession.type, 'playback', 'native letter/music remain enabled');
  playClickSound();
  assert.ok(sources[0].started);
  assert.equal(sources[0].buffer.duration, .23);
  sound.begin(); sound.stroke(20, 16);
  assert.equal(filters[0].frequency.value, 2300);
  assert.equal(filters[0].Q.value, .65);
  assert.equal(gains[0].gain.value, 0, 'scratch is silent until a stroke');
  assert.equal(gains[0].gain.ramps[0].value, .055 + (20 / 16) * .045);
  assert.deepEqual(gains[0].gain.ramps.at(-1), { value: 0, at: 3.095 });
  sound.stop();
  assert.equal(sources.at(-1).stopped, true);
  const count = sources.length;
  const mobileClick = sources[0].buffer;
  coarse = false;
  playClickSound(); sound.begin(); sound.stroke(20, 16);
  assert.equal(sources.length, count + 2, 'both pointer types play click and scratch');
  assert.equal(sources[count].buffer, mobileClick, 'desktop and touch reuse the identical click waveform');
  assert.equal(filters[1].frequency.value, filters[0].frequency.value);
  assert.equal(filters[1].Q.value, filters[0].Q.value);
  assert.deepEqual(gains[1].gain.ramps, gains[0].gain.ramps);
  assert.equal(contexts, 1, 'all effects share one context');
  sound.dispose();
});

import { InvitationSoundtrack, MUSIC_START_SECONDS, waitForOpeningAudio } from '../src/soundtrack.ts';

test('native soundtrack starts once, does not rewind at reveal, and resumes at its paused position', async () => {
  const seeks = [];
  const starts = [];
  let position = 0;
  const audio = {
    paused: true,
    get currentTime() { return position; },
    set currentTime(value) { position = value; seeks.push(value); },
    play() { this.paused = false; starts.push(position); return Promise.resolve(); },
    pause() { this.paused = true; },
  };
  const sequence = new InvitationSoundtrack(audio);
  await sequence.start();
  position = 2.45; // Curtains have completed; this must not restart the first phrase.
  await sequence.start();
  assert.deepEqual(starts, [0]);
  assert.deepEqual(seeks, []);
  position = 24;
  await sequence.toggle();
  assert.equal(audio.paused, true);
  await sequence.toggle();
  assert.deepEqual(starts, [0, 24]);
  assert.deepEqual(seeks, []);
  await sequence.loopMusic();
  assert.deepEqual(seeks, [MUSIC_START_SECONDS]);
  assert.deepEqual(starts, [0, 24, 2.8]);
});


test('mobile opening waits for actual playback and cancels its fallback after playback starts', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let beginPlayback;
  let cancelled = 0;
  let opened = false;
  const playback = new Promise(resolve => { beginPlayback = resolve; });
  const opening = waitForOpeningAudio(playback, () => cancelled++).then(() => { opened = true; });
  t.mock.timers.tick(500);
  await Promise.resolve();
  assert.equal(opened, false, 'a slow mobile player must not lag behind an already running animation');
  beginPlayback();
  await opening;
  assert.equal(opened, true);
  t.mock.timers.tick(2000);
  assert.equal(cancelled, 0, 'successful playback must not be paused by a leftover timer');
});

test('stalled or blocked audio cannot trap the guest or play the intro late', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const starts = [];
  const audio = { currentTime: 0, paused: true, pause() { this.paused = true; }, play() { this.paused = false; starts.push(this.currentTime); return Promise.resolve(); } };
  const sequence = new InvitationSoundtrack(audio);
  let cancelled = 0;
  const opening = waitForOpeningAudio(new Promise(() => {}), () => { sequence.cancelIntro(); cancelled++; });
  t.mock.timers.tick(1200);
  await opening;
  assert.equal(cancelled, 1);
  await sequence.toggle();
  assert.deepEqual(starts, [2.8], 'manual music playback after fallback skips the expired paper effect');
  await waitForOpeningAudio(Promise.reject(new Error('NotAllowedError')), () => cancelled++);
  t.mock.timers.tick(2000);
  assert.equal(cancelled, 1);
});
