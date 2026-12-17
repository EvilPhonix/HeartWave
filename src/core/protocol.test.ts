import { describe, expect, it } from 'vitest';

import {
  MAX_IDENTITY_BYTES,
  MAX_PROFILE_BYTES,
  PROFILE_CHUNK_PAYLOAD,
  ProfileReassembler,
  buildProfileFrames,
  encodeWireMessage,
  makeIdentityResponse,
  makeProfilePayload,
  makeTextOnlyProfilePayload,
  parseIdentity,
  parseProfilePayload,
  parseWireMessage,
  profileChunkSizeForMtu,
} from '@/core/protocol';
import type { UserProfile } from '@/core/types';
import { utf8Decode, utf8Encode } from '@/core/utf8';

const TOKEN_A = 'a'.repeat(32);
const TOKEN_B = 'b'.repeat(32);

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
  it('round-trips a hello without broadcasting a display name', () => {
    const bytes = encodeWireMessage({
      v: 2,
      type: 'hello',
      senderId: 'peer-1',
      senderToken: TOKEN_A,
      profileVersion: 10,
      chunkSize: 180,
      at: 20,
    });
    const parsed = parseWireMessage(bytes);
    expect(parsed).toMatchObject({
      type: 'hello',
      senderId: 'peer-1',
      senderToken: TOKEN_A,
      chunkSize: 180,
    });
    expect(utf8Decode(bytes)).not.toContain('Mina');
  });

  it('round-trips a directed like carrying a rotating target token', () => {
    const bytes = encodeWireMessage({
      v: 2,
      type: 'like',
      senderId: 'peer-1',
      senderToken: TOKEN_A,
      targetToken: TOKEN_B,
      active: true,
      at: 20,
    });
    expect(parseWireMessage(bytes)).toMatchObject({
      type: 'like',
      senderToken: TOKEN_A,
      targetToken: TOKEN_B,
      active: true,
    });
  });

  it('round-trips a profile request', () => {
    const bytes = encodeWireMessage({
      v: 2,
      type: 'profile_request',
      senderId: 'peer-1',
      senderToken: TOKEN_A,
      targetToken: TOKEN_B,
      at: 20,
    });
    expect(parseWireMessage(bytes)).toMatchObject({
      type: 'profile_request',
      senderId: 'peer-1',
      targetToken: TOKEN_B,
    });
  });

  it('rejects v1, missing tokens, oversized and malformed input', () => {
    expect(parseWireMessage(new Uint8Array(0))).toBeNull();
    expect(parseWireMessage(utf8Encode('{"v":1}'))).toBeNull();
    expect(parseWireMessage(utf8Encode('not json'))).toBeNull();
    expect(parseWireMessage(new Uint8Array(701).fill(65))).toBeNull();
    // A v1 hello would have carried a broadcast display name; it is not accepted.
    expect(
      parseWireMessage(
        utf8Encode(
          JSON.stringify({
            v: 1,
            type: 'hello',
            senderId: 'peer-1',
            senderAlias: 'Heart ABCD',
            senderName: 'Mina Park',
            profileVersion: 1,
            chunkSize: 128,
            at: 1,
          })
        )
      )
    ).toBeNull();
    // Tokens must be 128-bit lowercase hex.
    expect(
      parseWireMessage(
        encodeWireMessage({
          v: 2,
          type: 'like',
          senderId: 'peer-1',
          senderToken: 'not-a-token',
          targetToken: TOKEN_B,
          active: true,
          at: 20,
        })
      )
    ).toBeNull();
    expect(
      parseWireMessage(
        encodeWireMessage({
          v: 2,
          type: 'profile_request',
          senderId: 'peer-1',
          senderToken: TOKEN_A,
          targetToken: 'A'.repeat(32),
          at: 20,
        })
      )
    ).toBeNull();
  });
});

