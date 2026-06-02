import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { encodePayload } from "../../packages/js/src/index.js";

const root = dirname(fileURLToPath(import.meta.url));
const payload = JSON.parse(await readFile(join(root, "input.json"), "utf8"));
const manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8"));
const metadata = JSON.parse(await readFile(join(root, "metadata.json"), "utf8"));
const bytes = encodePayload(payload, { contentType: "application/json", manifest, metadata });
await writeFile(join(root, "product-catalog.sm"), bytes);
