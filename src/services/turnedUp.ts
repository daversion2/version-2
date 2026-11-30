import type { AvoidanceTask } from '../types/avoidance';
import type { HotColdSession, TempUnit } from '../types/hotcold';
import type { CompletedMeditateSession } from '../types/meditate';
import type { CompletedWorkoutSession, Exercise, WeightUnit } from '../types/workouts';
import { getWeekStart, toLocalDateString } from '../utils/date';
import { addDays } from './habitSchedule';
import { displayTemp } from './hotcoldMath';
import { formatNumber, toDisplayWeight } from './workoutMath';
import { copyText, declareCopy } from './appCopy';
import type { ReceiptApp } from './receipts';

// =============================================================================
// TURNED IT UP (docs/voice-and-receipts.md, step 6): the times this month they
// picked something harder, for the receipts card.
//
// "Harder" is measured against their BEST of the four weeks before, not the
// session before: 15 → 10 → 15 minutes is a bounce back, not a turn-up. With
// nothing to compare in those four weeks, nothing is claimed. A day counts
// once per thing, at its hardest.
//
//   Meditate   a longer sit or breathwork session (NSDR is rest, so never)
//   Hot & Cold a colder plunge (never a hotter sauna: not something to push)
//   Workouts   a heavier top set on a weight exercise
//   The week   more sessions than the weekly goal (today's goal: past goals
//              aren't stored)
//   Avoidance  clearing something they expected to be, or that was, a 3
// =============================================================================

export const COMPARE_DAYS = 28;
/** Chips on the card; the rest are only counted. */
export const MAX_CHIPS = 6;

export interface TurnUpChip {
  key: string;
  app: ReceiptApp;
  text: string;
  /** The latest day it happened. */
  date: string;
}

export interface TurnedUp {
  /** Every turn-up this month, chips or not. */
  count: number;
  /** One per thing, newest first. */
  chips: TurnUpChip[];
  /** Things turned up beyond the chips shown. */
  more: number;
}

// Admin-editable (Admin → All wording, "receipts.up.*").
const LINES = declareCopy({
  'receipts.up.one': '1 time you picked something harder.',
  'receipts.up.many': '{n} times you picked something harder.',
  'receipts.up.sit': 'Sit, {from} → {to} min',
  'receipts.up.breathe': 'Breathwork, {from} → {to} min',
  'receipts.up.plunge': 'Plunge, {from}° → {to}°{unit}',
  'receipts.up.lift': '{name}, {from} → {to} {unit}',
  'receipts.up.week.workouts': '{n} workouts, goal {goal}',
  'receipts.up.week.meditate': '{n} sits, goal {goal}',
  'receipts.up.cleared': 'Cleared: {task}',
  'receipts.up.more': '+{n} more',
});
const line = (key: keyof typeof LINES, vars?: Record<string, string | number>) => copyText(key, LINES[key], vars);

export const turnedUpLine = (count: number): string =>
  count === 1 ? line('receipts.up.one') : line('receipts.up.many', { n: count });
export const moreLine = (n: number): string => line('receipts.up.more', { n });

// --- Beating your recent best --------------------------------------------------

interface Mark {
  date: string;
  value: number;
}

interface Step {
  date: string;
  from: number;
  to: number;
}

/** The days a value beat everything in the four weeks before it. `harder` says which way is up. */
export const stepsUp = (marks: Mark[], harder: 'higher' | 'lower'): Step[] => {
  const beats = (a: number, b: number) => (harder === 'higher' ? a > b : a < b);
  const byDay = new Map<string, number>();
  for (const m of marks) {
    const best = byDay.get(m.date);
    if (best === undefined || beats(m.value, best)) byDay.set(m.date, m.value);
  }
  const days = [...byDay].map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date));
  const out: Step[] = [];
  days.forEach((d, i) => {
    const from = addDays(d.date, -COMPARE_DAYS);
    const before = days.slice(0, i).filter((p) => p.date >= from);
    if (!before.length) return;
    const best = before.reduce((b, p) => (beats(p.value, b) ? p.value : b), before[0].value);
    if (beats(d.value, best)) out.push({ date: d.date, from: best, to: d.value });
  });
  return out;
};

// --- The month -------------------------------------------------------------------

export interface TurnedUpInput {
  today: string;
  meditate: CompletedMeditateSession[];
  hotCold: HotColdSession[];
  tempUnit: TempUnit;
  workouts: CompletedWorkoutSession[];
  exercisesById: Record<string, Exercise>;
  weightUnit: WeightUnit;
  avoidance: AvoidanceTask[];
  /** Sessions a day per app, counted the way Today counts them (progress.appSessionsByDay). */
  sessionDays: Map<string, { meditate?: number; workouts?: number }>;
  goals: { meditate: number; workouts: number };
}

