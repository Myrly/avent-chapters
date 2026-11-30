import { elements } from "./xml.js";
import { relativeEpubPath } from "./edit-paths.js";
import { EpubParseError } from "./errors.js";

export function addPackageAssets(document, packagePath, packageData, assets, changedPaths) {
  const manifest = elements(document, "manifest")[0];
  if (!manifest) throw new EpubParseError("invalidPackage");
  const ids = documentIds(document);
  let number = 1;
  for (const asset of assets) {
    let id;
    do { id = `livrent-asset-${number++}`; } while (ids.has(id));
    ids.add(id);
    const item = document.createElementNS(manifest.namespaceURI, "item");
    item.setAttribute("id", id);
    item.setAttribute("href", relativeEpubPath(packagePath, asset.path));
    item.setAttribute("media-type", asset.mediaType);
    manifest.appendChild(item);
  }
  if (document.documentElement.getAttribute("version")?.startsWith("3")) {
    for (const item of elements(manifest, "item")) {
      const data = packageData.manifest.get(item.getAttribute("id"));
      if (!data || !changedPaths.has(data.path)) continue;
      const properties = new Set(item.getAttribute("properties")?.split(/\s+/).filter(Boolean));
      properties.add("svg");
      item.setAttribute("properties", [...properties].join(" "));
    }
  }
}

export function uniqueDocumentId(document, prefix) {
  const ids = documentIds(document);
  let id = prefix;
  let number = 1;
  while (ids.has(id)) id = `${prefix}-${++number}`;
  return id;
}

function documentIds(document) {
  const ids = new Set();
  for (const node of document.getElementsByTagName("*")) {
    for (const value of [node.getAttribute("id"), node.getAttributeNS("http://www.w3.org/XML/1998/namespace", "id")]) {
      if (value) ids.add(value);
    }
  }
  return ids;
}
