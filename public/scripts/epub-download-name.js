import { downloadName } from "./download-name.js";

export function epubDownloadName(title, dayCount) {
  return downloadName(title, dayCount, "epub");
}
