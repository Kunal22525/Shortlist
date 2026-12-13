# Shortlist

A personal job application tracker for people who need to remember where they applied, what happened next and when to follow up.

![Shortlist dashboard with the active pipeline](docs/view-1360.png)

[Mobile layout](docs/view-390.png) · [Follow-up queue](docs/agenda.png)

## Try it locally

Install Node.js 24 with npm. From the project root run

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
| DELETE /api/jobs/:id | 204 without a body |

POST and PUT accept a complete job. For example

```json
{"company":"Orbit","role":"Engineer","stage":"Applied","date":"2028-02-29","location":"Remote","notes":"Contact recruiter"}
```

Company and role must contain text. Stage must be Saved, Applied, Interview, Offer or Closed. Use an empty string for no date. Calendar dates stay as YYYY-MM-DD strings to avoid shifting days between time zones. Optional location, notes, link, contact, salary and task fields default to empty strings. A task needs a date. Links must use HTTP or HTTPS without credentials. PUT accepts a version number for optimistic concurrency. A stale version returns 409. Stage history is maintained by the server. Older documents start tracking changes on their next stage transition. Shared validation in `shared.js` checks lengths and dates. The server selects allowed fields before writing. Errors use an `error` message with HTTP 400, 404, 413, 422 or 503.

## Verification

- `npm test` runs Node HTTP tests against a temporary MongoDB process. They cover CRUD, invalid input, malformed JSON, missing records and direct database assertions.
- `npm run browser` builds the app and runs Playwright with installed Google Chrome. It checks both viewport widths, sorting, whitespace validation, creation, Enter-to-save, stage filtering, search and deletion across reloads. It also verifies board movement, archiving visibility, follow-up actions and CSV download, then regenerates the screenshots.
- Both suites passed locally on Windows with Node 24.11. A separate restart check retrieved the same document after restarting Express against the same MongoDB instance.

## AI development experience

Codex assisted with implementation and tests. The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) version 2.3.2 was installed in an isolated profile. Its bundled local indexer ran directly against Git commits. The checks below used its dependency catalog. No authenticated Code0 AI chat or model-generated Code0 suggestions were used.

| Activity | Code0 finding | Independent verification and outcome |
| --- | --- | --- |
| API review (60086fb) | Three internal dependencies resolved, but the catalog reported zero routes. | Reviewed the handlers and exercised all four HTTP methods. The dynamic route variable was present in the source despite the empty route catalog. |
| Client integration (16d9feb) | The catalog linked both React components and the Express app to shared.js, and both components to the API client. | Built with Vite and tested whitespace rejection in Chrome and directly through HTTP. Both paths rejected blank roles. |
| Test isolation (441da17) | Both test scripts imported the fixture, which imported server/app.js independently of server/start.js. | Checked the fixture's temporary URI and verified inserts and deletes directly against its collection. No configured personal database is needed. |
| Keyboard regression (21cd243) | The incremental index parsed two changed files and reused thirteen, with no unresolved imports. | Checked the button order and tested Enter in an existing role field. The edited stage persisted through reload and deletion still required confirmation. |

## Limitations

This is a local single-user tool without authentication. Keep it on loopback. Filtering and sorting run in the browser on the full collection. The UI sends versions on update. Unversioned API writes and deletions have no stale-client protection. Overdue markers appear in the dashboard only. There are no email reminders.


