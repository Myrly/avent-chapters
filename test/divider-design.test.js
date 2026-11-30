import test from "node:test";
import assert from "node:assert/strict";
import { initializeDividerDesign } from "../public/scripts/divider-design.js";
import { messages } from "../public/scripts/i18n-messages.js";

class Element {
  constructor() {
    this.dataset = {}; this.style = {}; this.listeners = {}; this.children = [];
    this.attributes = {}; this.hidden = false; this.value = "0";
  }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  setAttribute(name, value) { this.attributes[name] = value; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  querySelectorAll() { return this.children; }
}
function setup() {
  const keys = ["gallery", "upload", "error", "selected", "selected-empty", "transparency",
    "percentage", "gallery-status", "color", "design-save", "design-status"];
  const nodes = Object.fromEntries(keys.map((key) => [`[data-divider-${key}]`, new Element()]));
  nodes["[data-design-save]"] = new Element();
  nodes["[data-design-status]"] = new Element();
  nodes["[data-color-reset]"] = new Element();
  nodes["[data-color-error]"] = new Element();
  nodes["[data-design-status]"].hidden = true;
  const previous = { document: globalThis.document, window: globalThis.window, Image: globalThis.Image,
    fetch: globalThis.fetch, create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  const revoked = [];
  globalThis.document = {
    querySelector: (key) => key === "[data-divider-design]" ? { querySelector: (inner) => nodes[inner] } : null,
    createElement: () => new Element(),
  };
  globalThis.window = new Element();
  globalThis.Image = class {
    async decode() { if (this.src === "blob:broken") throw new Error("invalid image"); }
  };
  globalThis.fetch = async () => ({ ok: true, json: async () => ["one.png", "two.png"] });
  URL.createObjectURL = (file) => `blob:${file.name}`;
  URL.revokeObjectURL = (url) => revoked.push(url);
  const restore = () => {
    globalThis.document = previous.document; globalThis.window = previous.window;
    globalThis.Image = previous.Image; globalThis.fetch = previous.fetch;
    URL.createObjectURL = previous.create; URL.revokeObjectURL = previous.revoke;
  };
  return { nodes, revoked, restore };
}
const signature = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
const png = (name, bytes = signature) => Object.assign(new Blob([bytes], { type: "image/png" }), { name });

test("several artworks accumulate in selection order and invalid uploads keep them", async () => {
  const { nodes, revoked, restore } = setup();
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    let changes = 0;
    const design = await initializeDividerDesign(() => messages.en, () => { changes += 1; });
    await new Promise((resolve) => setImmediate(resolve));
    const [one, two] = nodes["[data-divider-gallery]"].children;
    await two.listeners.click();
    nodes["[data-divider-upload]"].files = [png("mine"), png("broken"), png("also-mine")];
    await nodes["[data-divider-upload]"].listeners.change();
    assert.deepEqual(design.selection.list().map((item) => item.name), ["two.png", "mine", "also-mine"]);
    assert.equal(nodes["[data-divider-error]"].textContent, messages.en["design.invalid_upload"]);
    assert.deepEqual(revoked, ["blob:broken"]);
    assert.deepEqual([0, 1, 2, 3].map((card) => design.selection.forCard(card).name),
      ["two.png", "mine", "also-mine", "two.png"]);
    assert.equal(nodes["[data-divider-selected]"].children.length, 3);
    assert.equal(nodes["[data-divider-selected-empty]"].hidden, true);
    await one.listeners.click();
    await one.listeners.click();
    assert.equal(design.selection.has("preset:one"), false);
    assert.ok(changes >= 5);
  } finally {
    console.warn = originalWarn;
    restore();
  }
});

test("transparency maps to overlay opacity and removing uploads releases them", async () => {
  const { nodes, revoked, restore } = setup();
  try {
    const design = await initializeDividerDesign(() => messages.en, () => {});
    assert.equal(design.opacity(), 1);
    nodes["[data-divider-transparency]"].value = "100";
    nodes["[data-divider-transparency]"].listeners.input();
    assert.equal(design.opacity(), 0);
    assert.equal(nodes["[data-divider-percentage]"].textContent, "100 %");
    nodes["[data-divider-upload]"].files = [png("mine")];
    await nodes["[data-divider-upload]"].listeners.change();
    nodes["[data-divider-selected]"].children[0].children[1].listeners.click();
    assert.deepEqual(revoked, ["blob:mine"]);
    assert.equal(nodes["[data-divider-selected-empty]"].hidden, false);
    assert.equal(design.selection.forCard(0), null);
  } finally {
    restore();
  }
});

test("saved color restores, reset returns to automatic, and legacy transparency resets", async () => {
  const { nodes, restore } = setup();
  try {
    const design = await initializeDividerDesign(() => messages.en, () => {},
      { version: 1, transparency: 70, selections: [] });
    assert.equal(design.opacity(), 1);
    nodes["[data-divider-color]"].value = "#abcdef";
    nodes["[data-divider-color]"].listeners.input();
    assert.deepEqual(design.serialize(), { version: 2, transparency: 0, color: "#abcdef", selections: [] });
    nodes["[data-color-reset]"].listeners.click();
    assert.equal(design.serialize().color, null);
    design.color.showAutomatic("#ff00ff");
    assert.equal(nodes["[data-divider-color]"].value, "#ff00ff");
    const saved = { version: 2, transparency: 35, color: "#cc33ff", selections: [] };
    const restored = await initializeDividerDesign(() => messages.en, () => {}, saved);
    assert.deepEqual(restored.serialize(), saved);
    assert.equal(nodes["[data-divider-color]"].value, "#cc33ff");
    assert.equal(restored.opacity(), 0.65);
  } finally {
    restore();
  }
});
