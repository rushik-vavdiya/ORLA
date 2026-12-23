# Deploy the CRM: API on Render, web app on Vercel

The web app talks to the API through Vercel "rewrites", so the browser only ever sees one address.
That keeps the login cookie working without any cross-site settings.

## 1. API on Render
1. Render > **New > Blueprint** > pick this repo > Blueprint file path `crm/render.yaml`.
2. Fill the three values it asks for:
   - `MONGO_URI`: your MongoDB Atlas connection string (use a database user made for the CRM; Atlas > Network Access must allow Render).
   - `CRM_PUBLIC_URL`: the service address Render shows, e.g. `https://orla-crm-api.onrender.com`.
   - `CRM_CLIENT_URL`: the Vercel address from step 2 (you can leave it for now and set it afterwards).
3. `JWT_SECRET` and `SECRETS_KEY` are generated for you. Do not change `SECRETS_KEY` later: saved SMTP passwords are encrypted with it.

## 2. Web app on Vercel
1. Vercel > **Add New > Project** > this repo > **Root Directory** `crm/client` (framework: Vite).
2. If your Render address is not `https://orla-crm-api.onrender.com`, replace it in `crm/client/vercel.json` (4 places) first.
3. Deploy, then put the Vercel address into Render's `CRM_CLIENT_URL` and redeploy the API.

## 3. Check
Open `https://<your-api>/api/crm/v1/health` (should say ok), then sign in on the Vercel address.
Render's free plan sleeps after inactivity, so the first request can take about a minute.

## Pointing your Orla store at it
In the Orla admin > **CRM connection**, paste the API key and use your Render address as the CRM address.
