// Retain the original command as a read-only catalog review entry point.
const { spawnSync } = require("node:child_process");
const result = spawnSync(process.execPath, ["--import", "tsx", "scripts/audit-catalog.ts", ...process.argv.slice(2)], { stdio: "inherit" });
process.exitCode = result.status ?? 1;
