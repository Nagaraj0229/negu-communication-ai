import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const BRAND = {
  name: 'Negu English',
  tagline: 'Learn English. Speak Confidently.',
  taglineTamil: 'ஆங்கிலம் கற்றுக்கொள்ளுங்கள். நம்பிக்கையுடன் பேசுங்கள்.',
  primaryColor: '#4f46e5',
  successColor: '#10b981',
} as const;

export const LEVEL_LABELS: Record<string, { label: string; tamil: string; vocabTarget: number }> = {
  ABSOLUTE_BEGINNER: { label: 'Absolute Beginner', tamil: 'முழு ஆரம்ப நிலை', vocabTarget: 200 },
  A1: { label: 'A1 – Beginner', tamil: 'A1 – ஆரம்ப நிலை', vocabTarget: 600 },
  A2: { label: 'A2 – Elementary', tamil: 'A2 – அடிப்படை நிலை', vocabTarget: 1200 },
  B1: { label: 'B1 – Intermediate', tamil: 'B1 – இடைநிலை', vocabTarget: 2400 },
  B2: { label: 'B2 – Upper Intermediate', tamil: 'B2 – மேல் இடைநிலை', vocabTarget: 3600 },
  C1: { label: 'C1 – Advanced', tamil: 'C1 – உயர் நிலை', vocabTarget: 5000 },
};

export const XP_RULES = {
  LEARN_NEW_WORD: 5,
  REVIEW_WORD: 3,
  COMPLETE_GRAMMAR_LESSON: 20,
  COMPLETE_SPEAKING_PRACTICE: 15,
  COMPLETE_LISTENING_EXERCISE: 10,
  COMPLETE_QUIZ_PASS: 25,
  COMPLETE_CONVERSATION: 20,
  COMPLETE_DAILY_PLAN: 50,
} as const;
