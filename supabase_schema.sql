-- ====================================================================
-- FoodRelay Database Schema for Supabase
-- Run this in your Supabase Dashboard: SQL Editor -> New query -> Run
-- ====================================================================

-- 1. Create a table for public profiles linked to Supabase Auth users
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  phone text,
  role text check (role in ('customer', 'cook')),
  full_name text default 'Foodie',
  avatar_url text,
  city text default 'Bengaluru',
  is_verified boolean default false, -- Indicates verified home chef
  bio text,
  speciality text,
  delivery_address text,
  area_name text,
  latitude double precision,
  longitude double precision,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;

-- 3. Create RLS Policies
-- Anyone logged in can read profile details (needed for customers to view cook profiles)
drop policy if exists "Profiles are viewable by authenticated users" on public.profiles;
create policy "Profiles are viewable by authenticated users" 
  on public.profiles for select 
  using (auth.role() = 'authenticated');

-- Users can insert their own profile
drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile" 
  on public.profiles for insert 
  with check (auth.uid() = id);

-- Users can update their own profile
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" 
  on public.profiles for update 
  using (auth.uid() = id);
