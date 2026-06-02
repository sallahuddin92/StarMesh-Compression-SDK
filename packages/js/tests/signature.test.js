import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SmSignatureError,
  SmSignatureRequiredError,
  SmUnsupportedSignatureAlgorithmError,
  inspectSmBytes,
  verifySmBytes
} from "../src/index.js";

const repoRoot = dirname(dirname(dirname(dirname(fileURLToPath(import.meta.url)))));
const vectorsDir = join(repoRoot, "test-vectors", "v1");
const publicKeyPath = join(vectorsDir, "test-public-key.pem");

function mutateAscii(bytes, from, to) {
  const source = Buffer.from(bytes);
  const index = source.indexOf(from);
  assert.notEqual(index, -1, `Unable to find ${from.toString("utf8")} in signature envelope`);
  source.write(to.toString("utf8"), index, to.length, "utf8");
  return source;
}

test("signed vector verifies with the public test key", async () => {
  const signed = await readFile(join(vectorsDir, "signed-basic-json.sm"));
  const publicKey = await readFile(publicKeyPath, "utf8");

  const inspectedWithoutKey = inspectSmBytes(signed);
  assert.equal(inspectedWithoutKey.hasSignature, true);
  assert.equal(inspectedWithoutKey.signatureAlgorithm, "ed25519");
  assert.equal(inspectedWithoutKey.signatureVerified, null);

  const inspectedWithKey = inspectSmBytes(signed, { publicKey });
  assert.equal(inspectedWithKey.signatureAlgorithm, "ed25519");
  assert.equal(inspectedWithKey.signatureVerified, true);

  const verified = verifySmBytes(signed, { publicKey });
  assert.equal(verified.ok, true);
  assert.equal(verified.signatureVerified, true);
});

test("signed vector without a public key remains unverified", async () => {
  const signed = await readFile(join(vectorsDir, "signed-basic-json.sm"));

  const verified = verifySmBytes(signed);
  assert.equal(verified.ok, true);
  assert.equal(verified.signatureVerified, null);
  assert.equal(verified.signatureAlgorithm, "ed25519");
});

test("tampered signed vector fails signature verification", async () => {
  const tampered = await readFile(join(vectorsDir, "tampered-signed-basic-json.sm"));
  const publicKey = await readFile(publicKeyPath, "utf8");

  assert.throws(() => verifySmBytes(tampered, { publicKey }), SmSignatureError);
});

test("missing signature fails when required", async () => {
  const unsigned = await readFile(join(vectorsDir, "basic-json.sm"));
  assert.throws(() => verifySmBytes(unsigned, { requireSignature: true }), SmSignatureRequiredError);
});

test("unsupported signature algorithm fails", async () => {
  const signed = await readFile(join(vectorsDir, "signed-basic-json.sm"));
  const publicKey = await readFile(publicKeyPath, "utf8");
  const unsupported = mutateAscii(signed, Buffer.from("ed25519"), Buffer.from("rsa-pss"));

  const inspection = inspectSmBytes(unsupported);
  assert.equal(inspection.signatureAlgorithm, "rsa-pss");
  assert.equal(inspection.signatureVerified, null);
  assert.throws(() => verifySmBytes(unsupported, { publicKey }), SmUnsupportedSignatureAlgorithmError);
});
