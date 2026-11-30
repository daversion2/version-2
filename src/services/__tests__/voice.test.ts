import { readFileSync } from 'fs';
import { join } from 'path';
import {
  cleanVoiceText,
  CUSTOM,
  DEFAULT_VOICE,
  draftFromVoice,
  isDraftComplete,
  resetDraftPart,
  resolveVoice,
  saveVoice,
  sentenceStart,
  shouldInviteVoice,
  VOICE_INVITE,
  VOICE_NAME_MAX,
  voiceFromDraft,
  withVoiceName,
  wordFor,
} from '../voice';
import { KEEP_GOING_WORDS, START_WORDS, VOICE_NAMES } from '../../data/voicePresets';
import { addMockDocument, getMockDB, resetMockDB } from '../__mocks__/firestore';

describe('presets', () => {
  it('keeps the approved counts, with the defaults first', () => {
    expect(VOICE_NAMES).toHaveLength(9);
    expect(START_WORDS).toHaveLength(6);
    expect(KEEP_GOING_WORDS).toHaveLength(13);
    expect(VOICE_NAMES[0]).toBe('The pull');
    expect(START_WORDS[0]).toEqual(['Easy', 'Took effort', 'Almost bailed']);
    expect(KEEP_GOING_WORDS[0]).toEqual(['Easy', 'Some pull, I held', 'Wanted to quit']);
  });

  it('keeps every name inside the limit for writing your own', () => {
    VOICE_NAMES.forEach((n) => expect(Array.from(n).length).toBeLessThanOrEqual(VOICE_NAME_MAX));
  });
});

describe('resolveVoice', () => {
  it('is the defaults with nothing saved', () => {
    expect(resolveVoice(null)).toEqual(DEFAULT_VOICE);
    expect(resolveVoice({})).toEqual(DEFAULT_VOICE);
  });

  it('uses what is saved', () => {
    const voice = { name: 'Dave', start: ['a', 'b', 'c'] as [string, string, string], keepGoing: ['d', 'e', 'f'] as [string, string, string] };
    expect(resolveVoice({ voice })).toEqual(voice);
  });

  it('falls back piece by piece when a saved piece is malformed', () => {
    const voice = { name: '  ', start: ['a', 'b'], keepGoing: ['d', 'e', 'f'] } as any;
    expect(resolveVoice({ voice })).toEqual({ ...DEFAULT_VOICE, keepGoing: ['d', 'e', 'f'] });
  });
});

describe('words', () => {
  it('reads a word by level', () => {
    expect(wordFor(START_WORDS[4], 3)).toBe('Hell no');
    expect(wordFor(START_WORDS[4], undefined)).toBeUndefined();
    expect(wordFor(START_WORDS[4], 0)).toBeUndefined();
  });

  it('capitalises a name at the start of a sentence and nothing else', () => {
    expect(sentenceStart('inner Slacker')).toBe('Inner Slacker');
    expect(sentenceStart('The quitter')).toBe('The quitter');
  });

  it('swaps the name only where the copy opens with the pull', () => {
    expect(withVoiceName('The pull of comfort gets everyone.', 'inner slacker')).toBe('Inner slacker gets everyone.');
    expect(withVoiceName('The pull is loudest.', 'The quitter')).toBe('The quitter is loudest.');
    expect(withVoiceName('The pull-up bar.', 'Dave')).toBe('The pull-up bar.');
    expect(withVoiceName('Welcome back.', 'The quitter')).toBe('Welcome back.');
  });

  it('inserts a name with $ in it literally', () => {
    expect(withVoiceName('The pull won.', 'Inner B!?$&')).toBe('Inner B!?$& won.');
  });
});

