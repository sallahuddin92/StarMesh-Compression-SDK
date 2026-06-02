import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import {
  SmChecksumError,
  SmCodecError,
  SmManifestError,
  SmMetadataError,
  SmUnsupportedVersionError,
  SM_VERSION,
  CodecId,
  decodeSmContainer,
  encodePayload,
  inspectSmBytes,
  readSmFile,
  verifySmBytes,
  writeSmFile
} from "../src/index.js";

function sampleManifest() {
  return {
    manifestVersion: 1,
    datasetId: "basic-json",
    datasetName: "Basic JSON Dataset",
    schemaVersion: "1",
    recordCount: 2,
    createdAt: "2026-06-02T00:00:00Z",
    contentType: "application/json",
    producer: "StarMesh SDK tests",
    compressionProfile: "default",
    compatibility: ["sm-v1"],
    tags: ["generic", "json", "offline"],
    customField: "preserved"
  };
}

function rebuildChecksum(container, mutate) {
  const bytes = Buffer.from(container);
  mutate(bytes);
  const contentTypeLength = bytes.readUInt32LE(18);
  const manifestLength = bytes.readUInt32LE(22);
  const metadataLength = bytes.readUInt32LE(26);
  const payloadLength = bytes.readUInt32LE(30);
  const headerBytes = bytes.subarray(0, 48);
  const contentTypeBytes = bytes.subarray(48, 48 + contentTypeLength);
  const manifestBytes = bytes.subarray(48 + contentTypeLength, 48 + contentTypeLength + manifestLength);
  const metadataBytes = bytes.subarray(48 + contentTypeLength + manifestLength, 48 + contentTypeLength + manifestLength + metadataLength);
  const payloadBytes = bytes.subarray(48 + contentTypeLength + manifestLength + metadataLength, 48 + contentTypeLength + manifestLength + metadataLength + payloadLength);
  const checksum = createHash("sha256").update(Buffer.concat([headerBytes, contentTypeBytes, manifestBytes, metadataBytes, payloadBytes])).digest();
  checksum.copy(bytes, bytes.length - checksum.length);
  return bytes;
}

test("encode/decode roundtrip", async () => {
  const input = { id: 1, label: "Masjid", active: true };
  const encoded = encodePayload(input, {
    contentType: "application/json",
    manifest: sampleManifest(),
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "structured-json",
      cachePolicy: "cache-first",
      signingPolicy: "optional",
      compressionPurpose: "roundtrip test",
      sourceDescription: "Generic roundtrip payload",
      createdBy: "StarMesh SDK tests",
      notes: ["roundtrip"],
      customMetadata: "kept"
    },
    codecId: CodecId.DeflateRaw
  });

  const decoded = decodeSmContainer(encoded);
  assert.equal(decoded.header.version, SM_VERSION);
  assert.equal(decoded.manifest.datasetId, "basic-json");
  assert.equal(decoded.manifest.customField, "preserved");
  assert.equal(decoded.metadata.appDomain, "offline-first");
  assert.equal(decoded.metadata.customMetadata, "kept");
  assert.deepEqual(decoded.decodedPayload, input);
});

test("rejects invalid known fields", () => {
  assert.throws(() => encodePayload({ hello: "world" }, {
    contentType: "application/json",
    manifest: {
      manifestVersion: 1,
      datasetId: "",
      datasetName: "Invalid Dataset",
      schemaVersion: "1",
      createdAt: "2026-06-02T00:00:00Z",
      contentType: "application/json"
    },
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first"
    }
  }), /datasetId/i);
});

test("rejects corrupted checksums", () => {
  const encoded = Buffer.from(
    encodePayload({ hello: "world" }, {
      contentType: "application/json",
      manifest: sampleManifest(),
      metadata: {
        metadataVersion: 1,
        appDomain: "offline-first"
      }
    })
  );
  encoded[encoded.length - 1] ^= 0xff;
  assert.throws(() => decodeSmContainer(encoded), SmChecksumError);
  const inspection = inspectSmBytes(encoded);
  assert.equal(inspection.checksumValid, false);
  assert.throws(() => verifySmBytes(encoded), SmChecksumError);
});

test("rejects unsupported versions", () => {
  const encoded = Buffer.from(
    encodePayload({ hello: "world" }, {
      contentType: "application/json",
      manifest: sampleManifest(),
      metadata: {
        metadataVersion: 1,
        appDomain: "offline-first"
      }
    })
  );
  encoded[5] = 2;
  assert.throws(() => decodeSmContainer(encoded), SmUnsupportedVersionError);
  assert.throws(() => verifySmBytes(encoded), SmUnsupportedVersionError);
});

