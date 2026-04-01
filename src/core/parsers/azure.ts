import { openaiParser } from './openai';
import type { ProviderParser } from './types';

/**
 * Azure OpenAI uses the same request/response format as OpenAI.
 * We reuse the OpenAI parser directly.
 */
export const azureParser: ProviderParser = openaiParser;
