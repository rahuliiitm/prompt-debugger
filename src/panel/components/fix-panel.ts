/**
 * Fix panel — "Fix with LaunchPromptly" code snippets based on findings.
 */

import type { LLMCall } from '../../core/parsers/types';
import { LP_SDK_SETUP_URL, LP_SDK_NPM_INSTALL } from '../../shared/constants';

function piiFixSnippet(call: LLMCall): string {
  if (call.piiFindings.length === 0) return '';

  const types = [...new Set(call.piiFindings.map(f => f.type))];
  const firstValue = call.piiFindings[0].value;
  const maskedFirst = firstValue.slice(0, 3) + '***' + firstValue.slice(-2);

  return `
    <div class="fix-item">
      <div class="fix-alert pii">
        <strong>PII Detected:</strong> ${call.piiFindings.length} instance${call.piiFindings.length !== 1 ? 's' : ''} found
        (${types.join(', ')})
      </div>
      <div class="fix-explanation">
        <p><strong>What happened:</strong> User input contained "${maskedFirst}" — this was sent unredacted to ${call.provider}'s API.</p>
        <p><strong>With LaunchPromptly SDK:</strong></p>
        <ul>
          <li>PII auto-redacted before API call</li>
          <li>Placeholder tokens sent instead (e.g., [SSN_REDACTED])</li>
        </ul>
      </div>
      <div class="fix-code">
        <div class="code-header">
          <code>${LP_SDK_NPM_INSTALL}</code>
          <button class="copy-btn" data-copy="${LP_SDK_NPM_INSTALL}">Copy</button>
        </div>
        <pre class="code-block"><code>const lp = new LaunchPromptly({
  security: {
    pii: {
      action: 'redact',
      method: 'placeholder',
      types: [${types.map(t => `'${t}'`).join(', ')}]
    }
  }
});</code></pre>
      </div>
      <a class="fix-link" href="${LP_SDK_SETUP_URL}" target="_blank">Get started in 2 minutes &rarr;</a>
    </div>
  `;
}

function injectionFixSnippet(call: LLMCall): string {
  const { riskScore, triggered } = call.injectionAnalysis;
  if (riskScore < 0.3) return '';

  const level = riskScore >= 0.7 ? 'High' : 'Medium';

  return `
    <div class="fix-item">
      <div class="fix-alert injection">
        <strong>Injection Risk: ${riskScore.toFixed(2)} (${level})</strong>
      </div>
      <div class="fix-explanation">
        <p><strong>Triggered:</strong> ${triggered.join(', ')}</p>
        <p><strong>With LaunchPromptly SDK:</strong></p>
        <ul>
          <li>Request ${riskScore >= 0.7 ? 'blocked' : 'flagged'} before reaching LLM</li>
          <li>Configurable thresholds (warn: 0.3, block: 0.7)</li>
        </ul>
      </div>
      <div class="fix-code">
        <pre class="code-block"><code>const lp = new LaunchPromptly({
  security: {
    jailbreak: {
      blockOnDetection: true,
      warnThreshold: 0.3,
      blockThreshold: 0.7
    }
  }
});</code></pre>
      </div>
      <a class="fix-link" href="${LP_SDK_SETUP_URL}" target="_blank">Get started in 2 minutes &rarr;</a>
    </div>
  `;
}

function contentFixSnippet(call: LLMCall): string {
  if (call.contentViolations.length === 0) return '';

  const categories = [...new Set(call.contentViolations.map(v => v.category))];

  return `
    <div class="fix-item">
      <div class="fix-alert content">
        <strong>Content Violation:</strong> ${categories.join(', ')}
      </div>
      <div class="fix-explanation">
        <p><strong>With LaunchPromptly SDK:</strong></p>
        <ul>
          <li>Harmful content blocked before LLM processing</li>
          <li>Configurable categories and severity levels</li>
        </ul>
      </div>
      <div class="fix-code">
        <pre class="code-block"><code>const lp = new LaunchPromptly({
  security: {
    contentFilter: {
      categories: [${categories.map(c => `'${c}'`).join(', ')}],
      blockOnViolation: true
    }
  }
});</code></pre>
      </div>
    </div>
  `;
}

function costFixSnippet(call: LLMCall): string {
  if (call.estimatedCost < 0.05) return '';

  return `
    <div class="fix-item">
      <div class="fix-alert cost">
        <strong>$${call.estimatedCost.toFixed(4)} for this request</strong> — no cost controls detected
      </div>
      <div class="fix-explanation">
        <p><strong>With LaunchPromptly SDK:</strong></p>
        <ul>
          <li>Per-request and session cost limits</li>
          <li>Auto-block when budget exceeded</li>
        </ul>
      </div>
      <div class="fix-code">
        <pre class="code-block"><code>const lp = new LaunchPromptly({
  security: {
    costGuard: {
      maxCostPerRequest: 0.50,
      maxTotalCost: 100
    }
  }
});</code></pre>
      </div>
    </div>
  `;
}

export function renderFixPanel(call: LLMCall): string {
  const snippets = [
    piiFixSnippet(call),
    injectionFixSnippet(call),
    contentFixSnippet(call),
    costFixSnippet(call),
  ].filter(Boolean);

  if (snippets.length === 0) {
    return `
      <div class="fix-clean">
        <div class="fix-clean-icon">&#10003;</div>
        <p>No security issues found for this request.</p>
        <p class="fix-clean-sub">LaunchPromptly SDK provides runtime protection for PII leaks, prompt injection, content safety, and cost control.</p>
        <a class="fix-link" href="${LP_SDK_SETUP_URL}" target="_blank">Learn more &rarr;</a>
      </div>
    `;
  }

  return `<div class="fix-container">${snippets.join('')}</div>`;
}
