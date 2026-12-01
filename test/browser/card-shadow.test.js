import { overlayPng } from "/scripts/pdf-overlay.js";

export async function runCardShadowTests() {
  for (const [color, shadowTest] of [
    ["#000000", (r, g, b) => r > 240 && g > 240 && b > 240],
    ["#ffffff", (r, g, b) => r < 15 && g < 15 && b < 15],
    ["#800000", (r, g, b) => r > 240 && g > 160 && b > 160],
  ]) {
    const bytes = await overlayPng({ width: 105 }, { first: 1, last: 1 }, color, 1);
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    image.close();
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let shadowPixels = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] && shadowTest(pixels[i], pixels[i + 1], pixels[i + 2])) shadowPixels += 1;
    }
    if (shadowPixels < 100) throw new Error(`Missing contrasting PDF shadow for ${color}`);
  }
  return "PDF overlay renders contrasting white, black and colored shadows";
}
