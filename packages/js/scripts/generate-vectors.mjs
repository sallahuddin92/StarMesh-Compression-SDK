import { mkdir, writeFile } from "node:fs/promises";
import { generateKeyPairSync } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { encodePayload } from "../src/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const jsRoot = dirname(here);
const repoRoot = dirname(dirname(jsRoot));
const vectorsDir = join(repoRoot, "test-vectors", "v1");

async function ensureDir(path) {
  await mkdir(path, { recursive: true });
}

async function writeVector(filename, payload, options) {
  const bytes = encodePayload(payload, options);
  await writeFile(join(vectorsDir, filename), bytes);
}

function tamperSignedEnvelopeBytes(bytes) {
  const buffer = Buffer.from(bytes);
  const signatureLength = buffer.readUInt16LE(36);
  const signatureStart = buffer.length - signatureLength;
  const envelope = buffer.subarray(signatureStart).toString("utf8");
  const parsed = JSON.parse(envelope);
  parsed.signature = parsed.signature.slice(0, 4) + (parsed.signature[4] === "A" ? "B" : "A") + parsed.signature.slice(5);
  const tamperedEnvelope = Buffer.from(JSON.stringify(parsed), "utf8");
  if (tamperedEnvelope.length !== signatureLength) {
    throw new Error("Tampered signature envelope length changed unexpectedly");
  }
  tamperedEnvelope.copy(buffer, signatureStart);
  return buffer;
}

function baseManifest(datasetId, datasetName, recordCount, tags, compressionProfile, producer = "StarMesh Compression SDK", extra = {}) {
  return {
    manifestVersion: 1,
    datasetId,
    datasetName,
    schemaVersion: "1",
    recordCount,
    createdAt: "2026-06-02T00:00:00Z",
    contentType: "application/json",
    producer,
    compressionProfile,
    compatibility: ["sm-v1"],
    tags,
    ...extra
  };
}

function baseMetadata(payloadKind, cachePolicy, signingPolicy, compressionPurpose, sourceDescription, extra = {}) {
  return {
    metadataVersion: 1,
    appDomain: "offline-first",
    payloadKind,
    cachePolicy,
    signingPolicy,
    compressionPurpose,
    sourceDescription,
    createdBy: "StarMesh Compression SDK",
    notes: ["reference example"],
    ...extra
  };
}

await ensureDir(vectorsDir);

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
await writeFile(join(vectorsDir, "test-public-key.pem"), publicKey.export({
  type: "spki",
  format: "pem"
}));

const genericDataset = {
  title: "Generic offline dataset",
  items: [
    { id: "cfg-1", value: "alpha" },
    { id: "cfg-2", value: "beta" },
    { id: "cfg-3", value: "gamma" }
  ]
};

await writeVector("basic-json.sm", genericDataset, {
  contentType: "application/json",
  manifest: baseManifest("basic-json", "Basic JSON Dataset", 3, ["generic", "json", "offline"], "default", "StarMesh Compression SDK", { customField: "reference" }),
  metadata: baseMetadata("structured-json", "cache-first", "optional", "baseline", "Generic key-value sample data", { customMetadata: "kept" })
});

await writeVector("product-catalog.sm", {
  products: [
    { id: "P-100", name: "Snack Bar", inStock: true },
    { id: "P-101", name: "Seasoning Mix", inStock: true }
  ]
}, {
  contentType: "application/json",
  manifest: baseManifest("product-catalog", "Product Catalog", 2, ["catalog", "products", "offline"], "lookup-optimized"),
  metadata: baseMetadata("product-catalog", "stale-while-revalidate", "optional", "compact catalog lookup", "Generic product catalog sample data", { customMetadata: { region: "global" } })
});

await writeVector("offline-cache.sm", {
  cacheEntries: [
    { key: "home", ttlSeconds: 3600, etag: "abc123" },
    { key: "settings", ttlSeconds: 86400, etag: "def456" },
    { key: "help", ttlSeconds: 86400, etag: "ghi789" }
  ]
}, {
  contentType: "application/json",
  manifest: baseManifest("offline-cache", "Offline Cache Snapshot", 3, ["cache", "offline", "snapshot"], "cache-snapshot"),
  metadata: baseMetadata("cache-snapshot", "offline-only", "optional", "portable cache bundle", "Generic offline cache sample data")
});

await writeVector("config-bundle.sm", {
  defaults: {
    locale: "en",
    theme: "system",
    featureFlags: ["compact-ui", "offline-mode"]
  },
  rollout: {
    revision: 7,
    enabled: true
  }
}, {
  contentType: "application/json",
  manifest: baseManifest("config-bundle", "Config Bundle", 2, ["config", "bundle", "offline"], "config-pack"),
  metadata: baseMetadata("config-bundle", "versioned", "recommended", "distribute settings to clients", "Generic configuration sample data")
});

const signedBasic = encodePayload(genericDataset, {
  contentType: "application/json",
  manifest: baseManifest("basic-json", "Basic JSON Dataset", 3, ["generic", "json", "offline"], "default", "StarMesh Compression SDK", { customField: "reference" }),
  metadata: baseMetadata("structured-json", "cache-first", "required", "baseline", "Generic key-value sample data", { customMetadata: "kept" }),
  signature: {
    algorithm: "ed25519",
    privateKey,
    keyId: "starmesh-test-key"
  }
});

await writeFile(join(vectorsDir, "signed-basic-json.sm"), signedBasic);
await writeFile(join(vectorsDir, "tampered-signed-basic-json.sm"), tamperSignedEnvelopeBytes(signedBasic));

const corrupted = Buffer.from(encodePayload({ hello: "checksum" }, {
  contentType: "application/json",
  manifest: baseManifest("corrupted-checksum", "Corrupted Checksum Fixture", 1, ["checksum", "corrupted"], "fixture"),
  metadata: baseMetadata("fixture", "offline-only", "optional", "checksum validation", "Intentionally invalid checksum fixture")
}));
corrupted[corrupted.length - 1] ^= 0xff;
await writeFile(join(vectorsDir, "corrupted-checksum.sm"), corrupted);
