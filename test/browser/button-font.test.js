export function checkButtonFonts() {
  const expected = getComputedStyle(document.documentElement).fontSize;
  const controls = [...document.querySelectorAll("button, .button")].filter((node) =>
    node.getClientRects().length && getComputedStyle(node).visibility === "visible");
  const wrong = controls.filter((node) => getComputedStyle(node).fontSize !== expected)
    .map((node) => `${node.textContent.trim()}: ${getComputedStyle(node).fontSize}`);
  for (const input of document.querySelectorAll('input[type="file"]')) {
    if (input.getClientRects().length && getComputedStyle(input, "::file-selector-button").fontSize !== expected) {
      wrong.push(`file selector: ${getComputedStyle(input, "::file-selector-button").fontSize}`);
    }
  }
  if (wrong.length) throw new Error(`Inconsistent button font sizes: ${wrong.join(", ")}`);
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) {
    throw new Error("Page overflows horizontally");
  }
  return controls.length;
}
