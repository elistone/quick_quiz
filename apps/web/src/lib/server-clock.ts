/**
 * Screens count down on the server's clock, not their own (ADR-0001): every
 * state carries the server's time, and the difference is applied locally.
 */

/** Milliseconds to add to this device's clock to get the server's. */
export function clockOffset(serverTime: number, receivedAt: number = Date.now()): number {
  return serverTime - receivedAt;
}

/** Milliseconds until `closesAt` on the server's clock, never below 0. */
export function msUntil(closesAt: number, offset: number, now: number = Date.now()): number {
  return Math.max(0, closesAt - (now + offset));
}
