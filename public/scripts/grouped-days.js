export function renderGroupedDays(list, days, format) {
  list.replaceChildren();
  for (const day of days) {
    if (day.groupStartDay && day.day !== day.groupStartDay) continue;
    const item = document.createElement("li");
    const duration = (day.groupEndDay ?? day.day) - (day.groupStartDay ?? day.day) + 1;
    if (duration > 1) {
      item.classList.add("division-span");
      item.style.minHeight = `${duration * 3}rem`;
    }
    item.textContent = format(day, duration);
    list.append(item);
  }
}

export function sectionNames(day, fallback) {
  return day.sectionTitles?.join(", ") || day.sectionTitle || fallback;
}

export function formatSpan(day, text, key, fallback) {
  return text[key]
    .replace("{first}", String(day.groupStartDay))
    .replace("{last}", String(day.groupEndDay))
    .replace("{start}", String(day.startPage ?? ""))
    .replace("{end}", String(day.endPage ?? ""))
    .replace("{section}", sectionNames(day, fallback));
}
