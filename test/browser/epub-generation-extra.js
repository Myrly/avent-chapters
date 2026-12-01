import { browserEpubFixture } from "../helpers/browser-epub-fixture.js";
import { parseEpubFile } from "../../src/services/epub/parse.js";
import { calculateEpubDivision } from "../../src/services/epub/divide.js";
import { generateEditedEpub } from "../../src/services/epub/generate.js";
import { openZipArchive } from "../../src/services/epub/zip-archive.js";

export async function runAdditionalGenerationTests(overlay, image) {
  for (const epub2 of [false, true]) {
    const source = browserEpubFixture({ epub2 });
    const book = (await parseEpubFile(source)).book;
    book.dayCount = 8;
    const days = calculateEpubDivision(book);
    const groups = days.filter((day) => day.day === day.groupStartDay);
    check(groups.some((day) => day.groupEndDay > day.groupStartDay), "multi-day group fixture");
    const designs = groups.map((group) => ({
      color: "#123456", opacity: 0.5, ratio: 105 / 148,
      label: `Days ${group.groupStartDay}–${group.groupEndDay}`, image: { id: "art", bytes: image },
    }));
    const output = await generateEditedEpub({ source, book, days, designs, overlay });
    const zip = await openZipArchive(await output.arrayBuffer());
    const chapter = xml(await zip.readText("OPS/text/chapter.xhtml"));
    const cards = [...chapter.querySelectorAll('[id^="livrent-day-"]')];
    check(cards.length === groups.length, "one card per multi-day group");
    const opf = xml(await zip.readText("OPS/package.opf"));
    check(opf.querySelector('item[id="chapter"]') && opf.querySelector('itemref[idref="chapter"]'),
      "original manifest and spine preserved");
    check((await parseEpubFile(new File([output], "generated.epub"))).hasHeadings,
      "generated EPUB reparses");
    if (epub2) {
      check(cards.every((card) => card.localName === "div" &&
        card.querySelector('object[type="image/svg+xml"]')), "EPUB 2 XHTML card");
      const svg = xml(await zip.readText("OPS/livrent/card-1.svg"));
      check(svg.documentElement.localName === "svg" && svg.querySelector("text").textContent.includes("–"),
        "EPUB 2 external SVG range");
      check(svg.querySelector("text").getAttribute("style").includes("#d4e5f6") &&
        svg.getElementsByTagNameNS("*", "image")[1].getAttribute("style").includes("#d4e5f6"),
      "EPUB 2 text and overlay shadows");
      check([...opf.getElementsByTagNameNS("*", "item")].some((item) =>
        item.getAttribute("href") === "livrent/card-1.svg"), "EPUB 2 SVG manifest");
    }
  }
}

function xml(source) { return new DOMParser().parseFromString(source, "application/xml"); }
function check(condition, message) { if (!condition) throw new Error(`Failed: ${message}`); }
