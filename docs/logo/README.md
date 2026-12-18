# Buildar logo kit

The **Block b** mark: a lowercase b built like a building, with the next floor (the stage waiting for approval) being set on top. Decisions: DESIGN.md UI4 and UI9.

Rebuild the SVGs with `python3 docs/logo/make_logos.py`. The PNGs are rendered from them.

## Which file to use

| Where | File |
|---|---|
| On white or concrete | `svg/buildar-symbol.svg`: purple b, orange block |
| On purple | `svg/buildar-symbol-reversed.svg`: white b, yellow block |
| One colour only (print, stamps, embroidery) | `svg/buildar-symbol-purple.svg`, `-black.svg`, `-white.svg` |
| Mobile app screens | `<Logo />` from `apps/mobile/src/shared/components/logo.tsx` (mark + wordmark; `reversed` for purple) |
| Web header, documents | `svg/buildar-lockup.svg`, or `svg/buildar-lockup-reversed.svg` on purple |
| Next.js dashboard | `web/`: copy `favicon.ico`, `icon.svg` and `apple-icon.png` into `app/`, and the rest into `public/` |
| App stores, slides, social | `png/buildar-lockup-1712.png`, `png/buildar-symbol-1024.png` (and `-reversed` versions), `svg/buildar-app-icon.svg` |

The Expo app already uses `icon.png`, the Android adaptive icon (purple background, set in `app.json`) and the purple splash screen.

## Rules
- **Colours:** purple `#330072`, orange `#EC5F0A`, yellow `#F3B33E`. Yellow appears only on purple.
- **Minimum size:** 16px tall on screen, 6mm in print.
- **Clear space:** keep at least the width of the column (the b's stem) empty on every side.
- **Never:**
  - recolour the block to red or green (those mean problems and approvals, UI7)
  - put the mark on a busy photo without a purple or white tile
  - stretch it, rotate it, or add shadows or outlines
- **Wordmark:** "buildar", lowercase, bold, in the system font (SF on Apple, Roboto on Android, Segoe on Windows). The lockup SVGs use live text, so they look slightly different per device. The PNG lockups were rendered on a Mac (SF Pro).
