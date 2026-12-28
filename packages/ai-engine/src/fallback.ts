import type { AiTutorStructuredResponse, CefrLevel } from '@negu/shared-types';
import { PROMPT_VERSION } from './prompts';

interface GrammarRule {
  pattern: RegExp;
  replace: (match: RegExpMatchArray, input: string) => string;
  explanation: string;
  tamilExplanation: string;
  incorrectSample: (match: RegExpMatchArray) => string;
  correctSample: (match: RegExpMatchArray) => string;
  tamilMeaning?: string;
  alternatives?: string[];
  vocab?: AiTutorStructuredResponse['newVocabulary'];
  followUp?: string;
}

const RULES: GrammarRule[] = [
  {
    pattern: /\bi\s+am\s+go\s+to\s+(the\s+)?office\s+yesterday\b/i,
    replace: () => 'I went to the office yesterday',
    incorrectSample: () => 'I am go to office yesterday',
    correctSample: () => 'I went to the office yesterday',
    explanation: 'Use the past tense "went" instead of "am go" because "yesterday" refers to the past. Add "the" before "office".',
    tamilExplanation:
      '"Yesterday" என்பது கடந்த காலத்தைக் குறிக்கிறது. அதனால் "am go" என்பதற்குப் பதிலாக "went" பயன்படுத்த வேண்டும். "office" என்பதற்கு முன் "the" சேர்ப்பது இயல்பான ஆங்கிலம்.',
    tamilMeaning: 'நான் நேற்று அலுவலகத்திற்குச் சென்றேன்.',
    alternatives: [
      'Yesterday, I went to the office.',
      'I worked from the office yesterday.',
    ],
    vocab: [
      { word: 'Yesterday', tamilMeaning: 'நேற்று', example: 'I met my friend yesterday.', partOfSpeech: 'adverb' },
      { word: 'Went', tamilMeaning: 'சென்றேன் / சென்றது', example: 'She went home early.', partOfSpeech: 'verb' },
      { word: 'Office', tamilMeaning: 'அலுவலகம்', example: 'My office is near the station.', partOfSpeech: 'noun' },
    ],
    followUp: 'What did you do at the office yesterday?',
  },
  {
    pattern: /\btoday\s+i\s+completed\s+api\s+and\s+testing\s+(is\s+)?pending\b/i,
    replace: () => 'I completed the API development today, and testing is still pending',
    incorrectSample: () => 'Today I completed API and testing pending',
    correctSample: () => 'I completed the API development today, and testing is still pending',
    explanation:
      'Add the article "the" before "API" and include the linking verb "is" before "pending" to make a complete, professional sentence.',
    tamilExplanation:
      'அலுவலகப் பேச்சில் "API" முன் "the" சேர்த்து, "testing pending" என்பதற்குப் பதிலாக "testing is still pending" என்று முழு வாக்கியமாகக் கூறுவது தொழில்முறை (professional) ஆங்கிலம்.',
    tamilMeaning: 'நான் இன்று API உருவாக்கத்தை முடித்துவிட்டேன், சோதனை (testing) இன்னும் நிலுவையில் உள்ளது.',
    alternatives: [
      'I finished the API work today. Testing is pending.',
      'Today I wrapped up the API changes, and QA testing is next.',
    ],
    vocab: [
      { word: 'Complete', tamilMeaning: 'முடித்தல்', example: 'I completed the task before lunch.', partOfSpeech: 'verb' },
      { word: 'Pending', tamilMeaning: 'நிலுவையில் உள்ள', example: 'Two reviews are still pending.', partOfSpeech: 'adjective' },
      { word: 'Development', tamilMeaning: 'உருவாக்கம் / மேம்பாடு', example: 'Backend development is on track.', partOfSpeech: 'noun' },
    ],
    followUp: 'When do you plan to finish testing the API?',
  },
  {
    pattern: /\bi\s+didn'?t\s+went\b/i,
    replace: (_m, s) => s.replace(/\bi\s+didn'?t\s+went\b/i, "I didn't go"),
    incorrectSample: () => "didn't went",
    correctSample: () => "didn't go",
    explanation: 'After "didn\'t" (did not), always use the base form of the verb ("go"), not the past tense ("went").',
    tamilExplanation:
      '"didn\'t" (did not) வந்த பிறகு எப்போதும் வினைச்சொல்லின் அடிப்படை வடிவத்தை ("go") மட்டுமே பயன்படுத்த வேண்டும்; "went" பயன்படுத்தக் கூடாது.',
    vocab: [
      { word: 'Base form', tamilMeaning: 'அடிப்படை வடிவம்', example: 'Use the base form after did not.', partOfSpeech: 'noun' },
      { word: 'Attend', tamilMeaning: 'கலந்துகொள்ளுதல்', example: "I didn't attend the meeting.", partOfSpeech: 'verb' },
    ],
    followUp: 'Where did you go instead?',
  },
  {
    pattern: /\bi\s+am\s+having\s+(a\s+)?doubt\b/i,
    replace: (_m, s) => s.replace(/\bi\s+am\s+having\s+(a\s+)?doubt\b/i, 'I have a question'),
    incorrectSample: () => 'I am having doubt',
    correctSample: () => 'I have a question',
    explanation:
      'In natural global English, say "I have a question" (instead of "having doubt") when you want clarification. Indian English accepts "doubt", though "question" is clearer internationally.',
    tamilExplanation:
      'நீங்கள் விளக்கம் கேட்கும்போது "I am having doubt" என்பதைவிட "I have a question" அல்லது "I have a small doubt" என்பது தெளிவான, இயல்பான ஆங்கிலம்.',
    alternatives: ['Could you please clarify this?', 'I have a quick question about this.'],
    vocab: [
      { word: 'Clarify', tamilMeaning: 'தெளிவுபடுத்துதல்', example: 'Could you clarify this requirement?', partOfSpeech: 'verb' },
      { word: 'Question', tamilMeaning: 'கேள்வி', example: 'That is a great question.', partOfSpeech: 'noun' },
    ],
    followUp: 'What question would you like me to clarify?',
  },
  {
    pattern: /\b(he|she|it)\s+go\b/i,
    replace: (m, s) => s.replace(/\b(he|she|it)\s+go\b/i, `${m[1]} goes`),
    incorrectSample: (m) => `${m[1]} go`,
    correctSample: (m) => `${m[1]} goes`,
    explanation: 'For third-person singular subjects (he, she, it) in the simple present tense, add "-es" to "go" -> "goes".',
    tamilExplanation:
      'He, She, It போன்ற ஒருமைப் பெயர்ச்சொற்களுடன் நிகழ்காலத்தில் (Simple Present) "go" என்பதற்குப் பதிலாக "goes" பயன்படுத்த வேண்டும்.',
    vocab: [
      { word: 'Usually', tamilMeaning: 'வழக்கமாக', example: 'He usually goes by bus.', partOfSpeech: 'adverb' },
      { word: 'Schedule', tamilMeaning: 'கால அட்டவணை', example: 'She checks her schedule every morning.', partOfSpeech: 'noun' },
    ],
    followUp: 'How often does this happen in your daily routine?',
  },
  {
    pattern: /\b(he|she|it)\s+work\b/i,
    replace: (m, s) => s.replace(/\b(he|she|it)\s+work\b/i, `${m[1]} works`),
    incorrectSample: (m) => `${m[1]} work`,
    correctSample: (m) => `${m[1]} works`,
    explanation: 'In simple present tense with he/she/it, add "-s" to the verb: "works".',
    tamilExplanation:
      'He, She, It வரும்போது Simple Present tense-இல் வினைச்சொல்லுடன் "-s" சேர்க்க வேண்டும் ("work" → "works").',
    vocab: [
      { word: 'Colleague', tamilMeaning: 'சக ஊழியர்', example: 'My colleague works on the frontend team.', partOfSpeech: 'noun' },
    ],
    followUp: 'What kind of work do you do every day?',
  },
  {
    pattern: /\bmore\s+better\b/i,
    replace: (_m, s) => s.replace(/\bmore\s+better\b/i, 'much better'),
    incorrectSample: () => 'more better',
    correctSample: () => 'much better',
    explanation: '"Better" is already a comparative word, so do not use "more" before it. Say "better" or "much better".',
    tamilExplanation:
      '"Better" என்பதே ஒப்பீட்டுச் சொல் (comparative) ஆகும். அதனால் அதற்கு முன் "more" சேர்க்கக் கூடாது; "much better" என்று கூறுங்கள்.',
    vocab: [
      { word: 'Improve', tamilMeaning: 'மேம்படுத்துதல்', example: 'Your English is getting much better.', partOfSpeech: 'verb' },
    ],
    followUp: 'What helped you improve the most this week?',
  },
  {
    pattern: /\breturn\s+back\b/i,
    replace: (_m, s) => s.replace(/\breturn\s+back\b/i, 'return'),
    incorrectSample: () => 'return back',
    correctSample: () => 'return',
    explanation: '"Return" already means "go back" or "come back", so adding "back" is unnecessary.',
    tamilExplanation:
      '"Return" என்ற சொல்லிலேயே "திரும்பி" என்ற அர்த்தம் உள்ளது. எனவே "return back" என்பதற்குப் பதிலாக "return" மட்டுமே போதும்.',
    vocab: [
      { word: 'Return', tamilMeaning: 'திரும்புதல்', example: 'I will return by 6 PM.', partOfSpeech: 'verb' },
    ],
    followUp: 'What time do you usually return home?',
  },
  {
    pattern: /\bi\s+am\s+go\b/i,
    replace: (_m, s) => s.replace(/\bi\s+am\s+go\b/i, 'I am going'),
    incorrectSample: () => 'I am go',
    correctSample: () => 'I am going',
    explanation: 'After "am", use the "-ing" form ("going") for an action happening now, or drop "am" ("I go") for a habit.',
    tamilExplanation:
      '"am" பிறகு இப்போது நடக்கும் செயலுக்கு "going" பயன்படுத்த வேண்டும். வழக்கமாகச் செய்யும் செயலுக்கு "I go" என்று சொல்லுங்கள்.',
    vocab: [
      { word: 'Currently', tamilMeaning: 'தற்போது', example: 'I am currently going to the market.', partOfSpeech: 'adverb' },
    ],
    followUp: 'Where are you going today?',
  },
];

const TANGLISH_MAP: Array<{ match: RegExp; english: string; tamil: string; explanation: string; vocab: AiTutorStructuredResponse['newVocabulary'] }> = [
  {
    match: /epdi\s+iruk/i,
    english: 'How are you?',
    tamil: 'நீங்கள் எப்படி இருக்கிறீர்கள்?',
    explanation: 'In everyday spoken English, greet friends politely with "How are you?" or "How are you doing?"',
    vocab: [
      { word: 'Doing well', tamilMeaning: 'நலமாக இருக்கிறேன்', example: 'I am doing well, thank you.', partOfSpeech: 'phrase' },
      { word: 'Greet', tamilMeaning: 'வரவேற்றல் / நலம் விசாரித்தல்', example: 'Always greet your teammates politely.', partOfSpeech: 'verb' },
    ],
  },
  {
    match: /enaku.*(help|udavi|udhavi).*venum|enakku.*(help|udavi)/i,
    english: 'I need your help.',
    tamil: 'எனக்கு உன்னுடைய உதவி தேவை.',
    explanation: 'Use "I need your help" for direct requests or "Could you please help me?" for polite requests.',
    vocab: [
      { word: 'Assist', tamilMeaning: 'உதவுதல்', example: 'Could you assist me with this task?', partOfSpeech: 'verb' },
      { word: 'Support', tamilMeaning: 'ஆதரவு / உதவி', example: 'Thank you for your support.', partOfSpeech: 'noun' },
    ],
  },
  {
    match: /office.*po(ren|ne)|vela.*po(ren|ne)/i,
    english: 'I am going to the office.',
    tamil: 'நான் அலுவலகத்திற்குச் செல்கிறேன்.',
    explanation: 'For an action happening right now, use "I am going to..." followed by the destination.',
    vocab: [
      { word: 'Commute', tamilMeaning: 'பணிக்குப் பயணித்தல்', example: 'My daily commute takes 30 minutes.', partOfSpeech: 'verb' },
      { word: 'Reach', tamilMeaning: 'சென்றடைதல்', example: 'I will reach the office by 9 AM.', partOfSpeech: 'verb' },
    ],
  },
  {
    match: /english.*pesa.*aasa|english.*learn/i,
    english: 'I want to learn English and speak confidently.',
    tamil: 'நான் ஆங்கிலம் கற்று நம்பிக்கையுடன் பேச விரும்புகிறேன்.',
    explanation: 'Use "I want to + verb" to express your goal clearly and naturally.',
    vocab: [
      { word: 'Confidently', tamilMeaning: 'நம்பிக்கையுடன்', example: 'Practice every day to speak confidently.', partOfSpeech: 'adverb' },
      { word: 'Fluency', tamilMeaning: 'சரளமாகப் பேசும் திறன்', example: 'Fluency comes from regular practice.', partOfSpeech: 'noun' },
    ],
  },
];

export function generateRuleBasedTutorResponse(params: {
  message: string;
  level: CefrLevel;
}): AiTutorStructuredResponse {
  const original = params.message.trim();
  const hasTamilScript = /[\u0B80-\u0BFF]/.test(original);

  // 1. Check Tanglish patterns
  for (const t of TANGLISH_MAP) {
    if (t.match.test(original)) {
      return {
        originalSentence: original,
        correctedSentence: t.english,
        isGrammaticallyCorrect: true,
        tamilMeaning: t.tamil,
        simpleExplanation: `${t.explanation} (Rule-based offline tutor mode.)`,
        tamilExplanation: `நீங்கள் Tanglish-இல் கேட்ட வாக்கியத்தின் இயல்பான ஆங்கில வடிவம்: "${t.english}". ${t.explanation}`,
        mistakes: [],
        alternativeSentences: [t.english],
        newVocabulary: t.vocab,
        followUpQuestion: 'Can you try writing one more sentence about your day in English?',
        providerUsed: 'fallback',
        promptVersion: PROMPT_VERSION,
      };
    }
  }

  // 2. Check Tamil script input
  if (hasTamilScript) {
    return {
      originalSentence: original,
      correctedSentence: 'Please translate this sentence using the Dictionary or enable Ollama AI for live translation.',
      isGrammaticallyCorrect: true,
      tamilMeaning: original,
      simpleExplanation:
        'You wrote in Tamil! Full AI translation requires Ollama or a cloud provider to be enabled. Meanwhile, try typing your answer in English or explore the Sentence Formation module.',
      tamilExplanation:
        'நீங்கள் தமிழில் எழுதியுள்ளீர்கள்! நேரடி AI மொழிபெயர்ப்பிற்கு Ollama AI-ஐ இயக்கவும். அதுவரை, உங்கள் வாக்கியத்தை ஆங்கிலத்தில் முயற்சி செய்து பாருங்கள்; நான் இலக்கணத் திருத்தங்களை உடனே வழங்குவேன்.',
      mistakes: [],
      alternativeSentences: [
        'I want to practice English today.',
        'Could you help me say this in English?',
      ],
      newVocabulary: [
        { word: 'Practice', tamilMeaning: 'பயிற்சி செய்தல்', example: 'I practice English every morning.', partOfSpeech: 'verb' },
        { word: 'Translate', tamilMeaning: 'மொழிபெயர்த்தல்', example: 'Can you translate this sentence?', partOfSpeech: 'verb' },
      ],
      followUpQuestion: 'Try expressing the same idea in simple English — what words would you use?',
      providerUsed: 'fallback',
      promptVersion: PROMPT_VERSION,
    };
  }

  // 3. Apply English grammar correction rules
  const mistakes: AiTutorStructuredResponse['mistakes'] = [];
  let corrected = original;
  let customMeaning = '';
  let customAlternatives: string[] = [];
  let customVocab: AiTutorStructuredResponse['newVocabulary'] = [];
  let customFollowUp = '';
  const explanations: string[] = [];
  const tamilExplanations: string[] = [];

  for (const rule of RULES) {
    const match = corrected.match(rule.pattern);
    if (match) {
      corrected = rule.replace(match, corrected);
      mistakes.push({
        incorrect: rule.incorrectSample(match),
        correct: rule.correctSample(match),
        type: 'grammar',
        explanation: rule.explanation,
        tamilExplanation: rule.tamilExplanation,
      });
      explanations.push(rule.explanation);
      tamilExplanations.push(rule.tamilExplanation);
      if (rule.tamilMeaning && !customMeaning) customMeaning = rule.tamilMeaning;
      if (rule.alternatives) customAlternatives.push(...rule.alternatives);
      if (rule.vocab) customVocab.push(...rule.vocab);
      if (rule.followUp && !customFollowUp) customFollowUp = rule.followUp;
    }
  }

  // Basic punctuation & capitalization polish
  if (corrected.length > 0 && /^[a-z]/.test(corrected)) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
  }
  if (corrected.length > 0 && !/[.!?]$/.test(corrected)) {
    corrected = `${corrected}.`;
  }

  const isCorrect = mistakes.length === 0;

  return {
    originalSentence: original,
    correctedSentence: corrected,
    isGrammaticallyCorrect: isCorrect,
    tamilMeaning:
      customMeaning ||
      (isCorrect
        ? 'உங்கள் வாக்கியம் இலக்கணப்படி நன்றாக உள்ளது!'
        : 'திருத்தப்பட்ட ஆங்கில வாக்கியத்தைக் கீழே பாருங்கள்.'),
    simpleExplanation: isCorrect
      ? 'Great job! Your sentence looks clear in our offline grammar check. Note: full conversational feedback is available when Ollama or a cloud AI provider is connected.'
      : explanations.join(' '),
    tamilExplanation: isCorrect
      ? 'சபாஷ்! அடிப்படை இலக்கணச் சரிபார்ப்பில் பிழைகள் இல்லை. மேலும் இயல்பான உரையாடல் பயிற்சிக்கு Ollama AI-ஐ இணைக்கலாம்.'
      : tamilExplanations.join(' '),
    mistakes,
    alternativeSentences:
      customAlternatives.length > 0
        ? Array.from(new Set(customAlternatives)).slice(0, 3)
        : [corrected],
    newVocabulary:
      customVocab.length > 0
        ? customVocab.slice(0, 5)
        : [
            { word: 'Confident', tamilMeaning: 'தன்னம்பிக்கையான', example: 'I feel confident speaking English today.', partOfSpeech: 'adjective' },
            { word: 'Habit', tamilMeaning: 'பழக்கம்', example: 'Daily reading is a good habit.', partOfSpeech: 'noun' },
          ],
    followUpQuestion:
      customFollowUp || 'Great effort! Can you write one more sentence about what you want to learn next?',
    providerUsed: 'fallback',
    promptVersion: PROMPT_VERSION,
  };
}
