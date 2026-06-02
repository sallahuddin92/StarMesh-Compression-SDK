# Manifest Schema v1

`.sm` manifest blocks are UTF-8 JSON objects that describe the bundle at a high level.

## Fields
- `manifestVersion` — version marker for the manifest schema; defaults to `1` if omitted
- `datasetId` — stable dataset identifier; recommended and must be a non-empty string when present
- `datasetName` — human-readable dataset name; recommended and must be a non-empty string when present
- `schemaVersion` — logical schema version string for the dataset
- `recordCount` — non-negative integer record count when present
- `createdAt` — ISO-8601 timestamp string when present
- `contentType` — MIME content type string when present
- `producer` — producer or packager name when present
- `compressionProfile` — optional named compression profile
- `compatibility` — optional array of compatibility tags
- `tags` — optional array of string tags

## Preservation rules
- Unknown fields must be preserved by writers and readers.
- Legacy alias fields may still be read if present, but new writes should use the generic fields above.
- Writers should not drop extra fields that are already present in the manifest JSON.

## Validation rules
- The manifest must be valid JSON.
- `datasetId` and `datasetName`, when present, must be non-empty strings.
- `schemaVersion` must be a string when present.
- `recordCount`, when present, must be a non-negative integer.
- `createdAt`, when present, must be an ISO-8601 string.
- `contentType`, when present, must be a string.
- `tags`, when present, must be an array of strings.
