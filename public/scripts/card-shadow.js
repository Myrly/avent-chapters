export function cardShadowColor(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new TypeError("Expected a six-digit hex color.");
  const channels = [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16) / 255);
  const lightness = (Math.max(...channels) + Math.min(...channels)) / 2;
  const target = lightness < 0.5 ? 1 - lightness / 2 : (1 - lightness) / 2;
  const chroma = 1 - Math.abs(2 * lightness - 1);
  const scale = chroma ? (1 - Math.abs(2 * target - 1)) / chroma : 0;
  return `#${channels.map((channel) =>
    Math.round((target + (channel - lightness) * scale) * 255).toString(16).padStart(2, "0")).join("")}`;
}
