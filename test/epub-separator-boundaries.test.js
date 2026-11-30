import test from "node:test";
import assert from "node:assert/strict";
import { resolveSeparatorBoundaries } from "../src/services/epub/separator-boundaries.js";
import { calculateEpubDivision } from "../src/services/epub/divide.js";
import { createBook } from "../src/data/models/book.js";
import { createSection } from "../src/data/models/section.js";

const spine = [
  { path: "OPS/text/one.xhtml", mediaType: "application/xhtml+xml" },
  { path: "OPS/text/two.xhtml", mediaType: "application/xhtml+xml" },
];
const section = (offset, spineIndex, fragment, ignored = false) => ({
  ignored, epubOffset: { characterOffset: offset, spineIndex, ...(fragment ? { fragment } : {}) },
});
const book = (sections) => ({ source: "epub", characterCount: 1000, sections });
const day = (number, first, last, offset) => ({
  day: number, groupStartDay: first, groupEndDay: last, startCharacterOffset: offset,
});

test("maps grouped days to visible fragment boundaries without inventing internal dividers", () => {
  const input = book([section(0, 0, "part"), section(0, 0, "first"),
    section(300, 0, "ignored", true), section(300, 0, "second"), section(700, 1, "third")]);
  const days = [day(1, 1, 2, 0), day(2, 1, 2, 0), day(3, 3, 3, 300), day(4, 4, 4, 700)];
  assert.deepEqual(resolveSeparatorBoundaries(input, days, spine), [
    { firstDay: 1, lastDay: 2, characterOffset: 0, spineIndex: 0, path: spine[0].path, fragment: "part" },
    { firstDay: 3, lastDay: 3, characterOffset: 300, spineIndex: 0, path: spine[0].path, fragment: "second" },
    { firstDay: 4, lastDay: 4, characterOffset: 700, spineIndex: 1, path: spine[1].path, fragment: "third" },
  ]);
});

test("uses the first spine item for a synthetic zero boundary before any heading", () => {
  assert.deepEqual(resolveSeparatorBoundaries(book([section(500, 1, "later")]),
    [day(1, 1, 1, 0)], spine), [
    { firstDay: 1, lastDay: 1, characterOffset: 0, spineIndex: 0, path: spine[0].path, fragment: null },
  ]);
  const nonText = [{ path: "cover.svg", mediaType: "image/svg+xml" }, ...spine];
  assert.equal(resolveSeparatorBoundaries(book([]), [day(1, 1, 1, 0)], nonText)[0].spineIndex, 1);
});

test("rejects missing, invalid, and out-of-order locations rather than guessing", () => {
  assert.throws(() => resolveSeparatorBoundaries(book([]), [day(1, 1, 1, 12)], spine), /No section/);
  assert.throws(() => resolveSeparatorBoundaries(book([section(10, 4, "bad")]),
    [day(1, 1, 1, 10)], spine), /spine location/);
  assert.throws(() => resolveSeparatorBoundaries(book([section(10, 0, "a"), section(20, 0, "b")]),
    [day(1, 1, 1, 20), day(2, 2, 2, 10)], spine), /reading order/);
  assert.throws(() => resolveSeparatorBoundaries(book([]), [day(2, 1, 2, 0)], spine), /division groups/);
});

test("resolves real calculated boundaries for multiple chapters in a single spine item", () => {
  const input = createBook({
    source: "epub", title: "Test", dayCount: 2, characterCount: 1000,
    sections: [0, 500].map((characterOffset, index) => createSection({
      title: `Chapter ${index + 1}`, epubOffset: { spineIndex: 0, fragment: `chapter-${index}`, characterOffset },
    })),
  });
  const result = resolveSeparatorBoundaries(input, calculateEpubDivision(input), spine);
  assert.deepEqual(result.map((boundary) => boundary.fragment), ["chapter-0", "chapter-1"]);
  assert.deepEqual(result.map((boundary) => boundary.path), [spine[0].path, spine[0].path]);
});
