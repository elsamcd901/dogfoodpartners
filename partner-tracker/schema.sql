-- Run this in your Supabase SQL editor to create the partners table

create table if not exists partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  notes text,
  status text not null default 'Outreach' check (status in ('Outreach', 'In Conversation', 'Live')),
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table partners enable row level security;

-- Allow all operations for anonymous users (adjust as needed for your auth setup)
create policy "Allow all for anon" on partners
  for all
  to anon
  using (true)
  with check (true);
