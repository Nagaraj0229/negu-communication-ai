import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createInitialSrState, scheduleNextReview, type SpacedRepetitionState } from '@negu/learning-engine';
import {
  vocabularyBookmarkSchema,
  vocabularyReviewSchema,
  vocabularySearchSchema,
} from '@negu/validation';
import type { CefrLevel, ReviewRating, VocabularyStatus } from '@negu/shared-types';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { GamificationService } from '../gamification/gamification.module';
import { PrismaService } from '../prisma/prisma.module';

function mapVocab(
  v: {
    id: string;
    word: string;
    lemma: string;
    partOfSpeech: string;
    level: string;
    tamilMeaning: string;
    englishDefinition: string;
    ipa: string | null;
    tamilPronunciation: string | null;
    syllables: string | null;
    stress: string | null;
    synonyms: string[];
    antonyms: string[];
    collocations: string[];
    wordForms: unknown;
    usageNotes: string | null;
    commonMistakes: string | null;
    difficulty: number;
    category: { slug: string; name: string };
    examples: Array<{ id: string; english: string; tamil: string; context: string | null }>;
    source?: { name: string; license: string } | null;
    userVocabulary?: Array<{ isBookmarked: boolean; status: string; nextReviewAt: Date }>;
  },
) {
  const uv = v.userVocabulary?.[0];
  return {
    id: v.id,
    word: v.word,
    lemma: v.lemma,
    partOfSpeech: v.partOfSpeech,
    level: v.level as CefrLevel,
    tamilMeaning: v.tamilMeaning,
    englishDefinition: v.englishDefinition,
    ipa: v.ipa,
    tamilPronunciation: v.tamilPronunciation,
    syllables: v.syllables,
    stress: v.stress,
    synonyms: v.synonyms,
    antonyms: v.antonyms,
    collocations: v.collocations,
    wordForms: (v.wordForms ?? {}) as Record<string, string>,
    usageNotes: v.usageNotes,
    commonMistakes: v.commonMistakes,
    categorySlug: v.category.slug,
    categoryName: v.category.name,
    difficulty: v.difficulty,
    examples: v.examples.map((e) => ({ id: e.id, english: e.english, tamil: e.tamil, context: e.context ?? undefined })),
    isBookmarked: uv?.isBookmarked ?? false,
    userStatus: (uv?.status ?? 'NEW') as VocabularyStatus,
    nextReviewAt: uv?.nextReviewAt?.toISOString() ?? null,
    sourceName: v.source?.name,
    sourceLicense: v.source?.license,
  };
}

