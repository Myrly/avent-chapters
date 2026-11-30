import test from "node:test";
import assert from "node:assert/strict";
import { createBook } from "../src/data/models/book.js";
import { createSection } from "../src/data/models/section.js";
import { calculateDivision } from "../src/services/calculation/division.js";

test("sparse sections span days without introducing chapter-internal boundaries", () => {
  const sectionPages = [1, 30, 60, 90];
  const days = calculateDivision(createBook({
    totalPages: 100,
    dayCount: 10,
    sections: sectionPages.map((startPage, index) =>
      createSection({ startPage, title: `Chapter ${index + 1}` }),
    ),
  }));
  const starts = days.map((day) => day.startPage);

  assert.deepEqual(starts, [1, 1, 1, 30, 30, 30, 60, 60, 60, 90]);
  assert.equal(days[1].sectionTitle, "Chapter 1");
  assert.equal(days[1].endPage, 29);
  assert.equal(days[1].groupStartDay, 1);
  assert.equal(days[1].groupEndDay, 3);
  assert.equal(days.at(-1).endPage, 100);
});

test("section counts at or above the former sparse threshold still keep chapter boundaries", () => {
  const sectionPages = [1, 10, 20, 30, 40, 50, 60];
  const days = calculateDivision(createBook({
    totalPages: 100,
    dayCount: 10,
    sections: sectionPages.map((startPage) => createSection({ startPage })),
  }));

  assert.ok(days.every((day) => sectionPages.includes(day.startPage)));
});
