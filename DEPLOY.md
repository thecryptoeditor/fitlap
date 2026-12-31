# Deploying the backend

The API runs on AWS Amplify as a single Lambda function behind an API Gateway HTTP API. The data lives in a free MongoDB Atlas cluster. You don't need a server, a domain or an SSL certificate, because API Gateway gives you an HTTPS address.

## 1. Create the database on Atlas

1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster. Pick **AWS** and **Mumbai (ap-south-1)** so it sits close to the API.
2. Under **Database Access**, add a user with a long random password.
3. Under **Network Access**, allow `0.0.0.0/0`. Lambda has no fixed IP address, so this is required. The database password is what protects it.
4. Click **Connect > Drivers** and copy the connection string. Put the database name in it, like this:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/fitness_app?retryWrites=true&w=majority`

## 2. Set up a billing alert on AWS

Do this before anything else so nothing surprises you. In the AWS console, go to **Billing > Budgets** and create a monthly cost budget of $1 with an email alert.

## 3. Create the Amplify app

1. Open the AWS console, switch the region to **Mumbai (ap-south-1)** and open **AWS Amplify**.
2. Click **Create new app**, choose **GitHub** and pick the `fitlap` repo and the `main` branch.
3. Tick **My app is a monorepo** and enter `backend` as the root folder.
4. Amplify picks up `amplify.yml` from the repo root. Leave the build settings as they are.
5. Save and deploy. The first build will fail because the secrets aren't set yet. That's expected.

## 4. Add the secrets

In the Amplify app, open **Hosting > Secrets** and add these two for the `main` branch:

| Name | Value |
| --- | --- |
| `MONGODB_URI` | The Atlas connection string from step 1 |
| `JWT_ACCESS_SECRET` | A long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

Then go back to the branch and click **Redeploy this version**.

## 5. Get the API address

When the build finishes, open **Deployed backend resources** (or the `amplify_outputs.json` you can download from the branch page). `custom.apiUrl` holds the address, something like:

`https://abc123.execute-api.ap-south-1.amazonaws.com`

Check it works:

```bash
curl https://abc123.execute-api.ap-south-1.amazonaws.com/api/v1/health
```

## 6. Load the exercise library

The exercise library comes from the seed script. Run it once from your Mac against Atlas:

```bash
cd backend
MONGODB_URI="your Atlas connection string" npm run seed
```

## 7. Point the app at it

Set the API address in `mobile/.env`, with `/api/v1` on the end:

```
EXPO_PUBLIC_API_URL=https://abc123.execute-api.ap-south-1.amazonaws.com/api/v1
```

Then build the app for your phone as usual.

## Good to know

- **The first request after a quiet spell takes about 1 to 2 seconds.** That's Lambda starting up. Requests after that are fast.
- **Profile photos are not stored.** The upload is checked and the API replies that it worked, but the file isn't saved anywhere, so the app keeps showing your initials. Adding photos later needs some storage, such as S3 or saving small images in Atlas.
- **Rate limiting** happens in two places. Login, register and the password reset endpoints allow 20 attempts per 15 minutes per IP, counted in Atlas so every Lambda instance sees the same number. API Gateway also caps the whole API at 20 requests a second.
- **Every push to `main` redeploys the backend.**
- **Logs** are in CloudWatch. In the Amplify console, open the function under **Deployed backend resources**, or go to **CloudWatch > Log groups** and look for `fitlap-api`.
- **Local development hasn't changed.** `npm run db:local` and `npm run dev` work the same as before.
