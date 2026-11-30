export function galleryName(name, text) {
  const stem = name.replace(/\.png$/i, "");
  const label = text[`gallery.${stem}`];
  if (label) return label;
  const words = stem.replace(/[_-]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : name;
}
