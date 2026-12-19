import { describe, expect, it } from 'vitest';
import { EFFECTS, lengthOf, type Sound } from './sound-effects.ts';

const sounds = Object.keys(EFFECTS) as Sound[];

describe('sound effects', () => {
  it.each(sounds)('%s has only layers a browser can play', (sound) => {
    for (const layer of EFFECTS[sound]) {
      const attack = 'attack' in layer ? layer.attack : 0.004;
      // Volume and pitch slide exponentially, which fails at zero.
      expect(layer.volume).toBeGreaterThan(0);
      expect('noise' in layer ? layer.noise : layer.hz).toBeGreaterThan(0);
      expect(layer.seconds).toBeGreaterThan(attack);
      // The hiss is 2 seconds long.
      if ('noise' in layer) expect(layer.seconds).toBeLessThanOrEqual(2);
    }
  });

  it('keeps the ones that repeat quickly short', () => {
    expect(lengthOf('tap')).toBeLessThan(0.1);
    expect(lengthOf('tick')).toBeLessThan(0.1);
  });
});
