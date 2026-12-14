import { MongoClient } from "mongodb";
import { once } from "node:events";
import { createApp } from "./app.js";
import { sample } from "./sample.js";

const demo = process.argv.includes("--demo");
let temp = null;
let client;
let server;
let closing = false;

async function cleanup() {
  try {
    if (server?.listening) {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
  } finally {
    try {
      await client?.close();
    } finally {
      await temp?.stop();
    }
  }
}

try {
  temp = demo
    ? await (
        await import("mongodb-memory-server-core")
      ).MongoMemoryServer.create()
    : null;
  client = new MongoClient(
    temp?.getUri() ||
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/shortlist",
    { serverSelectionTimeoutMS: 5000 },
  );
  await client.connect();
  const jobs = client.db().collection("jobs");
  if (demo) await jobs.insertMany(sample());
  server = createApp(jobs).listen(
    Number(process.env.PORT || 3000),
    "127.0.0.1",
  );
  await once(server, "listening");
  console.log("Shortlist at http://127.0.0.1:" + server.address().port);

  async function close() {
    if (closing) return;
    closing = true;
    await cleanup();
  }

  process.once("SIGINT", () => {
    close().catch((error) =>
      console.error("Graceful shutdown error", error?.name),
    );
  });
  process.once("SIGTERM", () => {
    close().catch((error) =>
      console.error("Graceful shutdown error", error?.name),
    );
  });
} catch (error) {
  if (error.code === "EADDRINUSE")
    console.error("Port in use. Set PORT to a free port and retry.");
  else if (
    error.name === "MongoNetworkError" ||
    error.name === "MongoServerSelectionError"
  )
    console.error("Unable to connect to MongoDB.");
  else
    console.error("Unable to start Shortlist.", error?.name);
  try {
    await cleanup();
  } catch (cleanupError) {
    console.error("Startup cleanup error", cleanupError?.name);
  }
  process.exitCode = 1;
}
