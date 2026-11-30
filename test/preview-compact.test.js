import test from "node:test";
import assert from "node:assert/strict";
import { formatCompactDay } from "../public/scripts/preview-days.js";
import { messages } from "../public/scripts/i18n-messages.js";

test("compact manual summaries show the day or group and starting page only", () => {
  const day = { day: 1, groupStartDay: 1, groupEndDay: 1, startPage: 12, endPage: 28 };
  assert.equal(formatCompactDay(day, messages.fr, false), "Jour 1 — page 12");
  assert.equal(formatCompactDay({ ...day, groupEndDay: 3 }, messages.en, false), "Days 1–3 — page 12");
});

test("compact EPUB summaries show only first and last section titles when different", () => {
  const day = { day: 2, groupStartDay: 2, groupEndDay: 2, sectionTitles: ["One", "Two", "Three"] };
  assert.equal(formatCompactDay(day, messages.en, true), "Day 2 — One – Three");
  assert.equal(formatCompactDay({ ...day, sectionTitles: ["One"] }, messages.fr, true), "Jour 2 — One");
  assert.equal(formatCompactDay({ ...day, sectionTitles: ["One", "Two", "One"] }, messages.en, true),
    "Day 2 — One");
  assert.equal(formatCompactDay({ ...day, sectionTitles: [], sectionTitle: "" }, messages.en, true),
    "Day 2 — Reading section");
});
