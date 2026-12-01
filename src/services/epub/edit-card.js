import { relativeEpubPath } from "./edit-paths.js";
import { EpubParseError } from "./errors.js";
import { cardShadowColor } from "../../../public/scripts/card-shadow.js";

const XHTML = "http://www.w3.org/1999/xhtml";
const SVG = "http://www.w3.org/2000/svg";
const XLINK = "http://www.w3.org/1999/xlink";
const EPUB = "http://www.idpf.org/2007/ops";

export function createSeparatorCard(document, boundary, design, assets, id, epub2 = false) {
  if (typeof design.label !== "string" || !design.label.trim() ||
      !/^#[0-9a-f]{6}$/i.test(design.color) ||
      !Number.isFinite(design.ratio) || design.ratio <= 0 ||
      !Number.isFinite(design.opacity) || design.opacity < 0 || design.opacity > 1) {
    throw new EpubParseError("invalidDividerDesign");
  }
  const section = document.createElementNS(XHTML, epub2 ? "div" : "section");
  section.setAttribute("id", id);
  if (!epub2) {
    section.setAttributeNS(EPUB, "epub:type", "part");
    section.setAttribute("role", "doc-part");
    section.setAttribute("aria-label", design.label);
  }
  section.setAttribute("style", "page-break-before:always;break-before:page;page-break-after:always;break-after:page;margin:0;padding:0");
  const height = 1000 / design.ratio;
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `0 0 1000 ${height}`);
  svg.setAttribute("width", "100%");
  if (!epub2) {
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", design.label);
  }
  section.appendChild(svg);
  const background = svgElement(document, "rect", {
    x: "0", y: "0", width: "1000", height: String(height), fill: "#fff8fb",
  });
  svg.appendChild(background);
  if (assets.image) svg.appendChild(image(document, boundary.path, assets.image, {
    x: "0", y: "0", width: "1000", height: String(height),
    preserveAspectRatio: "xMidYMid slice",
  }));
  const overlayHeight = 600 * 419.25 / 297.75;
  const shadow = `filter:drop-shadow(3.125px 3.125px 9.375px ${cardShadowColor(design.color)})`;
  const overlay = image(document, boundary.path, assets.overlay, {
    x: "200", y: String((height - overlayHeight) / 2),
    width: "600", height: String(overlayHeight), opacity: String(design.opacity),
    style: shadow,
  });
  svg.appendChild(overlay);
  const range = boundary.firstDay !== boundary.lastDay;
  const number = svgElement(document, "text", {
    x: "500", y: String(height / 2), "text-anchor": "middle", "dominant-baseline": "central",
    "font-family": "Georgia, serif", "font-weight": "900",
    "font-size": range ? "100" : "180", fill: design.color,
    opacity: String(design.opacity), style: shadow,
  });
  number.textContent = range ? `${boundary.firstDay}–${boundary.lastDay}` : String(boundary.firstDay);
  svg.appendChild(number);
  return section;
}

function image(document, from, path, attributes) {
  const node = svgElement(document, "image", attributes);
  node.setAttributeNS(XLINK, "xlink:href", relativeEpubPath(from, path));
  return node;
}

function svgElement(document, name, attributes) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}