/** On an assisted machine more weight is more help. */
const isAssisted = (e: Exercise): boolean => /\bassist/i.test(e.name);

const TASK_MAX = 28;
const shorten = (text: string): string => {
  const chars = Array.from(text.trim());
  return chars.length <= TASK_MAX ? chars.join('') : `${chars.slice(0, TASK_MAX - 1).join('').trimEnd()}…`;
};

export const buildTurnedUp = (input: TurnedUpInput): TurnedUp => {
  const { today } = input;
  const month = today.slice(0, 7);
  const thisMonth = (date: string) => date.startsWith(month) && date <= today;

  let count = 0;
  const all: TurnUpChip[] = [];

  /** Every step counts; the chip spans the month's first to its last. */
  const track = (key: string, app: ReceiptApp, steps: Step[], text: (from: number, to: number) => string) => {
    const mine = steps.filter((s) => thisMonth(s.date));
    if (!mine.length) return;
    count += mine.length;
    const last = mine[mine.length - 1];
    all.push({ key, app, date: last.date, text: text(mine[0].from, last.to) });
  };

  for (const mode of ['sit', 'breathe'] as const) {
    const marks = input.meditate
      .filter((s) => s.mode === mode)
      .map((s) => ({ date: s.date, value: Math.round(s.duration_sec / 60) }));
    track(mode, 'meditate', stepsUp(marks, 'higher'), (from, to) => line(`receipts.up.${mode}`, { from, to }));
  }

  // Compared as shown, so 52.1° to 51.9° isn't a step.
  const plunges = input.hotCold
    .filter((s) => s.kind === 'cold')
    .map((s) => ({ date: s.date, value: displayTemp(s.temp_c, input.tempUnit) }));
  track('plunge', 'hotcold', stepsUp(plunges, 'lower'), (from, to) =>
    line('receipts.up.plunge', { from, to, unit: input.tempUnit })
  );

  const lifts = new Map<string, Mark[]>();
  for (const s of input.workouts) {
    const date = toLocalDateString(new Date(s.started_at));
    for (const set of s.blocks.flatMap((b) => b.sets)) {
      const e = input.exercisesById[set.exerciseId];
      if (!e || e.kind !== 'weight' || isAssisted(e) || !set.weightKg || !set.reps) continue;
      lifts.set(e.id, [...(lifts.get(e.id) ?? []), { date, value: toDisplayWeight(set.weightKg, input.weightUnit) }]);
    }
  }
  for (const [id, marks] of lifts) {
    track(`lift:${id}`, 'workouts', stepsUp(marks, 'higher'), (from, to) =>
      line('receipts.up.lift', {
        name: input.exercisesById[id].name,
        from: formatNumber(from),
        to: formatNumber(to),
        unit: input.weightUnit,
      })
    );
  }

  // A week counts on the day it went past the goal.
  const days = [...input.sessionDays].sort(([a], [b]) => a.localeCompare(b));
  for (const app of ['workouts', 'meditate'] as const) {
    const goal = input.goals[app];
    const weeks = new Map<string, { n: number; passedOn?: string }>();
    for (const [date, counts] of days) {
      const n = counts[app] ?? 0;
      if (!n || date > today) continue;
      const week = toLocalDateString(getWeekStart(new Date(`${date}T12:00:00`)));
      const w = weeks.get(week) ?? { n: 0 };
      w.n += n;
      if (w.n > goal && !w.passedOn) w.passedOn = date;
      weeks.set(week, w);
    }
    for (const [week, w] of weeks) {
      if (!w.passedOn || !thisMonth(w.passedOn)) continue;
      count += 1;
      all.push({ key: `week:${app}:${week}`, app, date: w.passedOn, text: line(`receipts.up.week.${app}`, { n: w.n, goal }) });
    }
  }

  for (const t of input.avoidance) {
    if (t.status !== 'done' || !t.done_date || !thisMonth(t.done_date)) continue;
    if (t.forecast !== 3 && t.resistance !== 3) continue;
    count += 1;
    all.push({
      key: `cleared:${t.id}`,
      app: 'avoidance',
      date: t.done_date,
      text: line('receipts.up.cleared', { task: shorten(t.text) }),
    });
  }

  const chips = all.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
  return { count, chips: chips.slice(0, MAX_CHIPS), more: Math.max(0, chips.length - MAX_CHIPS) };
};
