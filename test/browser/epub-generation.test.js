import { browserEpubFixture } from "../helpers/browser-epub-fixture.js";
import { parseEpubFile } from "../../src/services/epub/parse.js";
import { calculateEpubDivision } from "../../src/services/epub/divide.js";
import { generateEditedEpub } from "../../src/services/epub/generate.js";
import { openZipArchive } from "../../src/services/epub/zip-archive.js";
import { runAdditionalGenerationTests } from "./epub-generation-extra.js";
import { runRevisionTests } from "./epub-revisions.test.js";
export async function runBrowserGenerationTests() {
  const overlay = await (await fetch("/overlay.svg")).text();
  const image = new Uint8Array(await (await fetch("/artworks/snow_lake.png")).arrayBuffer());
  const source = browserEpubFixture();
  const originalBytes = new Uint8Array(await source.arrayBuffer());
  const parsed = await parseEpubFile(source);
  parsed.book.dayCount = 2;
  const days = calculateEpubDivision(parsed.book);
  const designs = days.map((day) => ({
    color: day.day === 1 ? "#123456" : "#ffffff", opacity: 0.4, ratio: 105 / 148,
    label: `Day ${day.day}`, image: { id: "art", bytes: image },
  }));
  const output = await generateEditedEpub({ source, book: parsed.book, days, designs, overlay });
  const zip = await openZipArchive(await output.arrayBuffer());
  const reparsed = await parseEpubFile(new File([output], "generated.epub"));
  check(reparsed.book.title === "Fixture" && reparsed.hasHeadings, "generated EPUB parsing");
  check(zip.entries[0].name === "mimetype" && zip.entries[0].method === 0, "mimetype");
  const originalZip = await openZipArchive(originalBytes);
  check(zip.entries.find((entry) => entry.name === "OPS/cover.png").checksum ===
    originalZip.entries.find((entry) => entry.name === "OPS/cover.png").checksum, "original resource");
  const chapter = xml(await zip.readText("OPS/text/chapter.xhtml"));
  const headings = [...chapter.getElementsByTagNameNS("*", "h1")];
  check(headings[0].previousElementSibling.id === "livrent-day-1", "first separator placement");
  check(headings[1].previousElementSibling.id === "livrent-day-2", "second separator placement");
  const cards = [...chapter.getElementsByTagNameNS("*", "section")];
  check(cards[0].textContent === "1" && cards[1].textContent === "2", "day labels");
  check(cards[0].getElementsByTagNameNS("*", "image").length === 2, "card images");
  check(cards[0].getElementsByTagNameNS("*", "text")[0].getAttribute("opacity") === "0.4", "opacity");
  const shadow = cards[0].getElementsByTagNameNS("*", "text")[0].getAttribute("style");
  check(shadow.includes("3.125px 3.125px 9.375px #") &&
    shadow === cards[0].getElementsByTagNameNS("*", "image")[1].getAttribute("style"), "matching shadows");
  check(cards[1].getElementsByTagNameNS("*", "text")[0].getAttribute("style").endsWith("#000000)"), "white shadow");
  const opf = xml(await zip.readText("OPS/package.opf"));
  const originalOpf = xml(await originalZip.readText("OPS/package.opf"));
  for (const selector of ["manifest > item", "spine > itemref"]) {
    const attribute = selector.endsWith("itemref") ? "idref" : "id";
    const originalIds = [...originalOpf.querySelectorAll(selector)].map((item) => item.getAttribute(attribute));
    const generatedIds = new Set([...opf.querySelectorAll(selector)].map((item) => item.getAttribute(attribute)));
    check(originalIds.every((id) => generatedIds.has(id)), `original ${selector} entries`);
  }
  check(opf.querySelector('item[id="chapter"]').getAttribute("properties").includes("svg"), "SVG property");
  check(opf.querySelector('itemref[idref="chapter"]'), "original spine");
  check(zip.has("OPS/livrent/art-1.png") && zip.has("OPS/livrent/overlay-2.svg"), "bundled artwork");
  check((await zip.readText("OPS/livrent/overlay-1.svg")).includes("#123456"), "recolored overlay");
  const nav = xml(await zip.readText("OPS/nav.xhtml"));
  const anchors = [...nav.getElementsByTagNameNS("*", "a")];
  check(anchors.map((node) => node.textContent).join(",") === "Day 1,One,Day 2,Two", "EPUB 3 navigation");
  const ncx = xml(await zip.readText("OPS/toc.ncx"));
  const points = [...ncx.getElementsByTagNameNS("*", "navPoint")];
  check(points.length === 4 && points.every((point, index) =>
    point.getAttribute("playOrder") === String(index + 1)), "EPUB 2 navigation");
  const after = new Uint8Array(await source.arrayBuffer());
  check(originalBytes.every((byte, index) => byte === after[index]), "source unchanged");
  await runFailures(source, parsed.book, days, designs, overlay);
  await runNestedAndSynthetic(overlay, image);
  await runAdditionalGenerationTests(overlay, image);
  await runRevisionTests(overlay);
  return "EPUB generation, navigation, assets, placement, and failures passed";
}

