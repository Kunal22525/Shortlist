import React, { useEffect, useRef, useState } from "react";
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

function JobMenu({ job, edit, update, busy }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const menu = useRef(null);
  const menuId = "actions-" + job._id;

  function close(restore = false) {
    setOpen(false);
    if (restore) trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (
        !menu.current?.contains(event.target) &&
        !trigger.current?.contains(event.target)
      )
        close();
    };
    document.addEventListener("pointerdown", outside);
    menu.current?.querySelector("[role='menuitem']")?.focus();
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function navigate(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
      return;
    }
    const items = [
      ...menu.current.querySelectorAll("[role='menuitem']:not([disabled])"),
    ];
    const index = items.indexOf(document.activeElement);
    let next;
    if (event.key === "ArrowDown") next = (index + 1) % items.length;
    if (event.key === "ArrowUp")
      next = (index - 1 + items.length) % items.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = items.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      items[next]?.focus();
    }
  }

  return (
    <div
      className="action-menu"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="more"
        aria-label={"Actions for " + job.company}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={busy}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal />
      </button>
      {open && (
        <div
          ref={menu}
          id={menuId}
          className="action-popover"
          role="menu"
          aria-label={"Actions for " + job.company}
          onKeyDown={navigate}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              edit(job);
            }}
          >
            Edit application
          </button>
          <span className="menu-label" role="presentation">
            Move to another stage
          </span>
          {stages
            .filter((stage) => stage !== job.stage && stage !== "Closed")
            .map((stage) => (
              <button
                key={stage}
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  update(job, { stage });
                }}
              >
                {stage}
              </button>
            ))}
          {job.stage !== "Closed" && (
            <button
              type="button"
              role="menuitem"
              className="archive-action"
              onClick={() => {
                close();
                update(job, { stage: "Closed" });
              }}
            >
              Archive application
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function Job({ job, edit, update, board = false, busy = false }) {
  return (
    <div
      className="item"
      draggable={board}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", job._id)}
    >
      <button
        type="button"
        className="item-edit"
        aria-label={"Edit " + job.company + " " + job.role}
        onClick={() => edit(job)}
        disabled={busy}
      >
        <span className="identity">
          <Logo company={job.company} />
          <span>
            <strong>{job.company}</strong>
            <em>{job.location || "Location open"}</em>
          </span>
        </span>
        <b>{job.role}</b>
        {!board && <span className={job.stage + " status"}>{job.stage}</span>}
        <span className="bottom">
          <Due date={job.date} />
          {job.task && <em>{job.task}</em>}
        </span>
      </button>
      <JobMenu {...{ job, edit, update, busy }} />
    </div>
  );
}

export function Board({ jobs, edit, update, busy }) {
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
              <Job key={job._id} {...{ job, edit, update, busy }} board />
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

export function Agenda({ jobs, edit, update, busy }) {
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
            <Job {...{ job, edit, update, busy }} />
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
