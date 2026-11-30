export function createCostHull() {
  // Increasing positions and query targets permit a monotonic lower envelope of squared costs.
  const lines = [];
  let first = 0;
  const value = (line, x) => line.cost + (x - line.position) ** 2;
  const intersection = (a, b) => (a.position + b.position) / 2 +
    (b.cost - a.cost) / (2 * (b.position - a.position));
  return {
    add(position, cost, index) {
      const line = { position, cost, index };
      while (lines.length - first >= 2 &&
        intersection(lines.at(-2), line) <= intersection(lines.at(-2), lines.at(-1))) {
        lines.pop();
      }
      lines.push(line);
    },
    best(x) {
      while (lines.length - first >= 2 && value(lines[first + 1], x) <= value(lines[first], x)) {
        first += 1;
      }
      return lines[first] || null;
    },
  };
}
