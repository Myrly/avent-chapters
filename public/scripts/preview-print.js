import { printLayout } from "./print-layout.js";
import { formatDaySummary } from "./preview-days.js";

export function initializePrint(getState, getText) {
  const form = document.querySelector("[data-preview-print]");
  const fields = document.querySelector("[data-book-size]");
  const error = document.querySelector("[data-preview-print-error]");
  const output = document.querySelector("[data-print-output]");
  document.body.append(output);
  window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing-cards");
    output.replaceChildren();
  });
  form.elements.size.addEventListener("change", () => {
    fields.hidden = form.elements.size.value !== "book";
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const layout = printLayout(form.elements.size.value, form.elements.width.value,
      form.elements.height.value, form.elements.scale.value);
    if (!layout) return showError("preview.print_invalid");
    const { book, days } = getState();
    buildPages(output, book, days, layout, getText());
    if ([...output.querySelectorAll(".print-card")].some((card) =>
      card.scrollHeight > card.clientHeight || card.scrollWidth > card.clientWidth)) {
      output.replaceChildren();
      return showError("preview.print_overflow");
    }
    error.hidden = true;
    document.body.classList.add("printing-cards");
    try {
      window.print();
    } catch (failure) {
      console.error("Unable to open the print dialog:", failure);
      document.body.classList.remove("printing-cards");
      showError("preview.print_failed");
    }
  });
  function showError(key) {
    output.replaceChildren();
    error.dataset.i18n = key;
    error.textContent = getText()[key];
    error.hidden = false;
  }
}

function buildPages(output, book, days, layout, text) {
  output.replaceChildren();
  const groups = days.filter((day) => day.day === day.groupStartDay);
  for (let index = 0; index < groups.length; index += layout.count) {
    const sheet = document.createElement("section");
    sheet.className = "print-sheet";
    groups.slice(index, index + layout.count).forEach((day, offset) => {
      const slot = document.createElement("div");
      slot.className = "print-slot";
      slot.style.cssText = `left:${offset % layout.columns * layout.slotWidth}mm;` +
        `top:${Math.floor(offset / layout.columns) * layout.slotHeight}mm;` +
        `width:${layout.slotWidth}mm;height:${layout.slotHeight}mm`;
      const card = document.createElement("article");
      card.className = "print-card";
      card.style.width = `${layout.width}mm`;
      card.style.height = `${layout.height}mm`;
      if (layout.rotate) card.style.transform = `translateX(${layout.slotWidth}mm) rotate(90deg)`;
      const title = document.createElement("h2");
      title.textContent = book.title;
      const summary = document.createElement("p");
      summary.textContent = formatDaySummary(day, book, text, book.source === "epub");
      card.append(title, summary);
      slot.append(card);
      sheet.append(slot);
    });
    output.append(sheet);
  }
}
