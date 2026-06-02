# Versioning

The `.sm` format uses explicit version fields so readers can reject incompatible containers.

## Rules
- `version` identifies the container format generation.
- `schemaVersion` identifies the manifest schema version.
- SDKs should reject unsupported future versions rather than guessing.
- Checksum failure and signature failure should be treated as explicit verification failures, not compatibility shifts.

## Compatibility stance
This repo is intentionally conservative about format changes so that cross-language SDKs can stay aligned.
