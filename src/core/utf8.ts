/** UTF-8 helpers that work the same in Hermes, JSC, web and Node. */

export function utf8Encode(input: string): Uint8Array {
  const bytes: number[] = [];

  for (const char of input) {
    const codePoint = char.codePointAt(0);
    if (codePoint === undefined) {
      continue;
    }

    if (codePoint <= 0x7f) {
      bytes.push(codePoint);
    } else if (codePoint <= 0x7ff) {
      bytes.push(0xc0 | (codePoint >> 6), 0x80 | (codePoint & 0x3f));
    } else if (codePoint <= 0xffff) {
      bytes.push(
        0xe0 | (codePoint >> 12),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f)
      );
    } else {
      bytes.push(
        0xf0 | (codePoint >> 18),
        0x80 | ((codePoint >> 12) & 0x3f),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f)
      );
    }
  }

  return Uint8Array.from(bytes);
}

export function utf8Decode(bytes: Uint8Array): string {
  const codePoints: number[] = [];
  let index = 0;

  while (index < bytes.length) {
    const first = bytes[index];
    index += 1;
    let codePoint: number;

    if (first < 0x80) {
      codePoint = first;
    } else if ((first & 0xe0) === 0xc0) {
      if (index >= bytes.length) {
        throw new Error('Truncated UTF-8 sequence');
      }
      const second = bytes[index];
      index += 1;
      if ((second & 0xc0) !== 0x80) {
        throw new Error('Invalid UTF-8 continuation byte');
      }
      codePoint = ((first & 0x1f) << 6) | (second & 0x3f);
      if (codePoint < 0x80) {
        throw new Error('Overlong UTF-8 sequence');
      }
    } else if ((first & 0xf0) === 0xe0) {
      if (index + 1 >= bytes.length) {
        throw new Error('Truncated UTF-8 sequence');
      }
      const second = bytes[index];
      const third = bytes[index + 1];
      index += 2;
      if ((second & 0xc0) !== 0x80 || (third & 0xc0) !== 0x80) {
        throw new Error('Invalid UTF-8 continuation byte');
      }
      codePoint = ((first & 0x0f) << 12) | ((second & 0x3f) << 6) | (third & 0x3f);
      if (codePoint < 0x800 || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
        throw new Error('Invalid UTF-8 code point');
      }
    } else if ((first & 0xf8) === 0xf0) {
      if (index + 2 >= bytes.length) {
        throw new Error('Truncated UTF-8 sequence');
      }
      const second = bytes[index];
      const third = bytes[index + 1];
      const fourth = bytes[index + 2];
      index += 3;
      if (
        (second & 0xc0) !== 0x80 ||
        (third & 0xc0) !== 0x80 ||
        (fourth & 0xc0) !== 0x80
      ) {
        throw new Error('Invalid UTF-8 continuation byte');
      }
      codePoint =
        ((first & 0x07) << 18) |
        ((second & 0x3f) << 12) |
        ((third & 0x3f) << 6) |
        (fourth & 0x3f);
      if (codePoint < 0x10000 || codePoint > 0x10ffff) {
        throw new Error('Invalid UTF-8 code point');
      }
    } else {
      throw new Error('Invalid UTF-8 leading byte');
    }

    codePoints.push(codePoint);
  }

  let result = '';
  const chunk: string[] = [];
  for (const codePoint of codePoints) {
    chunk.push(String.fromCodePoint(codePoint));
    if (chunk.length >= 1024) {
      result += chunk.join('');
      chunk.length = 0;
    }
  }
  return result + chunk.join('');
}
