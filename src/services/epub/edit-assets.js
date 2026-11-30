import { parseXmlDocument } from "./xml.js";
import { EpubParseError } from "./errors.js";

const encoder = new TextEncoder();
const PNG = [137, 80, 78, 71, 13, 10, 26, 10];

export function prepareDividerAssets(directory, designs, overlayText) {
  const additions = new Map();
  const assets = [];
  const images = new Map();
  const overlays = new Map();
  const cards = designs.map((design) => {
    let image = null;
    if (design.image) {
      if (typeof design.image.id !== "string" || !design.image.id ||
          !(design.image.bytes instanceof Uint8Array) ||
          !PNG.every((value, index) => design.image.bytes[index] === value)) {
        throw new EpubParseError("invalidDividerDesign");
      }
      if (!images.has(design.image.id)) {
        const path = `${directory}/art-${images.size + 1}.png`;
        images.set(design.image.id, path);
        additions.set(path, design.image.bytes);
        assets.push({ path, mediaType: "image/png" });
      }
      image = images.get(design.image.id);
    }
    if (!overlays.has(design.color)) {
      const path = `${directory}/overlay-${overlays.size + 1}.svg`;
      additions.set(path, recolorOverlay(overlayText, design.color));
      assets.push({ path, mediaType: "image/svg+xml" });
      overlays.set(design.color, path);
    }
    return { image, overlay: overlays.get(design.color) };
  });
  return { additions, assets, cards };
}

function recolorOverlay(source, color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new EpubParseError("invalidDividerDesign");
  const document = parseXmlDocument(source, "overlay.svg");
  if (document.documentElement.localName !== "svg" ||
      document.getElementsByTagNameNS("*", "script").length ||
      document.getElementsByTagNameNS("*", "image").length) {
    throw new EpubParseError("invalidDividerDesign");
  }
  const filled = [...document.getElementsByTagName("*")].filter((node) =>
    /^#000(?:000)?$/i.test(node.getAttribute("fill") || ""));
  if (!filled.length) throw new EpubParseError("invalidDividerDesign");
  for (const node of filled) node.setAttribute("fill", color);
  return encoder.encode(new XMLSerializer().serializeToString(document));
}
