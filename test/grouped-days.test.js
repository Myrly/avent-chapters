import test from "node:test";
import assert from "node:assert/strict";
import { renderGroupedDays, formatSpan } from "../public/scripts/grouped-days.js";
import { divisionGoalMessages } from "../public/scripts/i18n-division-goal-messages.js";

test("renders one taller entry for the entire multi-day chapter in both languages", () => {
  const previous = globalThis.document;
  globalThis.document = {
    createElement() {
      return { style: {}, classList: { add(name) { this.name = name; } } };
    },
  };
  try {
    for (const locale of ["fr", "en"]) {
      const list = { items: [], replaceChildren() { this.items = []; }, append(item) { this.items.push(item); } };
      const days = [2, 3, 4].map((day) => ({
        day, groupStartDay: 2, groupEndDay: 4, startPage: 21, endPage: 80,
        sectionTitles: ["Chapter 3"],
      }));
      renderGroupedDays(list, days, (day) =>
        formatSpan(day, divisionGoalMessages[locale], "preview.span_manual", ""));
      assert.equal(list.items.length, 1);
      assert.equal(list.items[0].style.minHeight, "9rem");
      assert.match(list.items[0].textContent, /2–4.*21–80.*Chapter 3/);
      assert.equal(list.items[0].classList.name, "division-span");
    }
  } finally {
    globalThis.document = previous;
  }
});
