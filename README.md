# fitlap

Personal fitness tracker for iPhone. Log workouts, keep an eye on body weight, and see how things are trending over time.

Two parts:

- `mobile/` – React Native app (Expo SDK 58, TypeScript, React Navigation)
- `backend/` – REST API (Node, Express 5, MongoDB via Mongoose)

## Status

Working right now:

- sign up / log in / log out, forgot + reset password, change password, delete account
- profile: photo, birthday, height, gender, current/target weight, fitness level and goals
- onboarding after sign up
- home dashboard – weight card with trend graph, weekly activity, daily goals, recent workouts
- exercise library – ~60 exercises, search, filter by muscle / equipment / difficulty / type, sorting, favourites
- light / dark mode and a few accent colours to pick from
- workouts – plans and templates (create, edit, duplicate, delete), live sessions with sets / reps / weight, "previous" column, rest timer and autosave, finish / discard, logging a past workout, editing or deleting history, repeating a past workout, saving a workout as a template
- workout history – date, exercises, sets, reps, volume and duration, grouped by month
- personal records are detected automatically when a workout is finished (heaviest weight, most reps, best volume, estimated 1RM). A first-ever lift is a baseline, not a PR
- weight tracking – log in kg or lbs with a date and note, edit / delete entries, history with change per entry, BMI, progress to target, average weekly change, and 7D / 30D / 3M / 6M / 1Y / custom range graphs

- analytics (Progress → Analytics) – totals and averages, workouts / time / volume / sets per week or month, consistency and streaks, most trained muscle groups, training days, and per-exercise progression (estimated 1RM, max weight, volume, reps) with history
- personal records (Progress → Records) – all-time totals, first workout date, longest streaks, best workouts, current bests per exercise, and an achievement history of every PR
- goals (Progress → Goals) – target body weight, weekly workouts, daily active minutes, and strength or rep targets per exercise. Progress is tracked live, with weekly/daily history, optional deadlines, and automatic completion. Weight / weekly / daily goals also update the matching profile settings
- workout calendar – monthly view with workout and rest days, weekly frequency against your goal, and each day's workouts

- polish (Phase 4) – app icon and light / dark launch screen, no theme flash on launch, theme-aware colours everywhere, a celebration card after finishing a workout, animated panel switches, an offline banner, cached data kept on screen when a refresh fails, automatic refresh on reconnect and when the app comes back to the foreground, a crash fallback screen instead of a blank app, React Compiler, gzip on API responses, and an iOS privacy manifest

