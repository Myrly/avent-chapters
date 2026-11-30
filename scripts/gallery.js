import { copyFile, mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export async function buildGallery(source, destination) {
  let entries;
  try {
    entries = await readdir(source, { withFileTypes: true });
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    entries = [];
  }
  const names = entries.filter((entry) => entry.isFile() && /\.png$/i.test(entry.name))
    .map((entry) => entry.name).sort();
  await mkdir(destination, { recursive: true });
  for (const name of names) await copyFile(join(source, name), join(destination, name));
  await writeFile(join(destination, "manifest.json"), JSON.stringify(names));
}

export async function copyOverlay(source, destination) {
  try {
    await copyFile(source, destination);
    return true;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return false;
  }
}
