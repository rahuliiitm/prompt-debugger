/**
 * Network interceptor — listens for LLM API calls via chrome.devtools.network.
 */

import { LLM_URL_PATTERNS, type LLMProvider } from '../shared/constants';
import { openaiParser } from './parsers/openai';
import { anthropicParser } from './parsers/anthropic';
import { geminiParser } from './parsers/gemini';
import { azureParser } from './parsers/azure';
import type { LLMCall, ProviderParser } from './parsers/types';

// chrome.devtools.network.Request extends HAREntry but types vary across versions
type HAREntry = chrome.devtools.network.Request;
import { estimateCost } from './cost-estimator';
import { scanPII } from './scanners/pii-scanner';
import { scanInjection } from './scanners/injection-scanner';
import { scanContent } from './scanners/content-scanner';
import { store } from './store';

const PARSERS: Record<LLMProvider, ProviderParser> = {
  openai: openaiParser,
  anthropic: anthropicParser,
  gemini: geminiParser,
  azure: azureParser,
};

let idCounter = 0;

function matchProvider(url: string): LLMProvider | null {
  for (const { provider, pattern } of LLM_URL_PATTERNS) {
    if (pattern.test(url)) return provider;
  }
  return null;
}

/** Extract model name from Gemini URL path. */
function extractGeminiModel(url: string): string {
  const match = url.match(/models\/([^/:]+)/);
  return match ? match[1] : 'gemini';
}

function processEntry(entry: HAREntry): void {
  const url = (entry as any).request.url;
  const provider = matchProvider(url);
  if (!provider) return;

  const parser = PARSERS[provider];
  const requestBody = (entry as any).request.postData?.text;
  if (!requestBody) return;

  let parsedRequest: ReturnType<ProviderParser['parseRequest']>;
  try {
    parsedRequest = parser.parseRequest(requestBody);
  } catch {
    return; // malformed request body
  }

  // For Gemini, extract model from URL since it's not in the body
  if (provider === 'gemini' && parsedRequest.model === 'gemini') {
    parsedRequest.model = extractGeminiModel(url);
  }

  // Get response body asynchronously
  entry.getContent((responseBody, _encoding) => {
    if (!responseBody) return;

    let parsedResponse: ReturnType<ProviderParser['parseResponse']>;
    try {
      parsedResponse = parser.parseResponse(responseBody);
    } catch {
      return; // malformed response body
    }

    const model = parsedResponse.model ?? parsedRequest.model;
    const inputTokens = parsedResponse.inputTokens;
    const outputTokens = parsedResponse.outputTokens;

    // Concatenate all message content for scanning
    const inputText = parsedRequest.messages.map(m => m.content).join('\n');

    // Run scanners
    const piiFindings = scanPII(inputText);
    const injectionAnalysis = scanInjection(inputText);
    const contentViolations = scanContent(inputText, 'input');

    // Also scan output
    const outputPII = scanPII(parsedResponse.content);
    const outputContent = scanContent(parsedResponse.content, 'output');

    const call: LLMCall = {
      id: `pd-${++idCounter}-${Date.now()}`,
      timestamp: Date.now(),
      provider,
      model,
      url,
      inputMessages: parsedRequest.messages,
      temperature: parsedRequest.temperature,
      maxTokens: parsedRequest.maxTokens,
      systemPrompt: parsedRequest.systemPrompt,
      outputContent: parsedResponse.content,
      inputTokens,
      outputTokens,
      estimatedCost: estimateCost(model, inputTokens, outputTokens),
      latencyMs: (entry as any).time ?? 0,
      piiFindings: [...piiFindings, ...outputPII],
      injectionAnalysis,
      contentViolations: [...contentViolations, ...outputContent],
      rawRequest: JSON.parse(requestBody),
      rawResponse: JSON.parse(responseBody),
    };

    store.addRequest(call);
  });
}

/** Start listening for network requests. Call once from panel.ts. */
export function startIntercepting(): void {
  chrome.devtools.network.onRequestFinished.addListener(
    (entry) => processEntry(entry),
  );
}
