import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from 'ts-fsrs';
import type {
  DailyTaskType,
  ReviewRating,
  TranscriptComparisonResult,
  VocabularyStatus,
} from '@negu/shared-types';

const fsrsParams = generatorParameters({
  enable_fuzz: false, // Deterministic scheduling for reproducibility and unit tests
  enable_short_term: false,
});

const scheduler = fsrs(fsrsParams);

export interface SpacedRepetitionState {
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview: Date | null;
  status: VocabularyStatus;
  masteryLevel: number;
  correctCount: number;
  incorrectCount: number;
}

export function createInitialSrState(now: Date = new Date()): SpacedRepetitionState {
  const card = createEmptyCard(now);
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.last_review ?? null,
    status: 'NEW',
    masteryLevel: 0,
    correctCount: 0,
    incorrectCount: 0,
  };
}

function toFsrsGrade(rating: ReviewRating): Grade {
  switch (rating) {
    case 'AGAIN':
      return Rating.Again;
    case 'HARD':
      return Rating.Hard;
    case 'GOOD':
      return Rating.Good;
    case 'EASY':
      return Rating.Easy;
  }
}

/**
 * Derive vocabulary learning status strictly from demonstrated history.
 * A single correct answer NEVER marks a word as MASTERED.
 */
export function deriveVocabularyStatus(params: {
  fsrsState: number;
  reps: number;
  correctCount: number;
  incorrectCount: number;
  stability: number;
  lastRating: ReviewRating;
}): { status: VocabularyStatus; masteryLevel: number } {
  const { fsrsState, reps, correctCount, incorrectCount, stability, lastRating } = params;
  const totalAttempts = correctCount + incorrectCount;
  const accuracy = totalAttempts > 0 ? correctCount / totalAttempts : 0;

  if (lastRating === 'AGAIN' && reps > 1) {
    return { status: 'RELEARNING', masteryLevel: Math.min(40, Math.round(accuracy * 50)) };
  }

  if (fsrsState === State.Relearning) {
    return { status: 'RELEARNING', masteryLevel: Math.min(45, Math.round(accuracy * 55)) };
  }

  if (correctCount >= 4 && stability >= 14 && accuracy >= 0.8) {
    return { status: 'MASTERED', masteryLevel: Math.min(100, Math.round(80 + accuracy * 20)) };
  }

  if (correctCount >= 3 && stability >= 4 && accuracy >= 0.7) {
    return { status: 'FAMILIAR', masteryLevel: Math.min(84, Math.round(55 + accuracy * 25)) };
  }

  if (reps >= 2 || fsrsState === State.Review) {
    return { status: 'REVIEWING', masteryLevel: Math.min(64, Math.round(30 + accuracy * 30)) };
  }

  return { status: 'LEARNING', masteryLevel: Math.min(25, Math.max(10, Math.round(accuracy * 25))) };
}

export function scheduleNextReview(
  current: SpacedRepetitionState,
  rating: ReviewRating,
  now: Date = new Date(),
): SpacedRepetitionState {
  const card: Card = {
    due: current.due,
    stability: current.stability,
    difficulty: current.difficulty,
    elapsed_days: current.elapsedDays,
    scheduled_days: current.scheduledDays,
    learning_steps: 0,
    reps: current.reps,
    lapses: current.lapses,
    state: current.state as State,
    last_review: current.lastReview ?? undefined,
  };

  const grade = toFsrsGrade(rating);
  const result = scheduler.next(card, now, grade);
  const nextCard = result.card;

  const isCorrect = rating !== 'AGAIN';
  const correctCount = current.correctCount + (isCorrect ? 1 : 0);
  const incorrectCount = current.incorrectCount + (isCorrect ? 0 : 1);

  const { status, masteryLevel } = deriveVocabularyStatus({
    fsrsState: nextCard.state,
    reps: nextCard.reps,
    correctCount,
    incorrectCount,
    stability: nextCard.stability,
    lastRating: rating,
  });

  return {
    due: nextCard.due,
    stability: nextCard.stability,
    difficulty: nextCard.difficulty,
    elapsedDays: nextCard.elapsed_days,
    scheduledDays: nextCard.scheduled_days,
    reps: nextCard.reps,
    lapses: nextCard.lapses,
    state: nextCard.state,
    lastReview: nextCard.last_review ?? now,
    status,
    masteryLevel,
    correctCount,
    incorrectCount,
  };
}

