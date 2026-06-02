# .sm v1 Compatibility Notes

This compatibility profile applies to the JS release candidate `0.1.0-rc.1`.

This repo follows the `.sm` v1 container layout used by the StarMesh reference implementation.

## Required fields
- manifestVersion
- metadataVersion
- magic bytes
- version
- codec id
- manifest block
- metadata block
- payload block
- checksum
- optional signature field
- content type
- created timestamp
- schema version

## Signature policy

- The optional signature block is encoded as a UTF-8 JSON envelope.
- The current supported algorithm is `ed25519`.
- The exact signed input is the canonical unsigned container bytes: all bytes from `magic` through `checksum`, excluding the appended signature block.
- `verifySmFile` must not claim signature verification when no public key is supplied.
- `requireSignature: true` must fail if the signature block is absent.
- Unsupported algorithms must fail explicitly rather than being guessed.
- `inspectSmFile` may report signature presence without verifying it when no public key is available.

## Compatibility rules
- A reader must reject unsupported container versions.
- A reader must reject checksum mismatches.
- A reader must preserve manifest and metadata blocks without assuming any app-specific structure.
- A writer should keep the layout stable for cross-language SDK parity.
- Known fields are validated and unknown fields are preserved.
- Manifest and metadata schema versions default to `1` if omitted, but explicit versions are recommended.

## Out of scope
- No app-specific assumptions belong in the core format.
- No network dependency belongs in the read/write path.
- No publishing workflow is defined in this repository.
- npm publish is optional for the current release candidate and is not being done yet.
