import { storedRecord, zipRecordParts, zipEndRecord } from "../../src/services/epub/zip-write-record.js";

export function browserEpubFixture({
  nested = false, missingAnchor = false, navigation = true, preface = false, epub2 = false,
} = {}) {
  const container = `<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0">
    <rootfiles><rootfile full-path="OPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles>
  </container>`;
  const packageXml = `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
    <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
      <dc:identifier id="id">fixture</dc:identifier><dc:title>Fixture</dc:title>
      <dc:language>en</dc:language><meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>
    </metadata><manifest>
      <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
      <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
      <item id="chapter" href="text/chapter.xhtml" media-type="application/xhtml+xml"/>
      <item id="cover" href="cover.png" media-type="image/png"/>
    </manifest><spine toc="ncx"><itemref idref="chapter"/></spine></package>`;
  const links = `<li><a href="text/chapter.xhtml#one">One</a></li>
    <li><a href="text/chapter.xhtml#two">Two</a></li>`;
  const list = nested ? `<li><span>Part</span><ol>${links}</ol></li>` : links;
  const nav = `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
    <head><title>Contents</title></head><body><nav epub:type="toc"><ol>${list}</ol></nav></body></html>`;
  const points = `<navPoint id="one" playOrder="1"><navLabel><text>One</text></navLabel>
    <content src="text/chapter.xhtml#one"/></navPoint>
    <navPoint id="two" playOrder="2"><navLabel><text>Two</text></navLabel>
    <content src="text/chapter.xhtml#two"/></navPoint>`;
  const pointsList = nested ? `<navPoint id="part" playOrder="1"><navLabel><text>Part</text></navLabel>
    <content src="cover.png"/>${points.replace('playOrder="1"', 'playOrder="2"')
      .replace('playOrder="2"><navLabel><text>Two', 'playOrder="3"><navLabel><text>Two')}</navPoint>` : points;
  const ncx = `<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
    <head/><docTitle><text>Fixture</text></docTitle><navMap>${pointsList}</navMap></ncx>`;
  const chapter = `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Test</title></head>
    <body>${preface ? "<p>Preface text before the first chapter of this book.</p>" : ""}<h1 id="one">One</h1><p>First chapter text for reading.</p>
    <h1 ${missingAnchor ? "" : 'id="two"'}>Two</h1><p>Second chapter text for reading.</p></body></html>`;
  const entries = [
    ["mimetype", "application/epub+zip"], ["META-INF/container.xml", container],
    ["OPS/package.opf", epub2 ? packageXml.replace('version="3.0"', 'version="2.0"')
      .replace('<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>', "")
      .replace('<meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>', "") :
      navigation ? packageXml : packageXml.replace(' properties="nav"', "").replace(' toc="ncx"', "")
      .replace('<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>', "")],
    ["OPS/nav.xhtml", nav], ["OPS/toc.ncx", ncx], ["OPS/text/chapter.xhtml", chapter],
    ["OPS/cover.png", Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGP4DwQACfsD/fteaysAAAAASUVORK5CYII="), (char) => char.charCodeAt(0))],
  ];
  return makeBrowserZip(entries);
}

function makeBrowserZip(entries) {
  const encoder = new TextEncoder();
  const local = [], central = [];
  let offset = 0, centralSize = 0;
  for (const [name, content] of entries) {
    const parts = zipRecordParts(storedRecord(name, typeof content === "string" ? encoder.encode(content) : content), offset);
    local.push(...parts.local);
    central.push(...parts.central);
    offset += parts.local.reduce((size, item) => size + item.length, 0);
    centralSize += parts.central.reduce((size, item) => size + item.length, 0);
  }
  return new File([...local, ...central, zipEndRecord(entries.length, centralSize, offset)],
    "fixture.epub", { type: "application/epub+zip" });
}
