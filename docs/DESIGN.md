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

**Loading is a skeleton, never a spinner.** While data loads, a screen shows its own layout in pulsing bones (`src/shared/components/skeleton.tsx`): real titles stay, only the data is stood in for. Each card or row exports its skeleton beside it, built on its own styles (`ProjectCardSkeleton`, `FeedRowSkeleton`…), and whole screens compose them (`screen-skeletons.tsx`). Spinners remain only inside a button while its action runs.

### UI11 — Mobile navigation
One floating bar at the bottom, on a soft lilac-to-peach ground with frosted white cards (prototype: `.impeccable/mocks/dash/glass.html`, chosen Dec 2026). The bar changes what it holds instead of being replaced: its contents crossfade with scale and blur (UI19 rules 2 and 3).
- **Home (the project list):** Home, Updates, a raised round **Review** button in the centre with a count of submissions waiting, Team, You. Home always shows, even with one project, because it holds the "needs you" banner. Its projects are ordered: those needing you first, then the rest, newest first within each. Needing you is yes or no, not how much, so cards don't reshuffle as counts change. For a contractor the centre button becomes the camera.
- **Inside a project:** the project tabs **Overview, Stages, Issues, Money, Documents**, each an icon above its label, with a pill behind the chosen tab. Stages carries the count waiting for review, Issues the open count. Tab content never animates (used dozens of times a day).
- The top of a project is the latest site photo with the name, address and an "On site" stamp, and a back arrow; a glass header with the name fades in once the photo scrolls away. At the top right, a ⋮ button opens a small menu: **Map** (the contractor's pin, or the owner's address until there is one, read-only) and **Project settings** (archiving, deleting and the like, still to build). The ⋮ crossfades to ✕, the card grows out of the button's corner with its rows following 40 ms apart, and the rest of the page dims (UI19 rules 2, 3 and 6); reduce motion keeps opacity only. No second tab bar at the top (Hick's law).
- The Money tab is hidden for anyone without money access (`can_see_money`).
- Activity is a "Recent activity" section on Overview, not its own tab.
- Reviewing a stage opens as a sheet over the project: large photos with server time and distance (UI14), the contractor's checklist, then "Ask for changes" and "Approve".
- On home, the bar is the tab bar of Home, Updates, Team and You, so it stays put between them. **Updates** lists what happened on every site, newest first, and each line opens the screen that shows what it is about: a paper added, reviewed or shared opens that paper; a request to see one opens the Documents tab where it is answered; a stage sent for review opens the review for the owner and the project for everyone else; issues, money and stage news open the project (their own tabs once built); someone joining or leaving opens Team. Its tab carries an orange count of updates someone else caused since you last opened it; it changes live as events land. Opening Updates reads them all: lines that were new keep a bolder title and an orange dot until you leave, and a screen reader says "New" first. Your own actions are never new. **Team** lists everyone on your projects once, with their role on each. A **bell** at the top right of home rings once when pressed and opens Notifications: only what needs the owner (stages to review, budget alerts, disputed payments).
- **You** shows the person's name large with their photo (an initial until photo upload exists) and phone number, then four pages: Account settings (the About you form, on purple, plus the name), Privacy (who sees what, read-only), Accessibility (the phone's text size and reduce-motion settings, with a link to change them) and About. Sign out is not a link: it is a **hold-to-confirm** button.
- **Hold to confirm** (`shared/components/hold-button.tsx`) guards actions that are hard to undo. Holding fills the button with its colour from the left, through a moving clip (UI19 rule 5); letting go early drains it; once full it pulses (rule 1) and acts. Screen readers activate it with a double tap. Use it for sign out, and for any later action like removing someone from a project.

### UI12 — Overview tab order
- **Owner:** "Needs your action" first (submissions to review, payment disputes, budget alerts, issues to close), then progress (current stage, share of stages approved), then money (spent against budget). The money card draws the budget as a course of blocks, one per stage and as wide as its share, filled by what is spent; the current stage is a course higher with an ink edge and a notch into a panel with its own ring, figures and what's left. The blocks fill left to right and the ring sweeps round the first time a project's card shows in a session only (UI19 rule 7); red marks any stage over its budget.
- **Contractor:** "Your next step" first (current stage, failed checks, rejected submissions to fix).

The owner's first question, "Do I need to do anything?", is answered in two seconds.

### UI13 — Icons
Lucide (the set gluestack uses), outline style throughout.

### UI14 — Evidence photos
Evidence photos and videos are shown large, with a strip showing the **server time**.
- **On site:** a photo taken within about 100m of the project (`distance_m`) gets an "On site" badge.
- **Further away:** it shows the distance in amber, for example "Taken 2.3 km from site".

