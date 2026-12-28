import { Body, Controller, Get, Module, NotFoundException, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { evaluateSentenceAnswer } from '@negu/learning-engine';
import { listeningAttemptSchema } from '@negu/validation';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { GamificationService } from '../gamification/gamification.module';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Listening')
@ApiBearerAuth()
@Controller('listening')
export class ListeningController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  @Get('exercises')
  listExercises(@Query('difficulty') difficulty?: string) {
    return this.prisma.listeningExercise.findMany({
      where: { status: 'APPROVED', ...(difficulty ? { difficulty } : {}) },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Post('attempts')
  async submitAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(listeningAttemptSchema))
    body: { exerciseId: string; userAnswer: string; playbackSpeed: number; usedTranscript: boolean },
  ) {
    const exercise = await this.prisma.listeningExercise.findUnique({ where: { id: body.exerciseId } });
    if (!exercise) throw new NotFoundException('Listening exercise not found');

    const evalRes = evaluateSentenceAnswer(body.userAnswer, exercise.acceptedAnswers);
    const attempt = await this.prisma.listeningAttempt.create({
      data: {
        userId: user.id,
        exerciseId: exercise.id,
        userAnswer: body.userAnswer,
        isCorrect: evalRes.isCorrect,
        playbackSpeed: body.playbackSpeed,
        usedTranscript: body.usedTranscript,
      },
    });

    const xp = await this.gamification.recordEvent({
      userId: user.id,
      eventType: 'LISTENING_EXERCISE',
      points: evalRes.isCorrect ? 10 : 5,
      referenceId: exercise.id,
      activityMinutes: 2,
      dailyTaskType: 'LISTENING',
      uniquePerDay: true,
    });

    return {
      attempt,
      isCorrect: evalRes.isCorrect,
      acceptedAnswers: exercise.acceptedAnswers,
      audioScript: exercise.audioScript,
      tamilTranslation: exercise.tamilTranslation,
      explanationTamil: exercise.explanationTamil,
      xp,
    };
  }

  @Get('attempts')
  listAttempts(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.listeningAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { exercise: { select: { title: true, level: true, difficulty: true } } },
    });
  }
}

@Module({ controllers: [ListeningController] })
export class ListeningModule {}
