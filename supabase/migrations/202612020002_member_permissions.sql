-- Owner-configurable module permissions. Apply only after the intended Supabase project is ACTIVE_HEALTHY.
begin;

create table if not exists public.brand_member_permissions (
  user_id uuid not null references public.brand_members(user_id) on delete cascade,
  module text not null check (module in ('content','social','campaigns','analytics','products','assets','reports')),
  can_view boolean not null default false,
  can_manage boolean not null default false,
  can_approve boolean not null default false,
  can_publish boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  primary key(user_id,module),
  check (not can_manage or can_view),
  check (not can_approve or can_view),
  check (not can_publish or can_view)
);

alter table public.brand_member_permissions enable row level security;

drop policy if exists brand_member_permissions_read_self_or_owner on public.brand_member_permissions;
create policy brand_member_permissions_read_self_or_owner on public.brand_member_permissions
for select to authenticated using (public.brand_is_owner() or user_id = (select auth.uid()));

drop policy if exists brand_member_permissions_owner_manage on public.brand_member_permissions;
create policy brand_member_permissions_owner_manage on public.brand_member_permissions
for all to authenticated using (public.brand_is_owner()) with check (public.brand_is_owner());

grant select on public.brand_member_permissions to authenticated;
grant insert,update,delete on public.brand_member_permissions to authenticated;

create or replace function public.brand_has_module_permission(p_module text, p_permission text)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare
  member_role text;
  permission_row public.brand_member_permissions%rowtype;
  has_override boolean := false;
begin
  if public.brand_is_owner() then return true; end if;
  if p_module not in ('content','social','campaigns','analytics','products','assets','reports')
     or p_permission not in ('view','manage','approve','publish') then return false; end if;

  select m.role into member_role
  from public.brand_members m
  where m.user_id = (select auth.uid()) and m.is_active = true;

  if member_role is null then return false; end if;

  select * into permission_row
  from public.brand_member_permissions p
  where p.user_id = (select auth.uid()) and p.module = p_module;
  has_override := found;

  if has_override then
    return case p_permission
      when 'view' then permission_row.can_view
      when 'manage' then permission_row.can_manage
      when 'approve' then permission_row.can_approve
      when 'publish' then permission_row.can_publish
      else false
    end;
  end if;

  -- Default presets remain useful until the owner customizes a member's module access.
  if p_permission = 'view' then
    return case p_module
      when 'content' then member_role in ('admin','editor')
      when 'social' then member_role in ('admin','campaign_manager')
      when 'campaigns' then member_role in ('admin','campaign_manager')
      when 'analytics' then member_role in ('admin','analyst')
      when 'products' then member_role in ('admin','product_manager')
      when 'assets' then member_role in ('admin','editor')
      when 'reports' then member_role in ('admin','analyst')
      else false end;
  elsif p_permission = 'manage' then
    return case p_module
      when 'content' then member_role in ('admin','editor')
      when 'social' then member_role in ('admin','campaign_manager')
      when 'campaigns' then member_role in ('admin','campaign_manager')
      when 'analytics' then member_role in ('admin','analyst')
      when 'products' then member_role in ('admin','product_manager')
      when 'assets' then member_role in ('admin','editor')
      when 'reports' then member_role in ('admin','analyst')
      else false end;
  end if;
  return false;
end;
$$;

revoke all on function public.brand_has_module_permission(text,text) from public, anon;
grant execute on function public.brand_has_module_permission(text,text) to authenticated;

-- Replace broad member visibility with per-module visibility.
drop policy if exists brand_content_member_read on public.brand_content;
create policy brand_content_member_read on public.brand_content
for select to authenticated using (
  (status = 'published' and (publish_at is null or publish_at <= now()))
  or public.brand_has_module_permission('content','view')
);
drop policy if exists brand_content_insert on public.brand_content;
create policy brand_content_insert on public.brand_content
for insert to authenticated with check (public.brand_has_module_permission('content','manage'));
drop policy if exists brand_content_update on public.brand_content;
create policy brand_content_update on public.brand_content
for update to authenticated using (public.brand_has_module_permission('content','manage'))
with check (public.brand_has_module_permission('content','manage'));
drop policy if exists brand_content_delete on public.brand_content;
create policy brand_content_delete on public.brand_content
for delete to authenticated using (public.brand_has_module_permission('content','manage'));

drop policy if exists brand_social_read on public.brand_social_channels;
create policy brand_social_read on public.brand_social_channels
for select to authenticated using (public.brand_has_module_permission('social','view'));
drop policy if exists brand_social_insert on public.brand_social_channels;
create policy brand_social_insert on public.brand_social_channels
for insert to authenticated with check (public.brand_has_module_permission('social','manage'));
drop policy if exists brand_social_update on public.brand_social_channels;
create policy brand_social_update on public.brand_social_channels
for update to authenticated using (public.brand_has_module_permission('social','manage')) with check (public.brand_has_module_permission('social','manage'));
drop policy if exists brand_social_delete on public.brand_social_channels;
create policy brand_social_delete on public.brand_social_channels
for delete to authenticated using (public.brand_has_module_permission('social','manage'));