@Injectable()
export class VocabularyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  async list(
    userId: string,
    query: { page: number; pageSize: number; q?: string; level?: CefrLevel; category?: string; partOfSpeech?: string },
  ) {
    const where: Record<string, unknown> = { status: 'APPROVED' };
    if (query.level) where.level = query.level;
    if (query.partOfSpeech) where.partOfSpeech = query.partOfSpeech;
    if (query.category) where.category = { slug: query.category };
    if (query.q) {
      where.OR = [
        { word: { contains: query.q, mode: 'insensitive' } },
        { lemma: { contains: query.q, mode: 'insensitive' } },
        { tamilMeaning: { contains: query.q, mode: 'insensitive' } },
        { englishDefinition: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await Promise.all([
      this.prisma.vocabulary.findMany({
        where,
        skip,
        take: query.pageSize,
        orderBy: [{ difficulty: 'asc' }, { word: 'asc' }],
        include: {
          category: { select: { slug: true, name: true } },
          examples: true,
          source: { select: { name: true, license: true } },
          userVocabulary: { where: { userId }, select: { isBookmarked: true, status: true, nextReviewAt: true } },
        },
      }),
      this.prisma.vocabulary.count({ where }),
    ]);

    return {
      items: items.map(mapVocab),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  }

  async getDailyWords(userId: string) {
    const pref = await this.prisma.userPreference.findUnique({ where: { userId } });
    const profile = await this.prisma.userProfile.findUnique({ where: { userId } });
    const target = pref?.dailyVocabTarget ?? 20;
    const topics = pref?.preferredTopics ?? [];

    // Exclude already-introduced words so users continuously learn NEW vocabulary
    const studied = await this.prisma.userVocabulary.findMany({
      where: { userId },
      select: { vocabularyId: true },
    });
    const studiedIds = studied.map((s) => s.vocabularyId);

    const newWords = await this.prisma.vocabulary.findMany({
      where: {
        status: 'APPROVED',
        ...(studiedIds.length > 0 ? { id: { notIn: studiedIds } } : {}),
      },
      orderBy: [{ difficulty: 'asc' }, { createdAt: 'asc' }],
      take: target,
      include: {
        category: { select: { slug: true, name: true } },
        examples: true,
        source: { select: { name: true, license: true } },
        userVocabulary: { where: { userId }, select: { isBookmarked: true, status: true, nextReviewAt: true } },
      },
    });

    // Prioritize preferred topics & user level order
    const levelRank: Record<string, number> = {
      ABSOLUTE_BEGINNER: 0,
      A1: 1,
      A2: 2,
      B1: 3,
      B2: 4,
      C1: 5,
    };
    const userRank = levelRank[profile?.currentLevel ?? 'A1'] ?? 1;
    const sorted = newWords.sort((a, b) => {
      const aDiff = Math.abs((levelRank[a.level] ?? 1) - userRank);
      const bDiff = Math.abs((levelRank[b.level] ?? 1) - userRank);
      if (aDiff !== bDiff) return aDiff - bDiff;
      const aPref = topics.includes(a.category.slug) ? 0 : 1;
      const bPref = topics.includes(b.category.slug) ? 0 : 1;
      return aPref - bPref;
    });

    const dueReviews = await this.prisma.userVocabulary.count({
      where: { userId, nextReviewAt: { lte: new Date() } },
    });

    return {
      newWords: sorted.map(mapVocab),
      dueReviewCount: dueReviews,
      dailyTarget: target,
      alreadyStudiedCount: studiedIds.length,
    };
  }

  async submitReview(
    userId: string,
    dto: {
      vocabularyId: string;
      rating: ReviewRating;
      mode: string;
      responseTimeMs?: number;
      isCorrect?: boolean;
      clientEventId?: string;
    },
  ) {
    // Idempotency guard for offline sync retries
    if (dto.clientEventId) {
      const dup = await this.prisma.vocabularyReview.findUnique({
        where: { clientEventId: dto.clientEventId },
      });
      if (dup) {
        return { duplicate: true, review: dup };
      }
    }

    const vocab = await this.prisma.vocabulary.findUnique({ where: { id: dto.vocabularyId } });
    if (!vocab) throw new NotFoundException('Vocabulary word not found');

    const now = new Date();
    const existing = await this.prisma.userVocabulary.findUnique({
      where: { userId_vocabularyId: { userId, vocabularyId: dto.vocabularyId } },
    });

    const isNewWord = !existing;
    const currentState: SpacedRepetitionState = existing
      ? {
          due: existing.nextReviewAt,
          stability: existing.stability,
          difficulty: existing.difficulty,
          elapsedDays: existing.elapsedDays,
          scheduledDays: existing.scheduledDays,
          reps: existing.reviewCount,
          lapses: existing.lapseCount,
          state: existing.fsrsState,
          lastReview: existing.lastReviewedAt,
          status: existing.status as VocabularyStatus,
          masteryLevel: existing.masteryLevel,
          correctCount: existing.correctCount,
          incorrectCount: existing.incorrectCount,
        }
      : createInitialSrState(now);

    const next = scheduleNextReview(currentState, dto.rating, now);
    const isCorrect = dto.isCorrect ?? dto.rating !== 'AGAIN';

    const updated = await this.prisma.userVocabulary.upsert({
      where: { userId_vocabularyId: { userId, vocabularyId: dto.vocabularyId } },
      update: {
        status: next.status,
        masteryLevel: next.masteryLevel,
        lastReviewedAt: now,
        nextReviewAt: next.due,
        reviewCount: next.reps,
        correctCount: next.correctCount,
        incorrectCount: next.incorrectCount,
        lapseCount: next.lapses,
        stability: next.stability,
        difficulty: next.difficulty,
        elapsedDays: next.elapsedDays,
        scheduledDays: next.scheduledDays,
        fsrsState: next.state,
      },
      create: {
        userId,
        vocabularyId: dto.vocabularyId,
        status: next.status,
        masteryLevel: next.masteryLevel,
        firstLearnedAt: now,
        lastReviewedAt: now,
        nextReviewAt: next.due,
        reviewCount: next.reps,
        correctCount: next.correctCount,
        incorrectCount: next.incorrectCount,
        lapseCount: next.lapses,
        stability: next.stability,
        difficulty: next.difficulty,
        elapsedDays: next.elapsedDays,
        scheduledDays: next.scheduledDays,
        fsrsState: next.state,
      },
    });

    const review = await this.prisma.vocabularyReview.create({
      data: {
        userId,
        vocabularyId: dto.vocabularyId,
        rating: dto.rating,
        mode: dto.mode,
        isCorrect,
        responseTimeMs: dto.responseTimeMs ?? null,
        scheduledDays: next.scheduledDays,
        clientEventId: dto.clientEventId ?? null,
      },
    });

    const xp = await this.gamification.recordEvent({
      userId,
      eventType: isNewWord ? 'NEW_WORD' : 'WORD_REVIEW',
      points: isNewWord ? 5 : 3,
      referenceId: dto.vocabularyId,
      activityMinutes: 1,
      dailyTaskType: isNewWord ? 'VOCABULARY' : 'REVISION',
      uniquePerDay: true,
    });

    return {
      userVocabulary: updated,
      review,
      nextReviewAt: next.due.toISOString(),
      scheduledDays: next.scheduledDays,
      status: next.status,
      masteryLevel: next.masteryLevel,
      xp,
    };
  }

  async toggleBookmark(userId: string, vocabularyId: string, bookmarked: boolean) {
    const vocab = await this.prisma.vocabulary.findUnique({ where: { id: vocabularyId } });
    if (!vocab) throw new NotFoundException('Vocabulary word not found');

    const uv = await this.prisma.userVocabulary.upsert({
      where: { userId_vocabularyId: { userId, vocabularyId } },
      update: { isBookmarked: bookmarked },
      create: { userId, vocabularyId, isBookmarked: bookmarked, status: 'NEW' },
    });

    if (bookmarked) {
      await this.prisma.savedWord.upsert({
        where: { userId_word: { userId, word: vocab.word } },
        update: { vocabularyId },
        create: {
          userId,
          vocabularyId,
          word: vocab.word,
          tamilMeaning: vocab.tamilMeaning,
          englishDefinition: vocab.englishDefinition,
        },
      });
    }

    return { vocabularyId, isBookmarked: uv.isBookmarked };
  }
}

@ApiTags('Vocabulary')
@ApiBearerAuth()
@Controller('vocabulary')
export class VocabularyController {
  constructor(
    private readonly vocabService: VocabularyService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('categories')
  listCategories() {
    return this.prisma.vocabularyCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { words: true } } },
    });
  }

  @Get('daily')
  getDaily(@CurrentUser() user: AuthenticatedUser) {
    return this.vocabService.getDailyWords(user.id);
  }

  @Get('search')
  search(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(vocabularySearchSchema))
    query: { page: number; pageSize: number; q?: string; level?: CefrLevel; category?: string; partOfSpeech?: string },
  ) {
    return this.vocabService.list(user.id, query);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(vocabularySearchSchema))
    query: { page: number; pageSize: number; q?: string; level?: CefrLevel; category?: string; partOfSpeech?: string },
  ) {
    return this.vocabService.list(user.id, query);
  }

  @Get(':id')
  async getOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const v = await this.prisma.vocabulary.findUnique({
      where: { id },
      include: {
        category: { select: { slug: true, name: true } },
        examples: true,
        source: { select: { name: true, license: true } },
        userVocabulary: { where: { userId: user.id }, select: { isBookmarked: true, status: true, nextReviewAt: true } },
      },
    });
    if (!v) throw new NotFoundException('Word not found');
    return mapVocab(v);
  }

  @Post('review')
  review(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(vocabularyReviewSchema))
    body: {
      vocabularyId: string;
      rating: ReviewRating;
      mode: string;
      responseTimeMs?: number;
      isCorrect?: boolean;
      clientEventId?: string;
    },
  ) {
    return this.vocabService.submitReview(user.id, body);
  }

  @Post('bookmark')
  bookmark(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(vocabularyBookmarkSchema))
    body: { vocabularyId: string; bookmarked: boolean },
  ) {
    return this.vocabService.toggleBookmark(user.id, body.vocabularyId, body.bookmarked);
  }
}

@Module({
  controllers: [VocabularyController],
  providers: [VocabularyService],
  exports: [VocabularyService],
})
export class VocabularyModule {}
