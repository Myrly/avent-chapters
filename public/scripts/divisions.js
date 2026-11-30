import { messages } from "./i18n-messages.js";
import { createSavedCard } from "./saved-card.js";
import { savedStore } from "./saved-storage.js";
import { savedWarning } from "./saved-status.js";
import { deleteDesignImages } from "./divider-design-storage.js";
import { createEpubSourceStore } from "./domain/services/storage/epub-source-store.js";
import { removeSavedDivision } from "./saved-remove.js";

const list = document.querySelector("[data-saved-list]");
const warning = document.querySelector("[data-saved-warning]");
const notice = document.querySelector("[data-saved-notice]");
let result = savedStore.clean();
let noticeKey = "";
let busy = false;
render();

list.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-saved-action]");
  if (!button || button.dataset.savedAction !== "delete" || busy) return;
  const record = result.records.find((item) => item.id === button.dataset.savedId);
  if (!record) return;
  const text = dictionary();
  if (!window.confirm(text["saved.confirm"].replace("{title}", record.book.title))) return;
  busy = true;
  list.inert = true;
  try {
    const removed = await removeSavedDivision(record, {
      store: savedStore, sources: createEpubSourceStore(), deleteImages: deleteDesignImages,
    });
    result = removed.result;
    noticeKey = removed.notice;
  } catch (error) {
    console.error("Unable to change the saved plan:", error);
    result = savedStore.read();
    noticeKey = "saved.action_failed";
  } finally {
    busy = false;
    list.inert = false;
    render();
  }
});
document.querySelector("[data-language-selector]")?.addEventListener("change", render);

function render() {
  const text = dictionary();
  const locale = document.documentElement.lang;
  list.replaceChildren(...result.records.map((record) => createSavedCard(record, text, locale)));
  document.querySelector("[data-saved-empty]").hidden = result.records.length > 0 || result.blocked;
  const warningKey = savedWarning(result);
  warning.hidden = !warningKey;
  warning.textContent = warningKey ? text[warningKey] : "";
  notice.hidden = !noticeKey;
  notice.textContent = noticeKey ? text[noticeKey] : "";
}

function dictionary() {
  return messages[document.documentElement.lang] || messages.fr;
}

