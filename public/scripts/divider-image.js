const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

export async function isPngFile(file) {
  if (file.type !== "image/png") return false;
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  return bytes.length === PNG_SIGNATURE.length && PNG_SIGNATURE.every((byte, index) => bytes[index] === byte);
}

export async function decodeImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
}
