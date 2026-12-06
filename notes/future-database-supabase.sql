-- ===== NOT USED BY THE WEBSITE =====
-- 2ndServes for CodeFest saves everything in the browser (see js/store.js),
-- so the ZIP works offline with no accounts or keys.
-- This file is a plan for later: the same rules as js/store.js, written for a
-- real shared database (Supabase / PostgreSQL), so many phones could use it.
-- It was tested with PGlite before we chose the browser-only version.

-- ===== 2ndServes database (Supabase / PostgreSQL) =====
--
-- How to use: in Supabase, open SQL Editor → New query, paste this whole
-- file, and click Run. Run it ONCE on a new, empty project.
--
-- Who can do what:
--   buyer  : signs up by themselves, reserves food, sees only their own reservations
--   seller : joins a shop with an invite code from an admin, lists food,
--            sees the reservations for their shop and marks them collected
--   admin  : adds shops and makes invite codes (set by hand, see the bottom)
--
-- Row Level Security (RLS) is on for every table, so the public key in the
-- website can only do what the rules below allow.

-- ---------- Tables ----------

create table public.shops (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 40),
  area        text not null check (char_length(area) between 1 and 30),
  category    text not null check (category in ('bakery', 'supermarket', 'hawker')),
  created_at  timestamptz not null default now()
);

-- Invite codes that turn a user into the seller of a shop (one use each)
create table public.shop_invites (
  code        text primary key,
  shop_id     uuid not null references public.shops (id) on delete cascade,
  used_by     uuid references auth.users (id) on delete set null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null check (char_length(display_name) between 1 and 30),
  role          text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  shop_id       uuid references public.shops (id) on delete set null,
  created_at    timestamptz not null default now()
);

create table public.products (
  id           uuid primary key default gen_random_uuid(),
  shop_id      uuid not null references public.shops (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 50),
  emoji        text not null default '🍱' check (char_length(emoji) between 1 and 8),
  kind         text check (kind is null or char_length(kind) <= 30),  -- for Leftover Chef
  price        numeric(6, 2) not null check (price > 0 and price <= 100),
  sale_price   numeric(6, 2) not null check (sale_price > 0),
  pickup_from  time not null,
  pickup_to    time not null,
  quantity     int not null check (quantity between 0 and 50),
  weight_kg    numeric(4, 2) not null check (weight_kg > 0 and weight_kg <= 5),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  check (sale_price < price),
  check (pickup_to > pickup_from)
);

