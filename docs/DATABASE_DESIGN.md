# Database Design — Negu English

PostgreSQL 16 normalized relational schema managed by Prisma (`packages/database/prisma/schema.prisma`).

```mermaid
erDiagram
  User ||--o| UserProfile : has
  User ||--o| UserPreference : has
  User ||--o{ UserSession : opens
  UserSession ||--o{ RefreshToken : rotates
  User ||--o{ UserVocabulary : tracks
  Vocabulary ||--o{ UserVocabulary : studied_by
  Vocabulary ||--o{ VocabularyExample : illustrated_by
  VocabularyCategory ||--o{ Vocabulary : groups
  VocabularySource ||--o{ Vocabulary : attributes
  User ||--o{ QuizAttempt : submits
  Quiz ||--o{ Question : contains
  Question ||--o{ QuestionOption : offers
  User ||--o{ DailyLearningPlan : follows
  DailyLearningPlan ||--o{ DailyLearningTask : breaks_into
  User ||--o{ AiTutorSession : chats
  AiTutorSession ||--o{ AiTutorMessage : stores
  User ||--o{ XpEvent : earns
  User ||--o| UserStreak : maintains
```

## Key Integrity Controls
- `XpEvent.idempotencyKey` unique constraint prevents duplicate XP awards.
- `VocabularyReview.clientEventId` unique constraint protects offline sync retries.
- `UserVocabulary` unique `(userId, vocabularyId)` prevents duplicate tracking entries.
- `Vocabulary` unique `(lemma, partOfSpeech)` prevents duplicate dictionary entries.
- Cascading deletes on user-owned records ensure clean permanent account deletion.
- All timestamps stored in UTC; daily plan and streak boundaries computed in `UserProfile.timezone`.
