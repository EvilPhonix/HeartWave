export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

const ALIAS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function aliasFromHash(hash: number): string {
  let code = '';
  let value = hash;
  for (let i = 0; i < 4; i += 1) {
    code += ALIAS_ALPHABET[value % ALIAS_ALPHABET.length];
    value = Math.floor(value / ALIAS_ALPHABET.length);
  }
  return `Heart ${code}`;
}

/**
 * A stable, friendly pseudonym for a user. It leaks no name or photo and lets
 * someone refer to a nearby person before either side has opted into a match.
 */
export function aliasFor(userId: string): string {
  return aliasFromHash(hashString(userId));
}

/** A friendly alias derived from the current rotating token, not the account. */
export function aliasForToken(token: string): string {
  return aliasFromHash(hashString(`token:${token}`));
}

export function isDemoId(userId: string): boolean {
  return userId.startsWith('demo-');
}

export function signalBars(rssi: number | null): number {
  if (rssi === null) {
    return 0;
  }
  if (rssi >= -55) {
    return 3;
  }
  if (rssi >= -70) {
    return 2;
  }
  return 1;
}

export function proximityLabel(rssi: number | null): string {
  if (rssi === null) {
    return 'Nearby';
  }
  if (rssi >= -55) {
    return 'Right here';
  }
  if (rssi >= -70) {
    return 'Steps away';
  }
  return 'In range';
}

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
