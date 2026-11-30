// =============================================================================
// WHAT THE VOICE SAYS (docs/voice-lines.md): the arguments it uses, when you
// start, bail, miss a plan or fall short for the week. One list for all of
// them, so wins and losses can be compared.
//
// Ids are stored: never rename or reuse one. Labels are admin-editable
// (Admin → All wording, "voiceLines.line.*") and can change freely. Fixed
// order on purpose: moving the usual line to the front would nudge towards it.
// =============================================================================

export type VoiceLineId = 'tired' | 'later' | 'skip' | 'dontwant' | 'notime' | 'other';

export interface VoiceLine {
  id: VoiceLineId;
  label: string;
  /**
   * The weekly review also files its answer in skipLogs, whose reasons are a
   * fixed taxonomy (data/skipReasons.ts): the nearest one.
   */
  skipReasonId: string;
}

export const VOICE_LINES: readonly VoiceLine[] = [
  { id: 'tired', label: 'Too tired', skipReasonId: 'too_tired' },
  { id: 'later', label: 'Later', skipReasonId: 'didnt_feel_like_it' },
  { id: 'skip', label: 'Skip one', skipReasonId: 'didnt_feel_like_it' },
  { id: 'dontwant', label: 'Don’t want to', skipReasonId: 'didnt_feel_like_it' },
  { id: 'notime', label: 'No time', skipReasonId: 'didnt_feel_like_it' },
  { id: 'other', label: 'Other', skipReasonId: 'didnt_feel_like_it' },
];

/** "Other": their own words. */
export const VOICE_LINE_TEXT_MAX = 24;
