import {
  buildFindings,
  buildReceipts,
  buildWall,
  findComfort,
  offersOn,
  RatedSession,
  ratedSessions,
  turnUpOffers,
} from '../receipts';
import { addDays } from '../habitSchedule';
import { DEFAULT_VOICE } from '../voice';

const TODAY = '2026-11-28';
const s = (date: string, start: 1 | 2 | 3, over: Partial<RatedSession> = {}): RatedSession => ({
  app: 'workouts',
  date,
  start,
  ...over,
});
const ago = (n: number) => addDays(TODAY, -n);
const build = (sessions: RatedSession[], today = TODAY) =>
  buildReceipts(sessions, { today, voiceName: 'The pull', hardWord: 'Almost bailed', workoutsGoal: 3 });
/** Every other day, so nothing is ever "back after a gap". */
const run = (count: number, start: 1 | 2 | 3, over: Partial<RatedSession> = {}) =>
  Array.from({ length: count }, (_, i) => s(ago(i * 2), start, over));

describe('ratedSessions', () => {
  const at = (h: number, day = '2026-11-20') => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d, h, 30).toISOString();
  };
  const log = (over: any) => ({
    id: 'x', user_id: 'u', type: 'nudge', reference_id: 'app:workouts', points: 1, difficulty: 2,
    resistance: 2, resistance_scale: 3, date: '2026-11-20', completed_at: at(7), override_rated: 'start', ...over,
  });

  it('reads both ratings and the hour it began', () => {
    const [r] = ratedSessions({ logs: [log({ keep_going: 3, metrics: { duration_min: 60 } })] });
    expect(r).toEqual({ app: 'workouts', date: '2026-11-20', start: 2, keepGoing: 3, hour: 6 });
  });

  it('has no hour for a session logged afterwards or for another day', () => {
    expect(ratedSessions({ logs: [log({ override_rated: 'after' })] })[0].hour).toBeUndefined();
    expect(ratedSessions({ logs: [log({ date: '2026-11-18' })] })[0].hour).toBeUndefined();
  });

  it('leaves out Meals, old habits and unrated sessions', () => {
    const logs = [
      log({ reference_id: 'app:meals', day_rating: 3 }),
      log({ reference_id: 'habit1' }),
      log({ resistance: undefined, difficulty: 0 }),
    ];
    expect(ratedSessions({ logs })).toEqual([]);
  });

  it('keeps a late session that only has keep going', () => {
    expect(ratedSessions({ logs: [log({ resistance: undefined, difficulty: 0, keep_going: 2 })] })[0]).toMatchObject({
      start: undefined,
      keepGoing: 2,
    });
  });

  it('adds Hot & Cold and cleared Avoidance, in date order', () => {
    const out = ratedSessions({
      logs: [log({})],
      hotCold: [{ id: 'h', kind: 'cold', date: '2026-11-19', logged_at: '', duration_sec: 60, temp_c: 8, resistance: 3 }],
      avoidance: [
        { id: 'a', text: 't', created_at: '', created_date: '', status: 'done', done_date: '2026-11-21', resistance: 2 },
        { id: 'b', text: 't', created_at: '', created_date: '', status: 'open', forecast: 3 },
      ],
    });
    expect(out.map((o) => o.app)).toEqual(['hotcold', 'workouts', 'avoidance']);
  });
});

describe('buildWall', () => {
  it('takes the hardest rating of the day, either question', () => {
    const wall = buildWall([s('2026-11-03', 1, { keepGoing: 3 }), s('2026-11-03', 2)], TODAY);
    expect(wall.days[2]).toEqual({ n: 3, date: '2026-11-03', level: 3, future: false });
  });

  it('has the whole month, Sunday first, with future days marked', () => {
    const wall = buildWall([], TODAY);
    expect(wall.days).toHaveLength(30);
    expect(wall.lead).toBe(0); // 2026-11-01 is a Sunday
    expect(wall.days.filter((d) => d.future).map((d) => d.n)).toEqual([29, 30]);
    expect(buildWall([], '2028-02-10').days).toHaveLength(29);
  });
});

describe('states', () => {
  it('says too early under 10 rated sessions', () => {
    expect(build([]).sub).toBe('Rate 10 sessions and this starts keeping your receipts.');
    const r = build(run(9, 3));
    expect(r.state).toBe('early');
    expect(r.findings).toEqual([]);
  });

  it('counts hard days this month, not sessions', () => {
    const r = build([...run(10, 3), s(ago(0), 2)]);
    expect(r.state).toBe('month');
    expect(r.headline).toBe('10 days you didn’t feel like it.');
    expect(r.sub).toBe('You went anyway, every one.');
  });

  it('reads right with one hard day, and with none', () => {
    const old = Array.from({ length: 10 }, (_, i) => s(`2026-10-${10 + i}`, 3));
    expect(build([...old, s('2026-11-02', 2)]).headline).toBe('1 day you didn’t feel like it.');
    expect(build(old)).toMatchObject({ headline: 'No hard days yet this month.', sub: undefined });
  });

  it('counts hard starts this month and last, across a year end', () => {
    const list = [
      ...Array.from({ length: 4 }, (_, i) => s(`2026-12-0${i + 1}`, 3)),
      ...Array.from({ length: 8 }, (_, i) => s(`2027-01-0${i + 1}`, i < 2 ? 3 : 2)),
    ];
    expect(build(list, '2027-01-09').hardStarts).toEqual({ thisMonth: 2, lastMonth: 4 });
  });
});

