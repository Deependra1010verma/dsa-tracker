// Independent BSON recovery for a locally selected workspace. Does not initialize application models.
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import mongoose from "mongoose";
import dotenv from "dotenv";

const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const uri = dotenv.parse(await readFile(new URL("../.env", import.meta.url))).MONGODB_URI;
const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
try {
  const db = client.db();
  if (db.databaseName !== process.argv[2]) throw Error("Database selection mismatch");
  const collections = (await db.listCollections({}, {nameOnly:true}).toArray()).map(c => c.name)
    .filter(name => name !== "workspaceloginsessions" && !name.startsWith("system.")).sort();
  if (!collections.includes("problems") || collections.some(name=>!/^\w+$/.test(name))) throw Error("Unexpected inventory");
  const snapshot = await client.withSession(session => session.withTransaction(async () => {
    const result = [];
    for (const name of collections) {
      const docs = await db.collection(name).find({}, { session, raw:true }).sort({_id:1}).toArray();
      if (!docs.every(doc=>Buffer.isBuffer(doc) && doc.readInt32LE()===doc.length)) throw Error("Expected raw BSON");
      result.push({name, count:docs.length, bytes:Buffer.concat(docs)});
    }
    return result;
  }, { readConcern:{level:"snapshot"}, readPreference:"primary" }));
  const dir = path.join(homedir(),"CareerOS-Recovery");
  await mkdir(dir, {mode:0o700,recursive:true});
  const folder = await mkdtemp(path.join(dir,"snapshot-"));
  const manifest = [];
  for (const {name,count,bytes} of snapshot) {
    const file=path.join(folder,name+".bson");
    await writeFile(file,bytes,{flag:"wx",mode:0o600,flush:true});
    const sha256=hash(bytes);
    if(hash(await readFile(file))!==sha256)throw Error("Readback mismatch");
    manifest.push({name,count,sha256});
  }
  const metadata=JSON.stringify({format:"raw-bson-sequence-v1",collections:manifest},null,2);
  await writeFile(path.join(folder,"manifest.json"),metadata,{mode:0o600,flag:"wx",flush:true});
  console.log(path.basename(folder),hash(metadata),Object.fromEntries(manifest.map(m=>[m.name,m.count])));
} catch {
  console.error("Recovery snapshot did not complete. Verify private configuration, database selection, file permissions and snapshot access.");
  process.exitCode=1;
} finally {await client.close();}
