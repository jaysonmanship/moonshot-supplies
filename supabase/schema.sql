-- Moonshot Supplies schema (applied 2026-07-07 to project hqsjnmanxnjzmwvbjhus)

create table public.locations (id serial primary key, name text not null unique);
insert into public.locations (name) values ('Noblesville'), ('Plainfield');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text unique not null,
  full_name text,
  role text not null default 'staff' check (role in ('staff','manager')),
  home_location int references public.locations(id),
  created_at timestamptz default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  vendor text not null check (vendor in ('amazon','uline','instacart','other')),
  product_url text,
  unit text,
  default_qty int default 1,
  notes text,
  active boolean default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.items(id),
  custom_name text,
  custom_url text,
  vendor text check (vendor in ('amazon','uline','instacart','other')),
  qty int not null default 1,
  location_id int not null references public.locations(id),
  urgent boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','declined','ordered')),
  notes text,
  requested_by uuid not null references public.profiles(id) default auth.uid(),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  ordered_at timestamptz,
  add_to_catalog boolean default false,
  created_at timestamptz default now(),
  constraint item_or_custom check (item_id is not null or custom_name is not null)
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name',''),
    case when new.email in ('jayson@genmoonx.com','amanda@moonshotgamestore.com') then 'manager' else 'staff' end)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from public.profiles where id = auth.uid() and role = 'manager') $$;

alter table public.locations enable row level security;
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.requests enable row level security;

create policy "read locations" on public.locations for select to authenticated using (true);
create policy "read profiles" on public.profiles for select to authenticated using (true);
create policy "managers update profiles" on public.profiles for update to authenticated using (public.is_manager());
create policy "read items" on public.items for select to authenticated using (true);
create policy "managers write items" on public.items for all to authenticated using (public.is_manager()) with check (public.is_manager());
create policy "read requests" on public.requests for select to authenticated using (true);
create policy "insert own requests" on public.requests for insert to authenticated with check (requested_by = auth.uid());
create policy "update own pending requests" on public.requests for update to authenticated using (requested_by = auth.uid() and status = 'pending');
create policy "managers update requests" on public.requests for update to authenticated using (public.is_manager());
