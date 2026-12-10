import { describe, expect, it } from 'vitest';

import {
  MAX_IDENTITY_BYTES,
  MAX_PROFILE_BYTES,
  PROFILE_CHUNK_PAYLOAD,
  ProfileReassembler,
  buildProfileFrames,
  encodeWireMessage,
  makeIdentityResponse,
  parseIdentity,
  parseProfilePayload,
  parseWireMessage,
  profileChunkSizeForMtu,
} from '@/core/protocol';
import type { UserProfile } from '@/core/types';
import { utf8Decode, utf8Encode } from '@/core/utf8';

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    userId: '6f1c0f6e-0000-4000-8000-000000000001',
    displayName: 'Mina Park',
    photoBase64: null,
    photoMime: null,
    createdAt: 1,
    updatedAt: 2,
    ...overrides,
  };
}

describe('utf8', () => {
  it('round-trips ASCII, accents and emoji', () => {
    const text = 'Mina · café · 你好 · 💗';
    expect(utf8Decode(utf8Encode(text))).toBe(text);
  });

  it('rejects a truncated sequence', () => {
    expect(() => utf8Decode(Uint8Array.from([0xe2, 0x82]))).toThrow();
  });
});

describe('wire messages', () => {
  it('round-trips a hello', () => {
    const bytes = encodeWireMessage({
      v: 1,
      type: 'hello',
      senderId: 'peer-1',
      senderAlias: 'Heart ABCD',
      senderName: 'Jae',
      profileVersion: 10,
      chunkSize: 180,
      at: 20,
    });
    const parsed = parseWireMessage(bytes);
    expect(parsed).toMatchObject({
      type: 'hello',
      senderId: 'peer-1',
      senderName: 'Jae',
      chunkSize: 180,
    });
  });

  it('round-trips a directed like', () => {
    const bytes = encodeWireMessage({
      v: 1,
      type: 'like',
      senderId: 'peer-1',
      senderAlias: 'Heart ABCD',
      targetId: 'me',
      active: true,
      at: 20,
    });
    expect(parseWireMessage(bytes)).toMatchObject({
      type: 'like',
      targetId: 'me',
      active: true,
    });
  });

  it('rejects oversized and malformed input', () => {
    expect(parseWireMessage(new Uint8Array(0))).toBeNull();
    expect(parseWireMessage(utf8Encode('{"v":1}'))).toBeNull();
    expect(parseWireMessage(utf8Encode('not json'))).toBeNull();
    expect(parseWireMessage(new Uint8Array(701).fill(65))).toBeNull();
  });
});

describe('identity', () => {
  it('round-trips and only carries a per-reader likesYou flag', () => {
    const bytes = makeIdentityResponse(makeProfile(), 'Heart ABCD', true);
    expect(bytes.length).toBeLessThanOrEqual(MAX_IDENTITY_BYTES);
    expect(utf8Decode(bytes)).not.toContain('"likes":');

    const parsed = parseIdentity(bytes);
    expect(parsed).toMatchObject({
      userId: makeProfile().userId,
      alias: 'Heart ABCD',
      displayName: 'Mina Park',
      likesYou: true,
    });

    const notMutual = makeIdentityResponse(makeProfile(), 'Heart ABCD', false);
    expect(parseIdentity(notMutual)?.likesYou).toBe(false);
  });

  it('rejects a foreign version', () => {
    const bytes = utf8Encode(
      JSON.stringify({
        v: 99,
        userId: 'x',
        alias: 'Heart ABCD',
        displayName: 'X',
        profileVersion: 1,
        updatedAt: 1,
        likesYou: true,
      })
    );
    expect(parseIdentity(bytes)).toBeNull();
  });
});

describe('profile framing', () => {
  it('reassembles chunks delivered out of order with duplicates', () => {
    const payload = utf8Encode(
      JSON.stringify({ v: 1, userId: 'peer-1', displayName: 'Mina', photoBase64: 'A'.repeat(300) })
    );
    const frames = buildProfileFrames(payload, 42, 24);
    expect(frames.length).toBeGreaterThan(3);

    const reassembler = new ProfileReassembler();
    let complete: Uint8Array | null = null;
    for (const frame of [...frames].reverse()) {
      const result = reassembler.push(frame);
      // A repeated chunk is ignored whether or not the profile is complete.
      reassembler.push(frame);
      if (result) {
        complete = result;
      }
    }
    expect(complete).not.toBeNull();
    expect(utf8Decode(complete as Uint8Array)).toBe(utf8Decode(payload));
  });

  it('parses a complete profile payload', () => {
    const payload = utf8Encode(
      JSON.stringify({
        v: 1,
        userId: 'peer-1',
        displayName: 'Mina',
        photoBase64: null,
        photoMime: null,
        updatedAt: 5,
      })
    );
    expect(parseProfilePayload(payload)).toMatchObject({
      userId: 'peer-1',
      displayName: 'Mina',
      photoBase64: null,
    });
  });

  it('rejects a bad magic byte and oversized payloads', () => {
    const payload = utf8Encode('{"v":1}');
    const frames = buildProfileFrames(payload, 1, 8);
    const corrupted = new Uint8Array(frames[0]);
    corrupted[0] = 0x00;
    expect(() => new ProfileReassembler().push(corrupted)).toThrow();
    expect(() => buildProfileFrames(new Uint8Array(MAX_PROFILE_BYTES + 1), 1)).toThrow();
  });

  it('derives a safe chunk size from the MTU', () => {
    expect(profileChunkSizeForMtu(null)).toBe(32);
    expect(profileChunkSizeForMtu(23)).toBe(12);
    expect(profileChunkSizeForMtu(PROFILE_CHUNK_PAYLOAD + 11)).toBe(128);
    expect(profileChunkSizeForMtu(517)).toBe(220);
  });
});
