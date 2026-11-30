# Neuro-Nudge — Claude Code Context

## Open work — read `docs/backlog.md` first

All open and unfinished work lives in [`docs/backlog.md`](docs/backlog.md)
(Now / Next / Later / Done). Read it before starting a session's work. When you
leave something unfinished, or ship something listed there, update it in the
same commit. Don't keep task lists in this file.

## Verifying a Change

Run these before saying a change is done. There is **no `lint` or `typecheck` npm
script** — invoke the commands directly.

```bash
npm test              # jest — must be fully green
npx tsc --noEmit      # 3 pre-existing errors are expected (listed below)
```

**Jest is the real gate. It is clean today, so any failure is a regression you
introduced** — fix it rather than adjusting the test to match new behaviour,
unless the behaviour change was the point.

**Known-good `tsc` baseline — do NOT try to fix these, they are pre-existing:**

| File | Error |
|---|---|
| `src/screens/Home/MantraScreen.tsx:312` | array-style `ViewStyle` not assignable |
| `src/screens/Settings/EditProfileScreen.tsx:121` | `InputField` missing required `label` |
| `src/services/firebase.ts:2` | `getReactNativePersistence` not exported |

Any error beyond those three is yours. If the count changes, say so explicitly.

*Was four until 2026-09-18. `HowItWorksScreen.tsx:178` left the list when the
screen was deleted — it described the app as Challenges / Practices / Programs,
which is two archived features and a renamed one. Explanation now lives in the
per-screen ⓘ intros (`data/screenIntros.ts`, `ScreenIntro`, `FeatureInfoModal`).*

### What the tests actually cover

`jest.config.js` sets `roots: ['<rootDir>/src']` and
`testMatch: ['**/__tests__/**/*.test.ts']` — **`.tsx` is excluded by that
pattern**, so components and screens are not unit-tested at all. Coverage is
collected only from `src/services/` and `src/utils/`.

The practical consequence: **put logic in a service or util, not in a screen.**
That is not a style preference here — it is the difference between code that can
be tested and code that cannot.

Firebase is replaced wholesale by hand-written mocks in
`src/services/__mocks__/` (`firestore.ts`, `firebaseApp.ts`, `firebaseAuth.ts`).
If you use a Firestore SDK function that isn't mocked yet, add it there — the
test will fail with an unhelpful "not a function" until you do.

## Checking a Change On Screen (ask first)

**ALWAYS ask the user before running any Maestro flow, the `ui-test` skill, or
the `ui-verify` agent. Never launch one on your own initiative — not even when a
change obviously touches a screen, and not as part of a longer task.** Say what
you'd run and why, then wait for an explicit yes.

Two reasons this needs permission rather than a heads-up:
- The flows drive the **iOS simulator signed in to the user's real account** and
  assert against whatever data that account already holds.
- Only one simulator exists, so a run seizes it and can take minutes.

Once approved:
- The `ui-test` skill covers the environment quirks (iOS accessibility labels
  gain a leading comma; text selectors are full-string regexes; tab-bar taps).
  Read it before writing a selector — each quirk cost several failed runs to find.
- Existing flows live in `.maestro/` (see `.maestro/README.md`).
- A **JS-only change needs no rebuild** — Metro fast-refreshes it into the
  running app, so edit and re-run the flow.

Jest proves the functions are right; this proves the assembled app renders.

## Running the App

This app uses native modules (Google Sign-In, etc.) and **cannot run in Expo Go**.

**To start the simulator:**
```bash
npx expo run:ios
```
This compiles the full native iOS build. Takes a few minutes the first time; faster on subsequent runs.

**If the native build already exists and you just need the bundler:**
```bash
npx expo start --dev-client
```
Then open the app manually from the simulator.

Do NOT use `npx expo start` + press `i` — it will crash with a `TurboModuleRegistry` / `RNGoogleSignin` error because Expo Go doesn't include the native modules.

## Pushing to the Live Production App (OTA Update)

When the user says "push to production", "push to live", "ship this", or similar — this means an **EAS OTA (over-the-air) update**, NOT an App Store submission.

OTA updates push the JS bundle directly to users' devices without going through App Store review. Users get the update automatically on their next app launch. This works for any change that is pure JavaScript/TypeScript (screens, logic, data, styles). It does NOT work for native module changes.

**Command:**
```bash
eas update --branch production --message "description of what changed"
```

This builds and uploads iOS + Android bundles simultaneously. Takes ~30–60 seconds. No confirmation needed — just run it.

**Do NOT use:**
- `eas build` — this creates a full native binary (for App Store submissions only, takes 15–30 min)
- `eas submit` — this submits to the App Store for review

EAS project: `neuro-nudge-v2` (account: `jonnymcfadden1528s-organization`)
Dashboard: https://expo.dev/accounts/jonnymcfadden1528s-organization/projects/neuro-nudge-v2/updates

## Deploying Firebase

**Deploy Cloud Functions:**
```bash
firebase deploy --only functions
```