describe('identity', () => {
  it('round-trips Crush mode without a display name or photo', () => {
    const bytes = makeIdentityResponse({
      profile: makeProfile(),
      token: TOKEN_A,
      alias: 'Heart ABCD',
      likesYou: true,
      mode: 'crush',
      cardName: 'Mina',
    });
    expect(bytes.length).toBeLessThanOrEqual(MAX_IDENTITY_BYTES);
    const text = utf8Decode(bytes);
    expect(text).not.toContain('"likes":');
    expect(text).not.toContain('Mina');
    expect(text).not.toContain('displayName');

    const parsed = parseIdentity(bytes);
    expect(parsed).toMatchObject({
      userId: makeProfile().userId,
      token: TOKEN_A,
      alias: 'Heart ABCD',
      likesYou: true,
      mode: 'crush',
    });
    expect(parsed?.cardName).toBeUndefined();

    const notMutual = makeIdentityResponse({
      profile: makeProfile(),
      token: TOKEN_A,
      alias: 'Heart ABCD',
      likesYou: false,
      mode: 'crush',
    });
    expect(parseIdentity(notMutual)?.likesYou).toBe(false);
  });

  it('includes a first-name discovery card only in Open mode', () => {
    const bytes = makeIdentityResponse({
      profile: makeProfile(),
      token: TOKEN_A,
      alias: 'Heart ABCD',
      likesYou: false,
      mode: 'open',
    });
    const parsed = parseIdentity(bytes);
    expect(parsed).toMatchObject({
      mode: 'open',
      cardName: 'Mina',
    });
    expect(utf8Decode(bytes)).not.toContain('Park');
  });

  it('rejects a foreign version, bad token, or unknown mode', () => {
    const base = {
      v: 2,
      userId: 'x',
      token: TOKEN_A,
      alias: 'Heart ABCD',
      profileVersion: 1,
      updatedAt: 1,
      likesYou: true,
      mode: 'crush',
    };
    expect(parseIdentity(utf8Encode(JSON.stringify({ ...base, v: 99 })))).toBeNull();
    expect(parseIdentity(utf8Encode(JSON.stringify({ ...base, token: 'bad' })))).toBeNull();
    expect(parseIdentity(utf8Encode(JSON.stringify({ ...base, mode: 'secret' })))).toBeNull();
  });

  it('rejects an oversized identity payload', () => {
    expect(() =>
      makeIdentityResponse({
        profile: makeProfile({ userId: 'x'.repeat(120) }),
        token: TOKEN_A,
        alias: 'Heart ABCD',
        likesYou: false,
        mode: 'crush',
      })
    ).toThrow();
  });
});

describe('profile gating payloads', () => {
  it('builds a full profile and a first-name-only Open card', () => {
    const full = parseProfilePayload(
      makeProfilePayload(makeProfile(), 'cGhvdG8=', 'image/jpeg')
    );
    expect(full).toMatchObject({
      displayName: 'Mina Park',
      photoBase64: 'cGhvdG8=',
      card: false,
    });

    const card = parseProfilePayload(
      makeProfilePayload(makeProfile(), 'cGhvdG8=', 'image/jpeg', { scope: 'card' })
    );
    expect(card).toMatchObject({
      displayName: 'Mina',
      photoBase64: 'cGhvdG8=',
      card: true,
    });

    const textOnlyCard = parseProfilePayload(
      makeTextOnlyProfilePayload(makeProfile(), { scope: 'card' })
    );
    expect(textOnlyCard).toMatchObject({
      displayName: 'Mina',
      photoBase64: null,
      card: true,
    });
  });
});

describe('profile framing', () => {
  it('reassembles chunks delivered out of order with duplicates', () => {
    const payload = utf8Encode(
      JSON.stringify({ v: 2, userId: 'peer-1', displayName: 'Mina', photoBase64: 'A'.repeat(300) })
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
        v: 2,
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

  it('rejects old protocol versions and bad magic bytes', () => {
    const v1Payload = utf8Encode(
      JSON.stringify({ v: 1, userId: 'peer-1', displayName: 'Mina', updatedAt: 5 })
    );
    expect(parseProfilePayload(v1Payload)).toBeNull();
    const payload = utf8Encode('{"v":2}');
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
