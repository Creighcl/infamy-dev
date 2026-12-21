# [Infamy.dev](https://www.infamy.dev)

Allows developers to create a scoreboard and send high scores to it via HTTP requests. Developers can link directly to a [hosted scoreboard on Infamy](https://infamy.dev/highscore/web?id=example) or fetch the leaderboard as [XML](https://infamy.dev/highscore/xml?id=example) or [JSON](https://infamy.dev/highscore/json?id=example) to display in their own projects.

No attribution required.

## Examples
Used in a Ludum Dare game jam entry: [Bjorn to Dance](https://infamy.dev/highscore/web?id=bjorn-to-dance)

## Stack
- **Data Storage**: Firebase Realtime Database (locked down to Admin SDK)
- **HTTP Endpoints**: Cloud Functions for Firebase (2nd gen, Node.js 24, TypeScript, running as least-privilege SA `infamy-fn-v2-runtime@`)
- **Hosting**: Firebase Hosting
- **Front End**: Vite + React 19 + TypeScript

## Local Development

Requires **Node.js 24** (`nvm use`) and **Java 21+** (for the Firebase Realtime Database emulator).

```bash
# Install dependencies
npm install
npm --prefix functions install

# Run lint, tests, and builds
npm run lint && npm test && npm run build
npm --prefix functions run lint && npm --prefix functions test && npm --prefix functions run build

# Start Firebase Emulators (Hosting + Functions + Realtime Database)
npm run emulators

# Or run Vite with HMR (proxies /highscore/* to the local Functions emulator)
npm run dev
```

## Deploying

```bash
npx -y firebase-tools@latest deploy
```

> Note: Cloud Functions 2nd gen requires the Firebase Blaze plan.

## Future Improvements
Roadmap ideas live in [FUTURE.md](FUTURE.md).