This makes the hard-to-fake part visible without the owner reading any data (PRODUCT D31, D33).

**No photos yet:** a project card or hero with no site photos shows a flat grey line drawing of an unfinished building, with the "No site photos yet" chip, so it can never pass for evidence. The first time placeholders appear in a session, the drawing rises from the ground (a cover of its grey slides up, 900 ms). It is an app file in the public `app-assets` bucket (source in `supabase/assets/app-assets/`), not a user file.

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
- Code: `apps/mobile/src/features/auth/components/auth-screen.tsx`, `shared/components/block-mark.tsx`, `shared/components/form-controls.tsx`.

### UI18 — Owner setup on the team card
Picked by the founder from three prototypes (`.impeccable/mocks/decision/owner-team-card-v2.html`). Setup stays in the UI17 purple world. A white **team card** at the top shows what the team will see: the owner's initials, name and city, then the Project, Site and Contractor lines. The card is also the progress display, so there are no step tabs or "1 of 3" line:
- A finished line shows its value and a chevron; tap it to change that answer.
- The current line has a purple left bar on a concrete tint. Later lines say "Next".
- Contractor turns to the waiting tint ("Invite next") on the last step.
- Steps: About you (once per person, DM34), Name your project, Where is the site? (Google suggestions, then a map preview, DM35), then Invite your contractor. The back arrow and Android Back step back through setup before leaving it.
- Country is a row of radio chips. Europe changes the city label to "City and country". Date of birth is typed DD/MM/YYYY.
- Invited people see the same card read-only on their welcome, with their own line tagged "You".
- Code: `apps/mobile/src/app/new-project.tsx` (steps only), `welcome.tsx`; components `team-card`, `setup-screen`, `about-you-form`, `country-picker`, `site-search`; data in `features/account/repositories/owner-repository.ts` and `features/projects/repositories/project-repository.ts`.

### UI19 — Motion and interaction rules (compulsory)
Set by the founder. Every new or changed component is checked against all nine rules before it ships. If a rule doesn't apply, say why in one line. The shared pieces live in `apps/mobile/src/shared/components/motion.tsx`; use them before writing new motion.

1. **Pulse to confirm success.** When something is saved or finished, the element that changed pulses once: scale 1 → 1.03 → 1, plus a green tint `#E3F1E8` that fades. With reduce motion on, only the tint stays. (`Pulse`)
2. **Expand the same element.** New content grows out of the thing the person touched, so their eyes never lose it. For example, the address field's own white box grows to hold the suggestions and then the map. Never swap one card for a different one somewhere else. (`Reanimated LinearTransition`)
3. **Crossfade icons with scale + blur.** When an icon or label swaps (label ↔ spinner, chevron ↔ check), the old one leaves as opacity 0, scale 0.5, blur 4, and the new one arrives the reverse way. 200 ms ease-out. (`Crossfade`)
4. **Rubberband past bounds, then spring back.** Scroll views never hard-stop: `overScrollMode="always"` (Android stretch) and iOS bounce stay on. Anything draggable resists past its edge, then springs home: `{ duration: 400, dampingRatio: 0.8, velocity }`.
5. **Reveal with masks, not just fades.** Content that appears is uncovered by a wipe: a cover of the ground colour slides off it, or it comes out from behind a clipping edge. A plain opacity fade alone is not enough. (`Reveal`)
6. **Stage the focus, dim everything else.** While a person is busy with one thing (an open suggestion list, a sheet), everything else dims to 35 % opacity and comes back when they're done. (`SetupScreen dim`)
7. **The more it's used, the less it animates.** Used 100+ times a day (tabs, typing, scrolling, focus): no animation. Tens of times a day (presses, row taps): under 150 ms, scale 0.97 at most. Occasional (steps, sheets): standard, under 300 ms. Rare (first project, sign-up finished): the only place for a moment like the Block b mark (UI17).
8. **Fitts's law: big, close targets.** Every target is at least 48 dp. The main action is full width, at the bottom of the screen near the thumb. Small icons get `hitSlop`, not a bigger drawing.
9. **Hick's law: every extra choice slows people down.** One main action per screen. Secondary actions are text links. Show only the options this step needs; leave the rest for later screens.

Build motion with Reanimated (CSS transitions and animations first, shared values only for gestures), never core `Animated`. Use the `animate-expo` skill when building app components, and `animate` for web pages.

