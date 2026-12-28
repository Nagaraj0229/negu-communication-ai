import type { CefrLevel } from '@negu/shared-types';

export interface CuratedVocabCategory {
  slug: string;
  name: string;
  nameTamil: string;
  description: string;
  icon: string;
  sortOrder: number;
}

export interface CuratedVocabItem {
  word: string;
  lemma: string;
  partOfSpeech: string;
  level: CefrLevel;
  tamilMeaning: string;
  englishDefinition: string;
  ipa: string;
  tamilPronunciation: string;
  syllables?: string;
  stress?: string;
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  wordForms: Record<string, string>;
  usageNotes?: string;
  commonMistakes?: string;
  categorySlug: string;
  difficulty: number;
  examples: Array<{ english: string; tamil: string; context?: string }>;
}

export interface CuratedGrammarTopic {
  slug: string;
  title: string;
  titleTamil: string;
  level: CefrLevel;
  formula: string;
  englishExplanation: string;
  tamilExplanation: string;
  grammarRule: string;
  positiveExamples: Array<{ english: string; tamil: string }>;
  negativeExamples: Array<{ english: string; tamil: string }>;
  questionExamples: Array<{ english: string; tamil: string }>;
  commonMistakes: Array<{ wrong: string; right: string; tamilExplanation: string }>;
  speakingPrompt: string;
  sortOrder: number;
}

export const CEFR_CURRICULUM_OVERVIEW: Array<{
  code: CefrLevel;
  title: string;
  titleTamil: string;
  description: string;
  vocabMilestone: number;
  sortOrder: number;
}> = [
  {
    code: 'ABSOLUTE_BEGINNER',
    title: 'Absolute Beginner',
    titleTamil: 'முழு ஆரம்ப நிலை',
    description: 'Start from alphabet, everyday greetings, basic words, and simple sentences.',
    vocabMilestone: 200,
    sortOrder: 0,
  },
  {
    code: 'A1',
    title: 'A1 – Beginner',
    titleTamil: 'A1 – ஆரம்ப நிலை',
    description: 'Understand and use familiar everyday expressions and introduce yourself.',
    vocabMilestone: 600,
    sortOrder: 1,
  },
  {
    code: 'A2',
    title: 'A2 – Elementary',
    titleTamil: 'A2 – அடிப்படை நிலை',
    description: 'Handle daily routines, past events, future plans, shopping, and travel.',
    vocabMilestone: 1200,
    sortOrder: 2,
  },
  {
    code: 'B1',
    title: 'B1 – Intermediate',
    titleTamil: 'B1 – இடைநிலை',
    description: 'Express opinions, explain workplace updates, and hold longer conversations.',
    vocabMilestone: 2400,
    sortOrder: 3,
  },
  {
    code: 'B2',
    title: 'B2 – Upper Intermediate',
    titleTamil: 'B2 – மேல் இடைநிலை',
    description: 'Present ideas, handle interviews, negotiate, and explain complex topics.',
    vocabMilestone: 3600,
    sortOrder: 4,
  },
  {
    code: 'C1',
    title: 'C1 – Advanced',
    titleTamil: 'C1 – உயர் நிலை',
    description: 'Communicate fluently, persuasively, and naturally in professional settings.',
    vocabMilestone: 5000,
    sortOrder: 5,
  },
];

