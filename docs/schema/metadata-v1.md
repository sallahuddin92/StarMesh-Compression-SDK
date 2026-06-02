# Metadata Schema v1

`.sm` metadata blocks are UTF-8 JSON objects for operational hints and app-specific context that do not belong in the core header.

## Fields
- `metadataVersion` — version marker for the metadata schema; defaults to `1` if omitted
- `appDomain` — generic application domain label
- `payloadKind` — optional label for the payload category
- `cachePolicy` — optional cache policy hint
- `signingPolicy` — optional signing policy hint
- `compressionPurpose` — optional description of why the bundle is compressed
- `sourceDescription` — optional description of the source data
- `createdBy` — optional creator or packager name
- `notes` — optional free-form notes

## Preservation rules
- Unknown fields must be preserved by writers and readers.
- Writers should not discard custom metadata keys.
- Readers should return the original metadata object shape when the JSON is valid.

## Validation rules
- The metadata must be valid JSON.
- `metadataVersion` defaults to `1` if omitted.
- Known fields should be treated as optional unless an application imposes stricter policy.
