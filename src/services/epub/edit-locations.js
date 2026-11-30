import { attribute, elements } from "./xml.js";
import { EpubParseError } from "./errors.js";

export function locateSeparator(document, boundary, spineStart) {
  const body = elements(document, "body")[0];
  if (!body) throw new EpubParseError("invalidSeparatorLocation");
  let target = body;
  if (boundary.fragment) {
    const matches = [body, ...elements(body, "*")].filter((node) =>
      attribute(node, "id") === boundary.fragment || attribute(node, "name") === boundary.fragment);
    if (matches.length !== 1) throw new EpubParseError("invalidSeparatorLocation");
    target = matches[0];
  }
  const offset = textBefore(body, target);
  if (offset === null || spineStart + offset !== boundary.characterOffset) {
    throw new EpubParseError("invalidSeparatorLocation");
  }
  if (!boundary.fragment && offset !== 0) throw new EpubParseError("invalidSeparatorLocation");
  if (target === body) return { body, before: body.firstChild };
  if (!["body", "section", "div", "article", "main"].includes(target.parentNode?.localName)) {
    throw new EpubParseError("invalidSeparatorLocation");
  }
  return { body: target.parentNode, before: target };
}

function textBefore(root, target) {
  let total = 0;
  let found = false;
  function visit(node) {
    if (node === target) { found = true; return; }
    if (node.nodeType === 3) { total += node.nodeValue.length; return; }
    for (const child of node.childNodes) {
      visit(child);
      if (found) return;
    }
  }
  visit(root);
  return found ? total : null;
}
