import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.js";
import { once } from "node:events";
import { createApp } from "../server/app.js";

test("Jobs HTTP API", () =>
  fixture(async (url, jobs) => {
    const job = {
      company: "  Orbit ",
      role: "Developer",
      stage: "Applied",
      date: "2028-02-29",
    };
    async function send(method, status, data, path = "") {
      const res = await fetch(url + "/api/jobs" + path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: typeof data === "string" ? data : JSON.stringify(data),
      });
      assert.equal(res.status, status);
      if (status === 204) return;
      const json = await res.json();
      if (status >= 400) assert.ok(json.error);
      return json;
    }
    await send("POST", 400, "{");
    for (const invalid of [
      { role: " " },
      { link: "javascript:alert(1)" },
      { task: "Call", date: "" },
      { company: {} },
      { stage: "Other" },
      { date: "2027-02-29" },
      { date: "1900-02-29" },
      { date: "2028-04-31" },
      { date: "2028-13-01" },
      { date: "0000-01-01" },
      { notes: "a".repeat(2001) },
    ])
      await send("POST", 422, { ...job, ...invalid });
    assert.equal(await jobs.countDocuments(), 0);
    const saved = await send("POST", 201, { ...job, ignored: true });
    assert.equal(saved.company, "Orbit");
    assert.equal(saved.ignored, undefined);
    assert.deepEqual(await send("GET", 200), [saved]);
    const path = "/" + saved._id;
    await send("PUT", 422, { ...job, stage: null }, path);
    assert.equal((await jobs.findOne()).stage, "Applied");
    await send("PUT", 200, { ...job, stage: "Offer" }, path);
    assert.equal((await jobs.findOne()).stage, "Offer");
    await send("PUT", 409, { ...job, version: 1 }, path);
    const edited = await send(
      "PUT",
      200,
      { ...job, stage: "Offer", version: 2, history: [] },
      path,
    );
    assert.deepEqual(
      edited.history.map((h) => h.stage),
      ["Applied", "Offer"],
    );
    assert.equal(edited.version, 3);

    await send("DELETE", 409, { version: 2 }, path);
    const preserved = await jobs.findOne();
    assert.equal(preserved.stage, "Offer");
    assert.equal(preserved.version, 3);

    await send("DELETE", 422, {}, path);
    for (const version of [-1, 1.5, "3", null, true])
      await send("DELETE", 422, { version }, path);
    assert.equal(await jobs.countDocuments(), 1);

    await send("DELETE", 400, undefined, "/bad");
    await send("DELETE", 204, { version: 3 }, path);
    await send("DELETE", 404, { version: 3 }, path);
    await send("PUT", 404, job, path);
    assert.equal(await jobs.countDocuments(), 0);

    const legacy = await jobs.insertOne({
      company: "Legacy",
      role: "Developer",
      stage: "Saved",
      date: "",
    });
    await send("DELETE", 204, { version: 0 }, "/" + legacy.insertedId);
    assert.equal(await jobs.countDocuments(), 0);
  }));

test("calendar dates and stage history remain consistent", () =>
  fixture(async (url, jobs) => {
    async function send(method, status, data, path = "") {
      const res = await fetch(url + "/api/jobs" + path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      assert.equal(res.status, status);
      return status === 204 ? undefined : res.json();
    }

    const saved = await send("POST", 201, {
      company: "Calendar",
      role: "Planner",
      stage: "Applied",
      date: "2000-02-29",
    });
    assert.equal(saved.date, "2000-02-29");
    assert.deepEqual(
      saved.history.map((entry) => entry.stage),
      ["Applied"],
    );

    const unchanged = await send(
      "PUT",
      200,
      {
        company: "Calendar",
        role: "Planner",
        stage: "Applied",
        date: "2000-02-29",
        notes: "Updated without a stage change",
        version: 1,
      },
      "/" + saved._id,
    );
    assert.deepEqual(
      unchanged.history.map((entry) => entry.stage),
      ["Applied"],
    );
    assert.equal(unchanged.version, 2);

    const transitioned = await send(
      "PUT",
      200,
      {
        company: "Calendar",
        role: "Planner",
        stage: "Offer",
        date: "2000-02-29",
        notes: "Updated without losing history",
        version: 2,
      },
      "/" + saved._id,
    );
    assert.deepEqual(
      transitioned.history.map((entry) => entry.stage),
      ["Applied", "Offer"],
    );
    assert.ok(
      transitioned.history.every((entry) =>
        Number.isFinite(Date.parse(entry.at)),
      ),
    );
    assert.equal(transitioned.version, 3);
    assert.equal(await jobs.countDocuments(), 1);
  }));

test("HTTP 500 and 503 error responses", async () => {
  for (const [name, expectedStatus, error] of [
    [
      "unexpected",
      500,
      Object.assign(new Error("private database credential details"), {
        name: "Error",
      }),
    ],
    [
      "database",
      503,
      Object.assign(new Error("mongodb://user:password@private-host"), {
        name: "MongoServerSelectionError",
        code: "ECONNREFUSED",
      }),
    ],
  ]) {
    const jobs = {
      find() {
        throw error;
      },
    };
    const server = createApp(jobs).listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const res = await fetch(
        "http://127.0.0.1:" +
          server.address().port +
          "/api/jobs",
      );
      assert.equal(res.status, expectedStatus);
      const body = await res.json();
      assert.ok(body.error);
      assert.doesNotMatch(JSON.stringify(body), /password|mongodb:\/\//);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  }
});
