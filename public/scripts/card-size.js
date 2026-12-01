import { printLayout } from "./print-layout.js";

// Invalid or incomplete book dimensions fall back to A6 so the preview stays usable.
export function cardShape(form) {
  const { size, width, height, scale } = form.elements;
  if (size.value === "a5" || size.value === "a6") {
    const layout = printLayout(size.value);
    return { ratio: layout.width / layout.height, fallback: false };
  }
  const layout = printLayout(size.value, width.value, height.value, scale.value);
  const used = layout || printLayout("a6");
  return { ratio: used.width / used.height, fallback: !layout };
}
