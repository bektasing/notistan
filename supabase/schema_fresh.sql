-- ============================================================
-- Notistan v0.14 — Sıfırdan Supabase kurulumu
-- Supabase Dashboard > SQL Editor > New query alanında
-- bu dosyanın TAMAMINI tek seferde çalıştırın.
-- Betik mevcut verileri silmez ve yeniden çalıştırılabilir.
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- ============================================================
-- Ortak updated_at trigger fonksiyonu
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================
-- Kişisel notlar, gruplar ve görevler
-- ============================================================

create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_data_data_object check (jsonb_typeof(data) = 'object')
);

drop trigger if exists trg_user_data_updated_at on public.user_data;
create trigger trg_user_data_updated_at
before update on public.user_data
for each row execute function public.set_updated_at();

alter table public.user_data enable row level security;

drop policy if exists "Users can view own data" on public.user_data;
create policy "Users can view own data"
on public.user_data
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own data" on public.user_data;
create policy "Users can insert own data"
on public.user_data
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own data" on public.user_data;
create policy "Users can update own data"
on public.user_data
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own data" on public.user_data;
create policy "Users can delete own data"
on public.user_data
for delete
to authenticated
using ((select auth.uid()) = user_id);

revoke all on table public.user_data from anon;
grant select, insert, update, delete on table public.user_data to authenticated;

-- ============================================================
-- Paylaşımlı klasörler ve klasör içindeki çoklu notlar
-- ============================================================

create table if not exists public.shared_notes (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Adsız Klasör',

  -- content ve todos eski sürümlerle geriye dönük uyumluluk içindir.
  content text not null default '',
  todos jsonb not null default '[]'::jsonb,

  owner_id uuid not null references auth.users(id) on delete cascade,
  collaborators text[] not null default '{}'::text[],
  member_roles jsonb not null default '{}'::jsonb,
  documents jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint shared_notes_max_collaborators check (
    cardinality(collaborators) <= 5
  ),
  constraint shared_notes_todos_array check (
    jsonb_typeof(todos) = 'array'
  ),
  constraint shared_notes_member_roles_object check (
    jsonb_typeof(member_roles) = 'object'
  ),
  constraint shared_notes_documents_array check (
    jsonb_typeof(documents) = 'array'
  )
);

-- Dosya eski bir shared_notes tablosu üzerinde yeniden çalıştırılırsa
-- eksik kolonları ve verileri de güncel modele tamamlar.
alter table public.shared_notes
  add column if not exists todos jsonb,
  add column if not exists member_roles jsonb,
  add column if not exists documents jsonb;

drop trigger if exists trg_guard_shared_note_member_management
on public.shared_notes;

update public.shared_notes
set todos = '[]'::jsonb
where todos is null;

update public.shared_notes
set member_roles = coalesce(
  (
    select jsonb_object_agg(lower(member_email), 'member')
    from unnest(collaborators) as member_email
  ),
  '{}'::jsonb
)
where member_roles is null
   or (
     member_roles = '{}'::jsonb
     and cardinality(collaborators) > 0
   );

update public.shared_notes
set documents = jsonb_build_array(
  jsonb_build_object(
    'id', id::text,
    'title', title,
    'content', content,
    'todos', todos,
    'createdAt', created_at,
    'updatedAt', updated_at
  )
)
where documents is null;

alter table public.shared_notes
  alter column todos set default '[]'::jsonb,
  alter column todos set not null,
  alter column member_roles set default '{}'::jsonb,
  alter column member_roles set not null,
  alter column documents set default '[]'::jsonb,
  alter column documents set not null;

alter table public.shared_notes
  drop constraint if exists shared_notes_todos_array,
  drop constraint if exists shared_notes_member_roles_object,
  drop constraint if exists shared_notes_documents_array;

alter table public.shared_notes
  add constraint shared_notes_todos_array
    check (jsonb_typeof(todos) = 'array'),
  add constraint shared_notes_member_roles_object
    check (jsonb_typeof(member_roles) = 'object'),
  add constraint shared_notes_documents_array
    check (jsonb_typeof(documents) = 'array');

create table if not exists public.shared_note_invitations (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.shared_notes(id) on delete cascade,
  invited_email text not null,
  invited_by uuid not null references auth.users(id) on delete cascade,
  inviter_email text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint shared_note_invitations_status
    check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  constraint shared_note_invitations_email_normalized
    check (invited_email = lower(btrim(invited_email)) and invited_email <> '')
);

create unique index if not exists shared_note_invitations_pending_unique
on public.shared_note_invitations (folder_id, invited_email)
where status = 'pending';

create index if not exists shared_note_invitations_inbox_idx
on public.shared_note_invitations (invited_email, status, created_at desc);

