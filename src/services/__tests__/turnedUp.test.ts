import { buildTurnedUp, MAX_CHIPS, stepsUp, TurnedUpInput, turnedUpLine } from '../turnedUp';

const TODAY = '2026-11-29';
const base = (over: Partial<TurnedUpInput> = {}): TurnedUpInput => ({
  today: TODAY,
  meditate: [],
  hotCold: [],
  tempUnit: 'F',
  workouts: [],
  exercisesById: {
    squat: { id: 'squat', name: 'Squat', kind: 'weight', muscle: 'legs' },
    pull: { id: 'pull', name: 'Assisted Pull-up', kind: 'weight', muscle: 'back' },
    plank: { id: 'plank', name: 'Plank', kind: 'time', muscle: 'core' },
  },
  weightUnit: 'kg',
  avoidance: [],
  sessionDays: new Map(),
  goals: { meditate: 3, workouts: 3 },
  ...over,
});
const sit = (date: string, min: number, mode = 'sit') => ({ mode, date, duration_sec: min * 60 }) as any;
const plunge = (date: string, temp_c: number, kind = 'cold') => ({ kind, date, temp_c }) as any;
const lift = (date: string, weightKg: number, exerciseId = 'squat', reps = 5) =>
  ({ started_at: new Date(`${date}T10:00:00`).toISOString(), blocks: [{ sets: [{ exerciseId, weightKg, reps }] }] }) as any;
const texts = (input: TurnedUpInput) => buildTurnedUp(input).chips.map((c) => c.text);

describe('stepsUp', () => {
  const m = (date: string, value: number) => ({ date, value });

  it('counts beating the best, not bouncing back', () => {
    const marks = [m('2026-11-01', 15), m('2026-11-03', 10), m('2026-11-05', 15), m('2026-11-07', 16)];
    expect(stepsUp(marks, 'higher')).toEqual([{ date: '2026-11-07', from: 15, to: 16 }]);
  });

  it('claims nothing with nothing in the four weeks before', () => {
    expect(stepsUp([m('2026-11-01', 10)], 'higher')).toEqual([]);
    expect(stepsUp([m('2026-10-01', 10), m('2026-11-01', 20)], 'higher')).toEqual([]);
    expect(stepsUp([m('2026-10-04', 10), m('2026-11-01', 20)], 'higher')).toHaveLength(1);
  });

  it('takes a day once, at its hardest', () => {
    const marks = [m('2026-11-01', 10), m('2026-11-02', 11), m('2026-11-02', 13)];
    expect(stepsUp(marks, 'higher')).toEqual([{ date: '2026-11-02', from: 10, to: 13 }]);
  });

  it('can run downwards', () => {
    expect(stepsUp([m('2026-11-01', 52), m('2026-11-02', 48), m('2026-11-03', 50)], 'lower')).toEqual([
      { date: '2026-11-02', from: 52, to: 48 },
    ]);
  });
});

