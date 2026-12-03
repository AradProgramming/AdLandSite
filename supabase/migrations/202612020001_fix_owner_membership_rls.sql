-- Fix owner membership checks so the verified owner can read every member-only table.
-- Safe to apply only to the intended AdLand Supabase project after it is ACTIVE_HEALTHY.
create or replace function public.brand_is_member()
returns boolean language sql stable security invoker set search_path = ''
as $$
  select public.brand_is_owner() or exists (
    select 1 from public.brand_members m
    where m.user_id = (select auth.uid()) and m.is_active = true
  );
$$;
