import { describe, expect, it, vi } from 'vitest';

import {
  TOKEN_HEX_LENGTH,
  TOKEN_WINDOW_MS,
  acceptedTokenEpochs,
  bytesToHex,
  currentRotatingToken,
  deriveRotatingToken,
  hexToBytes,
  hmacSha256,
  isAcceptedRotatingToken,
  isTokenFormat,
  randomSecretHex,
  tokenEpoch,
} from '@/core/tokens';

vi.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digest: async (_algorithm: string, data: Uint8Array) =>
    globalThis.crypto.subtle.digest('SHA-256', new Uint8Array(data)),
  getRandomBytes: (length: number) => new Uint8Array(length).fill(0xab),
}));

const SECRET = '01'.repeat(32);

describe('rotating HMAC tokens', () => {
  it('implements HMAC-SHA256 matching RFC 4231 test case 2', async () => {
    const key = new TextEncoder().encode('Jefe');
    const message = new TextEncoder().encode('what do ya want for nothing?');
    const digest = await hmacSha256(key, message);
    expect(bytesToHex(digest)).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843'
    );
  });

  it('matches HMAC-SHA256 for long keys and arbitrary messages', async () => {
    const key = new Uint8Array(80).fill(7);
    const message = new TextEncoder().encode('heartwave');
    const digest = await hmacSha256(key, message);
    expect(bytesToHex(digest)).toBe(
      '736ca7e69326821092aca504cf0c35098834f25342f76cb3949696c8f292e8c2'
    );
  });

  it('derives a deterministic 128-bit token per time window', async () => {
    const now = TOKEN_WINDOW_MS * 100 + 1234;
    const epoch = tokenEpoch(now);
    const first = await deriveRotatingToken(SECRET, epoch);
    const second = await deriveRotatingToken(SECRET, epoch);
    expect(first).toBe(second);
    expect(first).toHaveLength(TOKEN_HEX_LENGTH);
    expect(isTokenFormat(first)).toBe(true);
    expect(first).toBe('dfa6984098241e20bc986a43626b6c7d');

    const nextWindow = await deriveRotatingToken(SECRET, epoch + 1);
    expect(nextWindow).not.toBe(first);
  });

  it('derives a different token when only the secret changes', async () => {
    const other = '02'.repeat(32);
    expect(await deriveRotatingToken(SECRET, 5)).not.toBe(await deriveRotatingToken(other, 5));
  });

  it('rotates the friendly alias with the token', async () => {
    const a = await currentRotatingToken(SECRET, TOKEN_WINDOW_MS * 10);
    const b = await currentRotatingToken(SECRET, TOKEN_WINDOW_MS * 11);
    expect(a.alias).toMatch(/^Heart [A-Z2-9]{4}$/);
    expect(a.alias).not.toBe(b.alias);
  });

  it('accepts current, previous and next windows but rejects stale tokens', async () => {
    const now = TOKEN_WINDOW_MS * 50 + 100;
    const epoch = tokenEpoch(now);
    expect(acceptedTokenEpochs(now)).toEqual([epoch - 1, epoch, epoch + 1]);

    const current = await deriveRotatingToken(SECRET, epoch);
    const previous = await deriveRotatingToken(SECRET, epoch - 1);
    const next = await deriveRotatingToken(SECRET, epoch + 1);
    const stale = await deriveRotatingToken(SECRET, epoch - 2);

    expect(await isAcceptedRotatingToken(SECRET, current, now)).toBe(true);
    expect(await isAcceptedRotatingToken(SECRET, previous, now)).toBe(true);
    expect(await isAcceptedRotatingToken(SECRET, next, now)).toBe(true);
    expect(await isAcceptedRotatingToken(SECRET, stale, now)).toBe(false);
    expect(await isAcceptedRotatingToken(SECRET, 'not-a-token', now)).toBe(false);
  });

  it('generates random secrets through expo-crypto and validates hex', () => {
    expect(randomSecretHex()).toBe('ab'.repeat(32));
    expect(hexToBytes('0aFF')).toEqual(Uint8Array.from([0x0a, 0xff]));
    expect(() => hexToBytes('zz')).toThrow();
  });
});
