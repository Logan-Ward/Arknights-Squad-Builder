# Arknights Squad Builder

A web app for planning Arknights squads and challenging other players to beat a stage under your rules.

Everything works without an account. Squads, challenges and solutions are saved in your browser and shared as links that contain everything the recipient needs. An account adds one thing: access to your saved items on other devices.

**Built with:** TypeScript · React · Vite · Express · MongoDB

## Features

- **Squad builder:** pick up to 12 operators, filter them by name, class, rarity, faction or artist, and choose a stage to see its map and Sanity cost.
- **Challenges:** set the rules for a squad. Limit the whole team by size, total stars, rarity, faction or artist, and limit single slots by class, branch or rarity, or pin an exact operator. Rules that no operator can meet are flagged as you go.
- **Solutions:** open a challenge link and fill its slots. The picker offers only operators the rules allow. Save the result and share it as its own link.
- **Accounts (optional):** upload items one at a time to reach them from other devices. Passwords can be reset by email.
- **Phone layouts:** compact layouts for narrow screens, with touch-sized controls.

## Run it locally

You need **Node.js 24** and **MongoDB**, with `mongod` on your `PATH`.

```bash
git clone https://github.com/Logan-Ward/Arknights-Squad-Builder.git
cd Arknights-Squad-Builder
npm install
cp .env.example .env     # the defaults work locally; set your own JWT_SECRET
npm run mongo:start      # skip if MongoDB is already running
npm run seed             # loads game data; needs an internet connection
npm run dev
```

Open <http://localhost:3000>. The API runs on port 5000, and Vite forwards `/api` requests to it.

`npm run mongo:start` keeps its data in `/tmp/mongodb-data`, which may be cleared when your computer restarts. If so, start it and seed again.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the client and server with hot reload |
| `npm run build` | Type-checks and builds the client, then the server |
| `npm start` | Runs the built server |
| `npm run mongo:start` | Starts a local MongoDB in the background |
| `npm run seed` | Loads or updates operators, stages and factions |
| `npm run seed:operators`, `seed:stages`, `seed:factions` | Loads or updates one of them |
| `npx tsc -p server/tsconfig.json --noEmit` | Type-checks the server |
| `npx tsc -p client/tsconfig.json --noEmit` | Type-checks the client |
| `npm run lint` | Checks both packages with ESLint |
| `npm run format` / `format:check` | Formats the code with Prettier, or only checks it |

There are no automated tests yet. Each commit runs ESLint and Prettier on the files it changes (set up by `npm install`), and CI runs the type checks, lint, format check and build on every pull request.

### Test data

In development, <http://localhost:3000/dev/seed> fills your browser with sample squads, challenges and solutions. It can also create test accounts if `ENABLE_DEV_ROUTES=true` is set in `.env`; see [DEV_USERS.md](DEV_USERS.md). Never set that in production, because it also enables an endpoint that deletes every account.

## Configuration

