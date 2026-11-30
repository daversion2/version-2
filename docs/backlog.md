# Backlog

The one shared list of open work. **Read this before starting a session's work.**

How to use it:
- Each item: a bold one-line title, the date it was added, and enough context
  to start without digging. Link to the design doc rather than repeating it.
- Move items between sections as priorities change. When something ships,
  move it to **Done (recent)** with the date and commit, and trim Done to
  roughly the last month.
- When a session leaves something unfinished, add it here before stopping.
- Design thinking lives in its own doc (e.g. `mini-app-backlog.md`). This file
  only holds the next action and a link.
- `docs/todo.md` is the founder's personal, git-ignored notes. It is separate
  from this file.
- **Now / Next / Later** are the pre-launch punch list — fixes, polish, and
  things that must be true before launch. **Features** (below) is a separate
  list of new capabilities to build, not required for launch. Keep an item in
  whichever list actually describes it; a feature that becomes launch-blocking
  moves up into Now/Next/Later instead of staying in Features.

---

## Now

**Founder: switch off four notifications in Admin → Rules** *(added 2026-11-28)*
Decided in the copy review (Claude doc "Neuro-Nudge copy review"). Turn these
rules off; don't delete them, because `seedDefaultRules` re-adds any rule whose
name is missing: "Journey day 0: first check-in tonight", "Journey day 7: week
one recap", "Journey day 28: the science said 2–4 weeks" and "Challenge failed
encouragement". Their seeds in `src/services/rules.ts` came out in 126d47f, so
a fresh environment doesn't get them either. While in Admin → Rules, also
update the live text of "Comeback check-in", "Push opt-in ask" and "Comeback
nudge" to the new seeds (`docs/handoff-brand-copy.md`), and check Admin → All
wording for overrides of the changed `<Copy>` lines.

