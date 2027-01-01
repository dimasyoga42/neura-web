-- ToramWeb: tabel user web.
-- Cara pakai: buka dashboard Supabase project toramrestapi > SQL Editor,
-- tempel seluruh isi file ini, lalu klik Run. Aman dijalankan ulang.
create extension if not exists pgcrypto;

create table if not exists public.web_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null default '',
  password_hash text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

-- RLS aktif tanpa policy publik: hanya service role key (server) yang bisa akses.
alter table public.web_users enable row level security;

-- Jadikan user pertama sebagai admin setelah register lewat web, contoh:
-- update public.web_users set role = 'admin' where email = 'emailmu@contoh.com';
