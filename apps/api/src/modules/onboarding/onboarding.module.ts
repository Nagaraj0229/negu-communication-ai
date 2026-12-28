import { Body, Controller, Get, Module, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { generateDailyPlanTasks, getLocalDateKey } from '@negu/learning-engine';
import { onboardingSchema, placementTestSubmitSchema } from '@negu/validation';
import type { CefrLevel, LearningGoal } from '@negu/database';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Onboarding')
@ApiBearerAuth()
@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  async completeOnboarding(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(onboardingSchema))
    body: {
      fullName: string;
      nativeLanguage: string;
      currentLevel: CefrLevel;
      primaryGoal: LearningGoal;
      dailyMinutes: number;
      dailyVocabTarget: number;
      accentPreference: string;
      explanationLanguage: string;
      preferredTopics: string[];
      skipPlacementTest: boolean;
      timezone: string;
    },
  ) {
    const profile = await this.prisma.userProfile.upsert({
      where: { userId: user.id },
      update: {
        fullName: body.fullName,
        nativeLanguage: body.nativeLanguage,
        currentLevel: body.currentLevel,
        primaryGoal: body.primaryGoal,
        timezone: body.timezone,
        onboardingCompleted: true,
      },
      create: {
        userId: user.id,
        fullName: body.fullName,
        nativeLanguage: body.nativeLanguage,
        currentLevel: body.currentLevel,
        primaryGoal: body.primaryGoal,
        timezone: body.timezone,
        onboardingCompleted: true,
      },
    });

    const preference = await this.prisma.userPreference.upsert({
      where: { userId: user.id },
      update: {
        dailyMinutes: body.dailyMinutes,
        dailyVocabTarget: body.dailyVocabTarget,
        accentPreference: body.accentPreference,
        explanationLanguage: body.explanationLanguage,
        preferredTopics: body.preferredTopics,
      },
      create: {
        userId: user.id,
        dailyMinutes: body.dailyMinutes,
        dailyVocabTarget: body.dailyVocabTarget,
        accentPreference: body.accentPreference,
        explanationLanguage: body.explanationLanguage,
        preferredTopics: body.preferredTopics,
      },
    });

    // Generate today's initial personalized learning plan
    const dateKey = getLocalDateKey(new Date(), body.timezone);
    const dueCount = await this.prisma.userVocabulary.count({
      where: { userId: user.id, nextReviewAt: { lte: new Date() } },
    });
    const tasks = generateDailyPlanTasks({
      dailyMinutes: body.dailyMinutes,
      dailyVocabTarget: body.dailyVocabTarget,
      dueReviewCount: dueCount,
    });

    const existingPlan = await this.prisma.dailyLearningPlan.findUnique({
      where: { userId_dateKey: { userId: user.id, dateKey } },
    });
    if (!existingPlan) {
      await this.prisma.dailyLearningPlan.create({
        data: {
          userId: user.id,
          dateKey,
          totalMinutes: body.dailyMinutes,
          totalTasks: tasks.length,
          tasks: {
            create: tasks.map((t, idx) => ({
              type: t.type,
              title: t.title,
              titleTamil: t.titleTamil,
              estimatedMinutes: t.estimatedMinutes,
              targetRoute: t.targetRoute,
              targetCount: t.targetCount,
              sortOrder: idx + 1,
            })),
          },
        },
      });
    }

    return { profile, preference, message: 'Personalized learning plan created!' };
  }

  @Get('placement-test')
  async getPlacementTest() {
    const quiz = await this.prisma.quiz.findUnique({
      where: { slug: 'placement-assessment' },
      include: {
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: {
            options: {
              orderBy: { sortOrder: 'asc' },
              select: { id: true, label: true, value: true },
            },
          },
        },
      },
    });
    return quiz;
  }

  @Post('placement-test')
  async submitPlacementTest(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(placementTestSubmitSchema))
    body: { answers: Array<{ questionId: string; selectedOption: string }> },
  ) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { slug: 'placement-assessment' },
      include: { questions: { include: { options: true } } },
    });
    if (!quiz) return { suggestedLevel: 'ABSOLUTE_BEGINNER', score: 0, total: 0 };

    let correct = 0;
    for (const q of quiz.questions) {
      const submitted = body.answers.find((a) => a.questionId === q.id);
      const rightOpt = q.options.find((o) => o.isCorrect);
      if (submitted && rightOpt && submitted.selectedOption === rightOpt.value) {
        correct++;
      }
    }
    const pct = quiz.questions.length > 0 ? (correct / quiz.questions.length) * 100 : 0;
    let suggestedLevel: CefrLevel = 'ABSOLUTE_BEGINNER';
    if (pct >= 90) suggestedLevel = 'B2';
    else if (pct >= 70) suggestedLevel = 'B1';
    else if (pct >= 50) suggestedLevel = 'A2';
    else if (pct >= 30) suggestedLevel = 'A1';

    await this.prisma.userProfile.upsert({
      where: { userId: user.id },
      update: { currentLevel: suggestedLevel },
      create: { userId: user.id, currentLevel: suggestedLevel },
    });

    return {
      score: correct,
      total: quiz.questions.length,
      percentage: Math.round(pct),
      suggestedLevel,
    };
  }
}

@Module({ controllers: [OnboardingController] })
export class OnboardingModule {}
