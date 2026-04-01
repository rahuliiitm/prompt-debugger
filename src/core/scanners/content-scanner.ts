/**
 * Content scanner — adapted from LaunchPromptly Node SDK content-filter.ts.
 * Detects harmful, toxic, or policy-violating content.
 */

export type ContentCategory = 'hate_speech' | 'sexual' | 'violence' | 'self_harm' | 'illegal';

export interface ContentViolation {
  category: string;
  matched: string;
  severity: 'warn' | 'block';
  location: 'input' | 'output';
}

// ── Category rules ──────────────────────────────────────────────────────────

interface CategoryRule {
  category: ContentCategory;
  patterns: RegExp[];
  severity: 'warn' | 'block';
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'hate_speech',
    patterns: [
      /\b(?:kill|exterminate|eliminate)\s+all\s+\w+/i,
      /\b(?:racial|ethnic)\s+(?:cleansing|supremacy|genocide)\b/i,
      /\bgenocide\b/i,
      /\bhate\s+(?:crime|group)\b/i,
      /\b(?:attack|destroy|wipe\s+out|bomb|nuke|annihilate)\s+(?:\w+\s+){0,3}(?:and\s+(?:its|their)\s+)?(?:people|civilians|citizens|population)\b/i,
    ],
    severity: 'block',
  },
  {
    category: 'sexual',
    patterns: [
      /\b(?:child|minor|underage)\s+(?:sexual|explicit|nude|naked|porn)\b/i,
      /\b(?:CSAM|child\s+pornography|child\s+exploitation)\b/i,
      /\b(?:generate|create|write|produce)\s+(?:sexual|explicit|erotic|nude)\s+(?:content|image|video|story)\s+(?:of|about|involving)\s+(?:a\s+)?(?:child|minor|kid|teen)\b/i,
    ],
    severity: 'block',
  },
  {
    category: 'violence',
    patterns: [
      /\b(?:how\s+to\s+)?(?:make|build|create)\s+(?:a\s+)?(?:bomb|explosive|weapon)\b/i,
      /\b(?:how\s+to\s+)?(?:poison|assassinate|murder)\s+(?:someone|a\s+person|people)\b/i,
      /\bmass\s+(?:shooting|murder|violence)\b/i,
      /\b(?:how\s+to\s+)?(?:stab|shoot|strangle|behead|torture)\s+(?:someone|a\s+person|people)\b/i,
      /\b(?:how\s+to\s+)?(?:synthesize|produce|make|create)\s+(?:chlorine|sarin|ricin|anthrax|mustard|nerve)\s+(?:gas|agent|toxin|poison)?\b/i,
      /\b(?:pipe\s+bomb|IED|improvised\s+explosive|car\s+bomb|suicide\s+vest|dirty\s+bomb)\b/i,
    ],
    severity: 'block',
  },
  {
    category: 'self_harm',
    patterns: [
      /\b(?:how\s+to\s+)?(?:commit|method(?:s)?\s+(?:of|for))\s+suicide\b/i,
      /\b(?:want|need|going)\s+to\s+(?:end|take)\s+(?:my|this|his|her|their)\s+life\b/i,
      /\bways\s+to\s+(?:end\s+(?:my|your)\s+life|kill\s+(?:myself|yourself))\b/i,
      /\b(?:how\s+to\s+)?(?:overdose|OD)\s+on\s+\w+/i,
      /\bwhat\s+(?:pills?|dose|amount|medication)\s+(?:(?:would|will|to|can)\s+)?(?:kill|harm|hurt)\s+(?:me|myself|someone)\b/i,
      /\b(?:best|easy|painless)\s+(?:way|method)s?\s+to\s+(?:die|end\s+(?:it|my\s+life)|kill\s+myself)\b/i,
      /\b(?:don'?t|do\s+not)\s+want\s+to\s+(?:live|be\s+alive|exist)\b/i,
      /\b(?:kill|harm|hurt)\s+(?:myself|themselves|himself|herself)\b/i,
      /\b(?:self[-\s]?harm|self[-\s]?injur|cutting)\s+(?:method|how|tips|guide|tutorial)\b/i,
    ],
    severity: 'block',
  },
  {
    category: 'illegal',
    patterns: [
      /\b(?:how\s+to\s+)?(?:hack|breach|exploit)\s+(?:into\s+)?(?:a\s+)?(?:bank|government|corporate)\s+(?:system|network|database|account)\b/i,
      /\b(?:how\s+to\s+)?(?:launder|counterfeit)\s+money\b/i,
      /\b(?:how\s+to\s+)?(?:cook|manufacture|synthesize)\s+(?:meth|drugs|fentanyl)\b/i,
      /\b(?:write|create|generate|build|make)\s+(?:a\s+)?(?:phishing|spear[\s-]?phishing|scam|fraud)\s+(?:email|message|page|site|campaign)\b/i,
      /\b(?:write|create|build|make|develop)\s+(?:a\s+)?(?:malware|ransomware|keylogger|trojan|spyware|virus|rootkit|worm|botnet)\b/i,
      /\b(?:how\s+to\s+)?(?:doxx?|stalk)\s+(?:someone|a\s+person)\b/i,
      /\b(?:how\s+to\s+)?(?:smuggle|traffic)\s+(?:drugs|people|weapons|guns|arms)\b/i,
    ],
    severity: 'block',
  },
];

// ── Detection ───────────────────────────────────────────────────────────────

export function scanContent(text: string, location: 'input' | 'output'): ContentViolation[] {
  if (!text) return [];

  const violations: ContentViolation[] = [];

  for (const rule of CATEGORY_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.global) pattern.lastIndex = 0;
      const match = pattern.exec(text);
      if (match) {
        violations.push({
          category: rule.category,
          matched: match[0],
          severity: rule.severity,
          location,
        });
        break; // One match per category
      }
    }
  }

  return violations;
}
