# HelpHub — MERN Support Ticket Platform

A full-stack support desk application built with MongoDB, Express, React and Node.js. HelpHub lets users create and track requests while support agents triage, assign and resolve tickets in a shared workspace.

## Features
- JWT authentication (register/login) and role-aware access (`user`, `agent`, `admin`)
- Create, view, update and delete tickets (users can manage their own; agents/admins can manage all)
- Ticket status, priority, category, assignee and due-date fields
- Search, status/priority filters and pagination
- Ticket activity history, including who resolved each ticket and when
- SLA indicators for due soon, overdue, and resolved tickets
- Ticket comments, in-app notifications, and customer resolution ratings
- GridFS attachments (PDF, PNG, JPEG; maximum 5 MB per file)
- Staff bulk status/assignment actions and filtered CSV export
- Editable profile name, email, phone, department and job title (with role and membership date)
- Dashboard metrics and recent ticket list
- Reports for ticket status, priority, category, SLA risk, satisfaction, daily volume and team workload
- Searchable knowledge base with requester and staff guidance
- Staff and customer directories with live ticket counts and workload
- Admin automation rules that assign new tickets by category
- Admin workspace settings for the displayed workspace name and default ticket priority
- Server-side validation, centralized errors, Helmet, CORS and rate limiting

## Stack
- Frontend: React 18, Vite, React Router, Axios, Lucide React
- Backend: Node.js, Express, Mongoose, JWT, bcryptjs
- Database: MongoDB

## Architecture
```text
helphub-mern/
  client/                 React SPA
    src/
      components/         shared layout, route guard and status badge
      context/            authentication state
      pages/              dashboard, auth, profile, ticket list, form and detail
      services/           Axios API client
  server/
    src/
      config/             database connection
      controllers/        request handlers
      middleware/         auth, validation, error handling
      models/              User, Ticket, Comment, TicketHistory, Notification, AutomationRule, WorkspaceSettings
      routes/              REST route definitions
      utils/               async wrapper, GridFS and domain helpers
```

## Requirements
- Node.js 20.19+ (required by the patched Mongoose 9 / MongoDB driver dependency)
- MongoDB local instance or MongoDB Atlas connection string
- A current web browser

## Setup
1. Clone this repository and open its root folder.
2. Create `server/.env` by copying `server/.env.example`; set a private `JWT_SECRET` and your MongoDB connection string.
3. Install dependencies from PowerShell:
   ```bash
   cd server
   npm install
   cd ..\client
   npm install
   ```
4. Start MongoDB.
5. In a new terminal from the project root, run the API:
   ```bash
   cd server
   npm run dev
   ```
6. In another terminal from the project root, run the frontend:
   ```bash
   cd client
   npm run dev
   ```
7. Open the HTTP URL printed by Vite (normally `http://localhost:5173`; Vite selects another port if that one is already in use). Local development uses HTTP to avoid self-signed certificate warnings. Production deployments should use HTTPS provided by the hosting platform.

The Express API listens on `http://localhost:5000`; Vite proxies browser `/api` requests to it over the local development connection to avoid mixed content. Health check: `GET http://localhost:5000/api/health`.

## Production deployment (Render + MongoDB Atlas)
The included [render.yaml](render.yaml) builds the React app and serves it with the Express API from one Render web service. In production, the client uses the same HTTPS origin for `/api`; no localhost API address is compiled into the site. Uploaded attachments are stored in the MongoDB Atlas GridFS bucket `ticketAttachments`.

1. Create a MongoDB Atlas cluster and a database user with a strong, unique password. Restrict Network Access to the Render service's outbound IP ranges where available.
2. Push this project to a GitHub repository that you control, then create a Render Blueprint from that repository.
3. When prompted for `MONGODB_URI`, provide the Atlas connection string in Render's secure environment-variable form. Do not put it in source control or chat.
4. Render generates `JWT_SECRET` from the Blueprint. Confirm the build succeeds and open the HTTPS URL shown by Render.
5. Register a production account. Do not run `seed:demo` against production; the demo seeder is restricted to local `helphub_demo`.

Render's free service may sleep when idle. For a continuously available assessment demo, choose an always-on service plan and an Atlas plan appropriate for the expected traffic.