describe('drafts', () => {
  it('round-trips the defaults and a mix of presets', () => {
    expect(voiceFromDraft(draftFromVoice(DEFAULT_VOICE))).toEqual(DEFAULT_VOICE);
    const v = { name: 'Inner quitter', start: [...START_WORDS[2]], keepGoing: [...KEEP_GOING_WORDS[7]] } as any;
    expect(draftFromVoice(v).keepGoing.preset).toBe(7);
    expect(voiceFromDraft(draftFromVoice(v))).toEqual(v);
  });

  it('round-trips their own words', () => {
    const v = { name: 'Dave', start: ['x', 'y', 'z'], keepGoing: [...KEEP_GOING_WORDS[0]] } as any;
    const d = draftFromVoice(v);
    expect(d.name).toEqual({ preset: CUSTOM, custom: 'Dave' });
    expect(d.start.preset).toBe(CUSTOM);
    expect(voiceFromDraft(d)).toEqual(v);
  });

  it('needs all three words, and a name', () => {
    const d = draftFromVoice(DEFAULT_VOICE);
    const partial = { ...d, start: { preset: CUSTOM, custom: ['ok', ' ', 'no'] as [string, string, string] } };
    expect(isDraftComplete(partial, 'start')).toBe(false);
    expect(isDraftComplete(partial, 'name')).toBe(true);
    expect(isDraftComplete(partial)).toBe(false);
    expect(isDraftComplete({ ...d, name: { preset: CUSTOM, custom: '   ' } }, 'name')).toBe(false);
  });

  it('cleans what was typed', () => {
    expect(cleanVoiceText('  my   lazy\nself ', 24)).toBe('my lazy self');
    expect(cleanVoiceText('x'.repeat(40), 24)).toHaveLength(24);
    expect(Array.from(cleanVoiceText('😀'.repeat(20), 16))).toHaveLength(16);
  });

  it('puts one choice back to the default and leaves the others', () => {
    const d = draftFromVoice({ name: 'Dave', start: ['x', 'y', 'z'], keepGoing: ['q', 'r', 's'] });
    const back = voiceFromDraft(resetDraftPart(d, 'start'));
    expect(back).toEqual({ name: 'Dave', start: DEFAULT_VOICE.start, keepGoing: ['q', 'r', 's'] });
  });
});

describe('shouldInviteVoice', () => {
  it('invites an account that has not picked, once', () => {
    expect(shouldInviteVoice({})).toBe(true);
    expect(shouldInviteVoice({ seen_intros: { progress: true } })).toBe(true);
    expect(shouldInviteVoice({ seen_intros: { [VOICE_INVITE]: true } })).toBe(false);
    expect(shouldInviteVoice({ voice: DEFAULT_VOICE })).toBe(false);
  });

  it('waits for the profile', () => {
    expect(shouldInviteVoice(null)).toBe(false);
  });
});

describe('saveVoice', () => {
  beforeEach(() => {
    resetMockDB();
    addMockDocument('users', 'u1', { email: 'a@b.c' });
  });

  it('saves the choice without touching the rest of the profile', async () => {
    await saveVoice('u1', draftFromVoice({ ...DEFAULT_VOICE, name: 'Dave' }));
    expect(getMockDB().users.u1.data).toMatchObject({ email: 'a@b.c', voice: { ...DEFAULT_VOICE, name: 'Dave' } });
  });

  it('refuses an incomplete draft', async () => {
    const d = draftFromVoice(DEFAULT_VOICE);
    await expect(saveVoice('u1', { ...d, name: { preset: CUSTOM, custom: '' } })).rejects.toThrow();
    expect(getMockDB().users.u1.data.voice).toBeUndefined();
  });
});

describe('privacy', () => {
  // A pod never sees a custom name or word (docs/voice-and-receipts.md), so
  // nothing that shares with one may read the voice.
  it.each(['pods.ts', 'podMath.ts', 'notifications.ts', 'reminderCopy.ts'])('%s never reads it', (file) => {
    const source = readFileSync(join(__dirname, '..', file), 'utf8');
    expect(source).not.toMatch(/services\/voice|\.\/voiceLines|\.\/voice'|useVoice|\.voice\b/);
  });
});
