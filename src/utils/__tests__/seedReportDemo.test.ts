jest.mock('../../services/firebase');

import { buildReportDemo } from '../seedReportDemo';
import { buildMeditateDemo, buildWorkoutDemo, fallbackMeditateDays, fallbackWorkoutDays } from '../seedMiniAppDemo';
import { BUILT_IN_EXERCISES } from '../../data/workoutExercises';
import { buildFindings, buildReceipts, ratedSessions } from '../../services/receipts';
import { countedArguments } from '../../services/voiceLines';
import { buildLineDetail, buildVoiceReport } from '../../services/voiceReport';
import { buildTurnedUp } from '../../services/turnedUp';
import { toLocalDateString } from '../date';

const BY_ID = Object.fromEntries(BUILT_IN_EXERCISES.map((e) => [e.id, e]));

// Any day it might be switched on, month start included.
describe.each([new Date(2026, 10, 29, 20), new Date(2026, 11, 14, 9), new Date(2027, 0, 20, 22)])('on %s', (now) => {
  const workouts = buildWorkoutDemo(fallbackWorkoutDays(56, now), BY_ID, now);
  const meditate = buildMeditateDemo(fallbackMeditateDays(56), 56, now);
  const demo = buildReportDemo({ workouts, meditate, windowDays: 56, now });
  const today = toLocalDateString(now);
  const logs = demo.logs.map((l) => ({ ...l.data, id: l.id, user_id: 'u' })) as any[];
  const hotCold = demo.hotCold.map((h) => h.data) as any[];
  const avoidance = demo.avoidance.map((t) => t.data) as any[];
  const sessions = ratedSessions({ logs, hotCold, avoidance });
  const workoutDates = workouts.map((s) => toLocalDateString(new Date(s.started_at)));

  it('tags everything, so it can be taken out again', () => {
    expect([...demo.logs.map((l) => l.data), ...demo.args, ...hotCold, ...avoidance].every((d: any) => d.is_demo)).toBe(true);
    expect(new Set(demo.args.map((a) => a.id)).size).toBe(demo.args.length);
    expect(demo.xp).toBe(logs.reduce((t, l) => t + l.points, 0));
  });

  it('puts nothing in the future', () => {
    [...logs, ...demo.args].forEach((d) => expect(d.date <= today).toBe(true));
  });

  it('gives the receipts a normal month with findings', () => {
    const r = buildReceipts(sessions, { today, voiceName: 'The pull', hardWord: 'Almost bailed', workoutsGoal: 3 });
    expect(r.state).toBe('month');
    expect(r.hardStarts.thisMonth).toBeGreaterThan(0);
    expect(buildFindings(sessions, today, 'The pull')[0].text).toMatch(/^Your hardest starts were workouts in the evening/);
  });

  it('gives the voice report a best line, noise and a pattern', () => {
    const counted = countedArguments(demo.args, { workouts: workoutDates, meditate: meditate.map((m) => m.date) });
    const report = buildVoiceReport(counted, today);
    expect(report.state).toBe('full');
    expect(report.most).toBe(true);
    expect(report.headline).toMatch(/^Its best line is “Later\.”/);
    expect(report.also.join(' ')).toMatch(/“Too tired” is mostly noise/);
    expect(buildLineDetail(counted, today, 'later')!.patterns.join(' ')).toMatch(/after 5pm/);
  });

  it('gives Turned it up something to show', () => {
    const r = buildTurnedUp({
      today, meditate, workouts, hotCold, avoidance, tempUnit: 'F', weightUnit: 'lb', exercisesById: BY_ID,
      sessionDays: new Map(), goals: { meditate: 3, workouts: 3 },
    });
    expect(r.count).toBeGreaterThan(0);
  });
});

it('never puts a bail on a day with a workout', () => {
  const now = new Date(2026, 10, 29, 20);
  const workouts = buildWorkoutDemo(fallbackWorkoutDays(56, now), BY_ID, now);
  const real = ['2026-11-24', '2026-11-21'];
  const { args } = buildReportDemo({ workouts, meditate: [], realWorkoutDates: real, windowDays: 56, now });
  const taken = new Set([...real, ...workouts.map((s) => toLocalDateString(new Date(s.started_at)))]);
  args.filter((a) => a.source === 'bail').forEach((a) => expect(taken.has(a.date)).toBe(false));
});
