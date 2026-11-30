import { EpubParseError } from "./errors.js";
import { decodeZipName } from "./zip-directory.js";

// Preserve the enhanced-deflate flag used by some valid stored/deflated archives.
const SUPPORTED_FLAGS = 0x81e;

export function copyZipEntry(bytes, view, entry, directoryOffset) {
  if ([entry.localOffset, entry.compressedSize, entry.uncompressedSize].includes(0xffffffff)) {
    throw new EpubParseError("unsupportedZip64");
  }
  if (entry.flags & 0x41) throw new EpubParseError("encryptedArchive");
  if (entry.flags & ~SUPPORTED_FLAGS || ![0, 8].includes(entry.method)) {
    throw new EpubParseError("unsupportedCompression");
  }
  const offset = entry.localOffset;
  if (offset + 30 > directoryOffset || view.getUint32(offset, true) !== 0x04034b50 ||
      view.getUint16(offset + 6, true) !== entry.flags ||
      view.getUint16(offset + 8, true) !== entry.method) {
    throw new EpubParseError("invalidArchive");
  }
  const nameLength = view.getUint16(offset + 26, true);
  const extraLength = view.getUint16(offset + 28, true);
  const dataOffset = offset + 30 + nameLength + extraLength;
  const end = dataOffset + entry.compressedSize;
  if (end > directoryOffset || decodeZipName(
    bytes.subarray(offset + 30, offset + 30 + nameLength),
    Boolean(entry.flags & 0x800),
  ) !== entry.name) throw new EpubParseError("invalidArchive");
  if (!(entry.flags & 8) &&
      (view.getUint32(offset + 14, true) !== entry.checksum ||
       view.getUint32(offset + 18, true) !== entry.compressedSize ||
       view.getUint32(offset + 22, true) !== entry.uncompressedSize)) {
    throw new EpubParseError("invalidArchive");
  }
  if (entry.method === 0 && entry.compressedSize !== entry.uncompressedSize) {
    throw new EpubParseError("invalidArchive");
  }
  return {
    ...entry,
    flags: (entry.flags & ~8) | 0x800,
    content: bytes.subarray(dataOffset, end),
    range: [offset, end],
  };
}
