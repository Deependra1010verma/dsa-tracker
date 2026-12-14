// Restore only to a fresh database on a supplied disposable loopback replica.
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import mongoose from "mongoose";

const [folder, expectedHash, port] = process.argv.slice(2);
if (!folder || !/^[0-9a-f]{64}$/.test(expectedHash) || !/^[1-9]\d{0,4}$/.test(port) || +port > 65535)
  throw Error("Supply the private snapshot directory, manifest SHA-256 and disposable loopback replica port.");
const client = new mongoose.mongo.MongoClient("mongodb://127.0.0.1:" + port);
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const bson = mongoose.mongo.BSON;
try {
  const manifest = await readFile(path.join(folder,"manifest.json"));
  assert.equal(digest(manifest),expectedHash);
  const inventory = JSON.parse(manifest);
  assert.equal(inventory.format,"raw-bson-sequence-v1");
  const db = client.db("recovery_rehearsal_" + randomUUID().replaceAll("-",""));
  await client.withSession(session => session.withTransaction(async () => {
    for (const {name,count,sha256} of inventory.collections) {
      assert.ok(/^\w+$/.test(name));
      const bytes = await readFile(path.join(folder,name+".bson"));
      assert.equal(digest(bytes),sha256);
      const documents = [];
      for (let offset=0; offset<bytes.length;) {
        const length=bytes.readInt32LE(offset);
        assert.ok(length>=5 && length<=bytes.length-offset);
        documents.push(bson.deserialize(bytes.subarray(offset,offset+length),{promoteValues:false}));
        offset+=length;
      }
      assert.equal(documents.length,count);
      await db.createCollection(name,{session});
      if(count) await db.collection(name).insertMany(documents,{session});
      const restored = await db.collection(name).find({},{session,raw:true}).sort({_id:1}).toArray();
      assert.equal(digest(Buffer.concat(restored)),sha256);
    }
  }));
  console.log("Independent BSON restore matched every collection checksum on the disposable replica.");
} catch {
  console.error("Snapshot verification failed. Original workspace was not targeted.");
  process.exitCode=1;
} finally {await client.close();}
