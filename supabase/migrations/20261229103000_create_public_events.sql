create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text check (description is null or char_length(description) <= 1000),
  event_date date not null,
  event_time time,
  venue text not null check (char_length(btrim(venue)) between 1 and 120),
  area text not null check (char_length(btrim(area)) between 1 and 120),
  organizer_name text not null check (char_length(btrim(organizer_name)) between 1 and 120),
  ticket_url text check (ticket_url is null or (char_length(ticket_url) <= 500 and ticket_url ~* '^https?://')),
  created_at timestamptz not null default now()
);

create index events_event_date_time_idx on public.events (event_date, event_time);

alter table public.events enable row level security;

grant select, insert on public.events to anon, authenticated;

create policy "Anyone can view events"
  on public.events for select
  using (true);

create policy "Anyone can publish events"
  on public.events for insert
  with check (true);
