import { Body, Controller, Get, Module, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { vocabularyReviewSchema } from '@negu/validation';
import type { ReviewRating } from '@negu/shared-types';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.module';
import { VocabularyModule, VocabularyService } from '../vocabulary/vocabulary.module';

@ApiTags('Revision')
@ApiBearerAuth()
@Controller('revision')
export class RevisionController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly vocabService: VocabularyService,
  ) {}

  @Get('due')
  async getDue(@CurrentUser() user: AuthenticatedUser) {
    const now = new Date();
    const dueItems = await this.prisma.userVocabulary.findMany({
      where: {
        userId: user.id,
        nextReviewAt: { lte: now },
      },
      orderBy: [{ status: 'desc' }, { nextReviewAt: 'asc' }],
      take: 30,
      include: {
        vocabulary: {
          include: {
            category: { select: { slug: true, name: true } },
            examples: true,
          },
        },
      },
    });

    const overdueCount = dueItems.filter(
      (i) => now.getTime() - i.nextReviewAt.getTime() > 24 * 60 * 60 * 1000,
    ).length;

    return {
      dueCount: dueItems.length,
      overdueCount,
      items: dueItems.map((uv) => ({
        userVocabularyId: uv.id,
        status: uv.status,
        masteryLevel: uv.masteryLevel,
        reviewCount: uv.reviewCount,
        correctCount: uv.correctCount,
        incorrectCount: uv.incorrectCount,
        nextReviewAt: uv.nextReviewAt.toISOString(),
        word: {
          id: uv.vocabulary.id,
          word: uv.vocabulary.word,
          lemma: uv.vocabulary.lemma,
          partOfSpeech: uv.vocabulary.partOfSpeech,
          level: uv.vocabulary.level,
          tamilMeaning: uv.vocabulary.tamilMeaning,
          englishDefinition: uv.vocabulary.englishDefinition,
          ipa: uv.vocabulary.ipa,
          tamilPronunciation: uv.vocabulary.tamilPronunciation,
          categorySlug: uv.vocabulary.category.slug,
          categoryName: uv.vocabulary.category.name,
          examples: uv.vocabulary.examples,
        },
      })),
    };
  }

  @Post('submit')
  submit(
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
}

@Module({
  imports: [VocabularyModule],
  controllers: [RevisionController],
})
export class RevisionModule {}
