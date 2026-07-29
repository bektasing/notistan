-- Notistan v0.13.1 — Paylaşımlı klasörlerde birden fazla not
-- Supabase SQL Editor'de schema_v0.13.sql dosyasından SONRA çalıştırın.
-- Betik idempotent'tir.

alter table public.shared_notes
  add column if not exists documents jsonb;

-- Eski tekil paylaşımlı notları, aynı içeriği ve görevleri koruyarak
-- klasörün içindeki ilk nota dönüştürür.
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
