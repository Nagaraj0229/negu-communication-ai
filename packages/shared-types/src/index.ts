export type UserRole = 'USER' | 'ADMIN';

export type CefrLevel = 'ABSOLUTE_BEGINNER' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type LearningGoal =
  | 'SPEAKING_CONFIDENTLY'
  | 'DAILY_CONVERSATIONS'
  | 'OFFICE_COMMUNICATION'
  | 'DEVELOPER_INTERVIEWS'
  | 'GRAMMAR_IMPROVEMENT'
  | 'VOCABULARY_IMPROVEMENT'
  | 'PROFESSIONAL_WRITING'
  | 'TRAVEL_COMMUNICATION';

export type AccentPreference = 'en-IN' | 'en-GB' | 'en-US';

export type ExplanationLanguage = 'ta' | 'en' | 'ta-en';

export type VocabularyStatus =
  | 'NEW'
  | 'LEARNING'
  | 'REVIEWING'
  | 'FAMILIAR'
  | 'MASTERED'
  | 'RELEARNING';

export type ReviewRating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';

export type ContentStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';

export type ThemeMode = 'light' | 'dark' | 'system';

export type QuizQuestionType =
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'
  | 'TRUE_FALSE'
  | 'FILL_BLANK'
  | 'WORD_MATCH'
  | 'SENTENCE_ORDER'
  | 'TRANSLATION'
  | 'LISTENING'
  | 'GRAMMAR_CORRECTION'
  | 'SPEAKING_TRANSCRIPT';

export type DailyTaskType =
  | 'VOCABULARY'
  | 'REVISION'
  | 'GRAMMAR'
  | 'SENTENCE'
  | 'SPEAKING'
  | 'LISTENING'
  | 'QUIZ';

export type AiProviderType = 'fallback' | 'ollama' | 'openai-compatible';

export interface AuthUserDto {
  id: string;
  email: string;
  role: UserRole;
  fullName: string | null;
  onboardingCompleted: boolean;
  currentLevel: CefrLevel;
  accentPreference: AccentPreference;
  explanationLanguage: ExplanationLanguage;
  timezone: string;
  theme: ThemeMode;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  requestId?: string;
}

export interface VocabularyExampleDto {
  id?: string;
  english: string;
  tamil: string;
  context?: string;
}

export interface VocabularyWordDto {
  id: string;
  word: string;
  lemma: string;
  partOfSpeech: string;
  level: CefrLevel;
  tamilMeaning: string;
  englishDefinition: string;
  ipa: string | null;
  tamilPronunciation: string | null;
  syllables: string | null;
  stress: string | null;
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  wordForms: Record<string, string>;
  usageNotes: string | null;
  commonMistakes: string | null;
  categorySlug: string;
  categoryName: string;
  difficulty: number;
  examples: VocabularyExampleDto[];
  isBookmarked?: boolean;
  userStatus?: VocabularyStatus;
  nextReviewAt?: string | null;
  sourceName?: string;
  sourceLicense?: string;
}

export interface DashboardSummaryDto {
  user: AuthUserDto;
  currentLevel: CefrLevel;
  streak: {
    current: number;
    longest: number;
    lastActiveDate: string | null;
  };
  xp: {
    total: number;
    today: number;
    weeklyGoal: number;
    weeklyEarned: number;
  };
  vocabulary: {
    totalApproved: number;
    introduced: number;
    learning: number;
    familiar: number;
    mastered: number;
    dueForRevision: number;
    dailyTarget: number;
    learnedToday: number;
  };
  dailyPlan: {
    id: string;
    date: string;
    totalMinutes: number;
    completedTasks: number;
    totalTasks: number;
    status: string;
    tasks: Array<{
      id: string;
      type: DailyTaskType;
      title: string;
      titleTamil: string | null;
      estimatedMinutes: number;
      completed: boolean;
      targetRoute: string;
      completedCount: number;
      targetCount: number;
    }>;
  } | null;
  weeklyActivity: Array<{
    date: string;
    label: string;
    xp: number;
    minutes: number;
    wordsReviewed: number;
  }>;
  vocabularyGrowth: Array<{
    date: string;
    label: string;
    cumulativeWords: number;
    masteredWords: number;
  }>;
  recentLessons: Array<{
    id: string;
    title: string;
    titleTamil: string | null;
    level: CefrLevel;
    completedAt: string | null;
    score: number | null;
  }>;
  weakTopics: Array<{
    topic: string;
    topicTamil: string;
    accuracy: number;
    recommendedRoute: string;
  }>;
  recommendedNextAction: {
    title: string;
    description: string;
    route: string;
  };
}

export interface AiTutorStructuredResponse {
  originalSentence: string;
  correctedSentence: string;
  isGrammaticallyCorrect: boolean;
  tamilMeaning: string;
  simpleExplanation: string;
  tamilExplanation: string;
  mistakes: Array<{
    incorrect: string;
    correct: string;
    type: 'grammar' | 'vocabulary' | 'spelling' | 'punctuation' | 'word-order' | 'style';
    explanation: string;
    tamilExplanation: string;
  }>;
  alternativeSentences: string[];
  newVocabulary: Array<{
    word: string;
    tamilMeaning: string;
    example: string;
    partOfSpeech?: string;
  }>;
  followUpQuestion: string;
  providerUsed: AiProviderType;
  promptVersion: string;
}

export interface TranscriptComparisonResult {
  targetSentence: string;
  spokenTranscript: string;
  transcriptAccuracy: number;
  matchedWords: string[];
  missingWords: string[];
  extraWords: string[];
  note: string;
}
