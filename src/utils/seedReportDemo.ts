/**
 * Demo data for Progress's two effort reports: Your receipts and What the voice
 * says. Driven by enableDemoData / disableDemoData in ./seedDemoData.ts, and
 * reversible the same way: every doc carries `is_demo: true`.
 *
 * Built on the demo mini-app sessions (./seedMiniAppDemo.ts), so a rating, its
 * session and what the voice said about it tell one story:
 *   - every session gets a rating. Evening workouts are the hard starts and
 *     morning sits mostly aren't, so the findings have something to find.
 *   - the hardest starts get a line, and bails go on days with no session in
 *     that app, so "Later" comes out as its best line and "Too tired" as noise.
 *   - a few colder plunges and hard Avoidance clears, for Turned it up.
 */

import { collection, doc, getDocs, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';
import { RESISTANCE_SCALE } from '../constants/resistance';
import type { VoiceLineId } from '../data/voiceLines';
import { appCheckinId } from '../services/appCheckins';
import { appRatingLogId } from '../services/practices';
import type { VoiceArgument, VoiceLineApp } from '../services/voiceLines';
import type { CompletedMeditateSession } from '../types/meditate';
import type { CompletedWorkoutSession } from '../types/workouts';
import { toLocalDateString } from './date';

type BatchOp = (batch: ReturnType<typeof writeBatch>) => void;
type Level = 1 | 2 | 3;

const VOICE_LINES_COL = 'voiceLines';
const HOTCOLD_COL = 'lab_hotcold_sessions';
const AVOIDANCE_COL = 'lab_avoidance_tasks';

/** Cycled over the sessions, oldest first. */
const WORKOUT_STARTS: Level[] = [3, 2, 3, 2, 3, 3, 2, 1];
const WORKOUT_KEEPS: Level[] = [2, 1, 3, 2, 2, 1, 3, 2];
const SIT_STARTS: Level[] = [1, 1, 2, 1, 1, 2, 1, 1, 1, 2];
const SIT_KEEPS: Level[] = [1, 2, 1, 1, 2, 1, 1];

/** What it said at starts you took anyway, oldest first: tired early on, later lately. */
const WON_LINES: VoiceLineId[] = [
  'tired', 'tired', 'skip', 'tired', 'dontwant', 'tired', 'notime', 'tired', 'dontwant', 'tired', 'tired', 'skip',
  'dontwant', 'tired', 'notime', 'skip', 'dontwant', 'tired', 'later', 'dontwant', 'skip', 'tired', 'dontwant',
  'notime', 'later', 'skip', 'dontwant', 'tired', 'skip', 'dontwant', 'notime', 'later', 'tired',
];
/** What won, oldest first. */
const LOST_LINES: VoiceLineId[] = [
  'skip', 'tired', 'notime', 'skip', 'dontwant', 'notime', 'tired', 'skip', 'later', 'later', 'later', 'later', 'later',
];

const dayOf = (iso: string): string => toLocalDateString(new Date(iso));

const daysAgo = (n: number, hour: number, now: Date): Date => {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  d.setHours(hour, 12, 0, 0);
  return d;
};

export interface ReportDemo {
  logs: { id: string; data: Record<string, unknown> }[];
  args: VoiceArgument[];
  hotCold: { id: string; data: Record<string, unknown> }[];
  avoidance: { id: string; data: Record<string, unknown> }[];
  xp: number;
}

/** Pure: everything the two reports need, for these demo sessions. */
export const buildReportDemo = (input: {
  workouts: CompletedWorkoutSession[];
  meditate: CompletedMeditateSession[];
  /** Workouts days that have a real session, so no bail lands on one. */
  realWorkoutDates?: readonly string[];
  windowDays: number;
  now: Date;
}): ReportDemo => {
  const { now, windowDays } = input;
  const sessions = [
    ...input.workouts.map((s) => ({ app: 'workouts' as VoiceLineApp, id: s.id, start: s.started_at, end: s.finished_at, sec: s.duration_sec })),
    ...input.meditate.map((s) => ({ app: 'meditate' as VoiceLineApp, id: s.id, start: s.started_at, end: s.finished_at, sec: s.duration_sec })),
  ]
    // Today's later hours haven't happened yet.
    .filter((s) => new Date(s.start).getTime() <= now.getTime())
    .sort((a, b) => a.start.localeCompare(b.start));

  const seen = { workouts: 0, meditate: 0 };
  let xp = 0;
  const rated = sessions.map((s) => {
    const i = seen[s.app]++;
    const start = s.app === 'workouts' ? WORKOUT_STARTS[i % WORKOUT_STARTS.length] : SIT_STARTS[i % SIT_STARTS.length];
    const keep = s.app === 'workouts' ? WORKOUT_KEEPS[i % WORKOUT_KEEPS.length] : SIT_KEEPS[i % SIT_KEEPS.length];
    xp += start;
    return { ...s, start, keep, startedAt: s.start };
  });

  const logs = rated.map((s) => ({
    id: appRatingLogId(s.app, s.id),
    data: {
      type: 'nudge',
      reference_id: appCheckinId(s.app),
      app_id: s.app,
      session_id: s.id,
      points: s.start,
      difficulty: s.start === 1 ? 1 : 2,
      resistance: s.start,
      resistance_scale: RESISTANCE_SCALE,
      override_rated: 'start',
      keep_going: s.keep,
      metrics: { duration_min: Math.max(1, Math.round(s.sec / 60)) },
      date: dayOf(s.startedAt),
      completed_at: s.end,
      is_demo: true,
    },
  }));

  const arg = (a: Omit<VoiceArgument, 'is_demo'>): VoiceArgument => ({ ...a, is_demo: true });
  const won = rated
    .filter((s) => s.start >= 2)
    .slice(-WON_LINES.length)
    .map((s, i) =>
      arg({
        id: s.id,
        app: s.app,
        line: WON_LINES[i],
        outcome: 'went',
        source: 'start',
        date: dayOf(s.startedAt),
        at: s.startedAt,
        start: s.start,
      })
    );

  // Bails: days without a workout, spread over the window, after work.
  const taken = new Set([...rated.filter((s) => s.app === 'workouts').map((s) => dayOf(s.startedAt)), ...(input.realWorkoutDates ?? [])]);
  const free: Date[] = [];
  for (let n = windowDays - 1; n >= 1; n--) {
    const d = daysAgo(n, 18, now);
    if (!taken.has(toLocalDateString(d))) free.push(d);
  }
  const count = Math.min(LOST_LINES.length, free.length);
  const lost = Array.from({ length: count }, (_, i) => {
    const at = free[Math.floor((i * free.length) / count)];
    const date = toLocalDateString(at);
    return arg({
      id: `demo_bail_workouts_${date}`,
      app: 'workouts',
      line: LOST_LINES[LOST_LINES.length - count + i],
      outcome: 'lost',
      source: 'bail',
      date,
      at: at.toISOString(),
    });
  });

  // Colder each time, so Turned it up has a plunge.
  const hotCold = [11.1, 10, 8.9].map((temp_c, i) => {
    const at = daysAgo(Math.max(1, 12 - i * 5), 8, now);
    return {
      id: `demo_hc_${toLocalDateString(at)}`,
      data: {
        id: `demo_hc_${toLocalDateString(at)}`,
        kind: 'cold',
        date: toLocalDateString(at),
        logged_at: at.toISOString(),
        duration_sec: 120,
        temp_c,
        resistance: 3,
        resistance_scale: RESISTANCE_SCALE,
        is_demo: true,
      },
    };
  });
  const avoidance = ['Call the dentist', 'Sort the insurance claim'].map((text, i) => {
    const at = daysAgo(3 + i * 6, 12, now);
    const id = `demo_av_${i}`;
    return {
      id,
      data: {
        id,
        text,
        created_at: daysAgo(30, 9, now).toISOString(),
        created_date: toLocalDateString(daysAgo(30, 9, now)),
        forecast: 3,
        status: 'done',
        done_date: toLocalDateString(at),
        done_at: at.toISOString(),
        resistance: (i === 0 ? 2 : 3) as Level,
        resistance_scale: RESISTANCE_SCALE,
        is_demo: true,
      },
    };
  });

  return { logs, args: [...won, ...lost], hotCold, avoidance, xp };
};

const ref = (userId: string, col: string, id: string) => doc(db, 'users', userId, col, id);

export const reportDemoOps = (userId: string, demo: ReportDemo): BatchOp[] => [
  ...demo.logs.map((l) => (b: ReturnType<typeof writeBatch>) =>
    b.set(ref(userId, 'completionLogs', l.id), { user_id: userId, ...l.data })
  ),
  ...demo.args.map((a) => (b: ReturnType<typeof writeBatch>) => b.set(ref(userId, VOICE_LINES_COL, a.id), a)),
  ...demo.hotCold.map((h) => (b: ReturnType<typeof writeBatch>) => b.set(ref(userId, HOTCOLD_COL, h.id), h.data)),
  ...demo.avoidance.map((t) => (b: ReturnType<typeof writeBatch>) => b.set(ref(userId, AVOIDANCE_COL, t.id), t.data)),
];

/** The rating logs go with the sweep of completionLogs in seedDemoData. */
export const reportDemoDeleteOps = async (userId: string): Promise<BatchOp[]> => {
  const snaps = await Promise.all(
    [VOICE_LINES_COL, HOTCOLD_COL, AVOIDANCE_COL].map((c) =>
      getDocs(query(collection(db, 'users', userId, c), where('is_demo', '==', true)))
    )
  );
  return snaps.flatMap((s) => s.docs.map((d) => (b: ReturnType<typeof writeBatch>) => b.delete(d.ref)));
};
