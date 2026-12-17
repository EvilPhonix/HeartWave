import type { DiscoveryMode, PeerProfile, ProfileScope, UserProfile } from './types';
import { utf8Decode, utf8Encode } from './utf8';

export const PROTOCOL_VERSION = 2 as const;
export const PROFILE_FRAME_MAGIC = 0x4c;
export const PROFILE_FRAME_VERSION = 1;
export const PROFILE_HEADER_BYTES = 8;
export const PROFILE_CHUNK_PAYLOAD = 128;
export const MIN_PROFILE_CHUNK = 4;
export const MAX_PROFILE_CHUNK = 220;
export const MAX_PROFILE_BYTES = 30_000;
export const MAX_INBOX_BYTES = 700;
/** A GATT read handler must answer with at most 512 bytes. */
export const MAX_IDENTITY_BYTES = 480;
/** 128-bit rotating token, lowercase hex. */
const TOKEN_PATTERN = /^[0-9a-f]{32}$/;

export interface HelloMessage {
  v: typeof PROTOCOL_VERSION;
  type: 'hello';
  senderId: string;
  senderToken: string;
  profileVersion: number;
  chunkSize: number;
  at: number;
}

export interface LikeMessage {
  v: typeof PROTOCOL_VERSION;
  type: 'like';
  senderId: string;
  senderToken: string;
  /** The reader's current rotating token, echoed so stale likes are rejected. */
  targetToken: string;
  active: boolean;
  at: number;
}

export interface ProfileRequestMessage {
  v: typeof PROTOCOL_VERSION;
  type: 'profile_request';
  senderId: string;
  senderToken: string;
  targetToken: string;
  at: number;
}

export type WireMessage = HelloMessage | LikeMessage | ProfileRequestMessage;

export interface IdentityResponse {
  v: typeof PROTOCOL_VERSION;
  userId: string;
  /** Rotating HMAC token for this phone, valid for the current time window. */
  token: string;
  alias: string;
  profileVersion: number;
  updatedAt: number;
  /**
   * Whether this phone likes the central that is reading right now. It is
   * tailored per reader, so a nearby phone never receives a list of everyone
   * this user liked.
   */
  likesYou: boolean;
  mode: DiscoveryMode;
  /** Open-mode discovery card name; absent in Crush mode. */
  cardName?: string;
}

export interface ProfilePayload {
  v: typeof PROTOCOL_VERSION;
  userId: string;
  displayName: string;
  photoBase64: string | null;
  photoMime: string | null;
  updatedAt: number;
  /** True for an Open-mode discovery card (first name + photo, not the full profile). */
  card?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(
  value: unknown,
  maxLength: number,
  fallback: string | null = null
): string | null {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > maxLength) {
    return fallback;
  }
  return trimmed;
}

function readToken(value: unknown): string | null {
  if (typeof value !== 'string' || !TOKEN_PATTERN.test(value)) {
    return null;
  }
  return value;
}

function readTimestamp(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function readChunkSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return PROFILE_CHUNK_PAYLOAD;
  }
  return Math.max(MIN_PROFILE_CHUNK, Math.min(MAX_PROFILE_CHUNK, Math.floor(value)));
}

function parseJson(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(utf8Decode(bytes));
  } catch {
    return null;
  }
}

/** First word of a display name, used on Open-mode discovery cards. */
export function firstName(displayName: string): string {
  const trimmed = displayName.trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.split(/\s+/)[0];
}

export function encodeWireMessage(message: WireMessage): Uint8Array {
  return utf8Encode(JSON.stringify(message));
}

export function parseWireMessage(bytes: Uint8Array): WireMessage | null {
  if (bytes.length === 0 || bytes.length > MAX_INBOX_BYTES) {
    return null;
  }
  const value = parseJson(bytes);
  if (!isRecord(value) || value.v !== PROTOCOL_VERSION) {
    return null;
  }

  if (value.type === 'hello') {
    const senderId = readString(value.senderId, 96);
    const senderToken = readToken(value.senderToken);
    if (!senderId || !senderToken) {
      return null;
    }
    return {
      v: PROTOCOL_VERSION,
      type: 'hello',
      senderId,
      senderToken,
      profileVersion: readTimestamp(value.profileVersion),
      chunkSize: readChunkSize(value.chunkSize),
      at: readTimestamp(value.at, Date.now()),
    };
  }

  if (value.type === 'like') {
    const senderId = readString(value.senderId, 96);
    const senderToken = readToken(value.senderToken);
    const targetToken = readToken(value.targetToken);
    if (!senderId || !senderToken || !targetToken || typeof value.active !== 'boolean') {
      return null;
    }
    return {
      v: PROTOCOL_VERSION,
      type: 'like',
      senderId,
      senderToken,
      targetToken,
      active: value.active,
      at: readTimestamp(value.at, Date.now()),
    };
  }

  if (value.type === 'profile_request') {
    const senderId = readString(value.senderId, 96);
    const senderToken = readToken(value.senderToken);
    const targetToken = readToken(value.targetToken);
    if (!senderId || !senderToken || !targetToken) {
      return null;
    }
    return {
      v: PROTOCOL_VERSION,
      type: 'profile_request',
      senderId,
      senderToken,
      targetToken,
      at: readTimestamp(value.at, Date.now()),
    };
  }

  return null;
}

