import {
  collection,
  query,
  getDocs,
  doc,
  getDoc,
  deleteDoc,
  updateDoc,
  where,
  limit,
  increment,
} from 'firebase/firestore';
import type { DocumentReference } from 'firebase/firestore';
import { subtractWillpowerPoints, recalculateUserStats } from './willpower';
import { getTodayString, getYesterdayString, toLocalDateString } from '../utils/date';
import { getActiveHabits, getWeeklyCompletionCounts, getHabitsStreaks } from './practices';
import { db } from './firebase';
import { CompletionLog, Challenge } from '../types';
import { appIdFromCheckinId, TodayAppId } from './appCheckins';
import { MINI_APPS } from './miniApps';
import { ratingDates, sessionsByDay } from './homeDashboard';
import type { HomeAppData } from './homeDashboardLoad';
import { platesOf } from './mealsMath';
import { copyText } from './appCopy';

/** Ratings earn their own 1–3 as XP since the end of this day; before it a streak multiplier applied. */
const RATED_XP_SINCE = '2026-10-12';

/**
 * The XP a log earned. Until 2026-11-29 a rated log stored at most 2 points
 * (the old easy/challenging binary) while a 3 earned 3, so a delete left 1 XP
 * behind. New logs store what they earned; this reads the older ones right.
 */
export const earnedXp = (log: Pick<CompletionLog, 'type' | 'points' | 'resistance' | 'resistance_scale' | 'completed_at'>): number => {
  const rated = log.type === 'nudge' && log.resistance === 3 && log.resistance_scale === 3 && (log.points ?? 0) === 2;
  return rated && (log.completed_at ?? '') >= RATED_XP_SINCE ? 3 : log.points || 0;
};

export interface EnrichedCompletionLog extends CompletionLog {
  name: string;
}

/**
 * One day's check-ins, named. Reads only that day: `date ==` is a single-field
 * equality, served by Firestore's automatic index (no composite index). Then
 * only the habit and challenge docs those logs point at, not every one the
 * account has ever had.
 */
export const getCompletionLogsWithNames = async (
  userId: string,
  date: string
): Promise<EnrichedCompletionLog[]> => {
  const logSnap = await getDocs(query(logsRef(userId), where('date', '==', date)));
  const logs = withoutMirrors(logSnap.docs.map((d) => ({ id: d.id, ...d.data() } as CompletionLog)));

  // Cravings and app sessions are named without a doc.
  const challengeIds = new Set<string>();
  const habitIds = new Set<string>();
  for (const log of logs) {
    if (log.type === 'craving' || !log.reference_id || appIdFromCheckinId(log.reference_id)) continue;
    (log.type === 'challenge' ? challengeIds : habitIds).add(log.reference_id);
  }
  const nameOf = async (ref: DocumentReference): Promise<string | undefined> => {
    try {
      const snap = await getDoc(ref);
      return snap.exists() ? (snap.data() as { name?: string }).name : undefined;
    } catch {
      return undefined; // a missing name reads "Unknown"; it shouldn't hide the day
    }
  };
  const [challengeNames, habitNames] = await Promise.all([
    Promise.all([...challengeIds].map(async (id) => [id, await nameOf(doc(db, 'users', userId, 'challenges', id))] as const)),
    Promise.all([...habitIds].map(async (id) => [id, await nameOf(doc(db, 'users', userId, 'habits', id))] as const)),
  ]);
  const challengeMap = new Map(challengeNames);
  const habitMap = new Map(habitNames);

  return logs
    .map((log) => {
      if (log.type === 'craving') {
        return { ...log, name: 'Craving Crusher' };
      }
      const name = log.type === 'challenge' ? challengeMap.get(log.reference_id) : habitMap.get(log.reference_id);
      return {
        ...log,
        points: earnedXp(log),
        // An app session is filed under `app:<id>` — no habit doc to name it.
        name: name || appNameFor(log.reference_id) || 'Unknown',
      };
    })
    .sort((a, b) => (b.completed_at || '').localeCompare(a.completed_at || ''));
};

