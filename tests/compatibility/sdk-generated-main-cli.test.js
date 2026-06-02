import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { encodePayload } from "../../packages/js/src/index.js";
import { compatTest, getMainCliPath, getMainRepoPath } from "./_helpers.js";

compatTest("SDK-generated vector is readable by the main StarMesh CLI", async () => {
  const mainRepoPath = getMainRepoPath();
  const mainCli = getMainCliPath(mainRepoPath);
  const tempDir = await mkdtemp(join(tmpdir(), "starmesh-sdk-to-main-"));
  const outputPath = join(tempDir, "sdk-generated.sm");
  const unpackedPath = join(tempDir, "unpacked.json");

  const payload = {
    products: [
      { id: "P-100", name: "Snack Bar", inStock: true },
      { id: "P-101", name: "Seasoning Mix", inStock: true }
    ]
  };
  const bytes = encodePayload(payload, {
    contentType: "application/json",
    manifest: {
      manifestVersion: 1,
      datasetId: "product-catalog",
      datasetName: "Product Catalog",
      schemaVersion: "1",
      recordCount: 2,
      createdAt: "2026-06-02T00:00:00Z",
      contentType: "application/json",
      producer: "StarMesh SDK",
      compressionProfile: "lookup-optimized",
      compatibility: ["sm-v1"],
      tags: ["catalog", "products", "offline"],
      releaseChannel: "preview"
    },
    metadata: {
      metadataVersion: 1,
      appDomain: "offline-first",
      payloadKind: "product-catalog",
      cachePolicy: "stale-while-revalidate",
      signingPolicy: "optional",
      compressionPurpose: "compact catalog lookup",
      sourceDescription: "Generic product catalog sample data",
      reviewer: "main-cli"
    }
  });
  await writeFile(outputPath, bytes);

  const inspectOutput = execFileSync(mainCli, [
    "inspect",
    "--input",
    outputPath
  ], {
    cwd: mainRepoPath,
    encoding: "utf8"
  });
  const verifyOutput = execFileSync(mainCli, [
    "verify",
    "--input",
    outputPath
  ], {
    cwd: mainRepoPath,
    encoding: "utf8"
  });

  assert.match(inspectOutput, /"checksumValid": true/);
  assert.match(inspectOutput, /"datasetName": "Product Catalog"/);
  assert.match(inspectOutput, /"releaseChannel": "preview"/);
  assert.match(inspectOutput, /"reviewer": "main-cli"/);
  assert.match(verifyOutput, /"ok": true/);

  execFileSync(mainCli, [
    "unpack",
    "--input",
    outputPath,
    "--output",
    unpackedPath
  ], {
    cwd: mainRepoPath,
    encoding: "utf8"
  });

  const unpacked = JSON.parse(await readFile(unpackedPath, "utf8"));
  assert.deepEqual(unpacked, payload);
});
