# Shortlist

A personal job application tracker for people who need to remember where they applied, what happened next and when to follow up.

![Shortlist dashboard with the active pipeline](docs/view-1360.png)

[Mobile layout](docs/view-390.png) · [Follow-up queue](docs/agenda.png)

## Try it locally

Install Node.js 24 with npm. Clone the repository with `git clone https://github.com/Kunal22525/Shortlist.git` and run `cd Shortlist`. From the project root run

```sh
npm ci
npm run demo
```

Open [Shortlist](http://127.0.0.1:3000) once the server prints its address. Demo mode builds the React app and starts a temporary MongoDB instance with twelve fictional records. The first run downloads a MongoDB binary, roughly 882 MB on the tested Windows machine. Stop with Ctrl+C. Each new demo starts fresh.

1. Select **Add application**, enter a company and role, and save.
2. Open the row, switch the stage to **Interview**, add a follow-up date and notes, and press Save.
3. Drag a card between columns or change its stage in the editor. Open Stage history to see when a role moved. Switch to List for a stage filter. The browser remembers your layout.
4. Sort by follow-up to see overdue items first and undated records last. Open Follow-ups to move a due task to tomorrow or mark it done. Done clears the task and date while retaining the application.
5. Add salary information, a recruiter contact and a job URL. Search includes these fields and notes. Export CSV downloads all current and archived applications, excluding history.
6. Change the stage to Closed to archive a role. Reopen it by editing its stage in Archive. Delete permanently removes the document after confirmation.

The interface uses locally bundled DM Sans and Newsreader, Lucide controls, Simple Icons for selected companies and an original SVG landscape. Sample companies illustrate the workflow and do not represent actual vacancies.

## Keep your data

Start a local MongoDB server or set `MONGODB_URI` in a private `.env` file to a connection string that includes a database name. These are the defaults.

```env
MONGODB_URI=mongodb://127.0.0.1:27017/shortlist
PORT=3000
```

```sh
npm run build
npm start
```

The app starts empty on a new database. Rebuild after client changes and restart Node after server changes. Demo mode always uses its own database.

## Architecture and API

React 19 renders the dashboard and native dialog in `client/`. Vite builds static assets into `dist/`. Express 5 serves them and the JSON API on one loopback port. Node connects through the official MongoDB driver in `server/start.js` and passes the jobs collection to `createApp`. This allows tests to exercise the same handlers with an isolated database.

| Request | Success |
| --- | --- |
| GET /api/jobs | 200 with newest ObjectIds first |
| POST /api/jobs | 201 with the new document |
| PUT /api/jobs/:id | 200 with the updated document |
| DELETE /api/jobs/:id | Send the current version in JSON, e.g. `{"version":3}`. Success returns 204 |

POST and PUT accept a complete job. For example

```json
{"company":"Orbit","role":"Engineer","stage":"Applied","date":"2028-02-29","location":"Remote","notes":"Contact recruiter"}
```

Company and role must contain text. Stage must be Saved, Applied, Interview, Offer or Closed. Use an empty string for no date. Calendar dates stay as YYYY-MM-DD strings to avoid shifting days between time zones. Optional location, notes, link, contact, salary and task fields default to empty strings. A task needs a date. Links must use HTTP or HTTPS without credentials. PUT accepts a version number for optimistic concurrency. A stale version returns 409. Stage history is maintained by the server. Older documents start tracking changes on their next stage transition. Shared validation in `shared.js` checks lengths and dates. The server selects allowed fields before writing. Errors use an `error` message with HTTP 400, 404, 413, 422, 500 or 503.

## Verification

- `npm test` runs Node HTTP tests against a temporary MongoDB process. They cover CRUD, invalid input, malformed JSON, missing records and direct database assertions.
- `npm run browser` builds the app and runs Playwright with installed Google Chrome. It checks both viewport widths, sorting, whitespace validation, creation, Enter-to-save, stage filtering, search and deletion across reloads. It also verifies board movement, archiving visibility, follow-up actions and CSV download, then regenerates the screenshots.
- Both suites passed locally on Windows with Node 24.11. A separate restart check retrieved the same document after restarting Express against the same MongoDB instance.

## AI development experience

The project used [Code0 for VS Code](https://marketplace.visualstudio.com/items?itemName=frigga.code0) for repository analysis, implementation and test planning. Codex assisted with the initial build, reviewed Code0's suggestions, made follow-up fixes and ran independent checks. The verification below describes checks against source code, MongoDB and Chrome.

| Task | Code0 contribution | Independent check and outcome |
| --- | --- | --- |
| Architecture | Traced the React editor through Express to MongoDB and reviewed stage history. | Source inspection confirmed that DELETE originally lacked a version check. The review also missed existing signal handlers, so the follow-up focused on cleanup reliability. |
| Concurrent deletes | Added version checks, a conditional MongoDB delete and separate 500 and 503 responses. | Two Chrome tabs opened the same job. After one saved a new role, the other received 409 on delete. MongoDB retained the newer role. |
| Accessible actions | Added card menus, keyboard controls and mobile styling. | Extra browser checks uncovered missing update callbacks in list and archive views. Codex corrected the callbacks and focus handling. Moving, archiving and reopening a card preserved its stage history. |
| Network reliability | Added cancellation, a configurable 15-second timeout and retryable loads. | Codex added Playwright checks for interrupted requests, timeouts, invalid JSON and stale edits. They verify that a failed save preserves the draft and does not trigger an automatic second POST. |
| Final testing | Identified gaps in CSV checks, date boundaries, history and rapid submissions. | The expanded tests check downloaded CSV content, invalid dates, ordinary edits versus stage changes and two rapid submissions. The submission guard prevents duplicate requests. |

## Limitations

This is a local single-user tool without authentication. Keep it on loopback. Filtering and sorting run in the browser on the full collection. The UI sends versions on update. PUT still permits clients to omit the version. DELETE requires a non-negative integer version. Use zero for a legacy record without one. Overdue markers appear in the dashboard only. There are no email reminders.



