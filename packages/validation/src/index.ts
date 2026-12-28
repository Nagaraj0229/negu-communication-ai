import { z } from 'zod';

export const cefrLevelSchema = z.enum([
  'ABSOLUTE_BEGINNER',
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
]);

export const learningGoalSchema = z.enum([
  'SPEAKING_CONFIDENTLY',
  'DAILY_CONVERSATIONS',
  'OFFICE_COMMUNICATION',
  'DEVELOPER_INTERVIEWS',
  'GRAMMAR_IMPROVEMENT',
  'VOCABULARY_IMPROVEMENT',
  'PROFESSIONAL_WRITING',
  'TRAVEL_COMMUNICATION',
]);

export const accentPreferenceSchema = z.enum(['en-IN', 'en-GB', 'en-US']);
export const explanationLanguageSchema = z.enum(['ta', 'en', 'ta-en']);
export const themeModeSchema = z.enum(['light', 'dark', 'system']);
export const reviewRatingSchema = z.enum(['AGAIN', 'HARD', 'GOOD', 'EASY']);
export const contentStatusSchema = z.enum(['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED']);
export const userRoleSchema = z.enum(['USER', 'ADMIN']);

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const registerSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: passwordSchema,
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: passwordSchema,
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  nativeLanguage: z.string().trim().min(2).max(40).optional(),
  bio: z.string().trim().max(300).optional(),
  timezone: z.string().trim().min(2).max(64).optional(),
});

export const updatePreferencesSchema = z.object({
  accentPreference: accentPreferenceSchema.optional(),
  explanationLanguage: explanationLanguageSchema.optional(),
  dailyMinutes: z.number().int().min(15).max(120).optional(),
  dailyVocabTarget: z.number().int().min(5).max(100).optional(),
  theme: themeModeSchema.optional(),
  speechRate: z.number().min(0.5).max(1.5).optional(),
  fontSize: z.enum(['normal', 'large', 'xlarge']).optional(),
  reducedMotion: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
  preferredTopics: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
});

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  nativeLanguage: z.string().trim().min(2).max(40).default('Tamil'),
  currentLevel: cefrLevelSchema,
  primaryGoal: learningGoalSchema,
  dailyMinutes: z.number().int().refine((v) => [15, 30, 45, 60].includes(v), {
    message: 'Daily duration must be 15, 30, 45, or 60 minutes',
  }),
  dailyVocabTarget: z.number().int().refine((v) => [10, 20, 30, 50].includes(v), {
    message: 'Daily vocabulary target must be 10, 20, 30, or 50 words',
  }),
  accentPreference: accentPreferenceSchema.default('en-IN'),
  explanationLanguage: explanationLanguageSchema.default('ta-en'),
  preferredTopics: z.array(z.string().trim().min(1).max(40)).min(1).max(15),
  skipPlacementTest: z.boolean().default(false),
  timezone: z.string().trim().default('Asia/Kolkata'),
});

export const placementTestSubmitSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOption: z.string().min(1),
      }),
    )
    .min(1)
    .max(50),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const vocabularySearchSchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  level: cefrLevelSchema.optional(),
  category: z.string().trim().max(60).optional(),
  partOfSpeech: z.string().trim().max(30).optional(),
});

export const vocabularyReviewSchema = z.object({
  vocabularyId: z.string().min(1),
  rating: reviewRatingSchema,
  mode: z.string().trim().max(40).default('flashcard'),
  responseTimeMs: z.number().int().min(0).max(600000).optional(),
  isCorrect: z.boolean().optional(),
  clientEventId: z.string().trim().max(100).optional(),
});

export const vocabularyBookmarkSchema = z.object({
  vocabularyId: z.string().min(1),
  bookmarked: z.boolean(),
});

export const createVocabularySchema = z.object({
  word: z.string().trim().min(1).max(80),
  lemma: z.string().trim().min(1).max(80),
  partOfSpeech: z.string().trim().min(1).max(30),
  level: cefrLevelSchema,
  tamilMeaning: z.string().trim().min(1).max(200),
  englishDefinition: z.string().trim().min(1).max(500),
  ipa: z.string().trim().max(100).optional(),
  tamilPronunciation: z.string().trim().max(120).optional(),
  syllables: z.string().trim().max(100).optional(),
  stress: z.string().trim().max(100).optional(),
  synonyms: z.array(z.string().trim().min(1).max(60)).default([]),
  antonyms: z.array(z.string().trim().min(1).max(60)).default([]),
  collocations: z.array(z.string().trim().min(1).max(100)).default([]),
  wordForms: z.record(z.string()).default({}),
  usageNotes: z.string().trim().max(500).optional(),
  commonMistakes: z.string().trim().max(500).optional(),
  categorySlug: z.string().trim().min(1).max(60),
  difficulty: z.number().int().min(1).max(5).default(1),
  examples: z
    .array(
      z.object({
        english: z.string().trim().min(1).max(300),
        tamil: z.string().trim().min(1).max(400),
        context: z.string().trim().max(60).optional(),
      }),
    )
    .min(1),
  sourceName: z.string().trim().max(100).optional(),
  sourceLicense: z.string().trim().max(100).optional(),
  status: contentStatusSchema.default('APPROVED'),
});

