// Simulate a short write on a private output path. Never touch dist/index.html.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { basename, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const dir = await fs.mkdtemp(join(tmpdir(), "wind-build-"));
const previous = join(dir, "index.html");
const shipped = new URL("../dist/index.html", import.meta.url);
const { open, rename, unlink, writeFile } = fs;
const local = url => join(dir, basename(fileURLToPath(url)));
try {
  await fs.writeFile(previous, "last complete page");
  fs.writeFile = async (url, ...args) => writeFile(local(url), ...args);
  fs.open = async (url, flags) => {
    assert.equal(flags, "wx");
    assert.equal(new URL(".", url).href, new URL(".", shipped).href);
    const handle = await open(local(url), flags);
    const write = handle.writeFile.bind(handle);
    handle.writeFile = async html => {
      await write(html.slice(0, 4096));
      throw Object.assign(new Error("simulated disk full"), { code: "ENOSPC" });
    };
    return handle;
  };
  fs.rename = async (a, b) => rename(local(a), local(b));
  fs.unlink = async url => unlink(local(url));
  syncBuiltinESMExports();
  await assert.rejects(import("../tools/build.mjs"), { code: "ENOSPC" });
  assert.deepEqual(await fs.readdir(dir), ["index.html"]);
  assert.equal(await fs.readFile(previous, "utf8"), "last complete page");
  console.log("PASS partial build preserves the previous page and cleans staging");
} finally {
  Object.assign(fs, { open, rename, unlink, writeFile });
  syncBuiltinESMExports();
  await fs.rm(dir, {recursive:true, force:true});
}
