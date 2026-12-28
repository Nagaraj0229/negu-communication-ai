import {
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { CefrLevel } from '@negu/database';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { GamificationService } from '../gamification/gamification.module';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Curriculum & Lessons')
@ApiBearerAuth()
@Controller()
export class CurriculumController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  @Get('curriculum/levels')
  async listLevels(@CurrentUser() user: AuthenticatedUser) {
    const levels = await this.prisma.learningLevel.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        lessons: {
          where: { status: 'APPROVED' },
          orderBy: { sortOrder: 'asc' },
          include: {
            progress: { where: { userId: user.id } },
          },
        },
      },
    });
    return levels.map((lvl) => ({
      id: lvl.id,
      code: lvl.code,
      title: lvl.title,
      titleTamil: lvl.titleTamil,
      description: lvl.description,
      vocabMilestone: lvl.vocabMilestone,
      totalLessons: lvl.lessons.length,
      completedLessons: lvl.lessons.filter((l) => l.progress[0]?.completed).length,
      lessons: lvl.lessons.map((l) => ({
        id: l.id,
        slug: l.slug,
        title: l.title,
        titleTamil: l.titleTamil,
        summary: l.summary,
        summaryTamil: l.summaryTamil,
        estimatedMinutes: l.estimatedMinutes,
        xpReward: l.xpReward,
        completed: l.progress[0]?.completed ?? false,
      })),
    }));
  }

  @Get('lessons')
  async listLessons(@CurrentUser() user: AuthenticatedUser, @Query('level') level?: CefrLevel) {
    const lessons = await this.prisma.lesson.findMany({
      where: {
        status: 'APPROVED',
        ...(level ? { level: { code: level } } : {}),
      },
      orderBy: { sortOrder: 'asc' },
      include: {
        level: true,
        progress: { where: { userId: user.id } },
      },
    });
    return lessons.map((l) => ({
      id: l.id,
      slug: l.slug,
      level: l.level.code,
      title: l.title,
      titleTamil: l.titleTamil,
      summary: l.summary,
      summaryTamil: l.summaryTamil,
      estimatedMinutes: l.estimatedMinutes,
      xpReward: l.xpReward,
      completed: l.progress[0]?.completed ?? false,
      score: l.progress[0]?.score ?? null,
    }));
  }

  @Get('lessons/:id')
  async getLesson(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const lesson = await this.prisma.lesson.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        level: true,
        contents: { orderBy: { sortOrder: 'asc' } },
        progress: { where: { userId: user.id } },
      },
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    return {
      ...lesson,
      completed: lesson.progress[0]?.completed ?? false,
    };
  }

  @Post('lessons/:id/complete')
  async completeLesson(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { score?: number; timeSpentS?: number },
  ) {
    const lesson = await this.prisma.lesson.findFirst({ where: { OR: [{ id }, { slug: id }] } });
    if (!lesson) throw new NotFoundException('Lesson not found');

    const progress = await this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
      update: {
        completed: true,
        score: body?.score ?? 100,
        timeSpentS: body?.timeSpentS ?? lesson.estimatedMinutes * 60,
        completedAt: new Date(),
      },
      create: {
        userId: user.id,
        lessonId: lesson.id,
        completed: true,
        score: body?.score ?? 100,
        timeSpentS: body?.timeSpentS ?? lesson.estimatedMinutes * 60,
        completedAt: new Date(),
      },
    });

    const xp = await this.gamification.recordEvent({
      userId: user.id,
      eventType: 'LESSON_COMPLETE',
      points: lesson.xpReward,
      referenceId: lesson.id,
      activityMinutes: lesson.estimatedMinutes,
      dailyTaskType: 'GRAMMAR',
    });

    return { progress, xp };
  }
}

@Module({ controllers: [CurriculumController] })
export class CurriculumModule {}
