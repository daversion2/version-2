import {
  afterArgument,
  asksLineAfter,
  bailArgument,
  cleanSaid,
  countedArguments,
  hasArgument,
  lineLabel,
  listArgumentsOn,
  missedPlanApp,
  planArgument,
  removeArgument,
  saveArgument,
  startArgument,
  VoiceArgument,
  voiceInline,
  voiceLineApp,
  voiceOpening,
  weeklyArgument,
} from '../voiceLines';
import { VOICE_LINES } from '../../data/voiceLines';
import { getSkipReason } from '../../data/skipReasons';
import { getMockDB, resetMockDB } from '../__mocks__/firestore';

const NOW = new Date(2026, 10, 24, 12, 0);
const arg = (over: Partial<VoiceArgument>): VoiceArgument => ({
  id: 'x',
  app: 'workouts',
  line: 'later',
  outcome: 'lost',
  source: 'bail',
  date: '2026-11-24',
  at: '2026-11-24T12:00:00.000Z',
  ...over,
});

describe('the lines', () => {
  it('files each weekly answer under a reason the review still knows, as their own doing', () => {
    VOICE_LINES.forEach((l) => expect(getSkipReason(l.skipReasonId)?.kind).toBe('internal'));
  });

  it('needs words for Other, cleaned', () => {
    expect(cleanSaid('later', 'ignored')).toEqual({ line: 'later' });
    expect(cleanSaid('other', '  my   knee ')).toEqual({ line: 'other', text: 'my knee' });
    expect(cleanSaid('other', '   ')).toBeNull();
    expect(cleanSaid(null, 'x')).toBeNull();
    expect(cleanSaid('other', 'x'.repeat(60))!.text).toHaveLength(24);
  });

  it('reads as words', () => {
    expect(lineLabel({ line: 'tired' })).toBe('Too tired');
    expect(lineLabel({ line: 'other', text: 'It’s raining' })).toBe('It’s raining');
  });

  it('names the voice, or the pull', () => {
    expect(voiceInline(undefined)).toBe('the pull');
    expect(voiceInline('The pull')).toBe('the pull');
    expect(voiceInline('The quitter')).toBe('The quitter');
    expect(voiceOpening(null)).toBe('The pull');
    expect(voiceOpening('inner slacker')).toBe('Inner slacker');
  });

  it('is only asked about Workouts and Meditate', () => {
    expect(voiceLineApp('app:workouts')).toBe('workouts');
    expect(voiceLineApp('meditate')).toBe('meditate');
    expect(voiceLineApp('app:meals')).toBeUndefined();
    expect(voiceLineApp('habit1')).toBeUndefined();
    expect(voiceLineApp(undefined)).toBeUndefined();
  });
});

describe('building', () => {
  const said = { app: 'workouts' as const, line: 'later' as const, now: NOW };

  it('saves one per session, and never undefined', () => {
    const a = startArgument({ ...said, sessionId: 's1', level: 3 });
    expect(a).toEqual({ id: 's1', app: 'workouts', line: 'later', outcome: 'went', source: 'start', date: '2026-11-24', at: NOW.toISOString(), start: 3 });
    expect(Object.values(afterArgument({ ...said, id: 'l1', date: '2026-11-23' }))).not.toContain(undefined);
    expect(Object.keys(startArgument({ ...said, sessionId: 's', level: 9 }))).not.toContain('start');
  });

  it('gives a bail, a plan and a week one id each', () => {
    expect(bailArgument(said).id).toBe('bail_workouts_2026-11-24');
    expect(planArgument({ ...said, date: '2026-11-23' })).toMatchObject({ id: 'plan_workouts_2026-11-23', date: '2026-11-23', outcome: 'lost' });
    expect(weeklyArgument({ ...said, weekStart: '2026-11-16' })).toMatchObject({ id: 'weekly_workouts_2026-11-16', outcome: 'lost' });
  });
});

describe('asking', () => {
  it('asks after a 2 or 3 with nothing said yet', () => {
    expect([1, 2, 3, undefined].map((l) => asksLineAfter(l, false))).toEqual([false, true, true, false]);
    expect(asksLineAfter(3, true)).toBe(false);
  });

  const plan = { planApp: 'workouts', sessionDates: [], yesterday: '2026-11-23', said: [], hiddenApps: [] };

  it('asks about a plan that didn’t happen', () => {
    expect(missedPlanApp(plan)).toBe('workouts');
  });

  it('doesn’t when it happened, was already answered, or the app is off or isn’t asked about', () => {
    expect(missedPlanApp({ ...plan, sessionDates: ['2026-11-23'] })).toBeNull();
    expect(missedPlanApp({ ...plan, said: [{ app: 'workouts', date: '2026-11-23' }] })).toBeNull();
    expect(missedPlanApp({ ...plan, said: [{ app: 'meditate', date: '2026-11-23' }] })).toBe('workouts');
    expect(missedPlanApp({ ...plan, hiddenApps: ['workouts'] })).toBeNull();
    expect(missedPlanApp({ ...plan, planApp: 'meals' })).toBeNull();
    expect(missedPlanApp({ ...plan, planApp: undefined })).toBeNull();
  });
});

describe('countedArguments', () => {
  it('counts a bail as lost when nothing happened that day', () => {
    expect(countedArguments([arg({})], {})[0].outcome).toBe('lost');
  });

  it('counts later-then-went as a win', () => {
    expect(countedArguments([arg({})], { workouts: ['2026-11-24'] })).toMatchObject([{ outcome: 'went', line: 'later' }]);
    // Another app's session doesn't save it.
    expect(countedArguments([arg({})], { meditate: ['2026-11-24'] })[0].outcome).toBe('lost');
  });

  it('drops a bail whose session got its own line', () => {
    const out = countedArguments([arg({}), arg({ id: 's1', source: 'start', outcome: 'went', line: 'tired' })], { workouts: ['2026-11-24'] });
    expect(out.map((a) => a.id)).toEqual(['s1']);
  });

  it('counts a bail and a missed plan on one day once, as the bail', () => {
    const out = countedArguments([arg({ id: 'p', source: 'plan', line: 'tired' }), arg({ id: 'b' })], {});
    expect(out.map((a) => a.id)).toEqual(['b']);
  });

  it('counts the weekly answer only when the week has no loss already', () => {
    const weekly = arg({ id: 'w', source: 'weekly', date: '2026-11-23' });
    expect(countedArguments([weekly], {}).map((a) => a.id)).toEqual(['w']);
    expect(countedArguments([weekly, arg({ id: 'b' })], {}).map((a) => a.id)).toEqual(['b']);
    // A bail that turned into a win isn't a loss, so the week's answer stands.
    expect(countedArguments([weekly, arg({ id: 'b' })], { workouts: ['2026-11-24'] }).map((a) => a.id)).toEqual(['w', 'b']);
    expect(countedArguments([weekly, arg({ id: 'b', app: 'meditate' })], {})).toHaveLength(2);
  });
});

describe('saving', () => {
  beforeEach(() => resetMockDB());

  it('saves, finds and removes an argument', async () => {
    await saveArgument('u1', arg({ id: 's1' }));
    expect(await hasArgument('u1', 's1')).toBe(true);
    expect(await hasArgument('u1', 'nope')).toBe(false);
    expect((await listArgumentsOn('u1', '2026-11-24')).map((a) => a.id)).toEqual(['s1']);
    expect(await listArgumentsOn('u1', '2026-11-23')).toEqual([]);
    await removeArgument('u1', 's1');
    expect(await hasArgument('u1', 's1')).toBe(false);
    expect(getMockDB()).toBeDefined();
  });
});
