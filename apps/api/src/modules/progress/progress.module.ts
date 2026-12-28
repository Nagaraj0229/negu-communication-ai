import { Controller, Get, Module, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Progress & Achievements')
@ApiBearerAuth()
@Controller()
export class ProgressController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('progress')
  async getProgress(@CurrentUser() user: AuthenticatedUser) {
    const [progress, streak, recentXp, quizHistory, vocabBreakdown] = await Promise.all([
      this.prisma.userProgress.findUnique({ where: { userId: user.id } }),
      this.prisma.userStreak.findUnique({ where: { userId: user.id } }),
      this.prisma.xpEvent.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
      this.prisma.quizAttempt.findMany({
        where: { userId: user.id, submittedAt: { not: null } },
        orderBy: { submittedAt: 'desc' },
        take: 15,
        include: { quiz: { select: { title: true, level: true } } },
      }),
      this.prisma.userVocabulary.groupBy({
        by: ['status'],
        where: { userId: user.id },
        _count: { status: true },
      }),
    ]);
    return { progress, streak, recentXp, quizHistory, vocabBreakdown };
  }

  @Get('achievements')
  async getAchievements(@CurrentUser() user: AuthenticatedUser) {
    const [all, earned] = await Promise.all([
      this.prisma.achievement.findMany({ orderBy: { xpBonus: 'asc' } }),
      this.prisma.userAchievement.findMany({ where: { userId: user.id } }),
    ]);
    const earnedMap = new Map(earned.map((e) => [e.achievementId, e.earnedAt]));
    return all.map((a) => ({
      ...a,
      earned: earnedMap.has(a.id),
      earnedAt: earnedMap.get(a.id)?.toISOString() ?? null,
    }));
  }

  @Get('streaks')
  async getStreak(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.userStreak.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
  }

  @Get('notifications')
  getNotifications(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
  }

  @Patch('notifications/:id/read')
  async markRead(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    await this.prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { readAt: new Date() },
    });
    return { success: true };
  }
}

@Module({ controllers: [ProgressController] })
export class ProgressModule {}
