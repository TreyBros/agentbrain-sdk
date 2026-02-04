import { AgentBrain } from '../src/client';
import { KnowcoreError } from '../src/errors';

// Mock fetch globally
global.fetch = jest.fn();

describe('AgentBrain', () => {
  const validApiKey = 'kc_live_test_key_12345';
  
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should create client with API key string', () => {
      const brain = new AgentBrain(validApiKey);
      expect(brain).toBeInstanceOf(AgentBrain);
    });

    it('should create client with config object', () => {
      const brain = new AgentBrain({ apiKey: validApiKey });
      expect(brain).toBeInstanceOf(AgentBrain);
    });

    it('should throw on missing API key', () => {
      expect(() => new AgentBrain('')).toThrow(KnowcoreError);
      expect(() => new AgentBrain({ apiKey: '' })).toThrow('API key is required');
    });

    it('should throw on invalid API key format', () => {
      expect(() => new AgentBrain('invalid_key')).toThrow('Invalid API key format');
    });

    it('should accept multi-KC config', () => {
      const brain = new AgentBrain({
        apiKey: validApiKey,
        kcId: 'test-kc-id'
      });
      expect(brain).toBeInstanceOf(AgentBrain);
    });
  });

  describe('retrieve', () => {
    it('should retrieve chunks successfully', async () => {
      const mockResponse = {
        chunks: [
          {
            id: 'chunk_1',
            text: 'Test content',
            score: 0.95,
            metadata: { title: 'Test Doc', source_id: 'doc_1', source_type: 'document' }
          }
        ],
        kc: { id: 'kc_1', name: 'Test KC' },
        metadata: { latencyMs: 100, totalChunks: 10 },
        query_embedding_tokens: 5
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const brain = new AgentBrain(validApiKey);
      const result = await brain.retrieve('test query');

      expect(result.chunks).toHaveLength(1);
      expect(result.chunks[0].text).toBe('Test content');
      expect(fetch).toHaveBeenCalledWith(
        'https://www.knowcore.ai/api/v1/retrieve',
        expect.any(Object)
      );
    });

    it('should throw on empty query', async () => {
      const brain = new AgentBrain(validApiKey);
      await expect(brain.retrieve('')).toThrow(KnowcoreError);
    });

    it('should respect topK option', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ chunks: [], kc: {}, metadata: {} })
      });

      const brain = new AgentBrain(validApiKey);
      await brain.retrieve('test', { topK: 10 });

      const callBody = JSON.parse((fetch as jest.Mock).mock.calls[0][1].body);
      expect(callBody.options.top_k).toBe(10);
    });

    it('should include kc_id for multi-KC keys', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ chunks: [], kc: {}, metadata: {} })
      });

      const brain = new AgentBrain({ apiKey: validApiKey, kcId: 'test-kc' });
      await brain.retrieve('test');

      const callBody = JSON.parse((fetch as jest.Mock).mock.calls[0][1].body);
      expect(callBody.kc_id).toBe('test-kc');
    });
  });

  describe('healthCheck', () => {
    it('should return ok on success', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          chunks: [],
          kc: { id: 'kc_1', name: 'Test KC' },
          metadata: { totalChunks: 42 }
        })
      });

      const brain = new AgentBrain(validApiKey);
      const health = await brain.healthCheck();

      expect(health.ok).toBe(true);
      expect(health.kc?.name).toBe('Test KC');
      expect(health.totalChunks).toBe(42);
    });

    it('should return not ok on failure', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const brain = new AgentBrain(validApiKey);
      const health = await brain.healthCheck();

      expect(health.ok).toBe(false);
      expect(health.error).toBeDefined();
    });
  });

  describe('error handling', () => {
    it('should retry on retryable errors', async () => {
      (fetch as jest.Mock)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ chunks: [], kc: {}, metadata: {} })
        });

      const brain = new AgentBrain({ apiKey: validApiKey, maxRetries: 2 });
      await brain.retrieve('test');

      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('should throw KnowcoreError on API errors', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } })
      });

      const brain = new AgentBrain(validApiKey);
      await expect(brain.retrieve('test')).rejects.toBeInstanceOf(KnowcoreError);
    });

    it('should throw on timeout', async () => {
      (fetch as jest.Mock).mockImplementation(() => 
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout')), 100);
        })
      );

      const brain = new AgentBrain({ apiKey: validApiKey, timeout: 50 });
      await expect(brain.retrieve('test')).rejects.toThrow('timeout');
    });
  });
});
