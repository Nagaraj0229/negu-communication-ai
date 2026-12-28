import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './modules/admin/admin.module';
import { AiTutorModule } from './modules/ai-tutor/ai-tutor.module';
import { JwtAuthGuard, RolesGuard } from './modules/auth/auth.guards';
import { AuthModule } from './modules/auth/auth.module';
import { ConversationModule } from './modules/conversation/conversation.module';
import { CurriculumModule } from './modules/curriculum/curriculum.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DictionaryModule } from './modules/dictionary/dictionary.module';
import { GamificationModule } from './modules/gamification/gamification.module';
import { GrammarModule } from './modules/grammar/grammar.module';
import { HealthModule } from './modules/health/health.module';
import { ListeningModule } from './modules/listening/listening.module';
import { OnboardingModule } from './modules/onboarding/onboarding.module';
import { PrismaModule } from './modules/prisma/prisma.module';
import { ProgressModule } from './modules/progress/progress.module';
import { QuizzesModule } from './modules/quizzes/quizzes.module';
import { RevisionModule } from './modules/revision/revision.module';
import { SpeakingModule } from './modules/speaking/speaking.module';
import { UsersModule } from './modules/users/users.module';
import { VocabularyModule } from './modules/vocabulary/vocabulary.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.THROTTLE_TTL_MS ?? 60000),
        limit: Number(process.env.THROTTLE_LIMIT ?? 120),
      },
    ]),
    PrismaModule,
    GamificationModule,
    HealthModule,
    AuthModule,
    UsersModule,
    OnboardingModule,
    DashboardModule,
    VocabularyModule,
    RevisionModule,
    CurriculumModule,
    GrammarModule,
    QuizzesModule,
    SpeakingModule,
    ListeningModule,
    ConversationModule,
    AiTutorModule,
    DictionaryModule,
    ProgressModule,
    AdminModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
