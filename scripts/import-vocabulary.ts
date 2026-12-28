/**
 * Negu English — Curated Vocabulary JSON Importer
 * Usage: pnpm exec tsx scripts/import-vocabulary.ts path/to/words.json
 * Validates records with Zod, detects duplicates by (lemma, partOfSpeech),
 * and upserts safely without overwriting approved records unless specified.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@negu/database';
import { createVocabularySchema } from '@negu/validation';

const prisma = new PrismaClient();

async function main() {
  const fileArg = process.argv[2];
  if (!fileArg) {
    console.error('Usage: tsx scripts/import-vocabulary.ts <json-file>');
    process.exit(1);
  }
  const fullPath = path.resolve(process.cwd(), fileArg);
  const raw = JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as unknown[];

  let imported = 0;
  let skipped = 0;
  let invalid = 0;

  for (const entry of raw) {
    const parsed = createVocabularySchema.safeParse(entry);
    if (!parsed.success) {
      invalid++;
      console.warn('Invalid entry skipped:', parsed.error.issues[0]?.message);
      continue;
    }
    const item = parsed.data;
    const existing = await prisma.vocabulary.findUnique({
      where: { lemma_partOfSpeech: { lemma: item.lemma.toLowerCase(), partOfSpeech: item.partOfSpeech.toLowerCase() } },
    });
    if (existing) {
      skipped++;
      continue;
    }
    const category = await prisma.vocabularyCategory.findUnique({ where: { slug: item.categorySlug } });
    if (!category) {
      invalid++;
      console.warn(`Unknown category '${item.categorySlug}' for word '${item.word}'`);
      continue;
    }
    const source = await prisma.vocabularySource.upsert({
      where: { name: item.sourceName ?? 'Imported Curated Dataset' },
      update: {},
      create: {
        name: item.sourceName ?? 'Imported Curated Dataset',
        license: item.sourceLicense ?? 'Verify before redistribution',
      },
    });
    await prisma.vocabulary.create({
      data: {
        word: item.word,
        lemma: item.lemma.toLowerCase(),
        partOfSpeech: item.partOfSpeech.toLowerCase(),
        level: item.level,
        tamilMeaning: item.tamilMeaning,
        englishDefinition: item.englishDefinition,
        ipa: item.ipa ?? null,
        tamilPronunciation: item.tamilPronunciation ?? null,
        syllables: item.syllables ?? null,
        stress: item.stress ?? null,
        synonyms: item.synonyms,
        antonyms: item.antonyms,
        collocations: item.collocations,
        wordForms: item.wordForms,
        usageNotes: item.usageNotes ?? null,
        commonMistakes: item.commonMistakes ?? null,
        difficulty: item.difficulty,
        categoryId: category.id,
        sourceId: source.id,
        status: 'PENDING_REVIEW',
        examples: { create: item.examples },
      },
    });
    imported++;
  }

  console.log(`Import finished: ${imported} added (PENDING_REVIEW), ${skipped} duplicates skipped, ${invalid} invalid.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
