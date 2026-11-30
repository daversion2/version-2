import { VOICE_LINES, VoiceLineId } from '../data/voiceLines';
import { addDays } from './habitSchedule';
import { copyText, declareCopy } from './appCopy';
import { lineLabel, VoiceArgument, VoiceLineApp } from './voiceLines';

// =============================================================================
// WHAT THE VOICE SAYS: THE REPORT (docs/voice-lines.md step 5, Lab switch
// `voiceReport`). Pure. Takes the arguments that really count
// (voiceLines.countedArguments) and says only what they support: a line gets a
// record at 5, a headline needs a real gap, and before 5 in all it's a list.
// It's a record, never a cause, and it never says how to make it easier.
// =============================================================================

export const REPORT_DAYS = 90;
export const MIN_FOR_REPORT = 5;
export const MIN_FOR_LINE = 5;
/** "All noise" needs this many heard. */
const MIN_FOR_NOISE = 8;
const NOISE_MAX_LOST = 0.2;
const BEST_MIN_LOST = 0.5;
/** How far above the overall loss rate its best line must be. */
const BEST_GAP = 0.2;
const PATTERN_SHARE = 0.7;
/** A month's top line has to be this much of the month. */
const MONTH_SHARE = 0.4;

const LINES = declareCopy({
  'voiceReport.best': 'Its best line is “{line}.” It beat you {lost} of {n}.',
  'voiceReport.lines': 'What it says',
  'voiceReport.noise': '“{line}” is mostly noise: you went {went} of {n}.',
  'voiceReport.changed': 'It changed its argument. Last month it was “{before}” ({beforeN} of {beforeTotal}). This month it’s “{now}” ({nowN} of {nowTotal}).',
  'voiceReport.when.evening': '{k} of {n} were after 5pm.',
  'voiceReport.when.afternoon': '{k} of {n} were in the afternoon.',
  'voiceReport.when.morning': '{k} of {n} were before noon.',
  'voiceReport.app.workouts': '{k} of {n} were about a workout.',
  'voiceReport.app.meditate': '{k} of {n} were about a sit.',
  'voiceReport.early.one': 'It’s talked once.',
  'voiceReport.early.many': 'It’s talked {n} times. You went {went}.',
  'voiceReport.early.none': 'Nothing logged yet.',
});
const line = (key: keyof typeof LINES, vars?: Record<string, string | number>) => copyText(key, LINES[key], vars);

export interface LineRecord {
  line: VoiceLineId;
  label: string;
  n: number;
  went: number;
  /** Fewer than 5: shown, with no claim made from it. */
  thin: boolean;
}

export interface VoiceReport {
  state: 'empty' | 'early' | 'full';
  total: number;
  went: number;
  lost: number;
  /** More than half. */
  most: boolean;
  headline: string;
  /** Most heard first. */
  lines: LineRecord[];
  /** One or two more things, when they hold up. */
  also: string[];
  /** Newest first. */
  recent: VoiceArgument[];
}

const lostOf = (args: VoiceArgument[]): number => args.filter((a) => a.outcome === 'lost').length;

const byLine = (args: VoiceArgument[]): Map<VoiceLineId, VoiceArgument[]> => {
  const out = new Map<VoiceLineId, VoiceArgument[]>();
  for (const a of args) out.set(a.line, [...(out.get(a.line) ?? []), a]);
  return out;
};

const previousMonth = (month: string): string => {
  const [y, m] = month.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
};

/** A month's most-used line, when there's enough of the month to say so. */
const topLine = (args: VoiceArgument[], month: string): { line: VoiceLineId; n: number; total: number } | null => {
  const own = args.filter((a) => a.date.startsWith(month));
  if (own.length < MIN_FOR_LINE) return null;
  const [top] = [...byLine(own)].sort((a, b) => b[1].length - a[1].length);
  return top[1].length >= MIN_FOR_LINE && top[1].length / own.length >= MONTH_SHARE
    ? { line: top[0], n: top[1].length, total: own.length }
    : null;
};

const inWindow = (args: VoiceArgument[], today: string): VoiceArgument[] => {
  const from = addDays(today, -(REPORT_DAYS - 1));
  return args.filter((a) => a.date >= from && a.date <= today);
};

