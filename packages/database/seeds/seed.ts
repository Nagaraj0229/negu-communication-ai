import fs from 'node:fs';
import path from 'node:path';
import argon2 from 'argon2';
import { PrismaClient, CefrLevel, QuizQuestionType } from '@prisma/client';
import { CEFR_CURRICULUM_OVERVIEW, DEFAULT_VOCAB_CATEGORIES } from '@negu/curriculum';

const prisma = new PrismaClient();
const DATA_DIR = path.resolve(__dirname, '../../../data');

function readJson<T>(relativePath: string): T {
  const fullPath = path.join(DATA_DIR, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as T;
}

interface RawVocab {
  word: string;
  lemma: string;
  partOfSpeech: string;
  level: CefrLevel;
  tamilMeaning: string;
  englishDefinition: string;
  ipa?: string;
  tamilPronunciation?: string;
  syllables?: string;
  stress?: string;
  synonyms?: string[];
  antonyms?: string[];
  collocations?: string[];
  wordForms?: Record<string, string>;
  usageNotes?: string;
  commonMistakes?: string;
  categorySlug: string;
  difficulty: number;
  examples: Array<{ english: string; tamil: string; context?: string }>;
}

interface RawGrammar {
  slug: string;
  title: string;
  titleTamil: string;
  level: CefrLevel;
  formula: string;
  englishExplanation: string;
  tamilExplanation: string;
  grammarRule: string;
  positiveExamples: unknown;
  negativeExamples: unknown;
  questionExamples: unknown;
  commonMistakes: unknown;
  speakingPrompt: string;
  sortOrder: number;
  exercises: Array<{
    type: string;
    prompt: string;
    promptTamil?: string;
    options?: string[];
    acceptedAnswers: string[];
    tamilExplanation: string;
  }>;
}

interface RawLesson {
  slug: string;
  level: CefrLevel;
  unitSlug: string;
  unitTitle: string;
  unitTitleTamil: string;
  title: string;
  titleTamil: string;
  summary: string;
  summaryTamil: string;
  estimatedMinutes: number;
  sortOrder: number;
  xpReward: number;
  contents: Array<{
    contentType: string;
    heading: string;
    bodyEnglish: string;
    bodyTamil: string;
  }>;
}

interface RawScenario {
  slug: string;
  title: string;
  titleTamil: string;
  category: string;
  level: CefrLevel;
  situation: string;
  situationTamil: string;
  objective: string;
  suggestedVocabulary: string[];
  starterPrompt: string;
  starterTamil: string;
  sampleResponses: unknown;
  isProfessional: boolean;
}

interface RawQuiz {
  slug: string;
  title: string;
  titleTamil: string;
  description: string;
  category: string;
  level: CefrLevel;
  passPercent: number;
  xpReward: number;
  questions: Array<{
    type: QuizQuestionType;
    prompt: string;
    promptTamil?: string;
    audioText?: string;
    topicTag: string;
    acceptedAnswers: string[];
    explanation: string;
    tamilExplanation: string;
    options: Array<{ label: string; value: string; isCorrect: boolean }>;
  }>;
}

async function main() {
  console.log('Seeding Negu English database (idempotent)...');

  // 1. Learning Levels
  const levelMap = new Map<CefrLevel, string>();
  for (const lvl of CEFR_CURRICULUM_OVERVIEW) {
    const rec = await prisma.learningLevel.upsert({
      where: { code: lvl.code as CefrLevel },
      update: {
        title: lvl.title,
        titleTamil: lvl.titleTamil,
        description: lvl.description,
        vocabMilestone: lvl.vocabMilestone,
        sortOrder: lvl.sortOrder,
      },
      create: {
        code: lvl.code as CefrLevel,
        title: lvl.title,
        titleTamil: lvl.titleTamil,
        description: lvl.description,
        vocabMilestone: lvl.vocabMilestone,
        sortOrder: lvl.sortOrder,
      },
    });
    levelMap.set(rec.code, rec.id);
  }

  // 2. Vocabulary Source (original curated seed)
  const coreSource = await prisma.vocabularySource.upsert({
    where: { name: 'Negu English Core Curated Dataset' },
    update: {},
    create: {
      name: 'Negu English Core Curated Dataset',
      license: 'CC0-1.0 / Original Curated Educational Content',
      attribution: 'Curated originally for Negu English (Tamil-English learner curriculum).',
      notes: 'Seeded baseline dataset. Provisional CEFR labels subject to ongoing curriculum review.',
    },
  });

  // 3. Vocabulary Categories
  const categoryMap = new Map<string, string>();
  for (const cat of DEFAULT_VOCAB_CATEGORIES) {
    const rec = await prisma.vocabularyCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, nameTamil: cat.nameTamil, description: cat.description, icon: cat.icon, sortOrder: cat.sortOrder },
      create: {
        slug: cat.slug,
        name: cat.name,
        nameTamil: cat.nameTamil,
        description: cat.description,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
      },
    });
    categoryMap.set(rec.slug, rec.id);
  }

  // 4. Vocabulary Words
  const vocabFiles = ['vocabulary/core-a1.json', 'vocabulary/core-a2-b1.json', 'vocabulary/professional-b2-c1.json'];
  let vocabCount = 0;
  for (const file of vocabFiles) {
    const words = readJson<RawVocab[]>(file);
    for (const item of words) {
      const categoryId = categoryMap.get(item.categorySlug) ?? categoryMap.get('daily-life')!;
      const lemma = item.lemma.toLowerCase().trim();
      const pos = item.partOfSpeech.toLowerCase().trim();

      const existing = await prisma.vocabulary.findUnique({
        where: { lemma_partOfSpeech: { lemma, partOfSpeech: pos } },
        select: { id: true },
      });

      const vocab = await prisma.vocabulary.upsert({
        where: { lemma_partOfSpeech: { lemma, partOfSpeech: pos } },
        update: {
          word: item.word,
          level: item.level,
          tamilMeaning: item.tamilMeaning,
          englishDefinition: item.englishDefinition,
          ipa: item.ipa ?? null,
          tamilPronunciation: item.tamilPronunciation ?? null,
          syllables: item.syllables ?? null,
          stress: item.stress ?? null,
          synonyms: item.synonyms ?? [],
          antonyms: item.antonyms ?? [],
          collocations: item.collocations ?? [],
          wordForms: item.wordForms ?? {},
          usageNotes: item.usageNotes ?? null,
          commonMistakes: item.commonMistakes ?? null,
          difficulty: item.difficulty,
          categoryId,
          sourceId: coreSource.id,
          status: 'APPROVED',
        },
        create: {
          word: item.word,
          lemma,
          partOfSpeech: pos,
          level: item.level,
          tamilMeaning: item.tamilMeaning,
          englishDefinition: item.englishDefinition,
          ipa: item.ipa ?? null,
          tamilPronunciation: item.tamilPronunciation ?? null,
          syllables: item.syllables ?? null,
          stress: item.stress ?? null,
          synonyms: item.synonyms ?? [],
          antonyms: item.antonyms ?? [],
          collocations: item.collocations ?? [],
          wordForms: item.wordForms ?? {},
          usageNotes: item.usageNotes ?? null,
          commonMistakes: item.commonMistakes ?? null,
          difficulty: item.difficulty,
          categoryId,
          sourceId: coreSource.id,
          status: 'APPROVED',
        },
      });

      if (!existing && item.examples?.length) {
        await prisma.vocabularyExample.createMany({
          data: item.examples.map((ex) => ({
            vocabularyId: vocab.id,
            english: ex.english,
            tamil: ex.tamil,
            context: ex.context ?? null,
          })),
        });
      }
      vocabCount++;
    }
  }

  // 5. Grammar Topics & Exercises
  const grammarTopics = readJson<RawGrammar[]>('grammar/topics.json');
  for (const g of grammarTopics) {
    const existing = await prisma.grammarTopic.findUnique({ where: { slug: g.slug }, select: { id: true } });
    const topic = await prisma.grammarTopic.upsert({
      where: { slug: g.slug },
      update: {
        title: g.title,
        titleTamil: g.titleTamil,
        level: g.level,
        formula: g.formula,
        englishExplanation: g.englishExplanation,
        tamilExplanation: g.tamilExplanation,
        grammarRule: g.grammarRule,
        positiveExamples: g.positiveExamples as object,
        negativeExamples: g.negativeExamples as object,
        questionExamples: g.questionExamples as object,
        commonMistakes: g.commonMistakes as object,
        speakingPrompt: g.speakingPrompt,
        sortOrder: g.sortOrder,
      },
      create: {
        slug: g.slug,
        title: g.title,
        titleTamil: g.titleTamil,
        level: g.level,
        formula: g.formula,
        englishExplanation: g.englishExplanation,
        tamilExplanation: g.tamilExplanation,
        grammarRule: g.grammarRule,
        positiveExamples: g.positiveExamples as object,
        negativeExamples: g.negativeExamples as object,
        questionExamples: g.questionExamples as object,
        commonMistakes: g.commonMistakes as object,
        speakingPrompt: g.speakingPrompt,
        sortOrder: g.sortOrder,
      },
    });
    if (!existing && g.exercises?.length) {
      await prisma.grammarExercise.createMany({
        data: g.exercises.map((ex, idx) => ({
          grammarTopicId: topic.id,
          type: ex.type,
          prompt: ex.prompt,
          promptTamil: ex.promptTamil ?? null,
          options: ex.options ?? [],
          acceptedAnswers: ex.acceptedAnswers,
          tamilExplanation: ex.tamilExplanation,
          sortOrder: idx + 1,
        })),
      });
    }
  }

  // 6. Curricula, Units & Lessons
  const lessons = readJson<RawLesson[]>('lessons/curriculum.json');
  for (const l of lessons) {
    const levelId = levelMap.get(l.level)!;
    const curriculum = await prisma.curriculum.upsert({
      where: { slug: `negu-${l.level.toLowerCase()}` },
      update: {},
      create: {
        slug: `negu-${l.level.toLowerCase()}`,
        title: `${l.level} Core Path`,
        titleTamil: `${l.level} முதன்மைப் பாதை`,
        description: `Structured lessons for ${l.level} Tamil-speaking learners.`,
        levelId,
      },
    });
    const unit = await prisma.learningUnit.upsert({
      where: { slug: l.unitSlug },
      update: { title: l.unitTitle, titleTamil: l.unitTitleTamil },
      create: {
        curriculumId: curriculum.id,
        slug: l.unitSlug,
        title: l.unitTitle,
        titleTamil: l.unitTitleTamil,
        description: l.unitTitle,
        sortOrder: l.sortOrder,
      },
    });
    const existingLesson = await prisma.lesson.findUnique({ where: { slug: l.slug }, select: { id: true } });
    const lesson = await prisma.lesson.upsert({
      where: { slug: l.slug },
      update: {
        title: l.title,
        titleTamil: l.titleTamil,
        summary: l.summary,
        summaryTamil: l.summaryTamil,
        estimatedMinutes: l.estimatedMinutes,
        xpReward: l.xpReward,
      },
      create: {
        slug: l.slug,
        levelId,
        unitId: unit.id,
        title: l.title,
        titleTamil: l.titleTamil,
        summary: l.summary,
        summaryTamil: l.summaryTamil,
        estimatedMinutes: l.estimatedMinutes,
        sortOrder: l.sortOrder,
        xpReward: l.xpReward,
      },
    });
    if (!existingLesson && l.contents.length) {
      await prisma.lessonContent.createMany({
        data: l.contents.map((c, idx) => ({
          lessonId: lesson.id,
          contentType: c.contentType,
          heading: c.heading,
          bodyEnglish: c.bodyEnglish,
          bodyTamil: c.bodyTamil,
          sortOrder: idx + 1,
        })),
      });
    }
  }

  // 7. Conversation Scenarios
  const scenarios = readJson<RawScenario[]>('conversations/scenarios.json');
  for (const s of scenarios) {
    await prisma.conversationScenario.upsert({
      where: { slug: s.slug },
      update: {
        title: s.title,
        titleTamil: s.titleTamil,
        situation: s.situation,
        situationTamil: s.situationTamil,
        objective: s.objective,
        suggestedVocabulary: s.suggestedVocabulary,
        starterPrompt: s.starterPrompt,
        starterTamil: s.starterTamil,
        sampleResponses: s.sampleResponses as object,
        isProfessional: s.isProfessional,
      },
      create: {
        slug: s.slug,
        title: s.title,
        titleTamil: s.titleTamil,
        category: s.category,
        level: s.level,
        situation: s.situation,
        situationTamil: s.situationTamil,
        objective: s.objective,
        suggestedVocabulary: s.suggestedVocabulary,
        starterPrompt: s.starterPrompt,
        starterTamil: s.starterTamil,
        sampleResponses: s.sampleResponses as object,
        isProfessional: s.isProfessional,
      },
    });
  }

  // 8. Quizzes
  const quizzes = readJson<RawQuiz[]>('quizzes/assessments.json');
  for (const q of quizzes) {
    const existingQuiz = await prisma.quiz.findUnique({ where: { slug: q.slug }, select: { id: true } });
    const quiz = await prisma.quiz.upsert({
      where: { slug: q.slug },
      update: { title: q.title, titleTamil: q.titleTamil, description: q.description, passPercent: q.passPercent, xpReward: q.xpReward },
      create: {
        slug: q.slug,
        title: q.title,
        titleTamil: q.titleTamil,
        description: q.description,
        category: q.category,
        level: q.level,
        passPercent: q.passPercent,
        xpReward: q.xpReward,
      },
    });
    if (!existingQuiz) {
      for (let i = 0; i < q.questions.length; i++) {
        const qq = q.questions[i];
        await prisma.question.create({
          data: {
            quizId: quiz.id,
            type: qq.type,
            prompt: qq.prompt,
            promptTamil: qq.promptTamil ?? null,
            audioText: qq.audioText ?? null,
            topicTag: qq.topicTag,
            acceptedAnswers: qq.acceptedAnswers,
            explanation: qq.explanation,
            tamilExplanation: qq.tamilExplanation,
            sortOrder: i + 1,
            options: {
              create: qq.options.map((opt, idx) => ({
                label: opt.label,
                value: opt.value,
                isCorrect: opt.isCorrect,
                sortOrder: idx + 1,
              })),
            },
          },
        });
      }
    }
  }

  // 9. Speaking Exercises
  const speakingData = [
    {
      slug: 'self-intro-basic',
      category: 'self-introduction',
      level: 'A1' as CefrLevel,
      title: 'Simple Self-Introduction',
      titleTamil: 'எளிய சுய அறிமுகம்',
      targetSentence: 'Hello, my name is Karthik and I want to improve my English every day.',
      tamilMeaning: 'வணக்கம், என் பெயர் கார்த்திக்; தினமும் என் ஆங்கிலத்தை மேம்படுத்த விரும்புகிறேன்.',
      tipEnglish: 'Pause briefly after "Hello" and speak at a calm, steady speed.',
      tipTamil: '"Hello" பிறகு ஒரு சிறிய இடைவெளி விட்டு, அமைதியான வேகத்தில் பேசுங்கள்.',
      keyWords: ['name', 'improve', 'English', 'every day'],
    },
    {
      slug: 'daily-shop-price',
      category: 'shopping',
      level: 'A1' as CefrLevel,
      title: 'Asking the Price Politely',
      titleTamil: 'விலையை மரியாதையாகக் கேட்டல்',
      targetSentence: 'Excuse me, could you please tell me the price of this shirt?',
      tamilMeaning: 'மன்னிக்கவும், இந்தச் சட்டையின் விலையைத் தயவுசெய்து சொல்ல முடியுமா?',
      tipEnglish: 'Use a gentle rising tone at the end of polite questions.',
      tipTamil: 'மரியாதையான கேள்வியின் முடிவில் மென்மையான தொனியில் பேசுங்கள்.',
      keyWords: ['excuse me', 'please', 'price'],
    },
    {
      slug: 'office-standup-update',
      category: 'office',
      level: 'B1' as CefrLevel,
      title: 'Morning Stand-up Update',
      titleTamil: 'காலை ஸ்டாண்ட்-அப் புதுப்பிப்பு',
      targetSentence: 'I completed the API development today, and testing is still pending.',
      tamilMeaning: 'நான் இன்று API உருவாக்கத்தை முடித்துவிட்டேன், சோதனை இன்னும் நிலுவையில் உள்ளது.',
      tipEnglish: 'Say "the API" and "is still pending" smoothly without rushing.',
      tipTamil: '"the API" மற்றும் "is still pending" ஆகியவற்றை அவசரப்படாமல் தெளிவாகச் சொல்லுங்கள்.',
      keyWords: ['completed', 'API', 'development', 'testing', 'pending'],
    },
    {
      slug: 'hr-interview-experience',
      category: 'hr-interview',
      level: 'B1' as CefrLevel,
      title: 'Describing Your Experience',
      titleTamil: 'உங்கள் அனுபவத்தை விளக்குதல்',
      targetSentence: 'I am a backend engineer with three years of experience building scalable APIs.',
      tamilMeaning: 'நான் விரிவாக்கக்கூடிய API-களை உருவாக்கும் மூன்று ஆண்டு அனுபவமுள்ள பின்தளப் பொறியாளர்.',
      tipEnglish: 'Emphasize "three years" and "scalable APIs" naturally.',
      tipTamil: '"three years" மற்றும் "scalable APIs" ஆகிய சொற்களில் இயல்பான அழுத்தம் கொடுங்கள்.',
      keyWords: ['backend', 'engineer', 'experience', 'scalable'],
    },
    {
      slug: 'tech-interview-index',
      category: 'tech-interview',
      level: 'B2' as CefrLevel,
      title: 'Explaining Database Indexing',
      titleTamil: 'Database Indexing விளக்குதல்',
      targetSentence: 'We removed the performance bottleneck by adding proper indexes in PostgreSQL.',
      tamilMeaning: 'PostgreSQL-இல் சரியான indexes சேர்ப்பதன் மூலம் செயல்திறன் தடையை நீக்கினோம்.',
      tipEnglish: 'Pronounce "bottleneck" clearly: BOT-tle-neck.',
      tipTamil: '"bottleneck" என்பதைத் தெளிவாக உச்சரியுங்கள்: பாட்டில்-நெக்.',
      keyWords: ['removed', 'performance', 'bottleneck', 'indexes'],
    },
  ];
  for (const sp of speakingData) {
    await prisma.speakingExercise.upsert({
      where: { slug: sp.slug },
      update: sp,
      create: sp,
    });
  }

  // 10. Listening Exercises
  const listeningData = [
    {
      slug: 'listen-morning-greeting',
      title: 'Morning Coffee Greeting',
      titleTamil: 'காலை காபி உரையாடல்',
      difficulty: 'beginner',
      level: 'A1' as CefrLevel,
      type: 'meaning',
      audioScript: 'Good morning! Could I have a glass of warm water, please?',
      tamilTranslation: 'காலை வணக்கம்! எனக்கு ஒரு டம்ளர் வெதுவெதுப்பான தண்ணீர் கிடைக்குமா?',
      question: 'What did the speaker politely ask for?',
      options: ['A cup of coffee', 'A glass of warm water', 'A train ticket', 'The office address'],
      acceptedAnswers: ['A glass of warm water'],
      explanationTamil: 'பேசுபவர் "a glass of warm water" என்று வெதுவெதுப்பான தண்ணீர் கேட்டார்.',
    },
    {
      slug: 'listen-office-deadline',
      title: 'Team Meeting Deadline',
      titleTamil: 'குழுக் கூட்டக் காலக்கெடு',
      difficulty: 'intermediate',
      level: 'B1' as CefrLevel,
      type: 'comprehension',
      audioScript: 'We need to resolve the login bug before Friday because the client review is scheduled at 3 PM.',
      tamilTranslation: 'வெள்ளிக்கிழமை மாலை 3 மணிக்கு வாடிக்கையாளர் மதிப்பாய்வு உள்ளதால், அதற்கு முன் login பிழையைத் தீர்க்க வேண்டும்.',
      question: 'When is the client review scheduled?',
      options: ['Monday at 10 AM', 'Wednesday at 2 PM', 'Friday at 3 PM', 'Saturday morning'],
      acceptedAnswers: ['Friday at 3 PM'],
      explanationTamil: 'வாடிக்கையாளர் மதிப்பாய்வு வெள்ளிக்கிழமை மாலை 3 மணிக்கு (Friday at 3 PM) திட்டமிடப்பட்டுள்ளது.',
    },
    {
      slug: 'listen-dictation-practice',
      title: 'Short Sentence Dictation',
      titleTamil: 'வாக்கியத்தைக் கேட்டு எழுதுதல்',
      difficulty: 'beginner',
      level: 'A1' as CefrLevel,
      type: 'dictation',
      audioScript: 'I practice English every day to speak confidently.',
      tamilTranslation: 'நம்பிக்கையுடன் பேச நான் தினமும் ஆங்கிலம் பயிற்சி செய்கிறேன்.',
      question: 'Type the exact sentence you heard.',
      options: [],
      acceptedAnswers: ['I practice English every day to speak confidently'],
      explanationTamil: 'முழு வாக்கியம்: I practice English every day to speak confidently.',
    },
  ];
  for (const ls of listeningData) {
    await prisma.listeningExercise.upsert({
      where: { slug: ls.slug },
      update: ls,
      create: ls,
    });
  }

  // 11. Achievements
  const achievements = [
    { slug: 'first-word', title: 'First Step', titleTamil: 'முதல் அடி', description: 'Learned your very first English word.', icon: 'Sparkles', xpBonus: 15, criteria: { wordsIntroduced: 1 } },
    { slug: 'vocab-25', title: 'Word Builder', titleTamil: 'சொல் வளம்', description: 'Introduced 25 vocabulary words.', icon: 'BookOpen', xpBonus: 50, criteria: { wordsIntroduced: 25 } },
    { slug: 'first-lesson', title: 'Grammar Starter', titleTamil: 'இலக்கணத் தொடக்கம்', description: 'Completed your first lesson.', icon: 'GraduationCap', xpBonus: 30, criteria: { lessonsCompleted: 1 } },
    { slug: 'first-speech', title: 'Brave Speaker', titleTamil: 'தைரியமான பேச்சாளர்', description: 'Completed a speaking practice exercise.', icon: 'Mic', xpBonus: 30, criteria: { speakingSessions: 1 } },
    { slug: 'streak-3', title: '3-Day Consistency', titleTamil: '3-நாள் தொடர்ச்சி', description: 'Maintained a 3-day learning streak.', icon: 'Flame', xpBonus: 40, criteria: { streak: 3 } },
    { slug: 'streak-7', title: 'Weekly Champion', titleTamil: 'வாராந்திரச் சாதனையாளர்', description: 'Maintained a 7-day learning streak.', icon: 'Trophy', xpBonus: 100, criteria: { streak: 7 } },
    { slug: 'xp-250', title: 'Rising Learner', titleTamil: 'வளரும் மாணவர்', description: 'Earned 250 total XP.', icon: 'Award', xpBonus: 50, criteria: { totalXp: 250 } },
  ];
  for (const a of achievements) {
    await prisma.achievement.upsert({
      where: { slug: a.slug },
      update: a,
      create: a,
    });
  }

  // 12. Development fixture accounts (only when SEED_DEMO_USERS !== 'false')
  if (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_USERS !== 'false') {
    const adminPassword = await argon2.hash(process.env.DEMO_ADMIN_PASSWORD ?? 'Admin@12345');
    const admin = await prisma.user.upsert({
      where: { email: 'admin@negu.local' },
      update: {},
      create: {
        email: 'admin@negu.local',
        passwordHash: adminPassword,
        role: 'ADMIN',
        profile: {
          create: {
            fullName: 'Negu Administrator',
            nativeLanguage: 'Tamil',
            currentLevel: 'C1',
            primaryGoal: 'OFFICE_COMMUNICATION',
            onboardingCompleted: true,
          },
        },
        preference: { create: {} },
        progress: { create: {} },
        streak: { create: {} },
      },
    });
    console.log(`Fixture admin ready: ${admin.email} (dev-only)`);
  }

  console.log(`Seed complete! Curated validated vocabulary entries: ${vocabCount}`);
  console.log(`Grammar topics: ${grammarTopics.length}, Lessons: ${lessons.length}, Scenarios: ${scenarios.length}, Quizzes: ${quizzes.length}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
