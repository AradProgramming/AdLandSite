-- Separate editorial approval and publishing from ordinary content management.
-- Requires migration 202612020002_member_permissions.sql.
begin;

alter table public.brand_content drop constraint if exists brand_content_status_check;
alter table public.brand_content
  add constraint brand_content_status_check
  check (status in ('draft','in_review','approved','scheduled','published','archived'));

create or replace function public.brand_guard_content_workflow()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status in ('approved','published') then
      raise exception 'New content must be created as draft, in review, or scheduled; approval and publication are separate actions.';
    end if;
    if not public.brand_has_module_permission('content','manage') then
      raise exception 'You do not have permission to create content.';
    end if;
    return new;
  end if;

  if public.brand_has_module_permission('content','manage') then
    if new.status = 'approved' and old.status <> 'approved'
       and not public.brand_has_module_permission('content','approve') then
      raise exception 'Content approval permission is required.';
    end if;
    if new.status = 'published' and old.status <> 'published'
       and not public.brand_has_module_permission('content','publish') then
      raise exception 'Content publishing permission is required.';
    end if;
    return new;
  end if;

  -- An approver can only change the status to approved, not edit article content.
  if new.status = 'approved' and old.status in ('draft','in_review','scheduled')
     and public.brand_has_module_permission('content','approve')
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  -- A publisher can only publish an already-approved item.
  if new.status = 'published' and old.status = 'approved'
     and public.brand_has_module_permission('content','publish')
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;

  raise exception 'This account cannot make the requested content workflow change.';
end;
$$;

drop trigger if exists brand_content_workflow_guard on public.brand_content;
create trigger brand_content_workflow_guard
before insert or update on public.brand_content
for each row execute function public.brand_guard_content_workflow();

drop policy if exists brand_content_update on public.brand_content;
create policy brand_content_update on public.brand_content
for update to authenticated
using (
  public.brand_has_module_permission('content','manage')
  or public.brand_has_module_permission('content','approve')
  or public.brand_has_module_permission('content','publish')
)
with check (
  public.brand_has_module_permission('content','manage')
  or public.brand_has_module_permission('content','approve')
  or public.brand_has_module_permission('content','publish')
);

commit;