describe('buildTurnedUp', () => {
  it('is empty with nothing', () => {
    expect(buildTurnedUp(base())).toEqual({ count: 0, chips: [] });
  });

  it('spots a longer sit and breathwork, never NSDR', () => {
    const meditate = [
      sit('2026-11-02', 12), sit('2026-11-09', 15),
      sit('2026-11-02', 5, 'breathe'), sit('2026-11-08', 6, 'breathe'),
      sit('2026-11-02', 10, 'nsdr'), sit('2026-11-09', 30, 'nsdr'),
    ];
    expect(texts(base({ meditate }))).toEqual(['Sit, 12 → 15 min', 'Breathwork, 5 → 6 min']);
  });

  it('ignores seconds', () => {
    const meditate = [sit('2026-11-02', 10), sit('2026-11-03', 10.2)];
    expect(buildTurnedUp(base({ meditate })).count).toBe(0);
  });

  it('spots a colder plunge as shown, never a hotter sauna', () => {
    const hotCold = [plunge('2026-11-02', 11.1), plunge('2026-11-04', 8.9), plunge('2026-11-02', 80, 'heat'), plunge('2026-11-04', 95, 'heat')];
    expect(texts(base({ hotCold }))).toEqual(['Plunge, 52° → 48°F']);
    expect(buildTurnedUp(base({ hotCold: [plunge('2026-11-02', 11.1), plunge('2026-11-03', 11.0)] })).count).toBe(0);
  });

  it('counts every heavier top set, in one chip', () => {
    const workouts = [lift('2026-11-02', 80), lift('2026-11-05', 82.5), lift('2026-11-09', 85)];
    const r = buildTurnedUp(base({ workouts }));
    expect(r.count).toBe(2);
    expect(r.chips.map((c) => c.text)).toEqual(['Squat, 80 → 85 kg']);
  });

  it('leaves out assisted machines, timed holds and sets with no reps', () => {
    const workouts = [
      lift('2026-11-02', 20, 'pull'), lift('2026-11-05', 30, 'pull'),
      lift('2026-11-02', 5, 'plank'), lift('2026-11-05', 10, 'plank'),
      lift('2026-11-02', 80), lift('2026-11-05', 100, 'squat', 0),
    ];
    expect(buildTurnedUp(base({ workouts })).count).toBe(0);
  });

  it('starts from last month but only counts this one', () => {
    const meditate = [sit('2026-10-25', 10), sit('2026-10-30', 12), sit('2026-11-03', 14)];
    const r = buildTurnedUp(base({ meditate }));
    expect(r.count).toBe(1);
    expect(r.chips[0].text).toBe('Sit, 12 → 14 min');
  });

  it('counts a week past the goal once, on the day it passed, Monday to Sunday', () => {
    const sessionDays = new Map([
      ['2026-11-08', { workouts: 1 }], // Sunday: the week before
      ['2026-11-09', { workouts: 2, meditate: 3 }],
      ['2026-11-11', { workouts: 1 }],
      ['2026-11-13', { workouts: 1 }],
      ['2026-11-15', { workouts: 1 }],
    ]);
    const r = buildTurnedUp(base({ sessionDays }));
    expect(r.count).toBe(1);
    expect(r.chips[0]).toMatchObject({ text: '5 workouts, goal 3', date: '2026-11-13' });
  });

  it('counts a cleared task only when it was expected to be, or was, a 3', () => {
    const t = (id: string, over: any) => ({ id, text: `task ${id}`, status: 'done', done_date: '2026-11-10', ...over });
    const avoidance = [
      t('a', { forecast: 3, resistance: 1 }),
      t('b', { resistance: 3 }),
      t('c', { forecast: 2, resistance: 2 }),
      t('d', { forecast: 3, status: 'open' }),
      t('e', { forecast: 3, done_date: '2026-10-10' }),
    ];
    expect(texts(base({ avoidance }))).toEqual(['Cleared: task a', 'Cleared: task b']);
  });

  it('shortens a long task', () => {
    const avoidance = [{ id: 'a', text: 'Call the insurance company about that bill', status: 'done', done_date: '2026-11-10', forecast: 3 }] as any;
    expect(texts(base({ avoidance }))[0]).toBe('Cleared: Call the insurance company…');
  });

  it('shows the newest and counts the rest', () => {
    const avoidance = Array.from({ length: MAX_CHIPS + 2 }, (_, i) => ({
      id: String(i), text: `t${i}`, status: 'done', done_date: `2026-11-1${i}`, forecast: 3,
    })) as any;
    const r = buildTurnedUp(base({ avoidance }));
    expect(r.count).toBe(MAX_CHIPS + 2);
    expect(r.chips).toHaveLength(MAX_CHIPS);
    expect(r.chips[0].text).toBe('Cleared: t7');
  });

  it('ignores anything after today', () => {
    const meditate = [sit('2026-11-28', 10), sit('2026-11-30', 20)];
    expect(buildTurnedUp(base({ meditate })).count).toBe(0);
  });

  it('reads right with one', () => {
    expect(turnedUpLine(1)).toBe('1 time you picked something harder.');
    expect(turnedUpLine(6)).toBe('6 times you picked something harder.');
  });
});
