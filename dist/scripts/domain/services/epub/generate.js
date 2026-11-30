import { openEditingSource } from "./edit-source.js";
import { resolveSeparatorBoundaries } from "./separator-boundaries.js";
import { relativeEpubPath, unusedEpubDirectory } from "./edit-paths.js";
import { prepareDividerAssets } from "./edit-assets.js";
import { locateSeparator } from "./edit-locations.js";
import { createSeparatorCard } from "./edit-card.js";
import { addPackageAssets, uniqueDocumentId } from "./edit-package.js";
import { updateEpub2Navigation, updateEpub3Navigation } from "./edit-navigation.js";
import { rewriteEpubArchive } from "./zip-rewrite.js";
import { elements, parseXmlDocument } from "./xml.js";
import { EpubParseError } from "./errors.js";

export async function generateEditedEpub({ source, book, days, designs, overlay }) {
  const opened = await openEditingSource(source, book);
  const { archive, packageData, packagePath, packageDocument } = opened;
  if ([...packageData.manifest.values()].some((item) => !item.external && !archive.has(item.path))) {
    throw new EpubParseError("brokenPackageReference");
  }
  const boundaries = resolveSeparatorBoundaries(book, days, packageData.spine);
  if (!packageData.navigationItem && !packageData.ncxItem) {
    throw new EpubParseError("unsupportedNavigation");
  }
  if (!Array.isArray(designs) || designs.length !== boundaries.length) {
    throw new EpubParseError("invalidDividerDesign");
  }
  const directory = unusedEpubDirectory(packagePath, archive);
  const prepared = prepareDividerAssets(directory, designs, overlay);
  const epub2 = packageDocument.documentElement.getAttribute("version")?.startsWith("2.");
  const documents = new Map([[packagePath, packageDocument]]);
  const changedPaths = new Set();
  const starts = new Map();
  let total = 0;
  for (const item of packageData.spine) {
    if (!["application/xhtml+xml", "text/html"].includes(item.mediaType)) continue;
    const document = await readDocument(item.path, archive, documents);
    starts.set(item.spineIndex, total);
    total += (elements(document, "body")[0] || document.documentElement).textContent.length;
  }
  const locations = boundaries.map((boundary) => {
    if (packageData.spine.filter((item) => item.path === boundary.path).length !== 1) {
      throw new EpubParseError("invalidSeparatorLocation");
    }
    const section = book.sections.find((item) => !item.ignored &&
      item.epubOffset?.characterOffset === boundary.characterOffset);
    boundary.synthetic = !section;
    if (!boundary.fragment && section?.epubOffset?.progress) {
      throw new EpubParseError("invalidSeparatorLocation");
    }
    return locateSeparator(documents.get(boundary.path), boundary, starts.get(boundary.spineIndex));
  });
  for (const [index, boundary] of boundaries.entries()) {
    const document = documents.get(boundary.path);
    const location = locations[index];
    const id = uniqueDocumentId(document, `livrent-day-${boundary.firstDay}`);
    const svgPath = `${directory}/card-${index + 1}.svg`;
    const cardBoundary = epub2 ? { ...boundary, path: svgPath } : boundary;
    const card = createSeparatorCard(document, cardBoundary, designs[index], prepared.cards[index], id, epub2);
    if (epub2) {
      const svg = card.firstElementChild;
      prepared.additions.set(svgPath, new TextEncoder().encode(new XMLSerializer().serializeToString(svg)));
      prepared.assets.push({ path: svgPath, mediaType: "image/svg+xml" });
      const object = document.createElementNS("http://www.w3.org/1999/xhtml", "object");
      object.setAttribute("type", "image/svg+xml");
      object.setAttribute("data", relativeEpubPath(boundary.path, svgPath));
      object.setAttribute("style", "width:100%;height:auto");
      const fallback = document.createElementNS("http://www.w3.org/1999/xhtml", "p");
      fallback.textContent = designs[index].label;
      object.appendChild(fallback);
      card.replaceChild(object, svg);
    }
    location.body.insertBefore(card, location.before);
    Object.assign(boundary, { id, label: designs[index].label });
    changedPaths.add(boundary.path);
  }
  if (packageData.navigationItem) {
    const path = packageData.navigationItem.path;
    updateEpub3Navigation(await readDocument(path, archive, documents), path, boundaries);
    changedPaths.add(path);
  }
  if (packageData.ncxItem) {
    const path = packageData.ncxItem.path;
    updateEpub2Navigation(await readDocument(path, archive, documents), path, boundaries);
    changedPaths.add(path);
  }
  addPackageAssets(packageDocument, packagePath, packageData, prepared.assets,
    new Set(boundaries.map((boundary) => boundary.path)));
  changedPaths.add(packagePath);
  const encoder = new TextEncoder();
  const serializer = new XMLSerializer();
  const replacements = new Map([...changedPaths].map((path) =>
    [path, encoder.encode(serializer.serializeToString(documents.get(path)))]));
  return rewriteEpubArchive(opened.bytes, replacements, prepared.additions);
}

async function readDocument(path, archive, documents) {
  if (!path || !archive.has(path)) throw new EpubParseError("brokenPackageReference");
  if (!documents.has(path)) documents.set(path, parseXmlDocument(await archive.readText(path), path));
  return documents.get(path);
}
