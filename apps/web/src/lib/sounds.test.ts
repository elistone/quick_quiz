import { afterEach, describe, expect, it, vi } from 'vitest';
import { muted, musicOn, play, readySoundsOnFirstTouch, setMusic } from './sounds.ts';

afterEach(() => {
  muted.value = false;
  musicOn.value = true;
  setMusic(false);
});

describe('sounds', () => {
  it('remembers being muted on this device', () => {
    muted.value = true;
    expect(localStorage.getItem('quick-quiz.muted')).toBe('true');
    muted.value = false;
    expect(localStorage.getItem('quick-quiz.muted')).toBe('false');
  });

  it('stays silent, without failing, where there is no audio', () => {
    readySoundsOnFirstTouch();
    expect(() => {
      play('correct');
    }).not.toThrow();
  });
});

describe('thinking music', () => {
  /** Counts the notes lined up; every other part of the desk does nothing. */
  function pretendAudio() {
    const notes = vi.fn();
    const part = (): unknown =>
      new Proxy(() => undefined, {
        get: (_target, name) => (name === 'start' ? notes : name === 'then' ? undefined : part()),
        set: () => true,
        apply: () => part(),
      });
    class PretendAudioContext extends EventTarget {
      state = 'running';
      currentTime = 0;
      sampleRate = 100;
      destination = {};
      createBuffer = () => ({ getChannelData: () => new Float32Array(1000) });
      createGain = part;
      createOscillator = part;
      createBufferSource = part;
      createBiquadFilter = part;
      createConvolver = part;
      createDynamicsCompressor = part;
      createWaveShaper = part;
    }
    vi.stubGlobal('AudioContext', PretendAudioContext);
    return notes;
  }

  it('plays only while it is wanted, on, and not muted', () => {
    const notes = pretendAudio();
    setMusic(true);
    expect(notes).not.toHaveBeenCalled(); // Nothing plays before the first tap.

    readySoundsOnFirstTouch();
    document.dispatchEvent(new Event('pointerup'));
    const heard = (change: () => void) => {
      notes.mockClear();
      change();
      return notes.mock.calls.length > 0;
    };
    expect(heard(() => setMusic(false))).toBe(false);
    expect(heard(() => setMusic(true))).toBe(true);
    expect(heard(() => setMusic(true))).toBe(false); // Already playing.
    expect(heard(() => (musicOn.value = false))).toBe(false);
    expect(heard(() => (musicOn.value = true))).toBe(true);
    expect(heard(() => (muted.value = true))).toBe(false);
    expect(heard(() => (muted.value = false))).toBe(true);
    vi.unstubAllGlobals();
  });
});