**Deploy Firestore indexes:**
```bash
firebase deploy --only firestore:indexes
```

**Deploy security rules:**
```bash
firebase deploy --only firestore:rules
```

**Deploy Storage rules:**
```bash
firebase deploy --only storage
```

**Deploy several at once:**
```bash
firebase deploy --only functions,firestore:indexes,firestore:rules
```

Functions deploys first run `npm --prefix functions run sync-core`
(firebase.json predeploy), which copies `src/utils/meditation/` into
`functions/src/meditation-core/` and the voices, backgrounds and chime into
`functions/meditation-assets/`, and `src/services/podMath.ts` into
`functions/src/pod-core/`. Edit the originals, never the copies; a jest
test fails if the committed copies drift. `composeSession` needs the
`ANTHROPIC_API_KEY` and `ELEVENLABS_API_KEY` Firebase secrets.

Firebase project ID: `version-2-4afa1`

If not authenticated: `firebase login`

## Firestore Data Model

**Per-user data** lives under `users/{uid}/<subcollection>`:
`habits`, `challenges`, `completionLogs`, `reflections`, `skipLogs`,
`skipReviews`, `proofPoints`, `worksheets`, `challengeStats`,
`challengeFailureLogs`, `comebackLogs`, `cravingLogs`, `avoidanceTasks`,
`programEnrollments`, `programBadges`, `rewardMessages`, `ruleState`,
`shownTidbits`, `whyProfile`.

**Global, mostly read-only** top-level collections:
`challengeLibrary`, `neuroscienceTidbits`, `rules`, `programs`,
`rewardMessages`, `funFacts`.

**Server-written** (only Cloud Functions write them):
`composeUsage/{uid}` — Compose's monthly minutes allowance (`{ month, minutes }`;
held when a session starts, given back on a decline or failure). The owner
may read it; only the function writes it. It lives outside `users/{uid}` on
purpose: the user's own subcollections are client-writable.
`pods/{podId}` (+ `members/`, `reactions/`) and `podInvites/{code}` — pods
(`docs/pods.md`, `functions/src/pods.ts`). Members read their pod; each member
updates only their own member doc; everything else goes through the pod
functions. `podInvites` is server-only, as are `pod_id` and `pod_push_history`
on the profile. End-to-end checks: `scripts/emulator/` (Firebase emulator,
`demo-` project).

**Storage** (`storage.rules`, deny-all for clients): `users/{uid}/compose/{id}.mp3`,
written by the `composeSession` function and played through the tokened URL
on the owner's `lab_compose` doc. `deleteAccount` clears `users/{uid}/`.

**The rules footgun:** `firestore.rules` wildcards
`users/{userId}/{subcollection}/{docId}`, so a **new user subcollection needs no
rule change**. A **new top-level collection does** — add it to `firestore.rules`
and deploy, or reads succeed locally and fail only in production.

New queries that combine a `where` with an `orderBy` usually need an entry in
`firestore.indexes.json` plus a deploy.

## Seeding Data — write path to production

There is no staging project. **Anything that seeds writes to real production
Firestore.** Never run a seeder without the user explicitly asking.

- Prefer the **in-app admin seeders** (Settings → Admin), which are admin-gated
  and append-only — this is the intended path for tidbits.
- `scripts/*.ts` are standalone equivalents with their own Firebase app. They
  work, but bypass the in-app guards.
- `src/utils/seed*.ts` holds the shared seeding logic; `src/data/*SeedData.ts`
  holds the content.

## Git

Solo repo. **Commit and push straight to `main`** — no feature branches, no PRs,
unless the user asks for one.

**Standing instruction (founder, 2026-11-23): once a change is done and
verified (jest green, tsc at the known baseline), merge it to `main` and push
the OTA update (`eas update --branch production`) without asking.** If a
session has to work on another branch, fast-forward `main` to it first. Note
in `docs/backlog.md` which OTA a change shipped in. This covers JS-only changes;
native changes still need a store build, and Firebase deploys and seeders
still need an explicit ask.

## Tech Stack
- React Native 0.81 + Expo SDK 54 (custom dev build, not Expo Go)
- React 19, TypeScript 5.9 (`strict: true`)
- Firebase JS SDK v12 (Firestore, Cloud Functions, Auth)
- Google Sign-In (native module)
- Expo Notifications (push), Reanimated 4, React Navigation 7
- Jest 30 + ts-jest; Maestro for UI flows

## Key Directories
- `src/screens/` — All app screens, grouped by tab (`Home/`, `Progress/`, `Practices/`, `Settings/`, …)
- `src/components/` — Feature-grouped components; **`common/` holds 21 shared
  primitives** (`Button`, `Card`, `InputField`, `Dropdown`, `Slider`,
  `StepFlowShell`, `FeatureInfoModal`, …). Check here before building a new one.
