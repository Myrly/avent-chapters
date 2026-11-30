import { crc32, crc32Responsive } from "./crc32.js";

const encoder = new TextEncoder();

export function storedRecord(name, content) {
  return {
    name,
    flags: 0x800,
    method: 0,
    checksum: crc32(content),
    compressedSize: content.length,
    uncompressedSize: content.length,
    content,
  };
}

export async function storedRecordResponsive(name, content) {
  return {
    name, flags: 0x800, method: 0, checksum: await crc32Responsive(content),
    compressedSize: content.length, uncompressedSize: content.length, content,
  };
}

export function zipRecordParts(record, localOffset) {
  const name = encoder.encode(record.name);
  if (name.length > 0xffff) throw new RangeError("ZIP entry name is too long.");
  const local = new Uint8Array(30);
  const central = new Uint8Array(46);
  const localView = new DataView(local.buffer);
  const centralView = new DataView(central.buffer);
  localView.setUint32(0, 0x04034b50, true);
  localView.setUint16(4, 20, true);
  localView.setUint16(6, record.flags, true);
  localView.setUint16(8, record.method, true);
  localView.setUint32(14, record.checksum, true);
  localView.setUint32(18, record.compressedSize, true);
  localView.setUint32(22, record.uncompressedSize, true);
  localView.setUint16(26, name.length, true);
  centralView.setUint32(0, 0x02014b50, true);
  centralView.setUint16(4, 20, true);
  centralView.setUint16(6, 20, true);
  centralView.setUint16(8, record.flags, true);
  centralView.setUint16(10, record.method, true);
  centralView.setUint32(16, record.checksum, true);
  centralView.setUint32(20, record.compressedSize, true);
  centralView.setUint32(24, record.uncompressedSize, true);
  centralView.setUint16(28, name.length, true);
  centralView.setUint32(42, localOffset, true);
  return { local: [local, name, record.content], central: [central, name] };
}

export function zipEndRecord(count, directorySize, directoryOffset) {
  const end = new Uint8Array(22);
  const view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(8, count, true);
  view.setUint16(10, count, true);
  view.setUint32(12, directorySize, true);
  view.setUint32(16, directoryOffset, true);
  return end;
}
