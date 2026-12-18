// Builds the default clinic brochures, one per language (4 pages, A4):
//   public/files/jac-brochure.pdf     English
//   public/files/jac-brochure-ar.pdf  Arabic (right to left)
//
//   npm run make:brochure
//
// The brochure is laid out in HTML/CSS with the website's colours, fonts and photos, and printed
// to PDF by Chrome (playwright-core drives the Chrome already installed on this computer; set
// CHROME_PATH if it is somewhere else). Text comes from src/messages/en.json and ar.json and the
// structure from src/data/content.ts, so the brochure says the same as the website. Admins can
// replace either with their own PDF in the dashboard (Website content → Brochure); /brochure.pdf
// and /brochure.pdf?lang=ar always serve the current one.
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { CARE_STEP_ICONS, CONTACT, SERVICE_IMAGES, SERVICE_SLUGS, SPECIALIST_IMAGES, STATS } from "../src/data/content.ts";
import ar from "../src/messages/ar.json" with { type: "json" };
import en from "../src/messages/en.json" with { type: "json" };

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const MESSAGES = { en, ar };
const OUT = { en: "public/files/jac-brochure.pdf", ar: "public/files/jac-brochure-ar.pdf" };

const MIME = { ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const asset = (path) => `data:${MIME[extname(path)]};base64,${readFileSync(join(root, "public", path)).toString("base64")}`;

// Photos are resized to about 2x their printed width and saved as JPEG (PNG for cut-outs and
// icons), which keeps the PDF small enough for an email download while staying sharp in print.
const photos = new Map();
async function photo(path, width, png = false) {
  const img = sharp(join(root, "public", path)).resize({ width, withoutEnlargement: true });
  const buf = png ? await img.png({ compressionLevel: 9, palette: true }).toBuffer() : await img.flatten({ background: "#ffffff" }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  photos.set(path, `data:image/${png ? "png" : "jpeg"};base64,${buf.toString("base64")}`);
}
await Promise.all([
  photo("images/hero.webp", 1400),
  photo("images/care-feature-cutout.webp", 600, true),
  ...SERVICE_SLUGS.map((slug) => photo(SERVICE_IMAGES[slug].slice(1), 600)),
  ...SPECIALIST_IMAGES.map((src) => photo(src.slice(1), 520)),
  ...CARE_STEP_ICONS.map((src) => photo(src.slice(1), 120, true)),
]);
const img = (path) => photos.get(path) ?? asset(path);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Arabic-Indic digits (١٤) in the Arabic brochure, as on the Arabic page. Phone numbers stay 0-9.
const digits = (text, t) => (t === MESSAGES.ar ? String(text).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(text));
// No leading zeros in Arabic (the Arabic zero is a dot, so "٠٢" reads like "•٢"), and the degree
// sign is raised and smaller there, since after Arabic digits it looks like ٥.
const pad2 = (n, t, width = 2) => digits(t === MESSAGES.ar ? String(n) : String(n).padStart(width, "0"), t);
const stat = (s, t) => pad2(s.value, t, s.pad) + (t === MESSAGES.ar && s.suffix === "°" ? '<sup class="deg">°</sup>' : esc(s.suffix));
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m));

const chromePaths = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter(Boolean);
const executablePath = chromePaths.find((p) => existsSync(p));
if (!executablePath) {
  console.error("Chrome not found. Set CHROME_PATH to your Chrome or Chromium executable.");
  process.exit(1);
}

const footer = (n, t) => `
  <footer class="page-foot">
    <img src="${asset("icons/logo-mark-blue.svg")}" alt="" />
    <span>${esc(t.common.clinicName)}</span>
    <span class="dot"></span>
    <span dir="ltr">${CONTACT.phoneDisplay}</span>
    <span class="num">${pad2(n, t)}</span>
  </footer>`;

