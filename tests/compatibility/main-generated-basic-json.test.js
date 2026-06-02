import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import {
  decodeSmContainer,
  inspectSmBytes,
  verifySmBytes
} from "../../packages/js/src/index.js";
import { compatTest, getMainCliPath, getMainRepoPath } from "./_helpers.js";

compatTest("main StarMesh CLI generated vector is readable by the SDK", async () => {
  const mainRepoPath = getMainRepoPath();
  const mainCli = getMainCliPath(mainRepoPath);
  const tempDir = await mkdtemp(join(tmpdir(), "starmesh-main-to-sdk-"));
  const inputPath = join(tempDir, "input.json");
  const manifestPath = join(tempDir, "manifest.json");
  const metadataPath = join(tempDir, "metadata.json");
  const outputPath = join(tempDir, "reference-basic-json.sm");

  const payload = {
    title: "Generic offline dataset",
    items: [
      { id: "cfg-1", value: "alpha" },
      { id: "cfg-2", value: "beta" }
    ]
  };
  await writeFile(inputPath, JSON.stringify(payload, null, 2));
  await writeFile(manifestPath, JSON.stringify({
    manifestVersion: 1,
    datasetId: "basic-json",
    datasetName: "Basic JSON Dataset",
    schemaVersion: "1",
    recordCount: 2,
    createdAt: "2026-06-02T00:00:00Z",
    contentType: "application/json",
    producer: "StarMesh CLI",
    compressionProfile: "default",
    compatibility: ["sm-v1"],
    tags: ["generic", "json", "offline"],
    releaseChannel: "stable"
  }, null, 2));
  await writeFile(metadataPath, JSON.stringify({
    metadataVersion: 1,
    appDomain: "offline-first",
    payloadKind: "structured-json",
    cachePolicy: "cache-first",
    signingPolicy: "optional",
    compressionPurpose: "baseline",
    sourceDescription: "Generic key-value sample data",
    reviewer: "sdk-compat"
  }, null, 2));

  execFileSync(mainCli, [
    "pack",
    "--input",
    inputPath,
    "--output",
    outputPath,
    "--content-type",
    "application/json",
    "--manifest",
    manifestPath,
    "--metadata",
    metadataPath
  ], {
    cwd: mainRepoPath,
    stdio: "pipe",
    encoding: "utf8"
  });

  const bytes = await readFile(outputPath);
  const inspection = inspectSmBytes(bytes);
  assert.equal(inspection.checksumValid, true);
  assert.ok(inspection.manifest);
  assert.equal(inspection.metadata.appDomain, "offline-first");
  assert.equal(inspection.manifest.manifestVersion, 1);
  assert.equal(inspection.manifest.releaseChannel, "stable");
  assert.equal(inspection.metadata.metadataVersion, 1);
  assert.equal(inspection.metadata.reviewer, "sdk-compat");

  const verification = verifySmBytes(bytes);
  assert.equal(verification.ok, true);
  assert.equal(verification.checksumValid, true);

  const decoded = decodeSmContainer(bytes);
  assert.equal(decoded.manifest.releaseChannel, "stable");
  assert.equal(decoded.metadata.reviewer, "sdk-compat");
  assert.deepEqual(decoded.decodedPayload, payload);
});
