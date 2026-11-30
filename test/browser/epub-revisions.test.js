import { browserEpubFixture } from "../helpers/browser-epub-fixture.js";
import { parseEpubFile } from "../../src/services/epub/parse.js";
import { calculateEpubDivision } from "../../src/services/epub/divide.js";
import { generateEditedEpub } from "../../src/services/epub/generate.js";
import { openZipArchive } from "../../src/services/epub/zip-archive.js";
import { rewriteEpubArchive } from "../../src/services/epub/zip-rewrite.js";

export async function runRevisionTests(overlay) {
  const source = await revisionFixture();
  const book = (await parseEpubFile(source)).book;
  book.dayCount = 2;
  const days = calculateEpubDivision(book);
  const label = 'Day <one> & "two"';
  const designs = days.map(() => ({ color: "#123456", opacity: 1, ratio: 1, label, image: null }));
  const output = await generateEditedEpub({ source, book, days, designs, overlay });
  const archive = await openZipArchive(await output.arrayBuffer());
  const opf = xml(await archive.readText("OPS/package.opf"));
  checkUniqueIds(opf, "package IDs");
  check(!opf.querySelector('item[id="livrent-asset-1"]'), "metadata ID reserved");
  const chapter = xml(await archive.readText("OPS/text/chapter.xhtml"));
  checkUniqueIds(chapter, "XHTML IDs");
  const card = chapter.getElementById("livrent-day-1-2");
  check(card?.getAttribute("aria-label") === label, "escaped XHTML label and xml:id collision");
  const ncx = xml(await archive.readText("OPS/toc.ncx"));
  checkUniqueIds(ncx, "NCX IDs");
  const points = [...ncx.getElementsByTagNameNS("*", "navPoint")];
  check(points.map((point) => point.getAttribute("playOrder")).join(",") === "1,2,3,4",
    "NCX inserted ordering");
  check(ncx.querySelector("pageTarget").getAttribute("playOrder") === "4", "page target order preserved");
  check(ncx.querySelector("navTarget").getAttribute("playOrder") === "2", "nav target order preserved");
  check(ncx.querySelector('meta[name="dtb:depth"]').getAttribute("content") === "2", "NCX depth");
  check(points[0].querySelector("text").textContent === label, "escaped NCX label");
  const nav = xml(await archive.readText("OPS/nav.xhtml"));
  check(nav.querySelector("a").textContent === label, "escaped navigation label");
  await checkRepeatedTarget(overlay);
  const invalid = await revisionFixture(true);
  const invalidBook = (await parseEpubFile(invalid)).book;
  invalidBook.dayCount = 2;
  try {
    await generateEditedEpub({ source: invalid, book: invalidBook,
      days: calculateEpubDivision(invalidBook), designs, overlay });
  } catch (error) {
    if (error.code === "unsupportedNavigation") return;
    throw error;
  }
  throw new Error("Missing auxiliary playOrder should be rejected");
}

async function checkRepeatedTarget(overlay) {
  const source = await revisionFixture(false, true);
  const book = (await parseEpubFile(source)).book;
  book.dayCount = 2;
  const days = calculateEpubDivision(book);
  const designs = days.map(() => ({ color: "#000000", opacity: 1, ratio: 1, label: "Day", image: null }));
  const output = await generateEditedEpub({ source, book, days, designs, overlay });
  const archive = await openZipArchive(await output.arrayBuffer());
  const ncx = xml(await archive.readText("OPS/toc.ncx"));
  const first = ncx.querySelector('navPoint[id="livrent-nav-1"]');
  const repeated = ncx.querySelector('navPoint[id="repeat"]');
  check(first.getAttribute("playOrder") === repeated.getAttribute("playOrder"),
    "repeated NCX target keeps shared playOrder");
}

async function revisionFixture(invalid = false, repeat = false) {
  const source = browserEpubFixture();
  const zip = await openZipArchive(await source.arrayBuffer());
  const opf = (await zip.readText("OPS/package.opf"))
    .replace("<dc:title>", '<dc:title id="livrent-asset-1">');
  const chapter = (await zip.readText("OPS/text/chapter.xhtml"))
    .replace('<h1 id="one">', '<span xml:id="livrent-day-1"></span><h1 id="one">');
  let ncx = (await zip.readText("OPS/toc.ncx"))
    .replace("<head/>", '<head><meta name="dtb:depth" content="1"/></head>')
    .replace('id="one" playOrder="1"', 'id="livrent-nav-1" playOrder="1"');
  if (repeat) {
    ncx = ncx.replace('<navPoint id="two"', `<navPoint id="repeat" playOrder="1">
      <navLabel><text>One again</text></navLabel><content src="text/chapter.xhtml#one"/></navPoint>
      <navPoint id="two"`);
  } else ncx = ncx
    .replace("</navMap>", `</navMap><pageList><navLabel><text>Pages</text></navLabel>
      <pageTarget id="page" type="normal" value="1" ${invalid ? "" : 'playOrder="2"'}>
      <navLabel><text>1</text></navLabel><content src="text/chapter.xhtml#two"/></pageTarget>
      </pageList><navList><navLabel><text>Extras</text></navLabel>
      <navTarget id="target" playOrder="1"><navLabel><text>One</text></navLabel>
      <content src="text/chapter.xhtml#one"/></navTarget></navList>`);
  const encoder = new TextEncoder();
  const changes = new Map([
    ["OPS/package.opf", encoder.encode(opf)],
    ["OPS/text/chapter.xhtml", encoder.encode(chapter)],
    ["OPS/toc.ncx", encoder.encode(ncx)],
  ]);
  return new File([await rewriteEpubArchive(await source.arrayBuffer(), changes)], "revision.epub");
}

function xml(source) { return new DOMParser().parseFromString(source, "application/xml"); }
function check(condition, message) { if (!condition) throw new Error(`Failed: ${message}`); }
function checkUniqueIds(document, message) {
  const ids = [...document.getElementsByTagName("*")].flatMap((node) =>
    [node.getAttribute("id"), node.getAttributeNS("http://www.w3.org/XML/1998/namespace", "id")].filter(Boolean));
  check(ids.length === new Set(ids).size, message);
}
