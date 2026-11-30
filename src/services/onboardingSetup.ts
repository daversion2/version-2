import { HabitDefinition, getCommitmentField } from '../data/practices';
import type { User } from '../types';
import { defaultTimeForAnchor } from '../data/anchors';
import { RESISTANCE_SCALE } from '../constants/resistance';
import {
  HabitSchedule,
  Schedulable,
  defaultScheduleForTarget,
  describeSchedule,
  scheduleFields,
} from './habitSchedule';

// =============================================================================
// ONBOARDING SETUP — the logic behind the seven-screen first-run flow.
//
// Pure functions only, no Firestore. The screen renders these and writes the
// result; everything that can be got wrong lives here where jest can see it.
// The screen itself is untestable (jest's testMatch excludes .tsx).
//
//   0 intro      what the app is: workouts and meditation, plus one question
//                (how hard was it to start?) — added 2026-11-28, founder's call
//   1 why        resistance is a prediction; acting against it is the override
//   2 twice      the override used twice: getting started, staying with it
//   3 practice   the effort is the training: a brain region
//                linked to tenacity (science first, founder's pick 2026-11-20)
//   4 ratings    the two questions that make it visible; a 3 is never a bad mark
//   5 apps       Meditate, Workouts, Meals: all on, switch off any you won't use
//   6 goals      a weekly goal each (3 / 3 / 5) and one app to start with
//   7 reminder   an evening close-out nudge; picking a time is what asks iOS
//
// Decided 2026-11-01 (pivot decision D4, then the founder's interview): no
// habit is created, the rating is not demoed here (it explains itself the
// first time it opens for real), and nothing personal is asked. The ratings
// screen explains the two questions without asking them. The app setup
// itself lives in services/appSetup.ts, the reminder in closeOutReminder.ts.
//
// The habit helpers further down belong to the seven-beat flow this replaced.
// Only the archived beats in components/onboarding/_archived/ still use them.
// =============================================================================

/**
 * Does this account go to onboarding rather than the app?
 *
 * - true / false on `has_completed_onboarding` decide it.
 * - Flag missing WITH `created_at`: an account from before the flag existed.
 *   Every creation path has always written the two together, so this can only
 *   be an older account, and it is treated as onboarded rather than sent back.
 * - Flag missing WITHOUT `created_at`: the doc was made by a stray merge write
 *   (app_open_count, timezone) before the account was set up — a new user who
 *   has not been through onboarding. AuthContext repairs the base fields.
 * - No profile at all: it couldn't be read (offline). Let them into the app
 *   rather than trap them in onboarding; the next launch reads it again.
 */
export const needsOnboarding = (
  profile: Pick<User, 'has_completed_onboarding' | 'created_at'> | null | undefined
): boolean => {
  if (!profile) return false;
  if (typeof profile.has_completed_onboarding === 'boolean') return !profile.has_completed_onboarding;
  return !profile.created_at;
};

export type OnboardingBeatKey =
  | 'intro'
  | 'why'
  | 'twice'
  | 'practice'
  | 'ratings'
  | 'apps'
  | 'goals'
  | 'reminder'
  // Your voice (Lab switch `voice`)
  | 'voiceWhat'
  | 'voiceChoose'
  | 'voiceName'
  | 'voiceStart'
  | 'voiceKeep'
  | 'voiceSet';

export interface OnboardingBeat {
  key: OnboardingBeatKey;
  /** Label on the forward button. */
  cta: string;
}

export const ONBOARDING_BEATS: OnboardingBeat[] = [
  { key: 'intro', cta: 'Why it’s hard →' },
  { key: 'why', cta: 'When you use it →' },
  { key: 'twice', cta: 'What it builds →' },
  { key: 'practice', cta: 'How it’s measured →' },
  { key: 'ratings', cta: 'Show me the apps →' },
  { key: 'apps', cta: 'Set my goals →' },
  { key: 'goals', cta: 'Next →' },
  { key: 'reminder', cta: 'Start' },
];

/**
 * With Your voice on (docs/voice-and-receipts.md): its first screen says what
 * the app is in place of intro and why, and the choosing screens stand in for
 * ratings, which they show filled in. The rest of the flow is unchanged.
 */
