-- Ash's Travel journal, Phase 1: trips, members, itinerary, private reservations, photos.
-- Everything is private by default. Access is by trip membership (Supabase Auth); the browser uses the
-- anon key + the signed-in user's JWT, so these row-level-security policies ARE the access control.
-- No trip content (dates, flights, hotel) belongs in this file: the repository is public. Seed it with
-- scripts/seed-trip.mjs from the git-ignored supabase/private/*.json instead.

create extension if not exists pgcrypto;

create table if not exists public.travel_trips (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text not null default '',
  destination text not null,
  lat double precision,
  lng double precision,
  timezone text not null default 'UTC',
  start_date date not null,
  end_date date not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- role: owner (Ash) controls sharing; traveller can add; viewer only sees what the owner allows.
create table if not exists public.travel_trip_members (
  trip_id uuid references public.travel_trips(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','traveller','viewer')),
  can_see_photos boolean not null default false,
  can_see_locations boolean not null default false,
  can_see_reservations boolean not null default false,
  primary key (trip_id, user_id)
);

create or replace function public.travel_trip_role(t uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from travel_trip_members where trip_id = t and user_id = auth.uid()
$$;
create or replace function public.travel_trip_can(t uuid, what text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select case what
    when 'photos' then role in ('owner','traveller') or can_see_photos
    when 'locations' then role in ('owner','traveller') or can_see_locations
    when 'reservations' then role in ('owner','traveller') or can_see_reservations
    when 'edit' then role in ('owner','traveller')
    when 'own' then role = 'owner'
    else false end
  from travel_trip_members where trip_id = t and user_id = auth.uid()), false)
$$;

create table if not exists public.travel_itinerary_days (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.travel_trips(id) on delete cascade,
  day date not null,
  title text not null default '',
  position int not null default 0,
  unique (trip_id, day)
);

-- The original plan is never overwritten: `original` is frozen at insert, edits touch the live columns,
-- and what really happened is `status` + `actual_*` (kept apart from the plan).
create table if not exists public.travel_activities (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.travel_trips(id) on delete cascade,
  day_id uuid not null references public.travel_itinerary_days(id) on delete cascade,
  title text not null,
  note text not null default '',
  kind text not null default 'outdoor' check (kind in ('indoor','outdoor','travel','food')),
  lat double precision,
  lng double precision,
  planned_time text,
  position int not null default 0,
  fixed boolean not null default false,       -- a booking or deadline: never moved automatically
  origin text not null default 'planned' check (origin in ('planned','discovered')),
  status text not null default 'planned' check (status in ('planned','completed','skipped')),
  actual_time text,
  original jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Flights, hotel, booking references: members only, and only if the owner allowed it.
create table if not exists public.travel_reservations (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.travel_trips(id) on delete cascade,
  kind text not null check (kind in ('flight','stay','other')),
  title text not null,
  details jsonb not null default '{}'::jsonb,
  position int not null default 0
);

create table if not exists public.travel_photos (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.travel_trips(id) on delete cascade,
  uploader uuid not null references auth.users(id),
  storage_path text not null,
  thumb_path text,
  mime text not null,
  bytes bigint not null,
  sha256 text not null,
  hash_scope text not null default 'full' check (hash_scope in ('full','sampled')),
  is_video boolean not null default false,
  width int, height int, orientation int,
  camera text,
  taken_local text,                  -- wall-clock capture time 'YYYY-MM-DDTHH:MM:SS' from EXIF, no timezone guessing
  taken_offset text,                 -- '-06:00' when the camera recorded it
  taken_source text not null default 'unknown' check (taken_source in ('exif','user','file_modified','unknown')),
  lat double precision, lng double precision,
  location_source text not null default 'unknown' check (location_source in ('metadata','user','ai','unknown')),
  place_name text,
  day_id uuid references public.travel_itinerary_days(id) on delete set null,
  activity_id uuid references public.travel_activities(id) on delete set null,
  caption text not null default '',
  created_at timestamptz not null default now(),
  unique (trip_id, sha256)           -- duplicate detection that survives retries
);
create index if not exists travel_photos_trip_time on public.travel_photos (trip_id, taken_local);

create table if not exists public.travel_weather_snapshots (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.travel_trips(id) on delete cascade,
  fetched_at timestamptz not null default now(),
  payload jsonb not null
);

alter table public.travel_trips enable row level security;
alter table public.travel_trip_members enable row level security;
alter table public.travel_itinerary_days enable row level security;
alter table public.travel_activities enable row level security;
alter table public.travel_reservations enable row level security;
alter table public.travel_photos enable row level security;
alter table public.travel_weather_snapshots enable row level security;

create policy travel_trips_read on public.travel_trips for select using (public.travel_trip_role(id) is not null);
create policy travel_trips_create on public.travel_trips for insert with check (created_by = auth.uid());
create policy travel_trips_edit on public.travel_trips for update using (public.travel_trip_can(id,'own'));
create policy travel_members_read on public.travel_trip_members for select using (user_id = auth.uid() or public.travel_trip_can(trip_id,'own'));
create policy travel_members_owner_write on public.travel_trip_members for all using (public.travel_trip_can(trip_id,'own')) with check (public.travel_trip_can(trip_id,'own'));
create policy travel_days_read on public.travel_itinerary_days for select using (public.travel_trip_role(trip_id) is not null);
create policy travel_days_write on public.travel_itinerary_days for all using (public.travel_trip_can(trip_id,'edit')) with check (public.travel_trip_can(trip_id,'edit'));
create policy travel_act_read on public.travel_activities for select using (public.travel_trip_role(trip_id) is not null);
create policy travel_act_write on public.travel_activities for all using (public.travel_trip_can(trip_id,'edit')) with check (public.travel_trip_can(trip_id,'edit'));
create policy travel_res_read on public.travel_reservations for select using (public.travel_trip_can(trip_id,'reservations'));
create policy travel_res_write on public.travel_reservations for all using (public.travel_trip_can(trip_id,'own')) with check (public.travel_trip_can(trip_id,'own'));
create policy travel_photos_read on public.travel_photos for select using (uploader = auth.uid() or public.travel_trip_can(trip_id,'photos'));
create policy travel_photos_insert on public.travel_photos for insert with check (uploader = auth.uid() and public.travel_trip_can(trip_id,'edit'));
create policy travel_photos_update on public.travel_photos for update using (uploader = auth.uid()) with check (uploader = auth.uid());
create policy travel_photos_delete on public.travel_photos for delete using (uploader = auth.uid());
create policy travel_weather_read on public.travel_weather_snapshots for select using (public.travel_trip_role(trip_id) is not null);
create policy travel_weather_write on public.travel_weather_snapshots for insert with check (public.travel_trip_can(trip_id,'edit'));

-- When someone creates a trip they become its owner, so a new trip needs no code or manual SQL.
create or replace function public.travel_owner_on_create() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into travel_trip_members (trip_id, user_id, role) values (new.id, new.created_by, 'owner')
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists travel_trips_owner on public.travel_trips;
create trigger travel_trips_owner after insert on public.travel_trips for each row execute function public.travel_owner_on_create();

-- Private media bucket. Paths are '<trip_id>/<user_id>/<file>'. No public read: the app uses short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit)
values ('travel-private', 'travel-private', false, 524288000)
on conflict (id) do update set public = false;

create policy travel_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'travel-private' and (
    (storage.foldername(name))[2] = auth.uid()::text
    or public.travel_trip_can(((storage.foldername(name))[1])::uuid, 'photos')));
create policy travel_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'travel-private'
    and (storage.foldername(name))[2] = auth.uid()::text
    and public.travel_trip_can(((storage.foldername(name))[1])::uuid, 'edit'));
create policy travel_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'travel-private' and (storage.foldername(name))[2] = auth.uid()::text);
