import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { User, UserVoice } from '../types';
import { KEEP_GOING_WORDS, START_WORDS, VOICE_NAMES, Words } from '../data/voicePresets';

// =============================================================================
// YOUR VOICE (docs/voice-and-receipts.md, Lab switch `voice`). Each person names
// the voice that says "skip it" and picks their own words for the 1–2–3. Ratings
// are still stored as 1–3; only the display changes, so a rename changes history
// too, with no migration.
//
// PRIVACY: none of this ever reaches a pod. services/pods.ts reads the standard
// levels in constants/resistance.ts, never this file. Notifications don't use
// it either.
// =============================================================================

export const VOICE_NAME_MAX = 24;
export const VOICE_WORD_MAX = 16;

export const DEFAULT_VOICE: UserVoice = {
  name: VOICE_NAMES[0],
  start: [...START_WORDS[0]],
  keepGoing: [...KEEP_GOING_WORDS[0]],
};

/** Trimmed, one space between words, no longer than `max`. */
export const cleanVoiceText = (text: string, max: number): string =>
  Array.from(text.replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim();

const isName = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isWords = (v: unknown): v is UserVoice['start'] => Array.isArray(v) && v.length === 3 && v.every(isName);

/** The voice to show: what's saved, with the default for anything missing or malformed. */
export const resolveVoice = (profile: Pick<User, 'voice'> | null | undefined): UserVoice => {
  const v = profile?.voice as Partial<UserVoice> | undefined;
  return {
    name: isName(v?.name) ? v.name : DEFAULT_VOICE.name,
    start: isWords(v?.start) ? v.start : DEFAULT_VOICE.start,
    keepGoing: isWords(v?.keepGoing) ? v.keepGoing : DEFAULT_VOICE.keepGoing,
  };
};

/** The word for a 1–3 rating, or undefined for anything else. */
export const wordFor = (words: Words | readonly string[], level?: number): string | undefined =>
  level === 1 || level === 2 || level === 3 ? words[level - 1] : undefined;

/** A name at the start of a sentence: exactly as stored, first letter capital. */
export const sentenceStart = (name: string): string => name.charAt(0).toUpperCase() + name.slice(1);

/** Copy that opens with "The pull" (or "The pull of comfort"), in the user's name for it. */
export const withVoiceName = (text: string, name: string): string =>
  name === DEFAULT_VOICE.name ? text : text.replace(/^The pull(?: of comfort)?(?![\w-])/, () => sentenceStart(name));

// --- Picking -----------------------------------------------------------------
// A draft keeps the preset picked AND whatever was typed, so moving between a
// preset and "Write your own" never loses the text.

/** -1 = their own words. */
export const CUSTOM = -1;

export interface WordsDraft {
  preset: number;
  custom: [string, string, string];
}

export interface VoiceDraft {
  name: { preset: number; custom: string };
  start: WordsDraft;
  keepGoing: WordsDraft;
}

export type VoicePart = keyof VoiceDraft;

const wordsDraft = (words: Words | readonly string[], sets: readonly Words[]): WordsDraft => {
  const preset = sets.findIndex((s) => s.every((w, i) => w === words[i]));
  return preset >= 0
    ? { preset, custom: ['', '', ''] }
    : { preset: CUSTOM, custom: [words[0], words[1], words[2]] };
};

export const draftFromVoice = (voice: UserVoice): VoiceDraft => {
  const preset = VOICE_NAMES.indexOf(voice.name);
  return {
    name: preset >= 0 ? { preset, custom: '' } : { preset: CUSTOM, custom: voice.name },
    start: wordsDraft(voice.start, START_WORDS),
    keepGoing: wordsDraft(voice.keepGoing, KEEP_GOING_WORDS),
  };
};

/** Everything (or one choice) back to the default. */
export const resetDraftPart = (draft: VoiceDraft, part: VoicePart): VoiceDraft => ({
  ...draft,
  [part]: draftFromVoice(DEFAULT_VOICE)[part],
});

const draftWords = (d: WordsDraft, sets: readonly Words[]): UserVoice['start'] => {
  if (d.preset !== CUSTOM) {
    const s = sets[d.preset] ?? sets[0];
    return [s[0], s[1], s[2]];
  }
  const [a, b, c] = d.custom.map((w) => cleanVoiceText(w, VOICE_WORD_MAX));
  return [a, b, c];
};

/** The choice a draft holds, cleaned. May hold blanks: see isDraftComplete. */
export const voiceFromDraft = (draft: VoiceDraft): UserVoice => ({
  name:
    draft.name.preset === CUSTOM
      ? cleanVoiceText(draft.name.custom, VOICE_NAME_MAX)
      : VOICE_NAMES[draft.name.preset] ?? DEFAULT_VOICE.name,
  start: draftWords(draft.start, START_WORDS),
  keepGoing: draftWords(draft.keepGoing, KEEP_GOING_WORDS),
});

/** Their own words need all three filled in; their own name can't be blank. */
export const isDraftComplete = (draft: VoiceDraft, part?: VoicePart): boolean => {
  const v = voiceFromDraft(draft);
  const ok: Record<VoicePart, boolean> = { name: isName(v.name), start: isWords(v.start), keepGoing: isWords(v.keepGoing) };
  return part ? ok[part] : ok.name && ok.start && ok.keepGoing;
};

// --- The invite ----------------------------------------------------------------

/** Its key in User.seen_intros. */
export const VOICE_INVITE = 'voice_invite';

/** Today's one-time invite: for an account that hasn't picked, and hasn't opened or closed it. */
export const shouldInviteVoice = (profile: Pick<User, 'voice' | 'seen_intros'> | null | undefined): boolean =>
  !!profile && !profile.voice && !profile.seen_intros?.[VOICE_INVITE];

// --- Saving ------------------------------------------------------------------

/** Call refreshProfile afterwards so every screen shows the new words. */
export const saveVoice = async (userId: string, draft: VoiceDraft): Promise<void> => {
  if (!isDraftComplete(draft)) throw new Error('Every choice needs its words.');
  await setDoc(doc(db, 'users', userId), { voice: voiceFromDraft(draft) }, { merge: true });
};