async function runFailures(source, book, days, designs, overlay) {
  const changed = { ...book, characterCount: book.characterCount + 1 };
  await rejects("sourceMismatch", () => generateEditedEpub({ source, book: changed, days, designs, overlay }));
  const missing = browserEpubFixture({ missingAnchor: true });
  const parsed = await parseEpubFile(missing);
  parsed.book.dayCount = 1;
  parsed.book.sections = parsed.book.sections.filter((section) => section.epubOffset.fragment === "two");
  const invalidDays = calculateEpubDivision(parsed.book);
  await rejects("invalidSeparatorLocation", () => generateEditedEpub({
    source: missing, book: parsed.book, days: invalidDays, designs: designs.slice(0, 1), overlay,
  }));
  const noNav = browserEpubFixture({ navigation: false });
  const noNavBook = (await parseEpubFile(noNav)).book;
  noNavBook.dayCount = 1;
  await rejects("unsupportedNavigation", () => generateEditedEpub({
    source: noNav, book: noNavBook, days: calculateEpubDivision(noNavBook),
    designs: designs.slice(0, 1), overlay,
  }));
}

async function runNestedAndSynthetic(overlay, image) {
  for (const options of [{ nested: true }, { preface: true }]) {
    const source = browserEpubFixture(options);
    const book = (await parseEpubFile(source)).book;
    book.dayCount = options.preface ? 3 : 2;
    const days = calculateEpubDivision(book);
    const groups = days.filter((day) => day.day === day.groupStartDay);
    check(groups.length === book.dayCount, "test fixture boundaries");
    const designs = groups.map((day) => ({
      color: "#000000", opacity: 1, ratio: 105 / 148, label: `Day ${day.day}`,
      image: { id: "art", bytes: image },
    }));
    const output = await generateEditedEpub({ source, book, days, designs, overlay });
    const archive = await openZipArchive(await output.arrayBuffer());
    const nav = xml(await archive.readText("OPS/nav.xhtml"));
    const labels = [...nav.getElementsByTagNameNS("*", "a")].map((anchor) => anchor.textContent);
    check(labels.filter((label) => label.startsWith("Day ")).length === groups.length, "nested/synthetic nav");
    const ncx = xml(await archive.readText("OPS/toc.ncx"));
    const points = [...ncx.getElementsByTagNameNS("*", "navPoint")];
    check(points.every((point, index) => point.getAttribute("playOrder") === String(index + 1)),
      "nested/synthetic NCX order");
  }
}

function xml(source) { return new DOMParser().parseFromString(source, "application/xml"); }
function check(condition, message) { if (!condition) throw new Error(`Failed: ${message}`); }
async function rejects(code, operation) {
  try { await operation(); } catch (error) {
    if (error.code === code) return;
    throw error;
  }
  throw new Error(`Expected ${code}`);
}