/** The small grey label under a check-in on the day's page. */
export const logKindLabel = (log: Pick<CompletionLog, 'type' | 'reference_id'>): string => {
  if (log.type === 'challenge') return copyText('progress.logKind.challenge', 'Challenge');
  if (log.type === 'craving') return copyText('progress.logKind.craving', 'Craving');
  // App sessions are named after their app already; "Habit" would be wrong.
  if (appIdFromCheckinId(log.reference_id)) return copyText('progress.logKind.session', 'Session');
  return copyText('progress.logKind.habit', 'Habit');
};

/**
 * An app session also writes a mirror log onto its matching habit
 * (practices.logMirrorCompletion). That copy is bookkeeping, not a second
 * session, so nothing on Progress counts or lists it.
 */
export const withoutMirrors = (logs: CompletionLog[]): CompletionLog[] => logs.filter((l) => !l.mirror_of);

const appNameFor = (referenceId: string): string | undefined => {
  const appId = appIdFromCheckinId(referenceId);
  return appId ? MINI_APPS[appId].title : undefined;
};

const logsRef = (userId: string) =>
  collection(db, 'users', userId, 'completionLogs');

const challengesRef = (userId: string) =>
  collection(db, 'users', userId, 'challenges');

export const getCompletionLogs = async (
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<CompletionLog[]> => {
  const snap = await getDocs(query(logsRef(userId)));
  let logs = withoutMirrors(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CompletionLog)));

  if (startDate) {
    logs = logs.filter((l) => l.date >= startDate);
  }
  if (endDate) {
    logs = logs.filter((l) => l.date <= endDate);
  }

  return logs.sort((a, b) => b.date.localeCompare(a.date));
};

export const calculateWPQ = async (userId: string): Promise<number> => {
  const tenDaysAgo = new Date();
  tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
  const startDate = toLocalDateString(tenDaysAgo);
  const today = getTodayString();

  const snap = await getDocs(query(challengesRef(userId)));
  const challenges = snap.docs
    .map((d) => d.data() as Challenge)
    .filter(
      (c) =>
        (c.status === 'completed' || c.status === 'failed') &&
        c.date >= startDate &&
        c.date <= today
    );

  if (challenges.length === 0) return 0;

  const total = challenges.reduce((sum, c) => sum + (c.difficulty_actual || 0), 0);
  return Math.round((total / challenges.length) * 10) / 10;
};

