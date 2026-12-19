import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { markTapped, move, moveApplied } from './move.ts';

const root = document.documentElement;

/** Runs the change a tick later, as browsers do, and lets the test end the animation. */
function fakeViewTransitions() {
  let finish = () => {};
  const start = vi.fn((change: () => Promise<void>) => {
    const updateCallbackDone = Promise.resolve().then(change);
    return {
      updateCallbackDone,
      ready: Promise.reject(new DOMException('skipped', 'AbortError')),
      finished: new Promise<void>((resolve) => {
        finish = resolve;
      }),
      skipTransition: vi.fn(),
    };
  });
  Object.assign(document, { startViewTransition: start });
  return {
    start,
    finish: () => {
      finish();
    },
  };
}

const reduceMotion = (matches: boolean) => {
  vi.stubGlobal('matchMedia', () => ({ matches }));
};

describe('move', () => {
  beforeEach(() => {
    reduceMotion(false);
  });
  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition');
    vi.unstubAllGlobals();
  });

  it('makes the change straight away where browsers cannot animate it', () => {
    const change = vi.fn();
    move('forward', change);
    expect(change).toHaveBeenCalledOnce();
    expect(root.dataset['move']).toBeUndefined();
  });

  it('makes the change straight away under reduced motion', () => {
    const { start } = fakeViewTransitions();
    reduceMotion(true);
    const change = vi.fn();
    move('forward', change);
    expect(change).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
  });

  it('names the move until it ends, and says when the change is made', async () => {
    const { finish } = fakeViewTransitions();
    const change = vi.fn();
    move('grow', change);
    expect(root.dataset['move']).toBe('grow');
    await moveApplied();
    expect(change).toHaveBeenCalledOnce();

    finish();
    await vi.waitFor(() => {
      expect(root.dataset['move']).toBeUndefined();
    });
  });
});

describe('markTapped', () => {
  it('marks only the last button tapped', () => {
    document.body.innerHTML = '<button id="a"></button><button id="b"></button>';
    markTapped(document.querySelector('#a'));
    markTapped(document.querySelector('#b'));
    expect([...document.querySelectorAll('[data-tapped]')].map((el) => el.id)).toEqual(['b']);
  });
});
