export function isValidDesign(design) {
  return (design?.version === 1 || design?.version === 2 &&
    (design.color === null || typeof design.color === "string" && /^#[0-9a-f]{6}$/i.test(design.color))) &&
    Number.isInteger(design.transparency) &&
    design.transparency >= 0 && design.transparency <= 100 &&
    Array.isArray(design.selections) && design.selections.every((item) =>
      item?.type === "preset" && typeof item.id === "string" && /^[^/\\]+\.png$/i.test(item.id) ||
      item?.type === "custom" && typeof item.id === "string" &&
        /^custom-[a-zA-Z0-9-]{1,80}$/.test(item.id) && typeof item.name === "string");
}