export const calculateStreak = async (userId: string): Promise<number> => {
  const snap = await getDocs(query(logsRef(userId)));
  if (snap.empty) return 0;

  const dates = [
    ...new Set(snap.docs.map((d) => d.data().date as string)),
  ].sort().reverse();

  let streak = 0;
  const start = new Date();
  if (dates[0] === getYesterdayString()) {
    start.setDate(start.getDate() - 1);
  }

  for (let i = 0; i < dates.length; i++) {
    const expected = new Date(start);
    expected.setDate(expected.getDate() - i);
    if (dates[i] === toLocalDateString(expected)) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
};

export const getTotalPoints = async (
  userId: string,
  startDate?: string
): Promise<number> => {
  const snap = await getDocs(query(logsRef(userId)));
  let docs = snap.docs.map((d) => d.data());

  if (startDate) {
    docs = docs.filter((d) => (d.date as string) >= startDate);
  }

  return docs.reduce((sum, d) => sum + (d.points as number), 0);
};

/**
 * Delete a single completion log (one rep), reversing everything the write did.
 *
 * Logging a practice increments the user's lifetime counters, so deleting one
 * has to decrement them or they ratchet upward forever — and those counters are
 * not cosmetic: `totalHabitsCompleted` gates the Training unlock at 3 and fills
 * {habits_completed} in notification copy, and `practices_tried` fills
 * {practices_tried}. `practices_tried` only comes down when this was the
 * practice's LAST remaining rep, since it counts distinct practices tried
 * rather than reps.
 */
export const deleteCompletionLog = async (
  userId: string,
  logId: string
): Promise<{ pointsRemoved: number }> => {
  const logRef = doc(db, 'users', userId, 'completionLogs', logId);
  const logSnap = await getDoc(logRef);

  if (!logSnap.exists()) {
    throw new Error('Completion log not found');
  }

  const logData = logSnap.data() as CompletionLog;
  const points = earnedXp(logData);
  const isPracticeRep = logData.type === 'nudge';

  // Was this the practice's last rep? Read BEFORE the delete — afterwards the
  // remaining-count query can't tell "never logged" from "just deleted".
  let wasLastRepOfPractice = false;
  if (isPracticeRep) {
    try {
      // Two is enough to tell "only this one" from "others too". Equality
      // filters plus a limit, no orderBy: Firestore merges the single-field
      // indexes, so this needs no composite index.
      const remaining = await getDocs(
        query(
          logsRef(userId),
          where('type', '==', 'nudge'),
          where('reference_id', '==', logData.reference_id),
          limit(2)
        )
      );
      wasLastRepOfPractice = remaining.docs.filter((d) => d.id !== logId).length === 0;
    } catch (err) {
      console.warn('Failed to check remaining reps before delete:', err);
    }
  }

  await deleteDoc(logRef);
  markProgressStale();

  // Subtract points from user's total
  if (points > 0) {
    await subtractWillpowerPoints(userId, points);
  }

  // Roll back the lifetime counters logHabitCompletion/completePractice bumped.
  // Best-effort: the log is already gone, so a counter failure must not surface
  // as "delete failed" and invite a retry that deletes something else.
  if (isPracticeRep) {
    try {
      await updateDoc(doc(db, 'users', userId), {
        totalHabitsCompleted: increment(-1),
        ...(wasLastRepOfPractice ? { practices_tried: increment(-1) } : {}),
      });
    } catch (err) {
      console.warn('Failed to decrement completion counters:', err);
    }
  }

  // Recalculate streak
  await recalculateUserStats(userId);

  return { pointsRemoved: points };
};

// Update a completion log (for editing points/difficulty)
export const updateCompletionLog = async (
  userId: string,
  logId: string,
  data: Partial<CompletionLog>
): Promise<void> => {
  const logRef = doc(db, 'users', userId, 'completionLogs', logId);
  await updateDoc(logRef, data);
  markProgressStale();
};

// Get a single completion log by ID
export const getCompletionLogById = async (
  userId: string,
  logId: string
): Promise<CompletionLog | null> => {
  const logRef = doc(db, 'users', userId, 'completionLogs', logId);
  const snap = await getDoc(logRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as CompletionLog;
};

// --- Progress Analytics ---

export const get7DayCompletionRate = async (
  userId: string
): Promise<{ rate: number; activeDays: number; totalDays: 7 }> => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const startDate = toLocalDateString(sevenDaysAgo);
  const today = getTodayString();
  const logs = await getCompletionLogs(userId, startDate, today);
  const activeDays = new Set(logs.map((l) => l.date)).size;
  return { rate: activeDays / 7, activeDays, totalDays: 7 };
};

export const getWeekComparison = async (
  userId: string
): Promise<{ thisWeek: number; lastWeek: number; bestWeek: number }> => {
  const allLogs = await getCompletionLogs(userId);

  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const thisMonday = new Date(now);
  thisMonday.setDate(now.getDate() + mondayOffset);
  const thisMondayStr = toLocalDateString(thisMonday);
  const todayStr = toLocalDateString(now);

  const lastMonday = new Date(thisMonday);
  lastMonday.setDate(thisMonday.getDate() - 7);
  const lastMondayStr = toLocalDateString(lastMonday);
  const lastSunday = new Date(thisMonday);
  lastSunday.setDate(thisMonday.getDate() - 1);
  const lastSundayStr = toLocalDateString(lastSunday);

  let thisWeek = 0;
  let lastWeek = 0;
  const dateCountMap = new Map<string, number>();

  allLogs.forEach((log) => {
    if (log.date >= thisMondayStr && log.date <= todayStr) thisWeek++;
    if (log.date >= lastMondayStr && log.date <= lastSundayStr) lastWeek++;
    dateCountMap.set(log.date, (dateCountMap.get(log.date) || 0) + 1);
  });

  // Find best 7-day window
  const sortedDates = [...dateCountMap.keys()].sort();
  let bestWeek = thisWeek;
  for (const startStr of sortedDates) {
    const windowEnd = new Date(startStr + 'T00:00:00');
    windowEnd.setDate(windowEnd.getDate() + 6);
    const windowEndStr = toLocalDateString(windowEnd);
    const count = allLogs.filter((l) => l.date >= startStr && l.date <= windowEndStr).length;
    if (count > bestWeek) bestWeek = count;
  }

  return { thisWeek, lastWeek, bestWeek };
};

export const getRecoverySpeed = async (
  userId: string
): Promise<{ avgDaysToRecover: number; totalGaps: number }> => {
  const allLogs = await getCompletionLogs(userId);
  if (allLogs.length === 0) return { avgDaysToRecover: 0, totalGaps: 0 };

  const uniqueDates = [...new Set(allLogs.map((l) => l.date))].sort();
  const gaps: number[] = [];

  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(uniqueDates[i - 1]);
    const curr = new Date(uniqueDates[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000) - 1;
    if (diffDays > 0) gaps.push(Math.min(diffDays, 30));
  }

  if (gaps.length === 0) return { avgDaysToRecover: 0, totalGaps: 0 };
  const avg = gaps.reduce((sum, g) => sum + g, 0) / gaps.length;
  return { avgDaysToRecover: Math.round(avg * 10) / 10, totalGaps: gaps.length };
};

export const getDayOfWeekPattern = async (
  userId: string
): Promise<Record<number, number>> => {
  const allLogs = await getCompletionLogs(userId);
  const pattern: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };

  allLogs.forEach((log) => {
    const [y, m, d] = log.date.split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    pattern[dow] = (pattern[dow] || 0) + 1;
  });

  return pattern;
};

