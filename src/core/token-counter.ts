/**
 * Token counter — uses js-tiktoken for client-side token counting.
 * Used as fallback when API doesn't return usage (e.g., streaming).
 */

import { encodingForModel, type TiktokenModel } from 'js-tiktoken';

// Cache encodings to avoid re-creating them
const encodingCache = new Map<string, ReturnType<typeof encodingForModel>>();

/** Map model names to tiktoken model names. */
function getTiktokenModel(model: string): TiktokenModel {
  const lower = model.toLowerCase();

  if (lower.includes('gpt-4o') || lower.includes('o1') || lower.includes('o3')) {
    return 'gpt-4o';
  }
  if (lower.includes('gpt-4')) return 'gpt-4';
  if (lower.includes('gpt-3.5')) return 'gpt-3.5-turbo';

  // Claude and Gemini: approximate with gpt-4o encoding
  return 'gpt-4o';
}

function getEncoding(model: string) {
  const tiktokenModel = getTiktokenModel(model);
  let enc = encodingCache.get(tiktokenModel);
  if (!enc) {
    enc = encodingForModel(tiktokenModel);
    encodingCache.set(tiktokenModel, enc);
  }
  return enc;
}

/** Count tokens in a text string. */
export function countTokens(text: string, model: string): number {
  if (!text) return 0;
  try {
    const enc = getEncoding(model);
    return enc.encode(text).length;
  } catch {
    // Fallback: rough approximation (1 token ~ 4 chars)
    return Math.ceil(text.length / 4);
  }
}

/** Count tokens for an array of messages. */
export function countMessageTokens(
  messages: Array<{ role: string; content: string }>,
  model: string,
): number {
  let total = 0;
  for (const msg of messages) {
    total += 4; // overhead per message (role, name, etc.)
    total += countTokens(msg.content, model);
  }
  total += 2; // priming tokens
  return total;
}
