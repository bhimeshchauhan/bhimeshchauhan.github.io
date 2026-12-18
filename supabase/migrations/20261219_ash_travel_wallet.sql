-- Travel Wallet: boarding passes and other documents, private to the trip.
-- Same gate as flights and hotel (trip_can 'reservations'), plus the uploader. Files live in the private bucket under
-- '<trip_id>/<user_id>/docs/<file>' and are only ever opened through short-lived signed URLs.

create table if not exists public.travel_documents (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.travel_trips(id) on delete cascade,
  reservation_id uuid references public.travel_reservations(id) on delete set null,
  uploader uuid not null references auth.users(id),
  kind text not null default 'boarding_pass' check (kind in ('boarding_pass','ticket','confirmation','other')),
  title text not null default '',
  storage_path text not null,
  mime text not null,
  bytes bigint not null,
  created_at timestamptz not null default now()
);
alter table public.travel_documents enable row level security;
create policy travel_docs_read on public.travel_documents for select using (uploader = auth.uid() or public.travel_trip_can(trip_id,'reservations'));
create policy travel_docs_insert on public.travel_documents for insert with check (uploader = auth.uid() and public.travel_trip_can(trip_id,'edit'));
create policy travel_docs_delete on public.travel_documents for delete using (uploader = auth.uid());

-- Photos and documents share the bucket; documents need the reservations permission, photos the photos one.
drop policy if exists travel_obj_read on storage.objects;
create policy travel_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'travel-private' and (
    (storage.foldername(name))[2] = auth.uid()::text
    or ((storage.foldername(name))[3] is distinct from 'docs' and public.travel_trip_can(((storage.foldername(name))[1])::uuid, 'photos'))
    or ((storage.foldername(name))[3] = 'docs' and public.travel_trip_can(((storage.foldername(name))[1])::uuid, 'reservations'))));
