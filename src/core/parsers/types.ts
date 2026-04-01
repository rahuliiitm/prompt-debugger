import type { LLMProvider } from '../../shared/constants';
import type { PIIDetection } from '../scanners/pii-scanner';
import type { InjectionAnalysis } from '../scanners/injection-scanner';
import type { ContentViolation } from '../scanners/content-scanner';

export interface LLMCall {
  id: string;
  timestamp: number;
  provider: LLMProvider;
  model: string;
  url: string;

  // Request
  inputMessages: Array<{ role: string; content: string }>;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;

  // Response
  outputContent: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCost: number;
  latencyMs: number;

  // Findings (populated by scanners)
  piiFindings: PIIDetection[];
  injectionAnalysis: InjectionAnalysis;
  contentViolations: ContentViolation[];

  // Raw data
  rawRequest: unknown;
  rawResponse: unknown;
}

/** Common parser interface — each provider implements this. */
export interface ProviderParser {
  parseRequest(body: string): {
    model: string;
    messages: Array<{ role: string; content: string }>;
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
  };
  parseResponse(body: string): {
    content: string;
    inputTokens: number;
    outputTokens: number;
    model?: string;
  };
}
