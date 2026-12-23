-- Dinner vote app (/spelledwithak/dinner). RLS on with no policies: only the
-- portal server (secret key) can read or write these tables.

create table public.dinner_settings (
  id boolean primary key default true check (id),
  -- SHA-256 (hex) of the key in the parent page's private link.
  manage_key_hash text not null
);

create table public.dinner_kids (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.dinner_foods (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 60),
  active boolean not null default true
);

create table public.dinner_menus (
  id uuid primary key default gen_random_uuid(),
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);
-- At most one menu is open for voting.
create unique index dinner_menus_one_open on public.dinner_menus (is_open) where is_open;

create table public.dinner_menu_items (
  menu_id uuid not null references public.dinner_menus(id) on delete cascade,
  food_id uuid not null references public.dinner_foods(id),
  primary key (menu_id, food_id)
);

create table public.dinner_votes (
  menu_id uuid not null,
  food_id uuid not null,
  kid_id uuid not null references public.dinner_kids(id),
  primary key (menu_id, food_id, kid_id),
  foreign key (menu_id, food_id)
    references public.dinner_menu_items(menu_id, food_id) on delete cascade
);

alter table public.dinner_settings enable row level security;
alter table public.dinner_kids enable row level security;
alter table public.dinner_foods enable row level security;
alter table public.dinner_menus enable row level security;
alter table public.dinner_menu_items enable row level security;
alter table public.dinner_votes enable row level security;