function brochureHtml(locale) {
const t = MESSAGES[locale];
const b = t.brochure;
const rtl = locale === "ar";
const services = SERVICE_SLUGS.map((slug) => ({ image: SERVICE_IMAGES[slug], ...t.services.items[slug] }));
const doctors = t.specialists.items.map((d, i) => ({ ...d, image: SPECIALIST_IMAGES[i] }));
const branches = t.branches;
return `<!doctype html>
<html lang="${locale}" dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8" />
<title>${esc(b.documentTitle)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@400;500;600;700${rtl ? "&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700" : ""}&display=block" rel="stylesheet" />
<style>
  @page { size: A4; margin: 0; }
  :root { --sand:#bba08b; --sand-deep:#8f6f56; --sand-soft:#d7cac1; --blue:#4a7396; --blue-deep:#3d6383; --cream:#f8f4eb; --ivory:#fcfaf6; --ink:#151515; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Manrope, Arial, sans-serif; color: var(--ink); font-size: 10.5pt; line-height: 1.55; }
  h1, h2, h3, .display { font-family: Inter, "Helvetica Neue", Arial, sans-serif; font-weight: 500; letter-spacing: -0.02em; line-height: 1.05; }
  .page { position: relative; width: 210mm; height: 297mm; overflow: hidden; page-break-after: always; background: #fff; }
  .page:last-child { page-break-after: auto; }
  .pad { padding: 20mm 18mm 0; }
  .eyebrow { font-size: 8pt; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: var(--sand-deep); }
  .lead { font-size: 11.5pt; color: rgba(0,0,0,.72); }
  .page-foot { position: absolute; left: 18mm; right: 18mm; bottom: 10mm; display: flex; align-items: center; gap: 8px; font-size: 7.5pt; color: rgba(0,0,0,.5); border-top: 1px solid #ece6dc; padding-top: 4mm; }
  .page-foot img { width: 14px; height: 14px; }
  .page-foot .dot { width: 3px; height: 3px; border-radius: 50%; background: var(--sand); }
  .page-foot .num { margin-inline-start: auto; font-weight: 700; color: var(--sand-deep); }

  /* 1. Cover */
  .cover { background: #1d1a17; color: #fff; }
  .cover .photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .cover .shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,.15) 50%, rgba(0,0,0,.86) 100%); }
  .cover .top { position: absolute; top: 16mm; left: 18mm; right: 18mm; display: flex; justify-content: space-between; align-items: center; }
  .cover .top img { width: 58mm; }
  .cover .tag { font-size: 7.5pt; letter-spacing: .16em; text-transform: uppercase; border: 1px solid rgba(255,255,255,.5); border-radius: 99px; padding: 5px 12px; }
  .cover .body { position: absolute; left: 18mm; right: 18mm; bottom: 34mm; }
  .cover .eyebrow { color: var(--sand-soft); }
  .cover h1 { margin-top: 5mm; font-size: 44pt; max-width: 150mm; }
  .cover p { margin-top: 6mm; max-width: 120mm; font-size: 12pt; color: rgba(255,255,255,.85); }
  .cover .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 20mm; display: flex; align-items: center; gap: 10mm; padding: 0 18mm; background: var(--sand-deep); font-size: 9pt; }
  .cover .bar strong { font-weight: 700; }
  .cover .bar span:last-child { margin-inline-start: auto; opacity: .85; }

  /* 2. Welcome */
  .welcome h2 { margin-top: 4mm; font-size: 30pt; max-width: 140mm; }
  .welcome .lead { margin-top: 5mm; max-width: 135mm; }
  .stats { margin-top: 10mm; display: grid; grid-template-columns: repeat(4, 1fr); gap: 4mm; }
  .stat { border-radius: 4mm; padding: 6mm 5mm 5mm; position: relative; overflow: hidden; }
  .stat .v { font-family: Inter, Arial, sans-serif; font-size: 26pt; font-weight: 500; letter-spacing: -0.03em; line-height: 1; }
  .stat .l { margin-top: 3mm; font-size: 8.5pt; font-weight: 600; }
  .s0 { background: var(--blue); color: #fff; } .s1 { background: var(--cream); } .s2 { background: var(--sand-deep); color: #fff; } .s3 { background: var(--cream); }
  .stat img { position: absolute; inset-inline-end: -8mm; top: -8mm; width: 30mm; opacity: .18; }
  .care { margin-top: 12mm; display: grid; grid-template-columns: 62mm 1fr; gap: 8mm; align-items: stretch; }
  .care .feature { border-radius: 4mm; overflow: hidden; background: linear-gradient(180deg, var(--sand-soft) 0%, var(--cream) 100%); display: flex; flex-direction: column; justify-content: space-between; min-height: 100mm; padding: 7mm 0 0; }
  .care .feature p { padding: 0 6mm; font-family: Inter, Arial, sans-serif; font-size: 15pt; font-weight: 500; line-height: 1.15; letter-spacing: -0.01em; }
  .care .feature p span { display: block; margin-top: 2mm; font-family: Manrope, Arial, sans-serif; font-size: 8.5pt; font-weight: 500; letter-spacing: 0; color: rgba(0,0,0,.6); }
  .care .feature img { width: 100%; display: block; }
  .chips { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; }
  .chips div { border-top: 2px solid var(--sand); padding-top: 2.5mm; font-size: 8.5pt; font-weight: 600; line-height: 1.35; }
  .chips b { display: block; font-family: Inter, Arial, sans-serif; font-size: 8pt; font-weight: 600; color: var(--sand-deep); margin-bottom: 1mm; }
  .care h3 { font-size: 20pt; }
  .steps { margin-top: 5mm; display: grid; gap: 3.5mm; }
  .step { display: grid; grid-template-columns: 13mm 1fr; gap: 4mm; align-items: center; background: var(--ivory); border: 1px solid #efe8de; border-radius: 4mm; padding: 4mm; }
  .step img { width: 13mm; height: 13mm; object-fit: contain; }
  .step b { display: block; font-family: Inter, Arial, sans-serif; font-weight: 600; font-size: 10.5pt; }
  .step span { font-size: 9pt; color: rgba(0,0,0,.68); }

  /* 3. Services */
  .services { background: var(--blue); color: #fff; }
  .services .eyebrow { color: var(--sand-soft); }
  .services h2 { margin-top: 4mm; font-size: 30pt; max-width: 130mm; }
  .services .lead { color: rgba(255,255,255,.8); margin-top: 4mm; max-width: 130mm; }
  .grid { margin-top: 9mm; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4mm; }
  .card { background: var(--cream); color: var(--ink); border-radius: 3.5mm; padding: 3mm; display: grid; grid-template-columns: 1fr; gap: 3.5mm; align-content: start; }
  .card img { width: 100%; height: 50mm; object-fit: cover; border-radius: 2.5mm; display: block; }
  .card > div { padding: 0 2mm 2.5mm; }
  .card h3 { font-size: 13pt; font-weight: 600; letter-spacing: -0.01em; }
  .card p { margin-top: 2mm; font-size: 8.8pt; line-height: 1.45; color: rgba(0,0,0,.72); }
  .card.cta { background: var(--sand-deep); color: #fff; padding: 7mm 6mm; align-content: end; }
  .card.cta p { color: rgba(255,255,255,.85); }
  .card.cta .phone { margin-top: 3mm; font-family: Inter, Arial, sans-serif; font-size: 18pt; font-weight: 500; letter-spacing: -0.01em; }
  .services .page-foot { color: rgba(255,255,255,.65); border-color: rgba(255,255,255,.2); }
  .services .page-foot .num { color: #fff; }
  .services .page-foot .dot { background: rgba(255,255,255,.6); }
  .services .page-foot img { filter: brightness(0) invert(1); opacity: .8; }

  /* 4. Specialists and visit */
  .doctors { margin-top: 6mm; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; }
  .doctor { background: var(--ivory); border: 1px solid #efe8de; border-radius: 3.5mm; padding: 2.5mm 2.5mm 4mm; }
  .doctor img { width: 100%; height: 62mm; object-fit: cover; object-position: 50% 22%; border-radius: 2.5mm; display: block; background: #e9ddd2; }
  .doctor b { display: block; margin-top: 3mm; font-family: Inter, Arial, sans-serif; font-weight: 600; font-size: 10pt; }
  .doctor span { display: block; margin-top: 1mm; font-size: 8pt; line-height: 1.4; color: rgba(0,0,0,.65); }
  .visit { margin-top: 12mm; display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
  .branch { border-radius: 3.5mm; background: var(--cream); padding: 5mm; }
  .branch b { font-family: Inter, Arial, sans-serif; font-weight: 600; font-size: 11pt; }
  .branch p { margin-top: 1.5mm; font-size: 9pt; color: rgba(0,0,0,.7); }
  .book { margin-top: 12mm; border-radius: 4mm; background: var(--ink); color: #fff; padding: 8mm 9mm; display: grid; grid-template-columns: 1fr auto; gap: 8mm; align-items: center; position: relative; overflow: hidden; }
  .book h3 { font-size: 22pt; }
  .book p { margin-top: 2.5mm; font-size: 9.5pt; color: rgba(255,255,255,.75); max-width: 95mm; }
  .book .phone { text-align: end; }
  .book .phone small { display: block; font-size: 7.5pt; letter-spacing: .14em; text-transform: uppercase; color: var(--sand-soft); }
  .book .phone strong { display: block; margin-top: 1mm; font-family: Inter, Arial, sans-serif; font-size: 24pt; font-weight: 500; }
  .book .pattern { position: absolute; inset-inline-end: -14mm; bottom: -20mm; width: 60mm; opacity: .12; }
  .fine { position: absolute; left: 18mm; right: 18mm; bottom: 22mm; font-size: 7pt; color: rgba(0,0,0,.45); }
  /* Arabic: one Arabic typeface, no letter-spacing (it breaks the joins between letters), no
     uppercase, and taller lines for the letters' dots and marks. */
  html[lang="ar"] * { font-family: "IBM Plex Sans Arabic", Arial, sans-serif !important; letter-spacing: 0 !important; text-transform: none !important; }
  html[lang="ar"] :is(h1, h2, h3, .display) { line-height: 1.3; }
  html[lang="ar"] .cover h1 { font-size: 40pt; }
  html[lang="ar"] .stat .deg { font-family: Inter, Arial, sans-serif !important; font-size: .5em; vertical-align: .9em; margin-inline-start: .5mm; }
  html[lang="ar"] .stat img, html[lang="ar"] .book .pattern { transform: scaleX(-1); }
</style></head>
<body>

<section class="page cover">
  <img class="photo" src="${img("images/hero.webp")}" alt="" />
  <div class="shade"></div>
  <div class="top"><img src="${asset("icons/logo-light.svg")}" alt="${esc(t.common.clinicName)}" /><span class="tag">${esc(b.tag)}</span></div>
  <div class="body">
    <p class="eyebrow">${esc(b.coverEyebrow)}</p>
    <h1>${esc(b.coverTitle)}</h1>
    <p>${esc(b.coverText)}</p>
  </div>
  <div class="bar"><span><strong>${esc(b.call)}</strong> <span dir="ltr">${CONTACT.phoneDisplay}</span></span><span><strong>${esc(b.visit)}</strong> ${esc(b.visitPlaces)}</span><span>${esc(b.city)}</span></div>
</section>

<section class="page welcome"><div class="pad">
  <p class="eyebrow">${esc(b.welcomeEyebrow)}</p>
  <h2>${esc(b.welcomeTitle)}</h2>
  <p class="lead">${esc(t.welcome.text)}</p>
  <div class="stats">
    ${STATS.map((s, i) => `<div class="stat s${i}">${i % 2 === 0 ? `<img src="${asset("icons/pattern-arc.svg")}" alt="" />` : ""}<div class="v" dir="ltr">${stat(s, t)}</div><div class="l">${esc(t.welcome.stats[i])}</div></div>`).join("")}
  </div>
  <div class="care">
    <div class="feature"><p>${esc(b.featureTitle)}<span>${esc(b.featureText)}</span></p><img src="${img("images/care-feature-cutout.webp")}" alt="" /></div>
    <div>
      <p class="eyebrow">${esc(t.care.eyebrow)}</p>
      <h3 style="margin-top:3mm">${esc(t.care.title)}</h3>
      <div class="steps">
        ${t.care.steps.map((s, i) => `<div class="step"><img src="${img(CARE_STEP_ICONS[i].slice(1))}" alt="" /><div><b>${esc(s.title)}</b><span>${esc(s.text)}</span></div></div>`).join("")}
      </div>
    </div>
  </div>
  <p class="eyebrow" style="margin-top:9mm">${esc(b.journey)}</p>
  <div class="chips" style="margin-top:3.5mm">${t.care.chips.map((c, i) => `<div><b>${pad2(i + 1, t)}</b>${esc(c)}</div>`).join("")}</div>
</div>${footer(2, t)}</section>

<section class="page services"><div class="pad">
  <p class="eyebrow">${esc(t.sections.services.eyebrow)}</p>
  <h2>${esc(t.sections.services.heading)}</h2>
  <p class="lead">${esc(b.servicesText)}</p>
  <div class="grid">
    ${services.map((s) => `<article class="card"><img src="${img(s.image.slice(1))}" alt="" /><div><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p></div></article>`).join("")}
    <article class="card cta"><div><h3>${esc(b.ctaTitle)}</h3><p>${esc(b.ctaText)}</p><div class="phone" dir="ltr">${CONTACT.phoneDisplay}</div></div></article>
  </div>
</div>${footer(3, t)}</section>

<section class="page"><div class="pad">
  <p class="eyebrow">${esc(t.sections.specialists.eyebrow)}</p>
  <h2 style="margin-top:4mm;font-size:26pt">${esc(t.sections.specialists.heading)}</h2>
  <div class="doctors">
    ${doctors.map((d) => `<div class="doctor"><img src="${img(d.image.slice(1))}" alt="" /><b>${esc(d.name)}</b><span>${esc(d.title)}</span></div>`).join("")}
  </div>
  <p class="eyebrow" style="margin-top:11mm">${esc(b.visitUs)}</p>
  <div class="visit" style="margin-top:4mm">
    <div class="branch"><b>${esc(branches[0].title)}</b><p>${esc(branches[1].title)}<br />${esc(branches[2].title)}</p></div>
    <div class="branch"><b>${esc(branches[0].text)}</b><p>${esc(branches[1].text)}<br />${esc(branches[2].text)}</p></div>
  </div>
  <div class="book">
    <img class="pattern" src="${asset("icons/pattern-large.svg")}" alt="" />
    <div><h3>${esc(b.bookTitle)}</h3><p>${esc(b.bookText)}</p></div>
    <div class="phone"><small>${esc(b.callUs)}</small><strong dir="ltr">${CONTACT.phoneDisplay}</strong></div>
  </div>
  <p class="fine">${fill(esc(b.fine), { licence: `<bdi dir="ltr">${esc(CONTACT.mohLicence)}</bdi>` })}</p>
</div>${footer(4, t)}</section>

</body></html>`;
}

const browser = await chromium.launch({ executablePath });
try {
  for (const locale of ["en", "ar"]) {
    const out = join(root, OUT[locale]);
    const page = await browser.newPage();
    await page.setContent(brochureHtml(locale), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    mkdirSync(dirname(out), { recursive: true });
    await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true, tagged: true });
    // Optional: BROCHURE_PREVIEW=<folder> also saves a PNG of each page, to check the layout.
    if (process.env.BROCHURE_PREVIEW) {
      mkdirSync(process.env.BROCHURE_PREVIEW, { recursive: true });
      await page.emulateMedia({ media: "print" });
      const sheets = await page.locator("section").all();
      for (const [i, sheet] of sheets.entries()) {
        await sheet.screenshot({ path: join(process.env.BROCHURE_PREVIEW, `${locale}-${i + 1}.png`) });
      }
    }
    await page.close();
    console.log(`Wrote ${out} (${Math.round(statSync(out).size / 1024)} KB)`);
  }
} finally {
  await browser.close();
}
