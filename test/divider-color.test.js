import test from "node:test";
import assert from "node:assert/strict";
import { artworkColor, mostVisibleColor } from "../public/scripts/divider-color.js";
import { galleryName } from "../public/scripts/divider-gallery-name.js";
import { messages } from "../public/scripts/i18n-messages.js";

test("automatic color uses only black, white, and dominant image colors", () => {
  assert.equal(mostVisibleColor(Uint8Array.from([0, 0, 0, 255])), "#ffffff");
  assert.equal(mostVisibleColor(Uint8Array.from([255, 255, 255, 255])), "#000000");
  assert.equal(mostVisibleColor(Uint8Array.from([0, 0, 255, 255])), "#ffffff");
  assert.equal(mostVisibleColor(Uint8Array.from([0, 0, 0, 0])), "#000000");
  assert.throws(() => mostVisibleColor(new Uint8Array()), /without image pixels/);
});

test("dominant image colors can win but tiny accents and transparent pixels do not", () => {
  const yellow = [255, 255, 0, 255];
  const blue = [0, 0, 255, 255];
  const pixels = Uint8Array.from([...blue, ...blue, ...yellow]);
  assert.equal(mostVisibleColor(Uint8Array.from(yellow), pixels), "#0000ff");
  const mostlyBlue = Uint8Array.from([...Array(20).fill(blue).flat(), [255, 0, 0, 255]].flat());
  assert.equal(mostVisibleColor(Uint8Array.from([0, 255, 255, 255]), mostlyBlue), "#000000");
  assert.equal(mostVisibleColor(Uint8Array.from(yellow), Uint8Array.from([0, 0, 255, 0])), "#000000");
});

test("gallery labels are localized without changing preset identifiers", () => {
  assert.equal(galleryName("snow_lake.png", messages.fr), "Lac enneigé");
  assert.equal(galleryName("snow_lake.png", messages.en), "Snowy lake");
  assert.equal(galleryName("new_picture.png", messages.en), "New picture");
});

test("color analysis samples the centered visible overlay area after cover cropping", async () => {
  const previous = { document: globalThis.document, Image: globalThis.Image };
  const draws = [];
  let reads = 0;
  globalThis.Image = class {
    naturalWidth = 400;
    naturalHeight = 200;
    async decode() {}
  };
  globalThis.document = {
    createElement: () => ({ getContext: () => ({
      drawImage: (...args) => { draws.push(args); },
      clearRect() {},
      getImageData: () => ({ data: Uint8Array.from(reads++ ? [255, 255, 0, 255] : [0, 0, 255, 255]) }),
    }) }),
  };
  try {
    assert.equal(await artworkColor("blue.png", 1), "#0000ff");
    assert.deepEqual(draws[0].slice(1, 5), [0, 0, 400, 200]);
    const drawArgs = draws[1];
    assert.equal(drawArgs[1], 140);
    assert.equal(drawArgs[3], 120);
    assert.ok(Math.abs(drawArgs[4] - 120 * 419.25 / 297.75) < 1e-8);
    assert.ok(Math.abs(drawArgs[2] - (200 - drawArgs[4]) / 2) < 1e-8);
  } finally {
    Object.assign(globalThis, previous);
  }
});
