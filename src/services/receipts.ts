import type { CompletionLog } from '../types';
import type { AvoidanceTask } from '../types/avoidance';
import type { HotColdSession } from '../types/hotcold';
import { asLevel, logResistance } from '../constants/resistance';
import { appIdFromCheckinId } from './appCheckins';
import { addDays, daysBetween, weekdayOf } from './habitSchedule';
import { copyText, declareCopy } from './appCopy';
import { sentenceStart } from './voice';

// =============================================================================
// YOUR RECEIPTS (docs/voice-and-receipts.md, Lab switch `receipts`): the
// Progress card that says how much effort went in and where you went looking
// for it. Pure: the screen hands in what's stored, this decides what's true.
//
// The rules (docs/brand.md): the hard ones are the point, so a dark month is a
// good month and no finding ever says how to make it easier. It's "your
// record", never "you got stronger". A finding needs enough ratings and a real
// gap from the user's own average, or it isn't said.
// =============================================================================

export type ReceiptApp = 'workouts' | 'meditate' | 'hotcold' | 'avoidance';
type Level = 1 | 2 | 3;

/** One rated session, from any app. Meals' day rating is a different question and isn't one. */
export interface RatedSession {
  app: ReceiptApp;
  date: string;
  start?: Level;
  keepGoing?: Level;
  /** Local hour it began, only when that's really known. */
  hour?: number;
}

/** Rated sessions before the card says anything. */
export const MIN_RATED_FOR_RECEIPTS = 10;
/** Ratings a group needs before a finding can be about it. */
export const MIN_GROUP = 10;
/** How far above the user's own average a group must sit, on the 1–3 scale. */
export const MIN_GAP = 0.3;
export const MAX_FINDINGS = 3;
/** Findings read this many days, today included. */
export const FINDING_DAYS = 90;
/** "Comfortable" reads this many days. */
export const COMFORT_DAYS = 21;
const COMFORT_MIN_SESSIONS = 6;
const COMFORT_EASY_SHARE = 0.7;
/** "You haven't dropped it" needs a session this recent. */
const RECENT_DAYS = 14;

// --- Reading what's stored ---------------------------------------------------

/**
 * The hour a check-in's session began. `completed_at` is when it was LOGGED, so
 * it only means something for a session rated live on the day: 'after' (Done
 * it, a past session) was logged whenever they got round to it.
 */
const startHour = (log: CompletionLog): number | undefined => {
  if (!log.completed_at || log.override_rated === 'after') return undefined;
  const logged = new Date(log.completed_at);
  if (Number.isNaN(logged.getTime())) return undefined;
  const minutes = typeof log.metrics?.duration_min === 'number' ? log.metrics.duration_min : 0;
  const began = new Date(logged.getTime() - minutes * 60_000);
  const day = `${began.getFullYear()}-${String(began.getMonth() + 1).padStart(2, '0')}-${String(began.getDate()).padStart(2, '0')}`;
  return day === log.date ? began.getHours() : undefined;
};

