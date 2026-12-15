# Notistan - Memory Bank (Proje Hafızası)

## 1. Proje Vizyonu ve Temel Hedefler
* **Proje Adı:** Notistan
* **Güncel Sürüm:** v1.2 (`1.2.0`)
* **Yayın Durumu:** İlk kararlı sürüm
* **Konsept:** Notion'ın karmaşık veritabanı ve blok yapılarından arındırılmış; geleneksel klasörleme, hızlı not alma ve görev (todo) takibini birleştiren şık, minimalist bir kişisel arşiv ve üretkenlik uygulaması.
* **Tasarım Dili:** Tailwind CSS + shadcn/ui estetiği. Asla slash (/) komutları olmayacak; klasik, sezgisel bir arayüz ve sabit araç çubuğu kullanılacak.
* **Çoklu Platform Stratejisi:** Tek bir kod tabanı (single codebase) üzerinden hem masaüstüne (Windows/Mac) hem de mobil platformlara (Android) çıktı verilecek.

## 2. Teknoloji Yığını (Tech Stack)
* **Frontend Çekirdeği:** React 19, Vite 8, TypeScript 6
* **Stil ve Arayüz:** Tailwind CSS 4, shadcn/ui bileşenleri, Lucide React (Minimalist ikon kiti)
* **Durum (State) Yönetimi:** Zustand (Tarayıcı içi kalıcılık için `persist` middleware ve `localStorage` desteği, tamamen offline-first)
* **Zengin Metin Editörü:** React Quill (veya sabit araç çubuklu sade bir TipTap implementasyonu)
* **Masaüstü Paketleme (Windows & Mac):** Tauri (Hafif, Rust tabanlı yerel masaüstü sarmalayıcısı; `.exe` ve `.dmg` çıktıları için)
* **Mobil Paketleme (Android):** Capacitor (Google Play Store dağıtımı için `.aab` / `.apk` çıktıları)

