/**
 * Moves between screens, using the browser's own view transitions: it keeps a picture of
 * the old screen and animates it against the new one, so no screen is ever in the page
 * twice. How each move looks is in main.css, under `html[data-move]`.
 *
 * Where that isn't supported, or the device asks for reduced motion, the change just happens.
 */
import { nextTick } from 'vue';
import { reducedMotion } from './reduced-motion.ts';

export type Move =
  /** The next screen pushes the last one out to the left. */
  | 'forward'
  /** The way back: the last screen returns from the left. */
  | 'back'
  /** Joined: like forward, while the Team's badge flies to its place. */
  | 'enter'
  /** The Leaderboard comes up from below, and goes back down. */
  | 'up'
  | 'down'
  /** The tapped answer grows to fill the screen. */
  | 'grow'
  /** The result bursts out from the middle. */
  | 'reveal';

let running: ViewTransition | undefined;
let applied: Promise<void> = Promise.resolve();

const canMove = () => 'startViewTransition' in document && !document.hidden && !reducedMotion();

/** Makes a change to the page as a move. The change itself may happen a frame later. */
export function move(kind: Move, change: () => void | Promise<void>): void {
  if (!canMove()) {
    applied = Promise.resolve(change());
    return;
  }
  const root = document.documentElement;
  root.dataset['move'] = kind;
  const transition = document.startViewTransition(async () => {
    await change();
    await nextTick();
  });
  running = transition;
  applied = transition.updateCallbackDone;
  // Rejects when a newer move takes over, which is fine: the change still happens.
  transition.ready.catch(() => undefined);
  void transition.finished.finally(() => {
    if (running !== transition) return;
    running = undefined;
    delete root.dataset['move'];
  });
}

/** Ends any move now: the page can't be tapped during one, and answering never waits. */
export function skipMove(): void {
  running?.skipTransition();
}

/** Resolves once the last move's change is on the page (not when its animation ends). */
export const moveApplied = (): Promise<void> => applied;

/** Remembers which button was tapped, so `grow` knows where to start from. */
export function markTapped(element: EventTarget | null | undefined): void {
  document.querySelector('[data-tapped]')?.removeAttribute('data-tapped');
  if (element instanceof Element) element.setAttribute('data-tapped', '');
}
