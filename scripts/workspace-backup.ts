import { randomUUID } from "node:crypto";
import { link, open, realpath, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { BackupError, decodeBackup, inSnapshot, makeBackup, mongoRows, planMongoRestore } from "../src/api/backup.js";
import { recoveryBackupBytes } from "../src/api/backupFormat.js";

const usage = "npm run workspace:backup -- export FILE | preview FILE | apply FILE PREVIEW_TOKEN";

async function loadBackup(filename: string) {
  const file = await open(filename, "r");
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > recoveryBackupBytes) {
      throw new BackupError("Select a regular workspace backup file of at most 32 MB.");
    }
    // Read at most the preflight size plus one byte, even if the file grows.
    const buffer = Buffer.alloc(stat.size + 1);
    let read = 0;
    while (read < buffer.length) {
      const { bytesRead } = await file.read(buffer, read, buffer.length - read, read);
      if (!bytesRead) break;
      read += bytesRead;
    }
    if (read !== stat.size) throw new BackupError("The backup file changed during reading.");
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer.subarray(0, read)));
    } catch {
      throw new BackupError("The backup is incomplete or invalid JSON.");
    }
    return decodeBackup(parsed, "mongo", recoveryBackupBytes);
  } finally {
    await file.close();
  }
}

async function writeBackup(filename: string, contents: string) {
  const temporary = filename + "." + randomUUID() + ".partial";
  try {
    await writeFile(temporary, contents, { flag: "wx", mode: 0o600, flush: true });
    // Publish only a complete file and refuse to overwrite an existing artifact.
    await link(temporary, filename);
  } finally {
    await unlink(temporary).catch(() => {});
  }
}

async function main() {
  const [action, filename, token, extra] = process.argv.slice(2);
  if (!filename || extra || (
    action === "apply" ? !token || !/^[a-f0-9]{64}$/.test(token) :
      (action !== "export" && action !== "preview") || token !== undefined
  )) throw new BackupError(usage);

  const uri = process.env.DSA_BACKUP_MONGODB_URI;
  const dbName = process.env.DSA_BACKUP_DATABASE;
  if (!uri || !dbName || !/^[\w-]{1,63}$/.test(dbName) || ["admin", "config", "local"].includes(dbName)) {
    throw new BackupError("Set DSA_BACKUP_MONGODB_URI and DSA_BACKUP_DATABASE explicitly for this operation.");
  }

  if (action === "export") {
    const root = await realpath(fileURLToPath(new URL("../", import.meta.url)));
    const directory = await realpath(path.dirname(filename));
    if (directory === root || directory.startsWith(root + path.sep))
      throw new BackupError("Choose a private backup directory outside the project checkout.");
  }
  // Validate the complete file before connecting to the destination.
  const incoming = action === "export" ? undefined : await loadBackup(filename);
  console.error(action === "export" ? "Reading a consistent database snapshot…" :
    action === "preview" ? "Comparing validated backup with the destination…" : "Applying the validated restore transaction…");
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 8000, maxPoolSize: 5, ...(action === "export" ? {autoIndex:false, autoCreate:false} : {}) });
  if (incoming) {
    const result = await planMongoRestore(incoming, recoveryBackupBytes, token);
    console.log(JSON.stringify(result, null, 2));
  } else {
    const rows = await inSnapshot((session) => mongoRows(session, recoveryBackupBytes));
    const backup = JSON.stringify(makeBackup(rows, "mongo", { limit: recoveryBackupBytes }));
    await writeBackup(filename, backup);
    console.log("Saved " + Buffer.byteLength(backup) + " bytes.");
  }
}

try {
  await main();
} catch (error) {
  // Driver errors may include connection or payload details. Keep those private.
  const code = (error as { code?: number | string })?.code;
  const message = error instanceof BackupError ? error.message :
    code === "EEXIST" ? "The output file already exists. Choose a new filename." :
    code === 11000 ? "A destination uniqueness constraint rejected the restore. Preview again before retrying." :
    "The recovery operation could not be confirmed. Verify the database and file, then preview again.";
  console.error(message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
