export function serializeDesign(items, transparency, color = null) {
  return {
    version: 2,
    transparency: Number(transparency),
    color,
    selections: items.map((item) => item.preset
      ? { type: "preset", id: item.preset }
      : { type: "custom", id: item.id, name: item.name }),
  };
}
