import { groupNumber } from "./card-groups.js";
import { cardShadowColor } from "./card-shadow.js";

export const OVERLAY_DPI = 200;

export async function overlayPng(layout, group, color, opacity) {
  const width = Math.ceil(layout.width / 25.4 * OVERLAY_DPI);
  const maskWidth = Math.ceil(width * 0.6);
  const maskHeight = Math.ceil(maskWidth * 419.25 / 297.75);
  const padding = Math.ceil(width * 0.04);
  const canvas = document.createElement("canvas");
  canvas.width = maskWidth + 2 * padding;
  canvas.height = maskHeight + 2 * padding;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable.");
  const image = new Image();
  image.src = "/assets/overlay.svg";
  await image.decode();
  const mask = document.createElement("canvas");
  mask.width = maskWidth;
  mask.height = maskHeight;
  const maskCtx = mask.getContext("2d");
  if (!maskCtx) throw new Error("Canvas is unavailable.");
  maskCtx.drawImage(image, 0, 0, mask.width, mask.height);
  maskCtx.globalCompositeOperation = "source-in";
  maskCtx.fillStyle = color;
  maskCtx.fillRect(0, 0, mask.width, mask.height);
  ctx.globalAlpha = opacity;
  ctx.shadowColor = cardShadowColor(color);
  ctx.shadowOffsetX = ctx.shadowOffsetY = width / 320;
  ctx.shadowBlur = width * 3 / 320;
  ctx.drawImage(mask, padding, padding);
  const range = group.first !== group.last;
  ctx.font = `900 ${width * (range ? 0.1 : 0.18)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(groupNumber(group), canvas.width / 2, canvas.height / 2, width * 0.6);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Unable to create card overlay.");
  canvas.width = canvas.height = mask.width = mask.height = 0;
  return new Uint8Array(await blob.arrayBuffer());
}
