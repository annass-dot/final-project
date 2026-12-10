/**
 * Builds docs/technical-report.pdf (the submission's "final PDF architectural report").
 *
 *   node docs/build-report-pdf.mjs
 *
 * Markdown -> HTML with `marked` (fetched by npx), Mermaid diagrams rendered in the
 * browser, then printed to PDF with headless Microsoft Edge or Google Chrome.
 * Appendices: the architecture diagram (from README.md) and the ERD (docs/ERD.md).
 */
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { execFileSync, execSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const docs = dirname(fileURLToPath(import.meta.url));
const root = dirname(docs);
const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

// ---- 1. assemble one markdown document ----
const report = read(join(docs, "technical-report.md"))
  // the export note at the top only makes sense in the .md file
  .replace(/^\*Full-Stack Web Programming Capstone · Export this file to PDF[^\n]*\n/m, "*Full-Stack Web Programming Capstone*\n");

const readme = read(join(root, "README.md"));
const archDiagram = (readme.match(/```mermaid\n[\s\S]*?```/) || [""])[0];

const erd = read(join(docs, "ERD.md")).replace(/^# [^\n]*\n/, "");

const markdown = [
  report.trim(),
  "",
  '<div class="page-break"></div>',
  "",
  "## Appendix A: Architecture diagram",
  "",
  archDiagram,
  "",
  '<div class="page-break"></div>',
  "",
  "## Appendix B: Entity-Relationship Diagram",
  "",
  erd.trim(),
  "",
].join("\n");

// ---- 2. markdown -> html ----
const work = mkdtempSync(join(tmpdir(), "siarhub-report-"));
const mdFile = join(work, "report.md");
const fragFile = join(work, "fragment.html");
writeFileSync(mdFile, markdown);
execSync(`npx --yes marked@12.0.2 --gfm -i "${mdFile}" -o "${fragFile}"`, { stdio: "inherit" });

const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const body = read(fragFile).replace(
  /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g,
  (_, code) => `<div class="mermaid">${decode(code)}</div>`
);

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>SiarHub - Technical Report</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  body { font-family: "Segoe UI", Roboto, Arial, sans-serif; font-size: 10.5pt; line-height: 1.5; color: #1f2328; }
  h1 { font-size: 22pt; color: #a5281d; border-bottom: 3px solid #c0392b; padding-bottom: 6px; margin-top: 0; }
  h2 { font-size: 14pt; color: #141b34; border-bottom: 1px solid #d0d7de; padding-bottom: 3px; margin-top: 22px; page-break-after: avoid; }
  h3 { font-size: 11.5pt; color: #141b34; page-break-after: avoid; }
  table { border-collapse: collapse; width: 100%; margin: 8px 0 14px; font-size: 9pt; page-break-inside: auto; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #d0d7de; padding: 4px 7px; vertical-align: top; text-align: left; }
  th { background: #f3f4f6; }
  code { font-family: Consolas, "Courier New", monospace; font-size: 8.8pt; background: #f3f4f6; padding: 1px 4px; border-radius: 3px; }
  pre { background: #f6f8fa; border: 1px solid #d0d7de; padding: 8px 10px; border-radius: 6px; white-space: pre-wrap; word-break: break-word; page-break-inside: avoid; }
  pre code { background: none; padding: 0; }
  a { color: #1f5fa8; text-decoration: none; }
  hr { border: none; border-top: 1px solid #d0d7de; margin: 16px 0; }
  .mermaid { text-align: center; margin: 12px 0; page-break-inside: avoid; }
  .page-break { page-break-before: always; }
</style>
<script src="https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js"></script>
<script>mermaid.initialize({ startOnLoad: true, theme: "neutral", er: { useMaxWidth: true }, flowchart: { useMaxWidth: true } });</script>
</head><body>
${body}
</body></html>`;

const htmlFile = join(work, "report.html");
writeFileSync(htmlFile, html);

// ---- 3. print to PDF with a headless Chromium browser ----
const browsers = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];
const browser = browsers.find((b) => existsSync(b));
if (!browser) throw new Error("No Edge/Chrome found; open " + htmlFile + " and print it to PDF manually.");

const out = join(docs, "technical-report.pdf");
rmSync(out, { force: true });
execFileSync(browser, [
  "--headless=new",
  "--disable-gpu",
  "--no-pdf-header-footer",
  `--user-data-dir=${join(work, "profile")}`,
  "--virtual-time-budget=20000", // give Mermaid time to render the diagrams
  `--print-to-pdf=${out}`,
  pathToFileURL(htmlFile).href,
]);

// Edge on Windows can return before its worker process has finished writing the file
const deadline = Date.now() + 60_000;
let lastSize = -1;
while (Date.now() < deadline) {
  const size = existsSync(out) ? statSync(out).size : -1;
  if (size > 0 && size === lastSize) break;
  lastSize = size;
  execSync(process.platform === "win32" ? "ping -n 2 127.0.0.1 >NUL" : "sleep 1");
}
if (!existsSync(out)) throw new Error("The browser did not produce " + out);
console.log(`PDF written: ${out} (${Math.round(statSync(out).size / 1024)} KB)`);
