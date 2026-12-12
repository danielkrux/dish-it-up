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
EXPO_PUBLIC_RECIPE_SERVER_URL=http://localhost:3000
```

Now you are ready to run the app, run the following commands:

1. `bun` - install packages
2. `bun generate` - generate types based on supabase tables
3. `bun prebuild --clean` - generate native directories (/ios and /android)
4. `bun ios` or `bun android` - run app

### Recipe importer and account deletion

The [Hono server](server/src/index.ts) runs on Bun. The importer works without
credentials. Supabase still provides Auth, Postgres and Storage. Neither endpoint
requires Supabase Edge Functions.

For account deletion, run [account_recipe_images.sql](supabase/account_recipe_images.sql)
in the Supabase SQL editor after the base schema. Set `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` on the server only (`server/.env` locally). Use the same
project as the app. Never put the service role key in an `EXPO_PUBLIC_` variable.

`DELETE /account` takes the signed-in user's bearer token, not a user ID. It
verifies the user with Supabase Auth, removes their owned `recipe-images` files,
then deletes the Auth user (related database rows cascade). Success returns 204.
Storage deletion is not transactional: a failed attempt can already have removed
some images. Test with a disposable account before rollout.

```sh
cd server
bun install --frozen-lockfile
bun run check
bun test
bun run dev
```

Use `bun run start` for production (`PORT` defaults to 3000). `GET /health`
checks readiness. `GET /recipe-parser?url=<encoded URL>` accepts anonymous
requests. It reads public HTML or JSON-LD (5 MiB, 10 seconds,
up to five redirects), falling back to Recipe Microdata and page metadata.
Failures return `{ "error": { "code": "...", "message": "..." } }`.
`SOURCE_DENIED` means the source returned HTTP 403 before parsing. If you
have a saved HTML or JSON-LD copy, you can test extraction offline from
`server/` without sending the file to the server:

```sh
bun -e 'import { parseRecipe } from "./src/recipe-parser/parse"; console.log(JSON.stringify(parseRecipe(await Bun.stdin.text(), process.argv[1]), null, 2))' 'https://example.org/recipe' < recipe.html
```

Set `EXPO_PUBLIC_RECIPE_SERVER_URL` to a device-reachable origin (not localhost
on a physical phone), then restart Expo. For rollout, deploy the server behind
HTTPS first and set the production origin before building the app. Retire the old
`delete-account` Edge Function in Supabase; removing local files does not undeploy
it. Retire `recipe-parser` once older clients have migrated.

### Deploy the API to Fly.io

Fly.io is usage-based. From `server/`, sign in with `fly auth login`. Choose a
unique app name in `fly.toml` and use the same name when creating the app:

```sh
fly apps create dish-it-up-api
fly config validate
fly secrets import --stage < .env
fly deploy --ha=false
curl --fail https://dish-it-up-api.fly.dev/health
```

Use a server `.env` containing only `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
Apply the account SQL above and set `EXPO_PUBLIC_RECIPE_SERVER_URL` in the Expo
app to the deployed HTTPS origin. The single Machine stops when idle and starts
on demand. Stopping does not eliminate all charges.

### Can't build app 'ShareExtension.appex' not found:

If you’re using a Share Extension in your iOS app, you may encounter the following error when building for the simulator: 'error: .../Build/Products/Debug-iphonesimulator/ShareExtension.appex: No such file or directory'

In Build Settings:

- Search for Build Active Architecture Only
- For Debug and Release, set to NO
