-- طلبات كفر الشيخ وبلطيم | قاعدة بيانات Supabase الإنتاجية
-- شغّل هذا الملف مرة واحدة من لوحة تحكم Supabase -> SQL Editor

create extension if not exists "pgcrypto";

-- 1) جدول حالة التطبيق السريعة (للتزامن الفوري مع الواجهة الحالية)
create table if not exists public.app_state (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2) المناطق ورسوم التوصيل (كفر الشيخ & بلطيم)
create table if not exists public.zones (
  id text primary key,
  city text not null,
  name text not null,
  fee numeric(10,2) not null default 15,
  min_order numeric(10,2) not null default 60,
  eta text not null default '25-35 دقيقة',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3) المطاعم والمتاجر
create table if not exists public.stores (
  id text primary key,
  name text not null,
  category text not null,
  cities text[] not null default '{}',
  area text not null,
  description text default '',
  rating numeric(3,2) not null default 4.8,
  reviews integer not null default 0,
  eta text not null default '25-35 دقيقة',
  delivery_fee numeric(10,2) not null default 15,
  min_order numeric(10,2) not null default 60,
  commission numeric(5,2) not null default 12,
  promo_text text default '',
  is_open boolean not null default true,
  image text default '',
  created_at timestamptz not null default now()
);

-- 4) أصناف المنيو
create table if not exists public.menu_items (
  id text primary key,
  store_id text not null references public.stores(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null,
  description text default '',
  available boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5) الكباتن والمناديب
create table if not exists public.drivers (
  id text primary key,
  name text not null,
  phone text not null,
  city text not null,
  vehicle text not null default 'موتوسيكل',
  online boolean not null default true,
  deliveries integer not null default 0,
  cash_collected numeric(12,2) not null default 0,
  push_token text,
  created_at timestamptz not null default now()
);

-- 6) الكوبونات
create table if not exists public.promos (
  id text primary key,
  code text unique not null,
  type text not null check (type in ('percent', 'fixed', 'delivery')),
  value numeric(10,2) not null,
  min_order numeric(10,2) not null default 0,
  label text default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 7) الطلبات المباشرة
create table if not exists public.orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  store_id text not null,
  store_name text not null,
  customer_name text not null,
  customer_phone text not null,
  city text not null,
  zone_name text not null,
  address text not null,
  payment_method text not null default 'كاش عند الاستلام',
  notes text default '',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(10,2) not null,
  delivery_fee numeric(10,2) not null,
  discount numeric(10,2) not null default 0,
  promo_code text default '',
  total numeric(10,2) not null,
  commission_rate numeric(5,2) not null default 12,
  status text not null default 'new' check (status in ('new', 'preparing', 'on_the_way', 'delivered', 'cancelled')),
  driver_id text,
  created_at timestamptz not null default now()
);

-- 8) ملفات المستخدمين (لدعم تسجيل الدخول وحذف الحساب الإلزامي في App Store & Google Play)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  city text,
  zone_id text,
  address text,
  role text not null default 'customer' check (role in ('customer', 'driver', 'admin')),
  push_token text,
  created_at timestamptz not null default now()
);

-- تفعيل التحديثات اللحظية (Realtime)
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.stores;
alter publication supabase_realtime add table public.drivers;
alter publication supabase_realtime add table public.app_state;

-- دالة حذف بيانات الحساب (مطلوبة للقبول في Apple Guideline 5.1.1(v) و Google Play)
create or replace function public.delete_my_account_data()
returns void
language plpgsql
security definer
as $$
begin
  update public.orders set user_id = null, customer_name = 'مستخدم محذوف', customer_phone = ''
  where user_id = auth.uid();
  delete from public.user_profiles where id = auth.uid();
end;
$$;

-- ملاحظة أمنية مهمة قبل الإطلاق الرسمي:
-- فعّل RLS وأضف السياسات الخاصة بالمالك (role = 'admin') بعد إنشاء حسابك الأول.
alter table public.app_state enable row level security;
alter table public.orders enable row level security;
alter table public.stores enable row level security;
alter table public.zones enable row level security;

create policy "Public read stores" on public.stores for select using (true);
create policy "Public read zones" on public.zones for select using (true);
create policy "Public create orders" on public.orders for insert with check (true);
create policy "Public read own or demo orders" on public.orders for select using (true);
create policy "Public sync app_state demo" on public.app_state for all using (true) with check (true);
