// Run after next build. Count shared files once, using gzip as a consistent
// approximation of a cold load. Dynamic chunks (e.g. unlocking a post) are excluded.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const build = new URL("../packages/website/.next/", import.meta.url);
const { pages, lowPriorityFiles } = JSON.parse(
  readFileSync(new URL("build-manifest.json", build), "utf8"),
);
const budget = { js: 185, css: 35 };
const sizes = new Map();
function bytes(file) {
  if (!sizes.has(file)) {
    sizes.set(file, gzipSync(readFileSync(new URL(file, build))).length);
  }
  return sizes.get(file);
}

// The reader requests the shared motion stylesheet and only the active scene on listing pages.
const { themes } = JSON.parse(readFileSync(new URL("../docs/public/marketplace/themes.json", import.meta.url)));
const scenes = themes.filter(t => t.shell === "motion").map(t => t.manifest.layout.header);
const largestScene = Math.max(0, ...scenes.map(header => bytes("../public/motion/" + header + ".css")));
for (const route of ["/", "/page/[p]", "/post/[id]", "/category", "/tag", "/timeline", "/link", "/about"]) {
  const files = new Set([...pages["/_app"], ...pages[route], ...lowPriorityFiles]);
  const result = [];
  for (const [ext, limit] of Object.entries(budget)) {
    const motion = bytes("../public/motion.css") + (route === "/" || route === "/page/[p]" ? largestScene : 0);
    const extra = ext === "css" ? Math.max(motion, bytes("../public/gallery.css"), bytes("../public/studio.css")) : 0;
    const size = [...files].filter(file => file.endsWith("." + ext))
      .reduce((total, file) => total + bytes(file), extra) / 1024;
    result.push(`${ext} ${size.toFixed(1)}/${limit} KiB`);
    if (size > limit || !size) process.exitCode = 1;
  }
  console.log(route, "gzip", result.join(", "));
}
if (process.exitCode) console.error("Check the reader's initial bundle for missing or oversized assets.");
