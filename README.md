# SUSPECT ZERO

**One Phone. Secret Identities. One Winner.**

**SUSPECT ZERO** is an offline-first, single-device multiplayer secret-role party game built with Next.js (App Router), TypeScript, Tailwind CSS, Framer Motion, and a custom Progressive Web App (PWA) Service Worker. Designed with a dark tactical **Police Blue & Siren Red** interface, friends pass one phone around to discover their secret roles, interrogate the room, and catch the Thief—with zero backend, zero login, and full offline playability.

---

## Core Features

- **Single-Device Pass-The-Phone Gameplay**: Built for 3 or more players sharing one mobile device (or desktop).
- **100% Offline Playable (PWA)**: Installable on Android, iOS ("Add to Home Screen"), and desktop. All pages, static chunks, self-hosted fonts (`Cinzel` and `Plus Jakarta Sans`), and icons are precached via `public/sw.js` and `public/precache-manifest.json`.
- **Zero Backend / Local Persistence**: Tournament progress, player rosters, round results, cumulative scores, settings, and completed tournament history are automatically saved in `localStorage`.
- **Customizable Rounds (`1–30`)**: Choose quick presets (`5`, `10`, `15`, `20` rounds) or fine-tune any length from `1` to `30` rounds (default `10`).
- **Strict Role Reveal Privacy**:
  - Ephemeral single-player reveal state—never persisted to URLs, notifications, or storage.
  - Clears immediately on `"HIDE & PASS PHONE"`, page refresh, or browser back navigation.
  - Roles stay hidden until the Police submits an accusation.
- **Tactical Audio & Motion**: Web Audio API synthesized sound effects (button taps, role reveals, handovers, verdict chimes, winner fanfare) with in-app Sound & Animation toggles and `prefers-reduced-motion` support.

---

## Roles & Scoring System

| Role | Default Points | Availability |
|---|---:|---|
| **King** | 2,000 | Optional (max 1) |
| **Queen** | 1,000 | Optional (max 1) |
| **Minister** | 750 | Optional (max 1) |
| **Soldier** | 500 | Optional (1 by default; multiple allowed for 7+ players) |
| **Police** | 100 | Always required (exactly 1) |
| **Thief** | 0 | Always required (exactly 1) |

### Accusation Rules

- **Correct Accusation** (Police identifies the actual Thief):
  - **Police** earns **100** points; **Thief** earns **0** points.
  - All other roles earn their full points.
- **Wrong Accusation** (Police accuses someone else):
  - **Police** earns **0** points; **Thief** steals **100** points.
  - All other players—including the wrongly accused player—retain their original role points.

---

## Game Flow

1. **Assemble The Squad** (`/game/setup`): Add 3+ players (no empty or duplicate names), rename inline, remove, or reorder seats.
2. **Unit Roles & Rounds** (`/game/roles`): Select custom round count (`1–30`) and toggle optional roles so the total selected roles match the player count.
3. **Secret Role Reveal** (`/game/reveal`): Each player privately taps **REVEAL MY ROLE**, views their assignment, and taps **HIDE & PASS PHONE** until all identities are locked.
4. **Police Investigation** (`/game/investigation`): Only the Police holds the phone, selects one suspect from the blind lineup, and confirms the accusation.
5. **Round Results & Leaderboard** (`/game/results`, `/game/leaderboard`): Animated Thief reveal, round-by-round point breakdown, and live ranked standings.
6. **Next Round or Final Results** (`/game/final`): Roles are freshly shuffled every round. After the final round, view the **SUSPECT ZERO CHAMPION** (including tie support), round-by-round history, role statistics, or start a **Play Again** rematch.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Audio**: Web Audio API synthesis (`lib/sound-manager.ts`)
- **Storage**: `localStorage` with `useSyncExternalStore` reactivity (`lib/storage.ts`, `lib/use-client.ts`)
- **Offline PWA**: Custom Service Worker (`public/sw.js`), Web Manifest (`app/manifest.ts`), build-time precache manifest (`scripts/generate-sw-assets.mjs`), and PNG/SVG icon generator (`scripts/generate-icons.mjs`)

---

## Project Structure

```text
app/
  page.tsx                  # Home screen
  manifest.ts               # Web App Manifest
  layout.tsx                # Root layout, self-hosted fonts & GameProvider
  globals.css               # Police Blue & Siren Red tactical theme
  game/
    setup/page.tsx          # Player setup
    roles/page.tsx          # Role & round configuration
    reveal/page.tsx         # Pass-the-phone secret role reveal
    investigation/page.tsx  # Police accusation screen
    results/page.tsx        # Round verdict & score breakdown
    leaderboard/page.tsx    # Live cumulative standings
    final/page.tsx          # Final champion, round history & role stats
  history/page.tsx          # Past completed tournaments archive
  how-to-play/page.tsx      # Field manual & role point reference
  settings/page.tsx         # Sound, animation & local data controls
  offline/page.tsx          # Offline fallback route
components/                 # Modular UI & game flow components
lib/                        # Game engine, role/score/tournament managers, storage, audio
public/
  sw.js                     # Offline-first Service Worker
  precache-manifest.json    # Auto-generated list of static assets & routes
  icons/                    # Generated PNG & SVG app icons
scripts/
  generate-icons.mjs        # Generates Police Shield PNG & SVG icons
  generate-sw-assets.mjs    # Scans .next/static & routes after build
tests/
  engine.test.ts            # Unit & integration tests for the game engine
types/
  game.ts                   # Shared TypeScript interfaces
```

---

## Getting Started

### Prerequisites

- Node.js 20+ (tested on Node.js v24)
- npm

### Installation & Production Run (Recommended for Offline PWA)

```bash
npm install
npm run build
npm run start
```

Open **http://localhost:3000** in your browser.

> **Note**: Service Worker precaching and offline Airplane Mode support work on the production build (`npm run build && npm run start`) over `http://localhost` or HTTPS.

### Development Mode

```bash
npm run dev
```

### Linting, Type-Checking & Tests

```bash
# ESLint
npm run lint

# TypeScript check
npx tsc --noEmit --incremental false

# Game engine unit & integration tests
npx tsc -p tests/tsconfig.json --outDir .test-dist
node --test .test-dist/tests/engine.test.js
```

### Regenerating PWA Icons

```bash
node scripts/generate-icons.mjs
```
