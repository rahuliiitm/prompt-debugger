import { describe, it, expect } from 'vitest';
import { openaiParser } from '../../src/core/parsers/openai';

describe('OpenAI Parser', () => {
  describe('parseRequest', () => {
    it('parses standard chat completion request', () => {
      const body = JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Hello!' },
        ],
        temperature: 0.7,
        max_tokens: 100,
      });

      const result = openaiParser.parseRequest(body);
      expect(result.model).toBe('gpt-4o');
      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].role).toBe('system');
      expect(result.systemPrompt).toBe('You are a helpful assistant.');
      expect(result.temperature).toBe(0.7);
      expect(result.maxTokens).toBe(100);
    });

    it('handles missing optional fields', () => {
      const body = JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: 'Hi' }],
      });

      const result = openaiParser.parseRequest(body);
      expect(result.temperature).toBeUndefined();
      expect(result.maxTokens).toBeUndefined();
      expect(result.systemPrompt).toBeUndefined();
    });
  });

  describe('parseResponse', () => {
    it('parses standard chat completion response', () => {
      const body = JSON.stringify({
        id: 'chatcmpl-123',
        model: 'gpt-4o-2024-11-20',
        choices: [{ message: { role: 'assistant', content: 'Hello! How can I help?' } }],
        usage: { prompt_tokens: 50, completion_tokens: 20 },
      });

      const result = openaiParser.parseResponse(body);
      expect(result.content).toBe('Hello! How can I help?');
      expect(result.inputTokens).toBe(50);
      expect(result.outputTokens).toBe(20);
      expect(result.model).toBe('gpt-4o-2024-11-20');
    });

    it('handles missing usage', () => {
      const body = JSON.stringify({
        choices: [{ message: { content: 'response' } }],
      });

      const result = openaiParser.parseResponse(body);
      expect(result.inputTokens).toBe(0);
      expect(result.outputTokens).toBe(0);
    });
  });
});