test("parses manifest and metadata blocks", () => {
  const encoded = encodePayload([{ id: "record-1" }], {
    contentType: "application/json",
    manifest: {
      manifestVersion: 1,
      datasetId: "product-catalog",
      datasetName: "Product Catalog",
      schemaVersion: "1",
      recordCount: 1,
      createdAt: "2026-06-02T00:00:00Z",
      contentType: "application/json",
      producer: "StarMesh SDK tests",
      compressionProfile: "lookup-optimized",
      compatibility: ["sm-v1"],
      tags: ["catalog", "products", "offline"],
      customManifest: true
    },
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "product-catalog",
      cachePolicy: "stale-while-revalidate",
      signingPolicy: "optional",
      compressionPurpose: "compact catalog lookup",
      sourceDescription: "Generic product catalog sample data",
      createdBy: "StarMesh SDK tests",
      notes: ["preserve unknown fields"],
      customMetadata: { region: "global" }
    }
  });

  const summary = inspectSmBytes(encoded);
  assert.equal(summary.manifest?.datasetId, "product-catalog");
  assert.equal(summary.manifest?.datasetName, "Product Catalog");
  assert.equal(summary.manifest?.customManifest, true);
  assert.equal(summary.metadata?.appDomain, "offline-first");
  assert.deepEqual(summary.metadata?.customMetadata, { region: "global" });
  assert.equal(summary.checksumValid, true);
});

test("rejects malformed manifest blocks with a typed error", () => {
  const encoded = encodePayload({ hello: "world" }, {
    contentType: "application/json",
    manifest: sampleManifest(),
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "structured-json",
      cachePolicy: "cache-first",
      signingPolicy: "optional",
      compressionPurpose: "generic sample",
      sourceDescription: "Test metadata payload",
      createdBy: "StarMesh SDK tests"
    }
  });
  const corrupted = rebuildChecksum(encoded, (bytes) => {
    const contentTypeLength = bytes.readUInt32LE(18);
    const manifestStart = 48 + contentTypeLength;
    bytes[manifestStart] = 123; // "{"
    bytes[manifestStart + 1] = 34; // '"'
    bytes[manifestStart + 2] = 120; // x
    bytes[manifestStart + 3] = 34; // '"'
    bytes[manifestStart + 4] = 58; // :
    bytes[manifestStart + 5] = 91; // [
  });
  assert.throws(() => decodeSmContainer(corrupted), SmManifestError);
});

test("rejects malformed metadata blocks with a typed error", () => {
  const encoded = encodePayload({ hello: "world" }, {
    contentType: "application/json",
    manifest: sampleManifest(),
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "structured-json",
      cachePolicy: "cache-first",
      signingPolicy: "optional",
      compressionPurpose: "generic sample",
      sourceDescription: "Test metadata payload",
      createdBy: "StarMesh SDK tests"
    }
  });
  const corrupted = rebuildChecksum(encoded, (bytes) => {
    const contentTypeLength = bytes.readUInt32LE(18);
    const manifestLength = bytes.readUInt32LE(22);
    const metadataStart = 48 + contentTypeLength + manifestLength;
    bytes[metadataStart] = 123;
    bytes[metadataStart + 1] = 34;
    bytes[metadataStart + 2] = 120;
    bytes[metadataStart + 3] = 34;
    bytes[metadataStart + 4] = 58;
    bytes[metadataStart + 5] = 91;
  });
  assert.throws(() => decodeSmContainer(corrupted), SmMetadataError);
});

test("rejects unsupported codecs with a typed error", () => {
  const encoded = encodePayload({ hello: "world" }, {
    contentType: "application/json",
    manifest: sampleManifest(),
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "structured-json",
      cachePolicy: "cache-first",
      signingPolicy: "optional",
      compressionPurpose: "generic sample",
      sourceDescription: "Test metadata payload",
      createdBy: "StarMesh SDK tests"
    }
  });
  const corrupted = rebuildChecksum(encoded, (bytes) => {
    bytes[8] = 9;
  });
  assert.throws(() => decodeSmContainer(corrupted), SmCodecError);
});

test("readSmFile and writeSmFile work on disk", async () => {
  const tmpRoot = await mkdtemp(join(tmpdir(), "starmesh-sdk-"));
  const filePath = join(tmpRoot, "sample.sm");
  await writeSmFile(filePath, { greeting: "salam" }, {
    contentType: "application/json",
    manifest: sampleManifest(),
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "structured-json",
      cachePolicy: "cache-first",
      signingPolicy: "optional",
      compressionPurpose: "generic sample",
      sourceDescription: "Disk roundtrip payload",
      createdBy: "StarMesh SDK tests"
    }
  });

  const bytes = await readFile(filePath);
  assert.ok(bytes.length > 0);

  const decoded = await readSmFile(filePath);
  assert.deepEqual(decoded.decodedPayload, { greeting: "salam" });
});

test("checksum verification returns summary", () => {
  const encoded = encodePayload({ hello: "verify" }, {
    contentType: "application/json",
    manifest: sampleManifest(),
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "structured-json",
      cachePolicy: "cache-first",
      signingPolicy: "optional",
      compressionPurpose: "generic sample",
      sourceDescription: "Verify summary payload",
      createdBy: "StarMesh SDK tests"
    }
  });
  const result = verifySmBytes(encoded);
  assert.equal(result.ok, true);
  assert.equal(result.checksumValid, true);
});
