import test from "node:test";
import assert from "node:assert/strict";
import { epubDownloadName } from "../public/scripts/epub-download-name.js";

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