**⏰ Founder, at your laptop: pull, then deploy pods and ship the OTA** *(added 2026-11-27, redone the same day)*
The first attempt ran from an out-of-date checkout: checked 2026-11-27 03:35
UTC, production has `deleteAccount` but no `createPod`/`joinPod` (404), and the
Lab shows no Pods switch on the phone. From the repo root:
```bash
git pull origin main
git log --oneline -1   # must show e9ac0d1 or newer
firebase deploy --only functions,firestore:rules
eas update --branch production --message "Pods (Lab): partner or small group"
```
Then open the app, wait ~20 s, force-quit, reopen: Lab → Switches → **Pods**.
A cloud session with the `version-2` environment can confirm both afterwards
(it can reach the functions and Expo's update server). It can't run either
command itself: no Firebase login in the cloud, and no Expo token saved (one
can be added as a Network secret for `api.expo.dev`). Delete this item once
Pods shows up.

**Download landing page: point the domain at it** *(added 2026-11-25)*
`hosting/index.html` is a one-page, benefit-led site whose only job is App Store
downloads (old support index moved to `hosting/support.html`). Live at
https://version-2-4afa1.web.app since 2026-11-25, with a real Today and rating
screenshots and old Squarespace URLs redirected (`firebase.json`). Still to do:
- **Point www.neuro-nudge.net at it:** add the domain in Firebase Console →
  Hosting, copy the DNS records to the registrar (keep any MX records), then
  cancel the Squarespace site plan. Check App Store Connect's Privacy Policy and
  Support URLs use `/privacy` and `/support`.
- **Proof section:** add the App Store rating and one or two real user quotes
  (the page has none; nothing was invented).
- **Two blemishes in the keep-going screenshot** (`hosting/img/keepgoing.jpg`):
  the rating sheet's note reads "Workouts · From Workouts." and the third answer
  is cut off ("Wanted to quit, kept g…"). Fix in the app, then recapture.
- **Google Play button** once Android relaunches; an "email me when Android is
  out" sign-up would need a small backend.
- Design mockups and the copy history are in `mockups/landing/` (v3 is the
  shipped page).

**Terms of Service: lawyer review** *(added 2026-11-25)*
`hosting/terms.html` is live at `/terms` (old `/terms-and-conditions` redirects
to it). It is a plain-language draft rebuilt from the old Squarespace terms,
which only covered the website; it adds the app, accounts, a health disclaimer
and liability limits. Not yet reviewed by a lawyer. Missing on purpose: a
governing-law clause (the old terms had none; the founder must choose),
payment/subscription terms (none found), and AI-generated content (add to both
terms and privacy when Compose goes live).

**Finish checking the reorganized Meditate on screen** *(added 2026-11-23)*
Seen working in the simulator with a throwaway session, then deleted: the icon
opening the home, first-time and "Same as last time" cards, Do it's question,
Done it from the home, Create from Other sessions, Week, a day, Progress's
tabs, a length edit (10 → 12 min), Discard on back, deleting a rated session
(ring, streak and XP back to where they started), and a live 1-minute timed sit
started from Create that survived an app restart, showed Ready to log, and
saved with both ratings. Not seen: the In progress card, Do it from the home's
top card running a session, paced or guided sessions, the NSDR add-a-recording
card, the no-bell warning, a guided session's locked length, and the day view's
"Logged after" label. Flows 17c and 19c were updated but not rerun. Ask before
`ui-verify`.

**Finish checking past-workout edits on screen** *(added 2026-11-23)*
Seen working in the simulator with throwaway sessions, then deleted: Edit from
Progress → Sessions, a Week day and a record; a run 20 → 30 min (set, length,
Week time and cardio all follow); add, remove and edit a set; Discard on back;
deleting rated workouts (ring, streak and XP back to where they started). Not
seen: an exercise's Recent sessions, Summary's Edit sets, a circuit's add and
remove round, a workout logged with only a day and length, and a later session
regaining a PR badge (covered by jest). Ask before `ui-verify`.

**Re-record "How to use Meditate": Begin is now Do it** *(added 2026-11-23)*
Meditate's footer changed (see Done): **Do it · N min** replaced **Begin**,
**Done it** replaced "Log a past session", and the calm question is gone. The
published tutorial (`content/videos/how-to-use-meditate/plan.json`,
`src/data/tutorials.ts`) still narrates "Tap Begin" and its capture step
targets `"Begin · .*"`. Update the plan's narration and selectors, then
re-run the neuro-video skill (needs the simulator and ElevenLabs, so on the
founder's machine). The reorganized home (2026-11-23) changes it further: the
icon opens a new home, and the setup form moved to Create.

**Finish checking the reorganized Workouts home on screen** *(added 2026-11-22)*
Seen in the simulator with no history: next-workout card, Week, Progress,
Create, Done it's workout switching, and Do it reaching the start question.
Not seen: Resume, test due, in a phase, no workouts, a week with real sets,
or saving anything. Flows 11, 12 and 14a were updated but not rerun. Ask
before `ui-verify`.

**Check exercise swaps on screen** *(added 2026-11-21)*
Built, not seen running (see Done). In a live workout: Swap beside Skip
before the first set (gone once a set is logged), the sheet (reason chips,
suggestions, Search all exercises, "Back to …" when already swapped), the
"Instead of …" line under the name. Done it: the swap row per exercise
re-fills its sets. Afterwards: "1 swap" on History, the hollow dot and
legend on the substitute's Best set chart, "Swapped for …" in the original's
Recent sessions, and after the same swap twice in a row, "Put … in <workout>"
on the summary. Ask before `ui-verify`.

**Check Close out the day and Craving Crusher on screen** *(added 2026-11-20)*
Both became their own apps (see Done); nobody has seen them running. Close out
the day: Today's row opens its home (tonight, tomorrow's plan, last 7 nights,
evening reminder); the three beats; a D or F (or nothing logged) offers the
small plan; next morning Today's plan card says "After coffee, I'll do
Workouts" with Start, and goes once that app has a session. Craving Crusher:
Today's row opens its home; Ride it out opens the old ride, and Done/close
comes back to the home with this week's counts updated. Today: five rings fit
(thinner strokes), the legend reads Close out / Cravings, and each ring fills
toward its goal. Apps (admin): both
under On your Today; remove and add each back; removing Close out the day asks
first and turns the reminder off. Ask before `ui-verify`.

**Start with one app, earn the rest** *(added 2026-11-20)*
New users pick one app in onboarding instead of getting all three, and are
offered a second once they've earned it. Mockup approved in direction by the
founder: https://claude.ai/artifact/UFiDq1rMPFQwzqzA4aKG5x (7 screens). The
founder's calls:
- **Meditate is the default pick**, labelled "Easiest way in". Meals is listed
  last, as "For tracking food".
- **The second app is earned: 5 rated sessions in the start app.** Nothing
  about whether the ratings went up or down (see the Done item "The effort is
  the reward"). Shown once on Today as a sheet ("Five times you sat down
  anyway", the five ratings, friction overcome in XP, "Ready to train it
  somewhere new?"). "Not now" hides it for good.
- **A plain Apps screen, not an "app store"**: Your apps, then Add another,
  each with what it is and where the override shows up; a detail page sets
  the weekly goal and has Add to Today. Reached from a "More apps" row on
  Today and from Settings.
- Cross-app pieces (combined streak, week grid, most consistent) only show
  with 2+ apps. Existing accounts keep all three.

Build order:
1. **First fix the known gap:** Progress and the app pages still show
   switched-off apps, and the friction card counts them (see "Check the new
   onboarding on screen"). With one app as the default, that becomes what
   every new user sees.
2. Onboarding: the "apps" screen becomes pick one (sets `start_app`, hides the
   other two in `hidden_apps`); the goals screen sets that one app's goal.
3. Today with one app: one large ring, the More apps row; hide the cross-app
   pieces below 2 apps.
4. ~~The Apps screen and per-app detail~~ built 2026-11-20, open to
   everyone the same day (see Done). Left: decide whether Settings → Apps and
   weekly goals stays alongside it or goes.
5. The earned prompt: count rated sessions in the start app (logic in a
   service, tested); a `seen_intros` flag for shown/dismissed.

**Check "the effort is the reward" copy on screen** *(added 2026-11-20)*
Not yet seen running (Maestro needs a yes first). Look at: onboarding screens
3–4 (new picture: six uneven bars and "Friction overcome"); the ⓘ on the
rating sheets ("The effort is the training"); the toast after a rating (no
"first two weeks" line); the app pages' To start / To keep going rows (a level
only, no "down from"); the first-rating explainer; Today's ⓘ intro. Today's
intro kept its keys (`intro.today.*`), so an older copy-editor edit there
would still show the old "both should fall" line: check Admin → All wording.

**Check Workouts' Log on screen** *(added 2026-11-11)*
Live (OTA 2ee549fe), not yet seen running (Maestro needs a yes first, and
a real check needs a real save). On the Workouts page: Log beside Start opens
"Log to this week" with what you usually log (last time's numbers, Same on the
top one) and search; a row opens the entry sheet filled in; saving lands on
Today with both ratings; the session shows on This week and in History.

**Check the override, twice, on screen** *(added 2026-11-11, reworked 2026-11-20)*
The founder has used the two ratings since 11-11 and they work; the
2026-11-20 rework (see Done) changed the second question and hasn't been seen
yet. Look at: Start opening "How hard is it to start?" with the new answers;
Finish asking Workouts "How hard was it to keep going?" and Meditate "How
hard was it not to stop early?"; Done it asking start then keep going, with
"Change" going back; a session logged 2+ days late asking keep going only;
the app pages' "Your override · last 7 days" rows (To start / To keep going);
the ⓘ ("Your override, twice") and onboarding's first two screens.
If any old wording still shows, it was edited in the copy editor: those
edits win over the code (see Done).

**Relaunch on Google Play with a new Android build** *(added 2026-11-21)*
`app.json` is ready: Android is 2.3.0 with its own runtime, so iOS stays on
2.2.0 and keeps getting OTAs. Keep `android.runtimeVersion` until iOS ships a
new binary. The microphone permission is gone, and the name, OTA timeout and
notification icon are fixed. Still to do:
- Add the Android app in Firebase, save `google-services.json` at the repo
  root, set `android.googleServicesFile`, and upload an FCM V1 key to EAS.
  Don't set the path before the file exists: the build will fail.
- Build, confirm the EAS keystore matches Play's upload key, and upload to
  Internal testing. Add Play's app signing SHA-1 to Firebase for Google Sign-In.
- Test on a real Android phone, including guided audio with the screen locked
  (the background-audio patch is iOS-only).
- Consider `android.blockedPermissions` for the template's storage and
  `SYSTEM_ALERT_WINDOW` permissions, which the app doesn't appear to need.
- Replace the exercise photos and steps (below), then redo Play's App content
  forms and listing.

**Work through `docs/launch-review.md`** *(added 2026-11-02)*
The app-wide launch review fixed everything small (see Done). What's left is
there, most important first: deploy rules, functions and hosting; **Sign in
with Apple** (App Store guideline 4.8: a launch blocker, not a redesign
detail) plus `app.json` permission and name fixes for the next store build;
live rule copy in Admin → Rules; then product decisions.

**Check the new onboarding on screen** *(added 2026-11-01)*
Built and green in jest, not yet seen running. It needs a throwaway signup
(**writes to production; ask first**), or Settings → Replay intro on an admin
account. Look at: the four screens; switching an app off (gone from Today's
rings, rows, pages and week grid); "Today's plan" saying start with the chosen
app until its first rating; the rating explainer on that first sheet; the
reminder prompt and the 9 PM notification. On an older account: the one-time
goals sheet. Two known gaps: Progress and the redesign's app pages still show
switched-off apps, and the friction card counts them.

**⚠ Replace the exercise library's photos and steps: they're likely copyrighted** *(added 2026-11-01)*
**Blocks launch/charging.** On
2026-11-01, 200 exercises from free-exercise-db went into Workouts (commit
a9d04c3). Their 400 photos (`assets/exercise-library/`) and their steps
(`steps` in `src/data/exerciseLibrary.ts`) were taken as public domain. They
aren't safe to ship. free-exercise-db labels its own repository public domain
(Unlicense), but:
- its maintainer says they don't know where the images came from or whether
  they're royalty-free: "use at your own risk" ([issue #2](https://github.com/yuhonas/free-exercise-db/issues/2),
  [#13](https://github.com/yuhonas/free-exercise-db/issues/13)). In Aug 2026
  they proposed replacing the images with placeholders.
- the upstream project, wrkout/exercises.json, says in its CONTRIBUTING the
  images "have been scraped off the internet" and advises against commercial
  use. A reverse image search points to Bodybuilding.com, whose terms forbid
  reuse without written permission ([issue #305](https://github.com/wrkout/exercises.json/issues/305)).
  Others suspect ExRx.net.
- the steps read like Bodybuilding.com's text ("This will be your starting
  position"), so treat them as copied too.

Names, body parts, equipment and kinds are plain facts and can stay. **They
went out in an OTA on 2026-11-01** by the founder's call: the founder is the
only user and it's all testing. Every OTA ships `main`, so replace them before
anyone else gets the app. The plan (founder's call, not yet started):
1. Delete `assets/exercise-library/` and `src/data/exerciseLibraryImages.ts`.
   Stop the import script downloading photos and copying `instructions`.
2. Give each of the 200 its own spec in the style of `src/data/exerciseDemos.ts`
   (start position, end position, up to 3 cues), written fresh. The app then
   shows them as text, like core exercises without art. `howToFor` in
   `workouts/components/exerciseHowTo.ts` already falls back to a spec, and
   the art test then needs to cover every built-in again.
3. Optional, later: generate house-style art for them with the existing
   pipeline (`content/exercise-art/README.md`). At $0.134 an image that's about
   $55 for 400, plus redos, and the founder approves each one.

Related, lower risk: that art pipeline sends these same photos to the image
model as **pose references** for the core 59 (it copies only the body
position). Decide whether to keep doing that before launch.

**Fresh-account walkthrough + account deletion** *(added 2026-09-05)*
Nobody has tried a brand-new account since the 2026-10-11 changes: onboarding
now renders through `<Copy>`, plus the new nightly close, Today's plan card and
the friction card's empty state. Run it in the simulator with a throwaway
signup: onboarding → first check-in → celebration → close out the day → next
day's plan on Today. Then test Settings → Delete Account end to end. It calls
the `deleteAccount` Cloud Function, and both app stores require it to work.
**This writes to production. Ask before running (see the Maestro rule in
CLAUDE.md).**

**Check the new Today on screen** *(added 2026-10-31)*
The last item in Phase 1 of `docs/pivot-checklist.md`. The rest of Phase 1
(the habit leaks) is done. Run `ui-verify`, asking first. Check:
- the rating sheet after a session, and the rating showing on the app's page
  (now: the two-line button anchors fit, the ⓘ opens above the sheet, and
  the toast's override line is readable before it fades)
- the celebration
- pull to refresh on Overview
- Meditate's end bell still ringing
- Progress without its habit sections

**Apple-style redesign, phases 2–4** *(added 2026-10-31)*
An Apple-simple look for the whole app. **Everyone's look since 2026-11-01**
(OTA): `App.tsx` applies it at every launch unless an admin has Lab →
"Classic look" on (`services/redesignPref.ts`, key `nn.classic`). That switch
is the escape hatch while the classic branches exist; step 5 deletes both. The design is
20 screens on a claude.ai canvas: https://claude.ai/artifact/AR5aQji6PnQTb7zmLLxryG.
Phase 1 (foundation) is built:
- theme tokens plus the `REDESIGN` values in `constants/theme.ts`, applied at
  startup by `utils/redesign.ts`
- shared pieces in `components/common/`: `ListGroup`/`ListRow`,
  `SegmentedControl`, `Stepper`, `BottomSheet`, `ProgressRing`/`AppRings`

Next:
1. Look at Phase 1 on screen with the switch on (ask first). Greys and corners
   change everywhere; check nothing reads wrong. Fonts stay the brand's: the
   founder tried the system font and reverted it (2026-10-31).
2. Phase 2: Today as one scrolling list with `AppRings`, then Progress,
   Settings, the rating sheet and Close out the day. **Today is built**
   (`components/homeRedesign/TodayView.tsx`; HomeScreen picks it with
   `isRedesignOn()`), along with the per-app pages it opens
   (`screens/Home/AppPageScreen.tsx`, route `AppPage`). Both still need an
   on-screen check. Their charts reuse the old dashboard's pieces (`DotTrend`,
   `ServingsHeatmap`, `DayDots`), which are still teal-only. **Progress and
   Settings are built too**:
   - `ProgressRedesignScreen`: friction first, then History (W/M/6M per app,
     from `services/appHistory.ts`), the phase card, and the calendar.
   - Settings: the redesign branch inside `SettingsScreen.tsx`.

   Shared header: `common/LargeTitle`. Today and AppPage still draw their own
   copy of it; switch them over. **The rating sheet is built**
   (`homeRedesign/RateSheet.tsx`; HomeScreen swaps it in for QuickLogSheet
   and both share `rateQuickLog`). It has not been seen on screen, because
   that needs a finished session. **Close out the day is deferred to D3**: its
   content (habit chips, "you showed up for N habits") changes when nightly
   planning moves to app sessions, so redesign it once, together with D3.
   Weekly goals are in Settings now (Apps and weekly goals, 2026-11-01).
3. Phase 3: restyle Meditate, Workouts and Meals onto the shared pieces.
   **Meditate is done** (2026-11-01): every
   screen, to the canvas's "Inside Meditate" boards. `meditateStyle.ts` is
   the redesign's text styles now; the start screen is a large title,
   `SegmentedControl`, `ListGroup` choice rows with a check mark and a
   `Stepper`, with only Begin pinned (the calm question moved into the
   scroll); the pacer is the dark teal room (`MeditateNight` in the theme);
   History and Settings are grouped lists. Still old-style and shared with
   the other apps, so left for their passes: `miniapps/PastSessionSheet` and
   `miniapps/WeeklyGoalPicker`. Founder looked and approved it on screen
   (2026-11-01). **Meals is done too** (2026-11-01, not yet seen on screen), to the
   "Inside Meals" boards. Meals' in-app accent is now its blue
   (`AppColors.meals`), matching its ring, instead of the Fuel amber. The day
   is a large title, a white score card with an In progress / On target /
   Off target badge and dashed-or-filled tags, and plates as grouped-list rows
   (score on the right, "+ Add" when empty); Close out the day is pinned. The
   picker has Cancel / title / Save in its header, pill chips, and a white
   verdict footer with "Didn't eat"; Clear / Delete moved to the bottom of the
   list. The shared `Stepper` gained a `tint` prop. Wording the Maestro Meals
   flows assert was kept ("Averaged 74 · …", "Breakfast: Tap to log",
   "56 · target 70+"), but the flows that tap Save or the chips by position
   haven't been rerun against the new layout. Meditate and Meals went out
   OTA on 2026-11-01 (383972e).
   **Workouts, pass 1 done** (2026-11-01, 063e70d, live OTA; not yet seen on screen): the
   three canvas boards plus everything they share. `workoutsStyle.ts` is the
   redesign's text styles (accent stays teal: white on the orange fails
   contrast); home is a large title ("Start a workout"), the phase card,
   "Your workouts" and the actions as grouped lists; the set screen puts the
   exercise name large on the grey, 44pt set pills, the step-up offer and the
   weight/reps as white panels (`NumberStepper` gained `layout="row"`), the
   plan as a grouped panel; the rest sheet has a grabber and a big light
   countdown; the summary has a check badge, stat tiles, record rows and
   "What you did" as a panel. Maestro flows 11, 12, 14a now wait for "Start a
   workout" (was "YOUR WORKOUTS") and 11 taps "Build a workout" (was "New
   workout"); not rerun. **Pass 2:** the ~25 other Workouts screens and
   modals (history, stats, phases, builder, preview, picker, editors,
   settings, weekly volume, tests) inherit the new `ws` look but still carry
   their own old font styles; move them onto `TextStyles`/`ListGroup`, plus
   `PhaseStatusCard` toward the canvas's featured card. Then
   `miniapps/PastSessionSheet` and `miniapps/WeeklyGoalPicker`.
4. Phase 4: sign-in, and restyling the new four-screen onboarding (built
   2026-11-01) onto the shared pieces. Sign in with Apple needs a native build.
5. ~~Flip it on for everyone~~ (done 2026-11-01). Then delete the classic
   branches (old dashboard, `QuickLogSheet`, `ProgressScreenClassic`,
   Settings' old branch) and the "Classic look" switch.

Decide before Phase 2: dark mode (not designed yet). Separately, Garet (the
primary brand font) has never actually loaded: its files are commented out in
`App.tsx`, so text set in it falls back to the system font. Add the font files
and uncomment them to fix it.

## Next (pre-launch)

**Website hero headline** *(added 2026-11-28)*
`hosting/index.html` still says "You know what to do. Now actually do it."
Waiting for the founder's clean tagline (2026-11-29).

**Full-codebase review: 36 verified findings, in three batches** *(added 2026-11-21)*
Ten agents reviewed the codebase in five areas; a skeptic per area tried to
refute each finding, and 5 were thrown out. Security came out clean: no way
to make yourself admin, every client collection has a rule, deleteAccount
covers `users/**`, `composeUsage` and Storage, no API keys in the repo. Line
numbers are as of commit 2820450.

*Batch 1: data a user can lose (do first)*
- **Meals overwrites a day after a failed load** (`meals/MealsContext.tsx:103`).
  `reload()` puts habits and the week's days in one `Promise.all`; if either
  fails, `days={}` and prefs are defaults, yet logging is still allowed, and
  the save replaces the real day (and prefs) with only the new plate. Fix:
  `Promise.allSettled` like MeditateContext, a `loaded` flag, block day/prefs
  writes until loaded.
- **Meals: a past day left open across the Monday rollover shows empty, and
  editing it overwrites the doc** (`meals/MealsContext.tsx:149`). `dayFor`
  only looks in this week's `days`. Fix: look in `pastDays` too, or pop the
  Meals stack when `today` changes; never save a day not loaded.
- **Meals close screen follows the context's `today`**
  (`meals/MealsCloseScreen.tsx:38`): resumed after midnight, it closes the
  new empty day and yesterday is never closed. Fix: pass the date as a route
  param fixed when the screen opens.
- **Close out the day across midnight saves to the next day**
  (`screens/Nightly/NightlyApp.tsx:106`, `services/nightlyClose.ts:267`).
  `today` is recomputed each render, so the flow reloads and saves under
  tomorrow; the plan never shows and the night reads as skipped. Fix: freeze
  the day when the flow starts; consider an "evening day" helper (before
  04:00 counts as yesterday) in `utils/date.ts`.
- **Workouts: starting a phase after a failed load** overwrites edited
  template workouts and can create a second active phase
  (`workouts/PhaseSetupScreen.tsx:81`). Fix: `await ensureLoaded()` first;
  hide Phases while `loadError`.
- **Workouts: retrying Finish after a timed-out save erases the new PRs**
  from the saved session (`workouts/components/useFinishWorkout.ts:55`): the
  retry compares against records that already include it. Fix: keep the
  first attempt's PRs on the draft and reuse them.
- **Rating sheet can be dismissed mid-save** and a failed save loses the
  rating (`homeRedesign/RateSheet.tsx:141`). Fix: ignore backdrop/close
  while saving, or keep the target so it can reopen.
- **Avoidance can import the old list again** when the main load failed,
  duplicating tasks (`avoidance/AvoidanceContext.tsx:166`). Fix: hide the
  import offer until a load succeeds.

*Batch 2: numbers that come out wrong*
- **Close out the day counts ratings, not sessions** (`nightlyClose.ts:182`,
  `isPlanDone` ~261): "N of goal", the plan suggestion and "plan done"
  disagree with Today's rings (unrated meals, a cancelled rating sheet). Fix:
  share Today's counts (`buildHomeDashboard` rings / `perApp`).
- **Stored streak is cut to the loaded window** (`homeDashboard.ts:602`):
  Meals loads 90 days and check-ins 120, so a longer streak is rewritten
  shorter. Fix: never lower it when the run reaches the oldest loaded day
  (treat the edge as unknown), or load back past `currentStreak`.
- **Craving Crusher raises the streak and can fire a milestone**
  (`cravings.ts:86`, `updateWillpowerStats`), then the next day's sync resets
  it. Fix: award XP with `adjustWillpowerPoints` only, or count Craving
  Crusher in `activeDays` (a product call).
- **Deleting a check-in rewrites the streak from completion logs only**
  (`progress.ts:257`). Fix: skip `recalculateUserStats` for `app:` logs.
- **Progress counts a session rated after midnight on two days**
  (`progress.ts:524`, `appSessionsByDay` drops session-id pairing). Fix: use
  `ratingRefs` like `buildHomeDashboard`, plus a test.
- **Craving pings scheduled after they were cancelled** fire after the ride
  ends, the first time permission is asked (`CravingCrusherScreen.tsx:256`).
  Fix: after the await, cancel the ids if the screen left 'away'.
- **`logCravingSession` isn't atomic** (`cravings.ts:78`): a failure after
  the craving log is written invites a retry that logs it twice. Fix:
  best-effort XP after the log, or a client-made id.
- **Overlapping Today loads can drop a just-made rating**
  (`HomeScreen.tsx:476`). Fix: a load sequence ref, latest wins.
- **Meals catch-up marked as asked before it can be shown**
  (`HomeScreen.tsx:636`): a Workouts rating sheet at the same time swallows
  it. Fix: stamp `handed_off_at` only when it's actually shown.
- **Workouts: a session started before prefs load has no unit**
  (`WorkoutsContext.tsx:467`), so a kg user's weights can be read as lb.
  Fix: cache the unit on the device and stamp every new session.
- **Workouts: editing a set rebuilds records from this device's loaded
  sessions only** (`weeklyVolume.ts:525`), and logged sets rewrite today's
  `log_<date>` doc from a possibly stale copy (`WorkoutsContext.tsx:557`).
  Multi-device only. Fix: re-read before rebuilding / building on it.

*Batch 3: later (performance, cost, polish)*
- **Load sizes grow with history:** Today re-reads up to ~1,500 docs per
  focus (`homeDashboardLoad.ts:40`) with no staleness check
  (`HomeScreen.tsx:551`); Workouts reads up to 5,000 sessions per open
  (`WorkoutsContext.tsx:244`); Meditate and Hot & Cold read everything
  (`labMeditate.ts`, `labHotCold.ts`); Progress reads all completion logs
  (`ProgressRedesignScreen.tsx:83`); each ride reads all craving logs
  (`CravingCrusherScreen.tsx:172`). Fix: date-bounded queries, a staleness
  stamp like Progress's, summary docs for all-time totals.
- **Workouts saves with no timeout** spin forever offline and never update
  the screen (`WorkoutsContext.tsx:401`: workouts, phases, tests). Fix: the
  optimistic + `withTimeout` pattern `changeSession` already uses.
- **Compose cost caps** (admin-only today; fix before it opens): deleting a
  session mid-render refunds its minutes (`functions/src/compose.ts:253`),
  declines refund too, and there's no character cap on the script before
  voicing (`utils/meditation/claude.ts:45`). Server writes can also recreate
  `composeUsage`/`users` docs after deleteAccount (`compose.ts:254`, push
  budget claim).
- **deleteAccount skips old social collections** (teams, duoStreaks;
  `functions/src/index.ts:645`) though privacy.html promises full removal.
  Check production for data first.
- **Hourly crons scan all users** (`functions/src/index.ts:38`); remove the
  archived micro-commitment one, bucket push users by hour.
- **Signing out and back in turns server pushes off silently**
  (`notifications.ts:71`). Fix: a `push_enabled` preference that survives
  sign-out.
- **Clear Account misses `overrideStarts`** (`users.ts:251`).
- **Skip-review answer failure** is an unhandled rejection with no message
  (`habits/SkipReviewSheet.tsx:63`).
- **Craving ride's close button** has no accessibility label
  (`CravingCrusherScreen.tsx:329`).

**Device checks on a real phone** *(added 2026-09-05)*
Named-day scheduling, schedule-aware streaks, adherence and the archive screen
are live, but only jest, `tsc` and `expo export` have checked them. Two
paths have never been tried:
- *A reminder actually firing.* Day-scheduled habits schedule one weekly
  notification per chosen weekday. `toExpoWeekday` in
  `src/services/habitSchedule.ts` is tested, but nothing proves the OS delivers
  it. Set a reminder 2–3 minutes out on a scheduled day, put the app in the
  background, and confirm the notification arrives.
- *Archive surviving a relaunch.* Archive a curated practice, force-quit, then
  reopen. It must stay off Home. `ensureCuratedPractices` reactivates inactive
  curated instances and is meant to skip ones that carry `archived_at`.

The 2026-10-11 releases were only checked in the simulator. Also look at
Progress, the nightly close and the wording editor on a phone.

**Crash reporting** *(added 2026-09-05)*
Nothing tells you when the app crashes for a user. Sentry
(`@sentry/react-native`) has native code, so it needs an EAS build and a store
release. A JS-only option is an error boundary that logs to a Firestore
collection, which can ship over the air. Whichever you add, update the "no
analytics or advertising SDKs" line in `hosting/privacy.html` and redeploy
hosting.

**Rewrite `docs/go-live-checklist.md`** *(added 2026-09-05)*
It's stale: it still has Challenges and Programs sections and an old baseline.
Rewrite it against the current app.

**`expo-video` rides the next store build** *(added 2026-11-22)*
In `package.json` (~3.0.16, SDK 54's pinned version) for the in-app tutorial
videos (Features → In-app tutorial and explainer videos). Nothing imports it
yet, so OTAs to the 2.2.0 binary are unaffected. The `version` bump below
covers it. Until every user is on the new binary, the player must check
`requireOptionalNativeModule('ExpoVideo')` and hide the Watch button if it's
missing, rather than import `expo-video` unguarded: an OTA that reaches 2.2.0
with an unguarded import crashes on launch.

**Compose needs a store build before it leaves the Lab** *(added 2026-10-18)*
Compose (Admin → Lab) works on the 2.2.0 binary only while the app is open.
That binary has no background audio, so `KEEP_SCREEN_ON_WHILE_PLAYING` in
`src/components/audio/SessionPlayer.tsx` keeps the screen on during playback
as a stopgap. In the next store build:
- Bump `version` in app.json (runtimeVersion is `appVersion`). The build then
  includes UIBackgroundModes audio and `patches/expo-audio+1.1.1.patch`.
- After that, set the flag to false.

Before non-admins get Compose:
- Add Anthropic and ElevenLabs to `hosting/privacy.html` and to the App Store
  privacy details.
- Revisit the model (Haiku) and the monthly allowance
  (`COMPOSE_MONTHLY_MINUTES`, 30 minutes, one number for everyone).

## Later

**Make the remaining labels in services and data files editable** *(added 2026-11-28)*
The screens pass these through unchanged, so they still need a release to
edit: grade labels (`GRADE_LABELS`, "Took the easy way"), `REFLECTION_PROMPT_LABELS`,
`DAILY_FACTORS`, skip reasons, `RESISTANCE_LEVELS`, `MINI_APPS` titles,
`describeFriction` / `describeVsPrior`, `formatPlan`, pod week lines in
`services/pods.ts`, Meditate `MODES` / techniques, Meals `MEAL_GOALS` /
`FOOD_SECTIONS`, Workouts library/kind/muscle labels, cardio zone text,
`data/cravings.ts` content. Same pattern: `copyText()` at call time, never at
module scope. Watch the ones also stored or compared (`PLAN_WHENS` is saved
as the plan cue). Accessibility labels were left out on purpose.

**Apps-first Today: untested on screen** *(added 2026-10-18)*
See `docs/apps-first-today.md`. Maestro checked the cards, the apps opening and
both "Log a past session" sheets, without saving anything. These steps haven't
been tried on screen: a finished or past session → quick sheet → +XP toast →
the matching habit ticked; the weekly-goal settings; "Add a note"; the
milestone celebration.

**Header logo on Today** *(added 2026-09-05)*
The founder still wants to decide what to do with it
(`src/navigation/HomeStack.tsx`). The title now says "Today".

**Duplicate "Unplugged Cardio" habits** *(added 2026-10-18)*
The founder's simulator account has two. Cause unknown. Ask before archiving
one.

**"Practice" / "rep" wording stored in Firestore** *(added 2026-09-05)*
Push rules (Admin → Rules) and global reward messages may still use the old
words. The code is clean.

**Move more screens to live-editable `<Copy>`** *(added 2026-09-05)*
So far only onboarding, Today, the celebration, the nightly close, Progress
and the ⓘ intros use it. Move other screens only if the founder wants to edit
their wording (~1–2 hrs per screen).

**Expo push security (optional; the founder deferred it)** *(added 2026-09-05)*
Enabling Expo's "Enhanced Security for Push Notifications" takes these steps,
in this order:
1. The founder creates an Expo access token, stored as the
   `EXPO_ACCESS_TOKEN` Firebase secret.
2. Construct `new Expo({ accessToken })`, reading the token via
   `defineSecret`.
3. Add `secrets: [expoAccessToken]` to `onChallengeFailure`,
   `checkMicroCommitmentFollowUps` and `evaluatePushRules`.
4. Deploy functions.
5. Only then flip the setting in the Expo dashboard. If you flip it earlier,
   every push fails.

This is defence in depth only: push tokens stopped being readable by other
users when profiles went owner-only.

---

## Features

**Your voice + your receipts: try them in the Lab** *(added 2026-11-30; built 2026-11-29)*
2d03eee, live OTA iOS 01a22a17-d687-78d4, Android 01a22a17-d687-7da0. Spec and
what got built: `docs/voice-and-receipts.md`. Admin → Lab switches
**Your voice** and **Your receipts**. Polished in 55d1861 (OTA iOS
01a22a22-9839-7d35, Android 01a22a22-9839-75fe). Seen in the simulator
2026-11-29 on a non-admin test account, switches forced on locally and the
receipts fed sample data: Settings → Your voice (pick, write your own, back to
default, save), the onboarding screens, the start sheet, the rating sheet, all
three receipts states. "Turned
it up" (step 6) added 2026-11-29, 647c49a, OTA iOS 01a22a34-5b14-72e2, Android 01a22a34-5b14-7d61, seen in the
simulator the same day with sample data. Headline size fixed in f0cb64e,
OTA iOS 01a22a3a-f2c8-7329, Android 01a22a3a-f2c8-7a63.
The founder's answers (2026-11-29: no icon, no second headline line, a one-time
Today invite, Avoidance uses the words) are in e39b1f3 (OTA iOS 01a22a41-b3ea-7f83, Android 01a22a41-b3ea-710f).
Checked in the simulator again 2026-11-29 (same account): the Today invite,
saving from Settings and onboarding, real ratings on the card, the toast, Close
out the day, Hot & Cold, and the voice report's early and full versions. That
found the toast cutting off the words and "+14 more" not matching "36 times":
both fixed in 1dc07d4 (OTA iOS 01a22ab9-5334-7ff3, Android 01a22ab9-5334-7c12),
fixes not seen on screen. Still not seen: the Lab switches, the comeback pop-up,
Avoidance, Admin → Demo. Founder to decide: two calendars on Progress (the wall
and Days you showed up), and "The quitter" keeping its capital mid-sentence.
Next: the founder uses it, then decides on release (check the App Store
age rating for "Hell no" and "Hell" first).

**What the voice says: try the report** *(added 2026-11-29)*
Built in the Lab (switch **What the voice says**), 7957d58 (OTA iOS 01a22a8a-9667-7c39, Android 01a22a8a-9667-7e8d), with demo data
(Admin → Demo) that also fills Your receipts (`docs/voice-lines.md` step 5). Seen on
screen 2026-11-29 with sample data. Release once real answers vary. Waiting on the founder: the
six lines' wording (Admin → All wording, `voiceLines.line.*`), and whether
ending a session early asks too.

**A quiz: what does your voice tell you?** *(added 2026-11-29; to explore next, founder's idea, nothing designed)*
A survey or quiz that helps someone work out what their voice says to get them
to quit or not start. Related: the six lines in `docs/voice-lines.md` (their
wording is still open, and a quiz could choose them per person), naming the
voice and its onboarding (`docs/voice-and-receipts.md`).

**Pods: a partner or small accountability group** *(added 2026-11-27)*
2–5 people see that each other showed up today and how hard it was (friction
shared by default, toggle off). Pod streak = anyone showed up; everyone gets a
push when everyone did. First names, preset reactions only, no free text.
`docs/pods.md` has the decisions, data model, rules and build order. Step 1
done 2026-11-27: the pure rules in `services/podMath.ts` (62 tests). Step 2
written 2026-11-27: `functions/src/pods.ts`, the `pods` rules and the
`deleteAccount` change, passing 49 emulator checks (`scripts/emulator/`).
Step 3 built 2026-11-27: the Pod card on Today (Lab switch **Pods**), Start/Join
and the Pod screen, sharing after each rating. **Not live yet:** the first
deploy and OTA ran from an out-of-date checkout; see the ⏰ item in Now. The toast's "Shared with your pod" line
is in too (shows only once the share succeeds). Next: step 4, seeing it on
screen with two admin accounts (ask before Maestro). A cloud session can't do
that yet: the MacBook doesn't offer `_Version_2` to cloud sessions
(Remote Control lists it as not available).

**Workout library: founder review and photos** *(added 2026-11-25)*
Live for everyone since 2026-11-26 (see Done): Workouts → Create → Workout
library, 15 templates across three levels, fitted to the equipment you tick
(`docs/workout-library.md`). Next: founder reviews the exercise choices and
order in `data/workoutLibrary.ts`; photos for the 31 new core exercises (text
positions only for now).

**Cardio, next steps** *(added 2026-11-08)*
After cardio v1 (see Done): the weekly cardio number on Today's Workouts card
and in Progress (needs the Progress-screen spec updated: it says Workouts =
volume + best lift); a few starter cardio workouts (Zone 2 30 min, 4×4
intervals, mile test → phase → retest); Apple Health import feeding Done it
(native module, so the next store build). Live GPS deliberately left out.

New capabilities, not required for launch. The founder adds items here as
they come up in conversation; Claude can add one too when an idea surfaces
mid-task, instead of letting it evaporate. Same format as above: bold title,
date added, a sentence or two of context, link to a design doc if one exists.
No priority ordering implied — flag with a note if something's more wanted
than the rest.

### In-app tutorial and explainer videos *(added 2026-11-22)*

Short videos that play inside the app: **tutorials** (30–90 s, how to use a
screen) and **explainers** (the Neuro-Nudge idea and the neuroscience behind
it, diagram-heavy). Made with a video skill adapted from the founder's LMS
`training-video` skill (Vertesia), in its "from a brief", stills mode.
Decided 2026-11-22: copy the LMS scripts into this repo under
`scripts/video/`; record on the founder's own account with Demo Data on.
The pipeline is built: the `neuro-video` skill and `scripts/video/`. It has
been run end to end offline on made-up screens with a local test voice.
Never copy `~/.vertesia-video-editor/` (ElevenLabs key).
Next:
1. **First real video.** Maestro capture, the ElevenLabs step and the Storage
   upload have not run yet. On the first capture, check that the
   `maestro hierarchy` boxes land on the controls. Ask before the run.
2. App side: a read-only `tutorials/` path in `storage.rules` for signed-in
   users (deploy); a guarded player component (see Next → `expo-video`
   rides the next store build); an optional `video` on `ScreenIntro` for a
   Watch button in the ⓘ, plus a list for explainers. Behind a Lab switch
   first.

### Avoidance Training: check on screen *(added 2026-11-01; live for everyone 2026-11-20)*

A to-do list for what you keep putting off, built in the Lab with the
`build-micro-app` skill (`docs/micro-apps/avoidance.md`). Jest and tsc are
clean; nobody has seen it on screen. Next:
1. Try it from Apps (Today → Browse apps, admin-only; it left the Lab
   2026-11-20) → Avoidance Training: add with a forecast, Did it
   → rating → the dread-vs-reality line, the task editor with the keyboard up,
   the Cleared screen, and bringing over the old list. Ask before `ui-verify`.
2. If it earns a place: add it to `TodayAppId` / `TODAY_APPS`, move the rating
   to `finishSession`, migrate `lab_avoidance_*`, and decide what happens to
   the archived `AvoidanceTraining` screen and its `avoidanceTasks` data.

### Hot & Cold: check on screen *(added 2026-11-01; live for everyone 2026-11-20)*

Cold plunge + sauna micro-app, built in the Lab with the `build-micro-app`
skill (`docs/micro-apps/hotcold.md`). Jest and tsc are clean, but nobody has
seen it on screen yet. Next:
1. Try it from Apps (Today → Browse apps, admin-only; it left the Lab
   2026-11-20) → Hot & Cold. Check the log sheet, the timer bell
   with the phone locked, and History edit/delete. Ask before running
   `ui-verify`.
2. If it earns a place: add it to `TodayAppId` / `TODAY_APPS`, move friction
   to `finishSession`, migrate `lab_hotcold_*`, give it a dashboard page.

### Drop generic habits, unify Home *(added 2026-10-24)*

The direction is `docs/no-generic-habits-micro-apps.md`. The work, in
order, is `docs/pivot-checklist.md`:
1. Stop the leaks (the **Now** item above).
2. Founder decisions D1–D7.
3. Apps stop being habits.
4. Rebuild Progress, the nightly close and onboarding.
5. Delete dead code.
6. Docs and tests.

Done so far (2026-10-31): Today is the dashboard, habit reminders are
removed, the Library tab is removed.

### Across mini-apps *(added 2026-10-24)*

Came up while reviewing Meditate/Workouts/Meals feature-by-feature. Both are
bigger, not yet scoped — discuss before building either.

- **The override, twice: what's left** *(added 2026-11-11, updated 2026-11-20)*.
  Follow-ups to the start + keep-going ratings (see Done):
  - **Keep going on Progress.** The friction chart is still start-only. Keep
    going should be its own line, never added to the start.
  - **XP.** Still equal to the start rating (keep going alone, for a late
    session). Options: the sum of both, or flat per session (can't be gamed).
  - **Use the discarded starts.** `users/{uid}/overrideStarts` is written but
    nothing reads it yet.
  - **"Heading out now".** A one-tap live start for people who don't run
    the session in the app, logged with Done it later.
  - **Progress still frames felt friction falling.** "Friction you can
    handle" (faced vs felt, `services/frictionCapacity.ts`) and the friction
    chart are built on the old promise. Rethink them around the effort
    (friction overcome, sessions done anyway) when Progress is reworked. Same
    for `docs/app-overview-user-facing.md` ("success is resistance falling")
    and the hidden habit page's "It is genuinely getting easier" insight
    (`services/practicePerformance.ts`).

- **Surface streaks more clearly on Progress.** Streaks stay owned by
  Progress, not duplicated inside each mini-app (decided when discussing a
  per-app streak counter for Meditate) — but Progress itself likely needs a
  rework to make them easy to notice, now that it has to represent Meditate,
  Workouts and Meals, not just plain habits. Scope as its own project.
- **A "program" that spans multiple mini-apps** — one day-by-day plan that
  weaves together Meditate + Workouts + Meals sessions (and potentially
  others), rather than each app's own notion of a program (Workouts already
  has phases/retests; see `mini-app-backlog.md`). Needs a different name —
  "Programs" is already an old, archived top-level collection/feature in this
  codebase (see CLAUDE.md's docs section) — and real thinking on how it
  relates to Workouts' phases, who authors a program (founder-curated vs.
  user-built), and the data model. Raised while discussing Meditate's
  multi-day-course idea.

- **Tap to cycle insights** *(founder idea, 2026-10-31)*. Many screens are
  cluttered with numbers that are useful but not always wanted. Instead, a
  small tappable insight chip shows one line at a time, and each tap cycles
  to the next. On Workouts that might be "Volume is up 8%", then the
  standout lift, then the streak. It would declutter the dashboard's pages
  in particular. Open questions:
  - Which insights belong in each app's rotation.
  - Whether the order is fixed or the most notable shows first.
  - Whether the chip remembers where you left it.

### Meditate *(added 2026-10-24)*

- **Favorites.** Star a guided recording or breathing pattern. Low value
  until the guided library grows. "Recents" already exists: the start screen
  opens on the last mode, technique, pattern, length and NSDR link
  (`startDefaults` in `services/meditateMath.ts`).
- **Ambient background sound during unguided sits.** Sit/NSDR/Breathe
  currently stay silent until the end bell. Add an optional ambient layer
  (rain, drone, etc.), reusing Compose's background-sound library.
  **Blocked on the next store build:** Sit and NSDR expect a locked phone,
  and the 2.2.0 binary can't play audio locked (same as Compose, see Next).

Considered and declined: multi-day guided courses as a Meditate-only feature
(see the cross-app program idea above instead), a post-session text note, and
Apple Health sync for mindful minutes (native work; revisit only if a store
build is already happening for another reason).

### Workouts *(added 2026-10-24)*

- **Start flow: check on screen, then OTA** *(added 2026-11-05)*. On main
  (see Done). Not OTA'd, not seen in the simulator. Flows 11, 12 and 14a were updated to the new home
  but not rerun. Old Today's dashboard button (`HomeDashboardView`) still
  opens Workouts' home, unchanged.

- **Warm-up sets.** A per-set toggle; warm-ups log but don't count toward PRs
  or weekly volume. Bigger than it looks: a set's position in the workout is
  counted from logged sets (`services/workoutSession.ts`), so warm-ups also
  have to be skipped by round counting, the "last time" prefill, records,
  volume and step-ups.

- **On the clock: check a circuit on screen** *(added 2026-11-01)*. The
  simulator run covered a single exercise only; "A round every" / "each
  round" wording and a circuit's rest-after-round are Jest-tested only.
- **On the clock: follow-ups** *(added 2026-11-01)*. Left out of the first cut
  on purpose:
  - Buttons on the summary's "tight" line that apply a longer interval or
    fewer reps to the workout (today it's advice only).
  - "Shorten the interval" as a third step-up, after 3 sessions in a row
    with lots of spare time (`trainingPhases.ts` step-ups).
  - Ladders (target reps changing per round). Targets are per item today.
  - Logging a set during the rest counts as 0s of work; it could start the
    round at that moment instead.
  - The session's "That's every set" heading shows even when a set was
    missed (plan row reads 5/6).

Considered and declined: a plate-math/bodyweight calculator, attaching
photo/video to a set for form checks, and sharing a workout or PR as an image.

### Meals *(added 2026-10-24)*

- **Rewrite the Meals Maestro flows for plates** *(added 2026-11-05)*. Meals
  no longer has set-up meals (see Done), and `10a`–`10d`, `14b`, `16a`, `18a`,
  `18c`–`18e` still select slot rows ("Breakfast: Tap to log"), the
  "MY MEALS" settings header, "Didn't eat" and "Add something". Rows are now
  labelled `<name or Meal>: <time> · <groups>`; the add row is "Log a meal".
  `18b` (reorder meals) was deleted with the feature. Chip scoring (see Done)
  also changed the picker: chips are labelled `<group>, scores <n>`, the
  Processed/Semi-processed chips are gone, the picker sections are now
  Protein / Veggies & fruit / Carbs / Fats / Takeout & ready meals, and
  `16a`'s formula numbers,
  strict mode and admin weight steppers no longer exist. Ask before running.
- **Tune the scoring model.** The food-group profiles and goal weights in
  `data/mealGroups.ts` are a first draft, and the on-target line (70) wasn't
  rechecked against them. Two things looked off at approval: Veggies score
  74 under Build muscle (below Balanced's 86), and a protein shake alone is
  62 under Balanced, so no longer on target. Tune live from **Admin → Meals
  scoring** (saves `config/mealsModel` for everyone), or in the Meals
  Scoring Model page (https://claude.ai/artifact/L42C47AuSGJGUjuDwxR2wW,
  `model/draft` doc) and have Claude copy it into the built-in model.
- **Alcohol chip?** Open founder question (2026-11-05): a real part of many
  days, but a values call. Not added.
- **Which part of the day slips.** The Week screen's "Lunch is the one
  slipping" card went with the set-up meals. Grouping plates by time of day
  (morning / midday / evening) could bring it back.
- **Named meal templates.** Save a plate under a name ("my usual lunch").
  Only if the Recent plates row (shipped, see Done) turns out not to be
  enough.
- **Plate photo.** An optional photo per meal, stored privately, shown
  alongside the day in meal history — a visual record, not AI analysis.
- **Hydration tracking inside Meals.** A glass-count or oz tally living in
  the Meals app itself. Open question: how this relates to the existing
  water habits in the library (replace them, or coexist as a separate axis)
  — decide before building.
- **Longer-range trend view, beyond 4 weeks.** Past weeks (shipped, see Done)
  covers the last 4. A month-or-more view would need more history loaded
  and probably a chart rather than a list.

Considered and declined: AI photo recognition of plate contents, and a
lighter "eating out" logging mode.

### Mini-apps

Design and status live in `docs/mini-app-backlog.md`. Open actions:
- **Meals: not built yet.** A library habit of its own, closing out from
  the app-wide nightly close, past weeks, and a habit-detail highlight card.
  When it goes live, remove the old food habits in the same release (the list
  is in the doc).
- **Workouts exercise photos: 9 left to make.** Start/end photo pairs,
  generated with Nano Banana Pro and approved by the founder in batches of 10
  (`content/exercise-art/README.md`). They show as thumbnails in the exercise
  picker (tap for start/end and cues), in each exercise's card in the block
  editor, and on its stats screen. 34 shipped OTA 2026-11-01; 6 skipped as
  text only. Next: `generateExerciseArt.ts --next` once the Pro daily limit
  resets, review, then publish and ship OTA. The drawn-figure Lab prototype
  (Lab → Exercise figures) lost to photos and can be deleted.
- **Cold and Focus mini-apps.** Candidates. Both reuse Meditate's timer and
  bell.

---

## Done (recent)

**Onboarding opens with what the app is** *(2026-11-28, 36e2726 + colour fix 5d5e172, live OTA iOS 01a22393-0009-7b09, Android 01a22393-0009-7a7f; checked on screen via Maestro flow 23, which writes: Replay intro)*
A new first screen before the science: the app icons, "An app for doing the
hard thing anyway.", what the app tracks and the one question it asks
(founder's copy, keys `onboarding.intro.*`). "Just take me to the app" moved
to it. Onboarding is eight screens now; the pull is still named first on
screen 2.

**Website brand copy deployed** *(2026-11-29, 8871d66 and 7f07e4f, live at version-2-4afa1.web.app)*
The copy review's site changes, Meals taken off, and a "Get help" row
(jonny@neuro-nudge.net) on the support page. The live pages match the repo.

**Deleting a session rated 3 gives back all 3 XP** *(2026-11-29, 204c5d8, live OTA iOS 01a22a84-9f47-7691, Android 01a22a84-9f47-7c17; not checked on screen)*
A rated log stored at most 2 points while a 3 earned 3. New logs store what they
earned; `earnedXp` (`services/progress.ts`) reads logs since 2026-10-12 right, on
delete and on the day's page. XP already left behind by past deletes stays.

**What the voice says: collecting** *(2026-11-29, 199f09c and cb2eae7, live OTA iOS 01a22a81-6f7a-75ec, Android 01a22a81-6f7a-7620)*
An optional row on the start sheet, "Not today. It won this one.", the rating
sheet, a missed-plan card on Today and the weekly review
(`docs/voice-lines.md`). Seen in the simulator on a test account: every sheet
and card, saving at start, after and bail, and removal on delete and discard.
Not seen: a real missed plan or weekly review being answered, Workouts' start,
the row with a small phone or large text.

**Hot & Cold timer line matches its bell** *(2026-11-29, 7f07e4f, live OTA iOS 01a22a0b-c522-7550, Android 01a22a0b-c522-7cce; not checked on screen)*
Past the target it says "Past your {time}. Time to get out." (was "Get out when
you're ready."). The rest of `docs/handoff-brand-copy.md` was checked against
the code the same day: every app change is in.

**Meals and Craving Crusher hidden from everyone** *(2026-11-28, d4b21a9, live OTA iOS 01a22364-14c4-70b4, Android 01a22364-14c4-73d3; not checked on screen)*
Founder's call: not deleted, hidden for all accounts, admins too. One list in
`services/hiddenApps.ts` drives it: off Today (ring, icon, row, dashboard
page), out of Apps, onboarding and the goals sheet, off Progress History,
out of the Lab, and `canOpenMiniApp()` refuses Meals. Routes, code and saved
data stay; nothing is written to user docs, so emptying the list brings both
back as each account left them. Copy that named Meals (onboarding ratings
line, Today ⓘ, the rating ⓘ's "Meals is the exception") drops it while
hidden. The copy review's parked "Hidden apps" fixes still apply before
either comes back; Craving Crusher also needs a new name ("crush" is on the
avoid list).

**All live screens' wording admin-editable** *(2026-11-28, f6b8147, live OTA iOS 01a22348-d997-7224, Android 01a22348-d997-72b2; not checked on screen)*
About 1,800 more strings now go through `<Copy>` (long-press in Admin → Edit
wording on screen) or `useCopy()` / `copyText()` (Admin → All wording):
Today, onboarding, Progress, Settings, Apps, Nightly, Auth, Craving, Pods and
the Workouts, Meditate, Meals, Hot & Cold and Avoidance apps. Rating toasts,
streak names and the Progress friction sentences are declared up front, so
All wording lists them even before they've shown (`declareCopy` in
`services/appCopy.ts`). Wording didn't change. Lines that switch on a ternary
show as `{t(…)}` inside a `<Text>`: editable from the list, not by long-press.

**App copy in line with the brand** *(2026-11-28, 126d47f, live OTA iOS 01a2232b-0e41-7699, Android 01a2232b-0e41-75ea; not checked on screen)*
Every app change in `docs/handoff-brand-copy.md` ("Changes to make in code"),
from the founder's "Neuro-Nudge copy review" doc: science lines trimmed to
`docs/brand.md`'s guardrails, the pull named in onboarding, streak tiers
Starting / Rolling / Steady / Stubborn / Capable, no-applause toasts, comeback
and push-opt-in rule seeds, Close out the day's ⓘ intro removed, four parked
rule seeds removed. Comeback title stays "Welcome back". Not done here: the
website (`hosting/`, deploy needs the founder's yes), hiding Meals and Craving
Crusher (founder: not now), the landing-page headline (waiting for the clean
tagline), the support-page contact row (no address yet). Still open from
`docs/brand.md`: the clean App Store tagline, Comfort Inc., visuals.

**Pods, steps 1–3: built** *(2026-11-27; NOT live yet: the first deploy and OTA ran from a stale checkout, see the ⏰ item in Now)*
A partner or a group of up to 5 (`docs/pods.md`). Admins turn on Lab → Pods
to get the Pod card on Today. Rules in `services/podMath.ts`, server in
`functions/src/pods.ts` (49 emulator checks, `scripts/emulator/`), app in
`services/pods.ts`, `screens/Pods/` and `components/pods/`.

**Workouts: Log a past workout** *(2026-11-26, 9669a70, live OTA iOS 01a218f5, Android 01a218f5-7513; founder tried it on device 2026-11-26, works)*
A workout done without tracking it live, and never saved as a workout: Workouts
home → "Log a past workout" opens Done it empty. "+ Add exercise" adds one
exercise (or several as a circuit) with its sets filled in from last time,
then day, length and set numbers as usual; Save & rate it. Done it on a saved
workout gets "+ Add exercise" too, and a "Something else" chip switches to an
unsaved one. Logic: `addDoneItBlock` in `services/workoutSession.ts` (tested).

**Workout library open to everyone** *(2026-11-26, 6c8bcb2, live OTA iOS 01a218a4, Android 01a218a4-7184)*
`canSeeWorkoutLibrary` now returns true for every account (founder's call), so
the Create row and both library screens show for non-admins. Seen on screen
2026-11-26 on a non-admin account (Maestro 20a–20e): counts 4/6/5, hints, and
Foundations A refitting from bodyweight to dumbbells. "Add to my workouts" not
tapped (it writes to the real account).

**Workout library (admin-only)** *(2026-11-25, 1a20835, live OTA iOS 01a2152d, Android 01a2152d-7329; not seen on screen)*
Premade workouts by level (4 beginner, 6 intermediate, 5 advanced) built on
Exos / Boyle / Cook principles: movement prep, power, paired strength, pillar
and carries. Each slot lists exercises best first; the first your ticked
equipment covers is used, and every template also fits bodyweight only.
"Add to my workouts" copies it (`Workout.library_id`). 31 new core exercises
with written cues (live in everyone's picker). `docs/workout-library.md`.

**Meditate: organized like Workouts** *(2026-11-23, live OTA iOS e67029c2, Android 6e036139, main paths checked on screen)*
Today's Meditate icon opens a new home: the last session ready to repeat
(`services/meditateHome.ts`) with Do it and Done it, the week, Progress, Create
and the other kinds of session. The old setup form is now Create. New Week and
Day screens (`services/meditateWeek.ts`). Progress has Stats, Records and every
session, and any session can have its length edited or be deleted
(`services/meditateEdit.ts`); a guided session keeps its recording's length.
Deleting removes the rating and XP. Do it now comes first everywhere, Workouts'
preview included. Editing a length, in either app, also updates the minutes
stored on the rating (`services/appRatingEdits.ts`, was `workoutRatingEdits`).

**Workouts: edit past workouts** *(2026-11-23, live OTA iOS c62c52dd, Android dc128684, main paths checked on screen)*
One Edit workout screen (`WorkoutEditSessionScreen`, logic in
`services/workoutEdit.ts`), opened from Progress → Sessions, a Week day, an
exercise's Recent sessions and any record. Edit, add or remove sets, change the
length, delete the workout; Summary can fix a set before finishing. In an
all-cardio session the set's time and the length move together. Records and
later sessions' PR badges are recalculated. Deleting also removes the rating,
its habit tick and XP (`services/appRatingEdits.ts`), or it would stay on
the week as a phantom session, and rolls back the workout's "last done". The
day and the ratings are deliberately not editable.

**Meditate: Do it / Done it, and no calm question** *(2026-11-23, live OTA iOS 6d1cdadb / Android a007ce1d, not yet seen on screen)*
Founder: make the start match Workouts, and drop "How calm do you feel?"
(an extra question that added nothing). The footer is now **Done it** and
**Do it · N min** side by side. Done it opens the past-session sheet already
set to the mode and length picked on the start screen (`PastSessionSheet`
gained optional `initialMode` / `initialMinutes`; Workouts unchanged); the
separate "Log a past session" link is gone. The calm questions before and
after a session, the "You usually finish N points calmer" lines on Done and
History, and the per-session "Calm 2 → 4" are removed (`CalmScale` deleted,
`calmInsight` / `describeCalm` removed). Old sessions keep their stored
calm answers; nothing reads them. Maestro: `15a-meditate-calm-scale` deleted;
`17c` and `19c` now tap "Do it · …" / "Done it" (not rerun).

**Workouts: home organized by what you came to do** *(2026-11-22, live OTA iOS eca91abf, Android 33c288de, partly checked on screen)*
The top card is the one thing to do now (`workoutHomeFocus`, built on the
Workouts page's `workoutStartAction`), with Do it and Done it on it. Under it:
the week, Progress, Create, other workouts. More is gone: This week merged
into Your week, phases and tests moved to Progress and Create, and logging
without details is "Done something else". Today's Workouts icon and ring now
open this home directly, with the quick Log on it as "Log an exercise". The
older stats page stays reachable from the Progress tab's Workouts row.

**Today: a swipeable "Your apps" card** *(2026-11-22, live OTA 6f15de5a, not yet seen on screen)*
The apps list under the week card felt cramped. Founder picked four layouts
from the mockup (https://claude.ai/artifact/KPoxHXiUEDC9rVD7DbjBTd, 1, 2, 4,
5) and wants people to swipe between them like the week card: **Icons** (a
home-screen grid, a check for done today, PLAN on the plan), **Cards** (two
columns with a status line), **List** (roomy rows with an action button,
the plan first, done ones last) and **Up next** (a big card for the plan or
the first app not done, the rest as bubbles that wrap rather than scroll, so
they don't fight the swipe). Browse apps is in every layout. The last layout
is remembered on the phone (`nn.todayAppsView`). The paging moved into a
shared `components/common/SwipeViews.tsx`, which the week card now uses
too. Logic in `services/appsLayout.ts` (tested); `AppsCard.tsx`.

**Today: a swipeable week card replaces the nested rings** *(2026-11-22, live OTA 49ee2b70, not yet seen on screen)*
The nested rings stopped reading well past three apps. Founder picked three
views from the mockup (https://claude.ai/artifact/XPp116zTm1TgtRcxdECtZy, A,
B and D) and wants people to swipe between them: **Rings** (a small ring per
app, three to a row), **Bars** (a bar per app), **Week grid** (a row per app,
a cell per day Monday to Sunday, today outlined). Dots underneath, tappable;
the last view is remembered on the phone (AsyncStorage `nn.todayWeekView`).
Every app on Today is on the card, apps first, then Close out the day,
Craving Crusher, Hot & Cold and Avoidance (their days now ride on `RowRing`).
Tapping an app opens it. `components/homeRedesign/WeekCard.tsx`, logic in
`services/weekViews.ts` (tested). Today's ⓘ intro updated; its keys didn't
change, so an older copy-editor edit there would still show the old text.

**Code review fixes for this week's work** *(2026-11-21, live OTA 56c190ca)*
A review of the 2026-11-20/21 commits found ten issues; all fixed:
- Close out the day counted only Meditate/Workouts/Meals, so a day with only
  Craving Crusher, Hot & Cold or Avoidance read as "Nothing logged today" and
  a bad day. It now reads those too (`rowsActiveToday`, tested).
- "Put … in <workout>" on the summary: shows an error (and gives up after 8s
  offline) instead of failing silently, and claims nothing when the workout
  no longer has the original in that slot (`keepSwapPlan`, tested).
- Apps' goal stepper saves once the taps stop, so quick taps can't save an
  older number.
- Today's Avoidance ring counts only tasks marked done.
- A swapped item never reached (circuit stopped early) no longer shows as a
  swap; History keys are unique; an exercise's stats list every swap it
  stood in for in a session.
- Done it's swap re-fill moved into a tested service (`swapRelogValues`).
- Comments that still said Apps, Hot & Cold and Avoidance were admin-only.

**Workouts: swap an exercise for one session** *(2026-11-21, live OTA 1465a4e7, not yet seen on screen)*
Founder: "my back hurts, bodyweight lunges instead of squats today." Swap
beside Skip in a live workout (until the first set of it is logged) and per
exercise in Done it. A sheet offers an optional reason (Sore or hurt / No
equipment / Gym busy / Just felt like it), suggestions (same body part,
bodyweight, recent; `swapSuggestions`) and the full picker. Stored on the
session's copy only (`BlockItem.swappedFrom`: the planned exercise, its
target, the reason); the saved workout never changes, and "Save changes"
puts the original back. Sets are logged under the exercise done, so its
history and records are real; the original has no sets that day, so its
trend, "last time" numbers and step-ups skip the session on their own.
Marked on the exercise: hollow dots on the substitute's Best set chart,
"Instead of …" / "Swapped for …" lines in each one's Recent sessions, a
"1 swap" tag on History, and today's swaps on the summary. The same swap
two sessions of a workout in a row offers "Put … in <workout>"
(`permanentSwapOffer`, `withSwapMadePermanent`, `markSwapKept`). Logic in
`services/exerciseSwap.ts` and `swapItem` in `services/workoutSession.ts`
(tested).

**Apps for everyone; Hot & Cold and Avoidance Training out of the Lab** *(2026-11-20, live OTA fb0b5aaa, not yet seen on screen)*
Founder: everyone sees Apps (Today → Browse apps, Settings → Browse apps),
and Hot & Cold and Avoidance Training are open to every account
(`release: 'live'` in `services/miniApps.ts`). Both can be added to Today
like Close out the day and Craving Crusher: a row under Your apps, a ring
(Hot & Cold: sessions; Avoidance: things cleared, by `done_date`), a weekly
goal (default 3, `users.row_goals`). They start OFF Today: people add them
from Apps. Which rows are on is now `users.today_rows` once chosen
(`todayRowsOf`, tested); accounts that never chose read the defaults minus
the older `hidden_rows`. Up to seven nested rings fit (strokes thin out).
Still outside friction, the weekly review and the combined streak. Their
screens still live under `screens/Lab/experiments/` and their data in
`lab_*` collections; moving them is cosmetic.

**Close out the day and Craving Crusher: their own micro-apps** *(2026-11-20, live OTA 73b44644, not yet seen on screen)*
From the mockup the founder approved (https://claude.ai/artifact/JyTy21iCp1BuRU9kmKQsMJ).
- **Close out the day** (`screens/Nightly/NightlyApp.tsx`, root route
  `NightlyApp`; the old `NightlyReflection` route renders it too) is rebuilt
  around the apps, the D3 decision: tonight's win from today's sessions (a
  start rated 3 first, then a keep-going 3, else what got done); A–F with the
  same labels; one app session for tomorrow (suggested: the app furthest
  behind its weekly goal) plus a when (After coffee … Before bed). A bad day
  (D/F, or nothing logged) plans the small version. Saved on the reflection
  as `prompt_ifthen_cue` / `prompt_ifthen_response` / new `plan_app_id`;
  Today's plan card reads "After coffee, I'll do Workouts.", has Start, and
  goes once that app has a session. Home: tonight, tomorrow's plan, last 7
  nights' grades, evening reminder. Logic in `services/nightlyClose.ts`
  (rewritten, tested); the habit-based helpers and `NightlyReflectionScreen`
  are gone.
- **Craving Crusher** (`screens/Craving/CravingApp.tsx`, root route
  `CravingApp`) gets a home: Ride it out, this week (ridden out, logged, XP:
  `cravingWeek`, tested), your 30-day pattern. The ride is unchanged, now also
  at root route `CravingRide`. The gave-in copy lost "makes the next one
  easier".
- **Both are treated like the other apps** (founder, 2026-11-20): a ring on
  Today with a weekly goal (Close out the day: nights closed, default 5;
  Craving Crusher: urges faced, ridden out or logged, default 3;
  `services/rowRings.ts`, `users.row_goals`, tested; five rings draw with
  thinner strokes), a row under Your apps that opens their own app, and a
  page in the Apps catalog with Add / Remove and the goal stepper
  (`users.hidden_rows`, `hiddenRowsOf` / `withRowOnToday` / `setRowOnToday`,
  tested). Removing Close out the day asks, then turns the evening reminder
  off. Not included: they stay out of friction, the weekly review, the
  combined streak and Settings → Apps and weekly goals, which all assume the
  start/keep-going ratings. New colours `AppColors.nightly` / `.craving`.
  Everyone gets the new apps; the catalog is still admin-only.

**Apps: browse every app and add one to Today** *(2026-11-20, live OTA c66b3efa, admin-only, not yet seen on screen)*
Admin-only for now (founder's call). Today → "Browse apps" (under Your apps)
or Settings → Browse apps. The Apps screen: a swipeable row of featured cards
(new apps, then ones not on Today), then On your Today (with each goal), Add
to Today (one-tap Add, at the saved goal) and "New, on their own for now".
Each app has its own page: icon, tagline, description, what you do in it,
where the override shows up, a weekly goal stepper, and Add to Today / Open /
Remove from Today (never the last one; history stays). Hot & Cold and
Avoidance Training left the Lab list and open from here (still admin-gated by
`canOpenMiniApp`); joining Today's rings and ratings is the next step (their
Features items). Content in `data/appCatalog.ts`, logic in
`services/appCatalog.ts` (tested), screens in `screens/Apps/`, root routes
`AppStore` / `AppStoreDetail`. New theme colour `AppColors.avoidance`.

**The effort is the reward: no more "it gets easier"** *(2026-11-20, live OTA a95b255d, not yet seen on screen)*
Founder: a few weeks is too little data to promise the start gets easier, and
the promise makes a hard week read as failing. Focus on the effort as the
training instead. Changed:
- the toast after a rating never compares with earlier ratings (the "your
  first two weeks, this week" trend line is gone); its lines say what the
  effort was worth (`services/overrideEcho.ts`).
- app pages show the 7-day level only ("Mostly manageable (1.6 of 3)"): no
  "down from", "getting easier" or "while your volume rose"
  (`describeFriction` in `services/homeDashboard.ts`; `describeKeepGoing` and
  `GETTING_EASIER` removed).
- the ⓘ on the rating sheets: "Both should fall" became "The effort is the
  training" (copy moved to `override.effort.*`).
- onboarding screen 3 is "The effort is the training" with a new picture
  (`EffortAdds`: uneven ratings, XP that only climbs); screen 4 says "every
  tap is a session you did anyway" and lost the trending-down icon. New copy
  ids, so older edits can't hide them.
- the first-rating explainer and Today's ⓘ intro.
The ratings themselves are unchanged.

**Workouts: your week at a glance, with every detail a tap away** *(2026-11-20, live OTA f1d5da30, not yet seen on screen)*
A Week screen (Workouts → the card at the top of the home, More → Your week,
or Today's Workouts page → Your week): a day strip (barbell / heart / both /
a check for "logged without details" / a dot for rest), workouts against the
goal, time, sets, volume vs the window before, PRs, cardio, sets per muscle,
the week's two ratings, and the sessions. A day opens its workouts and every
set; a muscle opens its exercises; an exercise opens its history. Founder's
pick: **Last 7 days or This week (Mon–Sun), toggled and remembered**
(`WorkoutPrefs.week_view`, default last 7 days); ‹ › page back. The compact
card on the Workouts home follows the same choice, and shows last week under
an empty Monday-week. Days count as Today's ring does (sessions plus ratings
with no session). The per-exercise "This week" screen stays, linked from the
bottom. Logic in `services/workoutWeek.ts` (tested). Also fixed the Workouts
intro card, which still said "Finish asks how hard you pushed". Not yet seen
on screen.

**Meals: change a plate's time** *(2026-11-20, live OTA 2f4e3c97, not yet seen on screen)*
The meal sheet has a Time row under the name (iOS: the compact native time
picker; Android: a dialog). A new meal starts at the clock time now, on the
sheet's day, so a meal added to a past day no longer carries today's date.
Changing the time re-sorts the day. An edited plate whose time wasn't touched
keeps its stamp to the second; an old plate filed on the wrong day moves onto
its own day when next saved. `clockTime` / `plateStamp` in
`services/mealsMath.ts`; the picker module was already in the 2.2.0 build.
Not yet seen on screen.

**Meals: tap a food again for another serving** *(2026-11-20, live OTA 696ea5cd, not yet seen on screen)*
Two fruit is Fruit tapped twice: the chip reads "Fruit ×2 · 81", its − takes
one off, a long press takes the food off the plate. A plate stores one entry
per serving (`['fruit', 'fruit']`), so older plates read as before. Founder's
calls: (1) the plate score counts every serving (Fruit 90 ×2 + Chips 20 = 67),
capped at 5 of one food (`MAX_SERVINGS`); (2) "What you ate" counts servings,
replacing the one-per-plate rule of 2026-10-24; (3) daily goals ("Veggies at 2
meals a day") still count meals; (4) the picker UI above, adjustable for
screen readers. Past days scored by the old formula ignore repeats and keep
on/off chips. Logic in `services/mealsMath.ts` (`servingsOf`, `addServing`,
`removeServing`, `clearFood`); not yet seen on screen. The Meals Maestro
flows tap `meal-chip-<id>`, which still exists.

**Onboarding leads with the science of the override** *(2026-11-20, live OTA b24ba03a, not yet seen on screen)*
Founder picked "science first" (Option A, tightened). Onboarding is seven
screens: (1) that "I don't want to" is the brain's predicted cost, and acting
against it is the override; (2) you use it twice, "Getting started" and
"Staying with it" (founder's names); (3) both get easier: the habit system
takes the start, a region linked to tenacity (aMCC) does the staying, effort
grows less unpleasant; (4) two taps make it visible. Then apps, goals,
reminder. Each science screen has a simple illustration built from Views and
Ionicons (`components/onboarding/OverrideIllustrations.tsx`). The two ratings
use the new names everywhere (rating sheets, app pages, toast, ⓘ). Copy under
`onboarding.science.*`. Not yet seen on screen.

**The override, twice: start and keep going** *(2026-11-20, live OTA 10bde827, not yet seen on screen)*
Founder's framing: discipline is one skill used twice. "Push" (how hard you
went) read the wrong way for Meditate, where a settled sit scored low and was
told to "raise the bar", and for easy training weeks. The second rating is now
the override to KEEP GOING: Workouts "How hard was it to keep going?",
Meditate "How hard was it not to stop early?", both 1–3, both should fall.
Meals keeps "How hard was it to eat this way today?" as its override. Stored
as `keep_going`; the old `push` values are left out. Also: start answers no
longer say "push"; a session logged 2+ days late asks keep going only (no
start, out of the start line); the app-page start line reads only live starts
once both weeks have two; "getting easier" on a fall of 0.3+; keep going is set
against volume / minutes ("…while your volume rose 12%"). Copy moved to new
keys (`today.rate.keepGoing.*`, `today.rate.start.*`, `start.level.*`,
`override.twice.*`, new onboarding ids) so old copy-editor edits of the push
wording don't show. Today's screen intro keeps its keys (`intro.today.*`): an
edit made there in the copy editor would hide the new wording.

**Today's rings start over every Monday** *(2026-11-20, live OTA 57f3bdcd, confirmed on screen by the founder)*
The rings and every "N of goal" line (Today, the app pages, the old
dashboard) counted a rolling 7 days, so they never matched Workouts' This
week and dropped a session each morning. They now count Monday to today,
the same weeks as This week, the week streaks and the weekly review.
Workouts' "the 7 days before" is now "Last week" (Monday to Sunday). Trends
(minutes, volume, plate score, friction, the week grid) stay on the rolling
7 days. `inWeek` in `services/homeDashboard.ts`; screen intro updated.

**Explaining override and push: the ⓘ screen and onboarding** *(2026-11-11, live OTA 88cde86b, not yet seen on screen)*
The ⓘ (now on the Start sheet and the rating sheet) explains both ratings:
discipline is two skills, the car analogy (override = the engine turning
over, push = the accelerator), which way each should move, Meals as the
exception, and the science (copy under `override.ratings.*`). Onboarding is
five screens: "Discipline is two skills", then a new "Two questions" screen
with a card per rating and its direction. Today's screen intro updated too.
Still to do: direction words on the app-page rows ("getting easier" /
"holding strong") and the push line on Progress.

**Workouts: Log, beside Start on the Workouts page** *(2026-11-11, live OTA 2ee549fe, not yet seen on screen)*
Logging something already done was nine taps (Workouts → Something else →
More → This week → + Add → …). Now: Log → pick → Add, then both ratings on
Today; or Log → Same for a repeat. The sheet leads with the four exercises
done on the most days in the last 30, each with last time's numbers; Same
(top row only) saves it exactly as last time; search covers everything else.
Each log is its own session (`quick_log`, `logged_sets`, already marked
handed off), rated on its own. Only on the Workouts page, not Today
(founder: keep Home uncluttered). Logic in `services/workoutQuickLog.ts`,
tested; the sheet is `workouts/components/WorkoutLogSheet.tsx`, required
lazily from `AppPageScreen`.

**Two ratings: the override on Start, push at Finish** *(2026-11-11, live OTA a218c201; start sheets and app pages checked on screen, the post-session sheet not yet)*
Workouts and Meditate ask "How hard is it to start?" on every Start, and the
answer starts the session (`components/checkin/OverrideStartSheet`); the
override rides on the session to Finish, where Today's sheet asks only push
("How hard did you push?" / "How hard was it to stay with it?"). Done it
and past sessions ask both, back to back. Logs carry `push` and
`override_rated` ('start' / 'after'). A session discarded after Start keeps
its override in `overrideStarts`. Meals: one rating per logged day, on
target or off, saved as `day_rating` (out of the override and push lines);
a day nobody closed is asked once on the next open. Home and the app pages
show Push and Eating well. The classic-look QuickLogSheet is gone; both
looks use RateSheet. Logic in `services/checkinRating.ts`,
`services/overrideStarts.ts`, `overrideEcho.pairEcho`, tested.

**Workouts: cardio, by VT1 / VT2** *(2026-11-08, live OTA 87038f09, not yet seen on screen)*
A new `cardio` exercise type: minutes, an optional distance (miles for lb,
km for kg, with pace), and a zone by ventilatory threshold — below VT1 /
VT1–VT2 / above VT2, picked by the talk test (full sentences / short
phrases / a word or two). Optional VT1 and VT2 heart rates in Workouts →
Settings show each zone's bpm range. Nine built-ins (Run, Walk, Hike,
Cycling, Indoor Bike, Rowing Machine, Elliptical, Stair Climber, Swim).
Works in a live workout, Done it, the block editor (minutes + planned zone),
your own exercises, and This week's + Add. Records: longest and farthest.
**Cardio this week** (a card on the This week screen, which More's "This
week" row opens): minutes in each of the three zones (always all three), and minutes toward 150 with above-VT1 minutes counting double
(WHO). A timed distance (Mile Run) counts as above VT2. Logic in
`services/cardio.ts` and `data/cardioZones.ts`, tested. Follow-ups are under
Features.

**Workouts: "Do it" or "Done it" on a workout** *(2026-11-07, live OTA 970e6b8f, not yet seen on screen)*
A workout's preview now has two buttons. **Do it** is the old Start (live
run). **Done it** logs a workout already done: every planned set filled in
as prescribed (the plan's numbers, last time's weight where the plan names
none), a sets/rounds stepper per block (0 = not done), tap any set to change
it, pick the day (this week) and how long (estimated from the plan). It saves
through the same path as a live finish (`components/useFinishWorkout.ts`),
so history, records, stats and Today's rating treat it the same. It's never
the app's draft, so a live workout in progress is left alone. Saved sessions
carry `logged_after: true`. Logic in `services/workoutSession.ts`
(`fillAsPrescribed`, `setRoundsDone`, `editLoggedSet`, `withLoggedTimes`),
tested. Not shown: the summary's new-record list (records are still saved).

**Meals: servings shown as a treemap** *(2026-11-05, live OTA fd527c87, not yet seen on screen)*
The equal-squares "darker = more" grid on Today's Meals card and the Meals
app page is now a treemap (founder picked Option A from the Meals Servings
Views mockup, https://claude.ai/artifact/K9fs9VA2e3iCYXE87ytUNK): each
tile's area is how many plates had that group in the last 7 days, its
colour the group's score for the user's goal (the chips' orange → teal).
It now counts every food group, processed ones included — the old grid
counted only the 10 whole foods. Small tiles drop the label, then the
number; a key shows low / middling / high, and the whole map reads as one
accessibility label. Layout in `utils/treemap.ts` (squarified, tested);
`scoreColor` moved to `utils/scoreColor.ts` so Today can use it without
loading the Lab.

**Admin → Meals scoring: tune the scoring model for everyone from the app** *(2026-11-05, live OTA e0e07596, not yet seen on screen)*
Admins can edit each goal's weights, the base score, the four processing
caps and every food group's ratings, preview how the 23 sample plates move
(and how many stay on target), then save for everyone, discard, or reset to
the built-in model. Saved at `config/mealsModel`, which the existing
`config/{docId}` rule already lets every signed-in user read and only
admins write — no rules change or deploy. Meals and Today load it with a
3-second timeout and fall back to the built-in model
(`BUILT_IN_MEALS_MODEL`) when it's missing, slow or unreadable; every
document is sanitized into range. A saved model changes today onward only —
days keep their snapshotted chip scores. Users' own score overrides sit on
top of whatever model is live. Logic in `services/mealsModel.ts` and
`services/mealsMath.ts` (tested); screen `AdminMealsScoringScreen`.

**Meals: chip scores worked out from food profiles and goal weights** *(2026-11-05, live OTA e0e07596, not yet seen on screen)*
Founder: replace the hand-picked chip scores with a model. Each food group
has a profile, rated 0-3 for the typical food in it: protein, fiber,
vitamins & minerals, healthy fats (add points), refined sugar or flour,
processing, animal food (0-2) (take points away). A goal is a set of
weights; a chip scores 50 + Σ rating × weight − penalties, clamped, then
capped by processing (whole 100, lightly 90, processed 60, ultra 30 — so
ultra-processed food stays ≤ 30 in every goal). Plate = average of chips,
unchanged. Each chip explains itself with a line generated from its profile
(`chipReason`), shown in the guide and on the Scores screen; the guide also
lists the goal's weights. The picker groups by plate portion: Protein ·
Veggies & fruit · Carbs · Fats · Takeout & ready meals — processed food sits
where its macros put it. Whole-food chips are now "processing 0" (same ten
as before). Users still pick a goal and can change any chip's final score;
ratings and weights are ours. Snapshots and old days unchanged. Logic in
`services/mealsMath.ts` (`profileBreakdown`, `goalScores`) and
`data/mealGroups.ts` (tested).

**Workouts: Start starts a workout** *(2026-11-05, on main, not OTA'd, not yet seen on screen)*
Founder, testing: "Start a workout" opened a menu of nine options, none of
which started one. Reviewed as a mockup first and approved as drawn.
- The Workouts page's button names the workout and opens it ("Start Pull
  Day", then the preview), with "Something else" under it. It says "Resume
  …" for a workout left open, "Start the test" / "Retest now" when a phase
  needs one, and just opens Workouts when there's nothing to suggest.
- The pick (`services/workoutUpNext.ts`, Jest-tested): the phase's next
  workout while training, else saved workouts take turns, oldest first
  (Push → Pull → Legs → Push…), after the one done last.
- Workouts' home is titled "Workouts": a workout in progress, else the phase
  card or an Up next card (last time's numbers, Start), then Other workouts
  with a + to build one, Empty workout, and More.
- More (`WorkoutMoreScreen`) holds Phases, Test an exercise, This week and
  Log a past workout. The "Train in phases" promo card is gone from home.
- `ListGroup` takes an optional header `action` (the +).
- Workouts' volume per session is a bar chart from zero (`BarTrend`), the
  latest bar solid and labelled; it was dots scaled min-to-max.

**Meals: a score per food group, set by your goal** *(2026-11-05, live OTA e0e07596, not yet seen on screen)*
Founder: replace the formula (whole-food ratio, nutrient bonus, processed and
strict penalties, the shake rule) with a score on every chip; a plate scores
the average of its chips. The processed side is split into named chips —
In between: Dairy, Protein shake / bar, Bread, pasta & tortillas, Sauces &
dressings; Processed: Frozen & ready meals, Processed meat, Chips &
crackers, Fast food & fried, Sweets & desserts, Sugary drinks — so the user
names what they ate instead of judging how processed it was. Old
Semi-processed / Processed chips are retired (still scored on old plates).
A goal sets the scores: Balanced (default), Build muscle, Plant-forward,
named as eating styles rather than health outcomes. Processed chips score
the same in every goal. Chosen in the first-run intro card or Settings;
Settings → Customize scores changes any chip (only changes are saved, as
`score_overrides`, so a retuned goal still reaches the rest). Each day's
rules snapshot now carries the chip scores, so switching goal never rescores
history; days saved before this keep the formula (`scoreByFormula`). Strict
mode and the admin formula steppers are gone. Prefs now save with
`mergeFields`, so a reset score is really removed. No protein bonus for now
(founder, 2026-11-05). Logic in `services/mealsMath.ts` and
`data/mealGroups.ts` (tested).

**Meals: no set-up meals — log a meal whenever you eat** *(2026-11-05, live OTA e0e07596, not yet seen on screen)*
Founder: setting up Breakfast / Lunch / Dinner didn't fit how people eat. Now
the user taps "Log a meal", picks the food groups, optionally names it, and
saves; each plate keeps the time it was logged and the day lists plates in
that order. Snacks and drinks are just plates ("something extra" and "didn't
eat" are gone, and so is Settings → My meals). A day is pending until it's
closed out, or it closes on its own at midnight (founder, 2026-11-05): worked
out from the date, nothing is written, so a day nobody closes gets no rating
or "why". Closing needs no catch-up step. Past days of the week can still
take a forgotten meal. Old days (meals by slot + extras) are read as plates
(`platesOf`/`normalizeDay`, slot name kept, "didn't eat" dropped) and saved
in the new shape the next time they're edited, never migrated in bulk; Today,
Progress and the dashboard read both. Week screen: a Score row and a Meals
count row replace the per-slot rows. Logic in `services/mealsMath.ts`
(tested). Maestro flows still describe the old layout — see Features → Meals.

**App-wide launch review: the small fixes** *(2026-11-02, not yet seen on screen, not deployed or OTA'd)*
Eight reviewers went through the app; everything small was fixed and tested.
What's left is in `docs/launch-review.md`. Highlights beyond sign-in (below):
- Today: new accounts aren't asked about the week before they signed up;
  active users don't get "Welcome back"; Today reloads after midnight; no
  endless spinner; a session crossing midnight counts once; a rating can't be
  saved twice (fixed log id per session); one sheet at a time; intros rewritten.
- Meditate: a guided recording that plays through always reaches Done; bell
  tap opens Meditate and sounds with the app open; NSDR links can't be wiped
  by a failed load; sessions under a minute don't count.
- Workouts: a failed first load can no longer reset records or today's log;
  offline adds don't hang; no duplicate saved workouts; overnight drafts end
  at their last set.
- Meals: a day is rated once; an all-"didn't eat" day is neutral; scoring
  weights admin-only. Hot & Cold and Avoidance (Lab) fixes too.
- Progress: Day Detail reads one day; unrated sessions show on the calendar.
- Backend (needs deploy): retired social collections locked; only admins
  can start Compose; push crons batched with a longer timeout; dead tokens
  cleared; Challenges crons deleted; privacy and delete-account pages updated.

**Sign-in, onboarding and account fixes before launch** *(2026-11-02, not yet seen on screen)*
- New accounts wait on the spinner until their profile is read, and a profile
  doc with no `created_at` (made by a stray merge write) gets its base fields
  and goes through onboarding (`ensureBaseProfile` in `services/auth.ts`,
  `needsOnboarding` in `services/onboardingSetup.ts`). An account with
  `created_at` but no flag predates the flag and is let in.
- Replay intro opens on the saved setup and reminder; skipping a replay saves
  nothing; "No reminder" turns one off (`planOnboardingFinish`). "Not you? Sign
  out" on the first onboarding screen.
- A notification tap that cold-launches the app is held and followed once the
  navigator is ready and onboarding is done. The push token refreshes on launch.
- Cancelling Google sign-in shows nothing; Firebase errors read as plain text
  (`utils/authErrors.ts`). Delete Account waits the function's 300s and cancels
  reminders only once the delete succeeds. Clear Account empties the `lab_*`
  collections and resets the profile to a new account's.
- Rule targets no longer offer Challenges or Programs (now retired), and
  Programs no longer seeds production when opened.

**The rating is called the override, and it answers back** *(2026-11-01, 78a24bf, live OTA)*
The 1–3 after a session felt like paperwork: explained twice up front, then a
bare Easy / Med / Hard that changed nothing. Now:
- after a rating, the toast says one line back (`services/overrideEcho.ts`):
  the app's override falling from its first two weeks to this week once that's
  true (by half a level or more), otherwise what that level means. A rising
  override is never shown there.
- the buttons say what the start felt like: Barely thought about it / Had to
  push / Nearly didn't (`anchor` in `constants/resistance.ts`), not Easy / Med
  / Hard, which read as how hard the session was.
- one name: **friction** is what makes starting hard, your **override** is
  what it took to start anyway. Used on both rating sheets, the toast, app
  pages, dashboard chips, onboarding, the Today and Progress intros, and the
  friction card's legend ("Override it took").
- a permanent ⓘ on both rating sheets (`components/home/OverrideInfoButton.tsx`):
  How it works / Why this works.
Changed lines use new copy ids, so an older admin edit can't hide them.
Not seen on screen yet: needs a finished session (see "Check the new Today").

**Meditate: first guided NSDR, nsdr-15 is live** *(2026-11-01)*
"Deep rest body scan", 15 min, Regina over brown noise. Written script
(`content/meditations/scripts/nsdr-15.md`), rendered, approved by the founder
and published. It's the first guided recording under NSDR in Meditate.

**Meditate: focus-05, focus-15 and focus-20 are live** *(2026-11-01)*
Rendered from the focus-10 recipe (`scripts/extendRecording.ts`), listened to
and approved by the founder, published to Storage + `guidedRecordings`. The
whole focus series (5 / 10 / 15 / 20 min) is now in Meditate.

**Onboarding for the micro-apps (D4)** *(2026-11-01, 7926923 + 85c51ca, live OTA)*
Four screens replace the seven-beat habit flow: why (the friction is the
training) → apps (all three on, switch off any) → weekly goals (prefilled
3 / 3 / 5, Meals counted in days logged, pick a start app) → evening reminder
(a time, or none; picking one asks iOS). Nothing about habits is created. The
founder chose every option in an interview on 2026-11-01. Along with it:
- default goals are now 3 / 3 / 5 (were 5 / 3 / 7), and Meals' ring counts
  days logged against its goal (it was on-target days out of 7);
- switched-off apps (`users.hidden_apps`) leave Today and the weekly review;
- the start app (`users.start_app`) fills Today's plan until its first rating;
- the rating sheet explains itself once (`seen_intros.rating`), only to
  accounts that have never rated;
- older accounts get a one-time goals sheet (`users.app_goals_set`);
- Settings has Apps and weekly goals and Evening reminder; Meals has its own
  weekly goal setting like the other two.
Logic and tests: `services/appSetup.ts`, `services/closeOutReminder.ts`
(daily local notification, re-synced each launch, skipped by the habit
reminder cleanup), `services/onboardingSetup.ts`.

**Workouts: hide exercises you'll never do** *(2026-11-01, 503e23c, live OTA)*
Every exercise shows by default. In the exercise picker, the eye icon on a
row hides it in one tap, with a few seconds to Undo. Hidden ones leave the
picker, its body-part tiles and My exercises, but a search still lists them
last under "Hidden" (tap the eye to bring one back), so one never seems to be
missing and can't be recreated by name. Settings → Hidden exercises lists
them with Show and Show all. History, stats and workouts that already use
one are untouched. Stored as `WorkoutPrefs.hidden_exercise_ids`; no
migration. `visibleExercises` / `hiddenExercises` / `withExerciseHidden` in
`services/exerciseLibrary.ts` (tested). Checked on a phone by the founder.

**Workouts: 200 more exercises from free-exercise-db** *(2026-11-01, not live yet)*
Built-ins go from 59 to 259, hand-picked from
[free-exercise-db](https://github.com/yuhonas/free-exercise-db) across every
body part. Each comes with its start/end photos (bundled, 6.4 MB) and numbered
steps, shown in the picker thumbnail, the preview and the exercise's stats
screen. The 59 core exercises keep their generated art and cues. Your own
exercise wins a name clash with a new built-in (the built-in is hidden). The
list lives in `content/exercise-library/` (see its README). Rebuild with
`npx tsx scripts/importExerciseLibrary.ts`. **Its photos and steps must be
replaced before any OTA ships: see the ⚠ item at the top of Now.** Ids are
permanent once shipped.

**Workouts: This week — volume per exercise, sets added straight from it** *(2026-11-01, not live yet)*
For tracking by the week instead of by the workout (squat at 60 lb, add
reps until Sunday). Workouts home → This week lists every exercise done
since Monday from any workout: weight, reps, sets and volume, against last
week. "+" adds sets (weight × reps × how many sets, so each is a real set
and PRs stay honest); tapping an exercise shows its sets by day, each
editable or deletable — workout sets included, with records rebuilt. An
optional weekly target (reps, or seconds for holds) shows a progress bar
and keeps the exercise listed before it's been done. Added sets are saved
as an ordinary session, one per day (`log_<date>`, `logged_sets: true`), so
stats, history, PRs and the dashboard count them unchanged. The day's first
logged sets ask "rate it now?" once (founder, 2026-11-01), unless a workout
already ran that day; "Keep logging" leaves a "Rate it" card on This week,
and rating is what counts the day toward the weekly goal. Sets can only be
added for today; distance exercises can't be added here. Logic in
`services/weeklyVolume.ts` (tested); screens `WeeklyVolumeScreen`,
`WeeklyVolumeExerciseScreen`. **Not tried on screen yet.**

**Meals: Recent plates removed from the picker** *(2026-11-01, live OTA)*
Founder: with only a handful of chips it was redundant. The picker opens
straight on the chips. `recentPlates` and its `.maestro/13a`–`13d` flows are
gone; the four earlier weeks still load, for Past weeks.

**Meals: your own foods, a Carbs tag, and reordering meals** *(2026-11-01, 932f4ba, live OTA)*
Settings → My foods: name a food the groups don't fit ("Carb supplement"),
give it a score (starts at the on-target line) and tags. On its own a plate
scores what you gave it; with other food it's one share of the plate at that
score — Chicken + Rice (80) + a 60 food = 73 (founder, 2026-11-01: blend by
share). Its tags show but never add points. A new Carbs tag sits on Grains,
Fruit, Legumes and Semi-processed and is information only, so no existing
score moves. Removing a food archives it; days keep the definitions they
were saved with, and a past day learns any food logged on it later
(`mergeCustomGroups`). Ids are `custom_…`; no migration. Meals also move
up/down in Settings (`moveSlot`). Custom foods can't be a food-group goal
yet. Logic in `services/mealsMath.ts` (tested). Checked in the simulator
2026-11-01 (`.maestro/18a`–`18e`; 18b/18e assume Lunch, Dinner, Breakfast).

**Meals: a protein shake on its own counts as an on-target meal** *(2026-11-01, 2ca2f54, live OTA)*
The Supplements chip is now "Protein shake" (shakes, powder, bars). A plate
that's only a shake scores exactly `on_target_threshold`, strict mode or not,
so a shake-for-lunch counts without sinking the day; before, it scored 5 and
could push the day off. Mixed with food it scores as semi-processed, as
before. Still tagged Protein. The id stays `supplements`, so saved days need
no migration. Vitamins deliberately left out (founder, 2026-11-01: keep it
simple). `isShakeOnly` in `services/mealsMath.ts` (tested).

**Workouts: blocks on the clock (EMOM-style intervals)** *(2026-11-01, live OTA)*
A block can run "On the clock" instead of resting after each set: a round
starts every N seconds and whatever's left after the work is rest. A circuit
fits a whole round in one interval (decision 2026-11-01: option B on the
canvas https://claude.ai/artifact/UCsACsCqRKsfwcLoedoZPY). Finish early →
rest till the next start; finish late → the next round starts at once, no
make-up. Start the clock, Pause/Resume, and "Missed this set" (only before
a round's first set; never logged as a set, so records and volume are
untouched). Each round's work time is kept; the summary shows the average
against the interval and flags it past 85%. Per block: the Rest/On the clock
switch in the block editor. One optional field, `WorkoutBlock.intervalSec`;
old workouts are unchanged. Engine in `services/workoutSession.ts` (tested);
the phase "shorter rests" change skips clock blocks. Checked in the simulator
2026-11-01 with a single exercise (throwaway workout, discarded); three rough
edges it found were fixed the same day.

**Today is the dashboard; habit reminders and the Library tab removed** *(2026-10-31, 1063111, live OTA)*
Today shows the rings, then Overview and a page each for Meditate, Workouts
and Meals, instead of the habit list. The rating sheet, XP, celebrations,
the weekly review and rule pop-ups are unchanged. Habit reminders are no
longer scheduled, and any still on a phone are cancelled on launch. The
Library tab is gone. Not tried on screen yet. Open follow-ups are under
"New Today: what hiding habits left behind".

**Meals: 0-100 spectrum scoring, replacing pass/fail** *(2026-10-26, not live yet)*
Each plate scores 0-100 instead of pass/fail: whole-food ratio dominates,
a small bonus per nutrient tag, a flat penalty for Processed on top of the
ratio dilution it already causes, and (strict mode only) a penalty for
Dairy/Semi-processed/Supplements. A day's score is the plain average of its
plates (meals + extras); on/off is kept for streaks and the habit check-in,
now `average >= on_target_threshold` instead of a miss-counting pass goal.
Daily/weekly food-group goals are a progress readout only — they no longer
gate on/off. No early mid-day verdict: a day stays "pending" until every
meal is logged/skipped. All five weights are admin-tunable in Meals →
Settings (the whole app is already admin-only). `scorePlate`/`scoreVerdict`/
`scoreDay` in `services/mealsMath.ts` (tested); `MealsScoringWeights` in
`types/meals.ts`; defaults in `data/mealGroups.ts`. Old saved days/prefs
missing the `scoring` field are backfilled with defaults on read
(`rulesForDay`, `getMealsPrefs`). Not tried on screen yet.

**Workouts: rest alert when the phone is locked** *(2026-10-24, 0886ce1, live OTA)*
A notification ("Rest's up · Up next: …") when rest ends while the app is in
the background. It's scheduled only on going to the background and called off
on return, so there's no banner on top of the in-app countdown. Asks for
notification permission once, at the first rest. Reuses Meditate's bell.
`screens/Lab/experiments/workouts/useRestBell.ts`. Not yet tried on a phone.

**Meals: Recent plates in the picker** *(2026-10-24, 0886ce1, live OTA)*
Up to 4 plates logged in the last 4 weeks, shown above the chips. Plates from
the same meal come first (your usual lunch when you tap Lunch); for
"something additional", past snacks come first, with their names. A tap fills
the chips and you still press Save, so pass or fail shows first.
Removed 2026-11-01 (see above).

**Workouts: best-set trend per exercise** *(2026-10-24, bebf7b8, live OTA)*
On an exercise's stats screen, above Records: one dot per session (last 12)
for the best set: top weight (× reps), most reps, longest hold or fastest
time. Higher is always better, so a run's time is drawn flipped, and a line
reads "Up 10 lb over 6 sessions". `bestSetTrend` / `describeTrend` in
`services/workoutStats.ts` (tested), `TrendChart` in `StatsParts.tsx`.

**Meals: Past weeks** *(2026-10-24, bebf7b8 + 293a0de, live OTA)*
At the bottom of the week view: the 4 weeks before this one, newest first.
Each shows days on target, a dot per day, plates passed and nutrient
coverage. Each day is scored under the rules it was saved with. Not tappable
yet: the day screen only knows this week. `pastWeeks` in
`services/mealsMath.ts` (tested).

**Meditate: calm before and after** *(2026-10-24, not live yet)*
An optional "How calm do you feel?" row (1 tense to 5 calm) above Begin, and
"How calm do you feel now?" on the Done screen. Saved on the session as
`calm_before` / `calm_after`. After 3 sessions answered both times, Done and
History say "You usually finish 1.5 points calmer". History rows show
"Calm 2 → 4". Logic in `services/meditateMath.ts` (tested); the scale is
`meditate/components/CalmScale.tsx`. Past sessions logged after the fact
don't ask.

**Workouts: test an exercise any time** *(2026-10-24, not live yet)*
A "Test an exercise" card on Workouts home (opens a picker), and a "Test
this" link plus a Tests history on each exercise's stats screen. It's tested
the same way as a phase test, and the result is compared with the last test
done the same way. A weighted test only compares at the same weight, and it
starts at the weight you last tested at. One history combines standalone
tests with phase baselines and retests. Stored in
`users/{uid}/lab_workout_tests`. Logic in `services/exerciseTests.ts`
(tested); the screen is `ExerciseTestScreen.tsx`.

**Already built (found 2026-10-24):** supersets/circuits. A Workouts block
holds several exercises, with rest after each round, not between them.
