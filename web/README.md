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

The altitude tape now uses an Airbus-style moving scale and green digital altitude window, informed by the visual conventions in the [A320 Home Cockpit project](https://github.com/onatcakici/a320homecockpit). The implementation here is original; no source files from that project are copied. The upstream project is MIT-licensed.
