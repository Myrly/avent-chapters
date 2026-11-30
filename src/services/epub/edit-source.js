import { parseEpubFile, readPackagePath } from "./parse.js";
import { openZipArchive } from "./zip-archive.js";
import { parsePackageDocument } from "./package-document.js";
import { parseXmlDocument } from "./xml.js";
import { EpubParseError } from "./errors.js";

export async function openEditingSource(blob, book) {
  if (!(blob instanceof Blob)) throw new EpubParseError("missingSource");
  const file = new File([blob], blob.name || `${book.title}.epub`, { type: "application/epub+zip" });
  const parsed = await parseEpubFile(file);
  validateSourceBook(book, parsed.book);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const archive = await openZipArchive(bytes);
  const packagePath = await readPackagePath(archive, parseXmlDocument);
  const packageDocument = parseXmlDocument(await archive.readText(packagePath), packagePath);
  const packageData = parsePackageDocument(packageDocument, packagePath);
  return { bytes, archive, packagePath, packageDocument, packageData };
}

export function validateSourceBook(book, original) {
  if (book.source !== "epub" || book.characterCount !== original.characterCount ||
      book.title !== original.title || book.author !== original.author) {
    throw new EpubParseError("sourceMismatch");
  }
  const originalSections = new Map(original.sections.map((section) => [section.id, section]));
  const seen = new Set();
  for (const section of book.sections) {
    const source = originalSections.get(section.id);
    const offset = section.epubOffset;
    const originalOffset = source?.epubOffset;
    if (!source || seen.has(section.id) || !offset ||
        offset.spineIndex !== originalOffset?.spineIndex ||
        offset.characterOffset !== originalOffset?.characterOffset ||
        offset.fragment !== originalOffset?.fragment || offset.progress !== originalOffset?.progress) {
      throw new EpubParseError("sourceMismatch");
    }
    seen.add(section.id);
  }
}
