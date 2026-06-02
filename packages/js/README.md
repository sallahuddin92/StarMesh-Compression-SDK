# JS SDK

This package is the reference JS implementation for `.sm` v1.

## Install locally

From the SDK repo root, install this package by path:

```bash
npm install ./packages/js
```

If you are consuming it from another local project, use the relative path to this repo instead of publishing to npm.

## Distribution

This package is ready for release-candidate use, but npm publish is optional and not being done yet.

- Git dependency:
  - `npm install git+https://github.com/<org>/StarMesh-Compression-SDK.git#v0.1.0-rc.1`
- Local file dependency:
  - `npm install file:../StarMesh-Compression-SDK/packages/js`

Both approaches keep the JS SDK usable without requiring a published registry package.

## API

```js
import {
  readSmFile,
  writeSmFile,
  inspectSmFile,
  verifySmFile,
  decodePayload,
  encodePayload
} from "@starmesh/sdk-js";
```

## Write `.sm`

```js
await writeSmFile("./sample.sm", { hello: "world" }, {
  contentType: "application/json",
  manifest: {
    manifestVersion: 1,
    datasetId: "sample",
    datasetName: "Sample Dataset",
    schemaVersion: "1",
    recordCount: 1,
    createdAt: "2026-06-02T00:00:00Z",
    contentType: "application/json",
    producer: "example-app",
    compressionProfile: "default",
    compatibility: ["sm-v1"],
    tags: ["sample", "generic"],
    customField: "preserved"
  },
  metadata: {
    metadataVersion: 1,
    appDomain: "offline-first",
    payloadKind: "json",
    cachePolicy: "cache-first",
    signingPolicy: "optional",
    compressionPurpose: "demo bundle",
    sourceDescription: "Local sample data",
    createdBy: "example-app",
    notes: ["demo"]
  }
});
```

```js
await writeSmFile("./signed.sm", { hello: "world" }, {
  contentType: "application/json",
  manifest: {
    manifestVersion: 1,
    datasetId: "signed-sample",
    datasetName: "Signed Sample",
    schemaVersion: "1",
    recordCount: 1,
    createdAt: "2026-06-02T00:00:00Z",
    contentType: "application/json",
    producer: "example-app",
    compressionProfile: "default",
    compatibility: ["sm-v1"],
    tags: ["signed", "generic"]
  },
  metadata: {
    metadataVersion: 1,
    appDomain: "offline-first",
    payloadKind: "json",
    cachePolicy: "cache-first",
    signingPolicy: "required",
    compressionPurpose: "demo signature flow",
    sourceDescription: "Local sample data",
    createdBy: "example-app"
  },
  signature: {
    algorithm: "ed25519",
    privateKey
  }
});
```

## Read `.sm`

```js
const result = await readSmFile("./sample.sm");
console.log(result.decodedPayload);
```

## Inspect `.sm`

```js
const info = await inspectSmFile("./sample.sm");
console.log(info.checksumValid, info.manifest.datasetName);
```

## Verify `.sm`

```js
const status = await verifySmFile("./sample.sm");
console.log(status.ok);
```

## Signature policy

```js
const status = await verifySmFile("./signed.sm", {
  requireSignature: true,
  publicKey,
  signatureAlgorithm: "ed25519"
});
```

- unsigned files are allowed unless `requireSignature` is set
- when no `publicKey` is supplied, signature presence is reported but not verified
- only `ed25519` signatures are supported in this pass
- `verifySmFile` throws on missing required signatures, unsupported algorithms, or failed verification
- `inspectSmFile` reports `hasSignature`, `signatureAlgorithm`, `signatureVerified`, and `signatureRequired`
- manifest and metadata blocks are returned with unknown fields preserved

## Decode payload

```js
const payload = await decodePayload("./sample.sm");
```

## Error handling

```js
import { SmChecksumError, SmUnsupportedVersionError } from "@starmesh/sdk-js";

try {
  await readSmFile("./corrupted.sm");
} catch (error) {
  if (error instanceof SmChecksumError) {
    console.error("Checksum failed");
  }
  if (error instanceof SmUnsupportedVersionError) {
    console.error("Version is not supported");
  }
}
```

## Current limitations

- JS is the only reference SDK with working read/write behavior right now
- Python, Android, and iOS folders are skeletons only
- `.sm` support is currently scoped to v1 compatibility
- large payload behavior should still be validated in integration tests that match your deployment profile
- signature verification is limited to Ed25519 and the built-in Node.js crypto APIs
- unsigned files are not trusted simply because they are readable
- manifest and metadata are generic JSON blocks, not app-specific headers

## Compatibility

This package is compatible with `.sm` v1 only. Unsupported versions fail safely instead of being guessed.
