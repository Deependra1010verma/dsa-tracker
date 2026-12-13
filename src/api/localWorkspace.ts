import mongoose from "mongoose";

export class WorkspaceStartError extends Error {}

type DriverFailure = {
  name?: string;
  code?: string | number;
  syscall?: string;
  cause?: DriverFailure;
  reason?: { servers?: Map<unknown, { error?: DriverFailure }> };
};

function workspaceFailure(operation: string, error: unknown, shortSrvHost: boolean) {
  const failure = error as DriverFailure;
  const causes = [failure, failure.cause];
  for (const server of failure.reason?.servers?.values() ?? []) {
    causes.push(server.error, server.error?.cause);
  }
  const detail = causes.find(cause => cause?.syscall === "querySrv" || cause?.syscall === "queryTxt");
  const code = detail?.code ?? causes.find(cause => cause?.code !== undefined)?.code;
  // Driver messages and topology descriptions can contain private hosts or credentials.
  const name = typeof failure.name === "string" && /^(?:Error|Mongo[A-Za-z]+Error)$/.test(failure.name)
    ? failure.name : "Driver error";
  const safeCode = typeof code === "number" || (typeof code === "string" && /^(?:E[A-Z0-9_]+|CERT_[A-Z0-9_]+|UNABLE_TO_[A-Z0-9_]+|SELF_SIGNED_CERT_IN_CHAIN|DEPTH_ZERO_SELF_SIGNED_CERT)$/.test(code))
    ? `, ${code}` : "";
  const operationDetail = detail ? `, ${detail.syscall}` : "";
  const prefix = `Cannot read the selected workspace during ${operation} (${name}${operationDetail}${safeCode}).`;
  if (detail) {
    const hint = shortSrvHost
      ? "The SRV URI has a single-label host. Copy the full hostname from the working MongoDB connection."
      : "Check the full hostname and whether the current DNS resolver can resolve its SRV and TXT records.";
    return new WorkspaceStartError(`${prefix} ${hint}`);
  }
  if (code === 18 || code === 13) {
    return new WorkspaceStartError(`${prefix} Check the original database credentials, authSource and read permissions.`);
  }
  return new WorkspaceStartError(`${prefix} Check the original connection settings and database access.`);
}

/** Read the selected database before Mongoose connects models or creates indexes. */
export async function checkExistingWorkspace(uri: string, topicSlugs: string[]): Promise<void> {
  const binding = /^mongodb(?:\+srv)?:\/\/([^/?#]+)\/[^/?#]+(?:\?[^#]*)?$/.exec(uri);
  if (!binding) {
    throw new WorkspaceStartError("Set MONGODB_URI to the original MongoDB URI with its confirmed database name in the path.");
  }
  if (binding[1].indexOf("@") !== binding[1].lastIndexOf("@")) {
    throw new WorkspaceStartError("MONGODB_URI contains multiple unescaped @ separators. Percent-encode @ in the MongoDB username or password as %40 and keep the separator before the hostname.");
  }

  let client: mongoose.mongo.MongoClient;
  try {
    client = new mongoose.mongo.MongoClient(uri, {
      maxPoolSize: 1, serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000, socketTimeoutMS: 5000,
    });
  } catch {
    throw new WorkspaceStartError("Invalid MONGODB_URI. Check the scheme, database name, encoded credentials and original options.");
  }

  let operation = "hello (connect and verify topology)";
  try {
    const db = client.db();
    const hello = await db.command({ hello: 1 });
    if (!(hello.setName || hello.msg === "isdbgrid")) {
      throw new WorkspaceStartError("This database topology does not support planner and backup transactions. Confirm the original replica set or sharded cluster.");
    }
    operation = "topics.findOne (verify existing curriculum)";
    const recognized = await db.collection("topics").findOne(
      { slug: { $in: topicSlugs } }, { projection: { _id: 1 } },
    );
    if (!recognized) {
      throw new WorkspaceStartError("No recognized CareerOS curriculum in the selected database. Confirm the original cluster and database name. Startup stopped before initialization.");
    }
  } catch (error) {
    if (error instanceof WorkspaceStartError) throw error;
    const host = client.options.srvHost;
    throw workspaceFailure(operation, error, Boolean(host && !host.includes(".")));
  } finally {
    await client.close();
  }
}
