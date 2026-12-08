// Audit report finding 7 (and 5): fail the build if the production bundle contains
// third-party placeholder/avatar/translate hosts, demo data, or published source maps.
// Usage: npm run build && npm run check:bundle
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, extname } from "node:path";

const DIST = process.argv[2] || "dist";
const FORBIDDEN_HOSTS = [
  "ui-avatars.com",
  "placehold.co",
  "via.placeholder.com",
  "placeholder.com",
  "picsum.photos",
  "i.pravatar.cc",
  "randomuser.me",
  "images.unsplash.com",
  "translate.googleapis.com",
  "translate.google.com",
  "barcodeapi.org",
  "bwipjs-api.metafloor.com",
  "api.qrserver.com",
  "chart.googleapis.com",
];

if (!existsSync(DIST)) {
  console.error(`check-bundle: "${DIST}" not found. Run "npm run build" first.`);
  process.exit(2);
}

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    statSync(p).isDirectory() ? walk(p) : files.push(p);
  }
})(DIST);

const problems = [];
for (const f of files) {
  if (f.endsWith(".map")) problems.push(`source map published: ${f}`);
  if (![".js", ".mjs", ".html", ".css", ".json"].includes(extname(f))) continue;
  const text = readFileSync(f, "utf8");
  for (const host of FORBIDDEN_HOSTS) {
    if (text.includes(host)) problems.push(`${host} found in ${f}`);
  }
}

if (problems.length) {
  console.error("Bundle check FAILED:\n - " + problems.join("\n - "));
  process.exit(1);
}
console.log(`Bundle check passed: ${files.length} files, no forbidden hosts, no source maps.`);
