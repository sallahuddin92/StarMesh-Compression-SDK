import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SmChecksumError,
  SmSignatureError,
  decodeSmContainer,
  inspectSmBytes,
  verifySmBytes
} from "../../packages/js/src/index.js";

const repoRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const vectorsDir = join(repoRoot, "test-vectors", "v1");

test("v1 vectors follow documented provenance", async () => {
  const passVectors = [
    "basic-json.sm",
    "product-catalog.sm",
    "offline-cache.sm",
    "config-bundle.sm",
    "reference-basic-json.sm",
    "signed-basic-json.sm"
  ];
  for (const filename of passVectors) {
    const bytes = await readFile(join(vectorsDir, filename));
    const inspection = inspectSmBytes(bytes);
    assert.equal(inspection.checksumValid, true, filename);
    assert.equal(verifySmBytes(bytes).ok, true, filename);
    assert.ok(decodeSmContainer(bytes).decodedPayload, filename);
  }

  const publicKey = await readFile(join(vectorsDir, "test-public-key.pem"), "utf8");
  const signed = await readFile(join(vectorsDir, "signed-basic-json.sm"));
  const signedInspection = inspectSmBytes(signed, { publicKey });
  assert.equal(signedInspection.signatureAlgorithm, "ed25519");
  assert.equal(signedInspection.signatureVerified, true);
  assert.equal(verifySmBytes(signed, { publicKey }).signatureVerified, true);

  const tamperedSigned = await readFile(join(vectorsDir, "tampered-signed-basic-json.sm"));
  assert.equal(inspectSmBytes(tamperedSigned).checksumValid, true);
  assert.throws(() => verifySmBytes(tamperedSigned, { publicKey }), SmSignatureError);

  const corrupted = await readFile(join(vectorsDir, "corrupted-checksum.sm"));
  const corruptedInspection = inspectSmBytes(corrupted);
  assert.equal(corruptedInspection.checksumValid, false);
  assert.throws(() => verifySmBytes(corrupted), SmChecksumError);
  assert.throws(() => decodeSmContainer(corrupted), SmChecksumError);
});
