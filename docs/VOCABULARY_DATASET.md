# Vocabulary Dataset Strategy & Attribution

## Current Validated Baseline
- **48** carefully curated English-Tamil vocabulary words across `data/vocabulary/core-a1.json` (25), `data/vocabulary/core-a2-b1.json` (15), and `data/vocabulary/professional-b2-c1.json` (8).
- Every record includes Tamil meaning, English definition, IPA, Tamil pronunciation approximation, part of speech, provisional CEFR label, syllables, stress, synonyms/antonyms, collocations, word forms, bilingual examples, category, and source license metadata.
- License: Original CC0-1.0 educational content authored for Negu English.

## Expansion Workflow (Toward 1,000 → 5,000+ Words)
1. Evaluate open-licensed sources (Wiktionary, WordNet, Tatoeba, public-domain frequency lists) and verify attribution requirements before import.
2. Prepare a JSON array conforming to `createVocabularySchema`.
3. Run: `pnpm exec tsx scripts/import-vocabulary.ts path/to/words.json`.
4. New entries enter as `PENDING_REVIEW` and appear in the Admin review queue before becoming part of the approved curriculum.
