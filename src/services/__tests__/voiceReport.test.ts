import { buildLineDetail, buildVoiceReport } from '../voiceReport';
import type { VoiceArgument } from '../voiceLines';
import type { VoiceLineId } from '../../data/voiceLines';
import { addDays } from '../habitSchedule';

const TODAY = '2026-11-28';
let seq = 0;
const a = (line: VoiceLineId, outcome: 'went' | 'lost', over: Partial<VoiceArgument> = {}): VoiceArgument => {
  const i = seq++;
  const date = over.date ?? addDays(TODAY, -(i % 20));
  const [y, m, d] = date.split('-').map(Number);
  return { id: `x${i}`, app: 'workouts', line, outcome, source: 'bail', date, at: new Date(y, m - 1, d, 18).toISOString(), ...over };
};
const many = (line: VoiceLineId, went: number, lost: number, over: Partial<VoiceArgument> = {}) => [
  ...Array.from({ length: went }, () => a(line, 'went', over)),
  ...Array.from({ length: lost }, () => a(line, 'lost', over)),
];
const mock = () => [
  ...many('tired', 12, 2), ...many('skip', 6, 3), ...many('dontwant', 8, 1), ...many('later', 3, 5), ...many('notime', 4, 2),
];

beforeEach(() => (seq = 0));

describe('buildVoiceReport', () => {
  it('is empty, then a list, under 5', () => {
    expect(buildVoiceReport([], TODAY)).toMatchObject({ state: 'empty', headline: 'Nothing logged yet.' });
    expect(buildVoiceReport([a('later', 'lost')], TODAY)).toMatchObject({ state: 'early', headline: 'It’s talked once.' });
    const r = buildVoiceReport(many('later', 3, 1), TODAY);
    expect(r).toMatchObject({ state: 'early', headline: 'It’s talked 4 times. You went 3.', also: [] });
  });

  it('reads the mockup’s numbers the way the mockup does', () => {
    const r = buildVoiceReport(mock(), TODAY);
    expect(r).toMatchObject({ state: 'full', total: 46, went: 33, lost: 13, most: true });
    expect(r.headline).toBe('Its best line is “Later.” It beat you 5 of 8.');
    expect(r.lines.map((l) => [l.line, l.went, l.n])).toEqual([
      ['tired', 12, 14], ['skip', 6, 9], ['dontwant', 8, 9], ['later', 3, 8], ['notime', 4, 6],
    ]);
    expect(r.also[0]).toBe('“Too tired” is mostly noise: you went 12 of 14.');
  });

  it('claims no best line when none stands out, or it’s too thin', () => {
    expect(buildVoiceReport([...many('tired', 3, 3), ...many('later', 3, 3)], TODAY).headline).toBe('What it says');
    expect(buildVoiceReport([...many('tired', 10, 0), ...many('later', 0, 4)], TODAY).headline).toBe('What it says');
  });

  it('never calls Other its best line', () => {
    expect(buildVoiceReport([...many('tired', 10, 0), ...many('other', 0, 6)], TODAY).headline).toBe('What it says');
  });

  it('only says most of the time when it is', () => {
    expect(buildVoiceReport(many('later', 3, 3), TODAY).most).toBe(false);
  });

  it('spots a changed argument between months', () => {
    const r = buildVoiceReport(
      [
        ...many('tired', 6, 0, { date: '2026-10-10' }), ...many('skip', 2, 0, { date: '2026-10-11' }),
        ...many('later', 2, 3, { date: '2026-11-10' }), ...many('skip', 2, 0, { date: '2026-11-11' }),
      ],
      TODAY
    );
    expect(r.also).toContain('It changed its argument. Last month it was “Too tired” (6 of 8). This month it’s “Later” (5 of 7).');
    expect(buildVoiceReport([...many('tired', 6, 0, { date: '2026-10-10' }), ...many('tired', 6, 0, { date: '2026-11-10' })], TODAY).also.join()).not.toMatch(/changed/);
  });

  it('reads the last 90 days only', () => {
    expect(buildVoiceReport(many('later', 0, 9, { date: addDays(TODAY, -90) }), TODAY).total).toBe(0);
    expect(buildVoiceReport(many('later', 0, 9, { date: addDays(TODAY, -89) }), TODAY).total).toBe(9);
  });

  it('never tells them how, or why', () => {
    const r = buildVoiceReport(mock(), TODAY);
    [r.headline, ...r.also].forEach((s) => expect(s).not.toMatch(/try|because|stronger|easier/i));
  });
});

describe('buildLineDetail', () => {
  it('lists every time, oldest first, with when and what', () => {
    const other = many('tired', 5, 0, { app: 'meditate' });
    const d = buildLineDetail([...mock(), ...other], TODAY, 'later')!;
    expect(d.record).toMatchObject({ n: 8, went: 3, thin: false });
    expect(d.times.map((x) => x.date)).toEqual([...d.times.map((x) => x.date)].sort());
    expect(d.patterns).toEqual(['8 of 8 were after 5pm.', '8 of 8 were about a workout.']);
  });

  it('says nothing about time for answers tapped later, or app with only one app', () => {
    expect(buildLineDetail(many('later', 3, 5, { source: 'weekly' }), TODAY, 'later')!.patterns).toEqual([]);
  });

  it('is null for a line never heard', () => {
    expect(buildLineDetail(mock(), TODAY, 'other')).toBeNull();
  });
});
