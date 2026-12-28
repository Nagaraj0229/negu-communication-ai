import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { generateDailyPlanTasks, getLocalDateKey } from '@negu/learning-engine';
import type { CefrLevel, DashboardSummaryDto } from '@negu/shared-types';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { AuthModule, AuthService } from '../auth/auth.module';
import { PrismaService } from '../prisma/prisma.module';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async ensureTodayPlan(userId: string, timezone: string, dailyMinutes: number, dailyVocabTarget: number) {
    const dateKey = getLocalDateKey(new Date(), timezone);
    let plan = await this.prisma.dailyLearningPlan.findUnique({
      where: { userId_dateKey: { userId, dateKey } },
      include: { tasks: { orderBy: { sortOrder: 'asc' } } },
    });

    if (!plan) {
      const dueCount = await this.prisma.userVocabulary.count({
        where: { userId, nextReviewAt: { lte: new Date() } },
      });
      const template = generateDailyPlanTasks({ dailyMinutes, dailyVocabTarget, dueReviewCount: dueCount });
      plan = await this.prisma.dailyLearningPlan.create({
        data: {
          userId,
          dateKey,
          totalMinutes: dailyMinutes,
          totalTasks: template.length,
          tasks: {
            create: template.map((t, idx) => ({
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
        include: { tasks: { orderBy: { sortOrder: 'asc' } } },
      });
    }
    return plan;
  }

  async getSummary(userId: string): Promise<DashboardSummaryDto> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { profile: true, preference: true, progress: true, streak: true },
    });

    const tz = user.profile?.timezone ?? 'Asia/Kolkata';
    const dailyMinutes = user.preference?.dailyMinutes ?? 45;
    const dailyVocabTarget = user.preference?.dailyVocabTarget ?? 20;
    const todayKey = getLocalDateKey(new Date(), tz);

    const plan = await this.ensureTodayPlan(userId, tz, dailyMinutes, dailyVocabTarget);

    const [
      totalApproved,
      introduced,
      learning,
      familiar,
      mastered,
      dueForRevision,
      learnedToday,
      todayXpAgg,
      recentLessonsRaw,
      recentQuizAnswers,
    ] = await Promise.all([
      this.prisma.vocabulary.count({ where: { status: 'APPROVED' } }),
      this.prisma.userVocabulary.count({ where: { userId } }),
      this.prisma.userVocabulary.count({ where: { userId, status: { in: ['LEARNING', 'RELEARNING', 'REVIEWING'] } } }),
      this.prisma.userVocabulary.count({ where: { userId, status: 'FAMILIAR' } }),
      this.prisma.userVocabulary.count({ where: { userId, status: 'MASTERED' } }),
      this.prisma.userVocabulary.count({ where: { userId, nextReviewAt: { lte: new Date() } } }),
      this.prisma.userVocabulary.count({
        where: { userId, firstLearnedAt: { gte: new Date(`${todayKey}T00:00:00Z`) } },
      }),
      this.prisma.xpEvent.aggregate({ where: { userId, dateKey: todayKey }, _sum: { points: true } }),
      this.prisma.lessonProgress.findMany({
        where: { userId, completed: true },
        orderBy: { completedAt: 'desc' },
        take: 4,
        include: { lesson: { include: { level: true } } },
      }),
      this.prisma.quizAnswer.findMany({
        where: { attempt: { userId } },
        include: { question: { select: { topicTag: true } } },
        take: 100,
      }),
    ]);

    // Build last 7 days real activity chart
    const dayKeys: Array<{ date: string; label: string }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dk = getLocalDateKey(d, tz);
      const label = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: tz });
      dayKeys.push({ date: dk, label });
    }

    const [xpRows, activityRows, reviewRows] = await Promise.all([
      this.prisma.xpEvent.groupBy({
        by: ['dateKey'],
        where: { userId, dateKey: { in: dayKeys.map((d) => d.date) } },
        _sum: { points: true },
      }),
      this.prisma.learningActivity.groupBy({
        by: ['dateKey'],
        where: { userId, dateKey: { in: dayKeys.map((d) => d.date) } },
        _sum: { minutes: true },
      }),
      this.prisma.vocabularyReview.findMany({
        where: { userId, reviewedAt: { gte: new Date(Date.now() - 7 * 86400000) } },
        select: { reviewedAt: true },
      }),
    ]);

    const xpMap = new Map(xpRows.map((r) => [r.dateKey, r._sum.points ?? 0]));
    const minMap = new Map(activityRows.map((r) => [r.dateKey, r._sum.minutes ?? 0]));
    const revMap = new Map<string, number>();
    for (const r of reviewRows) {
      const dk = getLocalDateKey(r.reviewedAt, tz);
      revMap.set(dk, (revMap.get(dk) ?? 0) + 1);
    }

    const weeklyActivity = dayKeys.map((d) => ({
      date: d.date,
      label: d.label,
      xp: xpMap.get(d.date) ?? 0,
      minutes: minMap.get(d.date) ?? 0,
      wordsReviewed: revMap.get(d.date) ?? 0,
    }));
    const weeklyEarned = weeklyActivity.reduce((acc, d) => acc + d.xp, 0);

    // Vocabulary growth over last 7 days
    const userWords = await this.prisma.userVocabulary.findMany({
      where: { userId },
      select: { firstLearnedAt: true, status: true },
    });
    const vocabularyGrowth = dayKeys.map((d) => {
      const endOfDay = new Date(`${d.date}T23:59:59Z`).getTime();
      const learnedByDay = userWords.filter((w) => w.firstLearnedAt.getTime() <= endOfDay);
      return {
        date: d.date,
        label: d.label,
        cumulativeWords: learnedByDay.length,
        masteredWords: learnedByDay.filter((w) => w.status === 'MASTERED').length,
      };
    });

    // Weak topics from actual quiz history
    const topicStats = new Map<string, { total: number; correct: number }>();
    for (const ans of recentQuizAnswers) {
      const tag = ans.question.topicTag || 'general';
      const entry = topicStats.get(tag) ?? { total: 0, correct: 0 };
      entry.total++;
      if (ans.isCorrect) entry.correct++;
      topicStats.set(tag, entry);
    }
    const weakTopics = Array.from(topicStats.entries())
      .map(([topic, s]) => ({
        topic,
        topicTamil: topic.replace(/-/g, ' '),
        accuracy: Math.round((s.correct / s.total) * 100),
        recommendedRoute: '/grammar',
      }))
      .filter((t) => t.accuracy < 80)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 4);

    const recommendedNextAction =
      dueForRevision > 0
        ? {
            title: `Review ${dueForRevision} due words`,
            description: 'Strengthen your memory with FSRS spaced repetition.',
            route: '/revision',
          }
        : learnedToday < dailyVocabTarget
          ? {
              title: 'Continue daily vocabulary',
              description: `Learn new English words with Tamil meanings and examples.`,
              route: '/vocabulary',
            }
          : {
              title: 'Practice speaking aloud',
              description: 'Build spoken confidence with real-life sentences.',
              route: '/speaking',
            };

    return {
      user: this.authService.toAuthUserDto(user),
      currentLevel: (user.profile?.currentLevel ?? 'ABSOLUTE_BEGINNER') as CefrLevel,
      streak: {
        current: user.streak?.currentStreak ?? 0,
        longest: user.streak?.longestStreak ?? 0,
        lastActiveDate: user.streak?.lastActiveDate ?? null,
      },
      xp: {
        total: user.progress?.totalXp ?? 0,
        today: todayXpAgg._sum.points ?? 0,
        weeklyGoal: user.progress?.weeklyXpGoal ?? 350,
        weeklyEarned,
      },
      vocabulary: {
        totalApproved,
        introduced,
        learning,
        familiar,
        mastered,
        dueForRevision,
        dailyTarget: dailyVocabTarget,
        learnedToday,
      },
      dailyPlan: {
        id: plan.id,
        date: plan.dateKey,
        totalMinutes: plan.totalMinutes,
        completedTasks: plan.completedTasks,
        totalTasks: plan.totalTasks,
        status: plan.status,
        tasks: plan.tasks.map((t) => ({
          id: t.id,
          type: t.type,
          title: t.title,
          titleTamil: t.titleTamil,
          estimatedMinutes: t.estimatedMinutes,
          completed: t.completed,
          targetRoute: t.targetRoute,
          completedCount: t.completedCount,
          targetCount: t.targetCount,
        })),
      },
      weeklyActivity,
      vocabularyGrowth,
      recentLessons: recentLessonsRaw.map((lp) => ({
        id: lp.lesson.id,
        title: lp.lesson.title,
        titleTamil: lp.lesson.titleTamil,
        level: lp.lesson.level.code as CefrLevel,
        completedAt: lp.completedAt?.toISOString() ?? null,
        score: lp.score,
      })),
      weakTopics,
      recommendedNextAction,
    };
  }
}

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('dashboard')
  getDashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboardService.getSummary(user.id);
  }

  @Get('learning/daily-plan')
  async getDailyPlan(@CurrentUser() user: AuthenticatedUser) {
    const summary = await this.dashboardService.getSummary(user.id);
    return summary.dailyPlan;
  }

  @Get('learning/progress')
  async getLearningProgress(@CurrentUser() user: AuthenticatedUser) {
    const summary = await this.dashboardService.getSummary(user.id);
    return {
      vocabulary: summary.vocabulary,
      streak: summary.streak,
      xp: summary.xp,
      weeklyActivity: summary.weeklyActivity,
      vocabularyGrowth: summary.vocabularyGrowth,
      weakTopics: summary.weakTopics,
    };
  }
}

@Module({
  imports: [AuthModule],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
