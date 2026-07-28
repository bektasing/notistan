-- Notistan v0.4.1 — Ortak Notlar'a Görevler (Kanban) desteği
-- Supabase SQL Editor'de, supabase/schema_v0.4.sql'den SONRA çalıştırın.
-- Bu betik idempotent'tir: birden fazla kez çalıştırılabilir.

-- =========================================================
-- 1) shared_notes tablosuna görevleri (Kanban kartlarını) tutan kolon
--    Yerel Todo modeliyle aynı şekli taşır (id, text, status, subtasks, ...);
--    tek bir not içindeki tüm görevler tek bir JSON dizisi olarak saklanır.
-- =========================================================
alter table public.shared_notes
  add column if not exists todos jsonb not null default '[]'::jsonb;

-- =========================================================
-- 2) Realtime: postgres_changes (UPDATE) eventlerinin tetiklenebilmesi için
--    tablo supabase_realtime publication'ına eklenmelidir. Broadcast tabanlı
--    eski senkronizasyon (schema_v0.4.sql'deki realtime.messages politikaları)
--    yerini bu satırla DB tetikli, güvenilir senkronizasyona bırakır.
--    RLS zaten devrede olduğundan (schema_v0.4.sql), her kullanıcı yalnızca
--    erişebildiği (owner/collaborator olduğu) satırların değişikliklerini alır.
-- =========================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'shared_notes'
  ) then
    alter publication supabase_realtime add table public.shared_notes;
  end if;
end $$;