alter table public.shared_note_invitations enable row level security;
revoke all on table public.shared_note_invitations from anon, authenticated;

drop trigger if exists trg_shared_notes_updated_at on public.shared_notes;
create trigger trg_shared_notes_updated_at
before update on public.shared_notes
for each row execute function public.set_updated_at();

-- Üyelik ve roller yalnızca klasör sahibi veya yönetici tarafından değiştirilebilir.
-- E-postalar küçük harfe çevrilir, boş ve yinelenen adresler temizlenir.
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

alter table public.shared_notes enable row level security;

drop policy if exists "Owner and collaborators can view shared note"
on public.shared_notes;
create policy "Owner and collaborators can view shared note"
on public.shared_notes
for select
to authenticated
using (
  (select auth.uid()) = owner_id
  or lower(coalesce((select auth.jwt() ->> 'email'), '')) = any(collaborators)
);

drop policy if exists "Owner can insert shared note"
on public.shared_notes;
create policy "Owner can insert shared note"
on public.shared_notes
for insert
to authenticated
with check ((select auth.uid()) = owner_id);

drop policy if exists "Owner and collaborators can update shared note"
on public.shared_notes;
create policy "Owner and collaborators can update shared note"
on public.shared_notes
for update
to authenticated
using (
  (select auth.uid()) = owner_id
  or lower(coalesce((select auth.jwt() ->> 'email'), '')) = any(collaborators)
)
with check (
  (select auth.uid()) = owner_id
  or lower(coalesce((select auth.jwt() ->> 'email'), '')) = any(collaborators)
);

drop policy if exists "Owner can delete shared note"
on public.shared_notes;
create policy "Owner can delete shared note"
on public.shared_notes
for delete
to authenticated
using ((select auth.uid()) = owner_id);

revoke all on table public.shared_notes from anon;
grant select, insert, update, delete on table public.shared_notes to authenticated;

