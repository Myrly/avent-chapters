export function crc32(bytes) {
  return (crc32Update(bytes, 0xffffffff) ^ 0xffffffff) >>> 0;
}

export async function crc32Responsive(bytes) {
  let value = 0xffffffff;
  const chunkSize = 256 * 1024;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    value = crc32Update(bytes.subarray(offset, offset + chunkSize), value);
    if (offset + chunkSize < bytes.length) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  return (value ^ 0xffffffff) >>> 0;
}

function crc32Update(bytes, initial) {
  let value = initial;
  for (const byte of bytes) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
    }
  }
  return value;
}
