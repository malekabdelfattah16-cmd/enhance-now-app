/**
 * Lightweight pure-TypeScript JPEG EXIF APP1 Segment Preserver.
 * Canvas re-encoding strips all EXIF/GPS metadata by default (Privacy Mode).
 * When stripMetadata is false and both source & output are JPEG, this extracts
 * the original APP1 ("Exif\0\0") segment and restores it into the enhanced JPEG.
 */

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8;
}

function extractExifApp1Segment(jpegBytes: Uint8Array): Uint8Array | null {
  if (!isJpeg(jpegBytes)) return null;

  let offset = 2;
  while (offset + 4 <= jpegBytes.length) {
    if (jpegBytes[offset] !== 0xff) break;

    const marker = jpegBytes[offset + 1];
    // Start of Scan (0xDA) or End of Image (0xD9) means header segments are finished
    if (marker === 0xda || marker === 0xd9) break;

    // Standalone markers without length
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      offset += 2;
      continue;
    }

    const segmentLength = (jpegBytes[offset + 2] << 8) | jpegBytes[offset + 3];
    if (segmentLength < 2 || offset + 2 + segmentLength > jpegBytes.length) {
      break;
    }

    // Check APP1 (0xE1) starting with "Exif\0\0"
    if (
      marker === 0xe1 &&
      segmentLength >= 8 &&
      jpegBytes[offset + 4] === 0x45 && // E
      jpegBytes[offset + 5] === 0x78 && // x
      jpegBytes[offset + 6] === 0x69 && // i
      jpegBytes[offset + 7] === 0x66 && // f
      jpegBytes[offset + 8] === 0x00 &&
      jpegBytes[offset + 9] === 0x00
    ) {
      return jpegBytes.slice(offset, offset + 2 + segmentLength);
    }

    offset += 2 + segmentLength;
  }

  return null;
}

function readU16(bytes: Uint8Array, offset: number, littleEndian: boolean): number {
  return littleEndian
    ? bytes[offset] | (bytes[offset + 1] << 8)
    : (bytes[offset] << 8) | bytes[offset + 1];
}

function writeU16(bytes: Uint8Array, offset: number, value: number, littleEndian: boolean): void {
  if (littleEndian) {
    bytes[offset] = value & 0xff;
    bytes[offset + 1] = (value >> 8) & 0xff;
  } else {
    bytes[offset] = (value >> 8) & 0xff;
    bytes[offset + 1] = value & 0xff;
  }
}

function readU32(bytes: Uint8Array, offset: number, littleEndian: boolean): number {
  return littleEndian
    ? (bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 24)) >>>
        0
    : ((bytes[offset] << 24) |
        (bytes[offset + 1] << 16) |
        (bytes[offset + 2] << 8) |
        bytes[offset + 3]) >>>
        0;
}

/**
 * Browser Canvas decoding auto-applies EXIF rotation into the output pixel grid.
 * Reset TIFF IFD0 Orientation (0x0112) to 1 (Horizontal/Normal) so image viewers
 * do not rotate portrait photos a second time while keeping camera EXIF intact.
 */
function resetExifOrientation(app1Segment: Uint8Array): void {
  // Segment layout: [FF, E1, lenHi, lenLo, E, x, i, f, 0, 0, <TIFF Header...>]
  const tiffStart = 10;
  if (tiffStart + 8 > app1Segment.length) return;

  const byteOrder0 = app1Segment[tiffStart];
  const byteOrder1 = app1Segment[tiffStart + 1];
  let littleEndian: boolean;
  if (byteOrder0 === 0x49 && byteOrder1 === 0x49) {
    littleEndian = true; // "II"
  } else if (byteOrder0 === 0x4d && byteOrder1 === 0x4d) {
    littleEndian = false; // "MM"
  } else {
    return;
  }

  if (readU16(app1Segment, tiffStart + 2, littleEndian) !== 0x002a) return;

  const ifd0Offset = readU32(app1Segment, tiffStart + 4, littleEndian);
  const ifd0Pos = tiffStart + ifd0Offset;
  if (ifd0Offset < 8 || ifd0Pos + 2 > app1Segment.length) return;

  const entryCount = readU16(app1Segment, ifd0Pos, littleEndian);
  for (let i = 0; i < entryCount; i++) {
    const entryOffset = ifd0Pos + 2 + i * 12;
    if (entryOffset + 12 > app1Segment.length) break;

    const tag = readU16(app1Segment, entryOffset, littleEndian);
    const type = readU16(app1Segment, entryOffset + 2, littleEndian);
    const count = readU32(app1Segment, entryOffset + 4, littleEndian);

    if (tag === 0x0112 && type === 3 && count === 1) {
      writeU16(app1Segment, entryOffset + 8, 1, littleEndian);
      return;
    }
  }
}

export async function applyMetadataPolicy(
  originalFile: Blob | undefined,
  enhancedBlob: Blob,
  stripMetadata: boolean
): Promise<Blob> {
  // Canvas.toBlob already removes EXIF/GPS tags cleanly
  if (stripMetadata || !originalFile || enhancedBlob.type !== 'image/jpeg') {
    return enhancedBlob;
  }

  try {
    const [origBuf, enhBuf] = await Promise.all([
      originalFile.arrayBuffer(),
      enhancedBlob.arrayBuffer(),
    ]);
    const origBytes = new Uint8Array(origBuf);
    const enhBytes = new Uint8Array(enhBuf);

    if (!isJpeg(origBytes) || !isJpeg(enhBytes)) {
      return enhancedBlob;
    }

    const app1Segment = extractExifApp1Segment(origBytes);
    if (!app1Segment) {
      return enhancedBlob;
    }

    resetExifOrientation(app1Segment);

    // Determine insertion point right after SOI (and after APP0 JFIF if present)
    let insertAt = 2;
    if (
      enhBytes.length >= 6 &&
      enhBytes[2] === 0xff &&
      enhBytes[3] === 0xe0
    ) {
      const app0Len = (enhBytes[4] << 8) | enhBytes[5];
      if (4 + app0Len < enhBytes.length) {
        insertAt = 4 + app0Len;
      }
    }

    const merged = new Uint8Array(enhBytes.length + app1Segment.length);
    merged.set(enhBytes.subarray(0, insertAt), 0);
    merged.set(app1Segment, insertAt);
    merged.set(enhBytes.subarray(insertAt), insertAt + app1Segment.length);

    return new Blob([merged], { type: 'image/jpeg' });
  } catch (err: unknown) {
    throw new Error('Could not preserve JPEG metadata for this image.', { cause: err });
  }
}