### UI20 — Project setup
Until a project is set up (PRODUCT D40), its card and Overview show setup instead of stages. Setup is drawn as the **footing**: five flat slabs under the build, one per step (budget, ownership, survey, drawings, permits). An empty slab is dashed, a set one is purple, and the one waiting on the contractor is orange. A slab set while you watch drops into place once (rare, so it may be felt). Setup ends when the budget is proposed, the papers are in, the contractor is invited and the site is marked (PRODUCT D40); from then on both people see the normal Overview, with anything still open (drawings to check, budget turns) as notes above the build. The owner's setup card lists the steps, each with who can see it (lock "Only you", eye "Contractor can see", person-check "Contractor approves") and its status, and holds one main action: the next step, then the invite. A papers screen is one section: each kind of paper is a card whose "Add file" opens that card into "Take a photo" and "Choose a file" while the rest dim (UI19 rules 2 and 6). A new file wipes in, a bar runs while it uploads, and the spinner crossfades to a tick. The budget card grows into its stage split; the budget and the drawings are approved by holding (UI11). Reduce motion keeps colour and opacity only.

### UI21 — Documents tab
Sections stack as glass cards; each paper is a row with a format tile (PDF, JPG, DWG) whose folded corner marks it as paper, and a locked paper shows a grey tile with a padlock and an "Ask to see" pill that crossfades to "Asked". The owner sees requests at the top as cards that pulse when allowed (UI19 rule 1). A paper's page leads with a large preview of the paper itself (a photo through `expo-image`, a PDF's first page in a WebView on iOS; Android's WebView can't draw PDFs, so it keeps the format tile), which wipes in over the tile and opens full screen on a tap, and three tools (View, Download, Replace); Replace opens the pick tiles in place (rule 2). Access is one switch per person whose padlock crossfades to an eye (rule 3). Drawing decisions are hold buttons: a ring fills around the icon while the fill wipes across, the label reads "Keep holding…", then a tick and a pulse with a success haptic; "Ask for changes" grows into a note while the holds dim (rules 2 and 6). The photo viewer is dark; pinch and drag rubber-band past the edges and spring back carrying the finger's speed (rule 4), double-tap zooms to the tap point, and one tap hides the controls. The add sheet is a native form sheet. Reduce motion keeps colour and opacity only.

### UI22 — Budget agreement
A deal card leads: the total ("On the table", then "Agreed budget"), twelve slabs coloured by whose move each stage is (green agreed, orange yours, outlined theirs) with a legend in words, and how far the latest amounts sit from the proposal. Each stage is a glass card that takes the orange "needs you" tint on your turn; the two people's faces give way to a tick when it's agreed (rule 3) and the card pulses once (rule 1). Tapping a stage opens the same card onto its history and one main action, "Agree to ₦X" (rules 2 and 5); "Suggest another amount" and "Ask" open the editor inside it while everything else dims (rule 6). Amounts people agree to are shown exactly (₦2,850,000), never rounded. The footer holds the next step near the thumb: what's waiting, then the hold to agree the whole budget (rule 8). Rows and slabs only answer the press or change colour (rule 7). Loading shows a skeleton of the deal card and rows.

### UI23 — Marking the site
The contractor marks the exact site once, on their first visit (DATA_MODEL DM43). Until they do, Overview leads with an orange "Mark the exact site" note, the home card says "Site to mark", and the drawings wait (one job at a time). The screen is a map centred on the owner's address (purple dot, labelled) inside a dashed 500 m limit; the map beyond it is a touch darker. The pin stays still while the map moves under it, the way map apps place a point. Holding the map lifts the pin with its shadow spreading and a dot left on the ground; letting go squashes and settles it with an orange ring and a light haptic. Past the limit the drag resists, the ring turns red, a warning wipes into the sheet with a firmer haptic, and on release the map springs back to the edge carrying the finger's speed (UI19 rule 4). The coordinates and the distance follow the pin with no motion (rule 7). "Use my location" springs the pin to the phone's position, or explains why it can't when the phone is far away. "Confirm site" is the one main action: on save the pin's dot crossfades to a tick, a green ring and the sheet's pulse confirm it (rules 1 and 3), and the sheet grows into "Site saved" (rules 2 and 5). The owner gets an update ("Kola marked the site, 140 m from the address") that opens the same map read-only. The map is six static Google tiles from the `places` function (zoom 17, so building outlines show; 640 px each, 2 across by 3 down, JPEG, no icons), drawn at one map pixel per dp so it is never stretched or blurred: about half a megabyte once per visit, no map SDK, so it runs in Expo Go. At this zoom the 500 m limit is wider than the screen, so the ring comes into view as the pin nears it. The app refuses a tile that isn't square, because the pin's coordinates depend on that scale. Screen readers nudge the pin about 5 m at a time with actions. Reduce motion keeps colour and opacity only. Code: `app/project/[id]/site.tsx`; components `site-map`, `site-pin`, `site-sheet`, `live-text`; `features/site/repositories/site-repository.ts`, `features/site/utils/site-geo.ts`, `infrastructure/location.ts`. Prototype: `.impeccable/mocks/site-pin/index.html`.

