import { MongoClient } from "mongodb";
import { createApp } from "./app.js";
import { sample } from "./sample.js";

const demo = process.argv.includes("--demo");
const temp = demo
  ? await (
      await import("mongodb-memory-server-core")
    ).MongoMemoryServer.create()
  : null;
const client = new MongoClient(
  temp?.getUri() ||
    process.env.MONGODB_URI ||
    "mongodb://127.0.0.1:27017/shortlist",
  { serverSelectionTimeoutMS: 5000 },
);
try {
  await client.connect();
  const jobs = client.db().collection("jobs");
  if (demo) await jobs.insertMany(sample());
  const server = createApp(jobs).listen(
    Number(process.env.PORT || 3000),
    "127.0.0.1",
    () => console.log("Shortlist at http://127.0.0.1:" + server.address().port),
  );
  async function close() {
    server.close();
    await client.close();
    await temp?.stop();
  }
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
} catch {
  console.error("Unable to start. Check MongoDB and MONGODB_URI.");
  await client.close();
  await temp?.stop();
  process.exitCode = 1;
}
