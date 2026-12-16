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
  webp: "image/webp",
};
const files = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
]);
if (!built) {
  for (const dir of ["src", "assets/art/spring", "assets/audio"]) {
    for (const file of await readdir(new URL(dir, root))) {
      if (/^[\w-]+\.(?:css|js|webp|ogg)$/.test(file))
        files.set("/" + dir + "/" + file, dir + "/" + file);
    }
  }
}
await readFile(new URL("index.html", root));
createServer(async (req, res) => {
  const path = files.get(req.url.split("?")[0]);
  if (!path || !["GET", "HEAD"].includes(req.method))
    return res.writeHead(404).end();
  try {
    const data = await readFile(new URL(path, root));
    const headers = {
      "Content-Type": types[path.split(".").pop()],
      "Cache-Control": "no-cache",
      "Accept-Ranges": "bytes",
    };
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
  console.log("春日山谷 http://" + host + ":" + port + "/"),
);
