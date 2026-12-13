import React from "react";
import {
  CalendarDays,
  Plus,
  MoreHorizontal,
  Check,
  Clock3,
} from "lucide-react";
import {
  siFigma,
  siLinear,
  siStripe,
  siVercel,
  siNotion,
  siSpotify,
  siAirbnb,
  siDropbox,
  siSlack,
  siFramer,
  siRaycast,
  siAsana,
} from "simple-icons";
import { localDay, stages } from "../shared";
const logos = [
  siFigma,
  siLinear,
  siStripe,
  siVercel,
  siNotion,
  siSpotify,
  siAirbnb,
  siDropbox,
  siSlack,
  siFramer,
  siRaycast,
  siAsana,
];
function Logo({ company }) {
  const logo = logos.find(
    (l) => l.title.toLowerCase() === company.toLowerCase(),
  );
  const bg =
    company === "Figma" ? "#202124" : logo ? "#" + logo.hex : "#356353";
  return (
    <i style={{ background: bg }}>
      {logo ? (
        <svg viewBox="0 0 24 24">
          <path fill="white" stroke="none" d={logo.path} />
        </svg>
      ) : (
        company[0].toUpperCase()
      )}
    </i>
  );
}
function Due({ date }) {
  if (!date)
    return (
      <small>
        <CalendarDays />
        Set follow-up
      </small>
    );
  const today = localDay();
  return (
    <small className={date < today ? "danger" : date === today ? "today" : ""}>
      <CalendarDays />
      {date === today
        ? "Today"
        : date === localDay(1)
          ? "Tomorrow"
          : new Date(date + "T12:00").toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              ...(date.slice(0, 4) !== today.slice(0, 4)
                ? { year: "numeric" }
                : {}),
            })}
      {date < today ? " · overdue" : ""}
    </small>
  );
}
export function Job({ job, edit, board = false }) {
  return (
    <button
      className="item"
      draggable={board}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", job._id)}
      onClick={() => edit(job)}
    >
      <span className="identity">
        <Logo company={job.company} />
        <span>
          <strong>{job.company}</strong>
          <em>{job.location || "Location open"}</em>
        </span>
      </span>
      <b>{job.role}</b>
      {board ? (
        <MoreHorizontal className="more" />
      ) : (
        <span className={job.stage + " status"}>{job.stage}</span>
      )}
      <span className="bottom">
        <Due date={job.date} />
        {job.task && <em>{job.task}</em>}
      </span>
    </button>
  );
}
export function Board({ jobs, edit, update }) {
  return (
    <div className="board">
      {stages.slice(0, 4).map((stage) => {
        const group = jobs.filter((j) => j.stage === stage);
        return (
          <section
            key={stage}
            className={stage}
            onDragOver={(e) => {
              e.preventDefault();
              e.currentTarget.classList.add("over");
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget))
                e.currentTarget.classList.remove("over");
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.currentTarget.classList.remove("over");
              const job = jobs.find(
                (j) => j._id === e.dataTransfer.getData("text/plain"),
              );
              if (job && job.stage !== stage) update(job, { stage });
            }}
          >
            <div className="row lane">
              <h3 className="status">
                {stage} <sub>{group.length}</sub>
              </h3>
              <button
                aria-label={"Add to " + stage}
                onClick={() => edit({ stage })}
              >
                <Plus />
              </button>
            </div>
            {group.map((job) => (
              <Job key={job._id} {...{ job, edit }} board />
            ))}
            {!group.length && (
              <button className="blank" onClick={() => edit({ stage })}>
                Add a role
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
export function Agenda({ jobs, edit, update }) {
  return ["Overdue", "Today", "Upcoming"].map((title, i) => {
    const group = jobs.filter(
      (j) => Math.sign(j.date.localeCompare(localDay())) === i - 1,
    );
    return group.length ? (
      <section key={title}>
        <h3>
          {title} · {group.length}
        </h3>
        {group.map((job) => (
          <div key={job._id} className="agenda">
            <Job {...{ job, edit }} />
            <div className="row">
              {job.date <= localDay() && (
                <button onClick={() => update(job, { date: localDay(1) })}>
                  <Clock3 />
                  Tomorrow
                </button>
              )}
              <button onClick={() => update(job, { date: "", task: "" })}>
                <Check />
                Done
              </button>
            </div>
          </div>
        ))}
      </section>
    ) : null;
  });
}
