-- Notistan v0.13 — Paylaşımlı klasör rolleri ve birden fazla not
-- Supabase SQL Editor'de önceki schema dosyalarından SONRA çalıştırın.
-- Betik idempotent'tir.

alter table public.shared_notes
  add column if not exists member_roles jsonb not null default '{}'::jsonb;

-- Mevcut davetliler geriye dönük olarak "üye" rolüyle devam eder.
update public.shared_notes
set member_roles = coalesce(
  (
    select jsonb_object_agg(lower(member_email), 'member')
    from unnest(collaborators) as member_email
  ),
  '{}'::jsonb
)
where member_roles = '{}'::jsonb
  and cardinality(collaborators) > 0;

alter table public.shared_notes
  drop constraint if exists shared_notes_member_roles_object;

alter table public.shared_notes
  add constraint shared_notes_member_roles_object
  check (jsonb_typeof(member_roles) = 'object');

-- İçerik herkes tarafından düzenlenebilir; üyelik/rol değişiklikleri ise
-- yalnızca not sahibi veya mevcut bir yönetici tarafından yapılabilir.
create or replace function public.guard_shared_note_member_management()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  actor_role text := coalesce(old.member_roles ->> actor_email, 'member');
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Shared note ownership cannot be changed';
  end if;

  if new.collaborators is distinct from old.collaborators
     or new.member_roles is distinct from old.member_roles then
    if auth.uid() is distinct from old.owner_id and actor_role <> 'manager' then
      raise exception 'Only shared note managers can manage members';
    end if;
  end if;

  if exists (
    select 1
    from jsonb_each_text(new.member_roles) as role_entry
    where role_entry.value not in ('manager', 'member')
  ) then
    raise exception 'Invalid shared note member role';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_shared_note_member_management
  on public.shared_notes;

create trigger trg_guard_shared_note_member_management
before update on public.shared_notes
for each row execute function public.guard_shared_note_member_management();

-- Paylaşımlı klasörün içinde birden fazla bağımsız not tutulur.
alter table public.shared_notes
  add column if not exists documents jsonb;

-- Eski tekil ortak notları veri kaybı olmadan klasörün ilk notuna dönüştürür.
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
  alter column documents set default '[]'::jsonb,
  alter column documents set not null;

alter table public.shared_notes
  drop constraint if exists shared_notes_documents_array;

alter table public.shared_notes
  add constraint shared_notes_documents_array
  check (jsonb_typeof(documents) = 'array');
