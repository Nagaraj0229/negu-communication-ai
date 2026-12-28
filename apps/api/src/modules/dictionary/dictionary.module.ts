import {
  Body,
  Controller,
  Delete,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createWordCollectionSchema, saveWordSchema } from '@negu/validation';
import { CurrentUser, type AuthenticatedUser } from '../../common/auth.decorators';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.module';

@ApiTags('Dictionary & Wordbook')
@ApiBearerAuth()
@Controller()
export class DictionaryController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('dictionary/search')
  async search(@CurrentUser() user: AuthenticatedUser, @Query('q') q?: string) {
    const query = q?.trim() ?? '';
    const words = await this.prisma.vocabulary.findMany({
      where: {
        status: 'APPROVED',
        ...(query
          ? {
              OR: [
                { word: { contains: query, mode: 'insensitive' } },
                { lemma: { contains: query, mode: 'insensitive' } },
                { tamilMeaning: { contains: query, mode: 'insensitive' } },
                { englishDefinition: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      take: 30,
      orderBy: { word: 'asc' },
      include: {
        category: { select: { slug: true, name: true } },
        examples: true,
        userVocabulary: { where: { userId: user.id }, select: { isBookmarked: true, status: true } },
      },
    });
    return { query, count: words.length, items: words };
  }

  @Get('wordbook')
  async getWordbook(@CurrentUser() user: AuthenticatedUser) {
    const [words, collections] = await Promise.all([
      this.prisma.savedWord.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        include: { collection: { select: { id: true, name: true } } },
      }),
      this.prisma.wordCollection.findMany({
        where: { userId: user.id },
        orderBy: { name: 'asc' },
        include: { _count: { select: { words: true } } },
      }),
    ]);
    return { words, collections };
  }

  @Post('wordbook')
  async saveWord(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(saveWordSchema))
    body: {
      vocabularyId?: string;
      word: string;
      tamilMeaning: string;
      englishDefinition?: string;
      exampleSentence?: string;
      notes?: string;
      collectionId?: string;
    },
  ) {
    return this.prisma.savedWord.upsert({
      where: { userId_word: { userId: user.id, word: body.word } },
      update: {
        tamilMeaning: body.tamilMeaning,
        englishDefinition: body.englishDefinition ?? null,
        exampleSentence: body.exampleSentence ?? null,
        notes: body.notes ?? null,
        collectionId: body.collectionId ?? null,
      },
      create: {
        userId: user.id,
        vocabularyId: body.vocabularyId ?? null,
        word: body.word,
        tamilMeaning: body.tamilMeaning,
        englishDefinition: body.englishDefinition ?? null,
        exampleSentence: body.exampleSentence ?? null,
        notes: body.notes ?? null,
        collectionId: body.collectionId ?? null,
      },
    });
  }

  @Post('wordbook/collections')
  createCollection(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createWordCollectionSchema))
    body: { name: string; description?: string },
  ) {
    return this.prisma.wordCollection.create({
      data: { userId: user.id, name: body.name, description: body.description ?? null },
    });
  }

  @Delete('wordbook/:id')
  async deleteWord(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const existing = await this.prisma.savedWord.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new NotFoundException('Saved word not found');
    await this.prisma.savedWord.delete({ where: { id } });
    return { deleted: true };
  }
}

@Module({ controllers: [DictionaryController] })
export class DictionaryModule {}