## First use
Register an account; new accounts have the `user` role. To load realistic demo tickets and requester/agent accounts, use a dedicated local demo database:
```powershell
cd server
$env:ALLOW_DEMO_SEED = "true"
$env:DEMO_MONGODB_URI = "mongodb://127.0.0.1:27017/helphub_demo"
$env:DEMO_USER_PASSWORD = "choose-a-local-password"
npm run seed:demo
```
The seed command refuses to run without the explicit opt-in and a MongoDB URI whose host is local and database name is exactly `helphub_demo`; it never reads `MONGODB_URI`. It creates or refreshes eight sample tickets and three demo users: `demo.requester@helphub.test` (user), `demo.agent@helphub.test` (agent), and `demo.admin@helphub.test` (admin). The requester can view their tickets; the agent and admin can triage and assign them. All three use the password supplied in `DEMO_USER_PASSWORD`; running the seed resets only these demo-account passwords and sample tickets in `helphub_demo`. Never use demo accounts or seed data in production.

## Environment variables
See `server/.env.example`. `JWT_SECRET` must be replaced with a long random value. The Render deployment serves the client and API from one origin, so production uses the default `/api` base URL. For a separate frontend/API deployment, set `CLIENT_URL` and `VITE_API_URL` to their HTTPS origins. Terminate TLS at a trusted hosting provider or reverse proxy.

## API overview
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Signed in | Current user |
| PATCH | `/api/auth/me` | Signed in | Update name and email |
| GET | `/api/tickets` | Signed in | List/filter tickets |
| POST | `/api/tickets` | Signed in | Create ticket |
| GET | `/api/tickets/:id` | Signed in | Ticket detail |
| PATCH | `/api/tickets/:id` | Owner/agent/admin | Update ticket |
| DELETE | `/api/tickets/:id` | Owner/admin | Delete ticket |
| POST | `/api/tickets/:id/comments` | Signed in | Add comment |
| POST | `/api/tickets/:id/rating` | Requester, after resolution | Rate a resolution once |
| GET/POST | `/api/tickets/:id/attachments` | Ticket access | List/upload GridFS attachments |
| GET/DELETE | `/api/tickets/:id/attachments/:fileId` | Ticket access | Download/delete an attachment |
| GET | `/api/tickets/dashboard/stats` | Signed in | Dashboard metrics |
| POST | `/api/tickets/bulk` | Agent/admin | Bulk status or assignee update (up to 100 tickets) |
| GET | `/api/tickets/export.csv` | Agent/admin | Export filtered tickets (up to 10,000) |
| GET | `/api/notifications` | Signed in | Recent in-app notifications |
| PATCH | `/api/notifications/:id/read` | Recipient | Mark one notification read |
| PATCH | `/api/notifications/read-all` | Signed in | Mark all notifications read |
| GET | `/api/reports/summary` | Agent/admin | Ticket, SLA, satisfaction and workload metrics |
| GET | `/api/directory/team` | Agent/admin | Staff directory and assigned workload |
| GET | `/api/directory/customers` | Agent/admin | Requester directory and ticket counts |
| GET/POST | `/api/automations` | Admin | List or create category-based assignment rules |
| PATCH/DELETE | `/api/automations/:id` | Admin | Update, pause, resume or delete an automation |
| GET | `/api/workspace/settings` | Signed in | Read workspace display name and defaults |
| PATCH | `/api/workspace/settings` | Admin | Update workspace display name and default priority |

## Testing
- Backend unit tests: from `server/`, run `npm test`.
- Frontend production build: from `client/`, run `npm run build`.
- Production dependency check: from `server/`, run `npm audit --omit=dev`.
- API smoke check: start the API and MongoDB, then request `GET http://localhost:5000/api/health`.
- Seed safety checks: covered by `server/src/utils/demoDatabase.test.js`; run the normal backend test command.
- Manual workflow checklist: see [docs/TESTING.md](docs/TESTING.md). Use disposable accounts and a non-production database.

## Known limitations
- Notifications are in-app only; email and push delivery are not configured.
- Attachments are limited to PDF, PNG, and JPEG files up to 5 MB.
- No password reset flow.
- No refresh-token rotation; JWT expires after 7 days.
- Dashboard charts are intentionally lightweight summary cards.
- Automated integration tests require a running test MongoDB URI (`TEST_MONGODB_URI`).

## Code0 AI development log
Code0 usage has **not yet been recorded** for this development session. Do not present suggested prompts or Copilot work as Code0 activity. Before submission, use the required Code0 VS Code extension and replace this note with 3–5 actual activities. For each, include the prompt, what Code0 suggested, what you independently verified, and the outcome.

## Demo
Add screenshots or a short screen recording of the running application to `docs/` before submitting. Use demo accounts and remove personal data and secrets.
