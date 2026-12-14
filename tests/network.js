import assert from "node:assert/strict";

export async function testNetwork(browser, url) {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const endpoint = "**/api/jobs";
  const button = (name) => page.getByRole("button", { name });
  const alert = (text) =>
    page.getByRole("alert").filter({ hasText: text }).waitFor();
  const waitForJobs = () => page.locator(".item-edit").first().waitFor();
  try {
    await page.clock.install();
    // Hold the first GET until the browser's own timeout fires.
    const pending = page.waitForRequest(endpoint);
    await page.route(endpoint, () => {}, { times: 1 });
    await page.goto(url);
    await pending;
    await page.clock.fastForward(15_100);
    await alert(/timed out/);
    await button("Retry").click();
    await waitForJobs();

    for (const [response, message] of [
      [null, /unable to connect/i],
      [{ status: 200, body: "<html>" }, /invalid response/],
      [
        { status: 500, json: { error: "internal details" } },
        /server encountered/,
      ],
      [
        { status: 503, json: { error: "database details" } },
        /temporarily unavailable/,
      ],
    ]) {
      await page.route(
        endpoint,
        (route) =>
          response ? route.fulfill(response) : route.abort("connectionreset"),
        { times: 1 },
      );
      await page.reload();
      await alert(message);
      await button("Retry").click();
      await waitForJobs();
    }

    await button("Add application").click();
    await page.locator("[name=company]").fill("Draft");
    const role = page.locator("[name=role]");
    await role.fill("Draft role");
    let posts = 0;
    await page.route(endpoint, (route) => {
      posts++;
      return route.abort("connectionreset");
    });
    await button("Save application").click();
    await alert(/unable to connect/i);
    assert.equal(await role.inputValue(), "Draft role");
    assert.ok(await button("Save application").isEnabled());
    await page.clock.fastForward(30_000);
    assert.equal(posts, 1);
    await page.unroute(endpoint);
    await page.keyboard.press("Escape");

    // A second client changes the same record while the editor is open.
    const job = (await (await page.request.get(url + "/api/jobs")).json()).find(
      (item) => item.stage !== "Closed",
    );
    await page
      .locator(".item")
      .filter({
        has: page.locator('[aria-controls="actions-' + job._id + '"]'),
      })
      .locator(".item-edit")
      .click();
    await role.fill("Keep my draft");
    const saved = await page.request.put(url + "/api/jobs/" + job._id, {
      data: { ...job, role: "Newer role" },
    });
    assert.equal(saved.status(), 200);
    await button("Save application").click();
    await alert(/changed in another tab/);
    assert.equal(await role.inputValue(), "Keep my draft");
    assert.ok(await button("Save application").isEnabled());
    const current = await (await page.request.get(url + "/api/jobs")).json();
    assert.equal(
      current.find((item) => item._id === job._id).role,
      "Newer role",
    );
    console.log("Network and stale editor checks passed");
  } finally {
    await page.close();
  }
}
