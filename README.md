# Arknights Squad Builder

A web app for building, saving, and sharing Arknights operator squads. Users can create an account to save squad compositions, filter operators by class/rarity/ownership, and generate shareable challenge links for specific squad/stage combos.

**Stack:** MongoDB · Express · React · Vite · Node.js · TypeScript

## Prerequisites

- Node.js 18+
- MongoDB installed locally (`mongod` on your PATH)

## First-time setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set:
- `MONGO_URI` — MongoDB connection string (default: `mongodb://localhost:27017/arknights-squad-builder`)
- `JWT_SECRET` — any long random string

### 3. Start MongoDB

**Linux / WSL2** — `systemctl` often fails in WSL2; use this instead:

```bash
npm run mongo:start
```

This forks a `mongod` process using `/tmp/mongodb-data` as the data directory. Data persists until the next reboot. Re-run after each reboot.

### 4. Start the dev server

```bash
npm run dev
```

Wait until you see both:
```
Connected to MongoDB
Server running on port 5000
```

### 5. Seed the database

The seed scripts write straight to the database in `MONGO_URI`, so the server doesn't need to be running:

```bash
npm run seed
```

This fetches ~420 operators, ~2114 stages and ~45 factions from the HellaAPI and upserts them into MongoDB. Only needs to be run once (or again to pick up new game content).

---

## Daily development

```bash
npm run mongo:start   # if MongoDB isn't running (after a reboot)
npm run dev           # starts client (port 3000) and server (port 5000) concurrently
```

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start client + server with hot reload |
| `npm run build` | Production build (client then server) |
| `npm start` | Run the built server |
| `npm run mongo:start` | Start a local mongod process (WSL2-friendly) |
| `npm run seed` | Seed operators, stages and factions from HellaAPI into `MONGO_URI` |
| `npm run seed:operators` | Seed operators only |
| `npm run seed:stages` | Seed stages only |
| `npm run seed:factions` | Seed faction names only |
