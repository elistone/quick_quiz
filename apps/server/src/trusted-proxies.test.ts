import { describe, expect, it } from 'vitest';
import { parseTrustedProxies } from './trusted-proxies.ts';

describe('QQ_TRUST_PROXY', () => {
  it('counts proxies: off by default, true is one, or a number', () => {
    expect([undefined, '', 'false', '0', 'true', '1', '2'].map(parseTrustedProxies)).toEqual([
      0, 0, 0, 0, 1, 1, 2,
    ]);
  });

  it('refuses anything else rather than guessing', () => {
    expect(() => parseTrustedProxies('yes')).toThrow('QQ_TRUST_PROXY');
    expect(() => parseTrustedProxies('-1')).toThrow('QQ_TRUST_PROXY');
  });
});
