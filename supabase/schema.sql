create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table if not exists alerts(
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('above','below','exact','drop','rise','spread')),
  target numeric,
  pct numeric,
  window_min int default 15,
  message text,
  repeat boolean default false,
  cooldown_min int default 5,
  active boolean default true,
  armed boolean default true,
  last_triggered timestamptz,
  created_at timestamptz default now()
);

-- allow exact type on existing DBs
do $$ begin
  alter table alerts drop constraint if exists alerts_type_check;
  alter table alerts add constraint alerts_type_check
    check (type in ('above','below','exact','drop','rise','spread'));
exception when others then null;
end $$;

create table if not exists push_subs(
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

create table if not exists price_history(
  ts timestamptz default now(),
  price numeric not null
);
create index if not exists price_history_ts on price_history(ts desc);

create table if not exists alert_logs(
  id bigserial primary key,
  alert_id uuid references alerts(id) on delete set null,
  price numeric,
  message text,
  sent int default 0,
  created_at timestamptz default now()
);

create table if not exists app_state(
  key text primary key,
  value jsonb
);

alter table alerts enable row level security;
alter table push_subs enable row level security;
alter table price_history enable row level security;
alter table alert_logs enable row level security;
alter table app_state enable row level security;
