import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  Search,
  Columns3,
  List,
  Download,
  ArrowUpDown,
  CalendarCheck,
  BriefcaseBusiness,
  Archive,
} from "lucide-react";
import { localDay, stages, limits } from "../shared";
import { Board, Job, Agenda } from "./Jobs";
import Landscape from "./Landscape";
import Editor from "./Editor";
import { request } from "./api";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/newsreader/index.css";
import "./style.css";

function download(jobs) {
  const keys = [...Object.keys(limits), "stage", "date"];
  function cell(value) {
    const text = String(value ?? "");
    return (
      '"' +
      (/^[\s]*[+=@-]/.test(text) ? "'" : "") +
      text.replaceAll('"', '""') +
      '"'
    );
  }
  const csv = [
    keys.join(","),
    ...jobs.map((j) => keys.map((k) => cell(j[k])).join(",")),
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv" }));
  a.download = "shortlist-" + localDay() + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function App() {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState("");
  const [view, setView] = useState("Pipeline");
  const [board, toggle] = useState(localStorage.layout !== "list");
  const [query, search] = useState("");
  const [stage, filter] = useState("");
  const [sort, order] = useState("Newest first");
  const [editing, edit] = useState(null);
  const [busy, wait] = useState(false);
  const [loading, setLoading] = useState(true);
  const loadController = useRef(null);
  const focusAfterUpdate = useRef(null);
  useEffect(() => {
    if (busy || !focusAfterUpdate.current) return;
    const id = focusAfterUpdate.current;
    focusAfterUpdate.current = null;
    if (document.activeElement === document.body) {
      const target =
        document.querySelector('[aria-controls="actions-' + id + '"]') ??
        document.querySelector(".more") ??
        document.querySelector("main .primary");
      target?.focus();
    }
  }, [busy]);
  async function load() {
    loadController.current?.abort();
    const controller = new AbortController();
    loadController.current = controller;
    setError("");
    setLoading(true);
    try {
      const result = await request("GET", "", undefined, {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) setJobs(result);
    } catch (e) {
      if (e.kind !== "aborted" && !controller.signal.aborted)
        setError(e.message);
    } finally {
      if (loadController.current === controller) {
        loadController.current = null;
        setLoading(false);
      }
    }
  }
  useEffect(() => {
    load();
    return () => {
      const controller = loadController.current;
      loadController.current = null;
      controller?.abort();
    };
  }, []);
  if (!jobs)
    return (
      <main aria-busy={loading}>
        {error ? (
          <p role="alert">
            {error}
            <button onClick={load} disabled={loading}>
              Retry
            </button>
          </p>
        ) : (
          loading ? "Loading…" : "Unable to load applications."
        )}
      </main>
    );
  const active = jobs.filter((j) => j.stage !== "Closed");
  const due = active.filter((j) => j.date && j.date <= localDay()).length;
  const agenda = view === "Follow-ups",
    pipeline = view === "Pipeline",
    grid = pipeline && board;
  function reset(next = view) {
    search("");
    filter("");
    setView(next);
  }
  function change(result, id) {
    setJobs((old) =>
      id
        ? old.map((j) => (j._id === id ? result : j)).filter(Boolean)
        : [result, ...old],
    );
    edit(null);
    if (result)
      reset(
        result.stage === "Closed"
          ? "Archive"
          : agenda && result.date
            ? "Follow-ups"
            : "Pipeline",
      );
  }

  async function update(job, patch) {
    if (busy) return;
    if (document.activeElement.closest('[role="menu"]'))
      focusAfterUpdate.current = job._id;
    wait(true);
    setError("");
    try {
      const updated = await request("PUT", job._id, {
        ...Object.fromEntries(Object.keys(limits).map((k) => [k, job[k]])),
        date: job.date,
        stage: job.stage,
        version: job.version ?? 0,
        ...patch,
      });
      setJobs((old) => old.map((j) => (j._id === job._id ? updated : j)));
    } catch (e) {
      setError(e.message);
    } finally {
      wait(false);
    }
  }
  const shown = jobs.filter(
    (j) =>
      (pipeline
        ? j.stage !== "Closed"
        : agenda
          ? j.date && j.stage !== "Closed"
          : j.stage === "Closed") &&
      (!stage || j.stage === stage) &&
      Object.keys(limits)
        .map((k) => j[k])
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (agenda || sort === "Follow-up")
    shown.sort((a, b) => (a.date || "z").localeCompare(b.date || "z"));
  else if (sort === "Company")
    shown.sort((a, b) => a.company.localeCompare(b.company));
  const props = { jobs: shown, edit, update, busy };
  return (
    <>
      <header>
        <div className="wrap row">
          <strong className="brand">
            <svg viewBox="0 0 36 36">
              <path d="M2 10L19 2 34 8 17 16Z M2 19L17 25 34 17V12L17 20 2 14Z M2 28L17 34 34 26V21L17 29 2 23Z" />
            </svg>
            Shortlist
          </strong>
          <nav>
            {[
              ["Pipeline", BriefcaseBusiness],
              ["Follow-ups", CalendarCheck],
              ["Archive", Archive],
            ].map(([name, Icon]) => (
              <button
                key={name}
                aria-pressed={view === name}
                onClick={() => reset(name)}
              >
                <Icon />
                {name}
                {name === "Follow-ups" && due > 0 && <sub>{due}</sub>}
              </button>
            ))}
          </nav>
          <button className="export" onClick={() => download(jobs)}>
            <Download />
            Export CSV
          </button>
        </div>
      </header>
      <div className="hero">
        <Landscape />
        <div className="wrap">
          <h1>{pipeline ? "Job pipeline" : view}</h1>
          <p>
            {active.length} active applications <span>·</span> {due} follow-ups
            due
          </p>
        </div>
      </div>
      <main className="wrap">
        <div className="tools">
          {pipeline && (
            <div className="switch">
              {[
                ["Board", Columns3],
                ["List", List],
              ].map(([name, Icon], i) => (
                <button
                  key={name}
                  aria-pressed={board === !i}
                  onClick={() => {
                    toggle(!i);
                    localStorage.layout = i ? "list" : "board";
                    filter("");
                  }}
                >
                  <Icon />
                  {name}
                </button>
              ))}
            </div>
          )}
          <div className="search">
            <Search />
            <input
              type="search"
              placeholder="Search applications"
              aria-label="Search applications"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          {pipeline && !grid && (
            <select
              aria-label="Stage filter"
              value={stage}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All stages</option>
              {stages.slice(0, 4).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          {!agenda && (
            <div className="sort">
              <ArrowUpDown />
              <select
                aria-label="Sort by"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                {["Newest first", "Follow-up", "Company"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          )}
          <button
            className="primary"
            onClick={() =>
              edit({ stage: stage || "Saved", date: agenda ? localDay() : "" })
            }
          >
            <Plus />
            Add application
          </button>
        </div>
        {error && (
          <p role="alert">
            {error}
            <button onClick={load} disabled={loading}>
              {loading ? "Reloading…" : "Reload"}
            </button>
          </p>
        )}
        {loading && (
          <p className="updating-status" role="status" aria-busy="true">
            Reloading applications…
          </p>
        )}

        {busy && (
          <p className="updating-status" role="status">
            Updating application…
          </p>
        )}
        <div inert={busy} aria-busy={busy}>
          {!shown.length ? (
            <div className="empty">
              {query || stage ? (
                <>
                  No matches.
                  <button onClick={() => reset()}>Clear filters</button>
                </>
              ) : agenda ? (
                "No scheduled follow-ups."
              ) : pipeline ? (
                "Add your first application to begin."
              ) : (
                "Closed applications will appear here."
              )}
            </div>
          ) : grid ? (
            <Board {...props} />
          ) : agenda ? (
            <Agenda {...props} />
          ) : (
            shown.map((job) => (
              <Job key={job._id} {...{ job, edit, update, busy }} />
            ))
          )}
        </div>
      </main>
      {editing && (
        <Editor job={editing} onClose={() => edit(null)} onChange={change} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
