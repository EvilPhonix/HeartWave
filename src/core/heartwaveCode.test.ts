import { describe, expect, it } from 'vitest';

import {
  formatHeartWaveCode,
  heartWaveCodeFor,
  parseHeartWaveCode,
} from '@/core/heartwaveCode';

const UUID = '123e4567-e89b-12d3-a456-426614174000';

describe('HeartWave codes', () => {
  it('formats a 26-character body as HW-XXXX-... groups', () => {
    const body = '0123456789ABCDEFGHJKMNPQRS';
    expect(body).toHaveLength(26);
    expect(formatHeartWaveCode(body)).toBe('HW-0123-4567-89AB-CDEF-GHJK-MNPQ-RS');
  });

  it('round-trips a UUID through a share code', () => {
    const code = heartWaveCodeFor(UUID);
    expect(code).toMatch(/^HW(-[0-9A-HJKMNP-TV-Z]{4}){6}-[0-9A-HJKMNP-TV-Z]{2}$/);
    expect(parseHeartWaveCode(code ?? '')).toBe(UUID);
  });

  it('is deterministic for the same id', () => {
    expect(heartWaveCodeFor(UUID)).toBe(heartWaveCodeFor(UUID.toUpperCase()));
  });

  it('accepts codes without dashes, with spaces, or in lowercase', () => {
    const code = heartWaveCodeFor(UUID) ?? '';
    const compact = code.replace(/-/g, '');
    expect(parseHeartWaveCode(compact.toLowerCase())).toBe(UUID);
    expect(parseHeartWaveCode(`  ${code.replace(/-/g, ' ')}  `)).toBe(UUID);
    expect(parseHeartWaveCode(`  ${code.toLowerCase()}  `)).toBe(UUID);
  });

  it('accepts a raw UUID', () => {
    expect(parseHeartWaveCode(UUID.toUpperCase())).toBe(UUID);
  });

  it('rejects malformed codes and removed QR links', () => {
    const code = heartWaveCodeFor(UUID) ?? '';
    expect(parseHeartWaveCode('')).toBeNull();
    expect(parseHeartWaveCode('HW-1234')).toBeNull();
    expect(parseHeartWaveCode('not a code')).toBeNull();
    expect(parseHeartWaveCode('HW-0123-4567-89AB-CDEF-GHJK-MNPQ-RI')).toBeNull();
    expect(parseHeartWaveCode(`${code}X`)).toBeNull();
    expect(parseHeartWaveCode('HW-0123-4567-89AB-CDEF-GHJK-MNPQ-R1')).toBeNull();
    expect(parseHeartWaveCode(`heartwave://add-crush?code=${code}`)).toBeNull();
  });

  it('rejects non-UUID profile ids', () => {
    expect(heartWaveCodeFor('demo-mina')).toBeNull();
    expect(heartWaveCodeFor('me')).toBeNull();
  });

  it('produces distinct codes for distinct ids', () => {
    const other = '123e4567-e89b-12d3-a456-426614174001';
    expect(heartWaveCodeFor(UUID)).not.toBe(heartWaveCodeFor(other));
  });
});
