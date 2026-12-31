<p align="center">
  <img src="mobile/assets/icon.png" width="96" alt="FitLap app icon" />
</p>

<h1 align="center">FitLap</h1>

<p align="center">
  A personal workout and body weight tracker for iPhone and the web.<br/>
  Log your training, watch your numbers move, and see how far you've come.
</p>

---

## What you can do

**Train**
- Start a workout from one of your plans or from scratch, and tick off sets as you go
- See what you lifted last time next to every set, with a rest timer between sets
- Log a workout you did earlier, or edit one from your history
- Save any workout as a template and repeat it with one tap

**Track your weight**
- Log weigh-ins in kg or lbs, with notes
- See your trend over a week, a month or a year, plus weekly and monthly averages
- Follow your BMI and how close you are to your target

**See your progress**
- Weekly and monthly charts for workouts, time, volume and sets
- Strength progress for each exercise, including your estimated one-rep max
- Your most trained muscle groups and favourite training days
- A monthly calendar of training days and rest days

**Beat your records**
- Personal records are picked up automatically when you finish a workout
- Heaviest weight, most reps, best volume and estimated one-rep max for every exercise
- Your longest streaks and best workouts, all in one place

**Set goals**
- Target body weight, workouts per week, daily active minutes, or a lift or rep target on any exercise
- Progress updates as you train, with optional deadlines

**Find exercises**
- A library of about 60 exercises with instructions, filters and favourites

## How it feels

- Built for iPhone, following iOS design and navigation
- Light and dark mode that follow your phone, plus accent colours to choose from
- Works with a patchy connection: you keep seeing your data offline, and it refreshes when you're back
- A small celebration when you finish a workout

## Your data

Your account and workouts are stored on your own server, not a third-party service. Passwords are hashed, each account can only see its own data, and you can delete your account and everything in it from the app.

## Run it locally

You need Node 20+. For the iPhone app you also need Expo Go on your phone.

```bash
# Terminal 1: database
cd backend && npm install && cp .env.example .env
npm run db:local

# Terminal 2: API with demo data
cd backend && npm run seed -- --demo && npm run dev

# Terminal 3: iPhone app
cd mobile && npm install && cp .env.example .env
npx expo start                # scan the QR code with your iPhone camera

# Terminal 4: web app
cd web && npm install && cp .env.example .env
npm run dev                   # open http://localhost:5173
```

In `backend/.env`, set `JWT_ACCESS_SECRET` to any long random string. In `mobile/.env`, set `EXPO_PUBLIC_API_URL` to `http://<your-mac-ip>:4000/api/v1` so your phone can reach the API. You can find your Mac's IP with `ipconfig getifaddr en0`. The web app's `web/.env` already points at `http://localhost:4000/api/v1`.

Sign in with the demo account `demo@fitness.app` / `Demo1234` to see the app with sample workouts and weight history.

## Put it online

The backend runs on AWS Amplify with the data in MongoDB Atlas. [DEPLOY.md](DEPLOY.md) walks through it step by step.

## Built with

React Native and Expo for the iPhone app, React and Vite for the web app, and Node.js, Express and MongoDB for the API.
