import "server-only";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { MongoClient, type Db } from "mongodb";

// One client for the whole server process. In development, Next.js reloads
// modules on every change, so the client is kept on globalThis to avoid
// opening a new connection pool each time.
const globalForMongo = globalThis as unknown as {
  lessonliveMongoClient?: MongoClient;
  lessonliveLocalMongoStarted?: boolean;
};

/** Port used for the local development database when MONGODB_URI is empty. */
const LOCAL_PORT = 27028;
/** Better Auth uses transactions, which need a replica set (one node is enough). */
const LOCAL_REPLICA_SET = "rs0";

/** Finds a mongod program on this machine, or returns undefined. */
function findMongod(): string | undefined {
  if (process.env.MONGOD_BINARY && existsSync(process.env.MONGOD_BINARY)) {
    return process.env.MONGOD_BINARY;
  }
  const candidates = [
    "/opt/homebrew/bin/mongod",
    "/usr/local/bin/mongod",
    "/usr/bin/mongod",
  ];
  // Binaries downloaded by mongodb-memory-server (newest version first).
  const cache = path.join(homedir(), ".cache", "mongodb-binaries");
  if (existsSync(cache)) {
    const found = readdirSync(cache)
      .filter((name) => name.startsWith("mongod") && !name.endsWith(".md5"))
      .sort()
      .reverse()
      .map((name) => path.join(cache, name));
    candidates.unshift(...found);
  }
  return candidates.find((file) => existsSync(file));
}

/**
 * Development only: starts a local MongoDB on 127.0.0.1:27028 that keeps its
 * data in web/.data/mongo. It stops with the dev server. If one is already
 * running on that port (e.g. from an earlier dev server), it is reused.
 */
function startLocalMongo(): string {
  const uri = `mongodb://127.0.0.1:${LOCAL_PORT}/lessonlive?replicaSet=${LOCAL_REPLICA_SET}`;
  if (globalForMongo.lessonliveLocalMongoStarted) return uri;

  const mongod = findMongod();
  if (!mongod) {
    throw new Error(
      "MONGODB_URI is not set and no local MongoDB was found. Add MONGODB_URI to web/.env.local (see web/README.md).",
    );
  }
  const dbPath = path.join(process.cwd(), ".data", "mongo");
  mkdirSync(dbPath, { recursive: true });

  const child = spawn(
    mongod,
    [
      "--port", String(LOCAL_PORT),
      "--bind_ip", "127.0.0.1",
      "--dbpath", dbPath,
      "--replSet", LOCAL_REPLICA_SET,
    ],
    { stdio: "ignore" },
  );
  child.on("error", (error) => {
    console.error("[db] Could not start local MongoDB:", error.message);
  });
  process.once("exit", () => child.kill());
  globalForMongo.lessonliveLocalMongoStarted = true;
  void initLocalReplicaSet();
  console.log(`[db] MONGODB_URI is empty: using local MongoDB at ${uri} (data in .data/mongo)`);
  return uri;
}

/** Turns the local mongod into a one-node replica set (once; later runs are no-ops). */
async function initLocalReplicaSet() {
  const admin = new MongoClient(`mongodb://127.0.0.1:${LOCAL_PORT}/?directConnection=true`, {
    serverSelectionTimeoutMS: 20_000,
  });
  try {
    await admin.db("admin").command({
      replSetInitiate: {
        _id: LOCAL_REPLICA_SET,
        members: [{ _id: 0, host: `127.0.0.1:${LOCAL_PORT}` }],
      },
    });
  } catch (error) {
    // Code 23: already initialised, which is the normal case after the first run.
    if ((error as { code?: number }).code !== 23) {
      console.error("[db] Could not set up local MongoDB:", (error as Error).message);
    }
  } finally {
    await admin.close();
  }
}

export function getMongoClient(): MongoClient {
  if (!globalForMongo.lessonliveMongoClient) {
    let uri = process.env.MONGODB_URI;
    if (!uri) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "MONGODB_URI is not set. Add it to the server environment (see web/README.md).",
        );
      }
      uri = startLocalMongo();
    }
    globalForMongo.lessonliveMongoClient = new MongoClient(uri, { appName: "lessonlive" });
  }
  return globalForMongo.lessonliveMongoClient;
}

/** The app database: the name in MONGODB_URI, or MONGODB_DB if set. */
export function getDb(): Db {
  return getMongoClient().db(process.env.MONGODB_DB || undefined);
}
