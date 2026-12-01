import test from "node:test";
import assert from "node:assert/strict";
import { cardShadowColor } from "../public/scripts/card-shadow.js";

test("colored shadows retain hue and saturation with contrasting lightness", () => {
  for (const color of ["#123456", "#facb9d", "#55b3de", "#008080", "#808080"]) {
    const source = hslParts(color);
    const shadow = hslParts(cardShadowColor(color));
    const expected = source.lightness < 0.5 ? 1 - source.lightness / 2 : (1 - source.lightness) / 2;
    assert.ok(Math.abs(shadow.lightness - expected) < 0.003, color);
    assert.ok(Math.abs(shadow.saturation - source.saturation) < 0.02, color);
    assert.ok(source.hue.every((value, i) => Math.abs(value - shadow.hue[i]) < 0.02), color);
  }
});

function hslParts(hex) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const min = Math.min(...rgb), max = Math.max(...rgb), delta = max - min;
  const lightness = (max + min) / 2;
  return {
    lightness,
    saturation: delta ? delta / (1 - Math.abs(2 * lightness - 1)) : 0,
    hue: delta ? rgb.map((value) => (value - min) / delta) : [0, 0, 0],
  };
}
