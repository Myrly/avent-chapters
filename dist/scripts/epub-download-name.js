export function epubDownloadName(title, dayCount) {
  if (typeof title !== "string" || !Number.isSafeInteger(dayCount) || dayCount < 1) {
    throw new RangeError("A book title and day count are required.");
  }
  const cleaned = title.normalize("NFC")
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/gu, " ")
    .replace(/\s+/gu, " ").trim().replace(/^[.\s]+|[.\s]+$/gu, "");
  const suffix = `-${dayCount}d.epub`;
  const encoder = new TextEncoder();
  let name = "livrent-";
  for (const char of cleaned || "book") {
    if (encoder.encode(name + char + suffix).length > 200) break;
    name += char;
  }
  return `${name.replace(/[.\s]+$/u, "")}${suffix}`;
}
