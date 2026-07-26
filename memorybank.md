# Notistan - Memory Bank (Proje Hafızası)

## 1. Proje Vizyonu ve Temel Hedefler
* **Proje Adı:** Notistan
* **Konsept:** Notion'ın karmaşık veritabanı ve blok yapılarından arındırılmış; geleneksel klasörleme, hızlı not alma ve görev (todo) takibini birleştiren şık, minimalist bir kişisel arşiv ve üretkenlik uygulaması.
* **Tasarım Dili:** Tailwind CSS + shadcn/ui estetiği. Asla slash (/) komutları olmayacak; klasik, sezgisel bir arayüz ve sabit araç çubuğu kullanılacak.
* **Çoklu Platform Stratejisi:** Tek bir kod tabanı (single codebase) üzerinden hem masaüstüne (Windows/Mac) hem de mobil platformlara (Android) çıktı verilecek.

## 2. Teknoloji Yığını (Tech Stack)
* **Frontend Çekirdeği:** React 18, Vite, TypeScript
* **Stil ve Arayüz:** Tailwind CSS, shadcn/ui bileşenleri, Lucide React (Minimalist ikon kiti)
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


