-- =============================================================================
-- منصة خدمة مدارس الأحد — Supabase (PostgreSQL + Row Level Security) Schema
-- عزل تام لكل كنيسة على مستوى قاعدة البيانات + حماية Zero-AI + دخول بالكود فقط
-- =============================================================================

-- 1. تفعيل الإضافات الأساسية
create extension if not exists pgcrypto;

-- 2. جدول الكنائس المسجّلة (ممنوع قراءة قائمته للعامة — البحث بالكود فقط عبر RPC)
create table if not exists public.churches (
    id text primary key,
    code text not null unique,
    name text not null,
    diocese text default '',
    service_name text not null,
    category text not null default 'عامة',
    status text not null default 'active' check (status in ('active', 'suspended', 'pending')),
    logo_url text default '',
    bg_url text default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_churches_code_upper on public.churches (upper(code));

-- 3. جدول عضويات المستخدمين (يربط كل auth.uid() بكنيسته ودوره)
create table if not exists public.church_memberships (
    auth_uid uuid not null references auth.users(id) on delete cascade,
    church_id text not null references public.churches(id) on delete cascade,
    app_user_id text not null,
    role text not null check (role in ('youth', 'servant', 'leader', 'super_admin')),
    stage text default '',
    created_at timestamptz not null default now(),
    primary key (auth_uid, church_id)
);

-- 4. جدول حالة بيانات كل كنيسة (معزول كلياً بـ church_id)
create table if not exists public.church_states (
    church_id text primary key references public.churches(id) on delete cascade,
    payload jsonb not null default '{}'::jsonb,
    version bigint not null default 1,
    updated_at timestamptz not null default now()
);

-- 5. جدول سجل الافتقاد السري (للخدام وأمين الخدمة فقط — معزول تماماً عن المخدومين)
create table if not exists public.followup_logs (
    id text primary key,
    church_id text not null references public.churches(id) on delete cascade,
    youth_id text not null,
    youth_name text not null,
    youth_stage text default '',
    followup_type text not null,
    private_note text not null check (char_length(private_note) <= 600),
    servant_id text not null,
    servant_name text not null,
    created_at timestamptz not null default now()
);

create index if not exists idx_followup_church_youth on public.followup_logs (church_id, youth_id);

-- 6. جدول الإشعارات العامة من أدمن المنصة
create table if not exists public.platform_broadcasts (
    id bigint generated always as identity primary key,
    message text not null,
    created_by uuid references auth.users(id),
    created_at timestamptz not null default now()
);

-- =============================================================================
-- تفعيل Row Level Security (RLS) على جميع الجداول
-- =============================================================================
alter table public.churches enable row level security;
alter table public.church_memberships enable row level security;
alter table public.church_states enable row level security;
alter table public.followup_logs enable row level security;
alter table public.platform_broadcasts enable row level security;

-- دوال مساعدة للتحقق من الصلاحيات داخل RLS
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
as $$
    select exists (
        select 1 from public.church_memberships
        where auth_uid = auth.uid() and role = 'super_admin'
    );
$$;

create or replace function public.is_church_member(p_church_id text)
returns boolean
language sql
stable
security definer
as $$
    select exists (
        select 1 from public.church_memberships
        where auth_uid = auth.uid() and church_id = p_church_id
    ) or public.is_super_admin();
$$;

create or replace function public.is_church_staff(p_church_id text)
returns boolean
language sql
stable
security definer
as $$
    select exists (
        select 1 from public.church_memberships
        where auth_uid = auth.uid()
          and church_id = p_church_id
          and role in ('servant', 'leader', 'super_admin')
    ) or public.is_super_admin();
$$;

-- =============================================================================
-- سياسات RLS الصارمة (Strict Per-Church Isolation)
-- =============================================================================

-- جدول churches: يمنع استعراض كل الكنائس للعامة! فقط الأعضاء يرون كنيستهم والسوبر أدمن يرى الكل
drop policy if exists "churches_select_own_or_super" on public.churches;
create policy "churches_select_own_or_super"
on public.churches for select
using (public.is_church_member(id));

drop policy if exists "churches_manage_super_admin" on public.churches;
create policy "churches_manage_super_admin"
on public.churches for all
using (public.is_super_admin())
with check (public.is_super_admin());

-- جدول church_memberships: كل مستخدم يرى عضويته فقط
drop policy if exists "memberships_select_self" on public.church_memberships;
create policy "memberships_select_self"
on public.church_memberships for select
using (auth_uid = auth.uid() or public.is_super_admin());

-- جدول church_states: قراءة وتعديل بيانات الكنيسة لأعضائها فقط
drop policy if exists "church_states_select_member" on public.church_states;
create policy "church_states_select_member"
on public.church_states for select
using (public.is_church_member(church_id));

drop policy if exists "church_states_update_member" on public.church_states;
create policy "church_states_update_member"
on public.church_states for update
using (public.is_church_member(church_id))
with check (public.is_church_member(church_id));

-- جدول followup_logs: سرّي تماماً — للخدام وأمين الخدمة في نفس الكنيسة فقط!
drop policy if exists "followup_staff_only" on public.followup_logs;
create policy "followup_staff_only"
on public.followup_logs for all
using (public.is_church_staff(church_id))
with check (public.is_church_staff(church_id));

-- جدول platform_broadcasts: قراءة للمسجلين، وكتابة للسوبر أدمن فقط
drop policy if exists "broadcast_read_auth" on public.platform_broadcasts;
create policy "broadcast_read_auth"
on public.platform_broadcasts for select
using (auth.uid() is not null);

drop policy if exists "broadcast_write_super" on public.platform_broadcasts;
create policy "broadcast_write_super"
on public.platform_broadcasts for all
using (public.is_super_admin())
with check (public.is_super_admin());

-- =============================================================================
-- دالة الدخول بكود الكنيسة فقط (لا تكشف باقي الكنائس أبداً)
-- =============================================================================
create or replace function public.resolve_church_by_code(p_code text)
returns table (
    id text,
    code text,
    name text,
    diocese text,
    service_name text,
    category text,
    status text,
    logo_url text,
    bg_url text
)
language sql
stable
security definer
as $$
    select c.id, c.code, c.name, c.diocese, c.service_name, c.category, c.status, c.logo_url, c.bg_url
    from public.churches c
    where upper(c.code) = upper(trim(p_code))
      and c.status = 'active'
    limit 1;
$$;

grant execute on function public.resolve_church_by_code(text) to anon, authenticated;
