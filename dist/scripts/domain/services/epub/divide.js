import { createDivisionDay } from "../../data/models/division.js";
import { groupSections } from "../calculation/grouped-division.js";
import { mapCharacterToPage, pageOverrideError } from "./page-map.js";
import {
  compressOffset, ignoredRanges, sectionsWithReadingOffsets, expandOffset,
} from "./character-offsets.js";

export function calculateEpubDivision(book) {
  const sections = sectionsWithReadingOffsets(book.sections, book.characterCount);
  const ranges = ignoredRanges(sections, book.characterCount);
  const visible = sections.filter((section) => !section.ignored).map((section) => ({
    ...section, readingOffset: compressOffset(section.characterOffset, ranges),
  }));
  const total = book.characterCount - ranges.reduce((sum, range) => sum + range.end - range.start, 0);
  validateInputs(book);
  const pageError = pageOverrideError(book);
  if (pageError) throw new RangeError(pageError);
  if (!visible.length || total <= 0) return [];

  const byOffset = new Map();
  for (const section of visible.filter((item) => item.readingOffset < total)) {
    let boundary = byOffset.get(section.readingOffset);
    if (!boundary) {
      boundary = { readingOffset: section.readingOffset, titles: [] };
      byOffset.set(section.readingOffset, boundary);
    }
    if (section.title) boundary.titles.push(section.title);
  }
  if (!byOffset.has(0)) byOffset.set(0, { readingOffset: 0, titles: [] });
  const boundaries = [...byOffset.values()].sort((a, b) => a.readingOffset - b.readingOffset);
  const groups = groupSections(boundaries.map((section) => section.readingOffset), total, book.dayCount);
  const mapped = groups.map((group) => {
    const raw = expandOffset(boundaries[group.start].readingOffset, ranges);
    return { raw, ...mapCharacterToPage(book, raw) };
  });
  return groups.flatMap((group, index) => {
    const first = boundaries[group.start];
    const sectionTitles = boundaries.slice(group.start, group.end).flatMap((section) => section.titles);
    const start = mapped[index];
    const endPage = start.page === null ? null : index === groups.length - 1
      ? book.totalPages : Math.max(start.page, mapped[index + 1].page - 1);
    return Array.from({ length: group.lastDay - group.firstDay + 1 }, (_, offset) => {
      const day = group.firstDay + offset;
      const target = expandOffset(total * (day - 1) / book.dayCount, ranges);
      return {
        ...createDivisionDay({
          day, startPage: start.page, endPage, sectionTitle: first.titles[0] || "",
          targetPage: mapCharacterToPage(book, target).page,
          adjusted: start.raw !== target, epubOffset: { characterOffset: start.raw },
        }),
        sectionTitles, groupStartDay: group.firstDay, groupEndDay: group.lastDay,
        startPageIsExact: start.exact, startCharacterOffset: start.raw, targetCharacterOffset: target,
      };
    });
  });
}

function validateInputs(book) {
  if (!Number.isSafeInteger(book.dayCount) || book.dayCount < 1) {
    throw new RangeError("EPUB day count must be a positive integer");
  }
  if (book.totalPages !== null && (!Number.isSafeInteger(book.totalPages) || book.totalPages < 1)) {
    throw new RangeError("EPUB page count must be a positive integer");
  }
}