export const DEFAULT_VOCAB_CATEGORIES: CuratedVocabCategory[] = [
  { slug: 'daily-life', name: 'Daily Life', nameTamil: 'அன்றாட வாழ்க்கை', description: 'Essential everyday words.', icon: 'Sun', sortOrder: 1 },
  { slug: 'family', name: 'Family', nameTamil: 'குடும்பம்', description: 'Family members and home life.', icon: 'Users', sortOrder: 2 },
  { slug: 'food', name: 'Food', nameTamil: 'உணவு', description: 'Meals, cooking, and dining.', icon: 'Utensils', sortOrder: 3 },
  { slug: 'travel', name: 'Travel', nameTamil: 'பயணம்', description: 'Trips, directions, and transport.', icon: 'Plane', sortOrder: 4 },
  { slug: 'shopping', name: 'Shopping', nameTamil: 'கடை வாங்குதல்', description: 'Prices, payments, and stores.', icon: 'ShoppingBag', sortOrder: 5 },
  { slug: 'emotions', name: 'Emotions', nameTamil: 'உணர்வுகள்', description: 'Expressing feelings clearly.', icon: 'Heart', sortOrder: 6 },
  { slug: 'friends', name: 'Friends', nameTamil: 'நண்பர்கள்', description: 'Casual social conversations.', icon: 'Smile', sortOrder: 7 },
  { slug: 'education', name: 'Education', nameTamil: 'கல்வி', description: 'School, study, and learning.', icon: 'GraduationCap', sortOrder: 8 },
  { slug: 'technology', name: 'Technology', nameTamil: 'தொழில்நுட்பம்', description: 'Devices, internet, and software.', icon: 'Cpu', sortOrder: 9 },
  { slug: 'software-development', name: 'Software Development', nameTamil: 'மென்பொருள் உருவாக்கம்', description: 'Engineering, APIs, and code reviews.', icon: 'Code2', sortOrder: 10 },
  { slug: 'office', name: 'Office', nameTamil: 'அலுவலகம்', description: 'Workplace and meetings.', icon: 'Briefcase', sortOrder: 11 },
  { slug: 'interviews', name: 'Interviews', nameTamil: 'நேர்காணல்', description: 'HR and technical interviews.', icon: 'UserCheck', sortOrder: 12 },
  { slug: 'banking-finance', name: 'Banking & Finance', nameTamil: 'வங்கி & நிதி', description: 'Accounts, budgets, and savings.', icon: 'Landmark', sortOrder: 13 },
  { slug: 'health', name: 'Health', nameTamil: 'ஆரோக்கியம்', description: 'Wellness, clinics, and fitness.', icon: 'Activity', sortOrder: 14 },
  { slug: 'communication', name: 'Communication', nameTamil: 'தகவல் தொடர்பு', description: 'Speaking, listening, and clarity.', icon: 'MessageSquare', sortOrder: 15 },
  { slug: 'common-verbs', name: 'Common Verbs', nameTamil: 'பொதுவான வினைச்சொற்கள்', description: 'High-frequency action words.', icon: 'Zap', sortOrder: 16 },
  { slug: 'common-adjectives', name: 'Common Adjectives', nameTamil: 'பொதுவான பெயரடைகள்', description: 'Describing people and things.', icon: 'Sparkles', sortOrder: 17 },
  { slug: 'phrasal-verbs', name: 'Phrasal Verbs', nameTamil: 'சொற்றொடர் வினைகள்', description: 'Natural verb combinations.', icon: 'Layers', sortOrder: 18 },
  { slug: 'idioms', name: 'Idioms', nameTamil: 'மரபுத்தொடர்கள்', description: 'Everyday expressions and idioms.', icon: 'BookOpen', sortOrder: 19 },
  { slug: 'personal-development', name: 'Personal Development', nameTamil: 'தனிப்பட்ட வளர்ச்சி', description: 'Habits, mindset, and growth.', icon: 'TrendingUp', sortOrder: 20 },
  { slug: 'relationships', name: 'Relationships', nameTamil: 'உறவுகள்', description: 'Trust, respect, and teamwork.', icon: 'Handshake', sortOrder: 21 },
  { slug: 'sports', name: 'Sports', nameTamil: 'விளையாட்டு', description: 'Games, fitness, and teamwork.', icon: 'Trophy', sortOrder: 22 },
  { slug: 'transportation', name: 'Transportation', nameTamil: 'போக்குவரத்து', description: 'Buses, trains, and commuting.', icon: 'Bus', sortOrder: 23 },
  { slug: 'business', name: 'Business', nameTamil: 'வணிகம்', description: 'Clients, strategy, and deals.', icon: 'Building2', sortOrder: 24 },
  { slug: 'expressions', name: 'Everyday Expressions', nameTamil: 'அன்றாடச் சொற்றொடர்கள்', description: 'Polite phrases and responses.', icon: 'Quote', sortOrder: 25 },
];