/**
 * Normalize text for fair, tolerant sentence comparison.
 * Strips outer punctuation, normalizes contractions/whitespace and casing.
 */
export function normalizeSentence(input: string): string {
  return input
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bdoesn't\b/g, 'does not')
    .replace(/\bdidn't\b/g, 'did not')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bhe's\b/g, 'he is')
    .replace(/\bshe's\b/g, 'she is')
    .replace(/\bwe're\b/g, 'we are')
    .replace(/\bthey're\b/g, 'they are')
    .replace(/\byou're\b/g, 'you are')
    .replace(/[.,!?;:"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function evaluateSentenceAnswer(
  userAnswer: string,
  acceptedAnswers: string[],
): { isCorrect: boolean; normalizedUser: string; matchedAnswer: string | null; similarity: number } {
  const normalizedUser = normalizeSentence(userAnswer);
  if (!normalizedUser) {
    return { isCorrect: false, normalizedUser, matchedAnswer: null, similarity: 0 };
  }

  let bestSimilarity = 0;
  let bestAnswer: string | null = null;

  for (const candidate of acceptedAnswers) {
    const normCandidate = normalizeSentence(candidate);
    if (normalizedUser === normCandidate) {
      return { isCorrect: true, normalizedUser, matchedAnswer: candidate, similarity: 1 };
    }
    const userTokens = new Set(normalizedUser.split(' '));
    const candTokens = normCandidate.split(' ');
    const matched = candTokens.filter((t) => userTokens.has(t)).length;
    const sim = candTokens.length > 0 ? matched / Math.max(candTokens.length, userTokens.size) : 0;
    if (sim > bestSimilarity) {
      bestSimilarity = sim;
      bestAnswer = candidate;
    }
  }

  return {
    isCorrect: false,
    normalizedUser,
    matchedAnswer: bestAnswer,
    similarity: Number(bestSimilarity.toFixed(2)),
  };
}

/**
 * Compares spoken transcript words against the target sentence.
 * Explicitly notes that transcript accuracy is NOT phoneme-level pronunciation scoring.
 */
export function compareSpeechTranscript(
  targetSentence: string,
  spokenTranscript: string,
): TranscriptComparisonResult {
  const targetTokens = normalizeSentence(targetSentence).split(' ').filter(Boolean);
  const spokenTokens = normalizeSentence(spokenTranscript).split(' ').filter(Boolean);

  const spokenCount = new Map<string, number>();
  for (const tok of spokenTokens) {
    spokenCount.set(tok, (spokenCount.get(tok) ?? 0) + 1);
  }

  const matchedWords: string[] = [];
  const missingWords: string[] = [];

  for (const tok of targetTokens) {
    const available = spokenCount.get(tok) ?? 0;
    if (available > 0) {
      matchedWords.push(tok);
      spokenCount.set(tok, available - 1);
    } else {
      missingWords.push(tok);
    }
  }

  const extraWords: string[] = [];
  for (const [tok, count] of spokenCount.entries()) {
    for (let i = 0; i < count; i++) {
      extraWords.push(tok);
    }
  }

  const transcriptAccuracy =
    targetTokens.length > 0
      ? Math.round((matchedWords.length / targetTokens.length) * 100)
      : 0;

  return {
    targetSentence,
    spokenTranscript,
    transcriptAccuracy,
    matchedWords,
    missingWords,
    extraWords,
    note: 'Transcript accuracy measures word recognition match only. It does not measure phoneme-level pronunciation or penalize Tamil/Indian English accents.',
  };
}

export interface DailyPlanTemplateTask {
  type: DailyTaskType;
  title: string;
  titleTamil: string;
  estimatedMinutes: number;
  targetRoute: string;
  targetCount: number;
}

/**
 * Generates proportional daily learning tasks based on user's configured duration & targets.
 */
export function generateDailyPlanTasks(params: {
  dailyMinutes: number;
  dailyVocabTarget: number;
  dueReviewCount: number;
}): DailyPlanTemplateTask[] {
  const { dailyMinutes, dailyVocabTarget, dueReviewCount } = params;
  const vocabMins = Math.max(5, Math.round(dailyMinutes * 0.33));
  const grammarMins = Math.max(3, Math.round(dailyMinutes * 0.22));
  const speakingMins = Math.max(3, Math.round(dailyMinutes * 0.22));
  const listeningMins = Math.max(2, Math.round(dailyMinutes * 0.11));
  const revMins = Math.max(2, dailyMinutes - vocabMins - grammarMins - speakingMins - listeningMins);

  const revisionTarget = dueReviewCount > 0 ? Math.min(20, Math.max(5, dueReviewCount)) : 5;

  return [
    {
      type: 'VOCABULARY',
      title: `Learn ${dailyVocabTarget} new vocabulary words`,
      titleTamil: `${dailyVocabTarget} புதிய ஆங்கிலச் சொற்களைக் கற்கவும்`,
      estimatedMinutes: vocabMins,
      targetRoute: '/vocabulary',
      targetCount: dailyVocabTarget,
    },
    {
      type: 'REVISION',
      title: `Review ${revisionTarget} scheduled words`,
      titleTamil: `${revisionTarget} சொற்களை மீள்பார்வை செய்யவும்`,
      estimatedMinutes: Math.max(2, Math.round(revMins * 0.6)),
      targetRoute: '/revision',
      targetCount: revisionTarget,
    },
    {
      type: 'GRAMMAR',
      title: 'Complete 1 grammar lesson',
      titleTamil: '1 இலக்கணப் பாடத்தை முடிக்கவும்',
      estimatedMinutes: grammarMins,
      targetRoute: '/grammar',
      targetCount: 1,
    },
    {
      type: 'SPEAKING',
      title: 'Practice speaking aloud',
      titleTamil: 'ஆங்கிலம் பேசப் பயிற்சி செய்யவும்',
      estimatedMinutes: speakingMins,
      targetRoute: '/speaking',
      targetCount: 1,
    },
    {
      type: 'LISTENING',
      title: 'Complete 1 listening exercise',
      titleTamil: '1 கேட்டல் பயிற்சியை முடிக்கவும்',
      estimatedMinutes: listeningMins,
      targetRoute: '/listening',
      targetCount: 1,
    },
    {
      type: 'QUIZ',
      title: 'Take a quick daily check',
      titleTamil: 'தினசரி விரைவுத் தேர்வை எழுதவும்',
      estimatedMinutes: Math.max(2, revMins - Math.round(revMins * 0.6)),
      targetRoute: '/grammar?tab=quiz',
      targetCount: 1,
    },
  ];
}

/**
 * Formats a UTC Date into YYYY-MM-DD in the user's configured IANA timezone.
 */
export function getLocalDateKey(date: Date, timezone: string = 'Asia/Kolkata'): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function calculateUpdatedStreak(params: {
  currentStreak: number;
  longestStreak: number;
  lastActiveDateKey: string | null;
  todayDateKey: string;
}): { currentStreak: number; longestStreak: number; lastActiveDateKey: string; incremented: boolean } {
  const { currentStreak, longestStreak, lastActiveDateKey, todayDateKey } = params;

  if (lastActiveDateKey === todayDateKey) {
    return {
      currentStreak,
      longestStreak,
      lastActiveDateKey: todayDateKey,
      incremented: false,
    };
  }

  let nextStreak = 1;
  if (lastActiveDateKey) {
    const prev = new Date(`${lastActiveDateKey}T00:00:00Z`).getTime();
    const curr = new Date(`${todayDateKey}T00:00:00Z`).getTime();
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      nextStreak = currentStreak + 1;
    }
  }

  return {
    currentStreak: nextStreak,
    longestStreak: Math.max(longestStreak, nextStreak),
    lastActiveDateKey: todayDateKey,
    incremented: true,
  };
}

export function buildXpIdempotencyKey(
  userId: string,
  eventType: string,
  referenceId: string,
  dateKey?: string,
): string {
  return [userId, eventType, referenceId, dateKey].filter(Boolean).join(':');
}
