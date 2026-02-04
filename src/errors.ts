/**
 * Custom error class for Knowcore API errors
 */
export class KnowcoreError extends Error {
  /** HTTP status code (if applicable) */
  public readonly statusCode?: number;
  /** Error code from the API */
  public readonly code?: string;
  /** Whether this is a retryable error */
  public readonly retryable: boolean;

  constructor(
    message: string,
    options: {
      statusCode?: number;
      code?: string;
      retryable?: boolean;
    } = {}
  ) {
    super(message);
    this.name = 'KnowcoreError';
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.retryable = options.retryable ?? false;

    // Fix prototype chain for instanceof checks
    Object.setPrototypeOf(this, KnowcoreError.prototype);
  }

  /**
   * Check if this error represents an authentication failure
   */
  get isAuthError(): boolean {
    return this.statusCode === 401 || 
           this.code === 'UNAUTHORIZED' ||
           this.code === 'INVALID_TOKEN';
  }

  /**
   * Check if this error represents a rate limit
   */
  get isRateLimitError(): boolean {
    return this.statusCode === 429 || 
           this.code === 'RATE_LIMITED';
  }

  /**
   * Check if this error represents a missing resource
   */
  get isNotFoundError(): boolean {
    return this.statusCode === 404 ||
           this.code === 'NOT_FOUND' ||
           this.code === 'KNOWLEDGE_CORE_NOT_FOUND';
  }
}
