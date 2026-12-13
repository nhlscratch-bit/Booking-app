-- Scratch Ink backend: booking requests, private reference photos, artist-only management.
-- Clients never sign in. They can create a request and read back ONLY its status with the secret token
-- their phone generated. Everything else (contact info, photos, notes) is readable by the artist alone.

create extension if not exists pgcrypto;

-- ---------- Artist ----------
create table public.artists (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.artists enable row level security;
create policy "artist reads self" on public.artists for select to authenticated using (user_id = auth.uid());

create or replace function public.is_artist() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.artists where user_id = auth.uid());
$$;

-- The first signed-in account becomes the artist. After that, nobody else can claim it.
create or replace function public.claim_artist() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from public.artists) then return public.is_artist(); end if;
  insert into public.artists (user_id) values (auth.uid());
  return true;
end $$;
revoke all on function public.claim_artist() from public, anon;
grant execute on function public.claim_artist() to authenticated;

-- ---------- Booking requests ----------
create table public.booking_requests (
  id uuid primary key,
  client_token uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'declined', 'cancelled')),
  kind text not null check (kind in ('design', 'name', 'custom')),
  design_id text check (char_length(design_id) <= 32),
  design_title text check (char_length(design_title) <= 120),
  name_text text check (char_length(name_text) <= 60),
  name_date text check (char_length(name_date) <= 30),
  placement text not null check (char_length(placement) between 1 and 60),
  size text not null check (char_length(size) between 1 and 60),
  client_name text not null check (char_length(client_name) between 1 and 80),
  phone text check (char_length(phone) <= 30),
  email text check (char_length(email) <= 120),
  instagram text check (char_length(instagram) <= 60),
  preferred_dates text[] not null default '{}' check (cardinality(preferred_dates) <= 5),
  notes text check (char_length(notes) <= 1500),
  ref_paths text[] not null default '{}' check (cardinality(ref_paths) <= 4),
  artist_note text check (char_length(artist_note) <= 1500),          -- private to the artist
  client_message text check (char_length(client_message) <= 600),     -- shown to the client with the status
  constraint contact_required check (coalesce(phone, '') <> '' or coalesce(email, '') <> '' or coalesce(instagram, '') <> '')
);
alter table public.booking_requests enable row level security;

-- Clients may only create fresh, pending requests with no artist fields filled in.
create policy "clients create pending requests" on public.booking_requests for insert to anon, authenticated
  with check (status = 'pending' and artist_note is null and client_message is null);
create policy "artist reads requests" on public.booking_requests for select to authenticated using (public.is_artist());
create policy "artist updates requests" on public.booking_requests for update to authenticated using (public.is_artist()) with check (public.is_artist());
create policy "artist deletes requests" on public.booking_requests for delete to authenticated using (public.is_artist());

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger booking_requests_touch before update on public.booking_requests for each row execute function public.touch_updated_at();

-- A client checks their own request with the token only their phone knows. Returns status, never contact data.
create or replace function public.request_status(p_id uuid, p_token uuid)
returns table (status text, client_message text, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.status, r.client_message, r.updated_at from public.booking_requests r where r.id = p_id and r.client_token = p_token;
$$;
grant execute on function public.request_status(uuid, uuid) to anon, authenticated;

-- A client can cancel their own pending request.
create or replace function public.cancel_request(p_id uuid, p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.booking_requests set status = 'cancelled' where id = p_id and client_token = p_token and status = 'pending';
  return found;
end $$;
grant execute on function public.cancel_request(uuid, uuid) to anon, authenticated;

-- ---------- Settings (blank until the artist fills them in: nothing is invented) ----------
create table public.app_settings (
  id int primary key default 1 check (id = 1),
  stencils_public boolean not null default true,
  booking_open boolean not null default true,
  deposit_policy text not null default '',
  booking_policy text not null default '',
  hours text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (1);
alter table public.app_settings enable row level security;
create policy "anyone reads settings" on public.app_settings for select to anon, authenticated using (true);
create policy "artist edits settings" on public.app_settings for update to authenticated using (public.is_artist()) with check (public.is_artist());

-- ---------- Artwork management ----------
create table public.design_overrides (
  design_id text primary key check (char_length(design_id) <= 32),
  hidden boolean not null default false,
  featured boolean not null default false,
  stencil_public boolean,   -- null = follow the global setting
  updated_at timestamptz not null default now()
);
alter table public.design_overrides enable row level security;
create policy "anyone reads overrides" on public.design_overrides for select to anon, authenticated using (true);
create policy "artist writes overrides" on public.design_overrides for all to authenticated using (public.is_artist()) with check (public.is_artist());

-- New approved designs the artist uploads from the dashboard (same schema as catalog.json).
create table public.extra_designs (
  id text primary key check (char_length(id) between 1 and 32),
  title text not null check (char_length(title) between 1 and 120),
  categories text[] not null default '{}',
  description text not null default '' check (char_length(description) <= 300),
  collection text not null default 'signature' check (collection in ('signature', 'name')),
  shaded_path text not null,
  stencil_path text,
  width int, height int,
  created_at timestamptz not null default now()
);
alter table public.extra_designs enable row level security;
create policy "anyone reads extra designs" on public.extra_designs for select to anon, authenticated using (true);
create policy "artist writes extra designs" on public.extra_designs for all to authenticated using (public.is_artist()) with check (public.is_artist());

-- ---------- Storage ----------
-- Reference photos: private. Clients can upload into their own request folder; only the artist can view.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('references', 'references', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;
-- Artwork the artist adds later: public to view, artist-only to change.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artwork', 'artwork', true, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "clients upload references" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'references' and (storage.foldername(name))[1] = 'requests');
create policy "artist reads references" on storage.objects for select to authenticated
  using (bucket_id = 'references' and public.is_artist());
create policy "artist deletes references" on storage.objects for delete to authenticated
  using (bucket_id = 'references' and public.is_artist());
create policy "artist manages artwork" on storage.objects for all to authenticated
  using (bucket_id = 'artwork' and public.is_artist()) with check (bucket_id = 'artwork' and public.is_artist());
