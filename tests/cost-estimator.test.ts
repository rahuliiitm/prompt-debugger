import { describe, it, expect } from 'vitest';
import { estimateCost, isKnownModel } from '../src/core/cost-estimator';

describe('Cost Estimator', () => {
  describe('estimateCost', () => {
    it('calculates GPT-4o cost correctly', () => {
      // 1000 input tokens * $0.0025/1K + 500 output tokens * $0.01/1K
      const cost = estimateCost('gpt-4o', 1000, 500);
      expect(cost).toBeCloseTo(0.0025 + 0.005, 6);
    });

    it('calculates GPT-4o-mini cost correctly', () => {
      const cost = estimateCost('gpt-4o-mini', 1000, 1000);
      expect(cost).toBeCloseTo(0.00015 + 0.0006, 6);
    });

    it('calculates Claude Sonnet cost correctly', () => {
      const cost = estimateCost('claude-sonnet-4-20250514', 1000, 1000);
      expect(cost).toBeCloseTo(0.003 + 0.015, 6);
    });

    it('calculates Gemini Flash cost correctly', () => {
      const cost = estimateCost('gemini-2.0-flash', 1000, 1000);
      expect(cost).toBeCloseTo(0.0001 + 0.0004, 6);
    });

    it('returns 0 for unknown model', () => {
      expect(estimateCost('unknown-model', 1000, 1000)).toBe(0);
    });

    it('returns 0 for zero tokens', () => {
      expect(estimateCost('gpt-4o', 0, 0)).toBe(0);
    });
  });

  describe('prefix matching', () => {
    it('matches dated GPT-4o variant', () => {
      const cost = estimateCost('gpt-4o-2024-11-20', 1000, 500);
      expect(cost).toBeGreaterThan(0);
    });

    it('matches dated Claude variant', () => {
      const cost = estimateCost('claude-3-5-sonnet-20241022-v2', 1000, 500);
      expect(cost).toBeGreaterThan(0);
    });
  });

  describe('isKnownModel', () => {
    it('recognizes GPT-4o', () => {
      expect(isKnownModel('gpt-4o')).toBe(true);
    });

    it('recognizes dated variants', () => {
      expect(isKnownModel('gpt-4o-2024-11-20')).toBe(true);
    });

    it('rejects unknown models', () => {
      expect(isKnownModel('llama-3')).toBe(false);
    });
  });
});
