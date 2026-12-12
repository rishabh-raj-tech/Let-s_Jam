# Let's Jam — Backend

Express.js + Supabase (PostgreSQL) backend for the **Let's Jam** mobile-first 2D arcade fighting game.

See [docs/API.md](../docs/API.md) for the full API contract.

## Local Setup

1. Install dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from your Supabase project settings.
   *(If left unset in `development`, the server uses an in-memory `local-fallback` store. In `production`, missing Supabase credentials will fail fast on startup.)*

3. Run the database schema:
   Open the Supabase SQL Editor and run [backend/supabase/schema.sql](./supabase/schema.sql).

4. Start the server:
   ```bash
   npm run dev
   ```
   The API will be available at `http://localhost:3001`.

5. Run tests:
   ```bash
   npm test
   ```

## Render Deployment

1. Push this repository to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com/), click **New +** -> **Blueprint** (or **Web Service**).
3. If using **Blueprint**, Render will automatically detect `render.yaml` at the repo root.
   If configuring manually as a **Web Service**:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Set the required environment variables in Render:
   - `NODE_ENV`: `production`
   - `SUPABASE_URL`: your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: your Supabase service role key (server-side only)
   - `CORS_ORIGINS`: comma-separated deployed frontend URLs (e.g. `https://lets-jam.vercel.app`)
5. Deploy and verify `GET https://<your-service>.onrender.com/api/health` returns `{"status":"ok","storage":"supabase",...}`.
