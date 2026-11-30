import { decodeImage } from "./divider-image.js";

export async function restoreDesign(savedDesign, divisionId, selection, report) {
  const design = savedDesign || { version: 2, transparency: 0, color: null, selections: [] };
  if (!isValidDesign(design)) {
    report("design.invalid_settings");
    return { version: 2, transparency: 0, color: null, selections: [] };
  }
  for (const item of design.selections) {
    if (item.type === "preset") {
      const preset = {
        id: `preset:${item.id}`, name: item.id.replace(/\.png$/i, ""),
        url: `/assets/gallery/${encodeURIComponent(item.id)}`, preset: item.id,
      };
      try {
        await decodeImage(preset.url);
        selection.add(preset);
      } catch (error) {
        console.error("Unable to restore preset artwork:", error);
        report("design.restore_failed");
      }
      continue;
    }
    try {
      const store = await imageStore();
      const saved = await store.get(divisionId, item.id);
      if (!saved?.blob) throw new Error("Saved custom artwork is missing.");
      const url = URL.createObjectURL(saved.blob);
      try {
        await decodeImage(url);
      } catch (error) {
        URL.revokeObjectURL(url);
        throw error;
      }
      selection.add({ id: item.id, name: item.name, url, preset: null });
    } catch (error) {
      console.error("Unable to restore custom artwork:", error);
      report("design.restore_failed");
    }
  }
  return design.version === 1 ? { ...design, version: 2, transparency: 0, color: null } : design;
}

export async function saveDesign(divisionId, design, selections) {
  if (!divisionId) throw new Error("A saved division is required before saving artwork.");
  const { savedStore } = await import("./saved-storage.js");
  const custom = selections.filter((item) => !item.preset);
  if (custom.length) {
    const images = await Promise.all(custom.map(async (item) => {
      const response = await fetch(item.url);
      if (!response.ok) throw new Error(`Unable to read selected artwork: ${item.name}`);
      return { id: item.id, blob: await response.blob() };
    }));
    await (await imageStore()).putMany(divisionId, images);
  }
  const previous = savedStore.read().records.find((record) => record.id === divisionId);
  const result = savedStore.update(divisionId, {
    design: { ...design, selections: design.selections.map((item) => ({ ...item })) },
    updatedAt: new Date().toISOString(),
  });
  if (result.blocked || result.missing || result.mode !== "local") {
    throw new Error("The reading plan could not be saved to persistent local storage.");
  }
  const nextIds = new Set(design.selections.filter((item) => item.type === "custom").map((item) => item.id));
  const obsolete = (previous?.design?.selections || [])
    .filter((item) => item.type === "custom" && !nextIds.has(item.id)).map((item) => item.id);
  if (obsolete.length) {
    try {
      await (await imageStore()).deleteMany(divisionId, obsolete);
    } catch (error) {
      console.error("Design was saved, but old artwork could not be removed:", error);
      return { ...result.record, cleanupWarning: true };
    }
  }
  return result.record;
}

export async function deleteDesignImages(divisionId, design) {
  const ids = (design?.selections || []).filter((item) => item.type === "custom").map((item) => item.id);
  if (ids.length) await (await imageStore()).deleteMany(divisionId, ids);
}

export function createCustomId() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return `custom-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function isValidDesign(value) {
  return (value?.version === 1 || value?.version === 2 &&
    (value.color === null || typeof value.color === "string" && /^#[0-9a-f]{6}$/i.test(value.color))) &&
    Number.isInteger(value.transparency) &&
    value.transparency >= 0 && value.transparency <= 100 && Array.isArray(value.selections) &&
    value.selections.every((item) =>
      item?.type === "preset" && typeof item.id === "string" && /^[^/\\]+\.png$/i.test(item.id) ||
      item?.type === "custom" && typeof item.id === "string" &&
        /^custom-[a-zA-Z0-9-]{1,80}$/.test(item.id) && typeof item.name === "string");
}

async function imageStore() {
  const { createDividerImageStore } = await import("./domain/services/storage/divider-image-store.js");
  return createDividerImageStore();
}

