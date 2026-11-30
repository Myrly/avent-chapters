import { resolveArchiveReference } from "./archive-path.js";
import { attribute, elements } from "./xml.js";
import { relativeEpubPath } from "./edit-paths.js";
import { uniqueDocumentId } from "./edit-package.js";
import { EpubParseError } from "./errors.js";
import { updateNcxMetadata } from "./edit-ncx-metadata.js";

export function updateEpub3Navigation(document, path, boundaries) {
  const nav = elements(document, "nav").find((node) =>
    attribute(node, "type").split(/\s+/).includes("toc"));
  if (!nav) throw new EpubParseError("unsupportedNavigation");
  const links = elements(nav, "a");
  const starts = findStarts(links, path, boundaries, (node) => attribute(node, "href"));
  const points = starts.map((node) => node.parentNode);
  if (points.some((point) => point?.localName !== "li")) throw new EpubParseError("unsupportedNavigation");
  wrapGroups(points, boundaries, (boundary) => {
    const li = document.createElementNS(nav.namespaceURI, "li");
    const anchor = document.createElementNS(nav.namespaceURI, "a");
    anchor.setAttribute("href", link(path, boundary));
    anchor.textContent = boundary.label;
    const list = document.createElementNS(nav.namespaceURI, "ol");
    li.append(anchor, list);
    return { wrapper: li, children: list };
  });
}

export function updateEpub2Navigation(document, path, boundaries) {
  const navMap = elements(document, "navMap")[0];
  if (!navMap) throw new EpubParseError("unsupportedNavigation");
  const points = elements(navMap, "navPoint");
  const starts = findStarts(points, path, boundaries, (point) =>
    attribute(elements(point, "content")[0], "src"));
  const added = [];
  wrapGroups(starts, boundaries, (boundary, start) => {
    const point = document.createElementNS(navMap.namespaceURI, "navPoint");
    point.setAttribute("id", uniqueDocumentId(document, `livrent-nav-${boundary.firstDay}`));
    const label = document.createElementNS(navMap.namespaceURI, "navLabel");
    const text = document.createElementNS(navMap.namespaceURI, "text");
    text.textContent = boundary.label;
    label.appendChild(text);
    const content = document.createElementNS(navMap.namespaceURI, "content");
    content.setAttribute("src", link(path, boundary));
    point.append(label, content);
    added.push({ point, start });
    return { wrapper: point, children: point };
  });
  updateNcxMetadata(document, navMap, points, added);
}

function findStarts(nodes, path, boundaries, getHref) {
  let after = -1;
  return boundaries.map((boundary, boundaryIndex) => {
    const index = nodes.findIndex((node, position) => {
      if (position < after ||
          position === after && !boundaries[boundaryIndex - 1]?.synthetic) return false;
      const href = getHref(node);
      if (!href) return false;
      const location = resolveArchiveReference(path, href);
      return !location.external && location.path === boundary.path &&
        (!boundary.fragment || location.fragment === boundary.fragment);
    });
    if (index < 0) throw new EpubParseError("unsupportedNavigation");
    after = index;
    return nodes[index];
  });
}

function wrapGroups(points, boundaries, createWrapper) {
  const parent = points[0]?.parentNode;
  if (!parent || points.some((point) => point.parentNode !== parent) ||
      points.some((point, index) => index > 0 && point === points[index - 1] &&
        !boundaries[index - 1].synthetic)) throw new EpubParseError("unsupportedNavigation");
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[index + 1] || null;
    const { wrapper, children } = createWrapper(boundaries[index], start);
    parent.insertBefore(wrapper, start);
    if (start === end && children !== wrapper) wrapper.removeChild(children);
    let node = start;
    while (node && node !== end) {
      const next = node.nextSibling;
      if (node.nodeType === 1 && node.localName !== start.localName) {
        throw new EpubParseError("unsupportedNavigation");
      }
      children.appendChild(node);
      node = next;
    }
    if (end && node !== end) throw new EpubParseError("unsupportedNavigation");
  }
}

function link(path, boundary) {
  return `${relativeEpubPath(path, boundary.path)}#${encodeURIComponent(boundary.id)}`;
}
