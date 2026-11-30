export function resolveSeparatorBoundaries(book, days, spine) {
  if (book?.source !== "epub" || !Number.isSafeInteger(book.characterCount) || book.characterCount < 1 ||
      !Array.isArray(book.sections) ||
      !Array.isArray(days) || !Array.isArray(spine) || !spine.length) {
    throw new RangeError("An EPUB book, division, and spine are required.");
  }
  validateGroups(days);
  const boundaries = [];
  for (const day of days) {
    if (day.day !== day.groupStartDay) continue;
    const offset = day.startCharacterOffset;
    if (!Number.isSafeInteger(offset) || offset < 0 ||
        offset > book.characterCount || !Number.isSafeInteger(day.groupEndDay) ||
        day.groupEndDay < day.day) {
      throw new RangeError("Invalid EPUB separator boundary.");
    }
    const section = book.sections.find((item) =>
      !item.ignored && item.epubOffset?.characterOffset === offset);
    if (!section && offset !== 0) throw new RangeError("No section matches the separator boundary.");
    const location = section?.epubOffset || {
      spineIndex: spine.findIndex((item) => ["application/xhtml+xml", "text/html"].includes(item.mediaType)),
    };
    const item = spine[location.spineIndex];
    if (!Number.isSafeInteger(location.spineIndex) || !item ||
        !["application/xhtml+xml", "text/html"].includes(item.mediaType) || !item.path ||
        location.fragment !== undefined && typeof location.fragment !== "string") {
      throw new RangeError("The separator has an invalid EPUB spine location.");
    }

    if (boundaries.length && offset <= boundaries.at(-1).characterOffset) {
      throw new RangeError("EPUB separator boundaries must be in reading order.");
    }
    boundaries.push({
      firstDay: day.day,
      lastDay: day.groupEndDay,
      characterOffset: offset,
      spineIndex: location.spineIndex,
      path: item.path,
      fragment: location.fragment || null,
    });
  }
  if (!boundaries.length) throw new RangeError("The EPUB division has no separator boundaries.");
  return boundaries;
}

function validateGroups(days) {
  let next = 1;
  while (next <= days.length) {
    const first = days[next - 1];
    if (first?.day !== next || first.groupStartDay !== next ||
        !Number.isSafeInteger(first.groupEndDay) || first.groupEndDay < next ||
        first.groupEndDay > days.length) throw new RangeError("Invalid EPUB division groups.");
    for (let number = next; number <= first.groupEndDay; number += 1) {
      const current = days[number - 1];
      if (current?.day !== number || current.groupStartDay !== next ||
          current.groupEndDay !== first.groupEndDay ||
          current.startCharacterOffset !== first.startCharacterOffset) {
        throw new RangeError("Invalid EPUB division groups.");
      }
    }
    next = first.groupEndDay + 1;
  }
}
