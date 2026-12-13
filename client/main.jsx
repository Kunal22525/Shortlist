import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Plus,
  Search,
  Bookmark,
  Send,
  MessagesSquare,
  Trophy,
  Archive,
  CalendarDays,
  ChevronRight,
  ArrowUpDown,
  BriefcaseBusiness,
} from "lucide-react";
import { stages } from "../shared";
import Editor from "./Editor";
import { request } from "./api";
import "./style.css";

const icons = [Bookmark, Send, MessagesSquare, Trophy, Archive];
function FollowUp({ date }) {
  if (!date) return <>—</>;
  const day = new Date(date + "T00:00:00");
  const late = day < new Date().setHours(0, 0, 0, 0);
  return (
    <span className={late ? "danger" : ""}>
      <CalendarDays />
      {day.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        ...(day.getFullYear() !== new Date().getFullYear()
          ? { year: "numeric" }
          : {}),
      })}
      {late ? " · overdue" : ""}
    </span>
  );
}
function App() {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState("");
  const [stage, setStage] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("Newest first");
  const [editing, edit] = useState(null);
  function load() {
    setError("");
    request()
      .then(setJobs)
      .catch((e) => setError(e.message));
  }
  useEffect(load, []);
  if (!jobs)
    return (
      <main>
        {error ? (
          <p role="alert">
            {error}
            <button onClick={load}>Retry</button>
          </p>
        ) : (
          "Loading applications…"
        )}
      </main>
    );
  function reset() {
    setStage("");
    setQuery("");
    setSort("Newest first");
  }
  function change(result, id) {
    setJobs(
      id
        ? jobs.map((j) => (j._id === id ? result : j)).filter(Boolean)
        : [result, ...jobs],
    );
    if (result) reset();
    edit(null);
  }
  const shown = jobs.filter(
    (j) =>
      (!stage || j.stage === stage) &&
      [j.company, j.role, j.location]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (sort === "Follow-up")
    shown.sort((a, b) => (a.date || "z").localeCompare(b.date || "z"));
  if (sort === "Company")
    shown.sort((a, b) => a.company.localeCompare(b.company));
  return (
    <>
      <header>
        <div className="row">
          <strong>
            <Layers />
            Shortlist
          </strong>
          <span>
            <BriefcaseBusiness />
            Personal workspace
          </span>
        </div>
      </header>
      <main>
        <div className="row">
          <h1>Applications</h1>
          <button
            className="primary"
            onClick={() => edit({ stage: stage || "Saved" })}
          >
            <Plus />
            Add application
          </button>
        </div>
        <div className="stats">
          {stages.map((s, i) => {
            const Icon = icons[i];
            return (
              <button
                key={s}
                className={s}
                aria-pressed={stage === s}
                onClick={() => setStage(stage === s ? "" : s)}
              >
                <i>
                  <Icon />
                </i>
                <div>
                  {s}
                  <b>{jobs.filter((j) => j.stage === s).length}</b>
                </div>
              </button>
            );
          })}
        </div>
        <article>
          <div className="row toolbar">
            <h2>
              {stage || "All applications"} <small>{shown.length}</small>
            </h2>
            <div className="tools">
              <span>
                <Search />
                <input
                  type="search"
                  aria-label="Search applications"
                  placeholder="Search roles or companies"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </span>
              <span>
                <ArrowUpDown />
                <select
                  aria-label="Sort by"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  {["Newest first", "Follow-up", "Company"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </span>
            </div>
          </div>
          <div className="grid headings">
            <div>Company & role</div>
            <div>Location</div>
            <div>Stage</div>
            <div>Follow-up</div>
          </div>
          {shown.map((j) => (
            <button key={j._id} onClick={() => edit(j)} className="grid item">
              <span>
                <i
                  style={{
                    background:
                      "hsl(" + j.company.charCodeAt(0) * 47 + " 49% 34%)",
                  }}
                >
                  {j.company[0].toUpperCase()}
                </i>
                <div>
                  <strong>{j.company}</strong>
                  {j.role}
                </div>
              </span>
              <div>{j.location || "—"}</div>
              <span className={"pill " + j.stage}>{j.stage}</span>
              <div>
                <FollowUp date={j.date} />
              </div>
              <ChevronRight />
            </button>
          ))}
          {!shown.length && (
            <center>
              {jobs.length ? (
                <>
                  No matches.<button onClick={reset}>Clear filters</button>
                </>
              ) : (
                "Add your first application to start tracking follow-ups."
              )}
            </center>
          )}
        </article>
      </main>
      {editing && (
        <Editor job={editing} onChange={change} onClose={() => edit(null)} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
