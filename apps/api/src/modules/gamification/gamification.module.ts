import { Global, Injectable, Module } from '@nestjs/common';
import {
  buildXpIdempotencyKey,
  calculateUpdatedStreak,
  getLocalDateKey,
} from '@negu/learning-engine';
import { DailyTaskType } from '@negu/database';
import { PrismaService } from '../prisma/prisma.module';

@Injectable()
export class GamificationService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserTimezone(userId: string): Promise<string> {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: { timezone: true },
    });
    return profile?.timezone ?? 'Asia/Kolkata';
  }

  /**
   * Idempotently awards XP points, logs learning activity, updates streak,
   * progresses daily plan task, and unlocks qualifying achievements.
   */
  async recordEvent(params: {
    userId: string;
    eventType: string;
    points: number;
    referenceId: string;
    activityMinutes?: number;
    dailyTaskType?: DailyTaskType;
    uniquePerDay?: boolean;
  }): Promise<{ xpAwarded: number; totalXp: number; currentStreak: number }> {
    const {
      userId,
      eventType,
      points,
      referenceId,
      activityMinutes = 2,
      dailyTaskType,
      uniquePerDay = false,
    } = params;

    const tz = await this.getUserTimezone(userId);
    const dateKey = getLocalDateKey(new Date(), tz);
    const idempotencyKey = buildXpIdempotencyKey(
      userId,
      eventType,
      referenceId,
      uniquePerDay ? dateKey : undefined,
    );

    let xpAwarded = 0;

    await this.prisma.$transaction(async (tx) => {
      // Idempotent XP check
      const existing = await tx.xpEvent.findUnique({
        where: { idempotencyKey },
        select: { id: true },
      });

      if (!existing && points > 0) {
        await tx.xpEvent.create({
          data: {
            userId,
            eventType,
            points,
            referenceId,
            idempotencyKey,
            dateKey,
          },
        });
        xpAwarded = points;
      }

      // Sync progress counters from real DB counts
      const [wordsIntroduced, wordsMastered, lessonsCompleted, quizzesCompleted, speakingSessions, listeningSessions] =
        await Promise.all([
          tx.userVocabulary.count({ where: { userId } }),
          tx.userVocabulary.count({ where: { userId, status: 'MASTERED' } }),
          tx.lessonProgress.count({ where: { userId, completed: true } }),
          tx.quizAttempt.count({ where: { userId, submittedAt: { not: null } } }),
          tx.speakingAttempt.count({ where: { userId } }),
          tx.listeningAttempt.count({ where: { userId } }),
        ]);

      const xpAgg = await tx.xpEvent.aggregate({
        where: { userId },
        _sum: { points: true },
      });
      const totalXp = xpAgg._sum.points ?? 0;

      await tx.userProgress.upsert({
        where: { userId },
        update: {
          totalXp,
          wordsIntroduced,
          wordsMastered,
          lessonsCompleted,
          quizzesCompleted,
          speakingSessions,
          listeningSessions,
        },
        create: {
          userId,
          totalXp,
          wordsIntroduced,
          wordsMastered,
          lessonsCompleted,
          quizzesCompleted,
          speakingSessions,
          listeningSessions,
        },
      });

      // Log daily activity
      await tx.learningActivity.create({
        data: {
          userId,
          dateKey,
          activityType: eventType.toLowerCase(),
          minutes: activityMinutes,
          itemCount: 1,
        },
      });

      // Update timezone-aware streak
      const existingStreak = await tx.userStreak.findUnique({ where: { userId } });
      const nextStreak = calculateUpdatedStreak({
        currentStreak: existingStreak?.currentStreak ?? 0,
        longestStreak: existingStreak?.longestStreak ?? 0,
        lastActiveDateKey: existingStreak?.lastActiveDate ?? null,
        todayDateKey: dateKey,
      });

      await tx.userStreak.upsert({
        where: { userId },
        update: {
          currentStreak: nextStreak.currentStreak,
          longestStreak: nextStreak.longestStreak,
          lastActiveDate: nextStreak.lastActiveDateKey,
        },
        create: {
          userId,
          currentStreak: nextStreak.currentStreak,
          longestStreak: nextStreak.longestStreak,
          lastActiveDate: nextStreak.lastActiveDateKey,
        },
      });

      // Advance matching task in today's daily plan if present
      if (dailyTaskType) {
        const plan = await tx.dailyLearningPlan.findUnique({
          where: { userId_dateKey: { userId, dateKey } },
          include: { tasks: true },
        });
        if (plan) {
          const task = plan.tasks.find((t) => t.type === dailyTaskType && !t.completed);
          if (task) {
            const nextCount = Math.min(task.targetCount, task.completedCount + 1);
            const completed = nextCount >= task.targetCount;
            await tx.dailyLearningTask.update({
              where: { id: task.id },
              data: {
                completedCount: nextCount,
                completed,
                completedAt: completed ? new Date() : null,
              },
            });
            const completedTasks = await tx.dailyLearningTask.count({
              where: { planId: plan.id, completed: true },
            });
            const planCompleted = completedTasks >= plan.totalTasks;
            await tx.dailyLearningPlan.update({
              where: { id: plan.id },
              data: {
                completedTasks,
                status: planCompleted ? 'completed' : 'in_progress',
              },
            });
            if (planCompleted && plan.status !== 'completed') {
              const bonusKey = buildXpIdempotencyKey(userId, 'DAILY_PLAN', plan.id, dateKey);
              const existingBonus = await tx.xpEvent.findUnique({ where: { idempotencyKey: bonusKey } });
              if (!existingBonus) {
                await tx.xpEvent.create({
                  data: {
                    userId,
                    eventType: 'DAILY_PLAN',
                    points: 50,
                    referenceId: plan.id,
                    idempotencyKey: bonusKey,
                    dateKey,
                  },
                });
                xpAwarded += 50;
              }
            }
          }
        }
      }

      // Check achievements
      const allAchievements = await tx.achievement.findMany();
      const earnedIds = new Set(
        (await tx.userAchievement.findMany({ where: { userId }, select: { achievementId: true } })).map(
          (a) => a.achievementId,
        ),
      );
      for (const ach of allAchievements) {
        if (earnedIds.has(ach.id)) continue;
        const c = ach.criteria as Record<string, number>;
        const met =
          (c.wordsIntroduced !== undefined && wordsIntroduced >= c.wordsIntroduced) ||
          (c.lessonsCompleted !== undefined && lessonsCompleted >= c.lessonsCompleted) ||
          (c.speakingSessions !== undefined && speakingSessions >= c.speakingSessions) ||
          (c.streak !== undefined && nextStreak.currentStreak >= c.streak) ||
          (c.totalXp !== undefined && totalXp >= c.totalXp);
        if (met) {
          await tx.userAchievement.create({
            data: { userId, achievementId: ach.id },
          });
          await tx.notification.create({
            data: {
              userId,
              title: `Achievement Unlocked: ${ach.title}`,
              body: ach.description,
              type: 'achievement',
            },
          });
        }
      }
    });

    const [progress, streak] = await Promise.all([
      this.prisma.userProgress.findUnique({ where: { userId } }),
      this.prisma.userStreak.findUnique({ where: { userId } }),
    ]);

    return {
      xpAwarded,
      totalXp: progress?.totalXp ?? 0,
      currentStreak: streak?.currentStreak ?? 0,
    };
  }
}

@Global()
@Module({
  providers: [GamificationService],
  exports: [GamificationService],
})
export class GamificationModule {}
