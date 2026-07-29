-- ============================================================
-- Notistan v0.14 — Paylaşımlı klasörden ayrılma
-- Önceki Notistan şeması kuruluysa bu dosyanın tamamını
-- Supabase Dashboard > SQL Editor alanında çalıştırın.
-- ============================================================

begin;

create or replace function public.guard_shared_note_member_management()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  actor_role text := coalesce(old.member_roles ->> actor_email, 'member');
  accepting_own_invitation boolean := false;
  leaving_own_membership boolean := false;
begin
  new.collaborators := array(
    select distinct lower(btrim(member_email))
    from unnest(new.collaborators) as member_email
    where btrim(member_email) <> ''
    order by 1
  );

  select coalesce(
    jsonb_object_agg(lower(role_entry.key), role_entry.value),
    '{}'::jsonb
  )
  into new.member_roles
  from jsonb_each_text(coalesce(new.member_roles, '{}'::jsonb)) as role_entry;

  if new.owner_id is distinct from old.owner_id then
    raise exception 'Shared folder ownership cannot be changed';
  end if;

  if new.collaborators is distinct from old.collaborators
     or new.member_roles is distinct from old.member_roles then
    accepting_own_invitation :=
      actor_email <> ''
      and not (actor_email = any(old.collaborators))
      and actor_email = any(new.collaborators)
      and cardinality(new.collaborators) = cardinality(old.collaborators) + 1
      and old.collaborators <@ new.collaborators
      and new.member_roles ->> actor_email = 'member'
      and (new.member_roles - actor_email) = old.member_roles
      and exists (
        select 1
        from public.shared_note_invitations as invitation
        where invitation.folder_id = old.id
          and invitation.invited_email = actor_email
          and invitation.status = 'pending'
      );

    leaving_own_membership :=
      actor_email <> ''
      and actor_email = any(old.collaborators)
      and not (actor_email = any(new.collaborators))
      and cardinality(new.collaborators) = cardinality(old.collaborators) - 1
      and new.collaborators <@ old.collaborators
      and new.member_roles = (old.member_roles - actor_email);

    if auth.uid() is distinct from old.owner_id
       and actor_role <> 'manager'
       and not accepting_own_invitation
       and not leaving_own_membership then
      raise exception 'Only shared folder managers can manage members';
    end if;
  end if;

  if exists (
    select 1
    from jsonb_each_text(new.member_roles) as role_entry
    where role_entry.value not in ('manager', 'member')
  ) then
    raise exception 'Invalid shared folder member role';
  end if;

  if exists (
    select 1
    from jsonb_object_keys(new.member_roles) as role_email
    where not (role_email = any(new.collaborators))
  ) then
    raise exception 'A role can only belong to a folder collaborator';
  end if;

  if exists (
    select 1
    from unnest(new.collaborators) as member_email
    where not (new.member_roles ? member_email)
  ) then
    raise exception 'Every folder collaborator must have a role';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_shared_note_member_management
on public.shared_notes;

create trigger trg_guard_shared_note_member_management
before update on public.shared_notes
for each row execute function public.guard_shared_note_member_management();

create or replace function public.leave_shared_folder(target_folder_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  updated_folder_id uuid;
begin
  if auth.uid() is null or actor_email = '' then
    raise exception 'Authentication required';
  end if;

  update public.shared_notes as folder
  set
    collaborators = array_remove(folder.collaborators, actor_email),
    member_roles = folder.member_roles - actor_email
  where folder.id = target_folder_id
    and auth.uid() is distinct from folder.owner_id
    and actor_email = any(folder.collaborators)
  returning folder.id into updated_folder_id;

  if updated_folder_id is null then
    raise exception 'Only folder members can leave a shared folder';
  end if;

  return true;
end;
$$;

revoke all on function public.leave_shared_folder(uuid) from public;
grant execute on function public.leave_shared_folder(uuid) to authenticated;

notify pgrst, 'reload schema';

commit;
