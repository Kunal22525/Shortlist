import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient } from "mongodb";
import { once } from "node:events";
import { createApp } from "../server/app.js";

export async function fixture(run) {
  const db = await MongoMemoryServer.create();
  const client = new MongoClient(db.getUri());
  let server;
  try {
    await client.connect();
    const jobs = client.db().collection("jobs");
    server = createApp(jobs).listen(0, "127.0.0.1");
    await once(server, "listening");
    await run("http://127.0.0.1:" + server.address().port, jobs);
  } finally {
    try {
      if (server) {
        await new Promise((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        );
      }
    } finally {
      try {
        await client.close();
      } finally {
        await db.stop();
      }
    }
  }
}
