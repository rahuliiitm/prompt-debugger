/**
 * Request list table — shows intercepted LLM API calls.
 */

import { store } from '../../core/store';
import type { LLMCall } from '../../core/parsers/types';

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatCost(cost: number): string {
  if (cost === 0) return '-';
  if (cost < 0.001) return '<$0.001';
  return `$${cost.toFixed(4)}`;
}

function costClass(cost: number): string {
  if (cost >= 0.10) return 'cost-high';
  if (cost >= 0.01) return 'cost-medium';
  return 'cost-low';
}

function renderFindingBadges(call: LLMCall): string {
  const badges: string[] = [];
  if (call.piiFindings.length > 0) {
    badges.push(`<span class="badge pii">${call.piiFindings.length} PII</span>`);
  }
  if (call.injectionAnalysis.riskScore >= 0.3) {
    const cls = call.injectionAnalysis.riskScore >= 0.7 ? 'injection-high' : 'injection-med';
    badges.push(`<span class="badge ${cls}">${call.injectionAnalysis.riskScore.toFixed(2)}</span>`);
  }
  if (call.contentViolations.length > 0) {
    badges.push(`<span class="badge content">${call.contentViolations.length} flag</span>`);
  }
  return badges.join(' ') || '<span class="badge clean">clean</span>';
}

function renderRow(call: LLMCall): string {
  return `
    <tr class="request-row" data-id="${call.id}">
      <td class="col-time">${formatTime(call.timestamp)}</td>
      <td class="col-provider">${call.provider}</td>
      <td class="col-model" title="${call.model}">${call.model}</td>
      <td class="col-tokens">${call.inputTokens} / ${call.outputTokens}</td>
      <td class="col-cost ${costClass(call.estimatedCost)}">${formatCost(call.estimatedCost)}</td>
      <td class="col-latency">${Math.round(call.latencyMs)}ms</td>
      <td class="col-findings">${renderFindingBadges(call)}</td>
    </tr>
  `;
}

export function initRequestList(): void {
  const container = document.getElementById('request-list');
  if (!container) return;

  container.innerHTML = `
    <table class="request-table">
      <thead>
        <tr>
          <th>Time</th>
          <th>Provider</th>
          <th>Model</th>
          <th>Tokens (in/out)</th>
          <th>Cost</th>
          <th>Latency</th>
          <th>Findings</th>
        </tr>
      </thead>
      <tbody id="request-tbody"></tbody>
    </table>
  `;

  const tbody = document.getElementById('request-tbody')!;

  // Click handler for row selection
  container.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement).closest('.request-row') as HTMLElement;
    if (!row) return;
    const id = row.dataset.id!;

    // Toggle selection
    document.querySelectorAll('.request-row.selected').forEach(el => el.classList.remove('selected'));
    row.classList.add('selected');
    store.selectRequest(id);
  });

  // New request handler
  store.subscribe('request-added', (call) => {
    const row = renderRow(call as LLMCall);
    tbody.insertAdjacentHTML('beforeend', row);
    // Auto-scroll to bottom
    tbody.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  store.subscribe('cleared', () => {
    tbody.innerHTML = '';
  });
}
