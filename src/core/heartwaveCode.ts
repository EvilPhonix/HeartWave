const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_PREFIX = 'HW';
const CODE_BODY_LENGTH = 26;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuidToBytes(userId: string): Uint8Array | null {
  if (!UUID_PATTERN.test(userId)) {
    return null;
  }
  const hex = userId.replace(/-/g, '');
  const bytes = new Uint8Array(16);
  for (let index = 0; index < 16; index += 1) {
    bytes[index] = parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

function bytesToUuid(bytes: Uint8Array): string {
  const hex = Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

function encodeBase32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += CODE_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  if (bits > 0) {
    output += CODE_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Uint8Array | null {
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of input) {
    const index = CODE_ALPHABET.indexOf(char);
    if (index < 0) {
      return null;
    }
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
      value &= (1 << bits) - 1;
    }
  }
  // Any leftover padding bits must be zero so every code has one canonical form.
  if (bits > 0 && value !== 0) {
    return null;
  }
  return Uint8Array.from(bytes);
}

/** Formats a 26-character code body as HW-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XX. */
export function formatHeartWaveCode(body: string): string {
  const groups = body.match(/.{1,4}/g) ?? [];
  return `${CODE_PREFIX}-${groups.join('-')}`;
}

/**
 * Short share code for a profile id. It is a reversible encoding of the random
 * UUID only; it contains no name, photo, or account information.
 */
export function heartWaveCodeFor(userId: string): string | null {
  const bytes = uuidToBytes(userId);
  if (!bytes) {
    return null;
  }
  return formatHeartWaveCode(encodeBase32(bytes));
}

/**
 * Accepts a typed code (with or without the HW prefix, dashes, or spaces) or a
 * pasted raw UUID. Returns the canonical lowercase UUID or null when the input
 * is not a valid HeartWave code.
 */
export function parseHeartWaveCode(input: string): string | null {
  let candidate = input.trim();
  if (!candidate) {
    return null;
  }
  if (UUID_PATTERN.test(candidate)) {
    return candidate.toLowerCase();
  }

  let compact = candidate.toUpperCase().replace(/[\s-]+/g, '');
  if (compact.length === CODE_BODY_LENGTH + CODE_PREFIX.length && compact.startsWith(CODE_PREFIX)) {
    compact = compact.slice(CODE_PREFIX.length);
  }
  if (compact.length !== CODE_BODY_LENGTH) {
    return null;
  }
  for (const char of compact) {
    if (!CODE_ALPHABET.includes(char)) {
      return null;
    }
  }

  const bytes = decodeBase32(compact);
  if (!bytes || bytes.length !== 16) {
    return null;
  }
  if (encodeBase32(bytes) !== compact) {
    return null;
  }
  return bytesToUuid(bytes);
}
