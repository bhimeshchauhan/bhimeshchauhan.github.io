-- The trip's cover picture: 'inspo:<id>' (a sample photo shipped with the site) or 'photo:<uuid>' (one of Ash's own).
alter table public.travel_trips add column if not exists cover text;

-- Trips Bhimesh was on too show as pink hearts on the atlas; the rest are hers alone.
alter table public.travel_trips add column if not exists together boolean not null default false;

-- One line to remember each day by.
alter table public.travel_itinerary_days add column if not exists note text not null default '';
