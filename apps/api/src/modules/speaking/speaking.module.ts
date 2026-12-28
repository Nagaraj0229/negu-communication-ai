import { Body, Controller, Get, Module, NotFoundException, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { compareSpeechTranscript } from '@negu/learning-engine';
import { speakingAttemptSchema } from '@negu/validation';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { GamificationService } from '../gamification/gamification.module';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Speaking')
@ApiBearerAuth()
@Controller('speaking')
export class SpeakingController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamification: GamificationService,
  ) {}

  @Get('exercises')
  listExercises(@Query('category') category?: string) {
    return this.prisma.speakingExercise.findMany({
      where: { status: 'APPROVED', ...(category ? { category } : {}) },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Post('transcribe')
  transcribeNotice() {
    const whisperUrl = process.env.WHISPER_API_URL;
    return {
      selfHostedWhisperConfigured: Boolean(whisperUrl),
      message: whisperUrl
        ? 'Self-hosted Whisper endpoint is configured.'
        : 'Browser Web Speech Recognition is used on the client when supported. You can also type your spoken transcript manually or configure WHISPER_API_URL for self-hosted speech-to-text.',
      privacyNote: 'Audio recordings are not permanently stored on the server by default.',
    };
  }

  @Post('attempts')
  async submitAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(speakingAttemptSchema))
    body: { exerciseId: string; spokenTranscript: string; recordingDurationMs: number },
  ) {
    const exercise = await this.prisma.speakingExercise.findUnique({ where: { id: body.exerciseId } });
    if (!exercise) throw new NotFoundException('Speaking exercise not found');

    const comparison = compareSpeechTranscript(exercise.targetSentence, body.spokenTranscript);
    const feedbackEnglish =
      comparison.transcriptAccuracy >= 90
        ? 'Excellent clarity! Your spoken words closely match the target sentence.'
        : comparison.transcriptAccuracy >= 65
          ? `Good effort! Try practicing these missing words: ${comparison.missingWords.join(', ') || 'none'}.`
          : 'Keep practicing calmly! Listen to the model sentence again at 0.85x speed and try once more.';

    const feedbackTamil =
      comparison.transcriptAccuracy >= 90
        ? 'அருமையான தெளிவு! நீங்கள் பேசிய சொற்கள் இலக்கு வாக்கியத்துடன் நன்றாகப் பொருந்துகின்றன.'
        : comparison.transcriptAccuracy >= 65
          ? 'நல்ல முயற்சி! விடுபட்ட சொற்களைக் கவனித்து மீண்டும் ஒருமுறை மெதுவாகப் பேசிப் பாருங்கள்.'
          : 'நன்றாக முயற்சித்தீர்கள்! மாதிரி வாக்கியத்தை 0.85x வேகத்தில் மீண்டும் கேட்டுப் பயிற்சி செய்யுங்கள்.';

    const attempt = await this.prisma.speakingAttempt.create({
      data: {
        userId: user.id,
        exerciseId: exercise.id,
        spokenTranscript: body.spokenTranscript,
        transcriptAccuracy: comparison.transcriptAccuracy,
        matchedWords: comparison.matchedWords,
        missingWords: comparison.missingWords,
        extraWords: comparison.extraWords,
        recordingDurationMs: body.recordingDurationMs,
        feedbackEnglish,
        feedbackTamil,
      },
    });

    const xp = await this.gamification.recordEvent({
      userId: user.id,
      eventType: 'SPEAKING_PRACTICE',
      points: 15,
      referenceId: exercise.id,
      activityMinutes: 3,
      dailyTaskType: 'SPEAKING',
      uniquePerDay: true,
    });

    return { attempt, comparison, feedbackEnglish, feedbackTamil, xp };
  }

  @Get('attempts')
  listAttempts(@CurrentUser() user: AuthenticatedUser) {
    return this.prisma.speakingAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { exercise: { select: { title: true, targetSentence: true, category: true } } },
    });
  }
}

@Module({ controllers: [SpeakingController] })
export class SpeakingModule {}