export const VOICE_ONBOARDING_BEATS: OnboardingBeat[] = [
  { key: 'voiceWhat', cta: 'When you use it →' },
  ...ONBOARDING_BEATS.filter((b) => b.key === 'twice' || b.key === 'practice'),
  { key: 'voiceChoose', cta: 'Let’s do it' },
  { key: 'voiceName', cta: 'Next' },
  { key: 'voiceStart', cta: 'Next' },
  { key: 'voiceKeep', cta: 'Done' },
  { key: 'voiceSet', cta: 'Looks good' },
  ...ONBOARDING_BEATS.filter((b) => b.key === 'apps' || b.key === 'goals' || b.key === 'reminder'),
];

export const onboardingBeats = (voice: boolean): OnboardingBeat[] => (voice ? VOICE_ONBOARDING_BEATS : ONBOARDING_BEATS);

/**
 * Which beats offer "just take me to the app": only the first (the intro), before anything
 * has been chosen. Skipping saves the default setup, so Today still has goals.
 */
export const beatAllowsSkip = (key: OnboardingBeatKey): boolean => key === 'intro' || key === 'voiceWhat';

/**
 * The habit setup written on completion. Seeded whole from the chosen habit's
 * definition — the flow no longer has a beat that edits it — and kept as one
 * object rather than six useStates that can disagree with each other.
 */
export interface HabitSetupDraft {
  /** Catalog id of the chosen habit — becomes PracticeInstance.practice_id. */
  definitionId: string;
  /**
   * The amount promised for this habit's `commitmentKey`, or undefined when the
   * habit has no natural amount (make your bed, floss) and adopting it is one tap.
   */
  amount?: number;
  schedule: HabitSchedule;
  /** Completes "After I ___". Free text; may be empty. */
  anchor: string;
  reminderEnabled: boolean;
  /** 'HH:mm' local. */
  reminderTime: string;
}

/** Fallback when an anchor has no natural clock time (or there is no anchor). */
export const FALLBACK_REMINDER_TIME = '08:00';

/**
 * 'HH:mm' as the user's locale writes a time ("7:30 AM"). Falls back to the
 * raw value rather than throwing, so a malformed stored time still renders.
 */
export const formatReminderTime = (hhmm: string): string => {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
};

/**
 * Schedule editing moved to services/habitSchedule when the picker became
 * shared — onboarding is no longer the only screen that chooses days. Re-exported
 * so this module still reads as the whole of the onboarding vocabulary.
 */
export { defaultDaysForTarget, isScheduleValid, toggleDay } from './habitSchedule';

/**
 * Seed a setup draft from the habit's own definition, so beat 3 opens
 * pre-filled and the honest path through it is tap-to-accept. Nothing here is
 * a guess the user has to correct — every value is one the catalog already
 * suggests.
 *
 * DAY-SCHEDULED BY DEFAULT, via defaultScheduleForTarget — the same default the
 * library and custom-habit screens use, so the first habit is set up exactly
 * the way every later one is. See that function for why days win, and what
 * they cost.
 */
export const deriveHabitSetupDraft = (def: HabitDefinition): HabitSetupDraft => {
  const commitment = getCommitmentField(def);
  const anchor = def.action_plan?.anchor ?? '';
  return {
    definitionId: def.id,
    amount: typeof commitment?.default === 'number' ? commitment.default : undefined,
    schedule: defaultScheduleForTarget(def.suggested_target_per_week),
    anchor,
    reminderEnabled: true,
    reminderTime: defaultTimeForAnchor(anchor) ?? FALLBACK_REMINDER_TIME,
  };
};

/** Clamp an amount to its tracking field's bounds. Step is applied by the caller. */
export const clampAmount = (def: HabitDefinition, value: number): number => {
  const field = getCommitmentField(def);
  const min = field?.min ?? 1;
  const max = field?.max ?? Number.MAX_SAFE_INTEGER;
  return Math.max(min, Math.min(max, value));
};

/** Nudge an amount by one step of its field, clamped. */
export const stepAmount = (
  def: HabitDefinition,
  value: number,
  direction: 1 | -1
): number => clampAmount(def, value + direction * (getCommitmentField(def)?.step ?? 1));

/** The draft's schedule in the shape every schedule reader already understands. */
export const draftSchedulable = (draft: HabitSetupDraft): Schedulable =>
  draft.schedule.kind === 'days'
    ? { scheduled_days: draft.schedule.days, target_count_per_week: draft.schedule.days.length }
    : { target_count_per_week: draft.schedule.target };

