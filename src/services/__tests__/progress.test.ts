import {
  deleteCompletionLog,
  updateCompletionLog,
  getCompletionLogById,
  getCompletionLogs,
  getCompletionLogsWithNames,
} from '../progress';
import {
  addMockDocument,
  getMockDB,
  resetMockDB,
  getDocs,
  getDoc,
  limit,
} from '../__mocks__/firestore';

// Mock the willpower module
jest.mock('../willpower', () => ({
  subtractWillpowerPoints: jest.fn().mockResolvedValue(100),
  recalculateUserStats: jest.fn().mockResolvedValue({ newStreak: 5, lastActivityDate: '2024-01-15' }),
}));

const { subtractWillpowerPoints, recalculateUserStats } = require('../willpower');

describe('Progress Service - Delete and Update Logs', () => {
  const userId = 'test-user-123';

  beforeEach(() => {
    resetMockDB();
    jest.clearAllMocks();
    // deleteCompletionLog rolls back lifetime counters on the user doc. The
    // rollback is best-effort, so a missing doc only logs a warning — seed one
    // so these tests exercise the real path instead of the fallback.
    addMockDocument('users', userId, { totalHabitsCompleted: 10, practices_tried: 5 });
  });

  describe('deleteCompletionLog', () => {
    it('deletes a habit completion log and subtracts points', async () => {
      const logId = 'log-456';

      addMockDocument(`users/${userId}/completionLogs`, logId, {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-123',
        points: 2,
        difficulty: 2,
        date: '2024-01-15',
      });

      const result = await deleteCompletionLog(userId, logId);

      // Verify result
      expect(result.pointsRemoved).toBe(2);

      // Verify log was deleted
      const db = getMockDB();
      expect(db[`users/${userId}/completionLogs`]?.[logId]).toBeUndefined();

      // Verify subtractWillpowerPoints was called
      expect(subtractWillpowerPoints).toHaveBeenCalledWith(userId, 2);

      // Verify recalculateUserStats was called
      expect(recalculateUserStats).toHaveBeenCalledWith(userId);
    });

    it('handles log with 1 point (easy habit)', async () => {
      const logId = 'log-easy';

      addMockDocument(`users/${userId}/completionLogs`, logId, {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-123',
        points: 1,
        difficulty: 1,
        date: '2024-01-15',
      });

      const result = await deleteCompletionLog(userId, logId);

      expect(result.pointsRemoved).toBe(1);
      expect(subtractWillpowerPoints).toHaveBeenCalledWith(userId, 1);
    });

    it('throws error when log does not exist', async () => {
      await expect(deleteCompletionLog(userId, 'non-existent')).rejects.toThrow(
        'Completion log not found'
      );
    });

    it('takes back 3 XP for an older log rated 3 that stored 2 points', async () => {
      const rated = { type: 'nudge', reference_id: 'app:meditate', points: 2, difficulty: 2, resistance: 3, resistance_scale: 3, date: '2026-11-01' };
      addMockDocument(`users/${userId}/completionLogs`, 'rated-3', { ...rated, completed_at: '2026-11-01T10:00:00.000Z' });
      expect((await deleteCompletionLog(userId, 'rated-3')).pointsRemoved).toBe(3);
      // Before ratings were their own XP, what's stored is all there is to go on.
      addMockDocument(`users/${userId}/completionLogs`, 'old-3', { ...rated, completed_at: '2026-10-01T10:00:00.000Z' });
      expect((await deleteCompletionLog(userId, 'old-3')).pointsRemoved).toBe(2);
    });

    it('handles log with no points (edge case)', async () => {
      const logId = 'log-no-points';

      addMockDocument(`users/${userId}/completionLogs`, logId, {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-123',
        // No points field
        date: '2024-01-15',
      });

      const result = await deleteCompletionLog(userId, logId);

      expect(result.pointsRemoved).toBe(0);
      // subtractWillpowerPoints should not be called for 0 points
      expect(subtractWillpowerPoints).not.toHaveBeenCalled();
    });

    it('deletes challenge completion logs', async () => {
      const logId = 'log-challenge';

      addMockDocument(`users/${userId}/completionLogs`, logId, {
        user_id: userId,
        type: 'challenge',
        reference_id: 'challenge-123',
        points: 5,
        difficulty: 5,
        date: '2024-01-15',
      });

      const result = await deleteCompletionLog(userId, logId);

      expect(result.pointsRemoved).toBe(5);
      const db = getMockDB();
      expect(db[`users/${userId}/completionLogs`]?.[logId]).toBeUndefined();
    });

    // Logging a practice increments lifetime counters that gate real behavior
    // (the Training unlock at 3, the {habits_completed}/{practices_tried}
    // notification placeholders). Deleting has to reverse them or they ratchet
    // upward forever.
    describe('lifetime counter rollback', () => {
      const seedUser = (data: Record<string, any>) =>
        addMockDocument('users', userId, data);

      const seedRep = (logId: string, habitId: string, date = '2024-01-15') =>
        addMockDocument(`users/${userId}/completionLogs`, logId, {
          user_id: userId,
          type: 'nudge',
          reference_id: habitId,
          points: 1,
          difficulty: 1,
          date,
        });

      it('decrements totalHabitsCompleted when a rep is deleted', async () => {
        seedUser({ totalHabitsCompleted: 4, practices_tried: 2 });
        seedRep('log-1', 'habit-1');
        seedRep('log-2', 'habit-1'); // another rep of the same practice remains

        await deleteCompletionLog(userId, 'log-1');

        const db = getMockDB();
        expect(db.users?.[userId]?.data.totalHabitsCompleted).toBe(3);
      });

      it('leaves practices_tried alone while other reps of that practice remain', async () => {
        seedUser({ totalHabitsCompleted: 4, practices_tried: 2 });
        seedRep('log-1', 'habit-1');
        seedRep('log-2', 'habit-1');

        await deleteCompletionLog(userId, 'log-1');

        const db = getMockDB();
        // The practice is still "tried" — one rep of it survives.
        expect(db.users?.[userId]?.data.practices_tried).toBe(2);
      });

      it('decrements practices_tried when deleting the practice\'s last rep', async () => {
        seedUser({ totalHabitsCompleted: 4, practices_tried: 2 });
        seedRep('log-1', 'habit-1');
        seedRep('log-2', 'habit-2'); // a different practice

        await deleteCompletionLog(userId, 'log-1');

        const db = getMockDB();
        expect(db.users?.[userId]?.data.practices_tried).toBe(1);
        expect(db.users?.[userId]?.data.totalHabitsCompleted).toBe(3);
      });

      it('reads at most two reps to tell whether this was the last', async () => {
        seedUser({ totalHabitsCompleted: 4, practices_tried: 2 });
        ['log-1', 'log-2', 'log-3', 'log-4'].forEach((id) => seedRep(id, 'app:meditate'));

        await deleteCompletionLog(userId, 'log-1');

        expect(limit).toHaveBeenCalledWith(2);
        expect(getMockDB().users?.[userId]?.data.practices_tried).toBe(2);
      });

      it('does not touch practice counters when deleting a challenge log', async () => {
        seedUser({ totalHabitsCompleted: 4, practices_tried: 2 });
        addMockDocument(`users/${userId}/completionLogs`, 'log-c', {
          user_id: userId,
          type: 'challenge',
          reference_id: 'challenge-1',
          points: 5,
          date: '2024-01-15',
        });

        await deleteCompletionLog(userId, 'log-c');

        const db = getMockDB();
        expect(db.users?.[userId]?.data.totalHabitsCompleted).toBe(4);
        expect(db.users?.[userId]?.data.practices_tried).toBe(2);
      });
    });
  });

  describe('updateCompletionLog', () => {
    it('updates log points', async () => {
      const logId = 'log-update';

      addMockDocument(`users/${userId}/completionLogs`, logId, {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-123',
        points: 1,
        difficulty: 1,
        date: '2024-01-15',
      });

      await updateCompletionLog(userId, logId, { points: 2, difficulty: 2 });

      const db = getMockDB();
      const updatedLog = db[`users/${userId}/completionLogs`]?.[logId];
      expect(updatedLog?.data.points).toBe(2);
      expect(updatedLog?.data.difficulty).toBe(2);
    });

    it('updates only specified fields', async () => {
      const logId = 'log-partial';

      addMockDocument(`users/${userId}/completionLogs`, logId, {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-123',
        points: 1,
        difficulty: 1,
        date: '2024-01-15',
        completed_at: '2024-01-15T10:00:00Z',
      });

      await updateCompletionLog(userId, logId, { points: 2 });

      const db = getMockDB();
      const updatedLog = db[`users/${userId}/completionLogs`]?.[logId];
      expect(updatedLog?.data.points).toBe(2);
      expect(updatedLog?.data.difficulty).toBe(1); // Unchanged
      expect(updatedLog?.data.completed_at).toBe('2024-01-15T10:00:00Z'); // Unchanged
    });

    it('throws error when log does not exist', async () => {
      await expect(
        updateCompletionLog(userId, 'non-existent', { points: 5 })
      ).rejects.toThrow();
    });
  });

  describe('getCompletionLogById', () => {
    it('returns log when it exists', async () => {
      const logId = 'log-get';

      addMockDocument(`users/${userId}/completionLogs`, logId, {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-123',
        points: 2,
        difficulty: 2,
        date: '2024-01-15',
      });

      const result = await getCompletionLogById(userId, logId);

      expect(result).not.toBeNull();
      expect(result?.id).toBe(logId);
      expect(result?.type).toBe('nudge');
      expect(result?.points).toBe(2);
    });

    it('returns null when log does not exist', async () => {
      const result = await getCompletionLogById(userId, 'non-existent');
      expect(result).toBeNull();
    });
  });

  describe('mirror logs', () => {
    // An app session's check-in, plus the copy it leaves on the matching habit.
    beforeEach(() => {
      addMockDocument(`users/${userId}/completionLogs`, 'app-log', {
        user_id: userId,
        type: 'nudge',
        reference_id: 'app:meditate',
        points: 2,
        date: '2024-01-15',
        completed_at: '2024-01-15T08:00:00Z',
      });
      addMockDocument(`users/${userId}/completionLogs`, 'mirror-log', {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-meditation',
        points: 0,
        difficulty: 0,
        date: '2024-01-15',
        mirror_of: 'app-log',
        completed_at: '2024-01-15T08:00:01Z',
      });
    });

    it('counts an app session once', async () => {
      const result = await getCompletionLogs(userId);
      expect(result.map((l) => l.id)).toEqual(['app-log']);
    });

    it("lists it once on the day's page", async () => {
      const result = await getCompletionLogsWithNames(userId, '2024-01-15');
      expect(result.map((l) => l.name)).toEqual(['Meditate']);
    });
  });

  describe("getCompletionLogsWithNames (the day's page)", () => {
    beforeEach(() => {
      const logs = `users/${userId}/completionLogs`;
      addMockDocument(logs, 'h', { type: 'nudge', reference_id: 'habit-1', points: 1, date: '2024-01-15', completed_at: '2024-01-15T09:00:00Z' });
      addMockDocument(logs, 'c', { type: 'challenge', reference_id: 'ch-1', points: 3, date: '2024-01-15', completed_at: '2024-01-15T10:00:00Z' });
      addMockDocument(logs, 'k', { type: 'craving', reference_id: 'x', points: 1, date: '2024-01-15', completed_at: '2024-01-15T11:00:00Z' });
      addMockDocument(logs, 'gone', { type: 'nudge', reference_id: 'habit-deleted', points: 1, date: '2024-01-15', completed_at: '2024-01-15T08:00:00Z' });
      addMockDocument(logs, 'other-day', { type: 'nudge', reference_id: 'habit-2', points: 1, date: '2024-01-14' });
      addMockDocument(`users/${userId}/habits`, 'habit-1', { name: 'Cold shower' });
      addMockDocument(`users/${userId}/habits`, 'habit-2', { name: 'Not today' });
      addMockDocument(`users/${userId}/challenges`, 'ch-1', { name: 'Ask for help' });
    });

    it("lists only that day's check-ins, named, newest first", async () => {
      const result = await getCompletionLogsWithNames(userId, '2024-01-15');
      expect(result.map((l) => [l.id, l.name])).toEqual([
        ['k', 'Craving Crusher'],
        ['c', 'Ask for help'],
        ['h', 'Cold shower'],
        ['gone', 'Unknown'],
      ]);
    });

    it('queries the one day and reads only the docs it names', async () => {
      jest.clearAllMocks();
      await getCompletionLogsWithNames(userId, '2024-01-15');
      expect(getDocs).toHaveBeenCalledTimes(1);
      expect((getDocs as jest.Mock).mock.calls[0][0]._filters).toEqual([
        expect.objectContaining({ field: 'date', operator: '==', value: '2024-01-15' }),
      ]);
      const paths = (getDoc as jest.Mock).mock.calls.map((c) => c[0]._path).sort();
      expect(paths).toEqual([
        `users/${userId}/challenges/ch-1`,
        `users/${userId}/habits/habit-1`,
        `users/${userId}/habits/habit-deleted`,
      ]);
    });
  });

  describe('getCompletionLogs', () => {
    it('returns all logs for user', async () => {
      addMockDocument(`users/${userId}/completionLogs`, 'log-1', {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-1',
        points: 1,
        date: '2024-01-15',
      });

      addMockDocument(`users/${userId}/completionLogs`, 'log-2', {
        user_id: userId,
        type: 'challenge',
        reference_id: 'challenge-1',
        points: 5,
        date: '2024-01-14',
      });

      const result = await getCompletionLogs(userId);

      expect(result.length).toBe(2);
    });

    it('filters logs by startDate', async () => {
      addMockDocument(`users/${userId}/completionLogs`, 'log-1', {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-1',
        points: 1,
        date: '2024-01-15',
      });

      addMockDocument(`users/${userId}/completionLogs`, 'log-2', {
        user_id: userId,
        type: 'challenge',
        reference_id: 'challenge-1',
        points: 5,
        date: '2024-01-10',
      });

      const result = await getCompletionLogs(userId, '2024-01-12');

      expect(result.length).toBe(1);
      expect(result[0].date).toBe('2024-01-15');
    });

    it('filters logs by endDate', async () => {
      addMockDocument(`users/${userId}/completionLogs`, 'log-1', {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-1',
        points: 1,
        date: '2024-01-15',
      });

      addMockDocument(`users/${userId}/completionLogs`, 'log-2', {
        user_id: userId,
        type: 'challenge',
        reference_id: 'challenge-1',
        points: 5,
        date: '2024-01-10',
      });

      const result = await getCompletionLogs(userId, undefined, '2024-01-12');

      expect(result.length).toBe(1);
      expect(result[0].date).toBe('2024-01-10');
    });

    it('filters logs by date range', async () => {
      addMockDocument(`users/${userId}/completionLogs`, 'log-1', {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-1',
        points: 1,
        date: '2024-01-20',
      });

      addMockDocument(`users/${userId}/completionLogs`, 'log-2', {
        user_id: userId,
        type: 'challenge',
        reference_id: 'challenge-1',
        points: 5,
        date: '2024-01-15',
      });

      addMockDocument(`users/${userId}/completionLogs`, 'log-3', {
        user_id: userId,
        type: 'nudge',
        reference_id: 'habit-2',
        points: 2,
        date: '2024-01-10',
      });

      const result = await getCompletionLogs(userId, '2024-01-12', '2024-01-18');

      expect(result.length).toBe(1);
      expect(result[0].date).toBe('2024-01-15');
    });

    it('returns empty array when no logs exist', async () => {
      const result = await getCompletionLogs(userId);
      expect(result).toEqual([]);
    });
  });
});
