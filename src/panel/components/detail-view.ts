/**
 * Detail view — shows per-request details with tabbed interface.
 */

import { store } from '../../core/store';
import type { LLMCall } from '../../core/parsers/types';
import { renderFindings } from './findings-panel';
import { renderFixPanel } from './fix-panel';

type Tab = 'overview' | 'request' | 'response' | 'findings' | 'fix';

let currentTab: Tab = 'overview';

function formatCost(cost: number): string {
  return cost === 0 ? '-' : `$${cost.toFixed(6)}`;
}

function renderOverview(call: LLMCall): string {
  return `
    <div class="detail-cards">
      <div class="detail-card">
        <div class="card-label">Model</div>
        <div class="card-value">${call.model}</div>
      </div>
      <div class="detail-card">
        <div class="card-label">Provider</div>
        <div class="card-value">${call.provider}</div>
      </div>
      <div class="detail-card">
        <div class="card-label">Input Tokens</div>
        <div class="card-value">${call.inputTokens.toLocaleString()}</div>
      </div>
      <div class="detail-card">
        <div class="card-label">Output Tokens</div>
        <div class="card-value">${call.outputTokens.toLocaleString()}</div>
      </div>
      <div class="detail-card">
        <div class="card-label">Cost</div>
        <div class="card-value">${formatCost(call.estimatedCost)}</div>
      </div>
      <div class="detail-card">
        <div class="card-label">Latency</div>
        <div class="card-value">${Math.round(call.latencyMs)}ms</div>
      </div>
    </div>
  `;
}

function renderRequest(call: LLMCall): string {
  const messages = call.inputMessages.map(m =>
    `<div class="message">
      <div class="message-role">${m.role}</div>
      <pre class="message-content">${escapeHtml(m.content)}</pre>
    </div>`
  ).join('');
  return `<div class="messages-view">${messages}</div>`;
}

function renderResponse(call: LLMCall): string {
  return `
    <div class="response-view">
      <div class="response-content">
        <pre>${escapeHtml(call.outputContent)}</pre>
      </div>
      <details class="raw-toggle">
        <summary>Raw JSON</summary>
        <pre class="raw-json">${escapeHtml(JSON.stringify(call.rawResponse, null, 2))}</pre>
      </details>
    </div>
  `;
}

function renderTabContent(call: LLMCall, tab: Tab): string {
  switch (tab) {
    case 'overview': return renderOverview(call);
    case 'request': return renderRequest(call);
    case 'response': return renderResponse(call);
    case 'findings': return renderFindings(call);
    case 'fix': return renderFixPanel(call);
  }
}

function render(container: HTMLElement, call: LLMCall): void {
  const findingsCount = call.piiFindings.length + call.contentViolations.length +
    (call.injectionAnalysis.riskScore >= 0.3 ? 1 : 0);

  container.innerHTML = `
    <div class="detail-header">
      <button class="detail-close" id="detail-close">&times;</button>
      <div class="detail-tabs">
        <button class="tab ${currentTab === 'overview' ? 'active' : ''}" data-tab="overview">Overview</button>
        <button class="tab ${currentTab === 'request' ? 'active' : ''}" data-tab="request">Request</button>
        <button class="tab ${currentTab === 'response' ? 'active' : ''}" data-tab="response">Response</button>
        <button class="tab ${currentTab === 'findings' ? 'active' : ''}" data-tab="findings">
          Findings ${findingsCount > 0 ? `<span class="tab-badge">${findingsCount}</span>` : ''}
        </button>
        <button class="tab ${currentTab === 'fix' ? 'active' : ''}" data-tab="fix">Fix</button>
      </div>
    </div>
    <div class="detail-body">
      ${renderTabContent(call, currentTab)}
    </div>
  `;

  // Tab click handlers
  container.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      currentTab = (btn as HTMLElement).dataset.tab as Tab;
      render(container, call);
    });
  });

  // Close handler
  container.querySelector('#detail-close')?.addEventListener('click', () => {
    container.classList.add('hidden');
    store.selectRequest(null);
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function initDetailView(): void {
  const container = document.getElementById('detail-view');
  if (!container) return;

  store.subscribe('request-selected', (id) => {
    if (!id) {
      container.classList.add('hidden');
      return;
    }
    const call = store.getRequest(id as string);
    if (!call) return;
    container.classList.remove('hidden');
    currentTab = 'overview';
    render(container, call);
  });
}