/**
 * The committed amount with its unit — "20 min", "80 oz". Undefined when the
 * habit has no commitment, so callers omit the clause rather than print a
 * dangling unit. Deliberately mirrors formatCommitment's rules, but reads from
 * the draft rather than a saved instance.
 */
export const describeCommitment = (
  def: HabitDefinition,
  draft: HabitSetupDraft
): string | undefined => {
  const field = getCommitmentField(def);
  if (!field || typeof draft.amount !== 'number') return undefined;
  // A 'scale' commitment has no unit worth showing — "5 adherence" reads as
  // nonsense. Same carve-out formatCommitment makes.
  if (field.type === 'scale') return undefined;
  const shown = draft.amount >= 1000 ? draft.amount.toLocaleString() : String(draft.amount);
  return field.unit === '$' ? `$${shown}` : `${shown} ${field.unit ?? ''}`.trim();
};

/**
 * The promise, spoken back: "20 min, weekdays, after I sit down at my desk."
 *
 * This sentence is the reason beat 3 exists. "Drink more water" has no
 * threshold, so there is no such thing as doing it; the amount, the days and
 * the anchor are what turn a vague intention into something you can keep or
 * miss. Showing it assembled is the difference between the user having filled
 * in three fields and the user having made a commitment.
 */
export const describePromise = (def: HabitDefinition, draft: HabitSetupDraft): string => {
  const parts: string[] = [];
  const amount = describeCommitment(def, draft);
  if (amount) parts.push(amount);
  parts.push(describeSchedule(draftSchedulable(draft)).toLowerCase());
  const anchor = draft.anchor.trim();
  if (anchor) parts.push(`after I ${anchor}`);
  return `${parts.join(', ')}.`;
};

/**
 * What gets written for the chosen habit on completion. Returned as data rather
 * than written here so the shape is assertable without mocking Firestore — the
 * screen hands this straight to createHabit.
 */
export interface HabitCreationPayload {
  name: string;
  practice_id: string;
  category_id?: string;
  target_count_per_week: number;
  scheduled_days?: number[];
  metric_goals?: Record<string, number>;
  action_plan?: { anchor: string };
  group?: HabitDefinition['group'];
  created_by_user: boolean;
  expected_resistance?: number;
  expected_resistance_scale?: number;
}

export const buildHabitCreationPayload = (
  def: HabitDefinition,
  draft: HabitSetupDraft,
  /**
   * A forward-looking resistance guess, 1–3. Stored beside the habit as its
   * "before", never folded into the resistance trend — a prediction is not a rep.
   *
   * The seven-beat flow never passes one: the guess used to be a required beat,
   * and the first real rating now arrives one rep later anyway. The parameter
   * stays because the field is still readable on habits created before the
   * rewrite, and because nothing else would make it cheaper to reintroduce.
   */
  expectedResistance?: number | null
): HabitCreationPayload => {
  const commitment = getCommitmentField(def);
  const anchor = draft.anchor.trim();
  return {
    name: def.name,
    practice_id: def.id,
    category_id: def.category_id,
    // scheduleFields keeps the count in agreement with the days, exactly as
    // setHabitSchedule would — pace, the weekly pips and the trend chart all
    // read the count. Every creation screen goes through it.
    ...scheduleFields(draft.schedule),
    // Only written when the habit actually asks for an amount. An empty map on
    // every other habit would be noise in every document.
    metric_goals:
      commitment && typeof draft.amount === 'number'
        ? { [commitment.key]: draft.amount }
        : undefined,
    action_plan: anchor ? { anchor } : undefined,
    // The scale rides along for the same reason logs carry `resistance_scale`:
    // the old and new scales overlap, so a bare 2 means different things and a
    // value without its scale cannot be read back correctly.
    expected_resistance: typeof expectedResistance === 'number' ? expectedResistance : undefined,
    expected_resistance_scale:
      typeof expectedResistance === 'number' ? RESISTANCE_SCALE : undefined,
    group: def.group,
    // The catalog authored this habit, not the user. Drives isRetiredCurated
    // and the curated-instance matching in ensureCuratedPractices.
    created_by_user: false,
  };
};
