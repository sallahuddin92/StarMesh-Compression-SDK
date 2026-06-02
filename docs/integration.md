# Integration Guide

## JS

Use the JS SDK when you need Node-based read/write access to `.sm` files.

## Python, Android, iOS

These folders are intentionally staged as skeletons. They define the future packaging surface for the separate SDK line without claiming production readiness.

## General integration patterns

Downstream apps can treat `.sm` files as portable offline bundles for structured lookup data. Common uses include JSON datasets, product catalogs, cache snapshots, config bundles, document indexes, and geo/place directories.

Manifest and metadata blocks follow the generic schemas in `docs/schema/`; known fields are validated, unknown fields are preserved, and the format does not define app-specific payload semantics.
