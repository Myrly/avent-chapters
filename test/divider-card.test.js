import test from "node:test";
import assert from "node:assert/strict";
import { cardGroups, groupLabel, groupNumber } from "../public/scripts/card-groups.js";
import { cardShape } from "../public/scripts/card-size.js";
import { initializeCardPreview } from "../public/scripts/divider-card-preview.js";
import { messages } from "../public/scripts/i18n-messages.js";
import { previewHarness } from "./helpers/divider-preview-harness.js";
import { cardShadowColor } from "../public/scripts/card-shadow.js";

const days = [
  { day: 1, groupStartDay: 1, groupEndDay: 1 },
  { day: 2, groupStartDay: 2, groupEndDay: 4 },
  { day: 3, groupStartDay: 2, groupEndDay: 4 },
  { day: 4, groupStartDay: 2, groupEndDay: 4 },
  { day: 5, groupStartDay: 5, groupEndDay: 5 },
];

test("multi-day chapters produce one card labeled with the day range", () => {
  const groups = cardGroups(days);
  assert.deepEqual(groups.map(groupNumber), ["1", "2–4", "5"]);
  assert.equal(groupLabel(groups[1], messages.en), "days 2–4");
  assert.equal(groupLabel(groups[0], messages.fr), "jour 1");
});

test("card shape follows the card size and falls back to A6 for invalid book dimensions", () => {
  const form = (size, width = "", height = "", scale = "1") => ({
    elements: { size: { value: size }, width: { value: width }, height: { value: height }, scale: { value: scale } },
  });
  assert.equal(cardShape(form("a6")).ratio, 105 / 148);
  assert.equal(cardShape(form("a5")).ratio, 148 / 210);
  assert.deepEqual(cardShape(form("book", "100", "200", "0.9")), { ratio: 0.5, fallback: false });
  assert.deepEqual(cardShape(form("book", "", "200")), { ratio: 105 / 148, fallback: true });
});

test("card preview applies overlay color and transparency without fading the background", async () => {
  const { nodes, restore } = previewHarness(true);
  try {
    const artworks = [{ url: "a.png" }, { url: "b.png" }];
    const groups = cardGroups(days);
    initializeCardPreview(groups, () => messages.en,
      () => ({ artworkFor: (index) => artworks[index % 2], opacity: 0.25, ratio: 0.5,
        color: { override: () => "#abcdef", showAutomatic() {}, showError() {} } }));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(nodes["[data-divider-card]"].hidden, false);
    assert.equal(nodes["[data-overlay-error]"].hidden, true);
    assert.equal(nodes["[data-card-art]"].src, "a.png");
    assert.equal(nodes["[data-card-art]"].style.opacity, undefined);
    assert.equal(nodes["[data-card-overlay-shadow]"].style.opacity, "0.25");
    assert.equal(nodes["[data-card-number]"].style.opacity, "0.25");
    assert.equal(nodes["[data-divider-card]"].style["--overlay-color"], "#abcdef");
    assert.equal(nodes["[data-divider-card]"].style["--overlay-shadow-color"], cardShadowColor("#abcdef"));
    assert.equal(nodes["[data-divider-card]"].style.aspectRatio, "0.5");
    assert.equal(nodes["[data-card-number]"].textContent, "1");
    assert.equal(nodes["[data-card-previous]"].disabled, true);
    nodes["[data-card-next]"].listeners.click();
    assert.equal(nodes["[data-card-art]"].src, "b.png");
    assert.equal(nodes["[data-card-number]"].textContent, "2–4");
    assert.equal(nodes["[data-card-number]"].classes.has("is-range"), true);
    assert.equal(nodes["[data-card-position]"].textContent, "Card 2 of 3 — days 2–4");
    nodes["[data-card-next]"].listeners.click();
    nodes["[data-card-next]"].listeners.click();
    assert.equal(nodes["[data-card-next]"].disabled, true);
  } finally {
    restore();
  }
});

test("card shadows invert lightness while keeping hue and saturation, including midtones", () => {
  assert.equal(cardShadowColor("#000000"), "#ffffff");
  assert.equal(cardShadowColor("#ffffff"), "#000000");
  assert.equal(cardShadowColor("#800000"), "#ffbfbf");
  assert.equal(cardShadowColor("#ff0000"), "#800000");
  assert.equal(cardShadowColor("#bfbfbf"), "#202020");
  assert.throws(() => cardShadowColor("red"), TypeError);
});

test("a missing overlay hides the card and reports the unavailable state", async () => {
  const { nodes, restore } = previewHarness(false);
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    initializeCardPreview(cardGroups(days), () => messages.en,
      () => ({ artworkFor: () => null, opacity: 1, ratio: 0.7,
        color: { override: () => null, showAutomatic() {}, showError() {} } }));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(nodes["[data-divider-card]"].hidden, true);
    assert.equal(nodes["[data-overlay-error]"].hidden, false);
    assert.equal(nodes["[data-card-art]"].hidden, true);
  } finally {
    console.warn = originalWarn;
    restore();
  }
});

