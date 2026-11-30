import test from "node:test";
import assert from "node:assert/strict";
import { initializeCardPreview } from "../public/scripts/divider-card-preview.js";
import { messages } from "../public/scripts/i18n-messages.js";
import { previewHarness } from "./helpers/divider-preview-harness.js";

const groups = [{ first: 1, last: 1 }, { first: 2, last: 2 }];

test("automatic colors follow the current background and a manual override wins", async () => {
  const { nodes, restore } = previewHarness(true);
  const ImageClass = globalThis.Image;
  let override = null;
  let shown;
  globalThis.Image = class extends ImageClass {
    naturalWidth = 100;
    naturalHeight = 100;
  };
  globalThis.document.createElement = () => {
    let src;
    return { getContext: () => ({
      drawImage: (image) => { src = image.src; },
      clearRect() {},
      getImageData: () => ({ data: src === "blue.png"
        ? Uint8Array.from([0, 0, 255, 255]) : Uint8Array.from([255, 255, 255, 255]) }),
    }) };
  };
  const color = { override: () => override, showAutomatic(value) { shown = value; }, showError() {} };
  try {
    const preview = initializeCardPreview(groups, () => messages.en,
      () => ({ artworkFor: (index) => ({ url: index ? "white.png" : "blue.png" }),
        opacity: 1, ratio: 1, color }));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(shown, "#ffffff");
    nodes["[data-card-next]"].listeners.click();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(shown, "#000000");
    override = "#123456";
    preview.refresh();
    assert.equal(nodes["[data-divider-card]"].style["--overlay-color"], "#123456");
    override = null;
    preview.refresh();
    assert.equal(nodes["[data-divider-card]"].style["--overlay-color"], "#000000");
  } finally {
    restore();
  }
});

test("color analysis failures are visible and manual colors remain usable", async () => {
  const { nodes, restore } = previewHarness(true);
  const originalError = console.error;
  console.error = () => {};
  let override = null;
  let failed = false;
  const color = { override: () => override, showAutomatic() {}, showError(value) { failed = value; } };
  try {
    const preview = initializeCardPreview(groups, () => messages.en,
      () => ({ artworkFor: () => ({ url: "unreadable.png" }), opacity: 1, ratio: 1, color }));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(failed, true);
    override = "#123456";
    preview.refresh();
    assert.equal(failed, false);
    assert.equal(nodes["[data-divider-card]"].style["--overlay-color"], "#123456");
  } finally {
    console.error = originalError;
    restore();
  }
});
