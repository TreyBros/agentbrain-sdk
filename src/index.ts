/**
 * @knowcore/agentbrain - Official Knowcore SDK
 * 
 * Long-term memory for AI agents. Retrieve context, learn new information,
 * and preserve session history.
 * 
 * @example
 * ```typescript
 * import { AgentBrain } from '@knowcore/agentbrain';
 * 
 * const brain = new AgentBrain('kc_live_your_api_key');
 * 
 * // Retrieve context for your agent
 * const result = await brain.retrieve('customer preferences');
 * 
 * // Use in your prompt
 * const context = result.chunks.map(c => c.text).join('\n');
 * ```
 */

export { AgentBrain } from './client';
export { KnowcoreError } from './errors';
export type {
  AgentBrainConfig,
  RetrieveOptions,
  RetrieveResult,
  Chunk,
  ChunkMetadata,
  KnowledgeCore,
  HealthCheckResult
} from './types';
