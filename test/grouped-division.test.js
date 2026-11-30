import test from "node:test";
import assert from "node:assert/strict";
import { createBook } from "../src/data/models/book.js";
import { calculateDivision } from "../src/services/calculation/division.js";
import { groupSections } from "../src/services/calculation/grouped-division.js";
import { parseManualBook } from "../src/services/manual-input.js";

test("combines short chapters and assigns a long chapter to several whole days", () => {
  const days = calculateDivision(createBook({
    totalPages: 80, dayCount: 4,
    sections: [1, 11, 21].map((startPage, index) => ({ startPage, title: `Chapter ${index + 1}` })),
  }));
  assert.deepEqual(days.map(({ startPage, endPage, groupStartDay, groupEndDay }) =>
    [startPage, endPage, groupStartDay, groupEndDay]), [
    [1, 20, 1, 1], [21, 80, 2, 4], [21, 80, 2, 4], [21, 80, 2, 4],
  ]);
  assert.deepEqual(days[0].sectionTitles, ["Chapter 1", "Chapter 2"]);
  assert.deepEqual(days[1].sectionTitles, ["Chapter 3"]);
});

test("finds the global minimum squared deviation, not merely nearest targets", () => {
  const boundaries = [0, 3, 7, 9, 20];
  const total = 31, count = 4;
  const groups = groupSections(boundaries, total, count);
  const positions = [...boundaries, total];
  const score = groups.reduce((sum, group) => {
    const duration = group.lastDay - group.firstDay + 1;
    return sum + duration * ((positions[group.end] - positions[group.start]) / duration - total / count) ** 2;
  }, 0);
  assert.equal(score, exhaustiveScore(positions, count, 0, count, total / count));
});

function exhaustiveScore(positions, days, start, remaining, ideal) {
  if (!remaining) return start === positions.length - 1 ? 0 : Infinity;
  let best = Infinity;
  for (let end = start + 1; end < positions.length; end += 1) {
    const length = positions[end] - positions[start];
    best = Math.min(best, (length - ideal) ** 2 +
      exhaustiveScore(positions, days, end, remaining - 1, ideal));
    if (end === start + 1) {
      for (let span = 2; span <= Math.min(remaining, length); span += 1) {
        best = Math.min(best, span * (length / span - ideal) ** 2 +
          exhaustiveScore(positions, days, end, remaining - span, ideal));
      }
    }
  }
  return best;
}

test("rejects more days than the inclusive story-page range", () => {
  const result = parseManualBook({
    title: "Short", totalPages: "10", dayCount: "3",
    storyStartsAtFirstSection: true, sections: [{ page: "9", title: "Last chapter" }],
  });
  assert.equal(result.book, null);
  assert.equal(result.issues[0].code, "tooManyDays");
});

test("handles a large chapter list without splitting or losing coverage", () => {
  const sections = Array.from({ length: 2000 }, (_, index) => ({
    startPage: index * 2 + 1, title: `Chapter ${index + 1}`,
  }));
  const days = calculateDivision(createBook({ totalPages: 4000, dayCount: 24, sections }));
  assert.equal(days.length, 24);
  assert.equal(days[0].startPage, 1);
  assert.equal(days.at(-1).endPage, 4000);
  assert.ok(days.every((day) => day.startPage % 2 === 1));
});