Settings are read from `.env` in the project root. The server won't start if a required one is missing.

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | Always | MongoDB connection string |
| `JWT_SECRET` | Always | Signs login sessions. In production, at least 32 characters and not the example value |
| `PORT` | No | API port, 5000 by default |
| `NODE_ENV` | Production | `production` makes the server also serve the built client |
| `APP_URL` | Production | The site's public address, used in password reset links |
| `RESEND_API_KEY` | Production | Sends email through [Resend](https://resend.com). Without it, emails are printed to the server console |
| `MAIL_FROM` | Production | Sender address, on a domain verified in Resend |
| `ENABLE_DEV_ROUTES` | No | Enables test-account endpoints. Refused in production |

## How it works

```
client/   React app: pages, components, browser storage and share links
server/   Express API, MongoDB models and seed scripts
```

**Browser first.** Squads, challenges and solutions are created and edited in the browser's local storage, and the server is never asked for someone else's. It serves game data, handles accounts, and stores each account's private copies of what it uploads.

**Links carry the content.** A squad link lists its operators in the address, and a challenge link contains the whole challenge. There is no public record for anyone to edit or delete. The cost is that a link is a snapshot: later edits don't reach people who already have it.

**Syncing is per item.** Each item has its own upload button, which replaces the account's copy. Items from your account are added when you log in, and replace a local copy only if they are newer, so loading them never undoes a more recent edit.

**Game data is copied, not fetched live.** The seed scripts copy data from [HellaAPI](https://github.com/HellaOrg/HellaAPI) into MongoDB, so the site doesn't depend on it while running. Run `npm run seed` again to pick up new game content.

### API

| Route | Access | Purpose |
|---|---|---|
| `/api/operators`, `/api/stages`, `/api/factions` | Public, read-only | Game data |
| `/api/squads/my`, `/api/challenges/my`, `/api/solutions/my` | Account | Lists that account's copies |
| `/api/{squads,challenges,solutions}/my/by-client/:clientId` | Account | Uploads (`PUT`) or deletes (`DELETE`) one copy |
| `/api/auth/*` | Public, rate limited | Register, log in, recover an account and reset a password |
| `/api/auth/me` | Account | The logged-in user |
| `/api/health` | Public | Health check |

## Deployment

The repository is set up for [Fly.io](https://fly.io), with one machine serving both the client and the API, MongoDB Atlas for the database, and Resend for email.

1. Create an Atlas cluster close to the `primary_region` in `fly.toml`, with a database user and network access for both the app and your computer. Include a database name in the connection string.
2. Verify your domain in Resend.
3. In `fly.toml`, set `app` to your app's name and `APP_URL` to your domain.
4. Create the app and set its secrets:
   ```bash
   fly apps create <app-name>
   fly secrets set MONGO_URI='<atlas uri>' JWT_SECRET="$(openssl rand -hex 32)" \
     RESEND_API_KEY='<key>' MAIL_FROM='<sender>'
   ```
5. Load the game data into the production database from your computer:
   ```bash
   MONGO_URI='<atlas uri>' npm run seed
   ```
6. Deploy. `--ha=false` prevents Fly from adding a second machine, which would raise the cost:
   ```bash
   fly deploy --ha=false
   ```
7. Connect the domain with `fly certs add <domain>`, then add the DNS records Fly gives you.
8. Optional: deploy automatically from GitHub. `.github/workflows/ci.yml` type-checks and builds every push and pull request, and deploys each push to `main` once those checks pass. To turn it on:
   - In `ci.yml`, set the repository in the `deploy` job's `if` to yours, and the health-check URL to your domain.
   - Create a deploy token with `fly tokens create deploy`, and copy all of it, including the leading `FlyV1 `.
   - In the repository's settings, create an environment named `production` limited to the `main` branch, and add the token to it as the secret `FLY_API_TOKEN`.

The server sends security headers, limits repeated login and account requests by visitor address, and refuses to start in production with missing or unsafe settings.

## Known limitations

- Anything you haven't uploaded or shared is lost if you clear your browser's data.
- Operator portraits and stage maps load from a GitHub repository. If it's unavailable, the app works without them.
- A few stage codes, such as `TR-1`, belong to more than one stage. A saved squad or challenge stores only the code.

## Credits

- **Class and branch icons:** [ak-branch-icons](https://github.com/tohmatosauce/ak-branch-icons) by tohmatosauce
- **Operator and stage images:** [ArknightsGameResource](https://github.com/yuanyan3060/ArknightsGameResource) by yuanyan3060
- **Operator, stage and faction data:** [HellaAPI](https://github.com/HellaOrg/HellaAPI) by HellaOrg
- **Fonts:** Chakra Petch, Inter and Azeret Mono, via [Google Fonts](https://fonts.google.com)
- **Interface icons:** [Material Symbols](https://github.com/google/material-design-icons) Sharp by Google (Apache 2.0)

This is an unofficial fan project, not affiliated with or endorsed by Hypergryph or Yostar. Arknights and its artwork belong to their respective owners.
