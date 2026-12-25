-- AGENDADO — Supabase migration
-- Run this file in the Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.leads (
    id uuid primary key default gen_random_uuid(),

    name text not null
        check (char_length(name) between 2 and 100),

    business_name text,

    email text not null,

    whatsapp text not null,

    service text not null,

    budget text not null,

    description text not null
        check (char_length(description) between 15 and 4000),

    status text not null default 'new'
        check (status in (
            'new',
            'contacted',
            'qualified',
            'closed',
            'archived'
        )),

    created_at timestamptz not null default now()
);

alter table public.leads enable row level security;

revoke all on public.leads from anon, authenticated;

create index if not exists leads_created_at_idx
    on public.leads(created_at desc);

create table if not exists public.projects (
    id uuid primary key default gen_random_uuid(),

    slug text not null unique
        check (slug ~ '^[a-z0-9-]+$'),

    title text not null,

    category text not null,

    overview text not null,

    challenge text not null,

    solution text not null,

    features text[] not null default '{}',

    cover_image text not null
        check (
          cover_image ~ '^/projects/[a-zA-Z0-9_-]+\.(webp|png|jpg|avif)$'
        ),

    live_url text
        check (live_url is null or live_url ~ '^https://'),

    project_type text not null
        check (
            project_type in (
                'Client project',
                'Concept',
                'Demonstration'
            )
        ),

    published boolean not null default false,

    featured boolean not null default false,

    created_at timestamptz not null default now()
);

alter table public.projects enable row level security;

revoke all on public.projects from anon, authenticated;

grant select on public.projects to anon, authenticated;

drop policy if exists "Read published projects"
    on public.projects;

create policy "Read published projects"
    on public.projects
    for select
    to anon, authenticated
    using (published = true);

create table if not exists public.lead_rate_limits (
    fingerprint text primary key,

    window_start timestamptz not null,

    attempts integer not null default 1
);

alter table public.lead_rate_limits enable row level security;

revoke all on public.lead_rate_limits from anon, authenticated;

create or replace function public.allow_lead_request(p_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
    current_attempts integer;
begin
    if char_length(p_key) <> 64 then
        return false;
    end if;

    insert into public.lead_rate_limits as limits (
        fingerprint,
        window_start,
        attempts
    )
    values (
        p_key,
        now(),
        1
    )
    on conflict (fingerprint)
    do update set
        attempts = case
            when limits.window_start < now() - interval '15 minutes'
            then 1
            else limits.attempts + 1
        end,

        window_start = case
            when limits.window_start < now() - interval '15 minutes'
            then now()
            else limits.window_start
        end

    returning attempts into current_attempts;

    return current_attempts <= 5;
end;
$$;

revoke all on function public.allow_lead_request(text)
    from public, anon, authenticated;

grant execute on function public.allow_lead_request(text)
    to service_role;

-- Five submissions per 15-minute window per fingerprint.
-- Schedule a cleanup job for old lead_rate_limits rows before launch:
--
-- delete from public.lead_rate_limits
-- where window_start < now() - interval '1 day';
