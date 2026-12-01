-- Ash's notes: letters she chooses to post (not every local draft) sync here so Bhimesh sees them
-- when he opens the same page. Reads and writes go through the ash-notes edge function (service
-- role key), never directly from the browser, so this table has no public policies.

create table if not exists public.ash_notes (
  id text primary key,
  title text not null default '',
  body text not null,
  date text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ash_notes enable row level security;
-- no policies: only the service role (used by the ash-notes edge function) can read or write