export function parseIdentity(bytes: Uint8Array): IdentityResponse | null {
  if (bytes.length === 0 || bytes.length > MAX_IDENTITY_BYTES) {
    return null;
  }
  const value = parseJson(bytes);
  if (!isRecord(value) || value.v !== PROTOCOL_VERSION) {
    return null;
  }
  const userId = readString(value.userId, 96);
  const token = readToken(value.token);
  const alias = readString(value.alias, 32);
  if (!userId || !token || !alias) {
    return null;
  }
  if (value.mode !== 'crush' && value.mode !== 'open') {
    return null;
  }
  const mode: DiscoveryMode = value.mode;
  const cardName = mode === 'open' ? readString(value.cardName, 60) : null;
  const identity: IdentityResponse = {
    v: PROTOCOL_VERSION,
    userId,
    token,
    alias,
    profileVersion: readTimestamp(value.profileVersion),
    updatedAt: readTimestamp(value.updatedAt, Date.now()),
    likesYou: value.likesYou === true,
    mode,
  };
  if (cardName) {
    identity.cardName = cardName;
  }
  return identity;
}

export function parseProfilePayload(bytes: Uint8Array): PeerProfile | null {
  if (bytes.length === 0 || bytes.length > MAX_PROFILE_BYTES) {
    return null;
  }
  const value = parseJson(bytes);
  if (!isRecord(value) || value.v !== PROTOCOL_VERSION) {
    return null;
  }
  const userId = readString(value.userId, 96);
  const displayName = readString(value.displayName, 60);
  if (!userId || !displayName) {
    return null;
  }
  const photoBase64 = readString(value.photoBase64, 40_000);
  const photoMime = readString(value.photoMime, 32, 'image/jpeg');
  if (photoBase64 && !photoMime) {
    return null;
  }
  return {
    userId,
    displayName,
    photoBase64,
    photoMime: photoBase64 ? photoMime : null,
    updatedAt: readTimestamp(value.updatedAt, Date.now()),
    card: value.card === true,
  };
}

export interface IdentityResponseInput {
  profile: UserProfile;
  token: string;
  alias: string;
  likesYou: boolean;
  mode: DiscoveryMode;
  cardName?: string;
}

export function makeIdentityResponse(input: IdentityResponseInput): Uint8Array {
  const { profile, token, alias, likesYou, mode } = input;
  const userId = profile.userId.trim();
  const cleanAlias = alias.trim();
  if (!userId || userId.length > 96) {
    throw new Error('Identity user id is invalid');
  }
  if (!cleanAlias || cleanAlias.length > 32) {
    throw new Error('Identity alias is invalid');
  }
  if (!readToken(token)) {
    throw new Error('Identity token is invalid');
  }
  const payload: IdentityResponse = {
    v: PROTOCOL_VERSION,
    userId,
    token,
    alias: cleanAlias,
    profileVersion: profile.updatedAt,
    updatedAt: profile.updatedAt,
    likesYou,
    mode,
  };
  if (mode === 'open') {
    const cardName = (input.cardName ?? firstName(profile.displayName)).trim().slice(0, 60);
    if (cardName) {
      payload.cardName = cardName;
    }
  }
  const bytes = utf8Encode(JSON.stringify(payload));
  if (bytes.length > MAX_IDENTITY_BYTES) {
    throw new Error('Identity payload is too large for a single read');
  }
  return bytes;
}