- `src/services/` — Firestore service functions; the tested layer
- `src/utils/` — Pure helpers (dates, haptics, alerts) + seeding logic; also tested
- `src/hooks/`, `src/context/` — `AuthContext`, `ToolsContext`, `useRuleSurfaces`
- `src/navigation/` — `RootNavigator` → `MainTabs` → per-tab stacks
- `src/data/` — Static content: habit templates & library, override tactics,
  metric families, worksheet templates, micro-exercises, mantras, seed data
- `src/types/` — TypeScript interfaces (`index.ts`, `navigation.ts`)
- `src/constants/theme.ts` — Colors, Fonts, FontSizes, Spacing, BorderRadius
- `functions/src/index.ts` — All Cloud Functions (scheduled + triggered)
- `firestore.rules`, `firestore.indexes.json` — Security rules and composite indexes
- `.maestro/` — UI flows (see the ask-first rule above)

## Conventions

- **Always style from `src/constants/theme.ts`.** Hardcoded hex has leaked in
  (`#D32F2F`, `#2E7D32`, …) — don't add more. If a colour is genuinely missing,
  add it to the theme.
- Reuse `src/components/common/` primitives rather than re-implementing them.
  Note `InputField` requires a `label` prop.
- Services take `userId` explicitly and return typed results; screens call
  services, they don't reach into Firestore directly.
- Match the copy voice of surrounding screens — see the docs below.

## Experiments go in the Lab

Admin → Lab holds experiments only `is_admin` accounts can see. When the user
wants to "try" or "play with" something, build it there, not straight into a
production screen. `src/screens/Lab/experiments.ts` explains how to add one:
- **Switch** — changes an existing screen; branch on `useLab('id')`
  (`src/hooks/useLab.ts`), which is always false for non-admins.
- **Screen** — standalone, opened from the Lab; load it with `require()` inside
  the registry entry so it never runs at app start.
- **Route** — something with its own route, like a full-screen mini-app
  registered in `RootNavigator` with `getComponent`. The entry's `open`
  dispatches to it. **Workouts** works this way. See `docs/mini-app-contract.md`
  ("What got built") for how a mini-app hands a finished session back to Today.

**New micro-app from an idea:** use the `build-micro-app` skill
(`.claude/skills/build-micro-app/`). It writes a spec sheet to
`docs/micro-apps/<id>.md`, then builds the app in the Lab and wires it like Meals.

The Lab screens load lazily via `getComponent` in `AdminStack.tsx`. Don't import
from `screens/Lab` at the top of any file that loads at startup. Experiments
write to their own `users/{uid}/lab_*` subcollections, never global collections.
They ship over the air like any other change.

## Docs — what's current vs. historical

**Current, safe to build from:**
- `docs/no-generic-habits-micro-apps.md` — the active direction (2026-10-24): no
  generic/custom habits; the micro-apps (Meditate, Workouts, Meals, growing
  deliberately) plus the friction/resistance rating are the whole product; one
  unified dashboard on Home
- `docs/three-sections-today.md` and `docs/apps-first-today.md` — still describe
  the live Mind / Movement / Meals layout and the apps-first mechanics, but their
  "habits support underneath" framing is superseded by the doc above
- `docs/habit-library-audit.md`, `docs/challenge-library.md`, `docs/tidbit-audit.md` — content inventories
- `docs/backlog.md` — the open-work list
- `docs/launch-review.md` — what the 2026-11-02 launch review left for the founder (deploys, store build, decisions)
- `docs/micro-apps/` — one spec sheet per micro-app built with `build-micro-app`
- `docs/pivot-checklist.md` — the ordered checklist for finishing the move off habits
- `docs/go-live-checklist.md` (stale — rewrite is on the backlog)
- `docs/app-overview-user-facing.md` — the product in the user's own words
- `docs/brand.md` — brand and voice (2026-11-27): "Do hard shit most of the time",
  "the pull" (of comfort) as the enemy, override as the move, the voice rules. Write new copy
  to it. The founder edits the live version in a Claude doc; this file is a synced copy
- `docs/voice-and-receipts.md` — spec (2026-11-30): name your voice + choose your rating
  words (approved presets), and the effort-based Progress card. Not built yet
- `.maestro/README.md`, `.claude/skills/ui-test/SKILL.md`

**Personal, not in the repo:** `docs/todo.md` is the user's own running notes
and is git-ignored. It may exist on their machine and not in a fresh clone —
don't cite it as a source of truth, don't edit it, and don't act on it unless
they bring it up. (Older entries in `go-live-checklist.md` still quote it.)

**Historical — describes earlier structures, do not treat as current intent:**
- `RESTRUCTURE_PLAN.md`, `APP_OVERVIEW.md`, `TESTING.md` (a hand-run QA
  checklist from an older feature set), `possible_roadmaps/`, `program-drafts/`
- `docs/habit-template-unification.md` — superseded 2026-10-24 by
  `docs/no-generic-habits-micro-apps.md`. Its type-merge work
  (`HabitDefinition`) already landed and is harmless; don't build the rest
  (template builder, custom-habit creation UI, the merged Library screen).

When a doc and the code disagree, the code wins — say so rather than
"fixing" the code to match a stale plan.
