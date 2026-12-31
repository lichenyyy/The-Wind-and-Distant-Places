import { readFile, readdir, mkdir, open, rename, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const read = (name, format = "utf8") => readFile(new URL(name, root), format);
const bundle = {};
for (const [dir, mime] of [
  ["assets/art/shores", "image/webp"],
  ["assets/art/spring", "image/webp"],
  ["assets/audio", "audio/ogg"],
  ["assets/audio", "audio/mpeg"],
]) {
  const ext = mime === "audio/mpeg" ? "mp3" : mime.split("/")[1];
  for (const file of (await readdir(new URL(dir, root))).sort()) {
    if (["traveller.webp", "echo.webp", "first-light.ogg"].includes(file) || !file.endsWith("." + ext)) continue;
    const path = dir + "/" + file;
    bundle[path] = "data:" + mime + ";base64," + (await read(path, "base64"));
  }
}
let html = await read("index.html");
const css = await read("src/style.css");
html = html.replace(
  /<link rel="stylesheet" href="src\/style.css"\s*\/>/,
  () => "<style>" + css + "</style>",
);
for (const [tag, path] of html.matchAll(
  /<script src="(src\/[\w-]+\.js)"><\/script>/g,
)) {
  const source = await read(path);
  html = html.replace(tag, () => "<script>" + source + "</script>");
}
// Embed the credits and licence text in the single file, including offline copies.
const credits =
  (await read("ASSET_LICENSES.md")) +
  "\n" +
  (await read("licenses/CC0-1.0.txt"));
const data = JSON.stringify(bundle).replaceAll("<", "\\u003c");
const header = "<script>window.springBundle=" + data + ";</script>";
html = html
  .replace("<body>", () => "<body>" + header)
  .replace(
    "</body>",
    () =>
      '<template id="credits">' +
      credits.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
      "</template></body>",
  );
if (!html.includes(header) || /(?:src|href)="src\//.test(html))
  throw new Error("Unresolved local asset");
const destination = new URL("dist/index.html", root);
await mkdir(new URL("dist/", root), { recursive: true });
// Keep the previous playable build intact if the new file cannot be
// written in full. Rename on the same filesystem only after closing it.
const staged = new URL(".index-" + randomUUID() + ".tmp", destination);
const file = await open(staged, "wx");
try {
  try {
    await file.writeFile(html);
  } finally {
    await file.close();
  }
  await rename(staged, destination);
} catch (error) {
  await unlink(staged).catch(() => {});
  throw error;
}
console.log(
  fileURLToPath(destination),
  Object.keys(bundle).length,
  "embedded files,",
  Buffer.byteLength(html),
  "bytes",
);
