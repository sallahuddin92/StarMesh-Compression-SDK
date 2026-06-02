# Security

`.sm` v1 includes a checksum for integrity validation and an optional signature envelope for authenticity checks.

## Signing input

When signing is enabled, the signed bytes are the canonical unsigned container bytes: all bytes from `magic` through `checksum`, excluding the appended signature block.

## Signature format

- current supported algorithm: `ed25519`
- signature block format: UTF-8 JSON envelope with `algorithm` and base64 `signature`
- `inspectSmFile` may report signature presence without verifying it
- `verifySmFile` only reports verification success when a public key is supplied and verification actually succeeds

## Guidance
- Verify checksums before trusting payload contents.
- Treat optional signatures as an authenticity signal, not a blanket trust guarantee.
- Do not claim signature verification when no public key is supplied.
- Require signatures only when your application policy needs them.
- Avoid embedding secrets in containers that may be distributed offline.
- Keep application-specific validation outside the generic format.
- The SDK does not execute payloads and does not use network access in decode/inspect/verify paths.
- The manifest and metadata schemas are generic JSON blocks; unknown fields remain intact during read/write/inspect operations.
