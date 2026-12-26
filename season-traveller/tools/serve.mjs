import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";

const built = process.argv.includes("--bundle");
const host = process.env.HOST || "127.0.0.1",
  port = Number(process.env.PORT || 3000);
const root = new URL(built ? "../dist/" : "../", import.meta.url);
const types = {
  js: "text/javascript",
  css: "text/css",
  html: "text/html",
  ogg: "audio/ogg",
  mp3: "audio/mpeg",
  webp: "image/webp",
  mp4: "video/mp4",
  bundle: "application/octet-stream",
};
const files = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
]);
// Only explicitly named files are downloadable
// from the bundle preview. Never use a request path for filesystem traversal.
if (built) {
  files.set("/offline.html", "index.html");
  if (process.argv.includes("--history"))
    files.set("/spring.bundle", "spring.bundle");
  for (const name of ["stride", "visits", "chapter"])
    files.set("/" + name + ".mp4", "../docs/motion/" + name + ".mp4");
}
async function registerAssets() {
  for (const dir of ["src", "assets/art/shores", "assets/art/spring", "assets/audio"]) {
    for (const file of await readdir(new URL(dir, root), { withFileTypes: true })) {
      if (file.isFile() && /^[\w-]+\.(?:css|js|webp|ogg|mp3)$/.test(file.name))
        files.set("/" + dir + "/" + file.name, dir + "/" + file.name);
    }
  }
}
if (!built) {
  files.set("/childhood.html", "childhood.html");
  files.set("/dist/index.html", "dist/index.html");
  await registerAssets();
}
await readFile(new URL("index.html", root));
createServer(async (req, res) => {
  const route = req.url.split("?")[0];
  const path = files.get(route);
  if (!path || !["GET", "HEAD"].includes(req.method))
    return res.writeHead(404).end();
  try {
    // Discover new art and scripts on reload without serving arbitrary paths.
    if (!built && path === "index.html") await registerAssets();
    const data = await readFile(new URL(path, root));
    const headers = {
      "Content-Type": types[path.split(".").pop()],
      "Cache-Control": "no-cache",
      "Accept-Ranges": "bytes",
    };
    if (route === "/spring.bundle")
      headers["Content-Disposition"] = 'attachment; filename="spring.bundle"';
    if (route === "/offline.html")
      headers["Content-Disposition"] =
        'attachment; filename="season-traveller.html"';
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2]
      ? Math.min(Number(range[2]), data.length - 1)
      : data.length - 1;
    if (start > end)
      return res
        .writeHead(416, { "Content-Range": "bytes */" + data.length })
        .end();
    if (range)
      headers["Content-Range"] =
        "bytes " + start + "-" + end + "/" + data.length;
    headers["Content-Length"] = end - start + 1;
    res.writeHead(range ? 206 : 200, headers);
    res.end(req.method === "HEAD" ? undefined : data.subarray(start, end + 1));
  } catch {
    res.writeHead(500).end();
  }
}).listen(port, host, () =>
  console.log("四季旅人 http://" + host + ":" + port + "/"),
);
