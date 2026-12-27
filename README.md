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


## Altitude tape attribution

The moving altitude tape is an original implementation based on the visual conventions described in the [A320 Home Cockpit project](https://github.com/onatcakici/a320homecockpit), which is released under the MIT licence. This project reuses the general display concept, not its source files. See the upstream repository's `LICENSE` for its copyright and licence notice.
