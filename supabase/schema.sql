-- Roadmap: optional cloud sync. Not used by the app yet.
-- Run in Supabase SQL editor. Store `body` as client-side ENCRYPTED ciphertext so even you can't read users' journals.
create table public.entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  ts         timestamptz not null,
  mood       smallint not null check (mood between 1 and 5),
  energy     smallint not null check (energy between 1 and 5),
  is_decision boolean not null default false,
  confidence smallint check (confidence between 1 and 5),
  outcome    smallint check (outcome in (0,1)),
  body       text not null,           -- ciphertext (base64)
  updated_at timestamptz not null default now()
);
create index on public.entries (user_id, ts desc);
alter table public.entries enable row level security;
create policy "own rows: select" on public.entries for select using (auth.uid() = user_id);
create policy "own rows: insert" on public.entries for insert with check (auth.uid() = user_id);
create policy "own rows: update" on public.entries for update using (auth.uid() = user_id);
create policy "own rows: delete" on public.entries for delete using (auth.uid() = user_id);
