export function cardGroups(days) {
  return days.filter((day) => day.day === day.groupStartDay)
    .map((day) => ({ first: day.groupStartDay, last: day.groupEndDay }));
}

export function groupNumber(group) {
  return group.first === group.last ? String(group.first) : `${group.first}–${group.last}`;
}

export function groupLabel(group, text) {
  return text[group.first === group.last ? "design.day" : "design.days"]
    .replace("{first}", String(group.first))
    .replace("{last}", String(group.last));
}
