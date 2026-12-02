-- Add unique usernames for company and registrar accounts

alter table public.company_applications
  add column if not exists username text;

alter table public.registrar_profiles
  add column if not exists username text;

create unique index if not exists company_applications_username_unique_idx
  on public.company_applications (lower(username))
  where username is not null and btrim(username) <> '';

create unique index if not exists registrar_profiles_username_unique_idx
  on public.registrar_profiles (lower(username))
  where username is not null and btrim(username) <> '';