import { describe, expect, it } from 'vitest';
import { aiTutorStructuredResponseSchema } from '@negu/validation';
import { createAiTutorProvider, generateRuleBasedTutorResponse, PROMPT_VERSION } from './index';

describe('AI Engine Fallback & Schema Validation', () => {
  it('corrects the classic Tamil learner tense mistake with Tamil explanation', () => {
    const res = generateRuleBasedTutorResponse({
      message: 'I am go to office yesterday.',
      level: 'A1',
    });

    expect(res.isGrammaticallyCorrect).toBe(false);
    expect(res.correctedSentence).toBe('I went to the office yesterday.');
    expect(res.tamilMeaning).toContain('நேற்று');
    expect(res.newVocabulary.length).toBeGreaterThanOrEqual(2);
    expect(res.providerUsed).toBe('fallback');
    expect(res.promptVersion).toBe(PROMPT_VERSION);

    const validated = aiTutorStructuredResponseSchema.safeParse(res);
    expect(validated.success).toBe(true);
  });

  it('corrects developer stand-up sentence cleanly', () => {
    const res = generateRuleBasedTutorResponse({
      message: 'Today I completed API and testing pending',
      level: 'B1',
    });
    expect(res.isGrammaticallyCorrect).toBe(false);
    expect(res.correctedSentence).toContain('API development');
    expect(res.correctedSentence).toContain('is still pending');
  });

  it('supports Tanglish input', () => {
    const res = generateRuleBasedTutorResponse({
      message: 'enaku help venum',
      level: 'ABSOLUTE_BEGINNER',
    });
    expect(res.correctedSentence).toBe('I need your help.');
    expect(res.tamilMeaning).toContain('உதவி');
  });

  it('works cleanly when created with fallback provider', async () => {
    const provider = createAiTutorProvider({ provider: 'fallback' });
    const status = await provider.checkAvailability();
    expect(status.available).toBe(true);
    expect(status.activeProvider).toBe('fallback');

    const res = await provider.generateStructuredResponse({
      message: "I didn't went to office",
      level: 'A2',
      mode: 'tutor',
    });
    expect(res.correctedSentence).toBe("I didn't go to office.");
  });
});
