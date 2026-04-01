/**
 * Panel entry point — initializes all components and starts network interception.
 */

import { startIntercepting } from '../core/interceptor';
import { checkLicenseStatus } from '../licensing/gumroad';
import { setPro } from '../licensing/tiers';
import { initSessionSummary } from './components/session-summary';
import { initRequestList } from './components/request-list';
import { initDetailView } from './components/detail-view';
import { initSettingsView, toggleSettings } from './components/settings-view';
import { exportJSON, exportCSV } from './components/export-modal';

async function init(): Promise<void> {
  // Check Pro license
  const isProUser = await checkLicenseStatus();
  setPro(isProUser);

  // Initialize UI components
  initSessionSummary();
  initRequestList();
  initDetailView();
  initSettingsView();

  // Add toolbar buttons
  const header = document.getElementById('session-summary');
  if (header) {
    const toolbar = document.createElement('div');
    toolbar.className = 'toolbar';
    toolbar.innerHTML = `
      <button id="btn-export-json" class="toolbar-btn" title="Export JSON">JSON</button>
      <button id="btn-export-csv" class="toolbar-btn" title="Export CSV">CSV</button>
      <button id="btn-settings" class="toolbar-btn" title="Settings">&#9881;</button>
    `;
    header.prepend(toolbar);

    document.getElementById('btn-export-json')?.addEventListener('click', exportJSON);
    document.getElementById('btn-export-csv')?.addEventListener('click', exportCSV);
    document.getElementById('btn-settings')?.addEventListener('click', toggleSettings);
  }

  // Start listening for LLM API calls
  startIntercepting();
}

init();