export const buildVoiceReport = (counted: VoiceArgument[], today: string): VoiceReport => {
  const args = inWindow(counted, today);
  const total = args.length;
  const lost = lostOf(args);
  const went = total - lost;
  const groups = byLine(args);
  const lines: LineRecord[] = VOICE_LINES.filter((l) => groups.has(l.id))
    .map((l) => {
      const own = groups.get(l.id)!;
      return {
        line: l.id,
        label: lineLabel({ line: l.id }),
        n: own.length,
        went: own.length - lostOf(own),
        thin: own.length < MIN_FOR_LINE,
      };
    })
    .sort((a, b) => b.n - a.n);
  const recent = [...args].sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
  const base = { total, went, lost, most: went > lost, lines, recent };

  if (total < MIN_FOR_REPORT) {
    return {
      ...base,
      state: total === 0 ? 'empty' : 'early',
      headline:
        total === 0
          ? line('voiceReport.early.none')
          : total === 1
            ? line('voiceReport.early.one')
            : line('voiceReport.early.many', { n: total, went }),
      also: [],
    };
  }

  const lossRate = (r: LineRecord) => (r.n - r.went) / r.n;
  // "Other" is many different arguments, so it's never the best line or the noise.
  const named = lines.filter((r) => r.line !== 'other');
  const best = named
    .filter((r) => !r.thin && lossRate(r) >= BEST_MIN_LOST && lossRate(r) - lost / total >= BEST_GAP)
    .sort((a, b) => lossRate(b) - lossRate(a) || b.n - a.n)[0];
  const noise = named.filter((r) => r.n >= MIN_FOR_NOISE && lossRate(r) <= NOISE_MAX_LOST).sort((a, b) => b.n - a.n)[0];

  const month = today.slice(0, 7);
  const now = topLine(args, month);
  const before = topLine(args, previousMonth(month));
  const also: string[] = [];
  if (noise) also.push(line('voiceReport.noise', { line: noise.label, went: noise.went, n: noise.n }));
  if (now && before && now.line !== before.line) {
    also.push(
      line('voiceReport.changed', {
        before: lineLabel({ line: before.line }),
        beforeN: before.n,
        beforeTotal: before.total,
        now: lineLabel({ line: now.line }),
        nowN: now.n,
        nowTotal: now.total,
      })
    );
  }

  return {
    ...base,
    state: 'full',
    headline: best
      ? line('voiceReport.best', { line: best.label, lost: best.n - best.went, n: best.n })
      : line('voiceReport.lines'),
    also,
  };
};

// --- One line ------------------------------------------------------------------

export interface LineDetail {
  record: LineRecord;
  /** Oldest first, for the row of squares. */
  times: VoiceArgument[];
  /** When it says it, and about what. Empty when nothing holds up. */
  patterns: string[];
}

type Slot = 'morning' | 'afternoon' | 'evening';
const slotOf = (at: string): Slot => {
  const hour = new Date(at).getHours();
  return hour >= 17 || hour < 4 ? 'evening' : hour < 12 ? 'morning' : 'afternoon';
};

/** A line tapped. Null when it has nothing in the window. */
export const buildLineDetail = (counted: VoiceArgument[], today: string, id: VoiceLineId): LineDetail | null => {
  const args = inWindow(counted, today);
  const times = args.filter((a) => a.line === id).sort((a, b) => a.date.localeCompare(b.date) || a.at.localeCompare(b.at));
  if (!times.length) return null;
  const n = times.length;
  const patterns: string[] = [];

  // Only these two are tapped as it's being said; the rest are tapped later.
  const timed = times.filter((a) => a.source === 'start' || a.source === 'bail');
  if (timed.length >= MIN_FOR_LINE) {
    for (const slot of ['evening', 'afternoon', 'morning'] as const) {
      const k = timed.filter((a) => slotOf(a.at) === slot).length;
      if (k / timed.length >= PATTERN_SHARE) patterns.push(line(`voiceReport.when.${slot}`, { k, n: timed.length }));
    }
  }
  // Only worth saying when they log more than one app.
  if (n >= MIN_FOR_LINE && new Set(args.map((a) => a.app)).size > 1) {
    for (const app of ['workouts', 'meditate'] as VoiceLineApp[]) {
      const k = times.filter((a) => a.app === app).length;
      if (k / n >= PATTERN_SHARE) patterns.push(line(`voiceReport.app.${app}`, { k, n }));
    }
  }
  return {
    record: { line: id, label: lineLabel({ line: id }), n, went: n - lostOf(times), thin: n < MIN_FOR_LINE },
    times,
    patterns,
  };
};