### UI24 — Errors under a field
A wrong or failed input is said in plain words right under the field or action it is about, with an alert icon so colour isn't the only sign (`shared/components/field-error.tsx`, used by every form; `ErrorLine` on purple wraps it). It rises from behind its own clipping edge, then nudges side to side once (300 ms), with an error haptic; each new message plays again. Screen readers hear it as an alert. Reduce motion: a 200 ms fade, no movement.

### UI25 — Site photos
"Photos" on Overview, after the money card: a camera tile first, styled as a viewfinder held up to the site (the latest photo blurred under a purple tint, four corners, a shutter), then the photos: the stage being built first, then earlier stages, latest first, then photos for no stage, newest first in each. Every photo shows, wherever it was taken. The owner and the contractor see the camera tile once the site is marked. Each photo shows its stage (the stage's icon and name), its day, and its time with "on site" or, in orange, how far away it was taken. The photo in front is full size; the ones behind sit a touch smaller and paler and come forward as you swipe, each picture drifting a little in its frame, and under the row a purple pill marks the photo in front, stretching out of one dot into the next as you swipe, while the dots shrink towards the ends so it's plain there are more. The row ends with a "See all" tile; there is no count, so Overview loads nothing extra for it. The first time a project's row shows in a session, the frames are unmasked left to right and the corners close in like a camera finding focus; after that only swiping moves it (UI19 rule 7). With no photos yet, the next frame draws a wall going up course by course, its roof still a dashed line. After the camera, the photo shows with the stage being built already chosen; that row opens in place into the earlier stages and "No stage" (a general photo of the site). Posting records where the phone is (the server works out the distance) and closes the screen at once: the photo waits where it will land, in the row and on Project photos, under a breathing skeleton marked "Posting…" while it uploads. Once it's up the skeleton lifts, the photo stays as the phone's own copy so it never flashes blank, and on Overview it pulses once with a white ring and a success tick. One that fails says so on the photo, and tapping it tries again. Every stage of the template has its own drawn icon (`stage-icon.tsx`), keyed by position. Project photos (from the ⋮ menu, "Arranged by stage", or "See all") groups every photo by stage (no stage last) or by day, newest or oldest first, and filters to on site or off site; photos sit in rounded 4:5 frames three to a row, and any filter change answers at once in the bar while the grid swaps to its skeleton for a beat (220 ms) and comes back, from the top, in the new order with a short fade. The list draws rows of three, not whole groups, so only what is on screen is drawn however many photos a stage has. A filter with nothing in it shows a missing-photo picture above what the filter means. The owner and the contractor get a round camera button in the bottom right corner, under the thumb.

**The photo viewer.** Tapping a posted photo, in the Overview row or on the Photos page, opens it full screen on black (`site-photo.tsx`). The small copy from the list shows at once, then the original sharpens in over it. Pinch, drag and double-tap to zoom (`zoom-image.tsx`), and a tap hides everything but the photo. A panel at the bottom gives where it was taken first (on site in green, or how far away in amber), then the server's time, the stage and who took it. Under that: Save to Photos, which saves the original (the icon crossfades to a spinner, then a tick, and the button pulses), and, only for the person who took it, Hold to remove (DATA_MODEL DM47). A photo still uploading, or one that failed, keeps its own tap: wait, or try again.

### UI26 — Who you are is set once
Your name, phone number, country and date of birth confirm who you are to your team, so once set, Account shows them as locked rows (a dashed outline and a lock, `locked-field.tsx`) under one line saying why and to contact support. Email, city and occupation stay editable. The database holds the same rule (DATA_MODEL DM46). A person keeps one avatar colour on every screen: purple, orange, green or grey, picked at random when they join and saved on their profile (DATA_MODEL DM47). A profile photo comes later and will sit over it. The country picker shows each country's flag.

## Post-MVP
- [ ] Dark mode (UI3)
- [ ] Logo by a paid designer (UI4)
- [ ] Translations: Pidgin, Yoruba, Hausa, Igbo (UI8, PRODUCT D14)