export interface HabitHealthScore {
  id: string;
  name: string;
  score: number;
  weekCompletions: number;
  weekTarget: number;
  currentStreak: number;
}

// --- New Progress Analytics (accumulation-focused) ---

export const getTotalActions = async (
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<number> => {
  const logs = await getCompletionLogs(userId, startDate, endDate);
  return logs.length;
};

export const getActiveDaysCount = async (
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<number> => {
  const logs = await getCompletionLogs(userId, startDate, endDate);
  return new Set(logs.map((l) => l.date)).size;
};

export interface WeeklyTrendPoint {
  weekStart: string;
  count: number;
}

export const getActivityTrendByWeek = async (
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<WeeklyTrendPoint[]> => {
  const logs = await getCompletionLogs(userId, startDate, endDate);
  if (logs.length === 0) return [];

  // Group logs by ISO week (Monday start)
  const weekMap = new Map<string, number>();

  logs.forEach((log) => {
    const d = new Date(log.date + 'T00:00:00');
    const day = d.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(d);
    monday.setDate(d.getDate() + mondayOffset);
    const weekStart = toLocalDateString(monday);
    weekMap.set(weekStart, (weekMap.get(weekStart) || 0) + 1);
  });

  return [...weekMap.entries()]
    .map(([weekStart, count]) => ({ weekStart, count }))
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
};

export const getBestStreak = async (userId: string): Promise<number> => {
  const allLogs = await getCompletionLogs(userId);
  if (allLogs.length === 0) return 0;

  const uniqueDates = [...new Set(allLogs.map((l) => l.date))].sort();
  let best = 1;
  let current = 1;

  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(uniqueDates[i - 1] + 'T00:00:00');
    const curr = new Date(uniqueDates[i] + 'T00:00:00');
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);

    if (diffDays === 1) {
      current++;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }

  return best;
};

export const getPeriodBreakdown = async (
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<{ habits: number; challenges: number }> => {
  const logs = await getCompletionLogs(userId, startDate, endDate);
  let habits = 0;
  let challenges = 0;

  logs.forEach((log) => {
    if (log.type === 'nudge') habits++;
    else if (log.type === 'challenge') challenges++;
  });

  return { habits, challenges };
};

export const getHabitHealthScores = async (userId: string): Promise<HabitHealthScore[]> => {
  const [habits, weeklyCounts] = await Promise.all([
    getActiveHabits(userId),
    getWeeklyCompletionCounts(userId),
  ]);
  if (habits.length === 0) return [];

  // The habits themselves, not their ids: a streak is only meaningful against
  // the schedule that produced it.
  const streaks = await getHabitsStreaks(userId, habits);

  return habits
    .map((h) => {
      const weekCompletions = weeklyCounts[h.id] || 0;
      const weekTarget = h.target_count_per_week || 3;
      return {
        id: h.id,
        name: h.name,
        score: Math.min(1, weekCompletions / weekTarget),
        weekCompletions,
        weekTarget,
        currentStreak: streaks[h.id]?.currentStreak || 0,
      };
    })
    .sort((a, b) => b.score - a.score);
};

// --- Days you showed up (Progress calendar + the day's page) ---------------------

/** One day's app sessions; Meals is 1 when anything was logged. */
export type DayAppSessions = Partial<Record<TodayAppId, number>>;

const DAY_APP_ORDER: TodayAppId[] = ['meditate', 'workouts', 'meals'];

const workoutDate = (startedAt: string): string => toLocalDateString(new Date(startedAt));

/**
 * Sessions per day per app, counted the way Today counts them
 * (homeDashboard.buildHomeDashboard's day streak): a finished session counts
 * whether or not it was rated, and a day with any meal logged counts for
 * Meals. Craving Crusher doesn't. A test keeps the days in step with Today's.
 */
export const appSessionsByDay = (apps: HomeAppData, logs: CompletionLog[]): Map<string, DayAppSessions> => {
  const perApp: Record<TodayAppId, Map<string, number>> = {
    meditate: sessionsByDay(apps.meditateSessions.map((s) => s.date), ratingDates(logs, 'meditate')),
    workouts: sessionsByDay(apps.workoutSessions.map((s) => workoutDate(s.started_at)), ratingDates(logs, 'workouts')),
    meals: new Map(
      Object.entries(apps.mealsDays)
        .filter(([, day]) => platesOf(day).length > 0)
        .map(([date]) => [date, 1] as [string, number])
    ),
  };
  const out = new Map<string, DayAppSessions>();
  for (const appId of DAY_APP_ORDER) {
    for (const [date, n] of perApp[appId]) {
      if (n <= 0 || date > apps.today) continue;
      out.set(date, { ...out.get(date), [appId]: n });
    }
  }
  return out;
};

/**
 * Every day the calendar dots: Today's session days, plus any day with a
 * check-in on it (older habit, challenge and craving check-ins included, so
 * history from before the apps doesn't vanish).
 */
export const showedUpDays = (sessionDays: Iterable<string>, logs: Pick<CompletionLog, 'date'>[]): Set<string> =>
  new Set([...sessionDays, ...logs.map((l) => l.date)]);

/** "Meditate · 2 sessions", "Meals · logged" — the day's page, in app order. */
export const describeDaySessions = (day: DayAppSessions | undefined): string[] =>
  DAY_APP_ORDER.filter((id) => (day?.[id] ?? 0) > 0).map((id) => {
    const n = day![id] as number;
    if (id === 'meals') return `${MINI_APPS[id].title} · logged`;
    return `${MINI_APPS[id].title} · ${n} ${n === 1 ? 'session' : 'sessions'}`;
  });

// The day's page sits on top of Progress, which has already read every app's
// sessions. It hands them over here instead of the day's page reading them all
// again. Memory only: a cold open of the day's page just shows its check-ins.
let daySessionsCache: { userId: string; byDay: Map<string, DayAppSessions> } | null = null;

export const rememberDaySessions = (userId: string, byDay: Map<string, DayAppSessions>): void => {
  daySessionsCache = { userId, byDay };
};

export const daySessionsFor = (userId: string, date: string): DayAppSessions | undefined =>
  daySessionsCache?.userId === userId ? daySessionsCache.byDay.get(date) : undefined;

// --- When Progress reads again ----------------------------------------------------

/** A tab switch inside this is served from what's on screen. */
export const PROGRESS_REFRESH_MS = 60_000;

// Bumped by every change made from Progress itself (deleting or editing a
// check-in), so coming back from the day's page always reads fresh.
let progressVersion = 0;
export const markProgressStale = (): void => {
  progressVersion++;
};
export const getProgressVersion = (): number => progressVersion;

export interface ProgressLoadStamp {
  userId: string;
  at: number;
  version: number;
}

/** Read again on focus? Yes for a new account, a change made here, or data older than PROGRESS_REFRESH_MS. */
export const progressNeedsReload = (
  last: ProgressLoadStamp | null,
  userId: string,
  now: number,
  version: number = progressVersion
): boolean =>
  !last || last.userId !== userId || last.version !== version || now - last.at >= PROGRESS_REFRESH_MS;
