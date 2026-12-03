-- AdLand Brand Engine initial schema (bootstrap SQL, not yet applied).
-- Apply only after the Supabase project has been intentionally restored and reviewed.
begin;

create table if not exists public.brand_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('admin','editor','analyst','product_manager','campaign_manager','viewer')),
  is_active boolean not null default true,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_content (
  id uuid primary key default gen_random_uuid(),
  content_type text not null default 'article' check (content_type in ('article','social_post','press_release')),
  title_fa text,
  title_en text not null,
  slug text not null unique,
  category text,
  excerpt_fa text,
  excerpt_en text,
  body_fa text,
  body_en text,
  status text not null default 'draft' check (status in ('draft','scheduled','published','archived')),
  publish_at timestamptz,
  tags text[] not null default '{}',
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_social_channels (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  handle text,
  url text,
  status text not null default 'not_connected' check (status in ('not_connected','active','paused','needs_attention')),
  follower_count bigint check (follower_count is null or follower_count >= 0),
  notes text,
  source_type text not null default 'manual' check (source_type in ('manual','verified_api')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  platform text,
  objective text,
  budget numeric(14,2) check (budget is null or budget >= 0),
  currency char(3) not null default 'USD',
  spend numeric(14,2) check (spend is null or spend >= 0),
  reach bigint check (reach is null or reach >= 0),
  impressions bigint check (impressions is null or impressions >= 0),
  clicks bigint check (clicks is null or clicks >= 0),
  conversions bigint check (conversions is null or conversions >= 0),
  start_date date,
  end_date date,
  status text not null default 'draft' check (status in ('draft','planned','active','paused','completed','cancelled')),
  notes text,
  source_type text not null default 'manual' check (source_type in ('manual','verified_api')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create table if not exists public.brand_analytics_snapshots (
  id uuid primary key default gen_random_uuid(),
  period_start date not null,
  period_end date not null,
  sessions bigint check (sessions is null or sessions >= 0),
  visitors bigint check (visitors is null or visitors >= 0),
  page_views bigint check (page_views is null or page_views >= 0),
  conversions bigint check (conversions is null or conversions >= 0),
  bounce_rate numeric(5,2) check (bounce_rate is null or (bounce_rate >= 0 and bounce_rate <= 100)),
  source text not null default 'manual' check (source in ('manual','ga4_import','plausible_import','matomo_import','verified_api')),
  notes text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (period_end >= period_start)
);

create table if not exists public.brand_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  product_type text,
  platform text,
  version text,
  status text not null default 'planning' check (status in ('planning','in_development','available','maintenance','archived')),
  url text,
  notes text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brand_assets (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  display_name text,
  category text not null default 'other',
  object_path text not null unique,
  mime_type text,
  bytes bigint check (bytes is null or bytes >= 0),
  usage_notes text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.brand_monthly_reports (
  id uuid primary key default gen_random_uuid(),
  month_start date not null unique,
  summary text not null,
  metrics jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists brand_content_status_publish_idx on public.brand_content(status,publish_at);
create index if not exists brand_campaigns_status_date_idx on public.brand_campaigns(status,start_date);
create index if not exists brand_analytics_period_idx on public.brand_analytics_snapshots(period_start,period_end);
create index if not exists brand_assets_created_idx on public.brand_assets(created_at desc);

create or replace function public.brand_set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists brand_members_updated_at on public.brand_members;
create trigger brand_members_updated_at before update on public.brand_members
for each row execute function public.brand_set_updated_at();
drop trigger if exists brand_content_updated_at on public.brand_content;
create trigger brand_content_updated_at before update on public.brand_content
for each row execute function public.brand_set_updated_at();
drop trigger if exists brand_social_updated_at on public.brand_social_channels;
create trigger brand_social_updated_at before update on public.brand_social_channels
for each row execute function public.brand_set_updated_at();
drop trigger if exists brand_campaigns_updated_at on public.brand_campaigns;
create trigger brand_campaigns_updated_at before update on public.brand_campaigns
for each row execute function public.brand_set_updated_at();
drop trigger if exists brand_analytics_updated_at on public.brand_analytics_snapshots;
create trigger brand_analytics_updated_at before update on public.brand_analytics_snapshots
for each row execute function public.brand_set_updated_at();
drop trigger if exists brand_products_updated_at on public.brand_products;
create trigger brand_products_updated_at before update on public.brand_products
for each row execute function public.brand_set_updated_at();
drop trigger if exists brand_reports_updated_at on public.brand_monthly_reports;
create trigger brand_reports_updated_at before update on public.brand_monthly_reports
for each row execute function public.brand_set_updated_at();

-- Owner identity comes from the authenticated JWT email, not user-editable metadata.
-- The console uses email magic links with shouldCreateUser=false; invited members
-- are provisioned only by the owner-only Edge Function.
-- Read the verified Auth record in a tightly-scoped definer function.
-- Do not infer ownership from user-editable metadata.
create or replace function public.brand_is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users as u
    where u.id = (select auth.uid())
      and lower(coalesce(u.email, '')) = 'aradprogramming@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

create or replace function public.brand_is_member()
returns boolean language sql stable security invoker set search_path = ''
as $$
  select public.brand_is_owner() or exists (
    select 1 from public.brand_members m
    where m.user_id = (select auth.uid()) and m.is_active = true
  );
$$;

create or replace function public.brand_has_role(allowed_roles text[])
returns boolean language sql stable security invoker set search_path = ''
as $$
  select public.brand_is_owner() or exists (
    select 1 from public.brand_members m
    where m.user_id = (select auth.uid())
      and m.is_active = true
      and m.role = any(allowed_roles)
  );
$$;

create or replace function public.brand_can_manage_content()
returns boolean language sql stable security invoker set search_path = ''
as $$ select public.brand_has_role(array['admin','editor']); $$;
create or replace function public.brand_can_manage_social()
returns boolean language sql stable security invoker set search_path = ''
as $$ select public.brand_has_role(array['admin','campaign_manager']); $$;
create or replace function public.brand_can_manage_campaigns()
returns boolean language sql stable security invoker set search_path = ''
as $$ select public.brand_has_role(array['admin','campaign_manager']); $$;
create or replace function public.brand_can_manage_products()
returns boolean language sql stable security invoker set search_path = ''
as $$ select public.brand_has_role(array['admin','product_manager']); $$;
create or replace function public.brand_can_manage_assets()
returns boolean language sql stable security invoker set search_path = ''
as $$ select public.brand_has_role(array['admin','editor']); $$;
create or replace function public.brand_can_view_analytics()
returns boolean language sql stable security invoker set search_path = ''
as $$ select public.brand_has_role(array['admin','analyst']); $$;

-- Helper functions are available only to signed-in users; never to anonymous visitors.
revoke all on function public.brand_is_owner() from public, anon;
revoke all on function public.brand_is_member() from public, anon;
revoke all on function public.brand_has_role(text[]) from public, anon;
revoke all on function public.brand_can_manage_content() from public, anon;
revoke all on function public.brand_can_manage_social() from public, anon;
revoke all on function public.brand_can_manage_campaigns() from public, anon;
revoke all on function public.brand_can_manage_products() from public, anon;
revoke all on function public.brand_can_manage_assets() from public, anon;
revoke all on function public.brand_can_view_analytics() from public, anon;
grant execute on function public.brand_is_owner() to authenticated;
grant execute on function public.brand_is_member() to authenticated;
grant execute on function public.brand_has_role(text[]) to authenticated;
grant execute on function public.brand_can_manage_content() to authenticated;
grant execute on function public.brand_can_manage_social() to authenticated;
grant execute on function public.brand_can_manage_campaigns() to authenticated;
grant execute on function public.brand_can_manage_products() to authenticated;
grant execute on function public.brand_can_manage_assets() to authenticated;
grant execute on function public.brand_can_view_analytics() to authenticated;

alter table public.brand_members enable row level security;
alter table public.brand_content enable row level security;
alter table public.brand_social_channels enable row level security;
alter table public.brand_campaigns enable row level security;
alter table public.brand_analytics_snapshots enable row level security;
alter table public.brand_products enable row level security;
alter table public.brand_assets enable row level security;
alter table public.brand_monthly_reports enable row level security;

drop policy if exists brand_members_select_self_or_owner on public.brand_members;
create policy brand_members_select_self_or_owner on public.brand_members
for select to authenticated using (public.brand_is_owner() or user_id = (select auth.uid()));

-- Published posts are the only brand content readable by anonymous visitors.
drop policy if exists brand_content_public_published on public.brand_content;
create policy brand_content_public_published on public.brand_content
for select to anon using (status = 'published' and (publish_at is null or publish_at <= now()));
drop policy if exists brand_content_member_read on public.brand_content;
create policy brand_content_member_read on public.brand_content
for select to authenticated using (
  (status = 'published' and (publish_at is null or publish_at <= now()))
  or public.brand_is_member()
);
drop policy if exists brand_content_insert on public.brand_content;
create policy brand_content_insert on public.brand_content
for insert to authenticated with check (public.brand_can_manage_content());
drop policy if exists brand_content_update on public.brand_content;
create policy brand_content_update on public.brand_content
for update to authenticated using (public.brand_can_manage_content())
with check (public.brand_can_manage_content());
drop policy if exists brand_content_delete on public.brand_content;
create policy brand_content_delete on public.brand_content
for delete to authenticated using (public.brand_can_manage_content());

drop policy if exists brand_social_read on public.brand_social_channels;
create policy brand_social_read on public.brand_social_channels
for select to authenticated using (public.brand_is_member());
drop policy if exists brand_social_insert on public.brand_social_channels;
create policy brand_social_insert on public.brand_social_channels
for insert to authenticated with check (public.brand_can_manage_social());
drop policy if exists brand_social_update on public.brand_social_channels;
create policy brand_social_update on public.brand_social_channels
for update to authenticated using (public.brand_can_manage_social()) with check (public.brand_can_manage_social());
drop policy if exists brand_social_delete on public.brand_social_channels;
create policy brand_social_delete on public.brand_social_channels
for delete to authenticated using (public.brand_can_manage_social());

drop policy if exists brand_campaign_read on public.brand_campaigns;
create policy brand_campaign_read on public.brand_campaigns
for select to authenticated using (public.brand_is_member());
drop policy if exists brand_campaign_insert on public.brand_campaigns;
create policy brand_campaign_insert on public.brand_campaigns
for insert to authenticated with check (public.brand_can_manage_campaigns());
drop policy if exists brand_campaign_update on public.brand_campaigns;
create policy brand_campaign_update on public.brand_campaigns
for update to authenticated using (public.brand_can_manage_campaigns()) with check (public.brand_can_manage_campaigns());
drop policy if exists brand_campaign_delete on public.brand_campaigns;
create policy brand_campaign_delete on public.brand_campaigns
for delete to authenticated using (public.brand_can_manage_campaigns());

drop policy if exists brand_analytics_read on public.brand_analytics_snapshots;
create policy brand_analytics_read on public.brand_analytics_snapshots
for select to authenticated using (public.brand_can_view_analytics());
drop policy if exists brand_analytics_insert on public.brand_analytics_snapshots;
create policy brand_analytics_insert on public.brand_analytics_snapshots
for insert to authenticated with check (public.brand_can_view_analytics());
drop policy if exists brand_analytics_update on public.brand_analytics_snapshots;
create policy brand_analytics_update on public.brand_analytics_snapshots
for update to authenticated using (public.brand_can_view_analytics()) with check (public.brand_can_view_analytics());
drop policy if exists brand_analytics_delete on public.brand_analytics_snapshots;
create policy brand_analytics_delete on public.brand_analytics_snapshots
for delete to authenticated using (public.brand_can_view_analytics());

drop policy if exists brand_products_read on public.brand_products;
create policy brand_products_read on public.brand_products
for select to authenticated using (public.brand_is_member());
drop policy if exists brand_products_insert on public.brand_products;
create policy brand_products_insert on public.brand_products
for insert to authenticated with check (public.brand_can_manage_products());
drop policy if exists brand_products_update on public.brand_products;
create policy brand_products_update on public.brand_products
for update to authenticated using (public.brand_can_manage_products()) with check (public.brand_can_manage_products());
drop policy if exists brand_products_delete on public.brand_products;
create policy brand_products_delete on public.brand_products
for delete to authenticated using (public.brand_can_manage_products());

drop policy if exists brand_assets_read on public.brand_assets;
create policy brand_assets_read on public.brand_assets
for select to authenticated using (public.brand_is_member());
drop policy if exists brand_assets_insert on public.brand_assets;
create policy brand_assets_insert on public.brand_assets
for insert to authenticated with check (public.brand_can_manage_assets());
drop policy if exists brand_assets_delete on public.brand_assets;
create policy brand_assets_delete on public.brand_assets
for delete to authenticated using (public.brand_can_manage_assets());

drop policy if exists brand_reports_read on public.brand_monthly_reports;
create policy brand_reports_read on public.brand_monthly_reports
for select to authenticated using (public.brand_can_view_analytics());
drop policy if exists brand_reports_insert on public.brand_monthly_reports;
create policy brand_reports_insert on public.brand_monthly_reports
for insert to authenticated with check (public.brand_can_view_analytics());
drop policy if exists brand_reports_update on public.brand_monthly_reports;
create policy brand_reports_update on public.brand_monthly_reports
for update to authenticated using (public.brand_can_view_analytics()) with check (public.brand_can_view_analytics());

-- Explicit grants are required for new public tables because Data API exposure is not automatic.
grant select on public.brand_members to authenticated;
grant select,insert,update,delete on public.brand_content to authenticated;
grant select on public.brand_content to anon;
grant select,insert,update,delete on public.brand_social_channels to authenticated;
grant select,insert,update,delete on public.brand_campaigns to authenticated;
grant select,insert,update,delete on public.brand_analytics_snapshots to authenticated;
grant select,insert,update,delete on public.brand_products to authenticated;
grant select,insert,delete on public.brand_assets to authenticated;
grant select,insert,update on public.brand_monthly_reports to authenticated;

-- Private logo/document storage: members can read, only asset managers can change files.
insert into storage.buckets(id,name,public,file_size_limit)
values ('brand-assets','brand-assets',false,20971520)
on conflict (id) do update set public=false,file_size_limit=20971520;

drop policy if exists brand_assets_storage_read on storage.objects;
create policy brand_assets_storage_read on storage.objects
for select to authenticated using (bucket_id='brand-assets' and public.brand_is_member());
drop policy if exists brand_assets_storage_insert on storage.objects;
create policy brand_assets_storage_insert on storage.objects
for insert to authenticated with check (bucket_id='brand-assets' and public.brand_can_manage_assets());
drop policy if exists brand_assets_storage_update on storage.objects;
create policy brand_assets_storage_update on storage.objects
for update to authenticated using (bucket_id='brand-assets' and public.brand_can_manage_assets())
with check (bucket_id='brand-assets' and public.brand_can_manage_assets());
drop policy if exists brand_assets_storage_delete on storage.objects;
create policy brand_assets_storage_delete on storage.objects
for delete to authenticated using (bucket_id='brand-assets' and public.brand_can_manage_assets());

commit;