describe('findComfort', () => {
  const easy = [s(ago(40), 3), ...run(9, 1)].sort((a, b) => a.date.localeCompare(b.date));

  it('spots weeks of mostly 1s since the last 3', () => {
    expect(findComfort(easy, TODAY)).toEqual({ weeks: 5, never: false });
    expect(build(easy)).toMatchObject({
      state: 'comfortable',
      headline: 'Mostly easy this month.',
      sub: '5 weeks without “Almost bailed.” That’s comfortable. Suspiciously comfortable.',
    });
  });

  it('is broken by a 3 on either question, or enough 2s', () => {
    expect(findComfort([...easy, s(ago(1), 1, { keepGoing: 3 })], TODAY)).toBeNull();
    expect(findComfort([...easy, ...run(5, 2)], TODAY)).toBeNull();
  });

  it('needs three weeks of history and enough sessions in them', () => {
    expect(findComfort(run(9, 1).reverse(), TODAY)).toBeNull(); // 16 days
    expect(findComfort([s(ago(60), 1), s(ago(2), 1)], TODAY)).toBeNull();
  });

  it('says never when no hard start is on record', () => {
    expect(findComfort([s(ago(30), 1), ...run(9, 1).reverse()], TODAY)).toEqual({ weeks: 4, never: true });
  });

  it('says lately early in a month', () => {
    const list = Array.from({ length: 12 }, (_, i) => s(addDays('2026-12-03', -(22 - i * 2)), 1));
    expect(build(list, '2026-12-03').headline).toBe('Mostly easy lately.');
  });

  it('offers only what they do, plus Avoidance', () => {
    expect(turnUpOffers(easy, TODAY, 3).map((o) => o.text)).toEqual([
      'Raise the workout goal to 4',
      'Add something you keep putting off',
    ]);
    expect(turnUpOffers(run(2, 1, { app: 'meditate' }), TODAY, 3).map((o) => o.id)).toEqual(['sit', 'avoidance']);
    expect(turnUpOffers(easy, TODAY, 7).map((o) => o.id)).toEqual(['avoidance']);
  });

  it('holds the offers back for a week after Not this week', () => {
    expect(offersOn(null, TODAY)).toBe(true);
    expect(offersOn(ago(6), TODAY)).toBe(false);
    expect(offersOn(ago(7), TODAY)).toBe(true);
  });
});

describe('buildFindings', () => {
  const order = (list: RatedSession[]) => [...list].sort((a, b) => a.date.localeCompare(b.date));
  const find = (list: RatedSession[], name = 'The pull') => buildFindings(order(list), TODAY, name);

  it('says nothing when every group feels the same', () => {
    expect(find([...run(20, 2, { hour: 6 }), ...run(20, 2, { app: 'meditate', hour: 21 })])).toEqual([]);
  });

  it('needs 10 in the group', () => {
    const easy = run(20, 1, { hour: 13 });
    expect(find([...easy, ...run(9, 3, { hour: 6 })])).toEqual([]);
    expect(find([...easy, ...run(10, 3, { hour: 6 })])[0].text).toBe(
      'Your hardest starts were workouts before 8am. You did 10 of them.'
    );
  });

  it('never says the same thing twice', () => {
    const out = find([...run(20, 1, { hour: 13 }), ...run(12, 3, { hour: 6 })]);
    expect(out.map((f) => f.kind)).toEqual(['appTime']);
  });

  it('names the user’s voice for a time of day, whatever the app', () => {
    // Six of each app at night: too few for either pair, enough together.
    const night = [...run(6, 3, { hour: 21 }), ...run(6, 3, { app: 'meditate', hour: 22 })];
    expect(find([...run(20, 1, { hour: 13 }), ...night], 'inner slacker')[0].text).toBe(
      'Inner slacker is loudest after 8pm. You went anyway, 12 times.'
    );
  });

  it('says how long they’ve kept a hard app going, only if they still do', () => {
    const base = [...run(20, 1), s(ago(100), 3, { app: 'meditate' })];
    expect(find([...base, ...run(10, 3, { app: 'meditate' })])[0].text).toBe(
      'Meditation sits are your hardest starts, 3 months in. You haven’t dropped them.'
    );
    const dropped = Array.from({ length: 10 }, (_, i) => s(ago(30 + i * 2), 3, { app: 'meditate' }));
    expect(find([...base, ...dropped]).map((f) => f.kind)).not.toContain('app');
  });

  it('spots a weekday', () => {
    const list = Array.from({ length: 84 }, (_, i) => s(ago(i), new Date(`${ago(i)}T12:00:00`).getDay() === 1 ? 3 : 1));
    expect(find(list)[0].text).toBe('Your hardest starts were Mondays. You did 12 of them.');
  });

  it('spots the first session back after a couple of days off', () => {
    const list: RatedSession[] = [];
    for (let i = 0; i < 12; i++) {
      const d = ago(84 - i * 7);
      list.push(s(d, 3), s(addDays(d, 1), 1), s(addDays(d, 2), 1), s(addDays(d, 3), 1));
    }
    const back = find(list).find((f) => f.kind === 'afterGap');
    // The very first session has nothing before it.
    expect(back?.n).toBe(11);
  });

  it('ignores ratings from before the window', () => {
    const old = Array.from({ length: 12 }, (_, i) => s(ago(120 + i), 3, { app: 'meditate' }));
    expect(find([...run(20, 1), ...old])).toEqual([]);
  });

  it('never tells them how to make it easier', () => {
    const out = find([...run(20, 1, { hour: 13 }), ...run(12, 3, { hour: 6 })], DEFAULT_VOICE.name);
    out.forEach((f) => expect(f.text).not.toMatch(/try|instead|easier|stronger/i));
  });
});
