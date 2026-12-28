import {
  Body,
  Controller,
  Delete,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { contentReviewDecisionSchema, createVocabularySchema } from '@negu/validation';
import type { CefrLevel, ContentStatus } from '@negu/database';
import { CurrentUser, Roles, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Admin')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  async overview() {
    const [users, vocabTotal, vocabPending, lessons, grammarTopics, quizzes, scenarios, reviewsPending] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.vocabulary.count({ where: { status: 'APPROVED' } }),
        this.prisma.vocabulary.count({ where: { status: 'PENDING_REVIEW' } }),
        this.prisma.lesson.count(),
        this.prisma.grammarTopic.count(),
        this.prisma.quiz.count(),
        this.prisma.conversationScenario.count(),
        this.prisma.contentReview.count({ where: { status: 'PENDING_REVIEW' } }),
      ]);
    return {
      users,
      vocabulary: { approved: vocabTotal, pendingReview: vocabPending },
      lessons,
      grammarTopics,
      quizzes,
      scenarios,
      reviewsPending,
    };
  }

  @Get('vocabulary')
  listVocabulary() {
    return this.prisma.vocabulary.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { category: { select: { name: true, slug: true } }, source: { select: { name: true, license: true } } },
    });
  }

  @Post('vocabulary')
  async createVocabulary(
    @CurrentUser() admin: AuthenticatedUser,
    @Body(new ZodValidationPipe(createVocabularySchema))
    body: {
      word: string;
      lemma: string;
      partOfSpeech: string;
      level: CefrLevel;
      tamilMeaning: string;
      englishDefinition: string;
      ipa?: string;
      tamilPronunciation?: string;
      syllables?: string;
      stress?: string;
      synonyms: string[];
      antonyms: string[];
      collocations: string[];
      wordForms: Record<string, string>;
      usageNotes?: string;
      commonMistakes?: string;
      categorySlug: string;
      difficulty: number;
      examples: Array<{ english: string; tamil: string; context?: string }>;
      sourceName?: string;
      sourceLicense?: string;
      status: ContentStatus;
    },
  ) {
    const category = await this.prisma.vocabularyCategory.findUnique({
      where: { slug: body.categorySlug },
    });
    if (!category) throw new NotFoundException(`Category '${body.categorySlug}' not found`);

    const source = await this.prisma.vocabularySource.upsert({
      where: { name: body.sourceName ?? 'Admin Manual Entry' },
      update: {},
      create: {
        name: body.sourceName ?? 'Admin Manual Entry',
        license: body.sourceLicense ?? 'Original Curated Educational Content',
      },
    });

    const created = await this.prisma.vocabulary.create({
      data: {
        word: body.word,
        lemma: body.lemma.toLowerCase(),
        partOfSpeech: body.partOfSpeech.toLowerCase(),
        level: body.level,
        tamilMeaning: body.tamilMeaning,
        englishDefinition: body.englishDefinition,
        ipa: body.ipa ?? null,
        tamilPronunciation: body.tamilPronunciation ?? null,
        syllables: body.syllables ?? null,
        stress: body.stress ?? null,
        synonyms: body.synonyms,
        antonyms: body.antonyms,
        collocations: body.collocations,
        wordForms: body.wordForms,
        usageNotes: body.usageNotes ?? null,
        commonMistakes: body.commonMistakes ?? null,
        difficulty: body.difficulty,
        categoryId: category.id,
        sourceId: source.id,
        status: body.status,
        examples: {
          create: body.examples.map((ex) => ({
            english: ex.english,
            tamil: ex.tamil,
            context: ex.context ?? null,
          })),
        },
      },
      include: { examples: true, category: true },
    });

    await this.prisma.auditLog.create({
      data: { userId: admin.id, action: 'ADMIN_VOCAB_CREATED', entityType: 'vocabulary', entityId: created.id },
    });

    return created;
  }

  @Delete('vocabulary/:id')
  async deleteVocabulary(@CurrentUser() admin: AuthenticatedUser, @Param('id') id: string) {
    await this.prisma.vocabulary.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: { userId: admin.id, action: 'ADMIN_VOCAB_DELETED', entityType: 'vocabulary', entityId: id },
    });
    return { deleted: true };
  }

  @Get('curriculum')
  async listCurriculum() {
    const [levels, lessons, grammar] = await Promise.all([
      this.prisma.learningLevel.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.lesson.findMany({ orderBy: { sortOrder: 'asc' }, include: { level: true } }),
      this.prisma.grammarTopic.findMany({ orderBy: { sortOrder: 'asc' } }),
    ]);
    return { levels, lessons, grammar };
  }

  @Get('content-review')
  listReviews() {
    return this.prisma.contentReview.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  @Patch('content-review/:id')
  async decideReview(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(contentReviewDecisionSchema))
    body: { decision: 'APPROVED' | 'REJECTED'; reviewNotes?: string },
  ) {
    const review = await this.prisma.contentReview.update({
      where: { id },
      data: {
        status: body.decision,
        reviewedById: admin.id,
        reviewNotes: body.reviewNotes ?? null,
        reviewedAt: new Date(),
      },
    });
    if (review.entityType === 'vocabulary') {
      await this.prisma.vocabulary.updateMany({
        where: { id: review.entityId },
        data: { status: body.decision },
      });
    }
    return review;
  }
}

@Module({ controllers: [AdminController] })
export class AdminModule {}
