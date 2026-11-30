import test from "node:test";
import assert from "node:assert/strict";
import { openDivisionDetails } from "../public/scripts/preview-details.js";
import { messages } from "../public/scripts/i18n-messages.js";
import { calculateEpubDivision } from "../src/services/epub/divide.js";
import { createBook } from "../src/data/models/book.js";
import { createSection } from "../src/data/models/section.js";

test("EPUB details show character targets without inventing internal page boundaries", () => {
  const book = createBook({
    source: "epub", characterCount: 1000, dayCount: 4,
    sections: [0, 100, 200].map((characterOffset, index) => createSection({
      title: `Chapter ${index + 1}`, startPage: null,
      epubOffset: { spineIndex: 0, characterOffset },
    })),
  });
  const group = calculateEpubDivision(book).slice(1);
  const nodes = Object.fromEntries([
    "[data-preview-dialog]", "[data-preview-detail-summary]", "[data-preview-detail-actual]",
    "[data-preview-detail-note]", "[data-preview-detail-targets]", "[data-preview-dialog-close]",
  ].map((key) => [key, {}]));
  nodes["[data-preview-dialog]"].showModal = () => { nodes.open = true; };
  nodes["[data-preview-dialog-close]"].focus = () => { nodes.focused = true; };
  nodes["[data-preview-detail-targets]"].replaceChildren = (...items) => { nodes.items = items; };
  const previous = globalThis.document;
  globalThis.document = {
    documentElement: { lang: "en" },
    createElement: () => ({}), querySelector: (key) => nodes[key],
  };
  try {
    openDivisionDetails(group, "Days 2–4", book, messages.en);
    assert.equal(nodes.open, true);
    assert.equal(nodes.focused, true);
    assert.match(nodes["[data-preview-detail-actual]"].textContent, /character 200/);
    assert.deepEqual(nodes.items.map((item) => item.textContent), [
      "Day 2: target character 250", "Day 3: target character 500", "Day 4: target character 750",
    ]);
    assert.equal(nodes["[data-preview-detail-note]"].hidden, false);
  } finally {
    globalThis.document = previous;
  }
});