export const submitQuizSchema = z.object({
  attemptId: z.string().min(1).optional(),
  answers: z.array(
    z.object({
      questionId: z.string().min(1),
      answer: z.string().max(1000),
      timeTakenMs: z.number().int().min(0).max(600000).optional(),
    }),
  ),
  durationSeconds: z.number().int().min(0).max(7200).optional(),
});

export const speakingAttemptSchema = z.object({
  exerciseId: z.string().min(1),
  spokenTranscript: z.string().trim().max(1000),
  recordingDurationMs: z.number().int().min(0).max(300000).default(0),
});

export const listeningAttemptSchema = z.object({
  exerciseId: z.string().min(1),
  userAnswer: z.string().trim().max(1000),
  playbackSpeed: z.number().min(0.5).max(1.5).default(1),
  usedTranscript: z.boolean().default(false),
});

export const conversationMessageSchema = z.object({
  sessionId: z.string().min(1),
  content: z.string().trim().min(1).max(1500),
});

export const aiTutorMistakeSchema = z.object({
  incorrect: z.string(),
  correct: z.string(),
  type: z.enum(['grammar', 'vocabulary', 'spelling', 'punctuation', 'word-order', 'style']),
  explanation: z.string(),
  tamilExplanation: z.string(),
});

export const aiTutorNewVocabSchema = z.object({
  word: z.string(),
  tamilMeaning: z.string(),
  example: z.string(),
  partOfSpeech: z.string().optional(),
});

export const aiTutorStructuredResponseSchema = z.object({
  originalSentence: z.string(),
  correctedSentence: z.string(),
  isGrammaticallyCorrect: z.boolean(),
  tamilMeaning: z.string(),
  simpleExplanation: z.string(),
  tamilExplanation: z.string(),
  mistakes: z.array(aiTutorMistakeSchema).default([]),
  alternativeSentences: z.array(z.string()).default([]),
  newVocabulary: z.array(aiTutorNewVocabSchema).default([]),
  followUpQuestion: z.string(),
});

export const aiTutorChatRequestSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().trim().min(1, 'Please enter a message').max(1500),
  mode: z
    .enum(['tutor', 'grammar-fix', 'translate', 'interview', 'conversation', 'professional'])
    .default('tutor'),
  targetLevel: cefrLevelSchema.optional(),
});

export const saveWordSchema = z.object({
  vocabularyId: z.string().optional(),
  word: z.string().trim().min(1).max(80),
  tamilMeaning: z.string().trim().min(1).max(200),
  englishDefinition: z.string().trim().max(500).optional(),
  exampleSentence: z.string().trim().max(400).optional(),
  notes: z.string().trim().max(500).optional(),
  collectionId: z.string().optional(),
});

export const createWordCollectionSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(200).optional(),
});

export const contentReviewDecisionSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reviewNotes: z.string().trim().max(500).optional(),
});

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  API_PORT: z.coerce.number().int().default(4000),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECRET: z.string().min(16).optional(),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  THROTTLE_TTL_MS: z.coerce.number().int().default(60000),
  THROTTLE_LIMIT: z.coerce.number().int().default(120),
  AI_PROVIDER: z.enum(['fallback', 'ollama', 'openai-compatible']).default('fallback'),
  OLLAMA_BASE_URL: z.string().default('http://localhost:11434'),
  OLLAMA_MODEL: z.string().optional(),
  AI_CLOUD_BASE_URL: z.string().optional(),
  AI_CLOUD_API_KEY: z.string().optional(),
  AI_CLOUD_MODEL: z.string().optional(),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().default(60000),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().default(1024),
  WHISPER_API_URL: z.string().optional(),
  MAX_AUDIO_UPLOAD_BYTES: z.coerce.number().int().default(5242880),
});

export type EnvConfig = z.infer<typeof envSchema>;
