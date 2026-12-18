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
2. Use the `animate-expo` skill when building it (`animate` for web pages). Reuse `apps/mobile/src/shared/components/motion.tsx` before writing new motion.
3. Honour reduce motion, and keep touch targets at 48 dp or larger.

When you start an agent to build UI, put these rules in its prompt.

## Writing code: compulsory

Every change to code (you, or any agent you start) follows these rules. Write it the way a senior React Native engineer would. When you start an agent to write code, put these rules in its prompt.

1. **Use the `ponytail:ponytail` skill at level full.** Make the smallest change that completes the task. Add no speculative options, wrappers or "for later" code.
2. **Modular, organised by feature.** One component or module does one job. Follow the layout and layers in *Code standards* below. Split a file when it does two jobs, not because of its length.
3. **Readable.**
   - Names say what a thing is, in the product's words (`project`, `site`, `owner`).
   - Small functions with early returns.
   - Comments only for the *why*, in one line.
   - Text people see lives in `src/strings.ts`; colours, type and radius live in `src/theme.ts`. No hex colour codes outside `theme.ts`.
4. **DRY and SOLID, applied with judgement.**
   - DRY: once the same rule or value appears a second time, it gets one home. Two pieces of code that only look alike but change for different reasons stay separate.
   - SOLID: one responsibility per module. Components take what they need through props, not whole objects. Depend on repository functions, never on Supabase directly.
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

## Code standards: compulsory

These apply to all existing and new code in `apps/mobile/src`. The aim: another developer or agent can find, read and change anything without a tour. When you start an agent to write code, put these standards in its prompt too.

### Folder layout

```text
src/
  app/              Expo Router screens only: arrange the steps, own navigation. No data access.
  features/<name>/  one folder per domain: account, auth, budget, documents, photos, projects,
                    reviews, setup, site, team, updates
    components/     that feature's UI
    hooks/          UI state and interaction logic (use-*.ts)
    services/       operations that coordinate several steps (e.g. camera, then a screen)
    repositories/   every Supabase call: queries, RPCs, storage, realtime
    types/          that feature's data contracts (*.types.ts)
    utils/          pure rules and mapping, each with a *.test.ts beside it
  shared/           used by two or more features: components/, hooks/, utils/
  infrastructure/   external clients and device APIs: supabase, sentry, location, file picker
  strings.ts        all text people see
  theme.ts          all colours, type and radius
```

- Create only the subfolders a feature needs. No empty folders, no `index.ts` barrels: import the file itself (`@/features/budget/utils/budget-rules`). Barrels make Metro load a whole feature and cause require cycles.
- Code used by one feature lives in that feature. When a second feature needs it, move it to `shared/`.
- `shared/` and `infrastructure/` never import from `features/`.
- Pure modules in `utils/` import each other with relative paths and the `.ts` extension, so their tests run under plain `node`. Add each new test file to the `test` script in `package.json`.

### Layers

| Layer | Does | Never |
|---|---|---|
| Screens (`app/`) | Lay out components, navigate, hold screen state | Call Supabase |
| Components | Render UI from props and callbacks | Query data |
| Hooks | UI state, subscriptions, external stores | Act as a repository |
| Services | Coordinate repositories, device APIs and navigation | Render UI |
| Repositories | Read and write data, throw the Supabase error | Hold UI logic or text |
| Utils | Pure functions: same input, same output | Touch the network or React |

Dependencies flow one way: `app` → `components`/`hooks` → `services` → `repositories` → `infrastructure`. `utils` and `types` can be used by any layer. Before writing a query, look for a repository function that already does it.

### Naming

| Item | Convention | Example |
|---|---|---|
| Files | kebab-case | `project-card.tsx`, `budget-repository.ts` |
| Components, types | PascalCase | `ProjectCard`, `ProjectSummary` |
| Functions, variables | camelCase, verb first for functions | `loadProject`, `projectMembers` |
| Hooks | `use` prefix | `useUploads` |
| Constants | UPPER_SNAKE_CASE | `LIMIT_M`, `MAX_BYTES` |
| Booleans | `is`, `has`, `can` prefix | `isBuilding`, `canReplace` |

- One name per concept, in the product's words. Never `data`, `item`, `temp` or `result` when there is a real name.
- Repository functions say what they do: `load…`, `list…`, `save…`, `approve…`.

### TypeScript

- No `any`. Use `unknown` when the type is genuinely unknown, then narrow it.
- No type assertion (`as`) where the type can be inferred or narrowed instead. When an assertion is needed (a Supabase select the generator can't type), make it once, in the repository.
- Literal unions for fixed values (`"owner" | "contractor"`); discriminated unions for states with different data.
- Define a type once, in the feature that owns it. Reuse it with `Pick` and `Omit` rather than writing a near copy.
- Exported functions that other features call have clear parameter and return types.

### Functions and components

- One job each. Early returns instead of nesting. A few parameters; pass an object rather than several booleans.
- Components take the values they need through props, not whole objects they half use.
- When a JSX block grows hard to follow, or repeats, extract a component. Do not extract one used once just to shrink a file.
- Aim for files under about 200 lines, but don't split a file that does one job just to hit a number.

### DRY, constants and configuration

- Once a rule, value, type or JSX pattern appears a second time, it gets one home. Code that only looks alike but changes for different reasons stays separate.
- No magic numbers or strings: name them (`const STEP_KOBO = 100_000; // round each line to ₦1,000`). Use `as const` for fixed lookup objects.
- Values mirrored in the database say so beside them: `// mirrored in migration 17: change both`.

### React and hooks

- Follow the rules of hooks. Derive values during render instead of storing them in state or computing them in an effect.
- Keep state as close to where it's used as possible. Memoize only where it saves real renders.
- Stable keys from data ids, never array indexes for lists that change.
- Every subscription, listener and timer is cleaned up in its effect's return.

### Imports

- Order: packages, then `@/…` sorted by path, then relative. One import per module.
- Use the `@/` alias, except inside pure `utils/` (see above).
- Remove unused imports, variables and dead code.

### Errors

- Repositories throw the Supabase error. Screens catch it and show `errorMessage(error)` (`shared/utils/error-message.ts`) in plain words.
- No empty `catch`, and no silent fallback that hides a failure (a fallback is fine when the comment says why).

### Refactoring

Read the code and its callers first. Change it in small steps, keep behaviour the same, reuse what exists, and run `npx tsc --noEmit`, `npx expo lint` and `npm test` after each step. Don't add an abstraction the code doesn't need yet.