-- A copy of the food's details is kept, so the impact numbers stay
-- the same even if the shop later changes or deletes the food.
create table public.reservations (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid references public.products (id) on delete set null,
  shop_id       uuid not null references public.shops (id) on delete cascade,
  buyer_id      uuid not null references public.profiles (id) on delete cascade,
  buyer_name    text not null,
  product_name  text not null,
  emoji         text not null,
  kind          text,
  quantity      int not null check (quantity between 1 and 10),
  weight_kg     numeric(4, 2) not null,
  price         numeric(6, 2) not null,
  sale_price    numeric(6, 2) not null,
  pickup_from   time not null,
  pickup_to     time not null,
  status        text not null default 'reserved' check (status in ('reserved', 'collected', 'cancelled')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index products_shop_idx on public.products (shop_id);
create index reservations_buyer_idx on public.reservations (buyer_id);
create index reservations_shop_idx on public.reservations (shop_id);

-- ---------- Helper functions ----------

create function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

-- The shop of the logged-in seller (null for everyone else)
create function public.my_shop_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select shop_id from public.profiles where id = auth.uid() and role = 'seller'
$$;

create function public.new_invite_code() returns text
language sql volatile set search_path = '' as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
$$;

-- Every new account starts as a buyer
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Friend'), 30)
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Actions (called from the website) ----------

-- A logged-in user types the invite code from an admin and becomes that shop's seller
create function public.redeem_invite(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_shop uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in first.';
  end if;
  if public.is_admin() then
    raise exception 'Admins cannot join a shop.';
  end if;

  update public.shop_invites
     set used_by = auth.uid(), used_at = now()
   where code = upper(trim(p_code)) and used_by is null
  returning shop_id into v_shop;

  if v_shop is null then
    raise exception 'That invite code is not right, or it was already used.';
  end if;

  update public.profiles set role = 'seller', shop_id = v_shop where id = auth.uid();
  return v_shop;
end $$;

-- Reserve one item. Takes it out of the shop's stock in the same step,
-- so two people can never get the last one.
create function public.reserve_food(p_product uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_food public.products;
  v_name text;
  v_id   uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in to reserve food.';
  end if;

  select * into v_food from public.products where id = p_product for update;
  if not found or not v_food.is_active then
    raise exception 'This food is not available any more.';
  end if;
  if v_food.quantity < 1 then
    raise exception 'Sorry, it is sold out.';
  end if;
  if v_food.shop_id = public.my_shop_id() then
    raise exception 'You cannot reserve food from your own shop.';
  end if;

  select display_name into v_name from public.profiles where id = auth.uid();

  update public.products set quantity = quantity - 1 where id = v_food.id;

  -- Already reserved this food? Add one more to the same reservation.
  update public.reservations
     set quantity = quantity + 1, updated_at = now()
   where buyer_id = auth.uid() and product_id = v_food.id
     and status = 'reserved' and quantity < 10
  returning id into v_id;

  if v_id is null then
    insert into public.reservations (
      product_id, shop_id, buyer_id, buyer_name, product_name, emoji, kind,
      quantity, weight_kg, price, sale_price, pickup_from, pickup_to
    ) values (
      v_food.id, v_food.shop_id, auth.uid(), v_name, v_food.name, v_food.emoji, v_food.kind,
      1, v_food.weight_kg, v_food.price, v_food.sale_price, v_food.pickup_from, v_food.pickup_to
    )
    returning id into v_id;
  end if;

  return v_id;
end $$;

-- Cancel (buyer, shop or admin) or mark as collected (shop or admin)
create function public.update_reservation(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_res     public.reservations;
  v_is_shop boolean;
begin
  select * into v_res from public.reservations where id = p_id for update;
  if not found then
    raise exception 'Reservation not found.';
  end if;

  v_is_shop := coalesce(v_res.shop_id = public.my_shop_id(), false) or public.is_admin();

  if v_res.status <> 'reserved' then
    raise exception 'This reservation is already finished.';
  end if;

  if p_status = 'cancelled' then
    if not (v_res.buyer_id = auth.uid() or v_is_shop) then
      raise exception 'You cannot change this reservation.';
    end if;
    -- Put the food back so someone else can reserve it
    update public.products
       set quantity = least(quantity + v_res.quantity, 50)
     where id = v_res.product_id;
  elsif p_status = 'collected' then
    if not v_is_shop then
      raise exception 'Only the shop can mark food as collected.';
    end if;
  else
    raise exception 'Unknown status.';
  end if;

  update public.reservations set status = p_status, updated_at = now() where id = p_id;
end $$;

-- Admin: add a shop and get its first invite code
create function public.admin_create_shop(p_name text, p_area text, p_category text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_shop uuid;
  v_code text := public.new_invite_code();
begin
  if not public.is_admin() then
    raise exception 'Only admins can add shops.';
  end if;
  insert into public.shops (name, area, category)
  values (trim(p_name), trim(p_area), p_category)
  returning id into v_shop;
  insert into public.shop_invites (code, shop_id) values (v_code, v_shop);
  return v_code;
end $$;

-- Admin: make a new invite code for a shop (for another staff member, or a lost code)
create function public.admin_new_invite(p_shop uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := public.new_invite_code();
begin
  if not public.is_admin() then
    raise exception 'Only admins can make invite codes.';
  end if;
  insert into public.shop_invites (code, shop_id) values (v_code, p_shop);
  return v_code;
end $$;

-- Admin: take the seller role away (the person becomes a buyer again)
create function public.admin_remove_seller(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can do this.';
  end if;
  update public.profiles set role = 'buyer', shop_id = null
   where id = p_user and role = 'seller';
end $$;

-- ---------- Public numbers (totals only, no personal details) ----------

create function public.community_stats()
returns table (items bigint, kg numeric, money_saved numeric, shops bigint, buyers bigint)
language sql stable security definer set search_path = '' as $$
  select
    coalesce(sum(r.quantity), 0)::bigint,
    coalesce(sum(r.quantity * r.weight_kg), 0),
    coalesce(sum(r.quantity * (r.price - r.sale_price)), 0),
    (select count(*) from public.shops),
    (select count(*) from public.profiles where role = 'buyer')
  from public.reservations r
  where r.status <> 'cancelled'
$$;

create function public.shop_leaderboard()
returns table (shop_id uuid, name text, area text, category text, items bigint, kg numeric, food_listed bigint)
language sql stable security definer set search_path = '' as $$
  select
    s.id, s.name, s.area, s.category,
    coalesce(sum(r.quantity) filter (where r.status <> 'cancelled'), 0)::bigint,
    coalesce(sum(r.quantity * r.weight_kg) filter (where r.status <> 'cancelled'), 0),
    (select count(*) from public.products p
      where p.shop_id = s.id and p.is_active and p.quantity > 0)
  from public.shops s
  left join public.reservations r on r.shop_id = s.id
  group by s.id
  order by 6 desc, s.name
$$;

-- ---------- Row Level Security ----------

alter table public.shops        enable row level security;
alter table public.shop_invites enable row level security;
alter table public.profiles     enable row level security;
alter table public.products     enable row level security;
alter table public.reservations enable row level security;

-- Start from nothing, then allow only what's needed
revoke all on public.shops, public.shop_invites, public.profiles, public.products, public.reservations
  from anon, authenticated;

-- shops: everyone can see them; only admins change them
grant select on public.shops to anon, authenticated;
grant insert, update, delete on public.shops to authenticated;
create policy "Anyone can see shops" on public.shops
  for select to anon, authenticated using (true);
create policy "Admins manage shops" on public.shops
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- shop_invites: admins only
grant select, insert, update, delete on public.shop_invites to authenticated;
create policy "Admins manage invites" on public.shop_invites
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- profiles: you see your own (admins see all); you can only change your nickname
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
create policy "See own profile, admins see all" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "Change own nickname" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- products: everyone sees food that is listed; sellers manage their own shop's food
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
create policy "See listed food" on public.products
  for select to anon, authenticated
  using (is_active or shop_id = public.my_shop_id() or public.is_admin());
create policy "Sellers add food" on public.products
  for insert to authenticated
  with check (shop_id = public.my_shop_id() or public.is_admin());
create policy "Sellers change food" on public.products
  for update to authenticated
  using (shop_id = public.my_shop_id() or public.is_admin())
  with check (shop_id = public.my_shop_id() or public.is_admin());
create policy "Sellers remove food" on public.products
  for delete to authenticated
  using (shop_id = public.my_shop_id() or public.is_admin());

-- reservations: read only (changes go through the functions above)
grant select on public.reservations to authenticated;
create policy "See own or own shop's reservations" on public.reservations
  for select to authenticated
  using (buyer_id = auth.uid() or shop_id = public.my_shop_id() or public.is_admin());

-- Functions that only the database itself should call
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.new_invite_code() from public, anon, authenticated;

-- ---------- Demo shops and food (pretend, for the demo) ----------

with new_shops as (
  insert into public.shops (name, area, category) values
    ('Sunrise Bakery',        'Tampines',    'bakery'),
    ('FreshMart',             'Bedok',       'supermarket'),
    ('Uncle Lim''s Kitchen',  'Pasir Ris',   'hawker'),
    ('Golden Bamboo Dim Sum', 'Jurong East', 'hawker')
  returning id, name
),
new_invites as (
  insert into public.shop_invites (code, shop_id)
  select public.new_invite_code(), id from new_shops
)
insert into public.products
  (shop_id, name, emoji, kind, price, sale_price, pickup_from, pickup_to, quantity, weight_kg)
select s.id, f.name, f.emoji, f.kind, f.price, f.sale_price, f.pickup_from, f.pickup_to, f.quantity, f.weight_kg
from (values
  ('Sunrise Bakery',        'Butter croissants (pack of 3)', '🥐', 'croissants', 7.50, 3.00, time '20:00', time '21:00',  4, 0.2),
  ('Sunrise Bakery',        'Wholemeal bread loaf',          '🍞', 'bread',      4.20, 1.80, time '20:00', time '21:00',  6, 0.4),
  ('Sunrise Bakery',        'Blueberry muffins (pack of 4)', '🧁', 'muffins',    8.00, 3.50, time '20:00', time '21:00',  5, 0.4),
  ('FreshMart',             'Ripe bananas (1 bunch)',        '🍌', 'bananas',    2.95, 1.00, time '21:00', time '22:00',  8, 0.8),
  ('FreshMart',             'Mixed vegetables bag',          '🥦', 'vegetables', 5.00, 2.00, time '21:00', time '22:00',  3, 0.5),
  ('FreshMart',             'Apples (bag of 6)',             '🍎', 'apples',     4.50, 2.00, time '21:00', time '22:00',  7, 1.0),
  ('Uncle Lim''s Kitchen',  'Plain rice (large box)',        '🍚', 'rice',       2.00, 0.80, time '20:30', time '21:30', 10, 0.6),
  ('Uncle Lim''s Kitchen',  'Roast chicken (half)',          '🍗', 'chicken',   12.00, 5.00, time '20:30', time '21:30',  2, 0.6),
  ('Golden Bamboo Dim Sum', 'Steamed dumplings (6 pieces)',  '🥟', 'dumplings',  6.00, 2.50, time '21:00', time '21:45',  3, 0.3)
) as f (shop, name, emoji, kind, price, sale_price, pickup_from, pickup_to, quantity, weight_kg)
join new_shops s on s.name = f.shop;

-- ---------- Make yourself an admin ----------
-- 1. Sign up on the website first.
-- 2. Then run this, with your own email:
--
--   update public.profiles set role = 'admin', shop_id = null
--   where id = (select id from auth.users where email = 'YOUR-EMAIL-HERE');
