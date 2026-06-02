# API Design

The SDK APIs are centered on a small set of operations:
- `readSmFile(path)`
- `writeSmFile(path, payload, options)`
- `inspectSmFile(path)`
- `verifySmFile(path)`
- `decodePayload(path)`
- `encodePayload(payload, options)`

The design goal is to keep the SDK predictable, format-first, and reusable across app domains.

## Data model

- `manifest` is the human- and machine-readable description of the bundle.
- `metadata` carries optional operational hints for callers.
- Both blocks are treated as generic JSON objects by the core format.
- Known schema fields are validated; unknown fields are preserved.
- `manifestVersion` and `metadataVersion` default to `1` when omitted, but explicit values are recommended.
