import type {
  AgentBrainConfig,
  RetrieveOptions,
  RetrieveResult,
  HealthCheckResult
} from './types';
import { KnowcoreError } from './errors';

/**
 * AgentBrain - Official Knowcore SDK client
 * 
 * Retrieve relevant context from your Knowledge Core to power AI agents.
 */
export class AgentBrain {
  private readonly apiKey: string;
  private readonly kcId?: string;
  private readonly baseUrl: string;
  private readonly timeout: number;
  private readonly maxRetries: number;

  /**
   * Create a new AgentBrain client
   * 
   * @param config - Configuration object or API key string
   * @example
   * ```typescript
   * // KC-scoped key (recommended)
   * const brain = new AgentBrain({ apiKey: 'kc_live_...' });
   * 
   * // Multi-KC key
   * const brain = new AgentBrain({ 
   *   apiKey: 'kc_live_...', 
   *   kcId: 'your-kc-id' 
   * });
   * ```
   */
  constructor(config: AgentBrainConfig | string) {
    if (typeof config === 'string') {
      config = { apiKey: config };
    }

    if (!config.apiKey) {
      throw new KnowcoreError('API key is required', {
        code: 'MISSING_API_KEY'
      });
    }

    if (!config.apiKey.startsWith('kc_live_')) {
      throw new KnowcoreError(
        'Invalid API key format. Must start with "kc_live_"',
        { code: 'INVALID_API_KEY_FORMAT' }
      );
    }

    this.apiKey = config.apiKey;
    this.kcId = config.kcId;
    this.baseUrl = config.baseUrl?.replace(/\/$/, '') || 'https://www.knowcore.ai';
    this.timeout = config.timeout || 10000;
    this.maxRetries = config.maxRetries ?? 3;
  }

  /**
   * Retrieve relevant context chunks from your Knowledge Core
   * 
   * Use this to fetch context for RAG or to inject into your agent's prompts.
   * Fast (~1-2s) compared to query endpoint (~10s).
   * 
   * @param query - Search query describing what you need
   * @param options - Retrieval options
   * @returns Retrieved chunks with relevance scores
   * @throws {KnowcoreError} On API errors
   * 
   * @example
   * ```typescript
   * const result = await brain.retrieve('customer preferences', { 
   *   topK: 3,
   *   minScore: 0.5 
   * });
   * 
   * for (const chunk of result.chunks) {
   *   console.log(`${chunk.metadata.title}: ${chunk.text}`);
   * }
   * ```
   */
  async retrieve(query: string, options: RetrieveOptions = {}): Promise<RetrieveResult> {
    if (!query || typeof query !== 'string') {
      throw new KnowcoreError('Query must be a non-empty string', {
        code: 'INVALID_QUERY'
      });
    }

    const topK = Math.min(Math.max(options.topK ?? 5, 1), 20);
    const minScore = options.minScore ?? 0.3;

    const body: Record<string, any> = {
      query,
      options: { top_k: topK, min_score: minScore }
    };

    // Add kc_id for multi-KC keys
    if (this.kcId) {
      body.kc_id = this.kcId;
    }

    return this.requestWithRetry<RetrieveResult>('/api/v1/retrieve', body);
  }

  /**
   * Quick health check to verify connectivity
   * 
   * @returns Health check result with KC info if successful
   * @example
   * ```typescript
   * const health = await brain.healthCheck();
   * if (health.ok) {
   *   console.log(`Connected to ${health.kc?.name}`);
   * }
   * ```
   */
  async healthCheck(): Promise<HealthCheckResult> {
    try {
      const result = await this.retrieve('health-check-test', { topK: 1 });
      return {
        ok: true,
        kc: result.kc,
        totalChunks: result.metadata?.totalChunks
      };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Make an HTTP request to the Knowcore API
   */
  private async request<T>(
    endpoint: string,
    body?: Record<string, any>
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: body ? 'POST' : 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-SDK-Version': '1.0.0'
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      // Handle HTTP errors
      if (!response.ok) {
        const text = await response.text();
        let errorData: any;
        
        try {
          errorData = JSON.parse(text);
        } catch {
          errorData = { message: text };
        }

        throw new KnowcoreError(
          errorData.error?.message || errorData.message || `HTTP ${response.status}`,
          {
            statusCode: response.status,
            code: errorData.error?.code,
            retryable: response.status >= 500 || response.status === 429
          }
        );
      }

      const data = await response.json();

      // Handle API-level errors
      if (data.error) {
        throw new KnowcoreError(data.error.message || 'API error', {
          code: data.error.code,
          retryable: false
        });
      }

      return data as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof KnowcoreError) {
        throw error;
      }

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new KnowcoreError(
            `Request timeout after ${this.timeout}ms`,
            { code: 'TIMEOUT', retryable: true }
          );
        }
        throw new KnowcoreError(error.message, { retryable: true });
      }

      throw new KnowcoreError('Unknown error', { retryable: true });
    }
  }

  /**
   * Make a request with automatic retry logic
   */
  private async requestWithRetry<T>(
    endpoint: string,
    body?: Record<string, any>,
    attempt: number = 1
  ): Promise<T> {
    try {
      return await this.request<T>(endpoint, body);
    } catch (error) {
      if (error instanceof KnowcoreError && error.retryable && attempt < this.maxRetries) {
        // Exponential backoff: 100ms, 200ms, 400ms
        const delay = 100 * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.requestWithRetry<T>(endpoint, body, attempt + 1);
      }
      throw error;
    }
  }
}
