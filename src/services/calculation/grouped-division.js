import { createCostHull } from "./cost-hull.js";

export class InsufficientReadingUnitsError extends RangeError {
  constructor() {
    super("The number of days exceeds the readable units");
  }
}

export function groupSections(boundaries, total, dayCount) {
  if (dayCount > total) throw new InsufficientReadingUnitsError();
  const count = boundaries.length;
  if (count === 1) return [{ start: 0, end: 1, firstDay: 1, lastDay: dayCount }];
  const positions = [...boundaries, total];
  const ideal = total / dayCount;
  const costs = [new Float64Array(count + 1).fill(Infinity)];
  const choices = [null];
  costs[0][0] = 0;

  for (let day = 1; day <= dayCount; day += 1) {
    const current = new Float64Array(count + 1).fill(Infinity);
    const previousIndex = new Int32Array(count + 1);
    const duration = new Int32Array(count + 1);
    const hull = createCostHull();
    for (let end = 1; end <= count; end += 1) {
      const start = end - 1;
      if (Number.isFinite(costs[day - 1][start])) {
        hull.add(positions[start], costs[day - 1][start], start);
      }
      const x = positions[end] - ideal;
      const line = hull.best(x);
      if (line) {
        current[end] = line.cost + (x - line.position) ** 2;
        previousIndex[end] = line.index;
        duration[end] = 1;
      }
      const length = positions[end] - positions[start];
      for (let span = 2; span <= Math.min(day, length); span += 1) {
        const prior = costs[day - span][start];
        const cost = prior + span * (length / span - ideal) ** 2;
        if (cost < current[end]) {
          current[end] = cost;
          previousIndex[end] = start;
          duration[end] = span;
        }
      }
    }
    costs.push(current);
    choices.push({ previousIndex, duration });
  }

  const groups = [];
  for (let day = dayCount, end = count; day > 0;) {
    const { previousIndex, duration } = choices[day];
    const span = duration[end];
    if (!span) throw new RangeError("Unable to divide the reading plan");
    const start = previousIndex[end];
    groups.push({ start, end, firstDay: day - span + 1, lastDay: day });
    end = start;
    day -= span;
  }
  return groups.reverse();
}
