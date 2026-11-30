const A4_WIDTH = 210;
const A4_HEIGHT = 297;

export function printLayout(size, width, height, scale) {
  if (size === "a5") [width, height] = [148, 210];
  else if (size === "a6") [width, height] = [105, 148];
  else if (size === "book") {
    width = Number(width);
    height = Number(height);
    scale = Number(scale);
    if (![1, 0.9].includes(scale) || !fitsA4(width, height)) return null;
    width *= scale;
    height *= scale;
  } else return null;
  if (!fitsA4(width, height)) return null;
  const normal = tiles(width, height);
  const rotated = tiles(height, width);
  const rotate = rotated.count > normal.count;
  return { width, height, rotate, ...(rotate ? rotated : normal) };
}

function fitsA4(width, height) {
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0 &&
    (width <= A4_WIDTH && height <= A4_HEIGHT || width <= A4_HEIGHT && height <= A4_WIDTH);
}

function tiles(width, height) {
  const columns = Math.floor(A4_WIDTH / width);
  const rows = Math.floor(A4_HEIGHT / height);
  return { columns, rows, count: columns * rows, slotWidth: width, slotHeight: height };
}
