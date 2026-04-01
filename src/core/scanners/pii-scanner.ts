/**
 * PII scanner — adapted from LaunchPromptly Node SDK pii.ts.
 * Zero-dependency, regex-based scanner for common PII patterns.
 */

export type PIIType =
  | 'email'
  | 'phone'
  | 'ssn'
  | 'credit_card'
  | 'ip_address'
  | 'api_key'
  | 'date_of_birth'
  | 'us_address'
  | 'iban'
  | 'nhs_number'
  | 'uk_nino'
  | 'passport'
  | 'aadhaar'
  | 'eu_phone'
  | 'medicare'
  | 'drivers_license';

export interface PIIDetection {
  type: PIIType;
  value: string;
  start: number;
  end: number;
  confidence: number;
}

// ── Regex patterns ──────────────────────────────────────────────────────────

const EMAIL_RE = /\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b/g;
const PHONE_US_RE = /\b(?:\+1[-.\s]?)?\(?[2-9]\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g;
const PHONE_INTL_RE = /(?<=^|[\s(])\+\d{1,3}[-.\s]?(?:[-.\s]?\d{2,6}){2,5}\b/g;
const SSN_RE = /\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b/g;
const CREDIT_CARD_RE = /\b\d(?:[\s\-]?\d){12,18}\b/g;
const IP_V4_RE = /\b(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g;
const IP_V6_RE = /\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b|(?:[0-9a-fA-F]{1,4}:){1,7}:|::(?:[0-9a-fA-F]{1,4}:){0,5}[0-9a-fA-F]{1,4}\b/g;
const API_KEY_RE = /\b(?:sk-[a-zA-Z0-9]{20,}|sk-proj-[a-zA-Z0-9\-_]{20,}|AKIA[0-9A-Z]{16}|ghp_[a-zA-Z0-9]{36}|gho_[a-zA-Z0-9]{36}|glpat-[a-zA-Z0-9\-_]{20,}|xox[bsapr]-[a-zA-Z0-9\-]{10,})\b/g;
const DATE_OF_BIRTH_RE = /\b(?:(?:0[1-9]|1[0-2])[\/\-](?:0[1-9]|[12]\d|3[01])|(?:0[1-9]|[12]\d|3[01])[\/\-](?:0[1-9]|1[0-2]))[\/\-](?:19|20)\d{2}\b/g;
const DATE_OF_BIRTH_ISO_RE = /\b(?:19|20)\d{2}[\/\-](?:0[1-9]|1[0-2])[\/\-](?:0[1-9]|[12]\d|3[01])\b/g;
const US_ADDRESS_RE = /\b\d{1,6}\s+[A-Za-z][A-Za-z\s]{1,30}\s+(?:St(?:reet)?|Ave(?:nue)?|Blvd|Boulevard|Dr(?:ive)?|Ln|Lane|Rd|Road|Way|Ct|Court|Pl(?:ace)?|Cir(?:cle)?|Pkwy|Parkway)\b/gi;
const IBAN_RE = /\b[A-Z]{2}\d{2}\s?[A-Z0-9]{4}\s?\d{4}\s?\d{4}\s?[\dA-Z\s]{0,20}\b/g;
const NHS_NUMBER_RE = /(?<!\+)\b\d{3}\s?\d{3}\s?\d{4}\b/g;
const UK_NINO_RE = /\b[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z]\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b/g;
const PASSPORT_RE = /\b[A-Z]{1,2}\d{6,9}\b/g;
const AADHAAR_RE = /(?<!\+)\b\d{4}\s?\d{4}\s?\d{4}\b/g;
const EU_PHONE_RE = /(?<=^|[\s(])\+(?:33|49|34|39|31|32|43|41|46|47|48|45|358|351|353|30|36)\s?\d[\d\s]{7,12}\b/g;
const MEDICARE_AU_RE = /(?<!\+)\b\d{4}\s?\d{5}\s?\d{1}\b/g;
const DRIVERS_LICENSE_US_RE = /\b[A-Z]\d{3}-\d{4}-\d{4}\b/g;

// ── Validation helpers ──────────────────────────────────────────────────────

function luhnCheck(digits: string): boolean {
  const nums = digits.replace(/[\s\-]/g, '');
  if (!/^\d{13,19}$/.test(nums)) return false;
  let sum = 0;
  let alternate = false;
  for (let i = nums.length - 1; i >= 0; i--) {
    let n = parseInt(nums[i], 10);
    if (alternate) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

function ssnCheck(match: string): boolean {
  const digits = match.replace(/[-\s]/g, '');
  if (digits.length !== 9) return false;
  const area = parseInt(digits.slice(0, 3), 10);
  const group = parseInt(digits.slice(3, 5), 10);
  const serial = parseInt(digits.slice(5, 9), 10);
  if (area === 0 || area === 666 || area >= 900) return false;
  if (group === 0 || serial === 0) return false;
  return true;
}

function nhsNumberCheck(match: string): boolean {
  return /^\d{10}$/.test(match.replace(/\s/g, ''));
}

function aadhaarCheck(match: string): boolean {
  const digits = match.replace(/\s/g, '');
  if (!/^\d{12}$/.test(digits)) return false;
  if (digits[0] === '0' || digits[0] === '1') return false;
  return true;
}

const WELL_KNOWN_IPS = new Set(['0.0.0.0', '127.0.0.1', '255.255.255.255', '255.255.255.0', '192.168.0.1', '192.168.1.1', '10.0.0.1']);

function isPrivateOrReservedIP(ip: string): boolean {
  if (WELL_KNOWN_IPS.has(ip)) return true;
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some(p => isNaN(p))) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 0 && parts[2] === 2) return true;
  if (a === 198 && b === 51 && parts[2] === 100) return true;
  if (a === 203 && b === 0 && parts[2] === 113) return true;
  return false;
}

// ── Context checks ──────────────────────────────────────────────────────────

const PHONE_CONTEXT_RE = /\b(?:call|phone|tel(?:ephone)?|mobile|cell(?:ular)?|fax|contact|reach|dial|text|sms|whatsapp|ring|landline|ph)\b.{0,15}$/i;
const SSN_CONTEXT_RE = /\b(?:ssn|social\s+security|social\s+sec|ss#|soc\s*sec)\b.{0,15}$/i;
const NHS_CONTEXT_RE = /\b(?:nhs|national\s+health|health\s+service)\b.{0,15}$/i;
const AADHAAR_CONTEXT_RE = /\b(?:aadhaar|aadhar|uid|uidai|unique\s+id)\b.{0,15}$/i;
const MEDICARE_CONTEXT_RE = /\b(?:medicare|health\s+insurance|irn)\b.{0,15}$/i;
const DOB_CONTEXT_RE = /\b(?:born|birth(?:day)?|dob|date\s+of\s+birth|d\.o\.b|age)\b.{0,15}$/i;
const PASSPORT_CONTEXT_RE = /\b(?:passport)\b.{0,15}$/i;
const VERSION_CONTEXT_RE = /(?:\bv(?:ersion)?\s*[:#]?\s*$|@\s*$|\bv\d+\.\d+\.\s*$)/i;

function contextCheck(
  match: string, fullText: string | undefined, matchIndex: number | undefined,
  contextRe: RegExp, requireAlways: boolean,
): boolean {
  if (!fullText || matchIndex === undefined) return true;
  if (!requireAlways) {
    const digitsOnly = match.replace(/\D/g, '');
    if (match !== digitsOnly) return true;
  }
  const preceding = fullText.slice(Math.max(0, matchIndex - 60), matchIndex);
  return contextRe.test(preceding);
}

function phoneContextCheck(m: string, t?: string, i?: number): boolean { return contextCheck(m, t, i, PHONE_CONTEXT_RE, false); }
function ssnContextCheck(m: string, t?: string, i?: number): boolean { return ssnCheck(m) && contextCheck(m, t, i, SSN_CONTEXT_RE, false); }
function nhsContextCheck(m: string, t?: string, i?: number): boolean { return nhsNumberCheck(m) && contextCheck(m, t, i, NHS_CONTEXT_RE, false); }
function aadhaarContextCheck(m: string, t?: string, i?: number): boolean { return aadhaarCheck(m) && contextCheck(m, t, i, AADHAAR_CONTEXT_RE, false); }
function medicareContextCheck(m: string, t?: string, i?: number): boolean { return contextCheck(m, t, i, MEDICARE_CONTEXT_RE, false); }
function dobContextCheck(m: string, t?: string, i?: number): boolean { return contextCheck(m, t, i, DOB_CONTEXT_RE, true); }
function passportContextCheck(m: string, t?: string, i?: number): boolean { return contextCheck(m, t, i, PASSPORT_CONTEXT_RE, true); }
function ipContextCheck(match: string, fullText?: string, matchIndex?: number): boolean {
  if (isPrivateOrReservedIP(match)) return false;
  if (!fullText || matchIndex === undefined) return true;
  const preceding = fullText.slice(Math.max(0, matchIndex - 30), matchIndex);
  if (VERSION_CONTEXT_RE.test(preceding)) return false;
  const following = fullText.slice(matchIndex + match.length, matchIndex + match.length + 10);
  if (/^[-.]?(alpha|beta|rc|dev|pre|snapshot)\b/i.test(following)) return false;
  return true;
}

// ── Pattern registry ────────────────────────────────────────────────────────

interface PatternEntry {
  type: PIIType;
  regex: RegExp;
  confidence: number;
  validate?: (match: string, fullText?: string, matchIndex?: number) => boolean;
}

const PATTERNS: PatternEntry[] = [
  { type: 'email', regex: EMAIL_RE, confidence: 0.95 },
  { type: 'phone', regex: PHONE_US_RE, confidence: 0.85, validate: phoneContextCheck },
  { type: 'phone', regex: PHONE_INTL_RE, confidence: 0.8 },
  { type: 'ssn', regex: SSN_RE, confidence: 0.95, validate: ssnContextCheck },
  { type: 'credit_card', regex: CREDIT_CARD_RE, confidence: 0.9, validate: luhnCheck },
  { type: 'ip_address', regex: IP_V4_RE, confidence: 0.8, validate: ipContextCheck },
  { type: 'ip_address', regex: IP_V6_RE, confidence: 0.8 },
  { type: 'api_key', regex: API_KEY_RE, confidence: 0.95 },
  { type: 'date_of_birth', regex: DATE_OF_BIRTH_RE, confidence: 0.7, validate: dobContextCheck },
  { type: 'date_of_birth', regex: DATE_OF_BIRTH_ISO_RE, confidence: 0.7, validate: dobContextCheck },
  { type: 'us_address', regex: US_ADDRESS_RE, confidence: 0.7 },
  { type: 'iban', regex: IBAN_RE, confidence: 0.9 },
  { type: 'nhs_number', regex: NHS_NUMBER_RE, confidence: 0.8, validate: nhsContextCheck },
  { type: 'uk_nino', regex: UK_NINO_RE, confidence: 0.9 },
  { type: 'passport', regex: PASSPORT_RE, confidence: 0.7, validate: passportContextCheck },
  { type: 'aadhaar', regex: AADHAAR_RE, confidence: 0.85, validate: aadhaarContextCheck },
  { type: 'eu_phone', regex: EU_PHONE_RE, confidence: 0.8 },
  { type: 'medicare', regex: MEDICARE_AU_RE, confidence: 0.75, validate: medicareContextCheck },
  { type: 'drivers_license', regex: DRIVERS_LICENSE_US_RE, confidence: 0.75 },
];

// ── Detection ───────────────────────────────────────────────────────────────

const MAX_SCAN_LENGTH = 1_000_000;

export function scanPII(text: string): PIIDetection[] {
  if (!text) return [];

  const scanText = text.length > MAX_SCAN_LENGTH ? text.slice(0, MAX_SCAN_LENGTH) : text;
  const detections: PIIDetection[] = [];

  for (const pattern of PATTERNS) {
    pattern.regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.regex.exec(scanText)) !== null) {
      const value = match[0];
      if (pattern.validate && !pattern.validate(value, scanText, match.index)) continue;
      detections.push({
        type: pattern.type, value,
        start: match.index, end: match.index + value.length,
        confidence: pattern.confidence,
      });
    }
  }

  detections.sort((a, b) => a.start - b.start || b.confidence - a.confidence);
  return deduplicateDetections(detections);
}

function deduplicateDetections(sorted: PIIDetection[]): PIIDetection[] {
  if (sorted.length === 0) return sorted;
  const result: PIIDetection[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = result[result.length - 1];
    const curr = sorted[i];
    if (curr.start < prev.end) {
      if (curr.confidence > prev.confidence) result[result.length - 1] = curr;
    } else {
      result.push(curr);
    }
  }
  return result;
}

/** Partially mask a PII value for display (show first/last chars). */
export function maskValue(value: string, type: PIIType): string {
  if (type === 'email') {
    const [local, domain] = value.split('@');
    return local[0] + '***@' + domain;
  }
  if (value.length <= 4) return '****';
  return value.slice(0, 2) + '*'.repeat(Math.max(value.length - 4, 3)) + value.slice(-2);
}
