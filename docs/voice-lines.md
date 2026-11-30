# What the voice says

*Decided with the founder 2026-11-29 (the conversation after
`docs/voice-and-receipts.md` was built). Steps 1–3 are live for everyone since
2026-11-29, not in the Lab (founder's call); see "What got built" at the end.
When this doc and the code disagree, the code wins: say so.*

You've named the voice and rated how loud it was. This records **its
argument**, and whether it won. The receipts count what you did; they have
nothing to set it against. This gives the losses, and so the one report nobody
else has: which line beats you.

Mockups (clickable rows at the bottom):
https://claude.ai/artifact/WR8M2sCHY15WhcE2Jxp918

## Rules

- **No new screens to collect it, and nothing that blocks a save.** Every ask is
  optional and rides on something already tapped.
- **Losses and wins use the same lines**, or the report compares nothing.
- **It's your record.** "Went 3 of 8", never "works" or "because". Every total
  says it's from the ones you logged. Nothing about the nervous system, and
  nothing that says the user got stronger (`docs/brand.md`).
- **A loss is a shrug.** "It won that one. Back at it?" No guilt, no percent.
- **Better means winning more often, never making it easier.** No "try lunch
  instead".
- **Private.** Never in a pod or a notification, like the rest of the voice. The
  privacy test in `services/__tests__/voice.test.ts` gets the new service added.

## The lines

| Id | Label | Reads in a sentence |
|---|---|---|
| `tired` | Too tired | "Too tired" |
| `later` | Later | "I'll do it later" |
| `skip` | Skip one | "Skip one, it's fine" |
| `dontwant` | Don't want to | "Just don't want to" |
| `notime` | No time | "Not enough time" |
| `other` | Other | their own text, 24 characters |

Placeholder wording until the founder writes the real ones (open question 1).
Ids are stored, so the words can change without touching history. Retire an id
rather than reuse it. Fixed order for now: moving the usual line to the front
would nudge people towards it.

## Where it's asked

| Moment | Where | Asked | Saved as |
|---|---|---|---|
| Starting | `OverrideStartSheet` (Workouts, Meditate) | "What's {name} saying?" above 1, 2, 3 | went |
| Bailing | The same sheet: with a line picked, Cancel reads "Not today. It won this one." | | lost |
| After | `RateSheet`, only if the start was 2 or 3 and nothing was picked at the start. Covers Done it | "What did {name} say?" | went |
| After, other apps | Hot & Cold's and Avoidance's rating sheets | Second pass | |
| A missed plan | A card on Today the next morning | "Yesterday's workout didn't happen." | lost, or not counted |
| The weekly review | `SkipReviewSheet`: "It was me" becomes "{Name} said" | "What got in the way?" | lost |

Details:

- **Start sheet:** a chip never starts anything; 1, 2 or 3 still does. Cancel with
  no line picked saves nothing, as now. If the taller sheet gets in the way, fold
  the row to one line that opens on a tap.
- **Rate sheet:** the row goes below the ratings, and the rating still saves.
- **Missed plan:** needs a plan with an app from last night's close-out
  (`getPlanForToday` for the day before) and `isPlanDone` false. Never for a
  plan whose app already has an argument logged that day. × closes it for good.
  "It didn't. Something real came up." saves nothing.
- **Weekly review:** the three "It was me" reasons become the lines. "It was the
  day" stays as it is, "Ran out of time" included: "No time" is the excuse, "Ran
  out of time" is the fact, and the user says which. Still one tap per app.
  With the switch off, the review is unchanged.
- **One ask a day per app** across all of these.

## What's stored

One doc per argument: `users/{uid}/lab_voice_lines/{id}` (add it to
`USER_SUBCOLLECTIONS` in `services/users.ts`; the rules wildcard covers it).

```ts
interface VoiceArgument {
  id: string;              // the session id when there is one, so a retry can't double it
  app: 'workouts' | 'meditate' | 'hotcold' | 'avoidance';
  line: LineId;
  text?: string;           // 'other' only
  outcome: 'went' | 'lost';
  source: 'start' | 'bail' | 'after' | 'plan' | 'weekly';
  date: string;            // local YYYY-MM-DD it was about
  at: string;              // ISO, when it was tapped
  start?: 1 | 2 | 3;       // the start rating, when there is one
}
```

Not on `CompletionLog`: a loss has no log, and wins and losses belong in one
place. The line picked on the start sheet travels with the session the way
`override` does (`WorkoutSession.override`, `MeditateSession.override`) and is
written when the session is rated.

**Weekly answers** are also written to `skipLogs` so the existing review keeps
working. A voice line is stored there as the nearest existing internal reason
(`too_tired`, `didnt_feel_like_it`, `dreaded`): `saveSkipReason` rejects ids
outside its taxonomy, and old readers must keep resolving them.

**Already stored and unread:** `overrideStarts` holds sessions started and then
thrown away. They're a loss of the other kind (it won after the start). Not used
in the first version; see open question 2.

## Counting it honestly

A pure, tested service, `services/voiceLines.ts`.

1. **A bail only counts as lost if that app has no session that day.** "Later" at
   noon and a workout at 5 is a win.
2. **The weekly answer never double-counts.** It's one loss for that app and week,
   and only when no bail or missed plan is already logged for it.
3. **A session rated 1 with a line picked still counts** as went.
4. A line gets a record at **5** arguments. Below that it's a list.
5. **A headline needs a real gap:** the line that beats you most must be at least
   5 arguments, lost at least half the time, and clear of your overall rate by 20
   points. The "all noise" line must be at least 8 heard and lost at most 1 in 5.
6. When it says it (after 5pm, one app): at least 5 of that line, and 70% or more
   in the group. Time comes from `at` for `start` and `bail` only: the others are
   tapped later.
7. Last 90 days, like the receipts.

Expect insights 1 and 2 after about a month. Say so on the screen rather than
fill it with something thin.

## The report

On Progress, under the receipts card, for the same switch. The boards in the
mockup, minus what didn't hold up:

- **The score:** You 33, {name} 13. "Most of the time." only when it's true
  (more than half). "From the 46 arguments you logged."
- **Its best line:** the headline, then every line with a bar: went / it won.
- **Also:** one or two of: the all-noise line, when it says it, how its argument
  changed since the month before.
- **Tap a line:** the record in order, when it says it.
- **Before 5 arguments in all:** the plain list, no claims.
- **Dropped:** "Arguing is where you lose". In the mockup's own numbers it was
  1 of 5 against "later" and 3 of 4 against everything else: the line was the
  problem. Any comeback finding has to be per line.

## Not in the first version

- **What you did about it** (comebacks). Worth it only if the lines turn out to
  vary. Where the app can see it, watch rather than ask: a shorter session than
  planned, a pod, a breath button.
- **"It's talking"**: a button on Today that takes the line and hands back your
  own record and answer before you decide.
- Breathing as an offered comeback.

## Open questions

1. **The six lines.** The founder's own words would be better.
2. **Ending early.** Meditate stores `ended_early` and "End early"; Workouts has
   no equivalent (a discarded one lands in `overrideStarts`). Ask "What did it
   say?" there too, as the voice's second job? Second pass.
3. **Where the report goes once there are two cards** on Progress.
4. Review wording: the founder's copy review marks "It was me" for removal; the
   handoff says keep. This replaces it only for the Lab.

## Build order

1. Lines, types, `services/voiceLines.ts` (counting rules) and jest tests.
2. Start sheet and rate sheet, behind Lab switch `voiceLines` (uses the name from
   the `voice` switch; without it, "the pull"). Bail saves.
3. Weekly review and the missed-plan card.
4. Stop. The founder uses it for two weeks. If the answers barely vary, don't
   build the report.
5. The report.

Verify per CLAUDE.md; ask before any simulator check.

## What got built (2026-11-29, steps 1–3, live for everyone)

`data/voiceLines.ts`, `services/voiceLines.ts`, `components/voice/LineChips.tsx`
and `MissedPlanCard.tsx`. Differences from the above:

- **Stored in `users/{uid}/voiceLines`**, since it isn't a Lab experiment.
- **The name:** naming the voice is still in the Lab, so everyone else reads
  "the pull" ("What's the pull saying?").
- **The start's line is saved when the session starts**, under the session's id.
  Throwing the session away or deleting it removes the argument too
  (`recordAbandonedStart`, `removeSessionRatings`).
- **"One ask a day per app" isn't enforced on the start sheet:** the row is
  optional and costs nothing. A missed plan isn't asked about when anything was
  already said that day.
- **"Other" needs typing,** so it's on the start and rating sheets only, not on
  the one-tap missed-plan card and weekly review.
- **After a bail,** the sheet says "“Later.” It won that one." with "Back at it?",
  which goes back to 1, 2, 3.
- **On the rating sheet** the question is "What did {name} say at the start?", so
  it can't read as being about stopping.
- **The counting rules** (`countedArguments`) are written and tested, and nothing
  shows them yet.
- **Privacy policy:** one line added and deployed.

## Step 5, the report (2026-11-29, Lab switch `voiceReport`)

Built ahead of the two-week trial at the founder's ask, so it can be seen with
demo data. `services/voiceReport.ts`, `components/progress/VoiceReportCard.tsx`,
on Progress under the top card. Every claim follows "Counting it honestly".
"Other" never counts as its best line or noise. Tapping a line opens a sheet.
The comeback card and "You gave yourself a C" aren't in it.

**Demo data** (Admin → Demo): `utils/seedReportDemo.ts` rates the demo sessions
and adds what the voice said, bails, plunges and Avoidance clears, so Your
receipts, Turned it up and this report all fill. Off removes all of it.
