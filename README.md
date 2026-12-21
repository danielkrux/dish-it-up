# Dish It Up

Dish It Up is an app to easily import, organize and manage your recipes in one app. It's available for Android and iOS.

You can import recipes from pretty much any website. If the app won't import your recipe, don't hesitate to let me know by opening an issue.

![screenshot1](/assets/screenshots/IMG_2075.PNG) ![screenshot2](/assets/screenshots/IMG_2076.PNG) ![screenshot3](/assets/screenshots/IMG_2077.PNG) ![screenshot4](/assets/screenshots/IMG_2078.PNG)

![screenshot2](/assets/screenshots/IMG_2079.PNG "title-2") ![screenshot2](/assets/screenshots/IMG_2080.PNG "title-2") ![screenshot2](/assets/screenshots/IMG_2081.PNG "title-2")

## Features

1.  Import and manage recipes
2.  Create and manage your recipes
3.  Add recipes to your meal planner
4.  Create grocery lists from recipe or meal plan
5.  Log recipes, so you can keep track of when you made them and give a rating
6.  Follow along in a recipe with the cook mode

## Tech Stack

### TypeScript

Dish It Up used [TypeScript](https://www.typescriptlang.org/) for static checking and documentation.

### React Native and Expo

Dish It Up uses React Native to create apps for Android and iOS in one codebase.

### Supabase

For managing authentication and saving all the data like recipes, meal plans and grocery lists the app talks with [supabase](https://github.com/supabase/supabase).
This is an open-source variant of Firebase, built around Postgres.

### Expo Router

Dish It Up uses [Expo Router](https://docs.expo.dev/router/introduction/). This is a file-based routing approach. This allows the app to have native deep links without a lot of setup.

### NativeWind

For styling this app uses NativeWind. This is a React Native version of TailwindCSS. Check it out [here](https://www.nativewind.dev/)

## Running the project

If you want to run the project make sure you have all the necessary tools to run a React Native app. Checkout this page for more info: [React Native Setup](https://reactnative.dev/docs/environment-setup)

You also need a Supabase project, enable authentication on it and seed the database.
You can find the base schema for the database [here](supabase/schema.sql)

Next create a `.env` file in the root with the following:

```
EXPO_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
EXPO_PUBLIC_SUPABASE_KEY=YOUR_SUPABASE_PROJECT_KEY
EXPO_PUBLIC_API_URL=http://localhost:3000
```

Now you are ready to run the app, run the following commands:

1. `bun` - install packages
2. `bun generate` - generate types based on supabase tables
3. `bun prebuild --clean` - generate native directories (/ios and /android)
4. `bun ios` or `bun android` - run app

### API server (Dokploy + Postgres 18 + Drizzle + Better Auth)

The [Hono server](server/src/index.ts) runs on Bun and replaces Supabase completely:

- **Database**: Dokploy-managed PostgreSQL 18 (`db`) with Drizzle ORM and automatic migrations on boot (`bun run db:migrate && bun run start`).
- **Auth**: Better Auth (`@better-auth/expo`) with Argon2id hashing for new passwords and bcrypt verification for migrated Supabase passwords (no forced resets). Email verification is skipped; password resets are sent via Resend.
- **Endpoints**:
  - `GET /health` (checks DB `SELECT 1`)
  - `ALL /api/auth/*` (Better Auth sign-up, sign-in, sign-out, password reset)
  - `GET/POST/PUT/DELETE /api/recipes`, `POST /api/recipes/:id/logs`, `GET /api/recipes/parse?url=...`
  - `GET/POST/PATCH/DELETE /api/categories`
  - `GET/POST/PATCH/DELETE /api/meal-plans`
  - `GET/POST/PATCH/DELETE /api/grocery-items`
  - `DELETE /api/account`
  - `GET /recipe-parser?url=<encoded URL>` (temporary legacy unauthenticated proxy kept during rollout for v1.4.0)

Required server environment variables on Dokploy (`dishitup/api`):

- `DATABASE_URL` (internal Dokploy network Postgres URL)
- `BETTER_AUTH_SECRET` (32+ random characters)
- `BETTER_AUTH_URL` (`https://api.dishitup.app`)
- `RESEND_API_KEY` (for password reset emails)
- Optional: `EMAIL_FROM` (default `Dish It Up <noreply@dishitup.app>`), `TRUSTED_ORIGINS` (default `dishitup://,exp://`), `RECIPE_PARSER_URL` (default `http://recipeparser-api-nriatg:3000`), `PORT` (default `3000`)

```sh
cd server
bun install --frozen-lockfile
bun run db:generate
bun run typecheck
bun test
bun run dev
```

### Migrating data from Supabase

Audit first (read-only), then run the idempotent migration script:

```sh
cd server
SUPABASE_DB_URL="postgres://..." bun run migrate:supabase -- --dry-run
SUPABASE_DB_URL="postgres://..." DATABASE_URL="postgres://..." bun run migrate:supabase
```

The script preserves Supabase `auth.users.id` UUIDs and bcrypt password hashes, deterministically maps legacy integer IDs to UUIDv5, deduplicates case-insensitive categories per user, parses `total_time` and `recipe_yield`, sanitizes invalid ratings, seeds initial `cook_logs` entries, and reports any `supabase.co/storage` image URLs found in `recipes.images`.

### Inspecting the production database

Because `dishitup/db` has no public port, open a temporary localhost-only SSH bridge into `dokploy-network`:

```sh
ssh -t -L 5433:127.0.0.1:5433 dokploy "docker run --rm --network dokploy-network -p 127.0.0.1:5433:5432 alpine/socat TCP-LISTEN:5432,fork TCP:postgres-navigate-solid-state-capacitor-ziglxv:5432"
```

Keep that terminal open, then connect using one of:

- **Drizzle Studio** (already installed in `server/`):
  ```sh
  cd server
  DATABASE_URL="postgres://postgres:<dokploy-db-password>@127.0.0.1:5433/dishitup" bunx drizzle-kit studio
  ```
- **Free & open-source Postgres GUIs** (Beekeeper Studio Community, DBeaver Community, pgAdmin 4):
  - **Host**: `127.0.0.1`
  - **Port**: `5433`
  - **Database**: `dishitup`
  - **Username**: `postgres`
  - **Password**: your `db` password from Dokploy (`dishitup → db`)
  - **SSL**: Disabled (the SSH tunnel encrypts traffic)

Press `Ctrl+C` in the tunnel terminal when finished to remove the temporary bridge container.

### Deploy the API with Dokploy

Configure the existing `api` Application in Dokploy pointing at this repository:

- **Build Type**: `Dockerfile`
- **Build Path**: `/server`
- **Dockerfile**: `server/Dockerfile`
- **Container Port**: `3000`
- **Health Check Path**: `/health`

Verify `curl --fail https://api.dishitup.app/health`, and set `EXPO_PUBLIC_API_URL` in `.env` (and EAS env vars) to `https://api.dishitup.app`.

### Can't build app 'ShareExtension.appex' not found:

If you’re using a Share Extension in your iOS app, you may encounter the following error when building for the simulator: 'error: .../Build/Products/Debug-iphonesimulator/ShareExtension.appex: No such file or directory'

In Build Settings:

- Search for Build Active Architecture Only
- For Debug and Release, set to NO
