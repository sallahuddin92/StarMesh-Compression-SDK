# StarMesh-Compression-SDK

StarMesh-Compression-SDK is the reference SDK repo for reading, writing, inspecting, and verifying `.sm` v1 containers.

The SDK repo is intentionally separate from the core StarMesh format repo:
- the format repo owns the container spec, reference encoder/decoder, and CLI
- this repo packages language SDKs for any app, backend, CLI tool, or device workflow that needs `.sm` files
- future SDKs will live here for JS/TS, Python, Android, and iOS without depending on a single downstream product

## What `.sm` is

`.sm` is a compact offline data container for structured lookup data, signed portable datasets, and small payload bundles.
It is meant for general-purpose content such as:
- JSON datasets
- product catalogs
- offline cache snapshots
- config bundles
- document indexes
- geo/place directories

The container format is general-purpose by design.
Manifest and metadata blocks are generic JSON objects; known fields are validated and unknown fields are preserved.

## JS SDK status

The JS package is the first reference implementation in this repo.
It supports:
- reading `.sm` files
- writing `.sm` files
- inspecting headers, manifest, and metadata
- verifying checksums
- verifying optional Ed25519 signatures
- decoding payloads
- encoding payloads

## Quick start

```bash
npm install
npm test
npm run typecheck
```

## Compatibility testing

```bash
STARMESH_MAIN_REPO_PATH=/path/to/main/starmesh-repo npm run test:compat
```

If `STARMESH_MAIN_REPO_PATH` is not set, cross-repo tests are skipped and the rest of the suite still runs.

## Distribution

You can consume the JS SDK without publishing to npm:

- Git dependency:
  - `npm install git+https://github.com/<org>/StarMesh-Compression-SDK.git#v0.1.0-rc.1`
- Local file dependency:
  - `npm install file:../StarMesh-Compression-SDK/packages/js`

Publishing to npm is optional and is not being done for this release candidate.

## Packaging check

```bash
npm run pack:dry-run
```

## Example APIs

```js
import {
  readSmFile,
  writeSmFile,
  inspectSmFile,
  verifySmFile,
  decodePayload,
  encodePayload
} from "./packages/js/src/index.js";
```

## SDK roadmap

The remaining language folders are staged as skeletons only. They define the packaging boundary for the future SDK family without pretending to be complete.

## Compatibility

The `.sm` v1 layout used here is compatible with the StarMesh format reference implementation.

## CI

The repository CI runs `npm install`, `npm test`, `npm run typecheck`, and `npm run pack:dry-run`. An optional compatibility job can run when `STARMESH_MAIN_REPO_PATH` is configured.
