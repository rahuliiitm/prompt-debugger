import { describe, it, expect } from 'vitest';
import { scanPII, maskValue } from '../../src/core/scanners/pii-scanner';

describe('PII Scanner', () => {
  describe('email detection', () => {
    it('detects standard email', () => {
      const results = scanPII('Contact john.doe@example.com for info');
      expect(results).toHaveLength(1);
      expect(results[0].type).toBe('email');
      expect(results[0].value).toBe('john.doe@example.com');
      expect(results[0].confidence).toBeGreaterThanOrEqual(0.9);
    });

    it('detects multiple emails', () => {
      const results = scanPII('Email alice@test.com or bob@company.org');
      expect(results.length).toBeGreaterThanOrEqual(2);
      expect(results.every(r => r.type === 'email')).toBe(true);
    });
  });

  describe('SSN detection', () => {
    it('detects formatted SSN with context', () => {
      const results = scanPII('SSN: 123-45-6789');
      expect(results.some(r => r.type === 'ssn')).toBe(true);
    });

    it('rejects invalid SSN (area 000)', () => {
      const results = scanPII('SSN: 000-12-3456');
      expect(results.some(r => r.type === 'ssn')).toBe(false);
    });

    it('rejects invalid SSN (area 666)', () => {
      const results = scanPII('SSN: 666-12-3456');
      expect(results.some(r => r.type === 'ssn')).toBe(false);
    });
  });

  describe('credit card detection', () => {
    it('detects valid Visa number', () => {
      const results = scanPII('Card: 4532015112830366');
      expect(results.some(r => r.type === 'credit_card')).toBe(true);
    });

    it('rejects invalid Luhn number', () => {
      const results = scanPII('Number: 1234567890123456');
      expect(results.some(r => r.type === 'credit_card')).toBe(false);
    });
  });

  describe('IP address detection', () => {
    it('detects public IPv4', () => {
      const results = scanPII('Server at 82.45.113.42');
      expect(results.some(r => r.type === 'ip_address')).toBe(true);
    });

    it('ignores private IPs', () => {
      const results = scanPII('Localhost 127.0.0.1');
      expect(results.some(r => r.type === 'ip_address')).toBe(false);
    });

    it('ignores 192.168.x.x', () => {
      const results = scanPII('Router at 192.168.1.1');
      expect(results.some(r => r.type === 'ip_address')).toBe(false);
    });
  });

  describe('API key detection', () => {
    it('detects OpenAI key', () => {
      const results = scanPII('Key: sk-abcdefghijklmnopqrstuvwx');
      expect(results.some(r => r.type === 'api_key')).toBe(true);
    });

    it('detects AWS key', () => {
      const results = scanPII('AWS: AKIAIOSFODNN7EXAMPLE');
      expect(results.some(r => r.type === 'api_key')).toBe(true);
    });
  });

  describe('IBAN detection', () => {
    it('detects formatted IBAN', () => {
      const results = scanPII('IBAN: GB29 NWBK 6016 1331 9268 19');
      expect(results.some(r => r.type === 'iban')).toBe(true);
    });
  });

  describe('maskValue', () => {
    it('masks email correctly', () => {
      expect(maskValue('john@example.com', 'email')).toBe('j***@example.com');
    });

    it('masks SSN correctly', () => {
      const masked = maskValue('123-45-6789', 'ssn');
      expect(masked.startsWith('12')).toBe(true);
      expect(masked.endsWith('89')).toBe(true);
      expect(masked).toContain('*');
    });
  });

  describe('empty / edge cases', () => {
    it('returns empty for empty text', () => {
      expect(scanPII('')).toEqual([]);
    });

    it('returns empty for no PII', () => {
      expect(scanPII('Hello world, no personal data here')).toEqual([]);
    });
  });
});
