-- Notistan Bulut Senkronizasyonu — Supabase SQL Editor'de çalıştırın
-- Bu betik idempotent'tir: birden fazla kez çalıştırılabilir.

-- 1) user_data tablosu: her kullanıcının tüm uygulama verisini (groups/notes/todos)
--    tek bir JSONB sütununda tutar.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- updated_at sütununu her UPDATE'te otomatik güncelleyen trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_user_data_updated_at on public.user_data;
create trigger trg_user_data_updated_at
before update on public.user_data
for each row execute function public.set_updated_at();

-- 2) Row Level Security: her kullanıcı SADECE kendi satırına erişebilir
alter table public.user_data enable row level security;

drop policy if exists "Users can view own data" on public.user_data;
create policy "Users can view own data"
on public.user_data for select
using (auth.uid() = user_id);

drop policy if exists "Users can insert own data" on public.user_data;
create policy "Users can insert own data"
on public.user_data for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own data" on public.user_data;
create policy "Users can update own data"
on public.user_data for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own data" on public.user_data;
create policy "Users can delete own data"
on public.user_data for delete
using (auth.uid() = user_id);

-- 3) notistan-assets storage bucket'ı (görseller için, public okunabilir)
insert into storage.buckets (id, name, public)
values ('notistan-assets', 'notistan-assets', true)
on conflict (id) do nothing;

-- 4) Storage RLS: herkes okuyabilir (public URL için), ama yalnızca kendi
--    kullanıcı klasörüne (user_id/...) yükleme/silme yapabilir.
drop policy if exists "Public read access for notistan-assets" on storage.objects;
create policy "Public read access for notistan-assets"
on storage.objects for select
using (bucket_id = 'notistan-assets');

drop policy if exists "Users can upload to own folder" on storage.objects;
create policy "Users can upload to own folder"
on storage.objects for insert
with check (
  bucket_id = 'notistan-assets'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can update own files" on storage.objects;
create policy "Users can update own files"
on storage.objects for update
using (
  bucket_id = 'notistan-assets'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete own files" on storage.objects;
create policy "Users can delete own files"
on storage.objects for delete
using (
  bucket_id = 'notistan-assets'
  and auth.uid()::text = (storage.foldername(name))[1]
);
