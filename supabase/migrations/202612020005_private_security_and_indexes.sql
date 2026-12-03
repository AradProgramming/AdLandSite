-- Move SECURITY DEFINER helpers into the unexposed private schema,
-- remove the overlapping RLS policy, and index ownership foreign keys.
begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.brand_is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = (select auth.uid())
      and lower(coalesce(u.email, '')) = 'aradprogramming@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

create or replace function private.brand_has_module_permission(p_module text, p_permission text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  member_role text;
  permission_row public.brand_member_permissions%rowtype;
  has_override boolean := false;
begin
  if private.brand_is_owner() then
    return true;
  end if;

  if p_module not in ('content','social','campaigns','analytics','products','assets','reports')
     or p_permission not in ('view','manage','approve','publish') then
    return false;
  end if;

  select m.role into member_role
  from public.brand_members m
  where m.user_id = (select auth.uid())
    and m.is_active = true;

  if member_role is null then
    return false;
  end if;

  select * into permission_row
  from public.brand_member_permissions p
  where p.user_id = (select auth.uid())
    and p.module = p_module;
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

  if p_permission = 'view' then
    return case p_module
      when 'content' then member_role in ('admin','editor')
      when 'social' then member_role in ('admin','campaign_manager')
      when 'campaigns' then member_role in ('admin','campaign_manager')
      when 'analytics' then member_role in ('admin','analyst')
      when 'products' then member_role in ('admin','product_manager')
      when 'assets' then member_role in ('admin','editor')
      when 'reports' then member_role in ('admin','analyst')
      else false
    end;
  elsif p_permission = 'manage' then
    return case p_module
      when 'content' then member_role in ('admin','editor')
      when 'social' then member_role in ('admin','campaign_manager')
      when 'campaigns' then member_role in ('admin','campaign_manager')
      when 'analytics' then member_role in ('admin','analyst')
      when 'products' then member_role in ('admin','product_manager')
      when 'assets' then member_role in ('admin','editor')
      when 'reports' then member_role in ('admin','analyst')
      else false
    end;
  end if;

  return false;
end;
$$;

revoke all on function private.brand_is_owner() from public, anon;
revoke all on function private.brand_has_module_permission(text,text) from public, anon;
grant execute on function private.brand_is_owner() to authenticated;
grant execute on function private.brand_has_module_permission(text,text) to authenticated;

-- Preserve safe, caller-scoped wrappers for existing policies and application checks.
create or replace function public.brand_is_owner()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.brand_is_owner();
$$;

create or replace function public.brand_has_module_permission(p_module text, p_permission text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.brand_has_module_permission(p_module, p_permission);
$$;

revoke all on function public.brand_is_owner() from public, anon;
revoke all on function public.brand_has_module_permission(text,text) from public, anon;
grant execute on function public.brand_is_owner() to authenticated;
grant execute on function public.brand_has_module_permission(text,text) to authenticated;

-- Keep one SELECT policy; owner writes are split by operation to avoid overlap.
drop policy if exists brand_member_permissions_owner_manage on public.brand_member_permissions;
drop policy if exists brand_member_permissions_owner_insert on public.brand_member_permissions;
drop policy if exists brand_member_permissions_owner_update on public.brand_member_permissions;
drop policy if exists brand_member_permissions_owner_delete on public.brand_member_permissions;

create policy brand_member_permissions_owner_insert
on public.brand_member_permissions
for insert to authenticated
with check (public.brand_is_owner());

create policy brand_member_permissions_owner_update
on public.brand_member_permissions
for update to authenticated
using (public.brand_is_owner())
with check (public.brand_is_owner());

create policy brand_member_permissions_owner_delete
on public.brand_member_permissions
for delete to authenticated
using (public.brand_is_owner());

-- Foreign-key indexes support member cleanup, audit lookup, and common creator filters.
create index if not exists brand_members_invited_by_idx on public.brand_members(invited_by);
create index if not exists brand_content_created_by_idx on public.brand_content(created_by);
create index if not exists brand_social_channels_created_by_idx on public.brand_social_channels(created_by);
create index if not exists brand_campaigns_created_by_idx on public.brand_campaigns(created_by);
create index if not exists brand_analytics_created_by_idx on public.brand_analytics_snapshots(created_by);
create index if not exists brand_products_created_by_idx on public.brand_products(created_by);
create index if not exists brand_assets_created_by_idx on public.brand_assets(created_by);
create index if not exists brand_reports_created_by_idx on public.brand_monthly_reports(created_by);
create index if not exists brand_member_permissions_updated_by_idx on public.brand_member_permissions(updated_by);

commit;
