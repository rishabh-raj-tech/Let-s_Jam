-- Let's Jam — Supabase PostgreSQL Schema
-- Run this in the Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Players (guest-first, no mandatory registration)
create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  name varchar(50) not null,
  session_id varchar(100) not null,
  photo_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_players_session_id on players (session_id);

-- 2. Game Results
create table if not exists game_results (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  player_name varchar(50) not null,
  level_reached smallint not null check (level_reached between 1 and 5),
  founder_reached varchar(50) not null,
  score integer not null check (score between 0 and 10000),
  villains_defeated smallint not null check (villains_defeated between 0 and 5),
  outcome varchar(10) not null check (outcome in ('won', 'lost')),
  card_rarity varchar(30) not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_game_results_score on game_results (score desc, created_at asc);

-- 3. Challenges (shareable friend-vs-friend score challenges)
create table if not exists challenges (
  id varchar(32) primary key,
  player_name varchar(50) not null,
  score integer not null check (score between 0 and 10000),
  result_id uuid references game_results(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Waitlist
create table if not exists waitlist (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null,
  email varchar(255) not null unique,
  created_at timestamptz not null default now()
);