drop policy if exists brand_campaign_read on public.brand_campaigns;
create policy brand_campaign_read on public.brand_campaigns
for select to authenticated using (public.brand_has_module_permission('campaigns','view'));
drop policy if exists brand_campaign_insert on public.brand_campaigns;
create policy brand_campaign_insert on public.brand_campaigns
for insert to authenticated with check (public.brand_has_module_permission('campaigns','manage'));
drop policy if exists brand_campaign_update on public.brand_campaigns;
create policy brand_campaign_update on public.brand_campaigns
for update to authenticated using (public.brand_has_module_permission('campaigns','manage')) with check (public.brand_has_module_permission('campaigns','manage'));
drop policy if exists brand_campaign_delete on public.brand_campaigns;
create policy brand_campaign_delete on public.brand_campaigns
for delete to authenticated using (public.brand_has_module_permission('campaigns','manage'));

drop policy if exists brand_analytics_read on public.brand_analytics_snapshots;
create policy brand_analytics_read on public.brand_analytics_snapshots
for select to authenticated using (public.brand_has_module_permission('analytics','view'));
drop policy if exists brand_analytics_insert on public.brand_analytics_snapshots;
create policy brand_analytics_insert on public.brand_analytics_snapshots
for insert to authenticated with check (public.brand_has_module_permission('analytics','manage'));
drop policy if exists brand_analytics_update on public.brand_analytics_snapshots;
create policy brand_analytics_update on public.brand_analytics_snapshots
for update to authenticated using (public.brand_has_module_permission('analytics','manage')) with check (public.brand_has_module_permission('analytics','manage'));
drop policy if exists brand_analytics_delete on public.brand_analytics_snapshots;
create policy brand_analytics_delete on public.brand_analytics_snapshots
for delete to authenticated using (public.brand_has_module_permission('analytics','manage'));

drop policy if exists brand_products_read on public.brand_products;
create policy brand_products_read on public.brand_products
for select to authenticated using (public.brand_has_module_permission('products','view'));
drop policy if exists brand_products_insert on public.brand_products;
create policy brand_products_insert on public.brand_products
for insert to authenticated with check (public.brand_has_module_permission('products','manage'));
drop policy if exists brand_products_update on public.brand_products;
create policy brand_products_update on public.brand_products
for update to authenticated using (public.brand_has_module_permission('products','manage')) with check (public.brand_has_module_permission('products','manage'));
drop policy if exists brand_products_delete on public.brand_products;
create policy brand_products_delete on public.brand_products
for delete to authenticated using (public.brand_has_module_permission('products','manage'));

drop policy if exists brand_assets_read on public.brand_assets;
create policy brand_assets_read on public.brand_assets
for select to authenticated using (public.brand_has_module_permission('assets','view'));
drop policy if exists brand_assets_insert on public.brand_assets;
create policy brand_assets_insert on public.brand_assets
for insert to authenticated with check (public.brand_has_module_permission('assets','manage'));
drop policy if exists brand_assets_delete on public.brand_assets;
create policy brand_assets_delete on public.brand_assets
for delete to authenticated using (public.brand_has_module_permission('assets','manage'));

drop policy if exists brand_reports_read on public.brand_monthly_reports;
create policy brand_reports_read on public.brand_monthly_reports
for select to authenticated using (public.brand_has_module_permission('reports','view'));
drop policy if exists brand_reports_insert on public.brand_monthly_reports;
create policy brand_reports_insert on public.brand_monthly_reports
for insert to authenticated with check (public.brand_has_module_permission('reports','manage'));
drop policy if exists brand_reports_update on public.brand_monthly_reports;
create policy brand_reports_update on public.brand_monthly_reports
for update to authenticated using (public.brand_has_module_permission('reports','manage')) with check (public.brand_has_module_permission('reports','manage'));

-- Private storage reads and writes also follow the member's asset permissions.
drop policy if exists brand_assets_storage_read on storage.objects;
create policy brand_assets_storage_read on storage.objects
for select to authenticated using (bucket_id='brand-assets' and public.brand_has_module_permission('assets','view'));
drop policy if exists brand_assets_storage_insert on storage.objects;
create policy brand_assets_storage_insert on storage.objects
for insert to authenticated with check (bucket_id='brand-assets' and public.brand_has_module_permission('assets','manage'));
drop policy if exists brand_assets_storage_update on storage.objects;
create policy brand_assets_storage_update on storage.objects
for update to authenticated using (bucket_id='brand-assets' and public.brand_has_module_permission('assets','manage'))
with check (bucket_id='brand-assets' and public.brand_has_module_permission('assets','manage'));
drop policy if exists brand_assets_storage_delete on storage.objects;
create policy brand_assets_storage_delete on storage.objects
for delete to authenticated using (bucket_id='brand-assets' and public.brand_has_module_permission('assets','manage'));

commit;
