-- PopcornPact schema — friend-graph model
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query).
--
-- ⚠️  THIS WIPES ALL EXISTING POPCORNPACT DATA.
-- It drops the old `couples`/`recommendations`/`ratings` tables (and their rows)
-- and recreates everything under the new one-to-many pairing model.
-- `profiles` and `auth.users` are left untouched.

-- ---------------------------------------------------------------------------
-- 1. Drop old tables (and all their data). CASCADE clears dependent objects.
-- ---------------------------------------------------------------------------
drop table if exists ratings cascade;
drop table if exists recommendations cascade;
drop table if exists couples cascade;
drop table if exists pairings cascade;
drop table if exists invites cascade;

-- ---------------------------------------------------------------------------
-- 2. invites — ONE reusable code per user, shared with as many friends as you like
-- ---------------------------------------------------------------------------
create table invites (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  code       text unique not null,
  created_at timestamptz not null default now()
);

alter table invites enable row level security;

-- You manage only your own code...
create policy "invites: manage own" on invites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- ...but any signed-in user may look a code up to join (codes are random).
create policy "invites: lookup for join" on invites
  for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- 3. pairings — each row is one private 1:1 link (user_a = code owner, user_b = joiner)
-- ---------------------------------------------------------------------------
create table pairings (
  id         uuid primary key default gen_random_uuid(),
  user_a     uuid not null references auth.users (id) on delete cascade,
  user_b     uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a <> user_b)
);

alter table pairings enable row level security;

create policy "pairings: read own" on pairings
  for select using (auth.uid() in (user_a, user_b));
create policy "pairings: join" on pairings
  for insert with check (auth.uid() = user_b);
create policy "pairings: leave" on pairings
  for delete using (auth.uid() in (user_a, user_b));

-- ---------------------------------------------------------------------------
-- 4. recommendations — now keyed by pairing_id
-- ---------------------------------------------------------------------------
create table recommendations (
  id             uuid primary key default gen_random_uuid(),
  pairing_id     uuid not null references pairings (id) on delete cascade,
  recommender_id uuid not null references auth.users (id) on delete cascade,
  recipient_id   uuid not null references auth.users (id) on delete cascade,
  month          text not null,                 -- e.g. '2026-12'
  tmdb_id        integer not null,
  movie_title    text,
  poster_path    text,
  release_year   text,
  note           text,
  created_at     timestamptz not null default now()
);

create index on recommendations (pairing_id, month);

alter table recommendations enable row level security;

-- Anyone on either side of the recommendation can read it.
create policy "recs: read own side" on recommendations
  for select using (auth.uid() in (recommender_id, recipient_id));
-- You may only create picks where you are the recommender, on a pairing you're in.
create policy "recs: write as recommender" on recommendations
  for insert with check (
    auth.uid() = recommender_id
    and exists (
      select 1 from pairings p
      where p.id = pairing_id and auth.uid() in (p.user_a, p.user_b)
    )
  );
create policy "recs: delete own" on recommendations
  for delete using (auth.uid() = recommender_id);

-- ---------------------------------------------------------------------------
-- 5. ratings — one per (recommendation, rater)
-- ---------------------------------------------------------------------------
create table ratings (
  id                 uuid primary key default gen_random_uuid(),
  recommendation_id  uuid not null references recommendations (id) on delete cascade,
  rater_id           uuid not null references auth.users (id) on delete cascade,
  stars              integer not null check (stars between 1 and 5),
  created_at         timestamptz not null default now(),
  unique (recommendation_id, rater_id)
);

alter table ratings enable row level security;

-- You can read a rating if you're on either side of its recommendation
-- (this is what powers the "reveal" — seeing your friend's rating).
create policy "ratings: read on my recs" on ratings
  for select using (
    exists (
      select 1 from recommendations r
      where r.id = recommendation_id
        and auth.uid() in (r.recommender_id, r.recipient_id)
    )
  );
-- You can only create/update/remove your OWN ratings.
create policy "ratings: write own" on ratings
  for insert with check (auth.uid() = rater_id);
create policy "ratings: update own" on ratings
  for update using (auth.uid() = rater_id) with check (auth.uid() = rater_id);
create policy "ratings: delete own" on ratings
  for delete using (auth.uid() = rater_id);
