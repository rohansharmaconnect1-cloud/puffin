-- Puffin database. Paste into Supabase → SQL Editor → Run. Safe to run more than once.
--
-- The site talks to these tables only from the server, with the service-role key. Row Level
-- Security is on with no policies, so the public (anon) key can't read or write anything.

create table if not exists public.users (
  id            uuid primary key,
  email         text not null unique,
  name          text not null,
  password_hash text not null,
  wallet        text,
  country       text,
  avatar        bigint,              -- version (upload time) of the saved profile photo
  test          boolean not null default false,
  created_at    bigint not null
);

create table if not exists public.recipients (
  id         uuid primary key,
  user_id    uuid not null references public.users(id) on delete cascade,
  name       text not null,
  wallet     text not null,
  currency   text not null,
  created_at bigint not null
);
create index if not exists recipients_user_idx on public.recipients(user_id);

-- Real payments (id = the payer's USD₮ transfer hash) and sample payments for test accounts
-- (sample = true, owned by user_id). Samples never have on-chain transactions behind them.
create table if not exists public.payments (
  id          text primary key,
  status      text not null,
  payer       text not null,
  recipient   text not null,
  currency    text not null,
  amount_usd  text not null,
  received    text,
  swap_hash   text,
  payout_hash text,
  refund_hash text,
  error       text,
  created_at  bigint not null,
  updated_at  bigint not null,
  sample      boolean not null default false,
  user_id     uuid references public.users(id) on delete cascade
);
create index if not exists payments_payer_idx on public.payments(lower(payer));
create index if not exists payments_user_idx on public.payments(user_id);

-- Profile photos: small (≤200 KB) 256px JPEGs, stored as base64.
create table if not exists public.avatars (
  user_id    uuid primary key references public.users(id) on delete cascade,
  jpeg_b64   text not null,
  updated_at bigint not null
);

alter table public.users      enable row level security;
alter table public.recipients enable row level security;
alter table public.payments   enable row level security;
alter table public.avatars    enable row level security;

-- Newer Supabase projects don't grant table access automatically. Only the server (service role)
-- gets access; the public anon/authenticated roles get none.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.users, public.recipients, public.payments, public.avatars to service_role;
