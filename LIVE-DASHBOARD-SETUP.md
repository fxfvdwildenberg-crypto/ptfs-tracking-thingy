# ATC365 PFD phone dashboard

The phone dashboard lives in `web/` and can be deployed separately to Vercel.

## Required Supabase configuration
Create/use a Supabase project and enable Realtime. Configure these values:
- Desktop app: create a local `.env` in the repository root with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Vercel: set the same two variables in Project Settings → Environment Variables. Set Root Directory to `web`.

Use only the Supabase anon/publishable key. Never use a service-role key in browser code.

## Flow
1. Run the Electron PFD and connect OBS Virtual Camera.
2. Enter the Supabase configuration in the desktop app's build environment.
3. Click "Maak telefooncode" to create an 8-digit room.
4. Open the Vercel URL on the phone and enter that code.
5. The desktop app broadcasts OCR values; the phone page renders them.

The 8-digit room code is a temporary convenience, not robust authentication. Do not share it publicly. This prototype has no server-side code expiry or user accounts.