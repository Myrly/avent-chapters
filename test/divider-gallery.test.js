import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGallery, copyOverlay } from "../scripts/gallery.js";
import { isPngFile } from "../public/scripts/divider-image.js";
import { loadDividerGallery } from "../public/scripts/divider-gallery.js";
import { messages } from "../public/scripts/i18n-messages.js";

test("gallery build handles missing assets and copies only PNG files with stable names", async () => {
  const root = await mkdtemp(join(dirname(fileURLToPath(import.meta.url)), ".gallery-test-"));
  const source = join(root, "source");
  const destination = join(root, "output");
  try {
    await buildGallery(source, destination);
    assert.deepEqual(JSON.parse(await readFile(join(destination, "manifest.json"), "utf8")), []);
    await mkdir(source);
    await writeFile(join(source, "b & art.PNG"), "image");
    await writeFile(join(source, "a.png"), "other image");
    await writeFile(join(source, "ignored.jpg"), "not PNG");
    await mkdir(join(source, "folder.png"));
    await buildGallery(source, destination);
    assert.deepEqual(JSON.parse(await readFile(join(destination, "manifest.json"), "utf8")),
      ["a.png", "b & art.PNG"]);
    assert.equal(await readFile(join(destination, "b & art.PNG"), "utf8"), "image");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("overlay copy reports a missing file and copies a supplied one", async () => {
  const root = await mkdtemp(join(dirname(fileURLToPath(import.meta.url)), ".overlay-test-"));
  try {
    assert.equal(await copyOverlay(join(root, "overlay.png"), join(root, "out.png")), false);
    await writeFile(join(root, "overlay.png"), "overlay");
    assert.equal(await copyOverlay(join(root, "overlay.png"), join(root, "out.png")), true);
    assert.equal(await readFile(join(root, "out.png"), "utf8"), "overlay");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("upload validation checks both MIME type and PNG signature", async () => {
  const signature = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(await isPngFile(new Blob([signature], { type: "image/png" })), true);
  assert.equal(await isPngFile(new Blob([signature], { type: "image/jpeg" })), false);
  assert.equal(await isPngFile(new Blob(["not a PNG"], { type: "image/png" })), false);
  assert.equal(await isPngFile(new Blob([signature.slice(0, 3)], { type: "image/png" })), false);
});

test("gallery request failure is reported rather than shown as an empty gallery", async () => {
  const originalFetch = globalThis.fetch;
  const originalError = console.error;
  const status = { dataset: {}, hidden: true };
  globalThis.fetch = async () => ({ ok: false, status: 500 });
  console.error = () => {};
  try {
    await loadDividerGallery({}, status, () => messages.en, () => {});
    assert.equal(status.hidden, false);
    assert.equal(status.textContent, messages.en["design.gallery_error"]);
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalError;
  }
});
