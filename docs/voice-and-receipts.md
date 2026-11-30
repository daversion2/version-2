# Your voice, and your receipts

*Decided with the founder 2026-11-28 → 30. Build steps 1–6 are in the Lab since
2026-11-29 (switches `voice` and `receipts`; see "What got built" at the end).
Try them on the founder's account, then decide on release. When this doc and the code disagree, the code wins: say so.*

Two features that fix the same problem: the 1–2–3 override ratings are stored
everywhere and used almost nowhere, and where they are shown they are just
numbers. **Your voice** lets each person name the voice that says "skip it" and
choose their own words for the three levels, so ratings read in their words.
**Your receipts** is a Progress card that reports effort in those words: how
much you put in and where you went looking for it, never how to make it easier.

Read `docs/brand.md` first. The rules that matter most here: the hard ones are
the point, not a problem to fix; wins get no applause; nothing claims the user
got stronger, only what it has felt like to them.

Mockups (claude.ai artifacts):
- Onboarding flow, clickable: https://claude.ai/artifact/Cspb7ttZ3Ad5tTd9sERYQW
- Progress card, three states: https://claude.ai/artifact/D4M8aUfpeyAuEWDt9b47gX
- Preset lists the founder approved: https://claude.ai/artifact/2RzpJPinvLvaX85baGoSFp

---

## Part 1: Your voice

### What the user picks

Three independent choices. **No packs**: the founder tried bundles and
rejected them; each choice stands alone.

1. **The voice's name.** One of the presets below, or their own words (24
   characters max). Default: "The pull".
2. **Words for "how hard was it to start?"** One preset set of three, or three
   of their own (16 characters each). Default: the first set.
3. **Words for "how hard was it to keep going?"** Same, separately. Default:
   the first set.

Plus an icon (see open questions). Everything is renamable any time from
Settings → Your voice, each with "back to default".

### The approved presets (final, founder 2026-11-30)

**Names**, in this order:

1. The pull (default)
2. The quitting voice
3. Inner B!?$&
4. The "skip it" voice
5. The excuse voice
6. The quitter
7. Inner quitter
8. Inner slacker
9. The "tomorrow" voice

**Start: how hard was it to start?** (1 / 2 / 3)

1. Easy / Took effort / Almost bailed (default)
2. Easy / Medium / Hard
3. Fine / Meh / Ugh
4. None / A few / A whole list
5. Fine / Meh / Hell no
6. Easy / Kind of rough / Brutal

**Keep going: how hard was it to keep going?** (1 / 2 / 3)

1. Easy / Some pull, I held / Wanted to quit (default)
2. Easy / Medium / Hard
3. Fine / Rough / Brutal
4. Light / Heavy / Dragging
5. Easy / Pushed through / Wanted to quit
6. Fine / Tough / Brutal
7. Easy / Had to dig / Almost stopped
8. Kept going / Thought of stopping / Wanted to stop
9. Fine / Hard / Hell
10. No quitting talk / Some / A lot
11. Smooth / Rough / Ugly
12. Easy / Gritted my teeth / Nearly quit
13. Fine / Struggled / Barely finished

Notes: "Hell no" and "Hell" are mild swearing; check the App Store age rating
before they ship outside the Lab. "Thought of stopping" is 18 characters, over
the 16 target; check it fits the rating buttons. Style the founder wants:
blunt, literal, how you'd actually say it. No metaphors or whimsy (weather,
couch, wall, gremlin, courtroom and "Gary" were all cut).

### Onboarding

Matches the clickable mockup. Six screens, inserted where the current
onboarding introduces the app (`components/onboarding/OnboardingSetupBeats.tsx`,
`services/onboardingSetup.ts`):

1. **What the app is.** "That 'I don't want to' is the pull of comfort." +
   the override + what you track, the two taps after each session, hard days
   count more. (Use the approved onboarding copy from
   `docs/handoff-brand-copy.md`.)
2. **What you're choosing.** "Most people have a name for that voice. Pick
   yours, then pick the words you'll tap to rate it." Shows a rating-sheet
   preview so they see where their words go; lists the three choices; "You can
   change any of it later in Settings."
