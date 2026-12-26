import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "www");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const files = [
  "index.html",
  "styles.css",
  "config.js",
  "data.js",
  "cloud.js",
  "app.js",
  "manifest.json",
  "sw.js",
  "privacy.html",
  "terms.html"
];

for (const file of files) {
  const src = path.join(root, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(out, file));
  }
}

fs.cpSync(path.join(root, "assets"), path.join(out, "assets"), { recursive: true });
console.log("Built www/ successfully with", files.length, "core files + assets/");
