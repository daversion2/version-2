import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { VOICE_LINES, VOICE_LINE_TEXT_MAX, VoiceLineId } from '../data/voiceLines';
import { asLevel } from '../constants/resistance';
import { getWeekStart, toLocalDateString } from '../utils/date';
import { copyText } from './appCopy';
import { cleanVoiceText, DEFAULT_VOICE, sentenceStart } from './voice';
import { appIdFromCheckinId } from './appCheckins';

// =============================================================================
// WHAT THE VOICE SAID, AND WHETHER IT WON (docs/voice-lines.md). One doc per
// argument in users/{uid}/voiceLines. Every ask is optional and nothing waits
// on a save: a failed write loses one argument, never a session or a rating.
//
// PRIVACY: never in a pod or a notification, like the rest of the voice
// (services/voice.ts; the test there covers both).
//
// Doc ids are chosen so the same argument can't be saved twice:
//   start / after  the session's id (or the rating's log id, with no session)
//   bail / plan    one per app per day
//   weekly         one per app per week
// =============================================================================

export type VoiceLineApp = 'workouts' | 'meditate';
export type VoiceLineSource = 'start' | 'bail' | 'after' | 'plan' | 'weekly';

/** A line as picked: `text` only for 'other'. */
export interface SaidLine {
  line: VoiceLineId;
  text?: string;
}

export interface VoiceArgument extends SaidLine {
  id: string;
  app: VoiceLineApp;
  outcome: 'went' | 'lost';
  source: VoiceLineSource;
  /** Local YYYY-MM-DD it was about. For 'weekly', the week's Monday. */
  date: string;
  /** ISO, when it was tapped. */
  at: string;
  /** The start rating, when there is one. */
  start?: 1 | 2 | 3;
  /** Seeded by Admin → demo data; removed when it's turned off. */
  is_demo?: boolean;
}

// --- The words ---------------------------------------------------------------

/** The app a check-in id ("app:workouts") is for, when the voice is asked about it. */
export const voiceLineApp = (id: string | undefined): VoiceLineApp | undefined => {
  const app = appIdFromCheckinId(id) ?? id;
  return app === 'workouts' || app === 'meditate' ? app : undefined;
};

/** Their name for it mid-sentence. Unnamed, it's "the pull". */
export const voiceInline = (name?: string | null): string =>
  !name || name === DEFAULT_VOICE.name ? 'the pull' : name;

export const voiceOpening = (name?: string | null): string => sentenceStart(voiceInline(name));

export const lineLabel = (said: SaidLine): string => {
  if (said.line === 'other' && said.text) return said.text;
  const line = VOICE_LINES.find((l) => l.id === said.line);
  return line ? copyText(`voiceLines.line.${line.id}`, line.label) : '';
};

/** What's picked, cleaned, or null when there's nothing to save: "Other" needs its words. */
export const cleanSaid = (line: VoiceLineId | null, text: string): SaidLine | null => {
  if (!line) return null;
  if (line !== 'other') return { line };
  const own = cleanVoiceText(text, VOICE_LINE_TEXT_MAX);
  return own ? { line, text: own } : null;
};

// --- Building ----------------------------------------------------------------

type New = SaidLine & { app: VoiceLineApp; now: Date };

const base = ({ app, line, text, now }: New) => ({
  app,
  line,
  ...(text ? { text } : {}),
  at: now.toISOString(),
});

/** Picked on the start sheet, then started. */
export const startArgument = (input: New & { sessionId: string; level: number }): VoiceArgument => ({
  ...base(input),
  id: input.sessionId,
  outcome: 'went',
  source: 'start',
  date: toLocalDateString(input.now),
  ...(asLevel(input.level) ? { start: asLevel(input.level) } : {}),
});

/** Picked on the rating sheet, after a session that got no line at its start. */
export const afterArgument = (input: New & { id: string; date: string; level?: number }): VoiceArgument => ({
  ...base(input),
  id: input.id,
  outcome: 'went',
  source: 'after',
  date: input.date,
  ...(asLevel(input.level) ? { start: asLevel(input.level) } : {}),
});

/** Picked on the start sheet, then "Not today". */
export const bailArgument = (input: New): VoiceArgument => {
  const date = toLocalDateString(input.now);
  return { ...base(input), id: `bail_${input.app}_${date}`, outcome: 'lost', source: 'bail', date };
};

/** A plan from the night before that didn't happen. */
export const planArgument = (input: New & { date: string }): VoiceArgument => ({
  ...base(input),
  id: `plan_${input.app}_${input.date}`,
  outcome: 'lost',
  source: 'plan',
  date: input.date,
});

