function visible(element) {
  if (!element) return false;
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== "hidden";
}

function assertGap(first, second, minimum, label) {
  if (!visible(first) || !visible(second)) return;
  const a = first.getBoundingClientRect();
  const b = second.getBoundingClientRect();
  const horizontal = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
  const vertical = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom));
  if (horizontal < minimum && vertical < minimum) {
    throw new Error(`${label}: insufficient spacing (${horizontal}px, ${vertical}px)`);
  }
}

export function assertLayoutSpacing() {
  if (document.documentElement.scrollWidth > window.innerWidth) {
    throw new Error("Page overflows horizontally");
  }
  const controls = [...document.querySelectorAll("a.button, button.button, .divider-gallery button")]
    .filter(visible);
  for (let i = 0; i < controls.length; i += 1) {
    for (let j = i + 1; j < controls.length; j += 1) {
      assertGap(controls[i], controls[j], 7.5, "Controls");
    }
  }
  assertGap(document.querySelector("[data-preview-design]"),
    document.querySelector(".brutal-card > .action-row"), 12, "Preview navigation");
  assertGap(document.querySelector("[data-design-input]"),
    document.querySelector(".brutal-card > .action-row"), 12, "Design fallback navigation");
  assertGap(document.querySelector(".epub-section-list"),
    document.querySelector("[data-epub-page-note]"), 12, "EPUB section note");
  assertGap(document.querySelector("[data-epub-form]"),
    document.querySelector("[data-epub-error]"), 12, "EPUB form error");
  assertGap(document.querySelector("[data-epub-form]"),
    document.querySelector("[data-epub-status]"), 12, "EPUB form status");
  for (const button of document.querySelectorAll(".divider-gallery button")) {
    assertGap(button.querySelector("img"), button.querySelector("span"), 7.5, "Gallery caption");
  }
  const statuses = [...document.querySelectorAll("[data-preview-results] > .status-message")].filter(visible);
  for (let i = 1; i < statuses.length; i += 1) {
    assertGap(statuses[i - 1], statuses[i], 10, "Preview status messages");
  }
  return "Layout spacing passed";
}
