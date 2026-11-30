import { messages } from "./i18n-messages.js";
import { autosavePreview } from "./preview-saved.js";
import { renderPreview } from "./preview-render.js";
import { initializeDivisionDialog } from "./preview-details.js";
import { initializePreviewEdit } from "./preview-edit.js";
import { divideBook, loadPlanSource } from "./plan-source.js";

if (document.querySelector("[data-preview-summary]")) loadPreview();

function loadPreview() {
  const plan = loadPlanSource();
  if (plan.error) return showError(plan.error, plan.source);
  showPayload(plan.payload, plan.status, plan.savedDetail, plan.key, plan.alreadySaved);
}

function showPayload(payload, status, savedDetail = false, key, alreadySaved = false) {
  const division = divideBook(payload.book);
  if (division.error) return showError(division.error, division.source);
  if (!savedDetail && !alreadySaved) status = autosavePreview(payload, key);
  document.querySelector("[data-preview-back]").hidden = savedDetail;
  const statusNode = document.querySelector("[data-saved-status]");
  statusNode.hidden = !status;
  if (status) {
    statusNode.dataset.i18n = status;
    statusNode.textContent = currentMessages()[status];
  }
  const state = { payload, days: division.days, dirty: false };
  const render = () => {
    renderPreview(state.payload, state.days, currentMessages());
    updateDesignLink(state);
  };
  initializeDivisionDialog();
  initializePreviewEdit(state, key, currentMessages, render);
  render();
  document.querySelector("[data-language-selector]")?.addEventListener("change", render);
}

function updateDesignLink(state) {
  const link = document.querySelector("[data-preview-design]");
  link.href = state.payload.savedId
    ? `/design.html?id=${encodeURIComponent(state.payload.savedId)}` : "/design.html";
  link.hidden = state.dirty;
  document.querySelector("[data-preview-design-note]").hidden = !state.dirty;
}

function showError(key, source) {
  const error = document.querySelector("[data-preview-error]");
  error.dataset.i18n = key;
  error.textContent = currentMessages()[key];
  error.hidden = false;
  const back = document.querySelector("[data-preview-back]");
  back.hidden = false;
  back.href = source === "epub" ? "/epub.html" : "/manual.html";
  back.dataset.i18n = source === "epub" ? "preview.back_epub" : "preview.back";
  back.textContent = currentMessages()[back.dataset.i18n];
}

function currentMessages() {
  return messages[document.documentElement.lang] || messages.fr;
}
