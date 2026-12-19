import { describe, expect, it } from 'vitest';
import { BARS, BAR_SECONDS, musicBar } from './thinking-music.ts';

describe('thinking music', () => {
  it('starts every layer inside its own bar, so bars join without a gap', () => {
    for (let bar = 0; bar < BARS; bar++) {
      for (const layer of musicBar(bar)) {
        expect(layer.at).toBeGreaterThanOrEqual(0);
        expect(layer.at).toBeLessThan(BAR_SECONDS);
      }
    }
  });

  it('goes round after the last bar', () => {
    expect(musicBar(BARS)).toEqual(musicBar(0));
  });

  it('builds up', () => {
    expect(musicBar(BARS - 1).length).toBeGreaterThan(musicBar(0).length);
  });
});
