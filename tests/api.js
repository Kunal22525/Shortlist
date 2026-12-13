import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.js";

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
    await send("DELETE", 400, undefined, "/bad");
    await send("DELETE", 204, undefined, path);
    await send("DELETE", 404, undefined, path);
    await send("PUT", 404, job, path);
    assert.equal(await jobs.countDocuments(), 0);
  }));
