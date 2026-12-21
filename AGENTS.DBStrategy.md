# Agent Review Primer: Infamy.dev Architecture & Database Rules Strategy

## 1. Purpose
**Infamy.dev** is a zero-friction HTTP leaderboard service built for game jams and indie games. Game clients submit and manage scores using plain HTTP requests (`/highscore/add`, `/highscore/remove`, `/highscore/reset`) and read leaderboards via JSON (`/highscore/json`), XML (`/highscore/xml`), or the hosted web view (`/highscore/web?id=<key>`).

## 2. Request & Data Flow

```text
Game Clients / Browser SPA (Vite + React 19, no Firebase Client SDK)
        │  HTTP (GET / POST) to /highscore/*
        ▼
Firebase Hosting (rewrites in firebase.json)
        │
        ▼
Cloud Functions v2 (Node 24, us-central1, functions/src/index.ts)
        │  firebase-admin SDK (bypasses RTDB client rules)
        ▼
Firebase Realtime Database
  /boards/{boardId}
    ├── created?: number
    └── scores/{playerName}: number
```

## 3. Why `database.rules.json` Is Locked Down (`".read": false, ".write": false`)
- **This is intentional and does NOT break the app.**
- Neither the web frontend (`src/pages/LeaderboardViewPage.tsx`) nor game clients connect to Firebase Realtime Database directly. All reads and writes go through Cloud Functions using `firebase-admin`, which runs with server credentials and bypasses RTDB client security rules.
- **What it prevents:** Previously, `.read: true` at the database root allowed anyone to query `/boards.json` directly and enumerate every board key (including unguessable UUID keys) in the database. Keeping root `.read` and `.write` set to `false` eliminates database-level enumeration and unauthorized direct client writes.

## 4. Runtime Identity & GCP Posture
- **Least-privilege Functions v2 runtime SA**: All 7 Cloud Functions run as `infamy-fn-v2-runtime@` (`infamy-fn-v2-runtime@infamy-dev.iam.gserviceaccount.com`), configured via `setGlobalOptions` in `functions/src/index.ts`.
  - Granted only `roles/firebasedatabase.admin` (RTDB Admin SDK access) and `roles/eventarc.eventReceiver` (for `pruneScoreboardOnCreate`).
  - Do **not** remove `serviceAccount` from `setGlobalOptions` or fall back to the default Compute Engine service account.
- **Minimal GCP footprint**: Keep unused APIs disabled and avoid re-introducing legacy 1st Gen buckets (`gcf-sources-*`, GCR `us.artifacts.*`).

## 5. Security Boundaries & Review Guardrails
- **Do not re-open root `.read: true` or `.write: true`** in `database.rules.json`.
- **If adding direct client-side RTDB features later** (e.g., live real-time listeners on `/highscore/web` or Firebase Auth board ownership from `FUTURE.md`):
  - Keep root `.read: false` and `.write: false`.
  - Scope any client read/write rules strictly under `/boards/$boardId/...` (never `/boards`), and add `".indexOn": ".value"` on `/boards/$boardId/scores` if querying sorted slices directly.
- **Current HTTP API trust model:** Because the API is intentionally unauthenticated for game-jam simplicity, **knowledge of a board `id` currently authorizes reads and writes** via `/highscore/{add,remove,reset}`. Input validation, RTDB key-character filtering, atomic score transactions, and XML escaping are enforced in `functions/src/scoring.ts` and `functions/src/index.ts`.
- **Backward-compatibility invariants:**
  - Keep all `/highscore/{web,json,xml,add,remove,reset}` routes and Hosting rewrites in `firebase.json` intact.
  - Keep frontend fetches relative (`/highscore/json?id=...`), never hardcoded to Cloud Functions/Cloud Run hostnames.
  - Preserve dense ranking (`1, 2, 2, 3`) and top-100 pruning (`pruneScoreboardOnCreate`) unless explicitly configured per-board in a future feature.
