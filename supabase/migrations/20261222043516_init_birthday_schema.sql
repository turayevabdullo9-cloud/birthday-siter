-- Migration: init_birthday_schema
-- Sets up the shared PostgreSQL tables, strict Row Level Security (RLS),
-- private photo storage bucket, and initial Abdullo seed records.
-- Do NOT push until reviewed and explicitly approved.

-- 1. Wishes table
create table if not exists public.wishes (
  id text primary key,
  sender_name text not null check (char_length(sender_name) between 1 and 80),
  category text not null check (category in ('Dugona', 'Qarindosh')),
  message text not null check (char_length(message) between 1 and 1200),
  photo_path text null check (photo_path is null or char_length(photo_path) between 1 and 240),
  created_at timestamptz not null default now(),
  display_date text not null default '25 December'
);

create index if not exists wishes_created_at_idx on public.wishes (created_at desc);

alter table public.wishes enable row level security;

-- Default-deny for anonymous/browser callers: only server routes using
-- SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS) read/write wishes.
-- Optionally, authenticated Supabase Auth owner accounts can read directly:
drop policy if exists "wishes_owner_email_select" on public.wishes;
create policy "wishes_owner_email_select"
  on public.wishes
  for select
  to authenticated
  using (
    coalesce(auth.jwt() ->> 'email_verified', 'false') = 'true'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'turayevabdullo9@gmail.com'
  );

-- 2. Gifts table
create table if not exists public.gifts (
  id text primary key,
  sender_name text not null check (char_length(sender_name) between 1 and 80),
  category text not null check (category in ('Dugona', 'Qarindosh')),
  gift_key text not null check (gift_key in ('rose_bouquet', 'silk_hijab', 'golden_tasbih', 'duas_keepsake')),
  note text not null check (char_length(note) between 1 and 400),
  photo_path text null check (photo_path is null or char_length(photo_path) between 1 and 240),
  created_at timestamptz not null default now(),
  display_date text not null default '25 December'
);

create index if not exists gifts_created_at_idx on public.gifts (created_at desc);

alter table public.gifts enable row level security;

drop policy if exists "gifts_owner_email_select" on public.gifts;
create policy "gifts_owner_email_select"
  on public.gifts
  for select
  to authenticated
  using (
    coalesce(auth.jwt() ->> 'email_verified', 'false') = 'true'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'turayevabdullo9@gmail.com'
  );

-- 3. Private Storage bucket for optional wish/gift photo uploads (max 5 MB, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wish-photos',
  'wish-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Only owner email (or server service role via signed URLs) can list/read stored photos.
drop policy if exists "wish_photos_owner_select" on storage.objects;
create policy "wish_photos_owner_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'wish-photos'
    and coalesce(auth.jwt() ->> 'email_verified', 'false') = 'true'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'turayevabdullo9@gmail.com'
  );

-- 4. Preserve existing Abdullo seed records (idempotent)
insert into public.wishes (id, sender_name, category, message, created_at, display_date)
values (
  'wish-initial-2',
  'Abdullo',
  'Qarindosh',
  'Sevinch opa, sizga uzoq umr, mustahkam sog‘lik, ilm-u amalda yutuqlar va ikki dunyo saodatini tilaymiz. Tug‘ilgan kuningiz muborak bo‘lsin!',
  '2026-12-07T09:15:00.000Z',
  '25 December'
)
on conflict (id) do nothing;

insert into public.gifts (id, sender_name, category, gift_key, note, created_at, display_date)
values (
  'gift-initial-2',
  'Abdullo',
  'Qarindosh',
  'duas_keepsake',
  'Siz uchun cheksiz duolar va ezgu tilaklar to‘plami.',
  '2026-12-07T09:20:00.000Z',
  '25 December'
)
on conflict (id) do nothing;
