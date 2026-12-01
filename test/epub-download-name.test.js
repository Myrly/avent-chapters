import test from "node:test";
import assert from "node:assert/strict";
import { epubDownloadName } from "../public/scripts/epub-download-name.js";
import { downloadName } from "../public/scripts/download-name.js";

test("builds safe EPUB filenames from the book title and day count", () => {
  assert.equal(epubDownloadName('  CON: "A/B" <test>?  ', 24), "livrent-CON A B test-24d.epub");
  assert.equal(epubDownloadName(" ... ", 1), "livrent-book-1d.epub");
  assert.equal(epubDownloadName("Été 📚", 7), "livrent-Été 📚-7d.epub");
  assert.equal(epubDownloadName("a\u202eb\u0000c", 2), "livrent-a b c-2d.epub");
});

test("limits the UTF-8 filename length and keeps the EPUB extension", () => {
  const result = epubDownloadName("📚".repeat(200), 24);
  assert.ok(new TextEncoder().encode(result).length <= 200);
  assert.ok(result.endsWith("-24d.epub"));
  assert.doesNotMatch(result, /[\ud800-\udfff](?![\udc00-\udfff])/u);
});

test("rejects invalid filename inputs", () => {
  assert.throws(() => epubDownloadName("Book", 0), RangeError);
  assert.throws(() => epubDownloadName(null, 3), RangeError);
});

test("PDF filenames use the same sanitization and UTF-8 limit", () => {
  assert.equal(downloadName(' ../Été: "A/B" ', 4, "pdf"), "livrent-Été A B-4d.pdf");
  assert.equal(downloadName("...", 1, "pdf"), "livrent-book-1d.pdf");
  const name = downloadName("📚".repeat(200), 24, "pdf");
  assert.ok(new TextEncoder().encode(name).length <= 200);
  assert.ok(name.endsWith("-24d.pdf"));
  assert.throws(() => downloadName("Book", 1, "exe"), RangeError);
});
