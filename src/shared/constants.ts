/** URL patterns for LLM API endpoints. */
export const LLM_URL_PATTERNS: Array<{ provider: LLMProvider; pattern: RegExp }> = [
  { provider: 'openai', pattern: /api\.openai\.com\/v1\/(?:chat\/completions|completions|embeddings)/ },
  { provider: 'anthropic', pattern: /api\.anthropic\.com\/v1\/messages/ },
  { provider: 'gemini', pattern: /generativelanguage\.googleapis\.com\/v1(?:beta)?\/models\/[^/]+\/generateContent/ },
  { provider: 'azure', pattern: /\.openai\.azure\.com\/openai\/deployments\/[^/]+\/chat\/completions/ },
];

export type LLMProvider = 'openai' | 'anthropic' | 'gemini' | 'azure';

export const FREE_MAX_REQUESTS = 50;
export const PRO_MAX_REQUESTS = 2000;

export const LP_SDK_DOCS_URL = 'https://docs.launchpromptly.com';
export const LP_SDK_SETUP_URL = 'https://docs.launchpromptly.com/setup';
export const LP_SDK_NPM_INSTALL = 'npm install launchpromptly';
