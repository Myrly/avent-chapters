import test from "node:test";
import assert from "node:assert/strict";
import { createBook } from "../src/data/models/book.js";
import { createSection } from "../src/data/models/section.js";
import { calculateEpubDivision } from "../src/services/epub/divide.js";
import { pageOverrideError } from "../src/services/epub/page-map.js";

test("page overrides must be valid and ordered by reading position", () => {
  const book = createBook({
    source: "epub", characterCount: 1000, totalPages: 100, dayCount: 2,
    sections: [0, 500].map((characterOffset, index) => createSection({
      title: `Chapter ${index + 1}`, startPage: index === 0 ? 70 : 60,
      epubOffset: { spineIndex: index, characterOffset },
    })),
  });
  assert.equal(pageOverrideError(book), "epub.error.pageOverrideOrder");
  assert.throws(() => calculateEpubDivision(book), RangeError);
  book.sections[1].startPage = 101;
  assert.equal(pageOverrideError(book), "epub.error.pageOverrideInvalid");
});

test("groups short EPUB sections and spans a long section without creating internal offsets", () => {
  const book = createBook({
    source: "epub", characterCount: 1000, totalPages: 100, dayCount: 4,
    sections: [0, 100, 200, 400].map((characterOffset, index) => createSection({
      title: `Chapter ${index + 1}`, startPage: null, ignored: index === 2,
      epubOffset: { spineIndex: index, characterOffset },
    })),
  });
  const days = calculateEpubDivision(book);
  assert.deepEqual(days.map((day) => day.startCharacterOffset), [0, 400, 400, 400]);
  assert.deepEqual(days[0].sectionTitles, ["Chapter 1", "Chapter 2"]);
  assert.deepEqual(days[1].sectionTitles, ["Chapter 4"]);
  assert.equal(days[1].groupStartDay, 2);
  assert.equal(days[1].groupEndDay, 4);
});

test("rejects a day count exceeding readable characters after ignored sections", () => {
  const book = createBook({
    source: "epub", characterCount: 10, dayCount: 6,
    sections: [0, 5].map((characterOffset, index) => createSection({
      startPage: null, ignored: index === 1,
      epubOffset: { spineIndex: index, characterOffset },
    })),
  });
  assert.throws(() => calculateEpubDivision(book), /exceeds the readable units/);
});

test("retains all visible section titles at a shared reading offset", () => {
  const book = createBook({
    source: "epub", characterCount: 1000, totalPages: 100, dayCount: 2,
    sections: [
      { title: "Part one", characterOffset: 0 },
      { title: "Chapter one", characterOffset: 0 },
      { title: "Ignored heading", characterOffset: 500, ignored: true },
      { title: "Part two", characterOffset: 500 },
      { title: "Chapter two", characterOffset: 500 },
    ].map(({ title, characterOffset, ignored }) => createSection({
      title, startPage: null, ignored,
      epubOffset: { spineIndex: 0, characterOffset },
    })),
  });
  const days = calculateEpubDivision(book);
  assert.deepEqual(days.map((day) => day.startCharacterOffset), [0, 500]);
  assert.deepEqual(days.map((day) => day.sectionTitles), [
    ["Part one", "Chapter one"], ["Part two", "Chapter two"],
  ]);
  assert.deepEqual(days.map((day) => day.sectionTitle), ["Part one", "Part two"]);
  book.dayCount = 4;
  const grouped = calculateEpubDivision(book);
  assert.deepEqual(grouped.map((day) => day.sectionTitles), [
    ["Part one", "Chapter one"], ["Part one", "Chapter one"],
    ["Part two", "Chapter two"], ["Part two", "Chapter two"],
  ]);
  assert.deepEqual(grouped.map((day) => day.groupEndDay), [2, 2, 4, 4]);
});
