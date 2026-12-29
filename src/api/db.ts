import mongoose from "mongoose";
import { config } from "./config.js";
import { logStorageFailure } from "./storageDiagnostics.js";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const mongooseCache: MongooseCache = globalForMongoose.mongooseCache ?? {
  conn: null,
  promise: null,
};

globalForMongoose.mongooseCache = mongooseCache;

export async function connectDb(mongoUri: string) {
  if (!mongoUri) {
    throw new Error("MONGODB_URI is required");
  }

  if (mongooseCache.promise) return mongooseCache.promise;

  if (mongooseCache.conn && mongoose.connection.readyState === 1) {
    return mongooseCache.conn;
  }

  const hosted = config.vercel;
  mongooseCache.promise = (async () => {
    // A Vercel instance can resume with a stale topology. Retire its old
    // client before opening a new one, using one promise for all callers.
    if (mongooseCache.conn) await mongoose.connection.close();
    return mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: hosted ? 8000 : 30000,
      connectTimeoutMS: hosted ? 8000 : 30000,
      socketTimeoutMS: hosted ? 15000 : 45000,
      heartbeatFrequencyMS: hosted ? 30000 : 10000,
      family: 4,
      // A single socket serializes cold model initialization with live reads.
      // Keep one client per function and release idle capacity between bursts.
      maxPoolSize: hosted ? 3 : 5,
      maxIdleTimeMS: hosted ? 60_000 : 0,
      minPoolSize: 0,
      serverMonitoringMode: "auto",
    });
  })().then((connection) => {
    mongooseCache.conn = connection;
    return connection;
  }).catch((error) => {
    logStorageFailure("connection", error);
    throw error;
  }).finally(() => {
    mongooseCache.promise = null;
  });
  return mongooseCache.promise;
}