export const ratedSessions = (input: {
  logs: CompletionLog[];
  hotCold?: HotColdSession[];
  avoidance?: AvoidanceTask[];
}): RatedSession[] => {
  const out: RatedSession[] = [];
  for (const l of input.logs) {
    const app = appIdFromCheckinId(l.reference_id);
    if (!app || app === 'meals' || !l.date) continue;
    const start = asLevel(logResistance(l));
    const keepGoing = asLevel(l.keep_going);
    if (start || keepGoing) out.push({ app, date: l.date, start, keepGoing, hour: startHour(l) });
  }
  for (const s of input.hotCold ?? []) {
    const start = asLevel(s.resistance);
    if (start) out.push({ app: 'hotcold', date: s.date, start });
  }
  for (const t of input.avoidance ?? []) {
    const start = asLevel(t.resistance);
    if (start && t.status === 'done' && t.done_date) out.push({ app: 'avoidance', date: t.done_date, start });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
};

const hardest = (s: RatedSession): number => Math.max(s.start ?? 0, s.keepGoing ?? 0);

// --- The wall ----------------------------------------------------------------

export interface WallDay {
  n: number;
  date: string;
  /** That day's highest rating; 0 = nothing rated. */
  level: 0 | Level;
  future: boolean;
}

export interface Wall {
  /** Blank squares before the 1st. Weeks start on Sunday. */
  lead: number;
  days: WallDay[];
}

export const buildWall = (sessions: RatedSession[], today: string): Wall => {
  const month = today.slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const count = new Date(y, m, 0).getDate();
  const byDay = new Map<string, number>();
  for (const s of sessions) byDay.set(s.date, Math.max(byDay.get(s.date) ?? 0, hardest(s)));
  const days = Array.from({ length: count }, (_, i): WallDay => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`;
    return { n: i + 1, date, level: (byDay.get(date) ?? 0) as WallDay['level'], future: date > today };
  });
  return { lead: weekdayOf(`${month}-01`), days };
};

// --- Findings ----------------------------------------------------------------

type TimeSlot = 'early' | 'morning' | 'afternoon' | 'evening' | 'night';

const slotOf = (hour: number): TimeSlot =>
  hour >= 20 || hour < 4 ? 'night' : hour < 8 ? 'early' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';

type FindingKind = 'appTime' | 'app' | 'time' | 'weekday' | 'afterGap';

export interface Finding {
  kind: FindingKind;
  /** Colours the dot: the app it's about, if it's about one. */
  app?: ReceiptApp;
  text: string;
  /** Sessions it rests on. */
  n: number;
  /** How far above the user's own average, on the 1–3 scale. */
  gap: number;
}

// Admin-editable (Admin → All wording, "receipts.*"). {name} is the user's
// voice, so every line with it opens with it.
const LINES = declareCopy({
  'receipts.finding.appTime': 'Your hardest starts were {sessions} {when}. You did {n} of them.',
  'receipts.finding.app': '{sessions} are your hardest starts, {months} months in. You haven’t dropped them.',
  'receipts.finding.appNew': '{sessions} are your hardest starts. You did {n} of them.',
  'receipts.finding.time': '{name} is loudest {when}. You went anyway, {n} times.',
  'receipts.finding.weekday': 'Your hardest starts were {day}. You did {n} of them.',
  'receipts.finding.afterGap': 'Coming back after a couple of days off is your hardest start. You came back {n} times.',
  'receipts.app.workouts': 'Workouts',
  'receipts.app.meditate': 'Meditation sits',
  'receipts.app.hotcold': 'Hot & Cold sessions',
  'receipts.app.avoidance': 'Things you’d been putting off',
  'receipts.when.early': 'before 8am',
  'receipts.when.morning': 'in the morning',
  'receipts.when.afternoon': 'in the afternoon',
  'receipts.when.evening': 'in the evening',
  'receipts.when.night': 'after 8pm',
  'receipts.headline.none': 'No hard days yet this month.',
  'receipts.headline.one': '1 day you didn’t feel like it.',
  'receipts.headline.many': '{n} days you didn’t feel like it.',
  'receipts.sub.one': 'You went anyway.',
  'receipts.sub.many': 'You went anyway, every one.',
  'receipts.early.headline': 'Not enough to go on yet.',
  'receipts.early.none': 'Rate {min} sessions and this starts keeping your receipts.',
  'receipts.early.one': '1 session rated so far. A few more and this starts keeping your receipts.',
  'receipts.early.many': '{n} sessions rated so far. A few more and this starts keeping your receipts.',
  'receipts.easy.headlineMonth': 'Mostly easy this month.',
  'receipts.easy.headlineLately': 'Mostly easy lately.',
  'receipts.easy.sub': '{weeks} weeks without “{word}.” That’s comfortable. Suspiciously comfortable.',
  'receipts.easy.subNever': '{weeks} weeks in, and not one “{word}.” That’s comfortable. Suspiciously comfortable.',
  'receipts.offer.sit': 'Sit 3 minutes longer',
  'receipts.offer.goal': 'Raise the workout goal to {goal}',
  'receipts.offer.avoidance': 'Add something you keep putting off',
});
const line = (key: keyof typeof LINES, vars?: Record<string, string | number>) => copyText(key, LINES[key], vars);

const appName = (app: ReceiptApp): string => line(`receipts.app.${app}`);
const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];

const mean = (ns: number[]): number => ns.reduce((s, n) => s + n, 0) / ns.length;

type Started = RatedSession & { start: Level };

interface Candidate extends Finding {
  slot?: TimeSlot;
}

/**
 * The 2–3 strongest things the ratings say about where the hard starts were.
 * Fewer, or none, when there isn't more to say truthfully.
 */
export const buildFindings = (sessions: RatedSession[], today: string, voiceName: string): Finding[] => {
  const from = addDays(today, -(FINDING_DAYS - 1));
  const started = sessions.filter((s): s is Started => !!s.start && s.date >= from && s.date <= today);
  if (started.length < MIN_RATED_FOR_RECEIPTS) return [];

  const candidates: Candidate[] = [];
  /** Group, compare each group with the average of everything it was drawn from. */
  const consider = (
    pool: Started[],
    keyOf: (s: Started) => string | undefined,
    toCandidate: (group: Started[], gap: number) => Candidate | null
  ) => {
    if (!pool.length) return;
    const average = mean(pool.map((s) => s.start));
    const groups = new Map<string, Started[]>();
    for (const s of pool) {
      const key = keyOf(s);
      if (key !== undefined) groups.set(key, [...(groups.get(key) ?? []), s]);
    }
    for (const group of groups.values()) {
      const gap = mean(group.map((s) => s.start)) - average;
      if (group.length < MIN_GROUP || gap < MIN_GAP) continue;
      const c = toCandidate(group, gap);
      if (c) candidates.push(c);
    }
  };

  const timed = started.filter((s) => typeof s.hour === 'number');
  const slot = (s: Started) => slotOf(s.hour as number);

  consider(timed, (s) => `${s.app}|${slot(s)}`, (g, gap) => ({
    kind: 'appTime',
    app: g[0].app,
    slot: slot(g[0]),
    n: g.length,
    gap,
    text: line('receipts.finding.appTime', {
      sessions: appName(g[0].app).toLowerCase(),
      when: line(`receipts.when.${slot(g[0])}`),
      n: g.length,
    }),
  }));

  consider(started, (s) => s.app, (g, gap) => {
    const { app } = g[0];
    if (g[g.length - 1].date < addDays(today, -(RECENT_DAYS - 1))) return null;
    const first = sessions.find((s) => s.app === app)?.date ?? g[0].date;
    const months = Math.floor(daysBetween(first, today) / 30);
    return {
      kind: 'app',
      app,
      n: g.length,
      gap,
      text:
        months >= 2 && app !== 'avoidance'
          ? line('receipts.finding.app', { sessions: appName(app), months })
          : line('receipts.finding.appNew', { sessions: appName(app), n: g.length }),
    };
  });

  consider(timed, slot, (g, gap) => ({
    kind: 'time',
    slot: slot(g[0]),
    n: g.length,
    gap,
    text: line('receipts.finding.time', {
      name: sentenceStart(voiceName),
      when: line(`receipts.when.${slot(g[0])}`),
      n: g.length,
    }),
  }));

  consider(started, (s) => String(weekdayOf(s.date)), (g, gap) => ({
    kind: 'weekday',
    n: g.length,
    gap,
    text: line('receipts.finding.weekday', { day: WEEKDAYS[weekdayOf(g[0].date)], n: g.length }),
  }));

  // A skipped day isn't stored, and one day off is most people's plan, so this
  // reads a gap: two or more days with nothing rated, then a session. Only the
  // first session back counts.
  const days = [...new Set(sessions.map((s) => s.date))].sort();
  const back = new Set(days.filter((d, i) => i > 0 && daysBetween(days[i - 1], d) >= 3));
  const seen = new Set<string>();
  consider(
    started,
    (s) => {
      if (!back.has(s.date) || seen.has(s.date)) return undefined;
      seen.add(s.date);
      return 'back';
    },
    (g, gap) => ({ kind: 'afterGap', n: g.length, gap, text: line('receipts.finding.afterGap', { n: g.length }) })
  );

  // Strongest first, one of each kind, and never the same thing said twice:
  // "workouts before 8am" makes "workouts" and "before 8am" redundant.
  const picked: Candidate[] = [];
  for (const c of candidates.sort((a, b) => b.gap - a.gap || b.n - a.n)) {
    if (picked.length === MAX_FINDINGS) break;
    const repeats = picked.some(
      (p) => p.kind === c.kind || (p.app && p.app === c.app) || (p.slot && p.slot === c.slot)
    );
    if (!repeats) picked.push(c);
  }
  return picked.map(({ slot: _slot, ...f }) => f);
};

// --- Comfortable -------------------------------------------------------------

export interface Comfort {
  weeks: number;
  /** No hard start on record at all. */
  never: boolean;
}

/** Weeks of mostly 1s and no 3s, or null. Needs three weeks of history and enough sessions in them. */
export const findComfort = (sessions: RatedSession[], today: string): Comfort | null => {
  if (!sessions.length) return null;
  const recent = sessions.filter((s) => s.date > addDays(today, -COMFORT_DAYS) && s.date <= today);
  if (recent.length < COMFORT_MIN_SESSIONS || recent.some((s) => hardest(s) === 3)) return null;
  if (recent.filter((s) => hardest(s) === 1).length / recent.length < COMFORT_EASY_SHARE) return null;
  const threes = sessions.filter((s) => s.start === 3);
  const since = threes.length ? threes[threes.length - 1].date : sessions[0].date;
  const days = daysBetween(since, today);
  return days >= COMFORT_DAYS ? { weeks: Math.floor(days / 7), never: threes.length === 0 } : null;
};

export type OfferId = 'sit' | 'goal' | 'avoidance';
export interface Offer {
  id: OfferId;
  text: string;
}

/** Ways to turn something up, only for things they do. */
export const turnUpOffers = (
  sessions: RatedSession[],
  today: string,
  workoutsGoal: number
): Offer[] => {
  const recent = new Set(sessions.filter((s) => s.date > addDays(today, -28)).map((s) => s.app));
  const offers: Offer[] = [];
  if (recent.has('meditate')) offers.push({ id: 'sit', text: line('receipts.offer.sit') });
  if (recent.has('workouts') && workoutsGoal < 7) {
    offers.push({ id: 'goal', text: line('receipts.offer.goal', { goal: workoutsGoal + 1 }) });
  }
  offers.push({ id: 'avoidance', text: line('receipts.offer.avoidance') });
  return offers;
};

/** "Not this week" holds the offers back for 7 days. */
export const offersOn = (dismissedOn: string | null | undefined, today: string): boolean =>
  !dismissedOn || daysBetween(dismissedOn, today) >= 7;

// --- The card ----------------------------------------------------------------

export interface Receipts {
  state: 'early' | 'month' | 'comfortable';
  headline: string;
  sub?: string;
  wall: Wall;
  /** Rated sessions, all time. */
  rated: number;
  findings: Finding[];
  hardStarts: { thisMonth: number; lastMonth: number };
  offers: Offer[];
}

const previousMonth = (month: string): string => {
  const [y, m] = month.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
};

export const buildReceipts = (
  sessions: RatedSession[],
  input: {
    today: string;
    /** The user's name for the voice. */
    voiceName: string;
    /** Their word for a start rated 3. */
    hardWord: string;
    workoutsGoal: number;
  }
): Receipts => {
  const { today, voiceName, hardWord, workoutsGoal } = input;
  const month = today.slice(0, 7);
  const wall = buildWall(sessions, today);
  const rated = sessions.length;
  const hardStartsIn = (m: string) => sessions.filter((s) => s.start === 3 && s.date.startsWith(m)).length;
  const base = {
    wall,
    rated,
    findings: [] as Finding[],
    hardStarts: { thisMonth: hardStartsIn(month), lastMonth: hardStartsIn(previousMonth(month)) },
    offers: [] as Offer[],
  };

  if (rated < MIN_RATED_FOR_RECEIPTS) {
    return {
      ...base,
      state: 'early',
      headline: line('receipts.early.headline'),
      sub:
        rated === 0
          ? line('receipts.early.none', { min: MIN_RATED_FOR_RECEIPTS })
          : rated === 1
            ? line('receipts.early.one')
            : line('receipts.early.many', { n: rated }),
    };
  }

  const comfort = findComfort(sessions, today);
  if (comfort) {
    // Early in a month, "this month" would be a claim about a handful of days.
    const lately = Number(today.slice(8, 10)) < 14;
    return {
      ...base,
      state: 'comfortable',
      headline: line(lately ? 'receipts.easy.headlineLately' : 'receipts.easy.headlineMonth'),
      sub: line(comfort.never ? 'receipts.easy.subNever' : 'receipts.easy.sub', { weeks: comfort.weeks, word: hardWord }),
      offers: turnUpOffers(sessions, today, workoutsGoal),
    };
  }

  const hardDays = wall.days.filter((d) => d.level >= 2).length;
  return {
    ...base,
    state: 'month',
    headline:
      hardDays === 0
        ? line('receipts.headline.none')
        : hardDays === 1
          ? line('receipts.headline.one')
          : line('receipts.headline.many', { n: hardDays }),
    sub: hardDays === 0 ? undefined : line(hardDays === 1 ? 'receipts.sub.one' : 'receipts.sub.many'),
    findings: buildFindings(sessions, today, voiceName),
  };
};