export function makeProfilePayload(
  profile: UserProfile,
  photoBase64: string | null,
  photoMime: string | null,
  options: { scope?: ProfileScope } = {}
): Uint8Array {
  const card = options.scope === 'card';
  const payload: ProfilePayload = {
    v: PROTOCOL_VERSION,
    userId: profile.userId,
    displayName: card ? firstName(profile.displayName) || profile.displayName.trim() : profile.displayName,
    photoBase64,
    photoMime: photoBase64 ? photoMime : null,
    updatedAt: profile.updatedAt,
  };
  if (card) {
    payload.card = true;
  }
  return utf8Encode(JSON.stringify(payload));
}

/** A profile without its photo, used when the photo payload would be too large. */
export function makeTextOnlyProfilePayload(
  profile: UserProfile,
  options: { scope?: ProfileScope } = {}
): Uint8Array {
  return makeProfilePayload(profile, null, null, options);
}

function writeUint16(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = (value >>> 8) & 0xff;
  bytes[offset + 1] = value & 0xff;
}

function readUint16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

export function buildProfileFrames(
  payload: Uint8Array,
  messageId: number,
  chunkSize = PROFILE_CHUNK_PAYLOAD
): Uint8Array[] {
  if (payload.length === 0 || payload.length > MAX_PROFILE_BYTES) {
    throw new Error('Profile payload has an invalid size');
  }
  if (chunkSize < MIN_PROFILE_CHUNK || chunkSize > MAX_PROFILE_CHUNK) {
    throw new Error('Profile chunk size is out of range');
  }
  if (payload.length + PROFILE_HEADER_BYTES > 65_535) {
    throw new Error('Profile payload is too large for the frame header');
  }

  const frames: Uint8Array[] = [];
  for (let offset = 0; offset < payload.length; offset += chunkSize) {
    const length = Math.min(chunkSize, payload.length - offset);
    const frame = new Uint8Array(PROFILE_HEADER_BYTES + length);
    frame[0] = PROFILE_FRAME_MAGIC;
    frame[1] = PROFILE_FRAME_VERSION;
    writeUint16(frame, 2, messageId & 0xffff);
    writeUint16(frame, 4, payload.length);
    writeUint16(frame, 6, offset);
    frame.set(payload.subarray(offset, offset + length), PROFILE_HEADER_BYTES);
    frames.push(frame);
  }
  return frames;
}

/**
 * Reassembles profile notifications. A duplicated or out-of-order chunk is
 * ignored rather than corrupting the profile.
 */
export class ProfileReassembler {
  private messageId: number | null = null;
  private total = 0;
  private received = new Uint8Array(0);
  private seenOffsets = new Set<number>();
  private receivedBytes = 0;

  push(frame: Uint8Array): Uint8Array | null {
    if (frame.length <= PROFILE_HEADER_BYTES || frame[0] !== PROFILE_FRAME_MAGIC) {
      throw new Error('Invalid profile frame');
    }
    if (frame[1] !== PROFILE_FRAME_VERSION) {
      throw new Error('Unsupported profile frame version');
    }

    const messageId = readUint16(frame, 2);
    const total = readUint16(frame, 4);
    const offset = readUint16(frame, 6);
    const payloadLength = frame.length - PROFILE_HEADER_BYTES;

    if (total === 0 || total > MAX_PROFILE_BYTES || offset + payloadLength > total) {
      throw new Error('Profile frame is out of bounds');
    }

    if (this.messageId !== messageId) {
      this.messageId = messageId;
      this.total = total;
      this.received = new Uint8Array(total);
      this.seenOffsets = new Set();
      this.receivedBytes = 0;
    }

    if (total !== this.total) {
      throw new Error('Profile frame changed size mid-stream');
    }

    if (!this.seenOffsets.has(offset)) {
      this.seenOffsets.add(offset);
      this.received.set(
        frame.subarray(PROFILE_HEADER_BYTES, PROFILE_HEADER_BYTES + payloadLength),
        offset
      );
      this.receivedBytes += payloadLength;
    }

    if (this.receivedBytes < this.total) {
      return null;
    }

    const complete = this.received;
    this.messageId = null;
    this.total = 0;
    this.received = new Uint8Array(0);
    this.seenOffsets = new Set();
    this.receivedBytes = 0;
    return complete;
  }
}

/** How many payload bytes fit inside one BLE notification after the frame header. */
export function profileChunkSizeForMtu(mtu: number | null | undefined): number {
  if (!mtu || mtu < 12) {
    return 32;
  }
  return Math.max(MIN_PROFILE_CHUNK, Math.min(MAX_PROFILE_CHUNK, mtu - 3 - PROFILE_HEADER_BYTES));
}
