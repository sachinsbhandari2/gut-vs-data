-- Gut vs. Data. Paste into the Supabase SQL editor and run once.

create table teams (
  id           int  primary key,
  abbreviation text not null,
  name         text not null,
  location     text not null,
  color        text not null
);

create table games (
  id          bigint primary key,
  season      int  not null,
  season_type int  not null,                 -- 2 regular season, 3 playoffs, 5 play-in
  day         date not null,                 -- Eastern time
  tipoff      timestamptz not null,
  home_id     int  not null references teams (id),
  away_id     int  not null references teams (id),
  status      text not null check (status in ('scheduled', 'final', 'off')),
  home_score  int,
  away_score  int,
  check (status <> 'final' or (home_score is not null and away_score is not null and home_score <> away_score))
);
create index on games (day);

create table predictions (
  game_id     bigint not null references games (id),
  model       text   not null check (model in ('simple', 'full')),
  kind        text   not null check (kind in ('live', 'replay')),   -- only live ones count
  home_chance numeric(5, 4) not null check (home_chance between 0 and 1),
  reasons     jsonb not null default '{}',   -- full model only: what pushed the pick, above 0 favors home
  late_data   boolean not null default false,   -- true if last night's results were still missing
  made_at     timestamptz not null default now(),
  primary key (game_id, model)
);

create table picks (                          -- not used by the website now; guard_game still reads it, so don't drop it
  game_id   bigint primary key references games (id),
  team_id   int not null references teams (id),
  picked_at timestamptz not null default now()
);

create table team_facts (                     -- what each team looked like before the game
  game_id          bigint not null references games (id),
  team_id          int    not null references teams (id),
  wins             int not null,
  losses           int not null,
  last10           text not null check (last10 ~ '^[WL]{0,10}$'),   -- oldest to newest
  rating           int not null,
  margin10         numeric(5, 1) not null,
  rest_days        int not null,
  missed_last_game jsonb not null default '[]',
  primary key (game_id, team_id)
);

-- Rule: before game day, the league can still move a game (same id, new date) or change a team.
-- From game day on, or once a pick or prediction is saved, the day and teams are locked. Tipoff can still
-- move within that day until it passes. Once a game is final, the result can't change.
create function guard_game() returns trigger language plpgsql set search_path = '' as $$
begin
  if (clock_timestamp() at time zone 'America/New_York')::date >= old.day
     or exists (select 1 from public.picks where game_id = old.id)
     or exists (select 1 from public.predictions where game_id = old.id) then
    new.day := old.day; new.home_id := old.home_id; new.away_id := old.away_id;
    if old.tipoff <= clock_timestamp() or (new.tipoff at time zone 'America/New_York')::date <> old.day then
      new.tipoff := old.tipoff;
    end if;
  end if;
  if old.status = 'final' then
    new.status := 'final'; new.home_score := old.home_score; new.away_score := old.away_score;
  elsif old.status = 'off' and new.status = 'scheduled' and old.tipoff <= clock_timestamp() then
    new.status := 'off';
  end if;
  return new;
end $$;
create trigger guard_game before update on games for each row execute function guard_game();

-- Rule: a live prediction must be made before tipoff, and no prediction ever changes.
create function guard_prediction() returns trigger language plpgsql set search_path = '' as $$
declare g public.games;
begin
  if tg_op <> 'INSERT' then
    raise exception 'Predictions cannot be changed';
  end if;
  new.made_at := clock_timestamp();
  select * into g from public.games where id = new.game_id for share;
  if new.kind = 'live' and (g.tipoff <= clock_timestamp() or g.status <> 'scheduled') then
    raise exception 'Too late: this game has started';
  end if;
  if new.kind = 'replay' and g.status <> 'final' then
    raise exception 'Replay predictions are only for finished games';
  end if;
  return new;
end $$;
create trigger guard_prediction before insert or update or delete on predictions
  for each row execute function guard_prediction();

-- Rule: a pick must be one of the two teams, made before tipoff, and it is final.
create function guard_pick() returns trigger language plpgsql set search_path = '' as $$
declare g public.games;
begin
  if tg_op <> 'INSERT' then
    raise exception 'Picks are final once they are locked in';
  end if;
  select * into g from public.games where id = new.game_id for share;
  if g.tipoff <= clock_timestamp() or g.status <> 'scheduled' then
    raise exception 'Too late: this game has started';
  end if;
  if new.team_id not in (g.home_id, g.away_id) then
    raise exception 'That team is not playing in this game';
  end if;
  new.picked_at := clock_timestamp();
  return new;
end $$;
create trigger guard_pick before insert or update or delete on picks
  for each row execute function guard_pick();

-- Security: the browser never talks to the database. Only our server and the daily job do, with the secret key.
alter table teams       enable row level security;
alter table games       enable row level security;
alter table predictions enable row level security;
alter table picks       enable row level security;
alter table team_facts  enable row level security;
grant usage on schema public to service_role;
grant select, insert, update on teams, games to service_role;
grant select, insert on predictions, team_facts, picks to service_role;
revoke all on teams, games, predictions, picks, team_facts from anon, authenticated;
