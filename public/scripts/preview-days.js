import { formatSpan, sectionNames } from "./grouped-days.js";

export function renderDayList(days, book, text, isEpub, onOpen) {
  const list = document.querySelector("[data-preview-days]");
  list.replaceChildren();
  for (const day of days) {
    if (day.day !== day.groupStartDay) continue;
    const duration = day.groupEndDay - day.groupStartDay + 1;
    const group = days.slice(day.groupStartDay - 1, day.groupEndDay);
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preview-day-button";
    const summary = formatDaySummary(day, book, text, isEpub);
    if (duration > 1) {
      item.classList.add("division-span");
      item.style.minHeight = `${duration * 3}rem`;
    }
    const adjusted = group.some((entry) => entry.adjusted);
    const full = document.createElement("span");
    full.className = "preview-day-full";
    full.textContent = `${summary} — ${text[adjusted ? "preview.adjusted" : "preview.not_adjusted"]}`;
    const compact = document.createElement("span");
    compact.className = "preview-day-compact";
    compact.textContent = formatCompactDay(day, text, isEpub);
    button.append(full, compact);
    button.addEventListener("click", () => onOpen(group, summary));
    item.append(button);
    list.append(item);
  }
}

export function formatCompactDay(day, text, isEpub) {
  const grouped = day.groupEndDay > day.groupStartDay;
  const label = text[grouped ? "preview.compact_days" : "preview.compact_day"]
    .replace("{first}", String(day.groupStartDay))
    .replace("{last}", String(day.groupEndDay));
  if (!isEpub) return `${label} — ${text["preview.compact_page"].replace("{page}", String(day.startPage))}`;
  const titles = day.sectionTitles?.length ? day.sectionTitles :
    [day.sectionTitle || text["preview.generic_section"]];
  const first = titles[0];
  const last = titles.at(-1);
  return `${label} — ${first === last ? first : `${first} – ${last}`}`;
}

export function formatDaySummary(day, book, text, isEpub) {
  const duration = day.groupEndDay - day.groupStartDay + 1;
  let summary;
  if (duration > 1) {
    const key = isEpub ? day.startPage === null ? "preview.span_epub_text"
      : day.startPageIsExact ? "preview.span_epub_exact" : "preview.span_epub_estimated"
      : "preview.span_manual";
    summary = formatSpan(day, text, key, text["preview.generic_section"]);
  } else {
    summary = isEpub ? formatEpubDay(day, text) : formatManualDay(day, book, text);
  }
  if (isEpub && day.endPage !== null) {
    summary += ` — ${text["preview.end_estimated"].replace("{end}", String(day.endPage))}`;
  }
  return summary;
}

function formatEpubDay(day, text) {
  const key = day.startPage === null
    ? "preview.epub_day_text"
    : day.startPageIsExact
      ? "preview.epub_day_exact"
      : "preview.epub_day_estimated";
  return text[key]
    .replace("{day}", String(day.day))
    .replace("{page}", String(day.startPage ?? ""))
    .replace("{section}", sectionNames(day, text["preview.generic_section"]));
}

function formatManualDay(day, book, text) {
  const sectionFallback = day.startPage === (book.storyStartPage || 1)
    ? text["preview.story_start"]
    : text["preview.generic_section"];
  return text["preview.day"]
    .replace("{day}", String(day.day))
    .replace("{start}", String(day.startPage))
    .replace("{end}", String(day.endPage))
    .replace("{section}", sectionNames(day, sectionFallback));
}
