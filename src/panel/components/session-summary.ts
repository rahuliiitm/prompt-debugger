/**
 * Session summary bar — aggregate stats + LP CTA at the top of the panel.
 */

import { store, type SessionSummary } from '../../core/store';
import { LP_SDK_SETUP_URL } from '../../shared/constants';

function formatCost(cost: number): string {
  if (cost < 0.01) return '<$0.01';
  return `$${cost.toFixed(2)}`;
}

function formatLatency(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function render(container: HTMLElement, summary: SessionSummary): void {
  const hasFindigs = summary.piiCount > 0 || summary.injectionCount > 0 || summary.contentCount > 0;

  container.innerHTML = `
    <div class="summary-stats">
      <div class="stat">
        <span class="stat-value">${summary.totalRequests}</span>
        <span class="stat-label">requests</span>
      </div>
      <div class="stat">
        <span class="stat-value ${summary.totalCost > 1 ? 'cost-high' : ''}">${formatCost(summary.totalCost)}</span>
        <span class="stat-label">spent</span>
      </div>
      <div class="stat">
        <span class="stat-value">${formatLatency(summary.avgLatency)}</span>
        <span class="stat-label">avg latency</span>
      </div>
    </div>
    ${hasFindigs ? `
    <div class="summary-findings">
      ${summary.piiCount > 0 ? `<span class="finding-badge pii">${summary.piiCount} PII leak${summary.piiCount !== 1 ? 's' : ''}</span>` : ''}
      ${summary.injectionCount > 0 ? `<span class="finding-badge injection">${summary.injectionCount} injection risk${summary.injectionCount !== 1 ? 's' : ''}</span>` : ''}
      ${summary.contentCount > 0 ? `<span class="finding-badge content">${summary.contentCount} content flag${summary.contentCount !== 1 ? 's' : ''}</span>` : ''}
    </div>
    <a class="lp-cta" href="${LP_SDK_SETUP_URL}" target="_blank">Protect your app with LaunchPromptly &rarr;</a>
    ` : ''}
    ${summary.totalRequests === 0 ? '<div class="summary-empty">Waiting for LLM API calls...</div>' : ''}
  `;
}

export function initSessionSummary(): void {
  const container = document.getElementById('session-summary');
  if (!container) return;

  // Initial render
  render(container, store.getSummary());

  // Update on changes
  store.subscribe('summary-updated', (summary) => {
    render(container, summary as SessionSummary);
  });
}
