import test from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { makeMixedZip, makeStoredZip } from "./helpers/stored-zip.js";
import { openZipArchive } from "../src/services/epub/zip-archive.js";
import { rewriteEpubArchive } from "../src/services/epub/zip-rewrite.js";
import { readZipDirectoryInfo } from "../src/services/epub/zip-directory.js";
import { copyZipEntry } from "../src/services/epub/zip-copy-entry.js";

const encode = (text) => new TextEncoder().encode(text);
const source = () => makeStoredZip([
  ["mimetype", "application/epub+zip"],
  ["META-INF/container.xml", "container"],
  ["OEBPS/chapter.xhtml", "original"],
  ["OEBPS/image.png", "unchanged image"],
]);

test("rewrites an EPUB with its first mimetype entry stored and other resources preserved", async () => {
  const original = source();
  const result = await rewriteEpubArchive(original,
    new Map([["OEBPS/chapter.xhtml", encode("changed")]]),
    new Map([["OEBPS/new.svg", encode("<svg/>")]]));
  assert.equal(result.type, "application/epub+zip");
  const archive = await openZipArchive(await result.arrayBuffer());
  assert.equal(archive.entries[0].name, "mimetype");
  assert.equal(archive.entries[0].localOffset, 0);
  assert.equal(archive.entries[0].method, 0);
  assert.equal(await archive.readText("mimetype"), "application/epub+zip");
  assert.equal(await archive.readText("OEBPS/chapter.xhtml"), "changed");
  assert.equal(await archive.readText("OEBPS/image.png"), "unchanged image");
  assert.equal(await archive.readText("OEBPS/new.svg"), "<svg/>");
  assert.equal(await (await openZipArchive(original)).readText("OEBPS/chapter.xhtml"), "original");
});

test("preserves untouched compressed resources byte-for-byte", async () => {
  const original = makeMixedZip([
    ["mimetype", "application/epub+zip"],
    ["OEBPS/image.png", "compressed original image"],
  ]);
  const result = new Uint8Array(await (await rewriteEpubArchive(original)).arrayBuffer());
  const compressedImage = (bytes) => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const directory = readZipDirectoryInfo(view);
    const entry = directory.entries.find((item) => item.name === "OEBPS/image.png");
    assert.equal(entry.method, 8);
    return copyZipEntry(bytes, view, entry, directory.offset).content;
  };
  assert.deepEqual(compressedImage(result), compressedImage(original));
  assert.equal(inflateRawSync(compressedImage(result)).toString(), "compressed original image");
});

test("rewrites archives with the enhanced-deflate flag without changing compressed data", async () => {
  const original = makeMixedZip([
    ["mimetype", "application/epub+zip"],
    ["OEBPS/chapter.xhtml", "chapter text"],
    ["OEBPS/image.png", "compressed original image"],
  ]);
  const view = new DataView(original.buffer, original.byteOffset, original.byteLength);
  const directory = readZipDirectoryInfo(view);
  let central = directory.offset;
  for (const entry of directory.entries) {
    view.setUint16(entry.localOffset + 6, 0x816, true);
    view.setUint16(central + 8, 0x816, true);
    central += 46 + view.getUint16(central + 28, true) +
      view.getUint16(central + 30, true) + view.getUint16(central + 32, true);
  }
  const result = await rewriteEpubArchive(original,
    new Map([["OEBPS/chapter.xhtml", encode("changed")]]));
  const output = new Uint8Array(await result.arrayBuffer());
  const archive = await openZipArchive(output);
  assert.equal(await archive.readText("OEBPS/chapter.xhtml"), "changed");
  assert.equal(await archive.readText("OEBPS/image.png"), "compressed original image");
  assert.equal(archive.entries.find((item) => item.name === "OEBPS/image.png").flags, 0x816);
  const outputView = new DataView(output.buffer, output.byteOffset, output.byteLength);
  const info = readZipDirectoryInfo(outputView);
  const image = info.entries.find((item) => item.name === "OEBPS/image.png");
  const outputCompressed = copyZipEntry(output, outputView, image, info.offset).content;
  const originalImage = directory.entries.find((item) => item.name === "OEBPS/image.png");
  assert.deepEqual(outputCompressed,
    copyZipEntry(original, view, { ...originalImage, flags: 0x816 }, directory.offset).content);
  assert.equal(inflateRawSync(outputCompressed).toString(), "compressed original image");
});

test("rejects unsafe changes, unsupported protection and corrupted ZIP headers", async () => {
  await assert.rejects(rewriteEpubArchive(source(), new Map([["mimetype", encode("bad")]])));
  await assert.rejects(rewriteEpubArchive(source(), new Map(), new Map([["../bad", encode("bad")]])));
  await assert.rejects(rewriteEpubArchive(source(), new Map(), new Map([["OEBPS/image.png", encode("x")]])));
  await assert.rejects(rewriteEpubArchive(source(), new Map(), new Map([["META-INF/encryption.xml", encode("x")]])));
  await assert.rejects(rewriteEpubArchive(makeStoredZip([
    ["mimetype", "application/epub+zip"], ["META-INF/signatures.xml", "<signatures/>"],
  ])), { code: "signedArchive" });
  const corrupted = source();
  corrupted[0] = 0;
  await assert.rejects(rewriteEpubArchive(corrupted), { code: "invalidArchive" });
  const unsupported = source();
  const unsupportedView = new DataView(unsupported.buffer);
  const directory = readZipDirectoryInfo(unsupportedView);
  unsupportedView.setUint16(directory.offset + 8, 0x820, true);
  unsupportedView.setUint16(6, 0x820, true);
  await assert.rejects(rewriteEpubArchive(unsupported), { code: "unsupportedCompression" });
});

test("supports UTF-8 entry names and rejects ZIP64 entry sizes", async () => {
  const original = makeStoredZip([
    ["mimetype", "application/epub+zip"], ["OEBPS/été.xhtml", "bonjour"],
  ]);
  const rewritten = await rewriteEpubArchive(original);
  const archive = await openZipArchive(await rewritten.arrayBuffer());
  assert.equal(await archive.readText("OEBPS/été.xhtml"), "bonjour");
  const view = new DataView(original.buffer, original.byteOffset, original.byteLength);
  const directory = readZipDirectoryInfo(view);
  view.setUint32(directory.offset + 20, 0xffffffff, true);
  await assert.rejects(rewriteEpubArchive(original), { code: "unsupportedZip64" });
});
