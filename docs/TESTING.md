# Manual test checklist

Use a disposable local database and test accounts.

## Verified during development
- `server`: `npm test` passes (including attachment signature checks, ticket access, resolution attribution, and demo database URI guard tests).
- `client`: `npm run build` completes successfully.
- `server`: `npm audit --omit=dev` reports no production dependency vulnerabilities.
- `GET /api/health` returns the API health response.
- `GET /api/tickets` without a token returns HTTP 401.
- The signed-in profile page opens from the header and sidebar profile links.
- Demo seeding refuses to run without the explicit `ALLOW_DEMO_SEED=true` opt-in.
- Staff reports, team directory and customer directory load from demo records; admin automation and workspace settings persist.
- A new ticket matching an enabled category rule is assigned to its configured staff member and records an activity event.

## Authentication
- [ ] Register with valid name/email/password.
- [ ] Reject invalid email and passwords shorter than 8 characters.
- [ ] Reject duplicate email.
- [ ] Login with correct credentials; reject incorrect credentials.
- [ ] Verify protected endpoints reject missing/invalid JWT.

## Tickets
- [ ] Create a ticket with valid fields.
- [ ] Create a ticket with a requested-by date and confirm it is saved.
- [ ] Reject title shorter than 5 characters and description shorter than 10.
- [ ] Seed demo data only into the dedicated `helphub_demo` database.
- [ ] List tickets; verify regular users only see their own.
- [ ] Search by title/description and filter by status/priority.
- [ ] Open ticket detail and add a comment.
- [ ] Verify non-owner cannot access another user's ticket.
- [ ] Promote a test account to `agent`; verify agent can update status, priority and assignee.
- [ ] Resolve a ticket as staff; verify the detail page names the resolver and displays the time and activity event.
- [ ] Reopen a resolved ticket; verify the old resolver attribution is cleared.
- [ ] Confirm past due dates are marked overdue and resolved tickets report whether the SLA was met.
- [ ] Use staff bulk controls to change status/assignee and export the filtered queue as CSV.
- [ ] Verify assignment, comment, and attachment events create in-app notifications for other ticket participants.
- [ ] Upload a valid PDF/PNG/JPEG; verify it is stored in GridFS and can be downloaded by ticket participants.
- [ ] Reject unsupported, signature-mismatched, and larger-than-5-MB attachments.
- [ ] Delete an attachment as its uploader or staff; deny deletion by another requester.
- [ ] Submit a one-time 1–5 customer rating after resolution; reject early or duplicate ratings.
- [ ] Update profile name, email, phone, department and job title; reject invalid phone numbers and malformed/duplicate email addresses.
- [ ] Delete a ticket and verify its comments, activity, notifications, and GridFS files are removed.

## Dashboard and resilience
- [ ] Verify dashboard counts match the database.
- [ ] Verify agents/admins can open reports and both directories; regular users are redirected and API access is denied.
- [ ] Search knowledge-base articles and filter by topic as a requester.
- [ ] Create, pause, resume and delete a category assignment rule as admin; verify it only affects newly created tickets.
- [ ] Update workspace name/default priority as admin and confirm new ticket forms use the saved priority.
- [ ] Verify non-admins cannot update workspace settings or manage automation rules.
- [ ] Verify unknown routes return JSON 404.
- [ ] Stop MongoDB and verify startup fails with a clear log.
- [ ] Test empty and malformed request bodies.
- [ ] Open the HTTP URL printed by Vite and verify `/api/health` is proxied.
