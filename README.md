# ATC365 A320 PFD — npm/Electron prototype

Desktop prototype for reading PTFS values from OBS Virtual Camera.

## Starten
Vereist: Windows 10/11, Node.js LTS, npm en OBS Studio.

```bash
npm install
npm run dev
```

Start in OBS **Virtual Camera**. Selecteer daarna OBS Virtual Camera in de app en klik op Connect. Stel de OCR-vakken (x/y/w/h, waarden 0–1) af zodat ze over de snelheid-, hoogte- en koerscijfers in de OBS-video vallen.

## Huidige beperkingen
- Experimenteel prototype; geen exacte of gecertificeerde Airbus-displaykopie.
- De OCR-posities zijn voorbeeldwaarden en moeten voor jouw PTFS/OBS-layout worden gekalibreerd.
- Pitch en roll worden nog niet uitgelezen; het middeninstrument is voorlopig illustratief.
- OCR kan waarden missen of verkeerd herkennen. Niet gebruiken voor echte vluchtoperaties.

## Techniek
Electron, Vite, React, Tesseract.js, HTML/CSS/SVG.

## Live dashboard op je telefoon

Er is nu ook een Vercel-webapp in `web/`. Zie [LIVE-DASHBOARD-SETUP.md](LIVE-DASHBOARD-SETUP.md).

1. Maak een Supabase-project en zorg dat Realtime aan staat.
2. Zet in de root van dit project lokaal `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` in een `.env` bestand (kopieer `.env.example`). Gebruik uitsluitend de anon/publishable key.
3. Start de desktopapp opnieuw met `npm run dev`.
4. Deploy `web/` op Vercel met Root Directory `web` en dezelfde twee environment variables.
5. In de desktopapp klik je op **Maak telefooncode**. Open de Vercel-site op je telefoon en voer de 8 cijfers in.

De telefoonpagina toont momenteel de OCR-waarden voor IAS, altitude en heading. Pitch/roll worden nog niet uitgelezen.


## Altitude display reference

The altitude tape uses the original `altTape()` canvas drawing routine from [onatcakici/a320homecockpit](https://github.com/onatcakici/a320homecockpit), adapted to this app's PTFS telemetry fields. The upstream project is MIT-licensed. Copyright (c) 2026 Onat Cakici. The MIT copyright and permission notice is included in `src/PFD.jsx`.