-- Klasör/not ekleme ve silme işlemleri JSON listesini atomik olarak günceller.
create or replace function public.create_shared_folder(folder_title text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_folder public.shared_notes;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  insert into public.shared_notes (owner_id, title, content, documents)
  values (
    auth.uid(),
    coalesce(nullif(btrim(folder_title), ''), 'Adsız Klasör'),
    '',
    '[]'::jsonb
  )
  returning * into created_folder;

  return to_jsonb(created_folder);
end;
$$;

create or replace function public.delete_shared_folder(target_folder_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted_folder_id uuid;
begin
  delete from public.shared_notes
  where id = target_folder_id
    and owner_id = auth.uid()
  returning id into deleted_folder_id;

  if deleted_folder_id is null then
    raise exception 'Shared folder could not be deleted';
  end if;

  return true;
end;
$$;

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

create or replace function public.append_shared_document(
  target_folder_id uuid,
  new_document jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  updated_folder public.shared_notes;
begin
  if jsonb_typeof(new_document) is distinct from 'object'
     or coalesce(new_document ->> 'id', '') = '' then
    raise exception 'Invalid shared document';
  end if;

  update public.shared_notes as folder
  set documents = folder.documents || jsonb_build_array(new_document)
  where folder.id = target_folder_id
    and (
      folder.owner_id = auth.uid()
      or actor_email = any(folder.collaborators)
    )
    and not exists (
      select 1
      from jsonb_array_elements(folder.documents) as existing_document
      where existing_document ->> 'id' = new_document ->> 'id'
    )
  returning folder.* into updated_folder;

  if updated_folder.id is null then
    select folder.*
    into updated_folder
    from public.shared_notes as folder
    where folder.id = target_folder_id
      and (
        folder.owner_id = auth.uid()
        or actor_email = any(folder.collaborators)
      )
      and exists (
        select 1
        from jsonb_array_elements(folder.documents) as existing_document
        where existing_document ->> 'id' = new_document ->> 'id'
      );
  end if;

  if updated_folder.id is null then
    raise exception 'Shared document could not be created';
  end if;

  return to_jsonb(updated_folder);
end;
$$;

create or replace function public.remove_shared_document(
  target_folder_id uuid,
  target_document_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  updated_folder public.shared_notes;
begin
  if coalesce(target_document_id, '') = '' then
    raise exception 'Invalid shared document id';
  end if;

  update public.shared_notes as folder
  set documents = (
    select coalesce(
      jsonb_agg(document_item order by document_position),
      '[]'::jsonb
    )
    from jsonb_array_elements(folder.documents)
      with ordinality as document_list(document_item, document_position)
    where document_item ->> 'id' <> target_document_id
  )
  where folder.id = target_folder_id
    and (
      folder.owner_id = auth.uid()
      or folder.member_roles ->> actor_email = 'manager'
    )
    and exists (
      select 1
      from jsonb_array_elements(folder.documents) as existing_document
      where existing_document ->> 'id' = target_document_id
    )
  returning folder.* into updated_folder;

  if updated_folder.id is null then
    raise exception 'Shared document could not be deleted';
  end if;

  return to_jsonb(updated_folder);
end;
$$;

revoke all on function public.create_shared_folder(text) from public;
revoke all on function public.delete_shared_folder(uuid) from public;
revoke all on function public.leave_shared_folder(uuid) from public;
revoke all on function public.append_shared_document(uuid, jsonb) from public;
revoke all on function public.remove_shared_document(uuid, text) from public;

grant execute on function public.create_shared_folder(text) to authenticated;
grant execute on function public.delete_shared_folder(uuid) to authenticated;
grant execute on function public.leave_shared_folder(uuid) to authenticated;
grant execute on function public.append_shared_document(uuid, jsonb) to authenticated;
grant execute on function public.remove_shared_document(uuid, text) to authenticated;

-- Davet edilen kullanıcı klasöre ancak kabul ettikten sonra Üye olarak eklenir.
create or replace function public.invite_to_shared_folder(
  target_folder_id uuid,
  target_email text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  normalized_email text := lower(btrim(coalesce(target_email, '')));
  folder public.shared_notes;
  invitation public.shared_note_invitations;
  pending_count integer;
begin
  if auth.uid() is null or actor_email = '' then
    raise exception 'Authentication required';
  end if;
  if normalized_email = '' or normalized_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'A valid email address is required';
  end if;

  select shared_folder.*
  into folder
  from public.shared_notes as shared_folder
  where shared_folder.id = target_folder_id
  for update;

  if folder.id is null then
    raise exception 'Shared folder not found';
  end if;
  if auth.uid() is distinct from folder.owner_id
     and coalesce(folder.member_roles ->> actor_email, 'member') <> 'manager' then
    raise exception 'Only shared folder managers can invite members';
  end if;
  if normalized_email = actor_email
     or normalized_email = any(folder.collaborators) then
    raise exception 'This user is already a folder member';
  end if;

  select count(*)
  into pending_count
  from public.shared_note_invitations as pending
  where pending.folder_id = folder.id
    and pending.status = 'pending';

  if cardinality(folder.collaborators) + pending_count >= 5 then
    raise exception 'Shared folder member limit reached';
  end if;

  insert into public.shared_note_invitations (
    folder_id,
    invited_email,
    invited_by,
    inviter_email
  )
  values (
    folder.id,
    normalized_email,
    auth.uid(),
    actor_email
  )
  on conflict (folder_id, invited_email) where status = 'pending'
  do update set
    invited_by = excluded.invited_by,
    inviter_email = excluded.inviter_email,
    created_at = now()
  returning * into invitation;

  return jsonb_build_object(
    'id', invitation.id,
    'folder_id', folder.id,
    'folder_title', folder.title,
    'invited_email', invitation.invited_email,
    'inviter_email', invitation.inviter_email,
    'created_at', invitation.created_at
  );
end;
$$;

create or replace function public.list_my_pending_shared_folder_invitations()
returns table (
  id uuid,
  folder_id uuid,
  folder_title text,
  invited_email text,
  inviter_email text,
  created_at timestamptz
)
language sql
security definer
stable
set search_path = ''
as $$
  select
    invitation.id,
    invitation.folder_id,
    folder.title,
    invitation.invited_email,
    invitation.inviter_email,
    invitation.created_at
  from public.shared_note_invitations as invitation
  join public.shared_notes as folder on folder.id = invitation.folder_id
  where invitation.invited_email =
    lower(coalesce(auth.jwt() ->> 'email', ''))
    and invitation.status = 'pending'
  order by invitation.created_at desc;
$$;

create or replace function public.list_pending_shared_folder_invitations(
  target_folder_id uuid
)
returns table (
  id uuid,
  folder_id uuid,
  folder_title text,
  invited_email text,
  inviter_email text,
  created_at timestamptz
)
language sql
security definer
stable
set search_path = ''
as $$
  select
    invitation.id,
    invitation.folder_id,
    folder.title,
    invitation.invited_email,
    invitation.inviter_email,
    invitation.created_at
  from public.shared_note_invitations as invitation
  join public.shared_notes as folder on folder.id = invitation.folder_id
  where invitation.folder_id = target_folder_id
    and invitation.status = 'pending'
    and (
      folder.owner_id = auth.uid()
      or folder.member_roles ->>
        lower(coalesce(auth.jwt() ->> 'email', '')) = 'manager'
    )
  order by invitation.created_at desc;
$$;

create or replace function public.respond_to_shared_folder_invitation(
  target_invitation_id uuid,
  accept_invitation boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  invitation public.shared_note_invitations;
  folder public.shared_notes;
begin
  if auth.uid() is null or actor_email = '' then
    raise exception 'Authentication required';
  end if;

  select pending.*
  into invitation
  from public.shared_note_invitations as pending
  where pending.id = target_invitation_id
    and pending.status = 'pending'
  for update;

  if invitation.id is null or invitation.invited_email <> actor_email then
    raise exception 'Pending invitation not found';
  end if;

  if accept_invitation then
    select shared_folder.*
    into folder
    from public.shared_notes as shared_folder
    where shared_folder.id = invitation.folder_id
    for update;

    if folder.id is null then
      raise exception 'Shared folder not found';
    end if;

    if not (actor_email = any(folder.collaborators)) then
      if cardinality(folder.collaborators) >= 5 then
        raise exception 'Shared folder member limit reached';
      end if;

      update public.shared_notes
      set
        collaborators = array_append(folder.collaborators, actor_email),
        member_roles = jsonb_set(
          folder.member_roles,
          array[actor_email],
          to_jsonb('member'::text),
          true
        )
      where shared_notes.id = folder.id;
    end if;
  end if;

  update public.shared_note_invitations
  set
    status = case when accept_invitation then 'accepted' else 'declined' end,
    responded_at = now()
  where shared_note_invitations.id = invitation.id;

  return true;
end;
$$;

create or replace function public.cancel_shared_folder_invitation(
  target_invitation_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  invitation public.shared_note_invitations;
  folder public.shared_notes;
begin
  select pending.*
  into invitation
  from public.shared_note_invitations as pending
  where pending.id = target_invitation_id
    and pending.status = 'pending'
  for update;

  if invitation.id is null then
    raise exception 'Pending invitation not found';
  end if;

  select shared_folder.*
  into folder
  from public.shared_notes as shared_folder
  where shared_folder.id = invitation.folder_id;

  if folder.id is null
     or (
       auth.uid() is distinct from folder.owner_id
       and coalesce(folder.member_roles ->> actor_email, 'member') <> 'manager'
     ) then
    raise exception 'Only shared folder managers can cancel invitations';
  end if;

  update public.shared_note_invitations
  set status = 'cancelled', responded_at = now()
  where shared_note_invitations.id = invitation.id;

  return true;
end;
$$;

revoke all on function public.invite_to_shared_folder(uuid, text) from public;
revoke all on function public.list_my_pending_shared_folder_invitations() from public;
revoke all on function public.list_pending_shared_folder_invitations(uuid) from public;
revoke all on function public.respond_to_shared_folder_invitation(uuid, boolean) from public;
revoke all on function public.cancel_shared_folder_invitation(uuid) from public;

grant execute on function public.invite_to_shared_folder(uuid, text) to authenticated;
grant execute on function public.list_my_pending_shared_folder_invitations() to authenticated;
grant execute on function public.list_pending_shared_folder_invitations(uuid) to authenticated;
grant execute on function public.respond_to_shared_folder_invitation(uuid, boolean) to authenticated;
grant execute on function public.cancel_shared_folder_invitation(uuid) to authenticated;

-- Postgres Changes tabanlı canlı ortak düzenleme.
do $$
begin
  if exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  )
  and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'shared_notes'
  ) then
    alter publication supabase_realtime add table public.shared_notes;
  end if;
end;
$$;

-- ============================================================
-- Not görselleri için Storage
-- ============================================================

insert into storage.buckets (id, name, public)
values ('notistan-assets', 'notistan-assets', true)
on conflict (id) do update
set public = excluded.public;

drop policy if exists "Public read access for notistan-assets"
on storage.objects;
create policy "Public read access for notistan-assets"
on storage.objects
for select
to public
using (bucket_id = 'notistan-assets');

drop policy if exists "Users can upload to own folder"
on storage.objects;
create policy "Users can upload to own folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'notistan-assets'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can update own files"
on storage.objects;
create policy "Users can update own files"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'notistan-assets'
  and (select auth.uid())::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'notistan-assets'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete own files"
on storage.objects;
create policy "Users can delete own files"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'notistan-assets'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

-- ============================================================
-- Kullanıcının kendi hesabını silmesi
-- ============================================================

create or replace function public.delete_user()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_user_id uuid := auth.uid();
begin
  if target_user_id is null then
    raise exception 'Authentication required';
  end if;

  delete from public.user_data
  where user_id = target_user_id;

  delete from public.shared_notes
  where owner_id = target_user_id;

  delete from auth.users
  where id = target_user_id;
end;
$$;

revoke all on function public.delete_user() from public;
grant execute on function public.delete_user() to authenticated;

notify pgrst, 'reload schema';

commit;