/** The weekly review's answer for an app that fell short. */
export const weeklyArgument = (input: New & { weekStart: string }): VoiceArgument => ({
  ...base(input),
  id: `weekly_${input.app}_${input.weekStart}`,
  outcome: 'lost',
  source: 'weekly',
  date: input.weekStart,
});

// --- Asking ------------------------------------------------------------------

/** After a session: only for a start rated 2 or 3 with no line yet. */
export const asksLineAfter = (level: number | undefined, alreadySaid: boolean): boolean =>
  !alreadySaid && (level === 2 || level === 3);

/**
 * Yesterday's plan, when it's worth asking about: it named an app the voice is
 * asked about, nothing happened in it, and nothing was said about it already.
 */
export const missedPlanApp = (input: {
  planApp?: string;
  /** That app's session days, rated or not. */
  sessionDates: readonly string[];
  yesterday: string;
  said: Pick<VoiceArgument, 'app' | 'date'>[];
  hiddenApps: readonly string[];
}): VoiceLineApp | null => {
  const app = voiceLineApp(input.planApp);
  if (!app || input.hiddenApps.includes(app)) return null;
  if (input.sessionDates.includes(input.yesterday)) return null;
  return input.said.some((a) => a.app === app && a.date === input.yesterday) ? null : app;
};

// --- Counting ----------------------------------------------------------------

const weekOf = (date: string): string => toLocalDateString(getWeekStart(new Date(`${date}T12:00:00`)));

/**
 * What really counts, for the report to come. `sessionDates`: the days each
 * app had a session.
 *   1. A bail or missed plan on a day the app was done after all isn't a loss:
 *      "later" at noon and a workout at 5 is a win. If that session got its
 *      own line, the bail is the same argument and drops out.
 *   2. A bail and a missed plan for one app and day are one loss.
 *   3. The weekly answer is one loss for that app and week, and only when
 *      nothing in that week is already counted as one.
 */
export const countedArguments = (
  args: VoiceArgument[],
  sessionDates: Partial<Record<VoiceLineApp, readonly string[]>>
): VoiceArgument[] => {
  const out: VoiceArgument[] = args.filter((a) => a.source === 'start' || a.source === 'after');
  const won = new Set(out.map((a) => `${a.app}|${a.date}`));

  const daily = args
    .filter((a) => a.source === 'bail' || a.source === 'plan')
    // The bail was said in the moment, so it's the one kept.
    .sort((a, b) => (a.source === b.source ? 0 : a.source === 'bail' ? -1 : 1));
  const seen = new Set<string>();
  const lostWeeks = new Set<string>();
  for (const a of daily) {
    const key = `${a.app}|${a.date}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (sessionDates[a.app]?.includes(a.date) || won.has(key)) {
      if (!won.has(key)) out.push({ ...a, outcome: 'went' });
      continue;
    }
    out.push(a);
    lostWeeks.add(`${a.app}|${weekOf(a.date)}`);
  }

  for (const a of args) {
    if (a.source === 'weekly' && !lostWeeks.has(`${a.app}|${weekOf(a.date)}`)) out.push(a);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.at.localeCompare(b.at));
};

// --- Saving ------------------------------------------------------------------

const col = (userId: string) => collection(db, 'users', userId, 'voiceLines');
const ref = (userId: string, id: string) => doc(db, 'users', userId, 'voiceLines', id);

/** Best-effort, and never awaited by a screen: offline, the write lands later. */
export const saveArgument = async (userId: string, argument: VoiceArgument): Promise<void> => {
  try {
    await setDoc(ref(userId, argument.id), argument);
  } catch (e) {
    console.warn('Could not save what the voice said:', e);
  }
};

/** The session it was about is gone (thrown away or deleted): so is the argument. */
export const removeArgument = async (userId: string, id: string): Promise<void> => {
  try {
    await deleteDoc(ref(userId, id));
  } catch (e) {
    console.warn('Could not remove what the voice said:', e);
  }
};

/** Was a line picked when this session started? If it can't be read, say yes: better not asked than asked twice. */
export const hasArgument = async (userId: string, id: string): Promise<boolean> => {
  try {
    return (await getDoc(ref(userId, id))).exists();
  } catch {
    return true;
  }
};

/** Arguments about this day or later. */
export const listArguments = async (userId: string, from: string): Promise<VoiceArgument[]> => {
  const snap = await getDocs(query(col(userId), where('date', '>=', from)));
  return snap.docs.map((d) => d.data() as VoiceArgument);
};

/** Arguments about one day. */
export const listArgumentsOn = async (userId: string, date: string): Promise<VoiceArgument[]> => {
  const snap = await getDocs(query(col(userId), where('date', '==', date)));
  return snap.docs.map((d) => d.data() as VoiceArgument);
};
