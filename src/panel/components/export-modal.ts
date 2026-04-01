/**
 * Export modal — JSON/CSV export of captured requests (Pro only).
 */

import { store } from '../../core/store';
import { canExport } from '../../licensing/tiers';

function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportJSON(): void {
  if (!canExport()) {
    alert('Export is a Pro feature. Enter your license key in Settings.');
    return;
  }

  const requests = store.getRequests();
  const json = JSON.stringify(requests, null, 2);
  const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
  downloadFile(json, `prompt-debugger-${timestamp}.json`, 'application/json');
}

export function exportCSV(): void {
  if (!canExport()) {
    alert('Export is a Pro feature. Enter your license key in Settings.');
    return;
  }

  const requests = store.getRequests();
  const headers = ['timestamp', 'provider', 'model', 'input_tokens', 'output_tokens', 'cost', 'latency_ms', 'pii_count', 'injection_score', 'content_violations'];

  const rows = requests.map(r => [
    new Date(r.timestamp).toISOString(),
    r.provider,
    r.model,
    r.inputTokens,
    r.outputTokens,
    r.estimatedCost.toFixed(6),
    Math.round(r.latencyMs),
    r.piiFindings.length,
    r.injectionAnalysis.riskScore.toFixed(2),
    r.contentViolations.length,
  ].join(','));

  const csv = [headers.join(','), ...rows].join('\n');
  const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
  downloadFile(csv, `prompt-debugger-${timestamp}.csv`, 'text/csv');
}
