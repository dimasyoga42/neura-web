-- Neura: forum + blog + foto profil.
-- Cara pakai: buka dashboard Supabase project toramrestapi > SQL Editor,
-- tempel seluruh isi file ini, lalu klik Run. Aman dijalankan ulang.

create extension if not exists pgcrypto;

-- Foto profil user (URL https atau data URL gambar kecil terkompresi).
alter table public.web_users add column if not exists avatar_url text;

create table if not exists public.forum_topics (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 160),
  body text not null check (char_length(body) between 1 and 20000),
  author_id text not null default '',
  author_name text not null default 'Pengguna',
  author_email text not null default '',
  author_avatar text not null default '',
  created_at timestamptz not null default now(),
  last_reply_at timestamptz not null default now()
);

create table if not exists public.forum_replies (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.forum_topics(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 20000),
  author_id text not null default '',
  author_name text not null default 'Pengguna',
  author_email text not null default '',
  author_avatar text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists forum_topics_last_reply_idx
  on public.forum_topics (last_reply_at desc);
create index if not exists forum_replies_topic_idx
  on public.forum_replies (topic_id, created_at asc);

-- RLS aktif tanpa policy publik: hanya service role key (server) yang bisa akses.
alter table public.forum_topics enable row level security;
alter table public.forum_replies enable row level security;

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 200),
  body text not null check (char_length(body) between 1 and 50000),
  cover_url text not null default '',
  author_id text not null default '',
  author_name text not null default 'Pengguna',
  author_email text not null default '',
  author_avatar text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_posts_created_idx
  on public.blog_posts (created_at desc);

alter table public.blog_posts enable row level security;

create table if not exists public.blog_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  user_key text not null,
  created_at timestamptz not null default now(),
  unique (post_id, user_key)
);

create table if not exists public.blog_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  author_id text not null default '',
  author_name text not null default 'Pengguna',
  author_email text not null default '',
  author_avatar text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists blog_likes_post_idx on public.blog_likes (post_id);
create index if not exists blog_comments_post_idx
  on public.blog_comments (post_id, created_at asc);

alter table public.blog_likes enable row level security;
alter table public.blog_comments enable row level security;

create table if not exists public.web_builds (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 120),
  description text not null default '' check (char_length(description) <= 10000),
  data jsonb not null default '{}'::jsonb,
  author_id text not null default '',
  author_name text not null default 'Pengguna',
  author_email text not null default '',
  author_avatar text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.build_likes (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.web_builds(id) on delete cascade,
  user_key text not null,
  created_at timestamptz not null default now(),
  unique (build_id, user_key)
);

create table if not exists public.build_comments (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.web_builds(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  author_id text not null default '',
  author_name text not null default 'Pengguna',
  author_email text not null default '',
  author_avatar text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists web_builds_created_idx on public.web_builds (created_at desc);
create index if not exists build_likes_build_idx on public.build_likes (build_id);
create index if not exists build_comments_build_idx
  on public.build_comments (build_id, created_at asc);

alter table public.web_builds enable row level security;
alter table public.build_likes enable row level security;
alter table public.build_comments enable row level security;
