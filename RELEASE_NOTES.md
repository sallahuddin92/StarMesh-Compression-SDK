# StarMesh JS SDK 0.1.0-rc.1

This release candidate prepares the JS StarMesh Compression SDK for general-purpose `.sm` v1 use.

## Highlights
- `.sm` v1 read, write, inspect, verify, encode, and decode support
- Generic manifest and metadata schema handling with unknown-field preservation
- Checksum validation and explicit failure behavior for corrupted containers
- Ed25519 signature verification support
- Compatibility vectors for generic JSON datasets, product catalogs, offline caches, config bundles, and signed containers

## Distribution
- Use a Git dependency if you want to consume the SDK before npm publishing:
  - `npm install git+https://github.com/<org>/StarMesh-Compression-SDK.git#v0.1.0-rc.1`
- Use a local file dependency if you are developing against this repository:
  - `npm install file:../StarMesh-Compression-SDK/packages/js`
- npm publish is optional for this release candidate and is not being done yet.

## Scope
- JS is the only usable SDK in this release candidate.
- Python, Android, and iOS remain skeletons.
- No app-specific assumptions belong in the core `.sm` behavior.
