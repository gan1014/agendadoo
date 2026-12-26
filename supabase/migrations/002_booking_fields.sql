-- AGENDADO — Optional structured booking columns on public.leads
-- Preserves the single-table leads workflow while storing rich booking metadata.

alter table public.leads
    add column if not exists booking_reference text unique,
    add column if not exists booking_details jsonb,
    add column if not exists estimated_total integer,
    add column if not exists currency text default 'INR',
    add column if not exists email_status text;

create index if not exists leads_booking_reference_idx
    on public.leads(booking_reference)
    where booking_reference is not null;
