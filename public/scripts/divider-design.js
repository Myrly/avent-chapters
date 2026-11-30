import { decodeImage, isPngFile } from "./divider-image.js";
import { loadDividerGallery } from "./divider-gallery.js";
import { createSelection } from "./divider-selection.js";
import { renderSelectedList } from "./divider-selected.js";
import { serializeDesign } from "./divider-design-serialize.js";
import { initializeColorControl } from "./divider-color-control.js";
import { createCustomId, restoreDesign, saveDesign as persistDesign } from "./divider-design-storage.js";

export async function initializeDividerDesign(getText, onChange, savedDesign, divisionId) {
  const root = document.querySelector("[data-divider-design]");
  const gallery = root.querySelector("[data-divider-gallery]");
  const upload = root.querySelector("[data-divider-upload]");
  const error = root.querySelector("[data-divider-error]");
  const list = root.querySelector("[data-divider-selected]");
  const emptyNode = root.querySelector("[data-divider-selected-empty]");
  const slider = root.querySelector("[data-divider-transparency]");
  const percentage = root.querySelector("[data-divider-percentage]");
  const saveButton = root.querySelector("[data-design-save]");
  const status = root.querySelector("[data-design-status]");
  const selection = createSelection(), pending = new Set();
  const color = initializeColorControl(root, savedDesign?.version === 2 ? savedDesign.color : null, onChange);

  function render() {
    for (const button of gallery.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(selection.has(`preset:${button.dataset.designName}`)));
    }
    renderSelectedList(list, emptyNode, selection.list(), getText(), remove);
    if (!status.hidden) status.textContent = getText()[status.dataset.i18n];
  }
  function showError(key) {
    error.dataset.i18n = key;
    error.textContent = getText()[key];
    error.hidden = false;
  }
  function remove(id) {
    const item = selection.remove(id);
    if (item && !item.preset) URL.revokeObjectURL(item.url);
    render();
    onChange();
  }
  async function add(item) {
    try {
      await decodeImage(item.url);
    } catch (failure) {
      console.warn("Unable to decode divider artwork:", failure);
      if (!item.preset) URL.revokeObjectURL(item.url);
      showError(item.preset ? "design.invalid_preset" : "design.invalid_upload");
      return;
    }
    selection.add(item);
    render();
    onChange();
  }
  async function togglePreset(name, url) {
    const id = `preset:${name}`;
    error.hidden = true;
    if (selection.has(id)) return remove(id);
    if (pending.has(id)) return;
    pending.add(id);
    try {
      await add({ id, name, url, preset: name });
    } finally {
      pending.delete(id);
    }
  }
  async function addUpload(file) {
    try {
      if (!await isPngFile(file)) return showError("design.invalid_upload");
      await add({ id: createCustomId(), name: file.name,
        url: URL.createObjectURL(file), preset: null });
    } catch (failure) {
      console.warn("Unable to read divider artwork:", failure);
      showError("design.invalid_upload");
    }
  }

  loadDividerGallery(gallery, root.querySelector("[data-divider-gallery-status]"), getText, togglePreset);
  upload.addEventListener("change", async () => {
    const files = Array.from(upload.files);
    upload.value = "";
    error.hidden = true;
    for (const file of files) await addUpload(file);
  });
  slider.addEventListener("input", () => {
    percentage.textContent = `${slider.value} %`;
    onChange();
  });
  saveButton.addEventListener("click", async () => {
    saveButton.disabled = true;
    status.hidden = true;
    try {
      const saved = await persistDesign(divisionId,
        serializeDesign(selection.list(), slider.value, color.override()), selection.list());
      status.dataset.i18n = saved.cleanupWarning ? "design.saved_cleanup_warning" : "design.saved";
    } catch (failure) {
      console.error("Unable to persist divider design:", failure);
      status.dataset.i18n = "design.save_failed";
    }
    status.textContent = getText()[status.dataset.i18n];
    status.hidden = false;
    saveButton.disabled = false;
  });
  document.querySelector("[data-language-selector]")?.addEventListener("change", render);
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    for (const item of selection.list()) if (!item.preset) URL.revokeObjectURL(item.url);
  });
  render();
  const restored = await restoreDesign(savedDesign, divisionId, selection, showError);
  slider.value = String(restored.transparency);
  percentage.textContent = `${slider.value} %`;
  render();
  onChange();
  return {
    selection,
    color,
    opacity: () => 1 - Number(slider.value) / 100,
    serialize: () => serializeDesign(selection.list(), slider.value, color.override()),
  };
}
