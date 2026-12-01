import { generateCardPdf, effectiveDpi } from "/scripts/pdf-layout.js";
import { printLayout } from "/scripts/print-layout.js";
import { cardGroups } from "/scripts/card-groups.js";

export async function runPdfLayoutTests() {
  const layout = printLayout("a5", "", "", "", { columns: 1, rows: 2 });
  const days = [
    { day: 1, groupStartDay: 1, groupEndDay: 2 },
    { day: 2, groupStartDay: 1, groupEndDay: 2 },
    { day: 3, groupStartDay: 3, groupEndDay: 3 },
    { day: 4, groupStartDay: 4, groupEndDay: 4 },
  ];
  const design = { selection: { forCard: () => ({ id: "art", url: "/assets/gallery/autumn_leaves.png" }) },
    color: { override: () => "#abcdef" }, opacity: () => 0.4 };
  const result = await generateCardPdf(layout, cardGroups(days), design);
  const pdf = await PDFLib.PDFDocument.load(result.bytes);
  check(pdf.getPageCount() === 2, "multipage groups");
  check(Math.abs(pdf.getPage(0).getWidth() - 210 * 72 / 25.4) < 0.001, "A4 width");
  check(Math.abs(pdf.getPage(0).getHeight() - 297 * 72 / 25.4) < 0.001, "A4 height");
  const content = pdf.getPages().map((page) => {
    const stream = pdf.context.lookup(page.node.Contents().get(0));
    return new TextDecoder().decode(PDFLib.decodePDFRawStream(stream).decode());
  });
  check(content.map((page) => (page.match(/\nW\nn\n/g) || []).length).join(",") === "2,1", "card clips");
  check(content[0].includes("0 1 -1 0"), "rotation");
  const images = pdf.context.enumerateIndirectObjects().map(([, object]) => object)
    .filter((object) => object instanceof PDFLib.PDFRawStream &&
      object.dict.get(PDFLib.PDFName.of("Subtype"))?.toString() === "/Image");
  check(images.some((image) => image.dict.get(PDFLib.PDFName.of("Width")).asNumber() === 1240 &&
    image.dict.get(PDFLib.PDFName.of("Height")).asNumber() === 1748), "original image resolution");
  check(Math.abs(result.minimumDpi - effectiveDpi(1240, 1748, 148, 210)) < 0.001, "effective DPI");
  return "PDF pagination, A4 size, crop bounds, rotation and original artwork passed";
}

function check(value, label) { if (!value) throw new Error(`Failed: ${label}`); }
