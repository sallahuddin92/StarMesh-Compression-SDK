# Release Checklist

- Confirm the release candidate version is `0.1.0-rc.1`
- Bump version numbers intentionally
- Update `CHANGELOG.md`
- Update `RELEASE_NOTES.md`
- Run unit and compatibility tests
- Run `STARMESH_MAIN_REPO_PATH=... npm run test:compat` against the main StarMesh repo path
- Run `npm run typecheck`
- Regenerate compatibility vectors
- Regenerate signed and tampered vectors and confirm the test public key is present
- Run `npm run pack:dry-run`
- Inspect package contents and published file whitelist
- Verify no examples or tests are accidentally published
- Check for local absolute paths in docs and package metadata
- Review signature policy and no-trust behavior without a public key
- Review security boundaries for decode and verify
- Confirm no app-specific logic leaked into the SDK core
- Review docs for compatibility and versioning accuracy
- Do not publish to npm until the release decision changes
