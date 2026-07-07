# Moonshot Supplies

Supply reordering for Moonshot Games (Noblesville & Plainfield). Staff request items, a manager approves, and approved requests are grouped into per-store shopping lists for Amazon, Uline, and Instacart.

## How it works

Staff sign in with their Moonshot Google account and either pick an item from the catalog or describe something new, tag it to a location, and submit. Urgent "we're OUT" requests ping Slack immediately; everything else collects for a weekly review. A manager (role = `manager` in the `profiles` table) sees the approval queue, can adjust quantities, decline, and optionally add new items to the catalog so next time they're one click. The Order prep tab groups approved requests by location and vendor with product links; mark lines ordered as you go.

## Stack

- Frontend: React + Vite, hosted on Netlify
- Data + auth: Supabase (Postgres, Google OAuth, RLS)
- Notifications: Netlify functions → Slack incoming webhook

## Environment variables (Netlify)

| Var | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable key |
| `SUPABASE_URL` | Same URL, for the scheduled function |
| `SUPABASE_SECRET_KEY` | Supabase secret key (server-side only) |
| `SLACK_WEBHOOK_URL` | Slack incoming webhook for notifications |

## Local dev

```bash
npm install
npm run dev
```

Create a `.env` with the two `VITE_` vars above.

## Managers

New sign-ups get the `staff` role; `jayson@genmoonx.com` and `amanda@moonshotgamestore.com` are auto-promoted to `manager` (see `handle_new_user()` in `supabase/schema.sql`). To promote someone else, update their row in `profiles`.
