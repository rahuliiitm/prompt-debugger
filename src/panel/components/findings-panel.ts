/**
 * Findings panel — displays PII, injection, and content scan results.
 */

import type { LLMCall } from '../../core/parsers/types';
import { maskValue } from '../../core/scanners/pii-scanner';

function renderPIIFindings(call: LLMCall): string {
  if (call.piiFindings.length === 0) return '';

  const rows = call.piiFindings.map(f => `
    <tr>
      <td><span class="finding-type pii">${f.type}</span></td>
      <td class="finding-value">${maskValue(f.value, f.type)}</td>
      <td>${(f.confidence * 100).toFixed(0)}%</td>
      <td>pos ${f.start}-${f.end}</td>
    </tr>
  `).join('');

  return `
    <div class="finding-section">
      <h3 class="finding-heading pii-heading">PII Detected (${call.piiFindings.length})</h3>
      <table class="finding-table">
        <thead><tr><th>Type</th><th>Value</th><th>Confidence</th><th>Position</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderInjectionFindings(call: LLMCall): string {
  const { riskScore, triggered, action } = call.injectionAnalysis;
  if (riskScore < 0.1 && triggered.length === 0) return '';

  const scoreClass = riskScore >= 0.7 ? 'score-high' : riskScore >= 0.3 ? 'score-medium' : 'score-low';

  return `
    <div class="finding-section">
      <h3 class="finding-heading injection-heading">Injection Risk</h3>
      <div class="injection-summary">
        <div class="score-display ${scoreClass}">
          <span class="score-value">${riskScore.toFixed(2)}</span>
          <span class="score-label">${action}</span>
        </div>
        ${triggered.length > 0 ? `
        <div class="triggered-categories">
          ${triggered.map(t => `<span class="category-tag">${t}</span>`).join('')}
        </div>
        ` : ''}
      </div>
    </div>
  `;
}

function renderContentFindings(call: LLMCall): string {
  if (call.contentViolations.length === 0) return '';

  const rows = call.contentViolations.map(v => `
    <tr>
      <td><span class="finding-type content">${v.category}</span></td>
      <td class="finding-value">${v.matched.slice(0, 50)}${v.matched.length > 50 ? '...' : ''}</td>
      <td><span class="severity-${v.severity}">${v.severity}</span></td>
      <td>${v.location}</td>
    </tr>
  `).join('');

  return `
    <div class="finding-section">
      <h3 class="finding-heading content-heading">Content Violations (${call.contentViolations.length})</h3>
      <table class="finding-table">
        <thead><tr><th>Category</th><th>Matched</th><th>Severity</th><th>Location</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

export function renderFindings(call: LLMCall): string {
  const pii = renderPIIFindings(call);
  const injection = renderInjectionFindings(call);
  const content = renderContentFindings(call);

  if (!pii && !injection && !content) {
    return '<div class="no-findings">No security findings for this request.</div>';
  }

  return `<div class="findings-container">${pii}${injection}${content}</div>`;
}