## 3. Mimari ve Klasör Yapısı
Proje, tüm platformların ortak kullanacağı temiz bir React mimarisiyle şu düzende kurulacaktır:
```text
notistan/
├── src/
│   ├── components/
│   │   ├── layout/        # Sidebar, Header ve Ana Panel yerleşim bileşenleri
│   │   ├── editor/        # Klasik Rich Text Editör bileşeni (React Quill)
│   │   ├── todo/          # Checkbox destekli Görev Listesi bileşenleri
│   │   └── ui/            # shadcn/ui tabanlı ortak UI atomları
│   ├── store/
│   │   └── useStore.ts    # Zustand global state (Groups, Notes, Todos, Active States)
│   ├── types/
│   │   └── index.ts       # Tüm TypeScript arayüz tanımları
│   └── App.tsx            # Ana bileşen entegrasyon noktası
├── src-tauri/             # Tauri masaüstü yapılandırması ve Rust çekirdeği
├── android/               # Capacitor Android yerel proje dizini
├── capacitor.config.ts    # Capacitor mobil köprü konfigürasyonu
└── tauri.conf.json        # Tauri pencere ve derleme ayarları

 4. Veri Modeli ve TypeScript Arayüzleri (src/types/index.ts)

 export interface Group {
  id: string;
  name: string;
  icon?: string;
  createdAt: number;
}

export interface Note {
  id: string;
  groupId: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface Todo {
  id: string;
  groupId: string;
  text: string;
  isCompleted: boolean;
  createdAt: number;
}

export interface AppState {
  groups: Group[];
  notes: Note[];
  todos: Todo[];
  activeGroupId: string | null;
  activeItemId: string | null;
  
  // CRUD Aksiyonları
  addGroup: (name: string, icon?: string) => void;
  deleteGroup: (id: string) => void;
  addNote: (groupId: string, title: string) => void;
  updateNote: (id: string, content: string, title?: string) => void;
  deleteNote: (id: string) => void;
  addTodo: (groupId: string, text: string) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  setActiveGroup: (groupId: string | null) => void;
  setActiveItem: (itemId: string | null) => void;
}
5. Dağıtım ve Yayın Akışı
Windows & macOS: notistan.io web sitesi üzerinden doğrudan indirilebilir masaüstü paketleri (.exe / .dmg), Tauri ile derlenir.

Android: Google Play Store üzerinden yayınlanmak üzere Capacitor ile paketlenir (.aab / .apk).

iOS: Şimdilik kapsam dışıdır ancak altyapı gelecekteki olası bir Capacitor iOS eklemesine tamamen uygundur.

## 6. Bulut Ekosistemi (v0.3+)

Notistan, "Offline-First" ilkesini koruyarak isteğe bağlı bir Supabase bulut katmanı üzerine inşa edildi. Supabase ortam değişkenleri (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) tanımlı değilse tüm bulut özellikleri sessizce devre dışı kalır (`isSupabaseConfigured`, `src/lib/supabase.ts`); uygulama tamamen localStorage üzerinden çalışmaya devam eder.

### 6.1 Kimlik Doğrulama (v0.4)
* **`src/store/useAuthStore.ts`** — oturum (`session`), senkron durumu (`syncStatus: offline|syncing|synced|error`) ve `signInWithPassword` / `signUpWithPassword` / `signOut` / `deleteAccount` aksiyonlarını tutan Zustand store'u. Magic Link akışı v0.4'te kaldırıldı; giriş/kayıt tamamen e-posta + şifre üzerinden yürür (Supabase Auth `signInWithPassword` / `signUp`).
* **`src/components/layout/AuthScreen.tsx`** — Sidebar'daki "Bulut Senkronizasyonu" butonuna tıklandığında (oturum yokken) açılan tam sayfa giriş/kayıt ekranı. `useUIStore.authScreenOpen` ile kontrol edilir; `App.tsx` içinde diğer katmanların üzerinde `fixed inset-0` olarak render edilir. Kayıt sekmesinde e-posta, şifre ve şifre tekrar alanları client-side doğrulanır (min. 6 karakter, şifre eşleşmesi); backend hatası da forma aynen yansıtılır.
* Oturum varken Sidebar'daki aynı buton, hesap bilgisi + senkron durumu + "Çıkış Yap" gösteren küçük bir `Dialog` (`CloudSyncDialog.tsx`) açar.

### 6.2 Ayarlar ve Hesap Silme (v0.4)
* Tema anahtarı (`ThemeToggle`) artık Sidebar'da değil, `SettingsDialog.tsx` içinde — Sidebar sadece "Ayarlar" girişini gösterir.
* Oturum açıkken Ayarlar'da kırmızı bir "Hesabımı Sil" butonu belirir. `window.confirm` onayının ardından `useAuthStore.deleteAccount()` çağrılır → bu da `supabase.rpc('delete_user')` çalıştırır ve ardından `signOut()` yapar.
* **`delete_user` Postgres fonksiyonu** (`supabase/schema_v0.4.sql`) `security definer` ile çalışır; yalnızca `auth.uid()` ile eşleşen satırları (`user_data`, `shared_notes` sahipliği) ve son olarak `auth.users` kaydını siler — yani her kullanıcı sadece kendi hesabını silebilir.

### 6.3 Veri Senkronizasyonu (Groups/Notes/Todos, v0.3)
* **`src/lib/sync.ts`** — `user_data` tablosunda `{user_id, data: jsonb, updated_at}` şeklinde tek satırlık bir "anlık görüntü" (snapshot) tutulur. Oturum açıldığında `syncWithCloud` çalışır: localStorage'da tutulan son görülen `updated_at` (`notistan-last-sync-version`) buluttaki değerden eskiyse bulut verisi lokale çekilir (pull); değilse lokal veri buluta yazılır (push). Bu karşılaştırma offline-first davranışını bozmadan "en güncel taraf kazanır" mantığını sağlar.
* **`useAuthStore`** oturum açıkken `useStore.subscribe()` ile her state değişikliğini izler, 1.5 sn debounce ile `pushToCloud` çağırır ve `syncStatus`'u günceller.
* Bu katman `useStore.ts`'in kendi persist/localStorage davranışına dokunmaz; salt üstüne eklenen (additive) bir senkron katmanıdır.

### 6.4 Görsel Yükleme (Storage, v0.3)
* **`src/lib/image-upload.ts`** — `browser-image-compression` ile sıkıştırma (maks 1920px / 1MB), ardından Supabase Storage `notistan-assets` bucket'ına `${userId}/${uuid}.${ext}` yoluna yükleme ve public URL döndürme. Bu yol şeması, storage RLS politikalarındaki `(storage.foldername(name))[1] = auth.uid()` kontrolüyle birebir eşleşir.
* Kullanım noktaları: Not editöründe "Görsel Ekle" (içerik HTML'ine `<img>` enjekte eder) ve Kanban kartlarında "Kapak Fotoğrafı" (`Todo.coverImage`, sadece URL string'i saklanır).

### 6.5 Gerçek Zamanlı Ortak Notlar (Shared Notes, v0.4 → v0.4.1)
Bu modül, ana `useStore`'un offline-first/localStorage mimarisinden bilinçli olarak ayrı tutulur — tamamen buluta bağlı, oturum gerektiren bir özelliktir. v0.4.1 ile hem metin içeriği hem de bir Kanban görev listesi taşır ve senkronizasyon mimarisi broadcast'ten `postgres_changes`'e geçirilmiştir.

* **Veri modeli** (`public.shared_notes`, `schema_v0.4.sql` + `schema_v0.4.1.sql`): `id, title, content, owner_id, collaborators (text[], maks 5), todos (jsonb, Todo[] şekli), created_at, updated_at`. RLS: satırı sadece `owner_id = auth.uid()` olan kullanıcı ya da `auth.jwt() ->> 'email'` değeri `collaborators` dizisinde geçen kullanıcılar görüp güncelleyebilir; silme yalnızca sahibe aittir. Tablo ayrıca `supabase_realtime` publication'ına eklenir — bu olmadan `postgres_changes` eventleri hiç tetiklenmez.
* **Todo/Kanban bileşenlerinin yeniden kullanımı**: `KanbanBoard`, `KanbanColumn`, `TodoDetailSheet`, `TodoModule` artık `useStore`'a doğrudan bağlı değil — `todos: Todo[]` ve `actions: TodoActions` (bkz. `src/types/index.ts`) prop'ları üzerinden çalışan, veri kaynağından bağımsız (data-source-agnostic) bileşenlerdir. `MainPanel.tsx` bunları `useStore`'a, `SharedNotesView.tsx` ise `useSharedNotesStore`'a bağlayan birer ince adapter'dır. Bu sayede yerel görev panosu ile Ortak Notlar'ın Görevler sekmesi birebir aynı bileşenleri kullanır.
* **`src/lib/shared-notes.ts`** — CRUD fonksiyonları (`listSharedNotes`, `createSharedNote`, `persistSharedNoteContent`, `persistSharedNoteTodos`, `renameSharedNote`, `setCollaborators`, `deleteSharedNote`); DB satırını (`snake_case`) `SharedNote` tipine (`camelCase`) çeviren `mapSharedNoteRow` hem CRUD sonuçları hem realtime payload'ları için ortak kullanılır.
* **`src/store/useSharedNotesStore.ts`** — non-persisted Zustand store. Bir not seçildiğinde (`selectNote`) `supabase.channel('shared_note_db:<id>')` üzerinden o satıra filtrelenmiş `postgres_changes` (UPDATE + DELETE) event'lerine abone olur — broadcast'in aksine bu abonelik DB'nin kendisi tarafından tetiklenir, aynı kullanıcının başka sekmeleri dahil **tüm** bağlı istemcilere ulaşır ve mesaj kaybına karşı dayanıklıdır.
  1. Yerel bir düzenleme (`updateActiveContent` / todo aksiyonları) state'i anında günceller (optimistic) ve `contentDirty`/`todosDirty` bayrağını `true` yapar.
  2. 600ms (içerik) / 500ms (görevler) debounce sonunda ilgili sütun Supabase'e yazılır; yazım başarılı olunca dirty bayrağı temizlenir.
  3. `postgres_changes` ile gelen bir güncelleme, yalnızca ilgili alan **dirty değilken** uygulanır — kullanıcı aktif olarak yazarken gelen bir echo veya başka bir düzenleme, o an sürmekte olan yerel değişikliği ezmez. Bu, önceki broadcast mimarisinde gözlemlenen "veri ezilmesi" sorununun kök nedenini ortadan kaldırır.
  4. `SharedNotesView.tsx`, `useSharedNotesStore.subscribe()` ile içerik değişikliklerini senkron olarak (React render'ından önce) yakalar; değişiklik yerel `onChange`'ten değil uzaktan geliyorsa ve `<textarea>` o an odaktaysa, ortak-önek (common prefix) hesabıyla imleç konumunu korumaya çalışır — aksi halde tarayıcı imleci metnin sonuna sıçratırdı.
* **Davet mekanizması**: Sadece not sahibi (`isOwner`) e-posta girerek `collaborators` dizisine ekleme/çıkarma yapabilir; istemci tarafında 5 kişi sınırı UI'da da uygulanır, veritabanında ise `shared_notes_max_collaborators` CHECK constraint'i ile zorunlu kılınır.
* **UI**: `src/components/layout/SharedNotesView.tsx` — Sidebar'daki "Ortak Notlar" girişiyle açılan, gruplardan bağımsız bir bölüm (`useUIStore.activeSection: 'groups' | 'shared-notes'`). Sol tarafta not listesi; sağda ana çalışma alanıyla (`MainPanel`) aynı görsel dilde bir "Notlar/Görevler" sekme geçişi, katılımcı rozetleri/davet alanı ve içerik alanı (Textarea ya da `TodoModule`). Görevler sekmesi v0.5'ten itibaren doğrudan Kanban'dır (bkz. [7.1](#71-görevler-sadece-kanban-board)).
* **Not**: `collaborators` e-posta bazlı eşleştiği için kullanıcı hesabı silinip aynı e-postayla tekrar kayıt olunursa eski davetleri devralır — küçük ölçekli kullanım için kabul edilebilir bir basitleştirme.

### 6.6 SQL Betikleri
* `supabase/schema.sql` — v0.3: `user_data` tablosu, `notistan-assets` storage bucket'ı ve RLS politikaları.
* `supabase/schema_v0.4.sql` — v0.4: `shared_notes` tablosu + RLS, Realtime broadcast RLS politikaları (artık kullanılmıyor ama zararsız), `delete_user` RPC fonksiyonu.
* `supabase/schema_v0.4.1.sql` — v0.4.1: `shared_notes.todos` (jsonb) kolonu ve tabloyu `supabase_realtime` publication'ına ekleyen `postgres_changes` ön koşulu.
* Üçü de idempotent'tir ve bu sırayla (schema.sql → schema_v0.4.sql → schema_v0.4.1.sql) çalıştırılmalıdır.

## 7. Arayüz Sadeleştirmesi (v0.5)
v0.5, önceki sürümlerde biriken ikincil UI yüzeylerini (tablo görünümü, zengin metin biçimlendirme butonları) kaldırıp uygulamayı tek bir net etkileşim yoluna indirger. Hiçbir veri modeli/SQL değişikliği içermez — salt istemci tarafı bir sadeleştirmedir.

### 7.1 Görevler: Sadece Kanban Board
* `TodoTable.tsx`, `TodoViewToggle.tsx` ve yalnızca onlar tarafından kullanılan `src/components/ui/table.tsx` ile `@tanstack/react-table` bağımlılığı tamamen kaldırıldı.
* `useUIStore`'dan `todoViewMode`/`setTodoViewMode`/`TodoViewMode` silindi. `TodoModule.tsx` artık görünüm seçimi yapmadan doğrudan `KanbanBoard`'u render eder — hem `MainPanel` (yerel görevler) hem `SharedNotesView` (ortak görevler) için geçerli, çünkü ikisi de aynı `TodoModule`'u kullanır.

### 7.2 Editör: Minimal Araç Çubuğu + Sürükle-Bırak Görsel Yükleme
* `EditorToolbar.tsx`'teki tüm biçimlendirme butonları (Geri Al/İleri Al, Kalın, İtalik, Liste, Başlık, Vurgula, Tablo Ekle) kaldırıldı; toolbar'da yalnızca "Görsel Ekle" ikonu kalır. `NoteEditor.tsx` içindeki `document.execCommand` tabanlı `handleCommand` fonksiyonu da bununla birlikte silindi.
* Var olan notlardaki tablolar bozulmasın diye `TableToolbar.tsx` ve `table-utils.ts` bilinçli olarak dokunulmadan bırakıldı — imleç önceden oluşturulmuş bir tablo hücresine girdiğinde bağlamsal (contextual) satır/sütun araç çubuğu hâlâ görünür, sadece yeni tablo *oluşturma* yolu kaldırıldı.
* **`src/components/editor/ImageDropDialog.tsx`** (yeni) — "Görsel Ekle" ikonuna tıklanınca ortada açılan bir shadcn `Dialog`; içinde kesik çizgili (dashed border), tıklanabilir ve `onDrop`/`onDragOver` ile sürükle-bırak destekleyen bir alan barındırır. Dosya seçimi (drag ya da gizli `<input type="file">`) `onFileSelected(file: File)` callback'iyle `NoteEditor.tsx`'e bildirilir; mevcut `browser-image-compression` + Supabase Storage yükleme akışı (`uploadImage`, `src/lib/image-upload.ts`) değişmeden bu callback içinde çalışır ve başarılı yüklemede `<img>` içerik HTML'ine enjekte edilip dialog kapanır.

### 7.3 Ayarlar: Hesap Bilgileri Kartı
* `SettingsDialog.tsx`'e oturum açıkken görünen bir "Hesap Bilgileri" kartı eklendi — `useAuthStore().session.user.email` ve `session.user.created_at` (Supabase Auth'un zaten döndürdüğü alanlar, ekstra bir sorgu gerekmez) `tr-TR` formatlı "Üyelik Tarihi" olarak gösterilir. Tema anahtarı ve "Hesabımı Sil" butonu yerlerinde kalmaya devam eder.

### 7.4 Sidebar Daraltma/Genişletme
* `useUIStore`'a persist edilen `isSidebarCollapsed: boolean` + `toggleSidebarCollapsed()` eklendi (`todoViewMode`'un persist alanındaki yerini aldı).
* `Sidebar.tsx` üst kısmında, uygulama başlığıyla aynı satırda sağ köşede bir toggle butonu bu bayrağı değiştirir (ikon v0.6'da `PanelLeftClose`/`PanelLeftOpen`'a geçti, bkz. [8.1](#81-sidebar-toggle-ikonu-gemini-stili)); daraldığında genişlik `w-64`'ten `w-16`'ya iner, tüm metinler (grup adları, "Ortak Notlar", "Yeni Grup Ekle", versiyon metni, etiket filtreleri bölümü) gizlenir ve yalnızca ortalanmış ikonlar (+ `title` tooltip'i) kalır. Grup satırlarındaki silme butonu da daralmışken gizlenir — silmek için panel genişletilmelidir.
* `CloudSyncDialog` (v0.7'de kaldırıldı, bkz. [9.1](#91-bulut-senkronizasyonu-ayarlara-taşındı)) ve `SettingsDialog` bileşenlerine `iconOnly?: boolean` prop'u eklendi; Sidebar bunu `isSidebarCollapsed` ile besleyerek alt kısımdaki tetikleyici butonları da metinsiz/ikon-only hale getirir. `MainPanel` `flex-1` olduğundan Sidebar daraldıkça otomatik olarak genişler, ayrı bir genişlik hesaplamasına gerek yoktur.

## 8. Ayarlar Konsolidasyonu (v0.6)
v0.6, dağınık ikincil aksiyonları (dışa aktarma, sidebar toggle görseli) tek bir tutarlı yere topluyor ve hesap yönetimine şifre değiştirme ekliyor. Veri modeli/SQL değişikliği yok.

### 8.1 Sidebar Toggle İkonu (Gemini Stili)
* [7.4](#74-sidebar-daraltmagenişletme)'teki daraltma butonunun ikonu `ChevronLeft`/`ChevronRight`'tan `lucide-react`'in `PanelLeftClose` (genişken, tıklanınca daraltır) / `PanelLeftOpen` (daralmışken, tıklanınca genişletir) ikili­sine geçti. Buton konumu değişmedi: genişkenken başlığın ("Notistan") sağında, aynı üst satırda; daralmışken tek başına ortalanmış halde kalır.

### 8.2 "Dışa Aktar" → Ayarlar'a Taşındı
* `MainPanel.tsx` header'ındaki bağımsız "Dışa Aktar" butonu tamamen kaldırıldı; `ExportDialog.tsx` bileşeni (kendi tetikleyici butonu + JSON/Markdown dialog'u ile birlikte, değiştirilmeden) artık `SettingsDialog.tsx` içinde "Veri" başlıklı bir bölüm olarak render edilir. Bu bölüm oturum durumundan bağımsız her zaman görünür — dışa aktarma tamamen yerel (`useStore`) veriye dayanır, buluta ihtiyaç duymaz.
* Not: Bu, bir `Dialog` içinden başka bir `Dialog` açan (nested) bir kurulumdur; her ikisi de kendi `open` state'ini bağımsız yönetir, bu yüzden sorunsuz üst üste açılır.

### 8.3 Şifreyi Değiştir
* **`useAuthStore.ts`** — yeni `updatePassword(newPassword: string)` aksiyonu `supabase.auth.updateUser({ password: newPassword })` çağırır; hata varsa fırlatır.
* **`SettingsDialog.tsx`** — oturum açıkken "Hesap Bilgileri" ile "Tehlikeli Bölge" arasına yeni bir "Şifreyi Değiştir" bölümü eklendi: bir `password` tipi `Input` (min. 6 karakter, client-side doğrulanır) ve "Şifreyi Güncelle" butonu. Başarı/hata durumu satır altında metinle gösterilir, `newPassword` alanı başarıdan sonra temizlenir.
* Not: Bu inline form v0.7'de kaldırıldı; bkz. [9.3](#93-şifreyi-değiştir-diyaloğu-eski-yeni-tekrar).

## 9. İki Sütunlu Ağaç Yapısı (v0.7)
v0.7, üç sütunlu düzeni (Sidebar → Not Listesi → Editör) Notion tarzı iki sütunlu bir düzene indirger, bulut senkronizasyon UI'ını Ayarlar'a taşır ve şifre değiştirme akışını mevcut şifre doğrulaması içerecek şekilde güçlendirir. Veri modeli/SQL değişikliği yok.

### 9.1 Bulut Senkronizasyonu → Ayarlar'a Taşındı
* `Sidebar.tsx`'in alt kısmındaki bağımsız `CloudSyncDialog` tetikleyicisi (buton + durum rozeti) tamamen kaldırıldı; dosya (`CloudSyncDialog.tsx`) silindi. İkon ve durum-metni eşlemesi (`CloudSyncStatusIcon`, `SYNC_STATUS_META`) `src/components/layout/CloudSyncStatus.tsx`'e taşınarak hem eski hem yeni konumdan tekrar kullanılabilir hale getirildi (aslında artık tek tüketicisi `SettingsDialog.tsx`).
* `SettingsDialog.tsx`'e "Görünüm"ün hemen altına, oturum durumundan bağımsız her zaman görünen bir "Bulut Senkronizasyonu" bölümü eklendi: oturum yoksa "Giriş Yap / Kayıt Ol" butonu (tıklanınca Ayarlar kapanır ve `useUIStore().setAuthScreenOpen(true)` ile tam sayfa Auth ekranı açılır); oturum varsa e-posta + senkron durumu rozeti ve "Çıkış Yap" butonu gösterilir.

### 9.2 Sidebar Ağacı: Notlar Gruplara Entegre Edildi
* `NotesSection.tsx`'teki orta "Not Listesi" kolonu tamamen kaldırıldı — bileşen artık yalnızca aktif notu bulup `NoteEditor`'a iletir, kendi listesini render etmez.
* `Sidebar.tsx`'teki her grup satırı artık bir `ChevronRight` daraltma/genişletme okuyla açılıp kapanan bir ağaç düğümü: genişletildiğinde grubun notları (`FileText` ikonlu, son güncellemeye göre sıralı) girintili olarak altında listelenir. Genişleme durumu bileşen içi `expandedGroupIds` (`Set<string>`) state'inde tutulur, persist edilmez.
* Bir gruba tıklamak grubu seçer/genişletir (eski davranış); bir nota tıklamak notu doğrudan sağdaki `MainPanel` editöründe açar (`setActiveGroup` + `setActiveItem`). Grup satırının sağındaki `+` ikonu o grup içinde yeni not oluşturup otomatik seçer — önceden `NotesSection` içindeki "Yeni not" butonunun yerini alır.
* `Sidebar` daraldığında (`isSidebarCollapsed`) ağaç render edilmez, yalnızca grup klasör ikonları görünür — v0.5'teki davranışla tutarlı.
* `MainPanel`'deki Notlar/Görevler sekme geçişi ve Kanban board (Görevler) değişmedi; yalnızca notların *listelenme* yeri değişti.

### 9.3 Şifreyi Değiştir Diyaloğu (Eski + Yeni + Tekrar)
* `SettingsDialog.tsx` içindeki inline "Şifreyi Değiştir" formu kaldırıldı; yerine yalnızca bir "Şifreyi Değiştir" butonu kondu. Tıklanınca ayrı bir `Dialog` açılır: "Eski Şifre", "Yeni Şifre", "Yeni Şifre (Tekrar)" olmak üzere üç `password` input.
* İstemci tarafı doğrulama: eski şifre boş olamaz; yeni şifre en az 6 karakter; yeni şifre ile tekrar alanı eşleşmeli.
* Doğrulama geçtikten sonra önce `supabase.auth.signInWithPassword({ email, password: oldPassword })` ile mevcut şifre teyit edilir (yanlışsa "Mevcut şifre yanlış" hatası gösterilir ve `updateUser` çağrılmaz), ardından `useAuthStore().updatePassword(newPassword)` (`supabase.auth.updateUser`) çağrılır. Başarıda alanlar temizlenir, başarı mesajı gösterilir ve diyalog ~1.2sn sonra otomatik kapanır.

## 10. Şifremi Unuttum, Ortak Not/Editör Birleşimi, Yeni Temalar (v0.8)

### 10.1 Şifremi Unuttum
* `useAuthStore.ts`'e `resetPasswordForEmail(email)` eklendi: `supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })` çağırır (uygulama SPA olduğundan ve ayrı bir route yapısı olmadığından yönlendirme doğrudan kök origin'e yapılır; Supabase recovery access token'ı URL hash'i üzerinden taşır ve `supabase-js` bunu otomatik olarak session'a çevirir).
* `AuthScreen.tsx`'e üçüncü bir sekme (`'forgot'`) eklendi: Giriş sekmesindeki şifre alanının altına "Şifremi Unuttum?" linki kondu, tıklanınca e-posta giriş formuna geçilir ve `resetPasswordForEmail` çağrılır; başarı ekranında "gelen kutunuzu kontrol edin" mesajı gösterilir.
* `useAuthStore.ts`'e `passwordRecoveryActive: boolean` + `clearPasswordRecovery()` eklendi; `initAuth()`'taki `onAuthStateChange` artık `event` parametresini de okuyup `PASSWORD_RECOVERY` geldiğinde bu bayrağı `true` yapıyor (kullanıcı e-postadaki bağlantıya tıklayıp uygulamaya geri döndüğünde tetiklenir).
* Yeni **`ResetPasswordScreen.tsx`** — `passwordRecoveryActive` `true` olduğunda tam sayfa açılan, "Yeni Şifre" + "Yeni Şifre (Tekrar)" alanlı bir ekran; eski şifre istemez (recovery session zaten yetkilendirilmiştir), doğrudan `updatePassword()` çağırır. `App.tsx`'e `<AuthScreen />`'in yanına eklendi. `updatePassword` artık başarıda `passwordRecoveryActive`'i `false`'a çeker.

### 10.2 Ortak Notlar Artık Standart Editörde Açılıyor
* Önceki bağımsız `SharedNotesView.tsx` (kendi 3 sütunlu düzeni, kendi `Textarea` tabanlı düz metin editörü) tamamen kaldırıldı.
* **`NoteEditor.tsx`** artık `useStore`'a doğrudan bağlı değil — data-source-agnostic hale getirildi (bkz. [7.1](#71-görevler-sadece-kanban-board)'de `TodoModule` için uygulanan aynı desen). `note: { id, title, content, tags? } | null` ve `actions: { updateContent(id, content, title), addTag?, removeTag?, debounceMs? }` prop'larını alır. `NotesSection.tsx` bu action'ları `useStore`'dan besler (`updateNote`, `addNoteTag`, `removeNoteTag`), yeni **`SharedNoteEditor.tsx`** ise `useSharedNotesStore`'dan besler.
* Gerçek zamanlı eşitlemeyi bozmamak için iki önemli detay: (1) `SharedNoteEditor` `debounceMs: 0` geçer, böylece her tuş vuruşu neredeyse anında `updateActiveContent`'e ulaşır (ağ isteği zaten `useSharedNotesStore` içinde 600ms debounce'lu); (2) `NoteEditor`'a, not `id`'si değişmeden `content`/`title` prop'u dışarıdan (başka bir katılımcıdan veya bulut senkronundan) değişirse DOM'u güncelleyen ama **yalnızca ilgili alan o an odaklı değilse** çalışan iki yeni `useEffect` eklendi — kullanıcı yazarken gelen bir uzak güncelleme imleci/metni koparmaz, odak kaybolunca (blur) senkronize olur.
* **`Sidebar.tsx`** — statik "Ortak Notlar" butonu, gruplarla birebir aynı ağaç desenini kullanan genişleyen bir bölüme dönüştürüldü: `ChevronRight` ile aç/kapa, altında `useSharedNotesStore().notes` listesi (`FileText` ikonlu), sağda "+" ile yeni ortak not oluşturma (oturum yoksa Auth ekranını açar), sahip olunan notlarda satır-içi sil butonu. Not listesini çekme (`fetchNotes`) ve oturum kapanınca sıfırlama (`reset`) artık Sidebar'ın mount olduğu an tetikleniyor (önceden yalnızca `SharedNotesView` mount olduğunda tetikleniyordu).
* **`SharedNoteEditor.tsx`** (yeni, `MainPanel.tsx` içinde `activeSection === 'shared-notes'` olduğunda render edilir) — üstte "Ortak Not" etiketi + Notlar/Görevler sekme geçişi + kaydediliyor göstergesi + (sahipse) sil butonu; altında katılımcı rozetleri + davet formu (`MAX_COLLABORATORS` sınırı); içerik alanında artık `Textarea` yerine standart `NoteEditor` kullanılıyor (başlık da NoteEditor'ın kendi başlık input'u üzerinden düzenleniyor, ayrı bir header input'u yok — yerel notlarla birebir aynı deneyim). `Görevler` sekmesi eskisi gibi `TodoModule` kullanmaya devam ediyor.

### 10.3 Yeni Temalar: Ocean, Forest, Klasik Not Defteri
* `index.css`'e `.dark`'ın yanına üç yeni tema bloğu eklendi: `.ocean` (soğuk mavi/camgöbeği tonları), `.forest` (yeşil/toprak tonları), `.notepad` (açık sarı/krem "kağıt" tonları) — hepsi `:root`'taki aynı CSS custom property setini (`--background`, `--primary`, `--sidebar-*` vb.) geçersiz kılıyor, yeni bir Tailwind varyantı gerekmiyor.
* `.notepad .note-editor-surface` seçicisiyle, yalnızca Klasik Not Defteri temasında aktif olan `repeating-linear-gradient` tabanlı yatay çizgiler eklendi; `NoteEditor.tsx`'teki başlık+içerik sarmalayıcı `div`'e `note-editor-surface` class'ı eklendi (`background-attachment: local` sayesinde çizgiler içerikle birlikte kayar).
* `ThemeProvider.tsx`'e `themes={['light', 'dark', 'ocean', 'forest', 'notepad']}` eklendi (`next-themes`'in `attribute="class"` moduyla bu değerler doğrudan `<html>` class'ı olarak uygulanır); `enableSystem` hâlâ açık, `system` seçiliyken yalnızca light/dark arasında karar veriliyor (next-themes'in kendi kısıtı).
* `ThemeToggle.tsx`, Karanlık/Aydınlık `Switch`'inden yeni eklenen shadcn `Select` bileşenine geçirildi (`npx shadcn add select` ile kuruldu, `@base-ui/react` içinde zaten mevcut olduğundan `package.json`'a yeni paket eklenmedi); artık kullanılmayan `src/components/ui/switch.tsx` silindi. `SettingsDialog.tsx`'teki kullanım değişmedi (`<ThemeToggle />`).

### 10.4 Bug Fix: Ortak Notlarda Etiket Filtresi Açılmıyordu
* `MainPanel.tsx`'te `activeSection === 'shared-notes'` kontrolü `activeTagFilter` kontrolünden önce geliyordu; bu yüzden Sidebar'daki "Filtreler" bölümünden bir etikete tıklandığında (`setActiveTagFilter`), `activeSection` hâlâ `'shared-notes'` olduğu için `FilteredView` hiç render edilmiyordu. İki kontrolün sırası değiştirildi — artık `activeTagFilter` her zaman önce kontrol ediliyor, filtre kapatılınca (`X` butonu) hangi bölümdeyseniz oraya (gruplar ya da ortak notlar) geri dönülüyor.

## 11. İlk Kararlı Sürüm (v1.0)

v1.0; landing page, uygulama çalışma alanı, mobil deneyim, gelişmiş paylaşımlı klasörler ve Supabase davet/yetki akışlarını tek bir kararlı sürüm altında birleştirir.

### 11.1 Hibrit Web/Uygulama Mimarisi
* React Router yapısında `/` tanıtım ve indirme sayfasını (`LandingPage.tsx`), `/app` ise asıl Notistan çalışma alanını açar.
* Tauri veya Capacitor ortamında kök rota otomatik olarak `/app` adresine yönlendirilir; yerel paketlerde landing page gösterilmez.
* Landing page; Türkçe, İngilizce ve İspanyolca dil seçimi, responsive indirme kartları, özellik alanları, geliştirici paneli ve footer içerir.

### 11.2 Ayarlar, Tema ve Senkronizasyon
* Ayarlar penceresi mobilde güvenli boşluklarla, masaüstünde geniş ve kaydırılabilir bir düzenle çalışır.
* Dil seçenekleri bayrak ve tam adla gösterilir: `🇹🇷 Türkçe`, `🇬🇧 English`, `🇪🇸 Español`.
* Otomatik Eşitleme tercihi `useUIStore` üzerinden kalıcı olarak saklanır. Ayar kapalıyken otomatik bulut gönderimleri durdurulur.
* Tema seçenekleri ve tüm ayar metinleri TR/EN/ES çeviri altyapısıyla uyumludur.

### 11.3 Paylaşımlı Klasörler ve Yetkiler
* Paylaşımlı içerikler klasör/not hiyerarşisindedir; bir klasör birden fazla not ve bu notlara bağlı görevler barındırabilir.
* Davet edilen kullanıcı klasöre doğrudan eklenmez. Daveti kabul ettikten sonra varsayılan olarak `member` rolüyle katılır.
* `manager` rolündeki kullanıcılar davet gönderebilir, üyeleri yönetebilir ve üyelerin rollerini sonradan yükseltebilir.
* Üye çıkarma, klasör silme ve klasörden ayrılma gibi riskli işlemler tarayıcı uyarısı yerine uygulama içi onay pencereleri kullanır.
* Sahip dışındaki üyeler ve yöneticiler paylaşımlı klasörden kendi istekleriyle ayrılabilir. Sahiplik silinmeden bırakılamaz.
* Güncel Supabase yetkileri, davet RPC'leri, Storage politikaları ve paylaşımlı klasör fonksiyonları sıfır kurulum için `supabase/schema_fresh.sql` içinde tutulur. v0.14 kurulumundan v1.0'a geçiş ek bir veritabanı değişikliği gerektirmez.

### 11.4 Arama, Görseller ve Mobil Deneyim
* Not araması kişisel notlar ile paylaşımlı klasörleri birlikte tarar; sonuç seçildiğinde ilgili not ve eşleşen satır doğrudan açılır.
* Not görselleri sıkıştırılarak `notistan-assets` Supabase Storage bucket'ına yüklenir ve editörde imlecin bulunduğu konuma eklenir.
* Sidebar mobilde drawer olarak açılıp kapanır; çalışma alanı not düzenleme için ekran genişliğini tam kullanır.
* Landing page kartları, footer, geliştirici paneli, Ayarlar ve Görevler görünümü küçük ekranlarda tek sütunlu ve dokunmatik alanları en az 44 piksel olacak şekilde düzenlenmiştir.

### 11.5 Sürüm Kaynakları
* Kullanıcıya gösterilen sürüm `src/lib/version.ts` içinde `1.1` olarak tutulur.
* Web paketi `package.json`/`package-lock.json`, Tauri paketi `src-tauri/Cargo.toml`/`tauri.conf.json` ve Android paketi `android/app/build.gradle` içinde `1.1.0` olarak eşitlenmiştir.
* **Android `versionCode`:** `7` (`versionName "1.2.0"`).

## 12. v1.2 — Klasörsüz Notlar, Arşiv, Çöp Kutusu, Editör ve Masaüstü Paketleme

v1.2, günlük not alma sürtünmesini ortadan kaldıran klasör/not yönetimi iyileştirmelerini, çoklu cihaz güvenli senkronizasyonu, editör yeniliklerini, Landing Page indirmelerini ve Tauri masaüstü dağıtım otomasyonunu ekler.

### 12.1 Veri Modeli, Çöp Kutusu ve Güvenli Senkronizasyon
* `Note` modeli `groupId: string | null`, `isPinned?: boolean`, `archivedAt?: number | null` ve `deletedAt?: number | null` alanlarıyla genişletildi; `Group` modeline `icon` ve `color` desteği eklendi (`useStore` persist `version: 2`, geriye dönük tam uyumlu).
* `deleteNote` artık notu 30 günlük Çöp Kutusu'na taşır (`restoreNote`, `permanentlyDeleteNote`, `emptyTrash`, `purgeExpiredTrash`).
* `src/lib/sync.ts`, bulut satırı yerelden yeniyken körü körüne üzerine yazmak yerine `id` + `updatedAt` bazlı öğe düzeyinde birleştirme (merge) yapar.

### 12.2 Sidebar, Editör ve Komut Paleti
* Sidebar üstüne tek tık **Hızlı Not** eklendi; klasörsüz notlar klasörlerin üstünde listelenir.
* Klasörler `@dnd-kit/sortable` ile sürükle-bırak sıralanabilir, yeniden adlandırılabilir ve ikon/renk atanabilir.
* Satır aksiyonları tek `⋯` (`ActionMenu`) altında toplandı; Arşiv ve Çöp Kutusu bölümleri ile 5 saniyelik `UndoToast` eklendi.
* `MainPanel`, hiçbir klasör/not seçili değilken **Son Düzenlenenler** + **Hızlı Not** karşılama ekranı sunar; arşiv/çöp kutusu notlarında üstte geri yükleme şeridi gösterir.
* `NoteEditor`'e seçili metin için `FloatingFormatBar` (Kalın, İtalik, Üstü çizili, Kod, Bağlantı), `- ` / `[] ` oto-liste ve etkileşimli onay kutusu ile alt bilgi çubuğu (kelime sayısı, son düzenleme, bulut senkron durumu) eklendi.
* `CommandPalette` (`Cmd/Ctrl + K`) paylaşımlı notları ve hızlı aksiyonları (*Yeni Hızlı Not*, *Tema Değiştir*) kapsar.

### 12.3 Dağıtım, Keep-Alive ve Açık Kaynak Vitrin
* `LandingPage.tsx` indirme kartları Google Play Store (`com.bektasing.notistan`) ve GitHub Releases (`/releases/latest`) adreslerine bağlandı.
* `.github/workflows/supabase-keepalive.yml` (haftada 2 kez ping) ve `.github/workflows/release-desktop.yml` (`v*` etiketinde macOS `.dmg` + Windows `.exe` otomatik derleme) eklendi.
* Profesyonel `README.md`, `.env.example` ve sıkılaştırılmış `.gitignore` eklendi.
