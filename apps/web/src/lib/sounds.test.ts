import { afterEach, describe, expect, it } from 'vitest';
import { muted, play, readySoundsOnFirstTouch } from './sounds.ts';

afterEach(() => {
  muted.value = false;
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
