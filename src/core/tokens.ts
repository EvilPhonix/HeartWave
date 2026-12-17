import * as Crypto from 'expo-crypto';

import { aliasForToken } from './ids';
import { utf8Encode } from './utf8';

/** How long a presence token stays valid before it rotates. */
export const TOKEN_WINDOW_MS = 15 * 60 * 1000;
/** 128 bits of HMAC output, hex encoded. */
export const TOKEN_HEX_LENGTH = 32;
/** Accept the current window plus one window of clock skew on either side. */
export const TOKEN_CLOCK_SKEW_WINDOWS = 1;

const TOKEN_PATTERN = new RegExp(`^[0-9a-f]{${TOKEN_HEX_LENGTH}}$`);

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  const normalized = hex.trim();
  if (normalized.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(normalized)) {
    throw new Error('Invalid hex string');
  }
  const bytes = new Uint8Array(normalized.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(normalized.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/** A fresh random per-install HMAC key, hex encoded. */
export function randomSecretHex(byteLength = 32): string {
  return bytesToHex(Crypto.getRandomBytes(byteLength));
}

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  // Copy into a fresh buffer so the argument is a plain ArrayBuffer-backed view,
  // which is what expo-crypto's digest accepts across TypeScript versions.
  const input = new Uint8Array(bytes);
  const digest = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, input);
  return new Uint8Array(digest);
}

/** RFC 2104 HMAC-SHA256, built on expo-crypto's SHA-256 digest. */
export async function hmacSha256(key: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const blockSize = 64;
  const keyBlock = new Uint8Array(blockSize);
  keyBlock.set(key.length > blockSize ? await sha256(key) : key);

  const inner = new Uint8Array(blockSize + message.length);
  for (let i = 0; i < blockSize; i += 1) {
    inner[i] = keyBlock[i] ^ 0x36;
  }
  inner.set(message, blockSize);

  const innerHash = await sha256(inner);
  const outer = new Uint8Array(blockSize + innerHash.length);
  for (let i = 0; i < blockSize; i += 1) {
    outer[i] = keyBlock[i] ^ 0x5c;
  }
  outer.set(innerHash, blockSize);

  return sha256(outer);
}

/** The rotating-token time bucket for an epoch timestamp. */
export function tokenEpoch(now: number, windowMs = TOKEN_WINDOW_MS): number {
  return Math.floor(now / windowMs);
}

/** Deterministic 128-bit token for one time window, derived from the local secret. */
export async function deriveRotatingToken(secretHex: string, epoch: number): Promise<string> {
  const digest = await hmacSha256(
    hexToBytes(secretHex),
    utf8Encode(`heartwave:v2:token:${epoch}`)
  );
  return bytesToHex(digest).slice(0, TOKEN_HEX_LENGTH);
}

export interface RotatingToken {
  token: string;
  epoch: number;
  alias: string;
}

export async function currentRotatingToken(
  secretHex: string,
  now: number
): Promise<RotatingToken> {
  const epoch = tokenEpoch(now);
  const token = await deriveRotatingToken(secretHex, epoch);
  return { token, epoch, alias: aliasForToken(token) };
}

export function isTokenFormat(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_PATTERN.test(value);
}

/** Windows accepted for a peer echoing one of our tokens back to us. */
export function acceptedTokenEpochs(now: number): number[] {
  const epoch = tokenEpoch(now);
  const epochs: number[] = [];
  for (let offset = -TOKEN_CLOCK_SKEW_WINDOWS; offset <= TOKEN_CLOCK_SKEW_WINDOWS; offset += 1) {
    epochs.push(epoch + offset);
  }
  return epochs;
}

/** Whether a targetToken in a like/profile_request is a current token of ours. */
export async function isAcceptedRotatingToken(
  secretHex: string,
  token: string,
  now: number
): Promise<boolean> {
  if (!isTokenFormat(token)) {
    return false;
  }
  for (const epoch of acceptedTokenEpochs(now)) {
    if ((await deriveRotatingToken(secretHex, epoch)) === token) {
      return true;
    }
  }
  return false;
}
