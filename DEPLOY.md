# Deploying fitlap

fitlap has three parts, and they go live in this order:

1. **Backend**: the API runs on AWS Amplify as one Lambda function behind an API Gateway HTTP API. The data lives in a free MongoDB Atlas cluster.
2. **Web**: the React app is a static site on Amplify Hosting, in a second Amplify app built from the same repo.
3. **Mobile**: the iPhone app is built on your Mac or with Expo, and talks to the same API.

The backend goes first because the web and mobile apps both need its address.

You don't need a server, a domain or an SSL certificate. API Gateway and Amplify Hosting both give you HTTPS addresses.

---

## Part 1: Backend

### 1. Create the database on Atlas

1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster. Pick **AWS** and **Mumbai (ap-south-1)** so it sits close to the API.
2. Under **Database Access**, add a user with a long random password.
3. Under **Network Access**, allow `0.0.0.0/0`. Lambda has no fixed IP address, so this is required. The database password is what protects it.
4. Click **Connect > Drivers** and copy the connection string. Put the database name in it, like this:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/fitness_app?retryWrites=true&w=majority`

### 2. Set up a billing alert on AWS

Do this before anything else so nothing surprises you. In the AWS console, go to **Billing > Budgets** and create a monthly cost budget of $1 with an email alert.

### 3. Create the backend Amplify app

1. Open the AWS console, switch the region to **Mumbai (ap-south-1)** and open **AWS Amplify**.
2. Click **Create new app**, choose **GitHub** and pick the `fitlap` repo and the `main` branch.
3. Tick **My app is a monorepo** and enter `backend` as the root folder.
4. Amplify picks up `amplify.yml` from the repo root. Leave the build settings as they are.
5. Save and deploy. The first build will fail because the secrets aren't set yet. That's expected.

### 4. Add the secrets

In the Amplify app, open **Hosting > Secrets** and add these two for the `main` branch:

| Name | Value |
| --- | --- |
| `MONGODB_URI` | The Atlas connection string from step 1 |
| `JWT_ACCESS_SECRET` | A long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

Then go back to the branch and click **Redeploy this version**.

### 5. Get the API address

When the build finishes, open **Deployed backend resources** (or the `amplify_outputs.json` you can download from the branch page). `custom.apiUrl` holds the address, something like:

`https://abc123.execute-api.ap-south-1.amazonaws.com`

Check it works:

```bash
curl https://abc123.execute-api.ap-south-1.amazonaws.com/api/v1/health
```

### 6. Load the exercise library

The exercise library comes from the seed script. Run it once from your Mac against Atlas:

```bash
cd backend
MONGODB_URI="your Atlas connection string" npm run seed
```

Add `-- --demo` to the end if you also want the demo account (demo@fitness.app / Demo1234) with sample data. Skip it for a real account.

---

## Part 2: Web

### 7. Create the web Amplify app

1. In AWS Amplify (same region), click **Create new app** again, choose **GitHub**, and pick the same `fitlap` repo and `main` branch.
2. Tick **My app is a monorepo** and enter `web` as the root folder. Amplify uses the `web` section of `amplify.yml`.
3. Under **Advanced settings > Environment variables**, add:

   | Name | Value |
   | --- | --- |
   | `VITE_API_URL` | The API address from step 5 with `/api/v1` on the end, like `https://abc123.execute-api.ap-south-1.amazonaws.com/api/v1` |

4. Save and deploy.

### 8. Send every page to the app

The web app handles its own routes (`/app`, `/login` and so on), so the host has to serve `index.html` for them. In the web Amplify app, open **Hosting > Rewrites and redirects**, click **Manage redirects**, switch to the JSON editor and paste:

```json
[
  {
    "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|jpeg|js|png|txt|svg|woff|woff2|ttf|map|json|webmanifest)$)([^.]+$)/>",
    "target": "/index.html",
    "status": "200",
    "condition": null
  }
]
```

Save. Without this, refreshing any page other than the home page shows a 404.

### 9. Open it

The address is on the app's overview page, something like `https://main.d1abc2xyz.amplifyapp.com`. Sign up or log in and check that your data loads.

The API accepts requests from any web address (`CORS_ORIGINS` is `*` in `backend/amplify/functions/api/resource.ts`), so there's nothing to change on the backend. If you later want to allow only your site, set it to your web address and push.

---

## Part 3: Mobile

### 10. Point the app at the API

Set the API address in `mobile/.env`, with `/api/v1` on the end:

```
EXPO_PUBLIC_API_URL=https://abc123.execute-api.ap-south-1.amazonaws.com/api/v1
```

The address is baked into the app when it's built, so set it before you build.

### 11. Get it onto your iPhone

Amplify doesn't host iPhone apps. Pick one of these:

| Option | Cost | What you get |
| --- | --- | --- |
| **A. Expo Go** | Free | Fastest way to try it against the live API. Run `npx expo start` in `mobile/` and scan the QR code with the Expo Go app. It only works while your Mac is running that command. |
| **B. Xcode with a free Apple ID** | Free | A real app on your home screen that works without your Mac. Install Xcode from the Mac App Store, plug in your iPhone and run `npx expo run:ios --device --configuration Release` in `mobile/`. Apple lets apps signed with a free account run for 7 days, so you rebuild once a week. |
| **C. Apple Developer Program** | $99 a year | A proper install through TestFlight that lasts 90 days per build, and the path to the App Store. Build with `npx eas-cli@latest build -p ios` and submit with `npx eas-cli@latest submit -p ios`. |

Option B is the free way to use it day to day. Option C is the only way to put it on the App Store.

---

## Good to know

- **The first request after a quiet spell takes about 1 to 2 seconds.** That's Lambda starting up. Requests after that are fast.
- **Every push to `main` redeploys both the backend and the web app.** The mobile app only changes when you build it again.
- **Profile photos are not stored.** The upload is checked and the API replies that it worked, but the file isn't saved anywhere, so the app keeps showing your initials. Adding photos later needs some storage, such as S3 or saving small images in Atlas.
- **Rate limiting** happens in two places. Login, register and the password reset endpoints allow 20 attempts per 15 minutes per IP, counted in Atlas so every Lambda instance sees the same number. API Gateway also caps the whole API at 20 requests a second.
- **Logs** are in CloudWatch. In the Amplify console, open the function under **Deployed backend resources**, or go to **CloudWatch > Log groups** and look for `fitlap-api`.
- **Local development hasn't changed.** `npm run db:local` and `npm run dev` work the same as before.
