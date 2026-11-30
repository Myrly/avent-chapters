import test from "node:test";
import assert from "node:assert/strict";
import { initializePrint } from "../public/scripts/preview-print.js";
import { messages } from "../public/scripts/i18n-messages.js";

class Element {
  constructor() {
    this.children = [];
    this.listeners = {};
    this.style = {};
    this.dataset = {};
    this.classList = { add() {}, remove() {} };
    this.clientHeight = this.scrollHeight = 100;
    this.clientWidth = this.scrollWidth = 100;
  }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  querySelectorAll(selector) {
    return this.children.flatMap((child) =>
      [...(child.className === selector.slice(1) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
}

test("prints one card per group over as many A4 sheets as needed", () => {
  const form = new Element();
  form.elements = {
    size: { value: "a6", addEventListener() {} }, width: { value: "" },
    height: { value: "" }, scale: { value: "1" },
  };
  const output = new Element();
  const body = new Element();
  const nodes = {
    "[data-preview-print]": form, "[data-book-size]": new Element(),
    "[data-preview-print-error]": new Element(), "[data-print-output]": output,
  };
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  let printed = 0;
  globalThis.document = {
    body, createElement: () => new Element(), querySelector: (selector) => nodes[selector],
  };
  globalThis.window = { addEventListener() {}, print() { printed += 1; } };
  try {
    const book = { title: "Test", source: "manual", storyStartPage: 1 };
    const days = [1, 2, 3, 4, 5, 6].map((day) => ({
      day, groupStartDay: day === 2 ? 1 : day, groupEndDay: day === 1 ? 2 : day,
      startPage: day, endPage: day, sectionTitles: [`Chapter ${day}`],
    }));
    initializePrint(() => ({ book, days }), () => messages.en);
    assert.equal(body.children[0], output);
    form.listeners.submit({ preventDefault() {} });
    assert.equal(printed, 1);
    assert.equal(output.children.length, 2);
    assert.equal(output.querySelectorAll(".print-card").length, 5);
    assert.match(output.querySelectorAll(".print-card")[0].children[1].textContent, /Days 1–2/);
    form.elements.size.value = "book";
    form.elements.width.value = "300";
    form.elements.height.value = "200";
    form.listeners.submit({ preventDefault() {} });
    assert.equal(printed, 1);
    assert.equal(output.children.length, 0);
    assert.equal(nodes["[data-preview-print-error]"].hidden, false);
    form.elements.size.value = "a6";
    const queryCards = output.querySelectorAll.bind(output);
    output.querySelectorAll = () => [{ scrollHeight: 101, clientHeight: 100 }];
    form.listeners.submit({ preventDefault() {} });
    assert.equal(printed, 1);
    assert.equal(output.children.length, 0);
    assert.equal(nodes["[data-preview-print-error]"].textContent, messages.en["preview.print_overflow"]);
    output.querySelectorAll = queryCards;
    const originalConsoleError = console.error;
    console.error = () => {};
    window.print = () => { throw new Error("Print unavailable"); };
    try {
      form.listeners.submit({ preventDefault() {} });
      assert.equal(output.children.length, 0);
      assert.equal(nodes["[data-preview-print-error]"].textContent, messages.en["preview.print_failed"]);
    } finally {
      console.error = originalConsoleError;
    }
  } finally {
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
  }
});
