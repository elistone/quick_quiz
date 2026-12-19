/** Reads QQ_TRUST_PROXY: `true` means one reverse proxy, a number means that many in a row. */
export function parseTrustedProxies(raw: string | undefined): number {
  const value = (raw ?? '').trim().toLowerCase();
  if (value === '' || value === 'false') return 0;
  if (value === 'true') return 1;
  if (/^\d$/.test(value)) return Number(value);
  throw new Error(
    `QQ_TRUST_PROXY must be true, false or a number of proxies (0 to 9), not: ${value}`,
  );
}
