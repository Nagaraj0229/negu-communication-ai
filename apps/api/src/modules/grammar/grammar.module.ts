import { Body, Controller, Get, Module, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { evaluateSentenceAnswer } from '@negu/learning-engine';
import type { CefrLevel } from '@negu/database';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { GamificationService } from '../gamification/gamification.module';
import { PrismaService } from '../prisma/prisma.module';

const checkExerciseSchema = z.object({
  exerciseId: z.string().min(1),
  answer: z.string().trim().max(500),
});

@ApiTags('Grammar')
@ApiBearerAuth()
@Controller('grammar')
export class GrammarController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  @Get()
  listTopics(@Query('level') level?: CefrLevel) {
    return this.prisma.grammarTopic.findMany({
      where: {
        status: 'APPROVED',
        ...(level ? { level } : {}),
      },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { exercises: true } } },
    });
  }

  @Get(':id')
  async getTopic(@Param('id') id: string) {
    const topic = await this.prisma.grammarTopic.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: { exercises: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!topic) throw new NotFoundException('Grammar topic not found');
    return topic;
  }

  @Get(':id/exercises')
  async getExercises(@Param('id') id: string) {
    const topic = await this.prisma.grammarTopic.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: { exercises: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!topic) throw new NotFoundException('Grammar topic not found');
    return topic.exercises;
  }

  @Post(':id/check')
  async checkExercise(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(checkExerciseSchema)) body: { exerciseId: string; answer: string },
  ) {
    const exercise = await this.prisma.grammarExercise.findFirst({
      where: { id: body.exerciseId, topic: { OR: [{ id }, { slug: id }] } },
    });
    if (!exercise) throw new NotFoundException('Exercise not found');

    const result = evaluateSentenceAnswer(body.answer, exercise.acceptedAnswers);
    let xp = null;
    if (result.isCorrect) {
      xp = await this.gamification.recordEvent({
        userId: user.id,
        eventType: 'GRAMMAR_EXERCISE',
        points: 10,
        referenceId: exercise.id,
        activityMinutes: 3,
        dailyTaskType: 'GRAMMAR',
      });
    }

    return {
      isCorrect: result.isCorrect,
      similarity: result.similarity,
      expectedAnswers: exercise.acceptedAnswers,
      tamilExplanation: exercise.tamilExplanation,
      xp,
    };
  }
}

@Module({ controllers: [GrammarController] })
export class GrammarModule {}