Not tried yet on a simulator or a real iPhone – see [Before TestFlight](#before-testflight).

## Running it locally

You need Node 20+. Xcode is only needed for the iOS simulator – on a real phone Expo Go is enough.

### API

```bash
cd backend
npm install
cp .env.example .env    # put a long random string in JWT_ACCESS_SECRET
```

Then start MongoDB. Any of these works:

```bash
npm run db:local        # downloads and runs mongod, data goes in backend/.data
docker compose up -d
brew services start mongodb-community
```

Seed and run:

```bash
npm run seed            # exercise library
npm run seed -- --demo  # optional demo account: demo@fitness.app / Demo1234 (weight history, 2 plans, 8 workouts)
npm run dev             # http://localhost:4000/api/v1
```

### App

```bash
cd mobile
npm install
cp .env.example .env
npx expo start
```

Press `i` for the simulator, or scan the QR code with Expo Go.

`EXPO_PUBLIC_API_URL` in `mobile/.env`:

- simulator: `http://localhost:4000/api/v1`
- real phone: `http://<your-mac-ip>:4000/api/v1` (find the IP with `ipconfig getifaddr en0`)
- left empty, dev builds use the same host as Metro on port 4000

On a real iPhone, Expo Go and the CLI must be logged in to the same Expo account (`npx expo login`). For profile photos to load on the phone, set `PUBLIC_BASE_URL` in `backend/.env` to the Mac's IP too.

Password reset codes aren't emailed yet. In dev the code is printed in the API console and shown on the reset screen.

### Tests / checks

```bash
cd backend && npm run typecheck && npm test
cd mobile && npm run typecheck && npm run lint && npm test
npx expo-doctor        # in mobile/: checks dependency versions and config
```

Backend tests run against an in-memory MongoDB, so they don't need a running database. Mobile tests (Jest, `mobile/__tests__/`) cover the unit conversion, formatting, goal, record and chart-scale helpers.

## API

Everything lives under `/api/v1`. Responses are `{ success, data, meta? }`, and errors are `{ success: false, error: { code, message } }`.

```
POST   /auth/register | /auth/login | /auth/refresh | /auth/logout
POST   /auth/forgot-password | /auth/reset-password | /auth/change-password
GET    /users/me            PATCH /users/me          DELETE /users/me
POST   /users/me/avatar     DELETE /users/me/avatar
GET    /exercises           ?search, category, equipment, difficulty, type, favourites, sort, page, limit
GET    /exercises/categories
GET    /exercises/:id       (POST / PATCH / DELETE for your own custom exercises)
GET    /favourites          POST /favourites          DELETE /favourites/:exerciseId
GET    /dashboard           ?tzOffset=<minutes>

GET    /weights             ?page, limit              (newest first, with change since previous entry)
GET    /weights/stats       ?range=7d|30d|3m|6m|1y|all|custom, from, to, tzOffset
GET    /weights/:id         POST /weights             PATCH /weights/:id      DELETE /weights/:id

GET    /workouts            ?template=true|false      (plans and templates)
GET    /workouts/:id        POST /workouts            PATCH /workouts/:id     DELETE /workouts/:id
POST   /workouts/:id/duplicate

GET    /sessions            ?status, from, to, exercise, page, limit   (history, newest first)
GET    /sessions/active     (the in-progress workout, or null)
GET    /sessions/:id        (includes PRs it set and last-time sets per exercise)
POST   /sessions            { workoutId? | name, exercises? }  starts a live workout (one at a time, else 409 SESSION_IN_PROGRESS)
                            { status: "completed", startedAt, durationSeconds, ... }  logs a past workout
PATCH  /sessions/:id        DELETE /sessions/:id
POST   /sessions/:id/complete   drops unticked sets, detects PRs, returns { session, newRecords }
POST   /sessions/:id/repeat     starts a new live workout with the same exercises and sets
POST   /sessions/:id/template   saves it as a workout template

GET    /analytics/workouts         ?range=4w|12w|6m|1y|all, tzOffset
GET    /analytics/exercises        (exercises you've performed)
GET    /analytics/exercises/:id    ?range, tzOffset  (per-workout history + bests)
GET    /analytics/weight           ?tzOffset  (weekly / monthly averages)
GET    /records                    ?tzOffset  (bests per exercise, totals, streaks)
GET    /records/history            ?page, limit, exercise
GET    /goals                      ?status=active|completed|abandoned|all, tzOffset
GET    /goals/:id     POST /goals     PATCH /goals/:id     DELETE /goals/:id
GET    /calendar                   ?month=YYYY-MM, tzOffset
```

Weights are always stored in kg. The app converts to lbs for display if you choose that unit.

Auth uses short-lived JWT access tokens (15 min) plus refresh tokens that are replaced each time they're used and stored only as hashes. On the phone, tokens are kept in the Keychain.

## Layout

```
backend/src
  config/       env + db
  middleware/   auth, validation, errors, uploads
  models/       mongoose schemas
  modules/      one folder per feature (routes / controller / service / schemas)
  seed/         exercise data

mobile/src
  components/   ui kit, charts, exercise + profile bits
  context/      auth, exercise filters
  hooks/        react-query hooks
  navigation/   stacks + tabs
  screens/      grouped by tab
  services/     api client, secure storage
  theme/        colours, spacing, type
```

## iOS builds

Bundle id is `com.pulsefit.app` and the display name is PulseFit (`mobile/app.json`). Change the bundle id to one you own before uploading anything. `ios/` is generated from `app.json` – don't edit it by hand. Bump `version` in `app.json` for each App Store release; EAS increments the build number by itself.

The icon is `mobile/assets/icon.png` (1024×1024, no transparency, drawn from `assets/icon-source.svg`). The launch screen uses `assets/splash-icon.png` on a light or dark background that follows the phone's appearance.

### Simulator / local Xcode build

Needs Xcode and CocoaPods.

```bash
cd mobile
npm run prebuild                 # generates ios/ from app.json
npx expo run:ios                 # debug build on the simulator
npm run ios:build                # release build, closest to what TestFlight users get
```

To open it in Xcode instead: `xed ios`, pick your team under Signing & Capabilities, then Product → Run.

### TestFlight via EAS

Needs a paid Apple Developer account.

1. Log in and link the project once:
   ```bash
   cd mobile
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```
2. Deploy the API somewhere with HTTPS, then store its URL as an EAS environment variable. `eas.json` deliberately contains no URLs for preview or production:
   ```bash
   npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://<your-api>/api/v1 --environment production --visibility plaintext
   ```
   Do the same with `--environment preview` for internal builds.
3. Build and upload:
   ```bash
   npx eas-cli@latest build -p ios --profile production
   npx eas-cli@latest submit -p ios --latest
   ```
   The first build asks to create the signing certificate and provisioning profile. Let EAS manage them.
4. In App Store Connect → TestFlight, add testers once Apple finishes processing the build.

Build profiles in `eas.json`:

| profile | for | API URL |
| --- | --- | --- |
| `development` | simulator build | `http://localhost:4000/api/v1` |
| `preview` | ad-hoc install on registered iPhones | EAS `preview` environment |
| `production` | TestFlight / App Store | EAS `production` environment |

### Before TestFlight

Checks to do on a simulator and a real iPhone. None of these have been done yet:

- launch in light mode and in dark mode: the splash and first screen match, with no white flash
- sign up, onboarding, log a workout with the live session, finish it, and see the celebration card
- turn on airplane mode: the offline banner appears, screens keep their data, and saving shows "Cannot reach the server". Turn it off and data refreshes
- leave the app for a minute, come back, and data refreshes
- weight entry, goals, calendar, analytics and records with the demo account
- small screen (iPhone SE) and large screen (Pro Max) layouts
- Settings → Accessibility → Larger Text and Reduce Motion
