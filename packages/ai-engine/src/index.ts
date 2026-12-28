import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateText } from 'ai';
import type { AiProviderType, AiTutorStructuredResponse, CefrLevel } from '@negu/shared-types';
import { aiTutorStructuredResponseSchema } from '@negu/validation';
import { generateRuleBasedTutorResponse } from './fallback';
import { buildTutorPrompt, NEGU_TUTOR_SYSTEM_PROMPT, PROMPT_VERSION, sanitizeForPrompt } from './prompts';

export { PROMPT_VERSION, NEGU_TUTOR_SYSTEM_PROMPT } from './prompts';
export { generateRuleBasedTutorResponse } from './fallback';

export interface AiEngineConfig {
  provider: AiProviderType;
  ollamaBaseUrl?: string;
  ollamaModel?: string;
  cloudBaseUrl?: string;
  cloudApiKey?: string;
  cloudModel?: string;
  timeoutMs?: number;
  maxOutputTokens?: number;
}

export interface AiProviderStatus {
  configuredProvider: AiProviderType;
  available: boolean;
  activeProvider: AiProviderType;
  model: string | null;
  availableModels: string[];
  note: string;
}

export interface TutorRequest {
  message: string;
  level: CefrLevel;
  mode: string;
  knownWords?: string[];
}

export interface AiTutorProvider {
  readonly type: AiProviderType;
  checkAvailability(): Promise<AiProviderStatus>;
  generateStructuredResponse(request: TutorRequest): Promise<AiTutorStructuredResponse>;
}

function extractJsonObject(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    return text.slice(start, end + 1);
  }
  return text;
}

class FallbackTutorProvider implements AiTutorProvider {
  readonly type: AiProviderType = 'fallback';

  async checkAvailability(): Promise<AiProviderStatus> {
    return {
      configuredProvider: 'fallback',
      available: true,
      activeProvider: 'fallback',
      model: 'rule-based-v1',
      availableModels: ['rule-based-v1'],
      note: 'Using built-in rule-based Tamil/English/Tanglish tutor. Configure Ollama or a free-tier cloud provider for generative AI coaching.',
    };
  }

  async generateStructuredResponse(request: TutorRequest): Promise<AiTutorStructuredResponse> {
    return generateRuleBasedTutorResponse({
      message: sanitizeForPrompt(request.message),
      level: request.level,
    });
  }
}

class OpenAiCompatibleTutorProvider implements AiTutorProvider {
  constructor(
    public readonly type: AiProviderType,
    private readonly baseUrl: string,
    private readonly modelName: string,
    private readonly apiKey: string,
    private readonly timeoutMs: number,
    private readonly maxOutputTokens: number,
  ) {}

  async checkAvailability(): Promise<AiProviderStatus> {
    if (!this.modelName) {
      return {
        configuredProvider: this.type,
        available: false,
        activeProvider: 'fallback',
        model: null,
        availableModels: [],
        note: `No model configured for ${this.type}. Falling back to rule-based tutor.`,
      };
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const url =
        this.type === 'ollama'
          ? `${this.baseUrl.replace(/\/+$/, '')}/api/tags`
          : `${this.baseUrl.replace(/\/+$/, '')}/models`;

      const res = await fetch(url, {
        signal: controller.signal,
        headers: this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : undefined,
      });
      clearTimeout(timer);

      if (!res.ok) {
        return {
          configuredProvider: this.type,
          available: false,
          activeProvider: 'fallback',
          model: this.modelName,
          availableModels: [],
          note: `${this.type} endpoint responded with HTTP ${res.status}. Using rule-based fallback.`,
        };
      }

      const data = (await res.json()) as {
        models?: Array<{ name?: string }>;
        data?: Array<{ id?: string }>;
      };
      const models =
        data.models?.map((m) => m.name ?? '').filter(Boolean) ??
        data.data?.map((m) => m.id ?? '').filter(Boolean) ??
        [];

      return {
        configuredProvider: this.type,
        available: true,
        activeProvider: this.type,
        model: this.modelName,
        availableModels: models,
        note: `${this.type} is reachable and ready.`,
      };
    } catch {
      return {
        configuredProvider: this.type,
        available: false,
        activeProvider: 'fallback',
        model: this.modelName,
        availableModels: [],
        note: `${this.type} is not reachable right now. Using rule-based fallback automatically.`,
      };
    }
  }

  async generateStructuredResponse(request: TutorRequest): Promise<AiTutorStructuredResponse> {
    if (!this.modelName) {
      return generateRuleBasedTutorResponse({
        message: sanitizeForPrompt(request.message),
        level: request.level,
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const apiBase =
        this.type === 'ollama'
          ? `${this.baseUrl.replace(/\/+$/, '')}/v1`
          : this.baseUrl.replace(/\/+$/, '');

      const client = createOpenAICompatible({
        name: this.type,
        baseURL: apiBase,
        apiKey: this.apiKey || 'ollama',
      });

      const prompt = buildTutorPrompt({
        message: sanitizeForPrompt(request.message),
        level: request.level,
        mode: request.mode,
        knownWords: request.knownWords,
      });

      const { text } = await generateText({
        model: client(this.modelName),
        system: NEGU_TUTOR_SYSTEM_PROMPT,
        prompt,
        maxTokens: this.maxOutputTokens,
        temperature: 0.3,
        abortSignal: controller.signal,
      });

      const raw = JSON.parse(extractJsonObject(text));
      const parsed = aiTutorStructuredResponseSchema.parse(raw);

      return {
        ...parsed,
        providerUsed: this.type,
        promptVersion: PROMPT_VERSION,
      };
    } catch {
      // Graceful fallback when provider is offline, times out, or returns invalid schema
      return generateRuleBasedTutorResponse({
        message: sanitizeForPrompt(request.message),
        level: request.level,
      });
    } finally {
      clearTimeout(timer);
    }
  }
}

export function createAiTutorProvider(config: AiEngineConfig): AiTutorProvider {
  const timeoutMs = config.timeoutMs ?? 60000;
  const maxOutputTokens = config.maxOutputTokens ?? 1024;

  if (config.provider === 'ollama' && config.ollamaBaseUrl) {
    return new OpenAiCompatibleTutorProvider(
      'ollama',
      config.ollamaBaseUrl,
      config.ollamaModel ?? '',
      'ollama',
      timeoutMs,
      maxOutputTokens,
    );
  }

  if (config.provider === 'openai-compatible' && config.cloudBaseUrl && config.cloudApiKey) {
    return new OpenAiCompatibleTutorProvider(
      'openai-compatible',
      config.cloudBaseUrl,
      config.cloudModel ?? '',
      config.cloudApiKey,
      timeoutMs,
      maxOutputTokens,
    );
  }

  return new FallbackTutorProvider();
}