3. **1 of 3: What do you call it?** The names, plus "Write your own".
4. **2 of 3: How hard was it to start?** The start sets as 1/2/3 chips, plus
   three "write your own" boxes.
5. **3 of 3: How hard was it to keep going?** Same.
6. **You're set.** The voice (icon + name) and both rating sheets filled in.

Every choice is pre-selected to the default, so tapping straight through
works. Existing accounts get the same three choices from Settings (and a
one-time card on Today could invite them; founder's call).

### Where the words show up

Storage stays 1–2–3 (`constants/resistance.ts`). Only the display changes, so
a rename instantly changes everything, history included, with no migration.

- **The rating sheets.** Today the words come from `START_LEVELS` and
  `KEEP_GOING_LEVELS[app]` (`label`, `sublabel`, `anchor`). With custom words
  set, the user's word replaces `label` and `anchor`; drop the `sublabel`
  (don't mix our explanation with their word). The questions themselves stay
  as they are, including Meditate's "How hard was it not to stop early?". One
  set of keep-going words covers every app.
- **Meals' day rating** (`MEALS_DAY_LEVELS`) is out of scope: Meals may be
  hidden, and it's a different question.
- **Toasts, Close out the day, Progress findings:** wherever copy names the
  pull or a level, use the user's words ("The quitting voice was loud after
  8pm", "11 'Almost bailed' days"). Lines with a `{name}` placeholder already
  work in the live-wording system (`services/appCopy.ts`).
- **Grammar:** names may or may not start with "the". Use the name exactly as
  stored; capitalise its first letter at the start of a sentence. Write copy
  so both "The quitter" and "Inner slacker" read right.

### Privacy (non-negotiable)

- **Never shared with a pod.** Pods share ratings; a pod member sees the
  standard words, never someone's custom name or labels. This keeps Pods free
  of user-typed text (Apple guideline 1.2; see `docs/pods.md`).
- **Kept off lock-screen notifications by default.** Notifications say "the
  pull"; a Settings toggle can opt in to the custom name.
- Free text can say anything (it's only shown to its owner); presets follow
  the brand (censored "Inner B!?$&" is fine).

### Data

On the user profile (`src/types/index.ts`, `User`), e.g.:

```ts
voice?: {
  name: string;                 // preset text or the user's own
  icon?: string;                // icon id, see open questions
  start: [string, string, string];
  keepGoing: [string, string, string];
  notify_with_name?: boolean;   // default false
};
```

Absent = defaults. The presets live in `src/data/voicePresets.ts`. Resolving
which words to show (preset vs custom vs default, sentence-start capitals)
goes in a tested service (`services/voice.ts`), not a screen: CLAUDE.md, put
logic where jest can reach it.

---

## Part 2: Your receipts (the Progress card)

Matches the mockup's three states. It sits at the top of Progress
(`screens/Progress/ProgressRedesignScreen.tsx`) and replaces the bland friction
chart there for Lab users.

**A normal month:**
- Headline: "{n} days you didn't feel like it." / "You went anyway, every
  one." (a day with any rating of 2 or 3). The founder may cut the second line
  if it reads as applause.
- **The wall:** the month as a calendar of squares, darker = harder (that
  day's highest rating), empty days outlined, future days dashed. The key uses
  words (the user's start labels), not numbers. A dark month is a good month.
- **Where you went looking for it:** 2–3 findings, one sentence each, in the
  user's words, framed as effort: "Your hardest starts were 6am workouts. You
  did 9 of them." / "Meditation is still your hardest start, three months in.
  You haven't dropped it." / "The pull is loudest after 8pm. You went anyway 6
  times." Never "try lunch instead".
- **Turned it up** (second pass, see open questions): "6 times you picked
  harder than last time", with chips.
- One deadpan number line: "Hard starts: 11 this month · 7 last month."

**When it gets comfortable** (weeks of mostly 1s): "Mostly easy this month…
Suspiciously comfortable." + "Turn something up?" with a few concrete offers
(longer sit, raise a goal, add something you keep putting off) and "Not this
week".

**Too early:** "Not enough to go on yet", with a progress bar to 10 rated
sessions. Never state a pattern from thin data.

**Findings logic** (a pure, tested service, e.g. `services/receipts.ts`):
group rated sessions by app, time of day, day of week and "day after a skip";
a finding needs enough ratings in its group (start at 10) and a real gap from
the user's own average; pick the 2–3 strongest; phrase each as effort put in.
All from data already stored (rating, `override_rated`, timestamp, app).
Everything is "your record", never "you got stronger" (brand guardrails).

---

## Open questions (decide while building)

1. **The icon.** Agreed: each voice gets a small drawn icon, ideally with
   three moods (calm, annoyed, loud). Not decided: a fourth onboarding choice,
   or set automatically from the name and changed in Settings? Until there are
   drawings, use one placeholder.
2. **"Turned it up"** needs new logic: spot a session harder than the last
   comparable one (a longer sit, a colder plunge, a heavier top set, more
   sessions than the weekly goal, a cleared Avoidance item). Suggest a second
   pass after the rest works.
3. **The second headline line** ("You went anyway, every one.") — keep or cut.
4. **Existing users:** a one-time card on Today inviting them to name their
   voice, or Settings only?

## Build order

1. Presets + `services/voice.ts` + profile field + jest tests.
2. Settings → Your voice (all three choices, back to default).
3. Rating sheets use the words (Lab switch `voice`, `useLab('voice')`).
4. Onboarding screens (behind the same switch).
5. `services/receipts.ts` + tests, then the Progress card (Lab switch
   `receipts`).
6. "Turned it up", once the founder has used the rest.

Verify per CLAUDE.md (jest green, tsc at the baseline); ask before any
simulator check.

## What got built (2026-11-29)

Steps 1–5. Where it differs from the spec, or had to choose:

- **Onboarding:** with `voice` on, its first screen replaces `intro` and `why`,
  and the choosing screens replace `ratings`. "Twice" and "practice" stay, so
  the flow is 11 screens (8 without it). See it with Settings → Replay intro.
- **"After each session, two taps"** became "Each session, two taps": a session
  started in the app asks the start question as you start.
- **Hot & Cold** asks the same start question, so it uses the start words too.
  So does Avoidance, for the forecast and the rating (founder, 2026-11-29).
- **Notifications toggle: not built.** No notification names the voice in app
  code, so a switch would do nothing. They never use the custom name.
- **"The pull" in live copy:** the comeback pop-up swaps in the name when its
  text opens with "The pull". Close out the day and the toast use the words.
- **Findings** read the last 90 days of start ratings, need 10 in the group and
  0.3 above the user's average, and only ever report harder-than-usual. Time of
  day uses only sessions rated live. "Day after a skip" became "back after two
  or more days with nothing rated": skips are stored per week, not per day.
- **Receipts** also count Hot & Cold and cleared Avoidance ratings. Meals don't.
- **"Not this week"** is kept on the phone for 7 days.

Step 6, "Turned it up" (`services/turnedUp.ts`, part of the `receipts` switch):

- **Harder than what:** their best of the four weeks before, not the session
  before, so bouncing back doesn't count. Nothing to compare = nothing claimed.
  A day counts once per thing. The line says "picked something harder".
- **Counts:** a longer sit or breathwork session (whole minutes), a colder
  plunge (as shown), a heavier top set per lift, a Monday-to-Sunday week past
  the goal, and an Avoidance task cleared that was forecast or rated a 3.
- **Never:** NSDR, a hotter sauna, assisted machines.
- **Goals** are today's, since past goals aren't stored.
- Six chips at most, one per thing, newest first. Shown in the normal and
  comfortable states when there's at least one.

The open questions, answered by the founder (2026-11-29): **no icon** for the
voice; **the headline's second line is gone** ("You went anyway, every one.");
**existing users get a one-time card on Today** (`VoiceInviteCard`, gone once
opened, closed or a voice is saved); Avoidance uses the chosen words.
