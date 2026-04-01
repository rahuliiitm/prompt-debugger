import { describe, it, expect } from 'vitest';
import { anthropicParser } from '../../src/core/parsers/anthropic';

describe('Anthropic Parser', () => {
  describe('parseRequest', () => {
    it('parses standard messages request', () => {
      const body = JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        system: 'You are a helpful assistant.',
        messages: [
          { role: 'user', content: 'Hello!' },
        ],
        max_tokens: 1024,
      });

      const result = anthropicParser.parseRequest(body);
      expect(result.model).toBe('claude-sonnet-4-20250514');
      expect(result.systemPrompt).toBe('You are a helpful assistant.');
      // System message + user message
      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].role).toBe('system');
      expect(result.messages[1].role).toBe('user');
    });

    it('handles content blocks in messages', () => {
      const body = JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: 'Describe this image:' },
            { type: 'image', source: {} },
          ],
        }],
      });

      const result = anthropicParser.parseRequest(body);
      expect(result.messages[0].content).toContain('Describe this image:');
    });
  });

  describe('parseResponse', () => {
    it('parses standard messages response', () => {
      const body = JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        content: [{ type: 'text', text: 'Hello! How can I help?' }],
        usage: { input_tokens: 25, output_tokens: 15 },
      });

      const result = anthropicParser.parseResponse(body);
      expect(result.content).toBe('Hello! How can I help?');
      expect(result.inputTokens).toBe(25);
      expect(result.outputTokens).toBe(15);
    });
  });
});
