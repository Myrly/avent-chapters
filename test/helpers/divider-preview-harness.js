class Element {
  constructor() {
    this.style = { setProperty(name, value) { this[name] = value; } };
    this.listeners = {}; this.hidden = false; this.classes = new Set(); this.disabled = false;
  }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  get classList() { return { toggle: (name, on) => this.classes[on ? "add" : "delete"](name) }; }
}

export function previewHarness(overlayWorks) {
  const nodes = Object.fromEntries(["divider-card", "card-art", "card-overlay-shadow", "card-number",
    "overlay-error", "card-position", "card-previous", "card-next"].map((key) => [`[data-${key}]`, new Element()]));
  const previous = { document: globalThis.document, Image: globalThis.Image };
  globalThis.document = { querySelector: () => ({ querySelector: (key) => nodes[key] }) };
  globalThis.Image = class {
    async decode() { if (!overlayWorks) throw new Error("missing overlay"); }
  };
  return { nodes, restore: () => Object.assign(globalThis, previous) };
}
