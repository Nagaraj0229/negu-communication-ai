import { Body, Controller, Get, Module, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { evaluateSentenceAnswer } from '@negu/learning-engine';
import { submitQuizSchema } from '@negu/validation';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { GamificationService } from '../gamification/gamification.module';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Quizzes')
@ApiBearerAuth()
@Controller('quizzes')
export class QuizzesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  @Get()
  listQuizzes(@Query('category') category?: string) {
    return this.prisma.quiz.findMany({
      where: { status: 'APPROVED', ...(category ? { category } : {}) },
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { questions: true } } },
    });
  }

  @Get(':id')
  async getQuiz(@Param('id') id: string) {
    const quiz = await this.prisma.quiz.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: {
            options: { orderBy: { sortOrder: 'asc' }, select: { id: true, label: true, value: true } },
          },
        },
      },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  @Post(':id/attempt')
  async startAttempt(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const quiz = await this.prisma.quiz.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: { _count: { select: { questions: true } } },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return this.prisma.quizAttempt.create({
      data: {
        userId: user.id,
        quizId: quiz.id,
        totalQuestions: quiz._count.questions,
      },
    });
  }

  @Post(':id/submit')
  async submitQuiz(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(submitQuizSchema))
    body: {
      attemptId?: string;
      answers: Array<{ questionId: string; answer: string; timeTakenMs?: number }>;
      durationSeconds?: number;
    },
  ) {
    const quiz = await this.prisma.quiz.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: { questions: { include: { options: true }, orderBy: { sortOrder: 'asc' } } },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');

    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;
    const weakTopicSet = new Set<string>();
    const results: Array<{
      questionId: string;
      prompt: string;
      userAnswer: string;
      isCorrect: boolean;
      acceptedAnswers: string[];
      explanation: string;
      tamilExplanation: string;
    }> = [];

    const attempt = body.attemptId
      ? await this.prisma.quizAttempt.findFirst({ where: { id: body.attemptId, userId: user.id } })
      : null;

    const activeAttempt =
      attempt ??
      (await this.prisma.quizAttempt.create({
        data: { userId: user.id, quizId: quiz.id, totalQuestions: quiz.questions.length },
      }));

    for (const q of quiz.questions) {
      const submitted = body.answers.find((a) => a.questionId === q.id);
      const userAnswer = submitted?.answer?.trim() ?? '';

      if (!userAnswer) {
        skippedCount++;
        weakTopicSet.add(q.topicTag);
        results.push({
          questionId: q.id,
          prompt: q.prompt,
          userAnswer: '',
          isCorrect: false,
          acceptedAnswers: q.acceptedAnswers,
          explanation: q.explanation,
          tamilExplanation: q.tamilExplanation,
        });
        continue;
      }

      const rightOptions = q.options.filter((o) => o.isCorrect).map((o) => o.value);
      const accepted = rightOptions.length > 0 ? [...rightOptions, ...q.acceptedAnswers] : q.acceptedAnswers;
      const evalRes = evaluateSentenceAnswer(userAnswer, accepted);

      if (evalRes.isCorrect) correctCount++;
      else {
        incorrectCount++;
        weakTopicSet.add(q.topicTag);
      }

      await this.prisma.quizAnswer.upsert({
        where: { attemptId_questionId: { attemptId: activeAttempt.id, questionId: q.id } },
        update: { userAnswer, isCorrect: evalRes.isCorrect, timeTakenMs: submitted?.timeTakenMs ?? 0 },
        create: {
          attemptId: activeAttempt.id,
          questionId: q.id,
          userAnswer,
          isCorrect: evalRes.isCorrect,
          timeTakenMs: submitted?.timeTakenMs ?? 0,
        },
      });

      results.push({
        questionId: q.id,
        prompt: q.prompt,
        userAnswer,
        isCorrect: evalRes.isCorrect,
        acceptedAnswers: q.acceptedAnswers,
        explanation: q.explanation,
        tamilExplanation: q.tamilExplanation,
      });
    }

    const total = quiz.questions.length;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const passed = accuracy >= quiz.passPercent;

    const updatedAttempt = await this.prisma.quizAttempt.update({
      where: { id: activeAttempt.id },
      data: {
        correctCount,
        incorrectCount,
        skippedCount,
        accuracy,
        passed,
        durationSeconds: body.durationSeconds ?? 0,
        weakTopics: Array.from(weakTopicSet),
        submittedAt: new Date(),
      },
    });

    const xp = await this.gamification.recordEvent({
      userId: user.id,
      eventType: 'QUIZ_SUBMIT',
      points: passed ? quiz.xpReward : 10,
      referenceId: quiz.id,
      activityMinutes: 5,
      dailyTaskType: 'QUIZ',
      uniquePerDay: true,
    });

    return {
      attempt: updatedAttempt,
      results,
      xp,
    };
  }
}

@Module({ controllers: [QuizzesController] })
export class QuizzesModule {}
