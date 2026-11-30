import { createEpubSourceStore } from "./domain/services/storage/epub-source-store.js";
import { EpubParseError } from "./domain/services/epub/errors.js";
import { generateEditedEpub } from "./domain/services/epub/generate.js";
import { savedStore } from "./saved-storage.js";
import { artworkColor } from "./divider-color.js";
import { cardGroups, groupLabel } from "./card-groups.js";

export async function generateSavedEpub({ payload, days, design, ratio, text }) {
  const saved = savedStore.read();
  const record = saved.records.find((item) => item.id === payload.savedId);
  if (saved.blocked || saved.mode !== "local" || !record) throw new EpubParseError("missingSource");
  if (JSON.stringify(record.book) !== JSON.stringify(payload.book)) {
    throw new EpubParseError("sourceMismatch");
  }
  const source = await createEpubSourceStore().get(record.id);
  if (!source?.blob) throw new EpubParseError("missingSource");
  const overlay = await getResponse("/assets/overlay.svg");
  const groups = cardGroups(days);
  const cache = new Map();
  const designs = [];
  for (const [index, group] of groups.entries()) {
    const artwork = design.selection.forCard(index);
    if (artwork && !cache.has(artwork.id)) {
      const response = await getResponse(artwork.url);
      cache.set(artwork.id, {
        image: { id: artwork.id, bytes: new Uint8Array(await response.arrayBuffer()) },
        color: design.color.override() || await artworkColor(artwork.url, ratio),
      });
    }
    const current = artwork ? cache.get(artwork.id) : null;
    designs.push({
      image: current?.image || null,
      color: design.color.override() || current?.color || "#000000",
      opacity: design.opacity(),
      ratio,
      label: groupLabel(group, text),
    });
  }
  return generateEditedEpub({
    source: source.blob, book: record.book, days, designs, overlay: await overlay.text(),
  });
}

async function getResponse(url) {
  const response = await fetch(url);
  if (!response.ok) throw new EpubParseError("invalidDividerDesign");
  return response;
}
