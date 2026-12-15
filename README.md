<div align="center">
  <img src="public/notistan-logo.png" alt="Notistan Logo" width="84" />
  <h1>Notistan</h1>
  <p><strong>A minimalist, offline-first personal workspace for notes, Kanban tasks, and real-time shared folders.</strong></p>

  <p>
    <a href="https://notistan.me">Web App</a> ·
    <a href="https://play.google.com/store/apps/details?id=com.bektasing.notistan&hl=tr">Google Play</a> ·
    <a href="https://github.com/bektasing/notistan/releases/latest">Desktop Releases (.dmg / .exe)</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Tauri-2-ffc131?logo=tauri&logoColor=black" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Capacitor-8-119eff?logo=capacitor&logoColor=white" alt="Capacitor" />
    <img src="https://img.shields.io/badge/Supabase-Optional_Cloud-3ecf8e?logo=supabase&logoColor=white" alt="Supabase" />
  </p>
</div>

---

## Why Notistan?

Notistan is built to stay out of your way. No heavy databases, no slash-command clutter — just fast note-taking, clean folder organization, a built-in Kanban board, and optional cloud sync across **Web**, **Android**, **macOS**, and **Windows** from a single codebase.

## Features

- **Quick Notes & Folder Organization**
  - Create folderless **Quick Notes** in one click or organize notes inside custom folders.
  - Drag-and-drop folder reordering, folder renaming, custom icons & pastel color accents.
  - Pin important notes, move notes across folders, and filter by tags.
- **Archive & 30-Day Trash**
  - Archive completed notes to keep your workspace clean.
  - Soft-delete notes to Trash with one-click Undo toast, restore, or permanent delete (expired items auto-purge after 30 days).
- **Focused Writing Experience**
  - Distraction-free editor with a **floating selection toolbar** (Bold, Italic, Strikethrough, Inline Code, Link).
  - Auto-formatting for bullet lists (`- `) and interactive checklists (`[] `).
  - Voice dictation (Web Speech API & native Android Speech Recognition), drag-and-drop compressed image uploads, and clipboard boxes for long pastes.
  - Live word count, last-edited timestamp, and subtle cloud sync indicator.
- **Kanban Task Board**
  - Per-folder Kanban board (`To Do`, `In Progress`, `Done`) with drag-and-drop cards, subtasks, details, and cover images.
- **Real-Time Shared Folders**
  - Invite collaborators by email with role-based permissions (`owner`, `manager`, `member`) and real-time Supabase synchronization.
- **Offline-First & Safe Multi-Device Sync**
  - Works 100% locally via `localStorage` without an account.
  - Optional Supabase cloud sync uses item-level `id` + `updatedAt` merging to protect offline edits across devices.
- **Themes & Localization**
  - 5 curated themes: **Light**, **Dark**, **Ocean**, **Forest**, and **Classic Notepad** (lined paper).
  - Full **Turkish**, **English**, and **Spanish** localization.
  - Global full-text search & `Cmd/Ctrl + K` Command Palette.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8 |
| Styling & UI | Tailwind CSS 4, shadcn/ui, Lucide React |
| State & Persistence | Zustand (`persist` + `localStorage`) |
| Drag & Drop | `@dnd-kit/core`, `@dnd-kit/sortable` |
| Cloud & Realtime (Optional) | Supabase Auth, Postgres, Realtime, Storage |
| Desktop Packaging | Tauri 2 (macOS `.dmg`, Windows `.exe`) |
| Mobile Packaging | Capacitor 8 (Android / Google Play) |

## Getting Started

### 1. Local Development

```bash
git clone https://github.com/bektasing/notistan.git
cd notistan
npm install
npm run dev
```

Notistan runs in full **offline-first** mode out of the box without any environment variables.

### 2. Optional Supabase Setup (Cloud Sync & Shared Folders)

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project.
3. Run [`supabase/schema_fresh.sql`](supabase/schema_fresh.sql) in your Supabase SQL Editor to set up tables, RLS policies, RPC functions, and the `notistan-assets` storage bucket.

### 3. Production & Platform Builds

```bash
# Web (PWA)
npm run build

# Desktop (Tauri - requires Rust toolchain)
npm run tauri build

# Android (Capacitor)
npm run build && npx cap sync android
```

## Project Structure

```text
notistan/
├── src/
│   ├── components/
│   │   ├── editor/        # Rich note editor, floating toolbar, image drop, tags
│   │   ├── layout/        # Sidebar, MainPanel, CommandPalette, Search, Settings
│   │   ├── todo/          # Kanban board, columns, cards, detail sheet
│   │   └── ui/            # Reusable shadcn/ui primitives
│   ├── lib/               # Sync engine, i18n (TR/EN/ES), export, speech, supabase
│   ├── pages/             # Landing page
│   ├── store/             # Zustand stores (local data, UI state, auth, shared notes)
│   └── types/             # TypeScript domain models
├── supabase/              # Idempotent Postgres schemas & RLS policies
├── src-tauri/             # Tauri 2 desktop wrapper (macOS & Windows)
└── android/               # Capacitor Android project
```

## Releases

Desktop builds (`.dmg` and `.exe`) are automatically compiled via GitHub Actions on every version tag (`v*`) and published to [GitHub Releases](https://github.com/bektasing/notistan/releases/latest).
