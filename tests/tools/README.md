# Test tools

Helpers for checks run by hand. They aren't test suites, so nothing runs them automatically.

- **`sync-harness.js`**: two (or more) devices syncing through one in-memory Google Drive. Each device is its own jsdom page with its own storage. `drive.readFails = true` makes the next read fail, and `dev.reload()` restarts a device with its storage. Give it 8 or more transactions, because with fewer the merge loops. Set `VAULT=<path>` to load another copy of `index.html`. Built for the sync sweep of 15 Nov 2026.
- **`ios-edge-spoof.js`**: draws iOS 26's top blur and darkening over a page in desktop Chrome, measured from iPhone screenshots, so the top bar can be checked without a phone. Run `installIOSEdge()` in the page.
