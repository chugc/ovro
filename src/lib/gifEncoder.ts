// Minimal, dependency-free GIF89a encoder for 2D canvas frames.
// Uses a uniform 6x6x6 RGB palette (216 colors) + LZW compression.

function buildPalette(): Uint8Array {
  const palette = new Uint8Array(256 * 3);
  let idx = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[idx++] = r * 51;
        palette[idx++] = g * 51;
        palette[idx++] = b * 51;
      }
    }
  }
  return palette;
}

function quantizeFrame(rgba: Uint8ClampedArray): Uint8Array {
  const pixels = rgba.length / 4;
  const indexed = new Uint8Array(pixels);
  for (let i = 0; i < pixels; i++) {
    const p = i * 4;
    const r = Math.round((rgba[p] * 5) / 255);
    const g = Math.round((rgba[p + 1] * 5) / 255);
    const b = Math.round((rgba[p + 2] * 5) / 255);
    indexed[i] = r * 36 + g * 6 + b;
  }
  return indexed;
}

function lzwEncode(indexed: Uint8Array, minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const out: number[] = [];

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<string, number>();

  const resetDict = () => {
    dict = new Map<string, number>();
    for (let i = 0; i < clearCode; i++) {
      dict.set(String(i), i);
    }
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  let bitBuf = 0;
  let bitCount = 0;
  const bytes: number[] = [];

  const writeBits = (code: number, size: number) => {
    bitBuf |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      bytes.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  resetDict();
  writeBits(clearCode, codeSize);

  let prefix = String(indexed[0]);
  for (let i = 1; i < indexed.length; i++) {
    const k = String(indexed[i]);
    const combined = `${prefix},${k}`;
    if (dict.has(combined)) {
      prefix = combined;
    } else {
      writeBits(dict.get(prefix)!, codeSize);
      if (nextCode < 4096) {
        dict.set(combined, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      } else {
        writeBits(clearCode, codeSize);
        resetDict();
      }
      prefix = k;
    }
  }

  writeBits(dict.get(prefix)!, codeSize);
  writeBits(eoiCode, codeSize);
  if (bitCount > 0) {
    bytes.push(bitBuf & 0xff);
  }

  // Split into GIF sub-blocks (max 255 bytes each)
  for (let i = 0; i < bytes.length; i += 255) {
    const chunk = bytes.slice(i, i + 255);
    out.push(chunk.length, ...chunk);
  }
  out.push(0); // block terminator
  return new Uint8Array(out);
}

export function encodeAnimatedGif(
  frames: ImageData[],
  width: number,
  height: number,
  delayCs = 8,
): Blob {
  const chunks: Uint8Array[] = [];
  const push = (...bytes: number[]) => chunks.push(new Uint8Array(bytes));

  // Header: GIF89a
  chunks.push(new TextEncoder().encode('GIF89a'));

  // Logical Screen Descriptor
  push(
    width & 0xff,
    (width >> 8) & 0xff,
    height & 0xff,
    (height >> 8) & 0xff,
    0xf7, // Global Color Table flag (1), color res (7), 256 colors (7)
    0x00, // bg color
    0x00, // pixel aspect ratio
  );

  // Global Color Table
  chunks.push(buildPalette());

  // Netscape 2.0 Application Extension (infinite loop)
  push(0x21, 0xff, 0x0b);
  chunks.push(new TextEncoder().encode('NETSCAPE2.0'));
  push(0x03, 0x01, 0x00, 0x00, 0x00);

  for (const frame of frames) {
    // Graphic Control Extension
    push(0x21, 0xf9, 0x04, 0x00, delayCs & 0xff, (delayCs >> 8) & 0xff, 0x00, 0x00);

    // Image Descriptor
    push(
      0x2c,
      0x00,
      0x00,
      0x00,
      0x00,
      width & 0xff,
      (width >> 8) & 0xff,
      height & 0xff,
      (height >> 8) & 0xff,
      0x00,
    );

    const minCodeSize = 8;
    push(minCodeSize);
    chunks.push(lzwEncode(quantizeFrame(frame.data), minCodeSize));
  }

  // Trailer
  push(0x3b);

  return new Blob(chunks as BlobPart[], { type: 'image/gif' });
}
