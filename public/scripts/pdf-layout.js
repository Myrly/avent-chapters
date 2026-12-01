import { artworkColor } from "./divider-color.js";
import { OVERLAY_DPI, overlayPng } from "./pdf-overlay.js";

const MM = 72 / 25.4;
const A4_WIDTH = 210 * MM;
const A4_HEIGHT = 297 * MM;

export function effectiveDpi(imageWidth, imageHeight, width, height) {
  return Math.min(imageWidth / width, imageHeight / height) * 25.4;
}

export async function generateCardPdf(layout, groups, design, pdf = window.PDFLib) {
  const doc = await pdf.PDFDocument.create();
  const cache = new Map();
  let minimumDpi = Infinity;
  let page;
  for (const [index, group] of groups.entries()) {
    const offset = index % layout.count;
    if (!offset) page = doc.addPage([A4_WIDTH, A4_HEIGHT]);
    const artwork = design.selection.forCard(index);
    if (artwork && !cache.has(artwork.id)) {
      const response = await fetch(artwork.url);
      if (!response.ok) throw new Error("Unable to load artwork.");
      const image = await doc.embedPng(await response.arrayBuffer());
      const color = design.color.override() || await artworkColor(artwork.url, layout.width / layout.height);
      cache.set(artwork.id, { image, color });
    }
    const art = artwork && cache.get(artwork.id);
    if (art) minimumDpi = Math.min(minimumDpi,
      effectiveDpi(art.image.width, art.image.height, layout.width, layout.height));
    const color = design.color.override() || art?.color || "#000000";
    const overlay = await doc.embedPng(await overlayPng(layout, group, color, design.opacity()));
    const x = offset % layout.columns * layout.slotWidth * MM;
    const y = A4_HEIGHT - (Math.floor(offset / layout.columns) + 1) * layout.slotHeight * MM;
    drawCard(page, layout, x, y, art?.image, overlay, pdf);
  }
  return { bytes: await doc.save(), minimumDpi };
}

function drawCard(page, layout, x, y, artwork, overlay, pdf) {
  const width = layout.width * MM;
  const height = layout.height * MM;
  page.pushOperators(pdf.pushGraphicsState(),
    ...(layout.rotate ? [pdf.concatTransformationMatrix(0, 1, -1, 0, x + height, y)] :
      [pdf.concatTransformationMatrix(1, 0, 0, 1, x, y)]),
    pdf.rectangle(0, 0, width, height), pdf.clip(), pdf.endPath());
  page.drawRectangle({ x: 0, y: 0, width, height, color: pdf.rgb(1, 248 / 255, 251 / 255) });
  if (artwork) {
    const scale = Math.max(width / artwork.width, height / artwork.height);
    const artWidth = artwork.width * scale, artHeight = artwork.height * scale;
    page.drawImage(artwork, { x: (width - artWidth) / 2, y: (height - artHeight) / 2,
      width: artWidth, height: artHeight });
  }
  const overlayWidth = width * overlay.width / Math.ceil(layout.width / 25.4 * OVERLAY_DPI);
  const overlayHeight = width * overlay.height / Math.ceil(layout.width / 25.4 * OVERLAY_DPI);
  page.drawImage(overlay, { x: (width - overlayWidth) / 2, y: (height - overlayHeight) / 2,
    width: overlayWidth, height: overlayHeight });
  page.pushOperators(pdf.popGraphicsState());
}
