export function initializeColorControl(root, initialColor, onChange) {
  const input = root.querySelector("[data-divider-color]");
  const reset = root.querySelector("[data-color-reset]");
  const error = root.querySelector("[data-color-error]");
  let override = initialColor;
  input.value = override || "#000000";
  input.addEventListener("input", () => {
    override = input.value;
    error.hidden = true;
    onChange();
  });
  reset.addEventListener("click", () => {
    override = null;
    onChange();
  });
  return {
    override: () => override,
    showAutomatic(color) {
      if (!override) input.value = color;
    },
    showError(failed) { error.hidden = !failed; },
  };
}
