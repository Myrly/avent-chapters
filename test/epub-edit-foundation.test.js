import test from "node:test";
import assert from "node:assert/strict";
import { validateSourceBook } from "../src/services/epub/edit-source.js";
import { relativeEpubPath, unusedEpubDirectory } from "../src/services/epub/edit-paths.js";
import { crc32, crc32Responsive } from "../src/services/epub/crc32.js";

test("validates source positions while allowing edited titles and removed sections", () => {
  const section = {
    id: "section-1", title: "Original",
    epubOffset: { spineIndex: 0, characterOffset: 3, fragment: "first", progress: 0 },
  };
  const original = {
    source: "epub", title: "Book", author: "Author", characterCount: 20, sections: [section],
  };
  assert.doesNotThrow(() => validateSourceBook({
    ...original, sections: [{ ...section, title: "Edited", ignored: true }],
  }, original));
  assert.doesNotThrow(() => validateSourceBook({ ...original, sections: [] }, original));
  assert.throws(() => validateSourceBook({
    ...original, sections: [{ ...section, epubOffset: { ...section.epubOffset, fragment: "other" } }],
  }, original), { code: "sourceMismatch" });
  assert.throws(() => validateSourceBook({ ...original, sections: [section, section] }, original),
    { code: "sourceMismatch" });
});

test("resolves generated asset paths and avoids existing directory collisions", () => {
  assert.equal(relativeEpubPath("OPS/text/chapter.xhtml", "OPS/livrent/art é.png"),
    "../livrent/art%20%C3%A9.png");
  assert.equal(relativeEpubPath("package.opf", "livrent/overlay.svg"), "livrent/overlay.svg");
  assert.equal(unusedEpubDirectory("OPS/package.opf", {
    entries: [{ name: "OPS/livrent" }, { name: "OPS/livrent-2/old.svg" }],
  }), "OPS/livrent-3");
});

test("calculates large-entry checksums without monopolizing the event loop", async () => {
  const bytes = new Uint8Array(300000).fill(42);
  let ticked = false;
  setTimeout(() => { ticked = true; }, 0);
  assert.equal(await crc32Responsive(bytes), crc32(bytes));
  assert.equal(ticked, true);
});
