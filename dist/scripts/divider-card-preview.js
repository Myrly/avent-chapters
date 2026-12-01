import { decodeImage } from "./divider-image.js";
import { groupLabel, groupNumber } from "./card-groups.js";
import { artworkColor } from "./divider-color.js";
import { cardShadowColor } from "./card-shadow.js";

const OVERLAY_URL = "/assets/overlay.svg";

// getView() returns the artwork, overlay opacity, color controller, and card ratio.
export function initializeCardPreview(groups, getText, getView) {
  const root = document.querySelector("[data-card-preview]");
  const card = root.querySelector("[data-divider-card]");
  const art = root.querySelector("[data-card-art]");
  const overlayShadow = root.querySelector("[data-card-overlay-shadow]");
  const number = root.querySelector("[data-card-number]");
  const unavailable = root.querySelector("[data-overlay-error]");
  const position = root.querySelector("[data-card-position]");
  const previous = root.querySelector("[data-card-previous]");
  const next = root.querySelector("[data-card-next]");
  let index = 0;
  let overlayState = "loading";
  const colors = new Map();

  function getColor(artwork, view) {
    if (view.color.override()) return view.color.override();
    if (!artwork) return "#000000";
    const key = `${view.ratio}:${artwork.url}`;
    if (!colors.has(key)) {
      colors.set(key, { color: "#000000", pending: true });
      artworkColor(artwork.url, view.ratio).then((color) => {
        colors.set(key, { color });
      }).catch((failure) => {
        console.error("Unable to calculate artwork contrast color:", failure);
        colors.set(key, { color: "#000000", failed: true });
      }).finally(refresh);
    }
    return colors.get(key).color;
  }

  function refresh() {
    const text = getText();
    const group = groups[index];
    const view = getView();
    const artwork = view.artworkFor(index);
    card.hidden = overlayState !== "ready";
    unavailable.hidden = overlayState !== "missing";
    card.style.aspectRatio = String(view.ratio);
    art.hidden = !artwork;
    if (artwork) art.src = artwork.url;
    const color = getColor(artwork, view);
    const entry = artwork && colors.get(`${view.ratio}:${artwork.url}`);
    view.color.showAutomatic(color);
    view.color.showError(!view.color.override() && Boolean(entry?.failed));
    card.style.setProperty("--overlay-color", color);
    card.style.setProperty("--overlay-shadow-color", cardShadowColor(color));
    overlayShadow.style.opacity = String(view.opacity);
    number.style.opacity = String(view.opacity);
    number.textContent = groupNumber(group);
    number.classList.toggle("is-range", group.first !== group.last);
    position.textContent = text["design.card_label"]
      .replace("{index}", String(index + 1)).replace("{count}", String(groups.length))
      .replace("{days}", groupLabel(group, text));
    previous.disabled = index === 0;
    next.disabled = index === groups.length - 1;
  }
  function move(step) {
    index = Math.min(groups.length - 1, Math.max(0, index + step));
    refresh();
  }
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  decodeImage(OVERLAY_URL).then(() => {
    overlayState = "ready";
  }).catch((failure) => {
    console.warn("The divider overlay is unavailable:", failure);
    overlayState = "missing";
  }).finally(refresh);
  refresh();
  return { refresh };
}
