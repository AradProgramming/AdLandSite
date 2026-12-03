-- Harden the owner identity check: read the verified Auth record, not user-editable metadata.
-- Apply only to the dedicated AdLand Supabase project after it has been created and verified.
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

revoke all on function public.brand_is_owner() from public, anon;
grant execute on function public.brand_is_owner() to authenticated;
