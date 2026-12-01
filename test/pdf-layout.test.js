import test from "node:test";
import assert from "node:assert/strict";
import { effectiveDpi } from "../public/scripts/pdf-layout.js";

test("effective DPI accounts for cover cropping and the selected print dimensions", () => {
  assert.equal(effectiveDpi(1200, 2400, 101.6, 152.4), 300);
  assert.ok(Math.abs(effectiveDpi(1200, 1200, 101.6, 152.4) - 200) < 1e-9);
  assert.ok(effectiveDpi(1199, 2400, 101.6, 152.4) < 300);
});
