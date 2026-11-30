export async function loadDividerGallery(container, status, getText, choose) {
  try {
    const response = await fetch("/assets/gallery/manifest.json");
    if (!response.ok) throw new Error(`Gallery request failed: ${response.status}`);
    const names = await response.json();
    if (!Array.isArray(names) || names.some((name) =>
      typeof name !== "string" || !/^[^/\\]+\.png$/i.test(name))) {
      throw new Error("Invalid gallery manifest");
    }
    if (!names.length) return showStatus(status, "design.empty_gallery", getText);
    for (const name of names) {
      const url = `/assets/gallery/${encodeURIComponent(name)}`;
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-pressed", "false");
      button.dataset.designName = name;
      const image = document.createElement("img");
      image.src = url;
      image.alt = "";
      const label = document.createElement("span");
      label.textContent = galleryName(name, getText());
      const key = `gallery.${name.replace(/\.png$/i, "")}`;
      if (Object.hasOwn(getText(), key)) label.dataset.i18n = key;
      button.append(image, label);
      button.addEventListener("click", () => choose(name, url));
      container.append(button);
    }
    status.hidden = true;
  } catch (error) {
    console.error("Unable to load divider gallery:", error);
    showStatus(status, "design.gallery_error", getText);
  }
}

function showStatus(node, key, getText) {
  node.dataset.i18n = key;
  node.textContent = getText()[key];
  node.hidden = false;
}
import { galleryName } from "./divider-gallery-name.js";

