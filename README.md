# @knowcore/agentbrain

[![npm version](https://badge.fury.io/js/@knowcore%2Fagentbrain.svg)](https://badge.fury.io/js/@knowcore%2Fagentbrain)
[![CI](https://github.com/knowcore/agentbrain-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/knowcore/agentbrain-sdk/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Official Knowcore SDK for AI agent memory. Retrieve context, learn new information, and preserve session history.

## Features

- 🚀 **Fast retrieval** - Get relevant context in ~1-2 seconds
- 🧠 **Agent-native** - Built specifically for AI agent RAG workflows
- 📦 **Zero dependencies** - Lightweight, self-contained
- 🔒 **Type-safe** - Full TypeScript support with type definitions
- 🔄 **Smart retries** - Automatic retry with exponential backoff
- 🌐 **Universal** - Works in Node.js, browsers, and edge runtimes

## Installation

```bash
npm install @knowcore/agentbrain
```

## Quick Start

```typescript
import { AgentBrain } from '@knowcore/agentbrain';

// Initialize with your API key
const brain = new AgentBrain('kc_live_your_api_key_here');

// Test connection
const health = await brain.healthCheck();
console.log('Connected:', health.ok);

// Retrieve context for your agent
const result = await brain.retrieve('customer project details', {
  topK: 3,
  minScore: 0.4
});

// Use in your agent's prompt
const context = result.chunks
  .map(chunk => `[${chunk.metadata.title}]: ${chunk.text}`)
  .join('\n\n');

const prompt = `Context:\n${context}\n\nUser: ${userMessage}`;
// const response = await llm.generate(prompt);
```

## API Reference

### `new AgentBrain(config)`

Create a new AgentBrain client.

```typescript
// KC-scoped key (recommended - simplest)
const brain = new AgentBrain('kc_live_your_key');

// Multi-KC key (access multiple Knowledge Cores)
const brain = new AgentBrain({
  apiKey: 'kc_live_your_key',
  kcId: 'your-knowledge-core-id'
});

// With options
const brain = new AgentBrain({
  apiKey: 'kc_live_your_key',
  timeout: 5000,      // Request timeout (ms)
  maxRetries: 3       // Max retry attempts
});
```

### `brain.retrieve(query, options?)`

Retrieve relevant context chunks from your Knowledge Core.

```typescript
const result = await brain.retrieve('customer preferences', {
  topK: 5,        // Number of chunks (1-20)
  minScore: 0.3   // Minimum relevance (0-1)
});

// Result structure
{
  chunks: [
    {
      id: 'chunk_abc123',
      text: 'The content...',
      score: 0.92,           // Relevance score
      metadata: {
        title: 'Document Title',
        source_id: 'doc_123',
        source_type: 'document'
      }
    }
  ],
  kc: {
    id: 'kc_xyz789',
    name: 'My Knowledge Core'
  },
  metadata: {
    latencyMs: 1200,
    totalChunks: 150
  }
}
```

### `brain.healthCheck()`

Verify connectivity to Knowcore.

```typescript
const health = await brain.healthCheck();

if (health.ok) {
  console.log(`Connected to ${health.kc?.name}`);
  console.log(`${health.totalChunks} chunks available`);
} else {
  console.error('Connection failed:', health.error);
}
```

## Error Handling

The SDK throws `KnowcoreError` instances with detailed information:

```typescript
import { KnowcoreError } from '@knowcore/agentbrain';

try {
  await brain.retrieve('query');
} catch (error) {
  if (error instanceof KnowcoreError) {
    console.log('Error code:', error.code);
    console.log('Status:', error.statusCode);
    console.log('Retryable:', error.retryable);
    
    if (error.isAuthError) {
      console.log('Check your API key');
    }
    if (error.isRateLimitError) {
      console.log('Rate limit hit, retrying...');
    }
  }
}
```

## Examples

### Basic RAG

```typescript
import { AgentBrain } from '@knowcore/agentbrain';

const brain = new AgentBrain('kc_live_your_key');

async function answerQuestion(question: string) {
  // Retrieve relevant context
  const memory = await brain.retrieve(question, { topK: 3 });
  
  // Build prompt with context
  const context = memory.chunks
    .map(c => c.text)
    .join('\n\n---\n\n');
  
  const prompt = `Based on this context:\n${context}\n\nQuestion: ${question}\nAnswer:`;
  
  // Generate with your LLM
  return await llm.generate(prompt);
}
```

### Session-Aware Agent

```typescript
class MemoryAgent {
  private brain: AgentBrain;
  private history: string[] = [];
  
  constructor(apiKey: string) {
    this.brain = new AgentBrain(apiKey);
  }
  
  async chat(userMessage: string) {
    // Get long-term memory
    const memory = await this.brain.retrieve(userMessage, { topK: 3 });
    
    // Combine with recent history
    const context = [
      ...memory.chunks.map(c => `[Memory: ${c.metadata.title}] ${c.text}`),
      ...this.history.slice(-3)
    ].join('\n\n');
    
    const prompt = `Context:\n${context}\n\nUser: ${userMessage}`;
    const response = await llm.generate(prompt);
    
    this.history.push(`User: ${userMessage}`, `Assistant: ${response}`);
    return response;
  }
}
```

### Browser Usage

```html
<script src="https://unpkg.com/@knowcore/agentbrain@latest/dist/agentbrain.umd.js"></script>
<script>
  const brain = new Knowcore.AgentBrain('kc_live_your_key');
  
  brain.retrieve('query').then(result => {
    console.log('Found', result.chunks.length, 'chunks');
  });
</script>
```

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `apiKey` | string | required | Your Knowcore API key |
| `kcId` | string | undefined | Knowledge Core ID (for multi-KC keys) |
| `baseUrl` | string | `https://www.knowcore.ai` | API base URL |
| `timeout` | number | 10000 | Request timeout in milliseconds |
| `maxRetries` | number | 3 | Maximum retry attempts |

## Best Practices

1. **Use `retrieve` for RAG** - It's faster (~1-2s) than the query endpoint
2. **Set appropriate `minScore`** - 0.3-0.4 for broad context, 0.5+ for precision
3. **Cache results** - Don't query the same thing repeatedly in a session
4. **Handle errors gracefully** - Always wrap calls in try/catch
5. **Use `topK` wisely** - 3-5 chunks usually sufficient for most prompts

## API Key Types

### KC-Scoped Keys (Recommended)
```typescript
const brain = new AgentBrain('kc_live_abc123...');
// No kcId needed - it's embedded in the key
```

### Multi-KC Keys
```typescript
const brain = new AgentBrain({
  apiKey: 'kc_live_abc123...',
  kcId: 'f42911aa-f99d-41aa-936e-fe67629349cd'
});
```

## Rate Limits

- **Retrieve:** 100 requests/minute
- **Recommended:** Cache results and batch when possible

## Support

- Documentation: https://docs.knowcore.ai
- API Reference: https://docs.knowcore.ai/api
- Support: support@knowcore.ai
- Issues: https://github.com/knowcore/agentbrain-sdk/issues

## License

MIT © Knowcore
