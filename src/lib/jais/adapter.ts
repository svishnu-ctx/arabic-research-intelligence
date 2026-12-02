/**
 * Jais Arabic-English Bilingual LLM Provider Adapter
 * Supports OpenAI-compatible hosted Jais endpoints (Core42 / Azure AI / Hugging Face)
 */

export interface JaisChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface JaisGenerateOptions {
  messages: JaisChatMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface JaisGenerateResult {
  content: string;
  model: string;
  latencyMs: number;
}

export class JaisProviderAdapter {
  private baseUrl: string;
  private apiKey: string;
  private defaultModel: string;

  constructor() {
    this.baseUrl = (process.env.JAIS_BASE_URL || 'https://api.core42.ai/v1').replace(/\/$/, '');
    this.apiKey = process.env.JAIS_API_KEY || '';
    this.defaultModel = process.env.JAIS_MODEL || 'jais-adapted-70b-chat';
  }

  public isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.length > 5);
  }

  public async generateResponse(options: JaisGenerateOptions): Promise<JaisGenerateResult> {
    if (!this.isConfigured()) {
      throw new Error('JAIS_API_KEY is not configured');
    }

    const {
      messages,
      model = this.defaultModel,
      temperature = 0.3,
      maxTokens = 1000,
      timeoutMs = 10000,
    } = options;

    const start = Date.now();
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Jais API error (${res.status}): ${errBody || res.statusText}`);
    }

    const data = await res.json();
    return {
      content: data.choices?.[0]?.message?.content || '',
      model,
      latencyMs: Date.now() - start,
    };
  }
}
