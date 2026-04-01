import { describe, it, expect } from 'vitest';
import { geminiParser } from '../../src/core/parsers/gemini';

describe('Gemini Parser', () => {
  describe('parseRequest', () => {
    it('parses generateContent request', () => {
      const body = JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: 'Hello!' }] },
        ],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 200,
        },
      });

      const result = geminiParser.parseRequest(body);
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0].role).toBe('user');
      expect(result.messages[0].content).toBe('Hello!');
      expect(result.temperature).toBe(0.9);
      expect(result.maxTokens).toBe(200);
    });

    it('parses systemInstruction', () => {
      const body = JSON.stringify({
        systemInstruction: { parts: [{ text: 'Be helpful.' }] },
        contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
      });

      const result = geminiParser.parseRequest(body);
      expect(result.systemPrompt).toBe('Be helpful.');
      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].role).toBe('system');
    });

    it('converts "model" role to "assistant"', () => {
      const body = JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: 'Hello' }] },
          { role: 'model', parts: [{ text: 'Hi there!' }] },
        ],
      });

      const result = geminiParser.parseRequest(body);
      expect(result.messages[1].role).toBe('assistant');
    });
  });

  describe('parseResponse', () => {
    it('parses generateContent response', () => {
      const body = JSON.stringify({
        candidates: [{
          content: { parts: [{ text: 'Response text' }] },
        }],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 5,
        },
      });

      const result = geminiParser.parseResponse(body);
      expect(result.content).toBe('Response text');
      expect(result.inputTokens).toBe(10);
      expect(result.outputTokens).toBe(5);
    });
  });
});
