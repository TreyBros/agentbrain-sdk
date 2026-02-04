/**
 * Configuration options for AgentBrain
 */
export interface AgentBrainConfig {
  /** Your Knowcore API key (kc_live_...) */
  apiKey: string;
  /** 
   * Knowledge Core ID (only needed for multi-KC keys).
   * KC-scoped keys embed the KC ID automatically.
   */
  kcId?: string;
  /** 
   * Override the API base URL (advanced use only)
   * @default 'https://www.knowcore.ai'
   */
  baseUrl?: string;
  /**
   * Request timeout in milliseconds
   * @default 10000
   */
  timeout?: number;
  /**
   * Maximum retries for failed requests
   * @default 3
   */
  maxRetries?: number;
}

/**
 * Options for the retrieve method
 */
export interface RetrieveOptions {
  /** 
   * Number of chunks to return (1-20)
   * @default 5
   */
  topK?: number;
  /**
   * Minimum relevance score threshold (0-1)
   * Higher = more relevant but fewer results
   * @default 0.3
   */
  minScore?: number;
}

/**
 * Metadata for a retrieved chunk
 */
export interface ChunkMetadata {
  /** Source document ID */
  source_id: string;
  /** Type of source (e.g., 'interview_transcript', 'document') */
  source_type: string;
  /** Document or session title */
  title: string;
  /** Position in document (if applicable) */
  chunk_index?: number;
  /** Custom metadata from ingestion */
  [key: string]: any;
}

/**
 * A single chunk of knowledge retrieved from Knowcore
 */
export interface Chunk {
  /** Unique chunk ID */
  id: string;
  /** The text content */
  text: string;
  /** Relevance score (0-1, higher = more relevant) */
  score: number;
  /** Source metadata */
  metadata: ChunkMetadata;
}

/**
 * Information about the Knowledge Core
 */
export interface KnowledgeCore {
  /** Knowledge Core ID */
  id: string;
  /** Knowledge Core name */
  name: string;
}

/**
 * Metadata about the retrieval operation
 */
export interface RetrievalMetadata {
  /** Time taken in milliseconds */
  latencyMs: number;
  /** Total chunks available in the KC */
  totalChunks: number;
}

/**
 * Result from a retrieve operation
 */
export interface RetrieveResult {
  /** Retrieved chunks sorted by relevance */
  chunks: Chunk[];
  /** Token usage for query embedding */
  query_embedding_tokens: number;
  /** Knowledge Core information */
  kc: KnowledgeCore;
  /** Operation metadata */
  metadata: RetrievalMetadata;
}

/**
 * Health check result
 */
export interface HealthCheckResult {
  /** Whether the connection is healthy */
  ok: boolean;
  /** Knowledge Core information (if healthy) */
  kc?: KnowledgeCore;
  /** Total chunks in the KC (if healthy) */
  totalChunks?: number;
  /** Error message (if unhealthy) */
  error?: string;
}
