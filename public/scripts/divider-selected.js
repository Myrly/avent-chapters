import { galleryName } from "./divider-gallery-name.js";

export function renderSelectedList(list, emptyNode, items, text, onRemove) {
  emptyNode.hidden = items.length > 0;
  list.replaceChildren(...items.map((item) => {
    const row = document.createElement("li");
    const name = document.createElement("span");
    const displayName = item.preset ? galleryName(item.preset, text) : item.name;
    name.textContent = displayName;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button button-secondary button-small";
    remove.textContent = text["design.remove"];
    remove.setAttribute("aria-label", text["design.remove_named"].replace("{name}", displayName));
    remove.addEventListener("click", () => onRemove(item.id));
    row.append(name, remove);
    return row;
  }));
}
