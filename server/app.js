import express from "express";
import { ObjectId } from "mongodb";
import { limits, validate } from "../shared.js";

export function createApp(jobs) {
  const app = express();
  app.use(express.json({ limit: "32kb" }));
  app.use(express.static("dist"));
  const route = "/api/jobs";
  app.param("id", (req, res, next, id) => {
    if (!ObjectId.isValid(id))
      return res.status(400).json({ error: "Invalid job ID." });
    req.filter = { _id: new ObjectId(id) };
    next();
  });
  app.get(route, async (req, res) =>
    res.json(await jobs.find().sort({ _id: -1 }).toArray()),
  );
  function parseJob(req, res, next) {
    const error = validate(req.body);
    if (error) return res.status(422).json({ error });
    const { stage, date } = req.body;
    req.job = { stage, date };
    for (const key of Object.keys(limits))
      req.job[key] = (req.body[key] ?? "").trim();
    next();
  }
  app.post(route, parseJob, async (req, res) => {
    req.job.history = [{ stage: req.job.stage, at: new Date() }];
    req.job.version = 1;
    const { insertedId } = await jobs.insertOne(req.job);
    res.status(201).json({ ...req.job, _id: insertedId });
  });
  app.put(route + "/:id", parseJob, async (req, res, next) => {
    const previous = await jobs.findOne(req.filter);
    if (!previous) return next();
    const conflict = () =>
      res
        .status(409)
        .json({
          error:
            "This application changed in another tab. Reload before editing.",
        });
    if (
      req.body.version !== undefined &&
      req.body.version !== (previous.version ?? 0)
    )
      return conflict();
    const update = { $set: req.job, $inc: { version: 1 } };
    if (previous.stage !== req.job.stage)
      update.$push = { history: { stage: req.job.stage, at: new Date() } };
    const job = await jobs.findOneAndUpdate(
      { ...req.filter, version: previous.version ?? { $exists: false } },
      update,
      { returnDocument: "after" },
    );
    if (!job) return conflict();
    res.json(job);
  });
  app.delete(route + "/:id", async (req, res, next) => {
    if (!(await jobs.deleteOne(req.filter)).deletedCount) return next();
    res.sendStatus(204);
  });
  app.use((req, res) =>
    res.status(404).json({ error: "Record not found. Refresh and try again." }),
  );
  app.use((err, req, res, next) => {
    if (err.status === 400 || err.status === 413)
      return res
        .status(err.status)
        .json({ error: "Invalid or oversized JSON." });
    console.error(err.name);
    res.status(503).json({ error: "Database unavailable. Please try again." });
  });
  return app;
}
