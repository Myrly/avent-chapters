const CARD_BACKGROUND = [255, 248, 251];
const MAX_PALETTE_COLORS = 8;

export function mostVisibleColor(pixels, imagePixels = pixels) {
  const sums = [0, 0, 0];
  const count = pixels.length / 4;
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    for (let channel = 0; channel < 3; channel += 1) {
      sums[channel] += pixels[i + channel] * alpha + CARD_BACKGROUND[channel] * (1 - alpha);
    }
  }
  if (!count) throw new Error("Cannot calculate a color without image pixels.");
  return ["#000000", "#ffffff", ...dominantColors(imagePixels)].reduce((best, color) =>
    distance(color, sums, count) > distance(best, sums, count) ? color : best);
}

function dominantColors(pixels) {
  const bins = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    if (!alpha) continue;
    const rgb = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const key = rgb.map((value) => value >> 5).join(",");
    const bin = bins.get(key) || { weight: 0, sums: [0, 0, 0] };
    bin.weight += alpha;
    rgb.forEach((value, channel) => { bin.sums[channel] += value * alpha; });
    bins.set(key, bin);
  }
  const ranked = [...bins.values()].sort((a, b) => b.weight - a.weight);
  if (!ranked.length) return [];
  return ranked.filter((bin) => bin.weight >= ranked[0].weight * 0.1)
    .slice(0, MAX_PALETTE_COLORS)
    .map((bin) => `#${bin.sums.map((sum) => Math.round(sum / bin.weight).toString(16).padStart(2, "0")).join("")}`);
}

function distance(color, sums, count) {
  return [1, 3, 5].reduce((total, offset, channel) => {
    const difference = parseInt(color.slice(offset, offset + 2), 16) - sums[channel] / count;
    return total + difference * difference;
  }, 0);
}

export async function artworkColor(url, ratio) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height || !Number.isFinite(ratio) || ratio <= 0) throw new Error("Invalid artwork dimensions.");
  const cropWidth = Math.min(width, height * ratio);
  const cropHeight = Math.min(height, width / ratio);
  const sampleWidth = cropWidth * 0.6;
  const sampleHeight = cropHeight * Math.min(1, 0.6 * ratio * 419.25 / 297.75);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is unavailable for artwork color analysis.");
  context.drawImage(image, 0, 0, width, height, 0, 0, 64, 64);
  const imagePixels = context.getImageData(0, 0, 64, 64).data;
  context.clearRect(0, 0, 64, 64);
  context.drawImage(image, (width - sampleWidth) / 2, (height - sampleHeight) / 2,
    sampleWidth, sampleHeight, 0, 0, 64, 64);
  return mostVisibleColor(context.getImageData(0, 0, 64, 64).data, imagePixels);
}
