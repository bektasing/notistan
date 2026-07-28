-- Notistan v0.4 — Auth ekranı, Hesap Silme ve Ortak Notlar
-- Supabase SQL Editor'de, supabase/schema.sql'den SONRA çalıştırın.
-- Bu betik idempotent'tir: birden fazla kez çalıştırılabilir.

-- =========================================================
-- 1) shared_notes tablosu: gerçek zamanlı ortak düzenlenen notlar
-- =========================================================
create table if not exists public.shared_notes (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Adsız Not',
  content text not null default '',
  owner_id uuid not null references auth.users(id) on delete cascade,
  collaborators text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shared_notes_max_collaborators check (
    array_length(collaborators, 1) is null or array_length(collaborators, 1) <= 5
  )
);

-- updated_at sütununu her UPDATE'te otomatik güncelleyen trigger
-- (schema.sql çalıştırıldıysa fonksiyon zaten var; burada da idempotent şekilde tanımlanır)
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_shared_notes_updated_at on public.shared_notes;
create trigger trg_shared_notes_updated_at
before update on public.shared_notes
for each row execute function public.set_updated_at();

-- Row Level Security: sadece sahip (owner) ve davetli e-postalar erişebilir
alter table public.shared_notes enable row level security;

drop policy if exists "Owner and collaborators can view shared note" on public.shared_notes;
create policy "Owner and collaborators can view shared note"
on public.shared_notes for select
using (
  auth.uid() = owner_id
  or (auth.jwt() ->> 'email') = any(collaborators)
);

drop policy if exists "Owner can insert shared note" on public.shared_notes;
create policy "Owner can insert shared note"
on public.shared_notes for insert
with check (auth.uid() = owner_id);

drop policy if exists "Owner and collaborators can update shared note" on public.shared_notes;
create policy "Owner and collaborators can update shared note"
on public.shared_notes for update
using (
  auth.uid() = owner_id
  or (auth.jwt() ->> 'email') = any(collaborators)
)
with check (
  auth.uid() = owner_id
  or (auth.jwt() ->> 'email') = any(collaborators)
);

drop policy if exists "Owner can delete shared note" on public.shared_notes;
create policy "Owner can delete shared note"
on public.shared_notes for delete
using (auth.uid() = owner_id);

-- =========================================================
-- 2) Realtime Broadcast yetkisi
--    Yeni Supabase projelerinde kanallar varsayılan olarak "private"dır;
--    bu durumda broadcast mesajları realtime.messages üzerinde RLS gerektirir.
--    Kanal adları tahmin edilemeyen not UUID'leri içerdiğinden (shared_note:<id>)
--    kimliği doğrulanmış tüm kullanıcılara broadcast izni yeterlidir.
-- =========================================================
alter table realtime.messages enable row level security;

drop policy if exists "Authenticated users can receive broadcasts" on realtime.messages;
create policy "Authenticated users can receive broadcasts"
on realtime.messages for select
to authenticated
using (true);

drop policy if exists "Authenticated users can send broadcasts" on realtime.messages;
create policy "Authenticated users can send broadcasts"
on realtime.messages for insert
to authenticated
with check (true);

-- =========================================================
-- 3) delete_user RPC: kullanıcının kendi hesabını ve verilerini silmesi
--    Ayarlar > Hesabımı Sil butonundan client-side çağrılır (supabase.rpc('delete_user')).
--    security definer ile çalışır, sadece çağıran kullanıcının kendi auth.uid()'sini siler.
-- =========================================================
create or replace function public.delete_user()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.user_data where user_id = auth.uid();
  delete from public.shared_notes where owner_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_user() from public;
grant execute on function public.delete_user() to authenticated;
