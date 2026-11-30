import test from "node:test";
import assert from "node:assert/strict";
import { printLayout } from "../public/scripts/print-layout.js";

test("packs A5 and A6 cards on zero-margin portrait A4 at their exact sizes", () => {
  const a5 = printLayout("a5");
  assert.deepEqual([a5.width, a5.height, a5.rotate, a5.columns, a5.rows, a5.count],
    [148, 210, true, 1, 2, 2]);
  const a6 = printLayout("a6");
  assert.deepEqual([a6.width, a6.height, a6.rotate, a6.columns, a6.rows, a6.count],
    [105, 148, false, 2, 2, 4]);
});

test("uses requested book dimensions and rejects invalid or oversize values", () => {
  const layout = printLayout("book", "150", "200", "0.9");
  assert.equal(layout.width, 135);
  assert.equal(layout.height, 180);
  assert.equal(layout.count, 2);
  assert.equal(printLayout("book", "298", "200", "0.9"), null);
  assert.equal(printLayout("book", "100", "0", "1"), null);
  assert.equal(printLayout("book", "", "200", "1"), null);
  assert.equal(printLayout("book", "100", "200", "2"), null);
  assert.equal(printLayout("unknown"), null);
});
