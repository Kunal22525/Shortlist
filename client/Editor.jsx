import React, { useEffect, useRef, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { stages, limits, validate } from "../shared";
import { request } from "./api";

export default function Editor({ job, onClose, onChange }) {
  const dialog = useRef(null);
  const submitting = useRef(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [operation, setOperation] = useState("Saving…");
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const remove = event.nativeEvent.submitter?.value === "delete";
    if (remove && !confirm("Delete this application permanently?")) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.version = job.version ?? 0;
    if (!remove && validate(data)) return setError(validate(data));
    submitting.current = true;
    setOperation(remove ? "Deleting…" : "Saving…");
    setError("");
    setBusy(true);
    try {
      const payload = remove ? { version: job.version ?? 0 } : data;
      const result = await request(
        remove ? "DELETE" : job._id ? "PUT" : "POST",
        job._id,
        payload,
      );
      onChange(result, job._id);
    } catch (e) {
      setError(e.message);
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      aria-busy={busy}
      onCancel={(e) => (busy ? e.preventDefault() : onClose())}
    >
      <form onSubmit={submit} aria-busy={busy}>
        <div className="row">
          <h2 id="title">{job._id ? "Edit" : "Add"} application</h2>
          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <section>
          {["company", "role"].map((key) => (
            <label key={key}>
              {key}
              <input
                name={key}
                required
                maxLength={limits[key]}
                defaultValue={job[key]}
              />
            </label>
          ))}
        </section>
        <section>
          <label>
            Location
            <input
              name="location"
              maxLength={limits.location}
              defaultValue={job.location}
            />
          </label>
          <label>
            Salary range
            <input
              name="salary"
              placeholder="e.g. ₹18–22 LPA"
              maxLength={limits.salary}
              defaultValue={job.salary}
            />
          </label>
        </section>
        <section>
          <label>
            Stage
            <select name="stage" defaultValue={job.stage}>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Follow-up
            <input name="date" type="date" defaultValue={job.date} />
          </label>
        </section>
        <label>
          Next action
          <input
            name="task"
            placeholder="Send a thank-you note"
            maxLength={limits.task}
            defaultValue={job.task}
          />
        </label>
        <label>
          Contact
          <input
            name="contact"
            placeholder="Recruiter name or email"
            maxLength={limits.contact}
            defaultValue={job.contact}
          />
        </label>
        <label>
          Job posting
          <input
            name="link"
            type="url"
            placeholder="https://"
            maxLength={limits.link}
            defaultValue={job.link}
          />
        </label>
        {job.link && /^https?:\/\//i.test(job.link) && (
          <a href={job.link} target="_blank" rel="noreferrer">
            Open saved posting ↗
          </a>
        )}
        <label>
          Notes
          <textarea
            name="notes"
            maxLength={limits.notes}
            defaultValue={job.notes}
          />
        </label>
        {job.history?.length > 0 && (
          <details>
            <summary>Stage history ({job.history.length})</summary>
            {[...job.history].reverse().map((h, i) => (
              <p key={i}>
                {h.stage} · {new Date(h.at).toLocaleString()}
              </p>
            ))}
          </details>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button className="primary" disabled={busy}>
            {busy ? operation : "Save application"}
          </button>
          {job._id && (
            <button
              style={{ order: -1 }}
              className="danger"
              disabled={busy}
              formNoValidate
              value="delete"
            >
              <Trash2 />
              Delete
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
