import { describe, expect, it } from 'vitest';
import { optionHue, teamHue, teamInitials } from './hues.ts';

describe('hues', () => {
  it('gives each of the six options its own colour', () => {
    expect(new Set([0, 1, 2, 3, 4, 5].map(optionHue)).size).toBe(6);
  });

  it('gives a Team the same colour every time', () => {
    expect(teamHue('Quiz Rascals')).toBe(teamHue('Quiz Rascals'));
    expect(teamHue('👨‍👩‍👧‍👦')).toMatch(/^bg-hue-[1-6]$/);
  });
});

describe('Team colours', () => {
  it('differ for the first six Teams to join', () => {
    const order = ['Ants', 'Bees', 'Cats', 'Dogs', 'Elks', 'Foxes'];
    expect(new Set(order.map((name) => teamHue(name, order))).size).toBe(6);
  });
});

describe('Team initials', () => {
  it.each([
    ['Quiz Rascals', 'QR'],
    ['Les Misérables du Quiz', 'LQ'],
    ['brainiacs', 'B'],
    ['👨‍👩‍👧‍👦 Family Fortunes', '👨‍👩‍👧‍👦'],
    ['7', '7'],
  ])('%s shows %s', (name, initials) => {
    expect(teamInitials(name)).toBe(initials);
  });
});
