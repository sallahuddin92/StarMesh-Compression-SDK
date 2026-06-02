import assert from "node:assert/strict";
import test from "node:test";
import {
  SmChecksumError,
  decodeSmContainer,
  encodePayload,
  verifySmBytes
} from "../src/index.js";

test("handles a 1 MB JSON payload", () => {
  const payload = {
    id: "large-json",
    blob: "x".repeat(1024 * 1024)
  };

  const encoded = encodePayload(payload, {
    contentType: "application/json",
    manifest: {
      manifestVersion: 1,
      datasetId: "large-json",
      datasetName: "Large JSON Payload",
      schemaVersion: "1",
      recordCount: 1,
      createdAt: "2026-06-02T00:00:00Z",
      contentType: "application/json",
      producer: "StarMesh SDK tests",
      compressionProfile: "large-payload",
      compatibility: ["sm-v1"],
      tags: ["large", "json", "regression"]
    },
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "large-json",
      cachePolicy: "cache-first",
      signingPolicy: "optional",
      compressionPurpose: "regression coverage",
      sourceDescription: "1 MB JSON payload regression",
      createdBy: "StarMesh SDK tests"
    }
  });

  const decoded = decodeSmContainer(encoded);
  assert.equal(decoded.checksumValid, true);
  assert.equal(decoded.signatureVerified, null);
  assert.equal(decoded.decodedPayload.blob.length, 1024 * 1024);

  const verified = verifySmBytes(encoded);
  assert.equal(verified.ok, true);
  assert.equal(verified.signatureVerified, null);

  const tampered = Buffer.from(encoded);
  tampered[tampered.length - 1] ^= 0xff;
  assert.throws(() => decodeSmContainer(tampered), SmChecksumError);
  assert.throws(() => verifySmBytes(tampered), SmChecksumError);
});
