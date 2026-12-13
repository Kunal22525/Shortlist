import React, { useEffect, useRef, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { stages, limits, validate } from "../shared";
import { request } from "./api";

export default function Editor({ job, onClose, onChange }) {
  const dialog = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(event) {
    event.preventDefault();
    const remove = event.nativeEvent.submitter.value === "delete";
    if (remove && !confirm("Delete this application permanently?")) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (!remove && validate(data)) return setError(validate(data));
    setBusy(true);
    try {
      const result = await request(
        remove ? "DELETE" : job._id ? "PUT" : "POST",
        job._id,
        remove ? undefined : data,
      );
      onChange(result, job._id);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      onCancel={(e) => (busy ? e.preventDefault() : onClose())}
    >
      <form onSubmit={submit}>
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
        {["company", "role", "location"].map((key) => (
          <label key={key}>
            {key}
            {key === "location" ? " (optional)" : ""}
            <input
              name={key}
              required={key !== "location"}
              maxLength={limits[key]}
              defaultValue={job[key]}
            />
          </label>
        ))}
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
          Notes
          <textarea
            name="notes"
            maxLength={limits.notes}
            defaultValue={job.notes}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : "Save application"}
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
