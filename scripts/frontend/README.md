# Receipt desk

Use a checkout with the project npm dependencies, Chrome, Java 21 and Maven 3.9. Run from the repository root as a regular user. The Spring verification fixture needs its Maven dependencies and a supported embedded PostgreSQL binary. Use only synthetic data.

- Run `node tests/ui-references.mjs` to check 14 trusted components in separate browser contexts with synthetic inputs.
- Run `sh scripts/frontend/verify.sh` for strict TSX checking and Chrome against the Spring receipt and review controllers. The script copies the service fixture to a temporary directory, starts loopback services, captures two screenshots and tears down the database. Set `LAB_M2` for an alternate Maven cache and `DSA_AXE_PATH` to a local axe.min.js for accessibility assertions.
- Run `RECEIPT_LAB_SECONDS=600 sh scripts/frontend/verify.sh` to keep the tested instance available for ten minutes. Open the printed loopback URL in two separate profiles. Sign in as `buyer` with `demo-fixture`. Use `other` with the same password to check isolation. The test session adapter uses CSRF and local accounts. Do not expose it externally.

## Practice

1. Submit a fresh reference E for 250 cents. Replay it unchanged, then change the amount. Compare the statuses and persisted row count in the Network panel.
2. Throttle requests. Switch from A to B while the first request is pending. Go offline, search again and retry after reconnecting. Check that only the current query owns the result.
3. Open the same review in both profiles. Save different text from each. Inspect If-Match and the 412 response. Compare the surviving draft with the new version before deciding which text to keep.
4. In Project Studio explain which guarantees require the database, which need client state and what a lost response means for retries.

The browser fixture only compiles checked-in sources. Written learner answers stay text. Regenerate server comparison sources and both coverage reports with `node --import tsx scripts/frontend-coverage.ts` after changing a reference.
