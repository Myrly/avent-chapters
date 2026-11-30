import { createDivisionDay } from "../../data/models/division.js";
import { normalizeSections } from "./normalize.js";
import { buildEvenTargets } from "./targets.js";
import { groupSections } from "./grouped-division.js";

export function calculateDivision(book) {
  const storyStartPage = validateBook(book);
  const sections = normalizeSections(book.sections)
    .filter((section) => section.startPage >= storyStartPage && section.startPage <= book.totalPages);
  if (!sections.some((section) => section.startPage === storyStartPage)) {
    sections.unshift({ id: "story-start", title: "", kind: "story-start", startPage: storyStartPage });
  }
  const total = book.totalPages - storyStartPage + 1;
  const groups = groupSections(sections.map((section) => section.startPage - storyStartPage), total, book.dayCount);
  const targets = buildEvenTargets(book.totalPages, book.dayCount, storyStartPage);
  return groups.flatMap((group) => {
    const first = sections[group.start];
    const startPage = first.startPage;
    const endPage = group.end === sections.length ? book.totalPages : sections[group.end].startPage - 1;
    const sectionTitles = sections.slice(group.start, group.end).map((section) => section.title).filter(Boolean);
    return Array.from({ length: group.lastDay - group.firstDay + 1 }, (_, index) => {
      const day = group.firstDay + index;
      return {
        ...createDivisionDay({
          day, startPage, endPage, sectionTitle: first.title, targetPage: targets[day - 1],
          adjusted: startPage !== targets[day - 1], epubOffset: first.epubOffset,
        }),
        sectionTitles,
        groupStartDay: group.firstDay,
        groupEndDay: group.lastDay,
      };
    });
  });
}

function validateBook(book) {
  if (!book || !Number.isSafeInteger(book.totalPages) || book.totalPages < 1) {
    throw new RangeError("Book totalPages must be a positive integer");
  }
  if (!Number.isSafeInteger(book.dayCount) || book.dayCount < 1) {
    throw new RangeError("Book dayCount must be a positive integer");
  }
  const storyStartPage = book.storyStartPage ?? 1;
  if (!Number.isSafeInteger(storyStartPage) || storyStartPage < 1 || storyStartPage > book.totalPages) {
    throw new RangeError("Book storyStartPage must be within the story page range");
  }
  return storyStartPage;
}
