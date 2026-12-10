# VEYRA — Deployment Guide (Render + Vercel)

This guide explains how to deploy **VEYRA** (`backend/` on **Render** and `frontend/` on **Vercel**) with your Aiven MySQL database.

---

## Step 1: Push Your Code to GitHub

1. Initialize Git (if not already done) and push the project to a GitHub repository.
2. Make sure `.env` and `node_modules/` are **not** pushed (they are already listed in `.gitignore`).

---

## Step 2: Deploy the Backend on Render

1. Go to [Render](https://render.com) and sign in with GitHub.
2. Click **New +** → **Web Service**.
3. Connect your GitHub repository and configure:
   - **Name:** `veyra-backend` (or any name)
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Under **Environment Variables**, add the following:
   - `DB_HOST` = `<your-mysql-host>`
   - `DB_PORT` = `<your-mysql-port>`
   - `DB_USER` = `<your-mysql-user>`
   - `DB_PASSWORD` = `<your-mysql-password>`
   - `DB_NAME` = `meditrack_db`
   - `DB_SSL` = `true`
   - `JWT_SECRET` = `<a strong 64-character random hex secret>`
   - `CLIENT_ORIGIN` = `https://your-vercel-app.vercel.app` *(update this after Step 3 with your exact Vercel URL, without a trailing slash)*
5. Click **Create Web Service**.
6. Once deployed, copy your Render URL, e.g.:
   `https://veyra-backend.onrender.com`
7. Test the health endpoint in your browser:
   `https://veyra-backend.onrender.com/api/health` → should return `{"status":"ok","service":"MediTrack API"}`.

> **Note on Document Locker Uploads (Render):**
> Render's free tier uses an ephemeral filesystem, so files uploaded to `backend/uploads/locker/` will be cleared when the service restarts or redeploys. For persistent file storage on Render, attach a **Render Disk** mounted at `/opt/render/project/src/backend/uploads` (or use cloud object storage like S3/Cloudinary in a later phase).

---

## Step 3: Deploy the Frontend on Vercel

1. Go to [Vercel](https://vercel.com) and sign in with GitHub.
2. Click **Add New...** → **Project** and import the same GitHub repository.
3. Configure the project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Under **Environment Variables**, add:
   - `VITE_API_URL` = `https://veyra-backend.onrender.com/api` *(replace with your actual Render backend URL + `/api`)*
5. Click **Deploy**.
6. Note: `frontend/vercel.json` is already included so refreshing routes like `/dashboard` or `/locker` works without 404 errors.

---

## Step 4: Connect CORS Between Vercel & Render

1. Copy your live Vercel URL (e.g. `https://veyra-app.vercel.app`).
2. Go back to **Render** → your `veyra-backend` service → **Environment** → update `CLIENT_ORIGIN` to `https://veyra-app.vercel.app`.
3. Save changes and let Render redeploy once.

---

## Step 5: Verify Live App

1. Open your Vercel URL (`https://veyra-app.vercel.app`).
2. Register or sign in.
3. Check **Dashboard**, **Add Medicine**, **Schedule**, **Doctor Visits**, and **Document Locker**.
4. In **Settings**, click **Allow Alerts** and **Test Alarm** to enable browser notifications over HTTPS.
