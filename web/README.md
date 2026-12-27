# ATC365 PFD Phone Dashboard

Vercel-hosted phone viewer for the desktop PTFS PFD. The viewer receives speed, altitude and heading over Supabase Realtime Broadcast.

## Vercel setup
- Import this GitHub repository in Vercel.
- Set **Root Directory** to `web`.
- Framework preset: Vite.
- Add environment variables:
  - `VITE_SUPABASE_URL`: your Supabase project URL
  - `VITE_SUPABASE_ANON_KEY`: your Supabase anon/publishable key
- Deploy.

Enable Realtime in the Supabase project. Do not put a service-role key in Vercel or the desktop app.

## Local development
`npm install` then `npm run dev`.

The phone page subscribes to the broadcast topic `pfd-<8 digit code>` and listens for the `telemetry` event. This is a prototype pairing mechanism, not strong authentication; use a random code and do not post it publicly.

## Altitude display reference

The altitude tape uses the original `altTape()` canvas drawing routine from [onatcakici/a320homecockpit](https://github.com/onatcakici/a320homecockpit), adapted to this app's PTFS telemetry fields. The upstream project is MIT-licensed. Copyright (c) 2026 Onat Cakici. The MIT copyright and permission notice is included in `src/PFD.jsx`.
