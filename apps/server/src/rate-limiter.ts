/** Fixed-window counter: at most `max` hits per `windowMs`. */
export class RateLimiter {
  readonly #max: number;
  readonly #windowMs: number;
  #windowStart = 0;
  #count = 0;

  constructor(max: number, windowMs: number) {
    this.#max = max;
    this.#windowMs = windowMs;
  }

  /** Records a hit; false once the window's allowance is used up. */
  allow(now: number): boolean {
    if (now - this.#windowStart >= this.#windowMs) {
      this.#windowStart = now;
      this.#count = 0;
    }
    this.#count++;
    return this.#count <= this.#max;
  }
}
