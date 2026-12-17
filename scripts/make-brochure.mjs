// Builds public/brochure.pdf: a one-page dummy brochure (the brief allows a dummy).
import { writeFileSync } from "node:fs";

const esc = (s) => s.replace(/[\\()]/g, (c) => "\\" + c);
const lines = [
  ["F2", 26, 72, 740, "Jumeirah American Clinic"],
  ["F1", 13, 72, 716, "Quality Care and Innovation Redefined"],
  ["F2", 16, 72, 660, "A more personal approach to your health."],
  ["F1", 12, 72, 636, "Thoughtful care, experienced specialists and advanced medical expertise,"],
  ["F1", 12, 72, 620, "brought together around your individual needs, goals and wellbeing."],
  ["F2", 14, 72, 576, "Our services"],
  ["F1", 12, 90, 554, "- Women's Health"],
  ["F1", 12, 90, 536, "- Men's Health"],
  ["F1", 12, 90, 518, "- General Medicine"],
  ["F1", 12, 90, 500, "- Wellness"],
  ["F1", 12, 90, 482, "- Fibroid Clinic"],
  ["F2", 14, 72, 440, "Our branches"],
  // Same lines as the footer Branches column in Figma
  ["F2", 12, 90, 418, "Al Wasl branch"],
  ["F1", 12, 90, 402, "Dubai Healthcare City branch"],
  ["F2", 12, 90, 378, "Al Manara, Al Wasl Rd"],
  ["F1", 12, 90, 362, "Al Razi Building 64, Block F,"],
  ["F2", 12, 90, 338, "Dubai, UAE"],
  ["F1", 12, 90, 322, "Dubai Healthcare City, Dubai, UAE"],
  ["F2", 14, 72, 280, "Book a consultation"],
  ["F1", 12, 90, 258, "Call 800-522823 or reply to our email."],
  ["F1", 9, 72, 80, "Dummy brochure created for a developer assessment. Not an official JAC document."],
];
const content =
  "0.29 0.45 0.59 rg 0 772 612 20 re f 0 0 0 rg\n" +
  lines.map(([f, size, x, y, t]) => `BT /${f} ${size} Tf ${x} ${y} Td (${esc(t)}) Tj ET`).join("\n");

const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
  `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  "<< /Title (Jumeirah American Clinic brochure \\(dummy\\)) >>",
];
let pdf = "%PDF-1.4\n";
const offsets = objects.map((body, i) => {
  const at = Buffer.byteLength(pdf);
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  return at;
});
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
pdf += offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
writeFileSync("public/brochure.pdf", pdf);
console.log("public/brochure.pdf", Buffer.byteLength(pdf), "bytes");
