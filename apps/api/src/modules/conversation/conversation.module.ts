import { Body, Controller, Get, Module, NotFoundException, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { createAiTutorProvider } from '@negu/ai-engine';
import { conversationMessageSchema } from '@negu/validation';
import type { AiProviderType, CefrLevel } from '@negu/shared-types';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { GamificationService } from '../gamification/gamification.module';
import { PrismaService } from '../prisma/prisma.module';

const createSessionSchema = z.object({ scenarioId: z.string().min(1) });

@ApiTags('Conversations')
@ApiBearerAuth()
@Controller('conversations')
export class ConversationController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  @Get('scenarios')
  listScenarios(@Query('professional') professional?: string) {
    return this.prisma.conversationScenario.findMany({
      where: {
        status: 'APPROVED',
        ...(professional === 'true'
          ? { isProfessional: true }
          : professional === 'false'
            ? { isProfessional: false }
            : {}),
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Get('sessions')
  listSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.conversationSession.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      take: 20,
      include: {
        scenario: { select: { title: true, titleTamil: true, category: true, isProfessional: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
  }

  @Post('sessions')
  async startSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createSessionSchema)) body: { scenarioId: string },
  ) {
    const scenario = await this.prisma.conversationScenario.findFirst({
      where: { OR: [{ id: body.scenarioId }, { slug: body.scenarioId }] },
    });
    if (!scenario) throw new NotFoundException('Scenario not found');

    return this.prisma.conversationSession.create({
      data: {
        userId: user.id,
        scenarioId: scenario.id,
        messages: {
          create: {
            role: 'partner',
            content: scenario.starterPrompt,
            tamilExplanation: scenario.starterTamil,
          },
        },
      },
      include: { scenario: true, messages: true },
    });
  }

  @Post('messages')
  async sendMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(conversationMessageSchema))
    body: { sessionId: string; content: string },
  ) {
    const session = await this.prisma.conversationSession.findFirst({
      where: { id: body.sessionId, userId: user.id },
      include: { scenario: true },
    });
    if (!session) throw new NotFoundException('Conversation session not found');

    const profile = await this.prisma.userProfile.findUnique({ where: { userId: user.id } });
    const provider = createAiTutorProvider({
      provider: (process.env.AI_PROVIDER as AiProviderType) || 'fallback',
      ollamaBaseUrl: process.env.OLLAMA_BASE_URL,
      ollamaModel: process.env.OLLAMA_MODEL,
      cloudBaseUrl: process.env.AI_CLOUD_BASE_URL,
      cloudApiKey: process.env.AI_CLOUD_API_KEY,
      cloudModel: process.env.AI_CLOUD_MODEL,
    });

    const feedback = await provider.generateStructuredResponse({
      message: body.content,
      level: (profile?.currentLevel ?? session.scenario.level) as CefrLevel,
      mode: session.scenario.isProfessional ? 'professional' : 'conversation',
    });

    const userMsg = await this.prisma.conversationMessage.create({
      data: {
        sessionId: session.id,
        role: 'user',
        content: body.content,
        correctedContent: feedback.correctedSentence,
        naturalAlternative: feedback.alternativeSentences[0] ?? null,
        tamilExplanation: feedback.tamilExplanation,
        newVocab: feedback.newVocabulary,
      },
    });

    const partnerMsg = await this.prisma.conversationMessage.create({
      data: {
        sessionId: session.id,
        role: 'partner',
        content: feedback.followUpQuestion,
        tamilExplanation: feedback.tamilMeaning,
        newVocab: feedback.newVocabulary,
      },
    });

    const xp = await this.gamification.recordEvent({
      userId: user.id,
      eventType: 'CONVERSATION_PRACTICE',
      points: 10,
      referenceId: session.id,
      activityMinutes: 3,
      uniquePerDay: true,
    });

    return { userMessage: userMsg, partnerMessage: partnerMsg, feedback, xp };
  }
}

@Module({ controllers: [ConversationController] })
export class ConversationModule {}
