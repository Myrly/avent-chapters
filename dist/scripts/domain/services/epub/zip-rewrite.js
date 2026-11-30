import { validateArchiveEntryName } from "./archive-path.js";
import { EpubParseError } from "./errors.js";
import { readZipDirectoryInfo } from "./zip-directory.js";
import { copyZipEntry } from "./zip-copy-entry.js";
import { readZipEntry } from "./zip-entry.js";
import { storedRecordResponsive, zipEndRecord, zipRecordParts } from "./zip-write-record.js";

const MAX_ZIP_SIZE = 0xfffffffe;
const MAX_ENTRIES = 10000;
const MIMETYPE = "application/epub+zip";

export async function rewriteEpubArchive(input, replacements = new Map(), additions = new Map()) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const directory = readZipDirectoryInfo(view);
  const original = directory.entries.map((entry) => copyZipEntry(bytes, view, entry, directory.offset))
    .sort((left, right) => left.localOffset - right.localOffset);
  validateOriginal(original);
  const mime = directory.entries.find((entry) => entry.name === "mimetype");
  if (new TextDecoder().decode(await readZipEntry(bytes, view, mime)) !== MIMETYPE) {
    throw new EpubParseError("invalidMimetype");
  }
  const names = new Set(original.map((entry) => entry.name));
  validateChanges(replacements, names, true);
  validateChanges(additions, names, false);
  const records = [];
  for (const entry of original) records.push(replacements.has(entry.name)
    ? await storedRecordResponsive(entry.name, replacements.get(entry.name)) : entry);
  for (const [name, content] of additions) records.push(await storedRecordResponsive(name, content));
  if (records.length > MAX_ENTRIES) throw new EpubParseError("unsupportedZip64");
  return assemble(records);
}

function validateOriginal(entries) {
  if (!entries.length || entries[0].name !== "mimetype" ||
      entries[0].localOffset !== 0 || entries[0].method !== 0) {
    throw new EpubParseError("invalidMimetype");
  }
  const ranges = entries.map((entry) => entry.range).sort((a, b) => a[0] - b[0]);
  if (ranges.some((range, index) => index > 0 && range[0] < ranges[index - 1][1])) {
    throw new EpubParseError("invalidArchive");
  }
  if (entries.some((entry) => /^META-INF\/encryption\.xml$/i.test(entry.name))) {
    throw new EpubParseError("encryptedArchive");
  }
  if (entries.some((entry) => /^META-INF\/signatures\.xml$/i.test(entry.name))) {
    throw new EpubParseError("signedArchive");
  }
}

function validateChanges(changes, names, isReplacement) {
  if (!(changes instanceof Map)) throw new TypeError("ZIP changes must be a Map.");
  for (const [name, content] of changes) {
    if (typeof name !== "string" || validateArchiveEntryName(name) !== name ||
        /^META-INF\/(?:encryption|signatures)\.xml$/i.test(name) ||
        name === "mimetype" || names.has(name) !== isReplacement ||
        !(content instanceof Uint8Array) || content.length > MAX_ZIP_SIZE) {
      throw new RangeError("Invalid EPUB archive change.");
    }
  }
}

function assemble(records) {
  const local = [];
  const central = [];
  let localSize = 0;
  let directorySize = 0;
  for (const record of records) {
    const parts = zipRecordParts(record, localSize);
    local.push(...parts.local);
    central.push(...parts.central);
    localSize += parts.local.reduce((size, part) => size + part.length, 0);
    directorySize += parts.central.reduce((size, part) => size + part.length, 0);
    if (localSize + directorySize + 22 > MAX_ZIP_SIZE) {
      throw new EpubParseError("unsupportedZip64");
    }
  }
  return new Blob([...local, ...central, zipEndRecord(records.length, directorySize, localSize)],
    { type: MIMETYPE });
}
