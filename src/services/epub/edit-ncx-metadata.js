import { elements } from "./xml.js";
import { EpubParseError } from "./errors.js";

export function updateNcxMetadata(document, navMap, originalPoints, added) {
  const auxiliary = [...elements(document, "pageTarget"), ...elements(document, "navTarget")];
  const original = [...originalPoints, ...auxiliary];
  if (original.every(hasValidOrder)) updateOrdersWithTargets(original, added);
  else if (auxiliary.length) throw new EpubParseError("unsupportedNavigation");
  else elements(navMap, "navPoint").forEach((point, index) => {
    point.setAttribute("playOrder", String(index + 1));
  });
  const meta = elements(document, "meta").find((node) => node.getAttribute("name") === "dtb:depth");
  if (meta) {
    const depth = Math.max(...elements(navMap, "navPoint").map((point) => pointDepth(point, navMap)));
    meta.setAttribute("content", String(depth));
  }
}

function updateOrdersWithTargets(original, added) {
  const byOrder = new Map();
  for (const point of original) {
    const order = Number(point.getAttribute("playOrder"));
    if (!byOrder.has(order)) byOrder.set(order, []);
    byOrder.get(order).push(point);
  }
  let next = 1;
  for (const order of [...byOrder.keys()].sort((a, b) => a - b)) {
    const nodes = byOrder.get(order);
    for (const { point, start } of added) {
      if (nodes.includes(start)) point.setAttribute("playOrder", String(next++));
    }
    for (const node of nodes) node.setAttribute("playOrder", String(next));
    next += 1;
  }
}

function hasValidOrder(node) {
  const value = node.getAttribute("playOrder");
  const order = Number(value);
  return /^[0-9]+$/.test(value || "") && Number.isSafeInteger(order) && order > 0;
}

function pointDepth(point, navMap) {
  let depth = 0;
  for (let node = point; node && node !== navMap; node = node.parentNode) {
    if (node.localName === "navPoint") depth += 1;
  }
  return depth;
}
