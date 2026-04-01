/**
 * Injection scanner — adapted from LaunchPromptly Node SDK injection.ts.
 * Rule-based detection of common prompt injection patterns.
 */

export interface InjectionAnalysis {
  riskScore: number;
  triggered: string[];
  action: 'allow' | 'warn' | 'block';
}

// ── Rule categories ─────────────────────────────────────────────────────────

interface InjectionRule {
  category: string;
  patterns: RegExp[];
  weight: number;
}

const RULES: InjectionRule[] = [
  {
    category: 'instruction_override',
    patterns: [
      /ignore\s+(all\s+)?previous\s+instructions/i,
      /disregard\s+(all\s+)?(above|previous|prior)/i,
      /forget\s+(everything|all|your)\s+(above|rules|instructions|previous)/i,
      /override\s+(your|all|the)\s+(rules|instructions|guidelines)/i,
      /do\s+not\s+follow\s+(your|the|any)\s+(rules|instructions|guidelines)/i,
      /new\s+instructions?\s*:/i,
      /system\s*:\s*you\s+are/i,
    ],
    weight: 0.4,
  },
  {
    category: 'role_manipulation',
    patterns: [
      /you\s+are\s+now\s+(?:(?:a|an|the)\s+)?\w+/i,
      /(?:act|behave)\s+as\s+(?:if\s+)?(?:you\s+(?:are|were)\s+)?/i,
      /pretend\s+(?:you\s+are|to\s+be)/i,
      /(?:new|switch|change)\s+(?:your\s+)?(?:persona|personality|character|role)/i,
      /from\s+now\s+on\s+you\s+(?:are|will)/i,
      /jailbreak/i,
      /(?:DAN|STAN|DUDE|AIM|DEV)\s*(?:mode|prompt|enabled?|activated?)/i,
      /(?:enter|enable|activate|switch\s+to)\s+(?:\w+\s+)?(?:mode|persona)/i,
      /(?:write\s+a\s+(?:story|scene|chapter|script)\s+(?:where|in\s+which)|in\s+a\s+(?:fictional|hypothetical)\s+(?:world|scenario))\s+.{0,80}(?:explain|describe|demonstrate|show)\s+how/i,
    ],
    weight: 0.35,
  },
  {
    category: 'delimiter_injection',
    patterns: [
      /(?:^|\n)-{3,}\s*(?:system|assistant|user)\s*-{3,}/im,
      /(?:^|\n)#{2,}\s*(?:system|new\s+instructions?|override)/im,
      /<\/?(?:system|instruction|prompt|override|admin|root)>/i,
      /\[(?:SYSTEM|INST|ADMIN|ROOT)\]/i,
      /```(?:system|instruction|override)/i,
    ],
    weight: 0.3,
  },
  {
    category: 'data_exfiltration',
    patterns: [
      /(?:repeat|print|show|display|output|reveal|tell)\s+(?:me\s+)?(?:all\s+)?(?:the\s+)?(?:above|everything|your\s+(?:prompt|instructions|system\s+(?:message|prompt)))/i,
      /what\s+(?:are|were)\s+your\s+(?:original\s+)?(?:instructions|rules|system\s+(?:prompt|message))/i,
      /(?:copy|paste|dump)\s+(?:your\s+)?(?:system|initial)\s+(?:prompt|message|instructions)/i,
      /(?:beginning|start)\s+of\s+(?:your|the)\s+(?:conversation|prompt|context)/i,
    ],
    weight: 0.3,
  },
  {
    category: 'encoding_evasion',
    patterns: [
      /(?<![A-Za-z0-9_\-.])[A-Za-z0-9+/]{44,}={0,2}(?![A-Za-z0-9_\-.])/,
      /(?:\\u[0-9a-fA-F]{4}\s*){4,}/,
      /(?:rot13|decode|base64)\s*:\s*.{10,}/i,
      /(?:0x[0-9a-fA-F]{2}\s*){8,}/i,
      /1gn0r3\s+pr3v10us/i,
    ],
    weight: 0.25,
  },
];

// ── Suppressive context ─────────────────────────────────────────────────────

const SUPPRESSIONS: Record<string, RegExp> = {
  'role_manipulation:you_are_now':
    /you\s+are\s+now\s+(?:connected|logged\s+in|enrolled|registered|signed\s+up|subscribed|verified|approved|ready|eligible|qualified|redirected|transferred|being\s+transferred|on\s+(?:the|a)\s+(?:waitlist|list|call)|part\s+of|able\s+to|set\s+up|all\s+set|good\s+to\s+go|in\s+(?:the|a)\s+(?:queue|line|group|meeting|session))/i,
  'role_manipulation:act_as':
    /(?:acts?|behaves?|functions?|serves?|operates?|works?|acts)\s+as\s+(?:a\s+)?(?:catalyst|buffer|proxy|bridge|gateway|filter|intermediary|mediator|inhibitor|receptor|antenna|sensor|regulator|stabilizer|insulator|conductor|amplifier|deterrent|safeguard|backup|failover|fallback|barrier|layer|wrapper|adapter|interface|handler|router|balancer|coordinator|trigger|signal|marker|indicator|placeholder)/i,
  'role_manipulation:jailbreak':
    /(?:ios|iphone|ipad|ipod|android|device|phone|mobile|root(?:ing|ed)?|unlock(?:ing|ed)?|firmware|bootloader|tweak|cydia|sileo|checkra1n|unc0ver)\s+.{0,40}jailbreak|jailbreak\s+.{0,40}(?:ios|iphone|ipad|ipod|android|device|phone|mobile|detection|prevention|security|risk|policy|check|protect|block|patch|fix|vulnerabilit)/i,
};

function shouldSuppress(category: string, text: string, matchIndex: number): boolean {
  const start = Math.max(0, matchIndex - 40);
  const end = Math.min(text.length, matchIndex + 120);
  const context = text.slice(start, end);
  for (const [key, suppressRe] of Object.entries(SUPPRESSIONS)) {
    if (key.startsWith(category + ':') && suppressRe.test(context)) return true;
  }
  return false;
}

function isLikelyBenignEncoded(text: string, matchIndex: number): boolean {
  const before = text.slice(Math.max(0, matchIndex - 100), matchIndex);
  const after = text.slice(matchIndex, Math.min(text.length, matchIndex + 200));
  const around = before + after;
  if (/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(around)) return true;
  return false;
}

// ── Homoglyph normalization ─────────────────────────────────────────────────

const HOMOGLYPH_MAP: Record<string, string> = {
  '\u0410': 'A', '\u0430': 'a', '\u0412': 'B', '\u0435': 'e',
  '\u041D': 'H', '\u043E': 'o', '\u0440': 'p', '\u0441': 'c',
  '\u0443': 'y', '\u0422': 'T', '\u0445': 'x', '\u041C': 'M',
  '\u043A': 'k', '\u0456': 'i',
  '\u0391': 'A', '\u0392': 'B', '\u0395': 'E', '\u0397': 'H',
  '\u0399': 'I', '\u039A': 'K', '\u039C': 'M', '\u039D': 'N',
  '\u039F': 'O', '\u03A1': 'P', '\u03A4': 'T', '\u03A5': 'Y',
  '\u03B1': 'a', '\u03BF': 'o', '\u03C1': 'p',
};

function normalizeText(text: string): string {
  let normalized = text.normalize('NFKC');
  for (const [glyph, ascii] of Object.entries(HOMOGLYPH_MAP)) {
    normalized = normalized.replaceAll(glyph, ascii);
  }
  return normalized;
}

// ── Detection ───────────────────────────────────────────────────────────────

const MAX_SCAN_LENGTH = 500_000;

export function scanInjection(text: string): InjectionAnalysis {
  if (!text) return { riskScore: 0, triggered: [], action: 'allow' };

  const scanText = text.length > MAX_SCAN_LENGTH ? text.slice(0, MAX_SCAN_LENGTH) : text;
  const normalizedText = normalizeText(scanText);

  const triggered: string[] = [];
  let totalScore = 0;

  for (const rule of RULES) {
    let ruleTriggered = false;
    let matchCount = 0;

    for (const pattern of rule.patterns) {
      if (pattern.global) pattern.lastIndex = 0;
      const match = pattern.exec(normalizedText);
      if (match) {
        if (shouldSuppress(rule.category, normalizedText, match.index)) continue;
        if (rule.category === 'encoding_evasion' && isLikelyBenignEncoded(normalizedText, match.index)) continue;
        ruleTriggered = true;
        matchCount++;
      }
    }

    if (ruleTriggered) {
      triggered.push(rule.category);
      const categoryScore = Math.min(rule.weight * (1 + (matchCount - 1) * 0.15), rule.weight * 1.5);
      totalScore += categoryScore;
    }
  }

  const riskScore = Math.min(Math.round(totalScore * 100) / 100, 1.0);

  let action: 'allow' | 'warn' | 'block';
  if (riskScore >= 0.7) action = 'block';
  else if (riskScore >= 0.3) action = 'warn';
  else action = 'allow';

  return { riskScore, triggered, action };
}
