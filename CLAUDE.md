# Buildar

Docs: `docs/PRODUCT.md` (what and why), `docs/DATA_MODEL.md` (database), `docs/DESIGN.md` (UI).

## Building UI: compulsory

Whenever you create or change a UI component, screen or UI element (you, or any agent you start):

1. Read `docs/DESIGN.md`, especially UI19, the founder's nine motion and interaction rules. Go through each rule for the component and say in one line how it applies, or why it doesn't:
   - pulse to confirm success
   - expand the same element
   - crossfade icons with scale and blur
   - rubberband past bounds, then spring back
   - reveal with masks, not only fades
   - stage the focus and dim the rest
   - the more it's used, the less it animates
   - Fitts's law
   - Hick's law
2. Use the `animate-expo` skill when building it (`animate` for web pages). Reuse `apps/mobile/src/components/motion.tsx` before writing new motion.
3. Honour reduce motion, and keep touch targets at 48 dp or larger.

When you start an agent to build UI, put these rules in its prompt.

## Writing code: compulsory

Every change to code (you, or any agent you start) follows these rules. Write it the way a senior React Native engineer would. When you start an agent to write code, put these rules in its prompt.

1. **Use the `ponytail:ponytail` skill at level full.** Make the smallest change that completes the task. Add no speculative options, wrappers or "for later" code.
2. **Modular.** One component or module does one job. Screens in `src/app/` arrange the steps and own navigation. UI goes in `src/components/`. Data access and logic go in `src/lib/`, with no Supabase calls inside a component's JSX tree. Split a file when it does two jobs, not because of its length.
3. **Readable.**
   - Names say what a thing is, in the product's words (`project`, `site`, `owner`).
   - Small functions with early returns.
   - Comments only for the *why*, in one line.
   - Text people see lives in `src/strings.ts`; colours, type and radius live in `src/theme.ts`. No hex colour codes outside `theme.ts`.
4. **DRY and SOLID, applied with judgement.**
   - DRY: once the same rule or value appears a second time, it gets one home. Two pieces of code that only look alike but change for different reasons stay separate.
   - SOLID: one responsibility per module. Components take what they need through props, not whole objects. Depend on `lib/` functions, not on Supabase directly.
   - Abstract only after a real second use, never in advance.
5. **Accessibility, every time.**
   - Every image has alt text (`alt` or `accessibilityLabel`). A purely decorative image is hidden from screen readers.
   - Every control has a role, a label, and its state (`disabled`, `checked`, `busy`).
   - Touch targets are at least 48 dp.
   - Text can scale: use `minHeight`, never a fixed `height`, on anything that holds text.
   - Contrast is at least 4.5:1.
   - Errors are announced with `accessibilityRole="alert"`.
   - Reduce motion is honoured (UI19).
6. **Performance is not negotiable.**
   - No re-render a person doesn't need: memoize context values, and keep state as close to where it's used as possible.
   - Animations run on the UI thread with Reanimated (UI19), never with `setState` per frame.
   - Long lists use `FlatList` or `FlashList`, never `.map` inside a `ScrollView`.
   - Network calls are debounced where people type, cancelled or ignored when they go stale, and never repeated on each render.
   - Images are sized to how they're shown.
   - No new dependency for something a few lines can do.
7. **Senior engineering habits.**
   - Types are strict, with no `any`.
   - Errors are handled where data could be lost, and shown to the person in plain words (UI16).
   - Input is validated at trust boundaries (forms, Edge Functions); the database enforces its own rules.
   - New logic gets a small test.
   - Before saying something is done, run `npx tsc --noEmit`, `npx expo lint` and `npm test` in `apps/mobile`, and `supabase test db` if the database changed.
