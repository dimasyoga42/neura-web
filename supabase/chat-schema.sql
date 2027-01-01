-- Neura: chat global komunitas (satu ruangan, tamu boleh membaca lewat
-- API server, hanya user login yang bisa mengirim).
-- Cara pakai: buka dashboard Supabase project toramrestapi > SQL Editor,
-- tempel seluruh isi file ini, lalu klik Run. Aman dijalankan ulang.
--
-- Keamanan: RLS aktif TANPA policy publik. Anon/authenticated tidak bisa
-- insert/update/delete (dan tidak bisa select langsung); semua akses
-- lewat server Neura dengan service role key setelah autentikasi
-- NextAuth. Jangan menambahkan policy anon insert/delete.

create extension if not exists pgcrypto;

create table if not exists public.web_chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default '',
  user_email text not null default '',
  author_name text not null default 'Pengguna',
  author_avatar text not null default '',
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists web_chat_messages_created_idx
  on public.web_chat_messages (created_at desc);

alter table public.web_chat_messages enable row level security;
-- Sengaja tanpa policy: hanya service role (server) yang bisa akses.
