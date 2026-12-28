import { Body, Controller, Delete, Get, Module, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { createAiTutorProvider } from '@negu/ai-engine';
import { aiTutorChatRequestSchema } from '@negu/validation';
import type { AiProviderType, CefrLevel } from '@negu/shared-types';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { GamificationService } from '../gamification/gamification.module';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('AI Tutor')
@ApiBearerAuth()
@Controller('ai-tutor')
export class AiTutorController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  private buildProvider() {
    return createAiTutorProvider({
      provider: (process.env.AI_PROVIDER as AiProviderType) || 'fallback',
      ollamaBaseUrl: process.env.OLLAMA_BASE_URL,
      ollamaModel: process.env.OLLAMA_MODEL,
      cloudBaseUrl: process.env.AI_CLOUD_BASE_URL,
      cloudApiKey: process.env.AI_CLOUD_API_KEY,
      cloudModel: process.env.AI_CLOUD_MODEL,
      timeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS ?? 60000),
      maxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS ?? 1024),
    });
  }

  @Get('status')
  async getStatus() {
    return this.buildProvider().checkAvailability();
  }

  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post('chat')
  async chat(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(aiTutorChatRequestSchema))
    body: { sessionId?: string; message: string; mode: string; targetLevel?: CefrLevel },
  ) {
    const profile = await this.prisma.userProfile.findUnique({ where: { userId: user.id } });
    const level = (body.targetLevel ?? profile?.currentLevel ?? 'A1') as CefrLevel;

    // Fetch recently learned words so the tutor can reinforce them naturally
    const recentWords = await this.prisma.userVocabulary.findMany({
      where: { userId: user.id },
      orderBy: { lastReviewedAt: 'desc' },
      take: 10,
      include: { vocabulary: { select: { word: true } } },
    });

    let session = body.sessionId
      ? await this.prisma.aiTutorSession.findFirst({ where: { id: body.sessionId, userId: user.id } })
      : null;

    if (!session) {
      session = await this.prisma.aiTutorSession.create({
        data: {
          userId: user.id,
          title: body.message.slice(0, 48),
          mode: body.mode,
        },
      });
    }

    await this.prisma.aiTutorMessage.create({
      data: { sessionId: session.id, role: 'user', content: body.message },
    });

    const response = await this.buildProvider().generateStructuredResponse({
      message: body.message,
      level,
      mode: body.mode,
      knownWords: recentWords.map((w) => w.vocabulary.word),
    });

    const assistantMsg = await this.prisma.aiTutorMessage.create({
      data: {
        sessionId: session.id,
        role: 'assistant',
        content: response.correctedSentence,
        structuredResponse: response as object,
        providerUsed: response.providerUsed,
        promptVersion: response.promptVersion,
      },
    });

    await this.prisma.aiTutorSession.update({
      where: { id: session.id },
      data: { updatedAt: new Date() },
    });

    const xp = await this.gamification.recordEvent({
      userId: user.id,
      eventType: 'AI_TUTOR_CHAT',
      points: 5,
      referenceId: session.id,
      activityMinutes: 2,
      uniquePerDay: true,
    });

    return {
      sessionId: session.id,
      messageId: assistantMsg.id,
      response,
      xp,
    };
  }

  @Get('history')
  getHistory(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.aiTutorSession.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      take: 25,
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
  }

  @Delete('sessions/:id')
  async deleteSession(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const existing = await this.prisma.aiTutorSession.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new NotFoundException('Conversation not found');
    await this.prisma.aiTutorSession.delete({ where: { id } });
    return { deleted: true };
  }
}

@Module({ controllers: [AiTutorController] })
export class AiTutorModule {}
