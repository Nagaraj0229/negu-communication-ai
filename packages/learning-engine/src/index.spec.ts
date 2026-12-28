import { describe, expect, it } from 'vitest';
import {
  buildXpIdempotencyKey,
  calculateUpdatedStreak,
  compareSpeechTranscript,
  createInitialSrState,
  evaluateSentenceAnswer,
  generateDailyPlanTasks,
  getLocalDateKey,
  scheduleNextReview,
} from './index';

describe('Spaced Repetition (FSRS)', () => {
  it('does NOT mark a word as MASTERED after a single EASY answer', () => {
    const now = new Date('2026-01-01T10:00:00Z');
    const initial = createInitialSrState(now);
    const afterOne = scheduleNextReview(initial, 'EASY', now);

    expect(afterOne.status).not.toBe('MASTERED');
    expect(afterOne.correctCount).toBe(1);
    expect(afterOne.reps).toBe(1);
    expect(afterOne.due.getTime()).toBeGreaterThan(now.getTime());
  });

  it('progresses a word toward MASTERED after repeated successful reviews with growing intervals', () => {
    let currentTime = new Date('2026-01-01T10:00:00Z');
    let state = createInitialSrState(currentTime);

    for (let i = 0; i < 6; i++) {
      state = scheduleNextReview(state, 'GOOD', currentTime);
      currentTime = new Date(state.due.getTime() + 1000);
    }

    expect(state.correctCount).toBe(6);
    expect(['FAMILIAR', 'MASTERED']).toContain(state.status);
  });

  it('moves a previously reviewed word to RELEARNING on AGAIN rating', () => {
    const t0 = new Date('2026-01-01T10:00:00Z');
    let state = createInitialSrState(t0);
    state = scheduleNextReview(state, 'GOOD', t0);
    const t1 = new Date(state.due.getTime());
    state = scheduleNextReview(state, 'GOOD', t1);
    const t2 = new Date(state.due.getTime());
    state = scheduleNextReview(state, 'AGAIN', t2);

    expect(state.status).toBe('RELEARNING');
    expect(state.incorrectCount).toBe(1);
  });
});

describe('Sentence Answer Evaluation', () => {
  it('accepts alternative capitalization, punctuation, and contractions', () => {
    const result = evaluateSentenceAnswer("i don't need help.", ['I do not need help']);
    expect(result.isCorrect).toBe(true);
    expect(result.similarity).toBe(1);
  });

  it('returns false with partial similarity for incorrect answer', () => {
    const result = evaluateSentenceAnswer('I need water', ['I need your help']);
    expect(result.isCorrect).toBe(false);
    expect(result.similarity).toBeGreaterThan(0);
    expect(result.similarity).toBeLessThan(1);
  });
});

describe('Speech Transcript Comparison', () => {
  it('identifies matched, missing, and extra words and includes accent-fairness note', () => {
    const res = compareSpeechTranscript(
      'I want to improve my English',
      'I want improve my spoken English',
    );
    expect(res.matchedWords).toContain('improve');
    expect(res.missingWords).toEqual(['to']);
    expect(res.extraWords).toEqual(['spoken']);
    expect(res.transcriptAccuracy).toBe(83);
    expect(res.note).toMatch(/accent/i);
  });
});

describe('Daily Plan & Streak', () => {
  it('generates balanced tasks summing to configured daily minutes', () => {
    const tasks = generateDailyPlanTasks({
      dailyMinutes: 45,
      dailyVocabTarget: 20,
      dueReviewCount: 12,
    });
    const sum = tasks.reduce((acc, t) => acc + t.estimatedMinutes, 0);
    expect(sum).toBe(45);
    expect(tasks.some((t) => t.type === 'VOCABULARY' && t.targetCount === 20)).toBe(true);
    expect(tasks.some((t) => t.type === 'REVISION' && t.targetCount === 12)).toBe(true);
  });

  it('calculates streaks across consecutive and missed days without going negative', () => {
    expect(
      calculateUpdatedStreak({
        currentStreak: 3,
        longestStreak: 5,
        lastActiveDateKey: '2026-01-10',
        todayDateKey: '2026-01-11',
      }),
    ).toMatchObject({ currentStreak: 4, longestStreak: 5, incremented: true });

    expect(
      calculateUpdatedStreak({
        currentStreak: 4,
        longestStreak: 5,
        lastActiveDateKey: '2026-01-11',
        todayDateKey: '2026-01-11',
      }),
    ).toMatchObject({ currentStreak: 4, incremented: false });

    expect(
      calculateUpdatedStreak({
        currentStreak: 4,
        longestStreak: 5,
        lastActiveDateKey: '2026-01-05',
        todayDateKey: '2026-01-11',
      }),
    ).toMatchObject({ currentStreak: 1, longestStreak: 5, incremented: true });
  });

  it('formats UTC timestamps using user timezone', () => {
    const lateUtc = new Date('2026-01-10T20:00:00Z'); // 2026-01-11 01:30 IST
    expect(getLocalDateKey(lateUtc, 'Asia/Kolkata')).toBe('2026-01-11');
  });

  it('creates deterministic XP idempotency keys', () => {
    expect(buildXpIdempotencyKey('u1', 'LESSON', 'l1')).toBe('u1:LESSON:l1');
  });
});
