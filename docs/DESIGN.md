# Buildar — Design (MVP)

_Status: agreed 2026-12-16. Applies to the Expo app and the Next.js dashboard._

## Decisions

### UI1 — Brand feeling
Calm and trustworthy, like a bank app, with a small construction accent: one warm accent colour for "needs your action". The owner sending money is the one who has to trust it (PRODUCT D30, D31).

### UI2 — Who the design serves
On the mobile app the contractor wins on practical needs: high contrast, tap targets of at least 48px, few heavy images or animations. Contractors are on site in bright sun, with cheap Android phones and costly data. The owner wins on the web dashboard and on the owner's review and approval screens.

### UI3 — Light mode only
Light mode only in the MVP: it reads best in sunlight and halves design and testing work. Dark mode is post-MVP.
Exception: the sign-in flow sits on brand purple (UI17). That is a branded entrance, not dark mode.

### UI4 — Logo
The **Block b** mark (kit in `docs/logo/`, see its README; built by `docs/logo/make_logos.py`): a lowercase b built like a building, a solid block with a window, and the next floor being set on top. The lifted block is the stage waiting for approval, so it takes the "needs your action" colour (UI9).
- On light backgrounds: deep purple b, orange block.
- On deep purple: white b, yellow block.
- The wordmark "buildar" (lowercase, bold) is set in the system font for now (UI5), so it shows in each platform's own font. A brand font may replace it later. Pay a designer for a refined version only after the pilot shows demand (PRODUCT D38).

### UI5 — Fonts
The phone's built-in font for the app and dashboard: nothing to download, fast on cheap phones. A custom typeface only inside the logo.

### UI6 — Component library
gluestack-ui on NativeWind (Tailwind for React Native) in the Expo app. Tamagui is not used, because it is a second, competing styling system. The Next.js dashboard uses Tailwind with the same colour values, so mobile and web share one palette.
If NativeWind does not work on Expo SDK 58, fall back to plain React Native styles with one `theme.ts`, rather than holding Expo back.
**Fallback taken (Dec 2026):** stable NativeWind 4 is not verified on SDK 58 / React Native 0.88, and v5 is still a release candidate. The app uses plain styles plus `apps/mobile/src/theme.ts`. Move to gluestack when NativeWind 5 is stable.

### UI7 — Status colours
One meaning per colour, across the whole app:
- **Orange:** waiting on someone (needs your action).
- **Red:** a problem, rejected, disputed or over budget.
- **Green:** approved or confirmed.
- **Grey:** not started.

A colour is never shown alone: it always comes with a word or an icon, so it stays readable for colour-blind users and in sunlight.

### UI8 — Strings in one file
All user-facing text lives in one `strings.ts` (English only), with no translation library yet (PRODUCT D14). The existing sign-in screen is moved to it before more screens are built.

### UI9 — Colours
Adapted from a founder-picked palette (deep purple, bright purple, orange, yellow). Bright purple `#8C0DCE` is dropped: a second loud colour breaks the calm, one-accent rule (UI1).

| Name | Hex | Use |
|---|---|---|
| Purple | `#330072` | Brand: logo, text, main buttons, header (15.2:1 on white) |
| Orange | `#EC5F0A` | "Needs your action": shapes, bars, the logo's block (3.4:1, shapes only) |
| Orange text | `#C24E08` | Orange text and buttons with white text (4.8:1) |
| Yellow | `#F3B33E` | Only on purple: the logo's block on dark (8.2:1), and the focus border on purple screens (UI17). Never on white (1.9:1) |
| Concrete | `#F1F2EF` | App background |
| White | `#FFFFFF` | Cards and inputs |
| Cement | `#56636D` | Secondary text (6.2:1) |
| Joint | `#D3D7D2` | Borders and dividers |

Status (UI7), text on tint:
- **Waiting on you:** `#A9430A` on `#FDEDE3`, 5.3:1.
- **Problem:** `#B42328` on `#FBE7E7`, 5.5:1.
- **Approved:** `#1B6B3F` on `#E3F1E8`, 5.6:1.
- **Not started:** `#56636D` on `#E7E9E6`, 5.1:1.

Risks:
- **Kuda:** deep purple is close to Kuda Bank's brand.
- **Halloween:** purple with orange can read as Halloween. Keep orange small and the background neutral grey.

Not yet checked on a phone in sunlight. Live tuning sheet: `docs/palette.html`.

### UI10 — Shape and spacing
Slightly rounded corners (8–12px), roomy spacing, flat cards with thin borders and no heavy shadows. It looks calm without being playful, and draws fast on cheap phones.

### UI11 — Mobile navigation
The app opens on a Projects list, skipped when the person has only one project. Inside a project, bottom tabs: **Overview, Stages, Issues, Money, Documents**.
- The Money tab is hidden for anyone without money access (`can_see_money`).
- Activity is a "Recent activity" section on Overview, not its own tab.

### UI12 — Overview tab order
- **Owner:** "Needs your action" first (submissions to review, payment disputes, budget alerts, issues to close), then progress (current stage, share of stages approved), then money (spent against budget).
- **Contractor:** "Your next step" first (current stage, failed checks, rejected submissions to fix).

The owner's first question, "Do I need to do anything?", is answered in two seconds.

### UI13 — Icons
Lucide (the set gluestack uses), outline style throughout.

### UI14 — Evidence photos
Evidence photos and videos are shown large, with a strip showing the **server time**.
- **On site:** a photo taken within about 100m of the project (`distance_m`) gets an "On site" badge.
- **Further away:** it shows the distance in amber, for example "Taken 2.3 km from site".

This makes the hard-to-fake part visible without the owner reading any data (PRODUCT D31, D33).

### UI15 — Mockups before code
Before any app screens are built, clickable mockups of three screens are made as a web page to open on a phone:
1. Owner Overview.
2. Owner reviewing a stage submission.
3. Contractor posting evidence.

They use the agreed colours (UI9) and the logo (UI4).

### UI16 — Voice
Plain, short wording that speaks to the person:
- "Kola submitted Foundation for review", not "Submission #3 status: submitted".
- "You haven't approved this yet", not "Pending owner decision".
- Status names describe what is happening ("Waiting for your review"), never database words ("submitted").

Many users read English as a second language or read in a hurry on site, and plain wording translates more easily later.

### UI17 — Sign-in on purple
Asked for by the founder: sign-in and sign-up are three steps, one task per screen (phone, code, name), plus a welcome for invited people. Everything is centred on brand purple `#330072`.
- **The mark assembles.** The Block b mark sits above each step. Step 1 shows the column, with the block and floor as dashed outlines. Each step sets one more piece, and the name step finishes it with the yellow floor. The newly set piece drops in once (420 ms, no motion when reduce motion is on). This is the flow's one animated moment.
- **Type is smaller than in the rest of the app:** title 22, body 15, labels 13, inputs 18. The step line ("Step 1 of 3") sits under the form, not above the title.
- **Controls:** white inputs and a white button with purple text. Yellow marks focus. Muted text `#CFC4E6` (9.2:1), errors `#FFC9C4` (10.4:1).
- New and returning people use the same phone screen. Returning people skip the name step.
- Code: `apps/mobile/src/components/auth-screen.tsx`, `block-mark.tsx`, `auth-controls.tsx`.

## Post-MVP
- [ ] Dark mode (UI3)
- [ ] Logo by a paid designer (UI4)
- [ ] Translations: Pidgin, Yoruba, Hausa, Igbo (UI8, PRODUCT D14)
