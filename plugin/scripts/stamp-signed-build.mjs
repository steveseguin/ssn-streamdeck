// Match the four-part Stream Deck release version in the disposable build checkout.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";

const number = process.env.BUILD_NUMBER;
assert.match(number, /^[1-9][0-9]{0,4}$/);
assert.ok(Number(number) <= 65535, "Build number must be in the range 1–65535");
const { version } = JSON.parse(await readFile("package.json", "utf8"));
const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
assert.equal(manifest.Version, `${version}.0`, "Manifest and package versions differ");
manifest.Version = `${version}.${number}`;
await writeFile("manifest.json", JSON.stringify(manifest, null, "\t") + "\n");
