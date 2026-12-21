# MessMate - Supabase Setup & Attachment Instructions

This guide provides step-by-step instructions to create your Supabase database and attach it to your **MessMate** backend server.

---

## Step 1: Create a Supabase Project

1. Open [https://supabase.com](https://supabase.com) in your web browser.
2. Sign in or create a free Supabase account.
3. Click **"New Project"**.
4. Select your organization and enter:
   - **Name**: `MessMate-Database` (or any name you prefer)
   - **Database Password**: Set a strong password (remember it!)
   - **Region**: Choose the region closest to you (e.g. South Asia / Singapore / US East)
5. Click **"Create new project"** and wait ~1-2 minutes for Supabase to provision your PostgreSQL database.

---

## Step 2: Run the SQL Schema Migration Script

1. In your Supabase Dashboard left sidebar, click on **SQL Editor** (the `>_` icon).
2. Click **"New Query"**.
3. Open [`supabase/schema.sql`](../supabase/schema.sql) from your project workspace.
4. Copy the entire contents of `supabase/schema.sql` and paste it into the Supabase SQL Editor.
5. Click **"Run"** (or press `Ctrl + Enter` / `Cmd + Enter`).
6. You should see a green success message: **`Success. No rows returned`**.

> [!TIP]
> You can verify your tables were created by clicking on **Table Editor** in the left sidebar. You will see:
> - `users` (with pre-seeded demo accounts)
> - `menus` (with all 7 days of weekly menus pre-seeded)
> - `feedbacks`
> - `complaints`
> - `suggestions`
> - `food_items`

For complaint and suggestion evidence, also run
[`supabase/migrate-complaint-evidence.sql`](../supabase/migrate-complaint-evidence.sql)
in the SQL Editor. It adds JSON metadata columns, updates the supported decision
statuses, and creates the private `messmate-evidence` Storage bucket with a
15 MB per-file limit and an image/video MIME allowlist. It normalizes legacy
statuses and can be safely rerun if a previous attempt failed.

For an existing project, also run
[`supabase/migrate-suggestion-votes.sql`](../supabase/migrate-suggestion-votes.sql)
in the SQL Editor. It creates `public.suggestion_votes`, migrates existing
upvotes, enables server-only access, and refreshes the PostgREST schema cache.
The backend must use `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`;
do not use the anon key for this server-side feature.

The setup no longer seeds ratings, feedback, complaints, or suggestions. For an existing
database, run [`supabase/remove-demo-engagement.sql`](../supabase/remove-demo-engagement.sql)
to remove the old sample menu ratings and known sample activity. It preserves all rows in
`public.feedbacks`.

---

## Step 3: Get Your Supabase API Credentials

1. In your Supabase Dashboard, click on **Project Settings** (the gear icon at the bottom of the left sidebar).
2. Click on **API** under Configuration.
3. Copy these values:
   - **Project URL**: (e.g. `https://xyzcompany.supabase.co`)
   - The server-only **secret key** or legacy **`service_role` key** (under Project API keys).

---

## Step 4: Configure Your Backend Environment Variables

1. Copy `server/.env.example` to `server/.env` and open the new file in your editor.
2. Generate a unique signing secret and paste it along with your Supabase credentials:

```env
PORT=5000
JWT_SECRET=
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# Supabase credentials (Project Settings -> API Keys)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_PUBLISHABLE_KEY=your_publishable_key
SUPABASE_SECRET_KEY=your_secret_key
```

Generate a secret locally with
`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
Use that output as `JWT_SECRET`. Keep it private, do not commit it, and use the
same value on every backend instance. Changing it invalidates existing login
tokens.

Use `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY` for server-side database
and private Storage access; keep it private and never commit `.env`. Evidence is
uploaded by the backend and served using short-lived signed URLs. Do not put
these keys in the frontend environment.
Save the file.

---

## Step 5: Apply the Complaint Status Migration

For an existing database, run
[`supabase/migrate-complaint-statuses.sql`](../supabase/migrate-complaint-statuses.sql)
in the SQL Editor. New databases already have these statuses in
`supabase/schema.sql`. The admin workflow supports `Pending`, `Under Review`,
`Resolved`, and `Rejected`; admins can update a ticket and save a response from
the Admin Hub's **Manage Complaints** page.

To grant admin access, have the person register an account first, verify that
the email belongs to the intended administrator, then run this in the SQL
Editor using that exact email:

```sql
UPDATE public.users
SET role = 'admin'
WHERE email = 'admin@your-institution.edu';
```

Confirm exactly one account was updated. Never expose the Supabase secret key
or let users choose their role during public registration. The backend derives
permissions from the stored account role. The new admin must sign in again
after promotion to receive an admin session.

---

## Step 6: Start & Verify the Backend Server

1. Open a terminal in the `server` directory:
   ```bash
   cd server
   npm install
   npm run dev
   ```

2. Watch the console output. When Supabase is attached and the `menus` table is reachable, you will see:
   ```text
   [Supabase] Client initialized successfully for https://your-project-ref.supabase.co
   [Supabase] Database connection verified.
   [MessMate Server] Listening on http://localhost:5000
   ```

3. Open your browser or API client to verify the health check:
   `http://localhost:5000/api/health`

---

## Step 7: Verify Authentication and Complaint Updates

1. Start the backend and frontend and register a student with a password of at
   least 12 characters.
2. Log out and back in to verify credentials and the signed session.
3. Sign in as the account promoted to admin and open **Manage Complaints**.
4. Change a complaint status or save an admin response. Reload the page to
   confirm that the change persisted.
5. Sign back in as the student and confirm the current status/response is
   visible in their complaint list.

Login and registration are limited to 10 attempts per IP in a 15-minute window.
This in-memory limit resets when the server restarts and is per instance; use a
shared rate-limit store when deploying multiple backend instances.

## Features Enabled by Supabase Integration

- **Live Database Sync**: Users, registrations, daily food ratings, tickets, and community suggestions are stored in PostgreSQL on Supabase.
- **Role-Based Access Control (RBAC)**: Secure authorization for students and mess admins.
- **Dynamic Analytics**: Real-time aggregation of mess ratings, resolution rates, and top/bottom voted dishes.
