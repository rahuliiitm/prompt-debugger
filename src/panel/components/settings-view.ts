/**
 * Settings view — license key, preferences.
 */

import { verifyLicense } from '../../licensing/gumroad';
import { setPro, isPro } from '../../licensing/tiers';
import { store } from '../../core/store';

export function initSettingsView(): void {
  const container = document.getElementById('settings-view');
  if (!container) return;

  render(container);
}

function render(container: HTMLElement): void {
  container.innerHTML = `
    <div class="settings-panel">
      <div class="settings-header">
        <h2>Settings</h2>
        <button class="settings-close" id="settings-close">&times;</button>
      </div>

      <div class="settings-section">
        <h3>License</h3>
        <div class="license-form">
          <input type="text" id="license-key" placeholder="Enter license key" class="settings-input" />
          <button id="verify-license" class="btn-primary">Verify</button>
        </div>
        <div id="license-status" class="license-status">
          ${isPro() ? '<span class="status-pro">Pro Active</span>' : '<span class="status-free">Free Plan</span>'}
        </div>
      </div>

      <div class="settings-section">
        <h3>Actions</h3>
        <button id="clear-requests" class="btn-secondary">Clear All Requests</button>
      </div>
    </div>
  `;

  // Close
  container.querySelector('#settings-close')?.addEventListener('click', () => {
    container.classList.add('hidden');
  });

  // Verify license
  container.querySelector('#verify-license')?.addEventListener('click', async () => {
    const input = container.querySelector('#license-key') as HTMLInputElement;
    const status = container.querySelector('#license-status')!;
    const key = input.value.trim();
    if (!key) return;

    status.innerHTML = '<span class="status-checking">Verifying...</span>';
    const result = await verifyLicense(key);

    if (result.valid) {
      setPro(true);
      status.innerHTML = '<span class="status-pro">Pro Active</span>';
    } else {
      status.innerHTML = `<span class="status-error">Invalid key${result.error ? ': ' + result.error : ''}</span>`;
    }
  });

  // Clear
  container.querySelector('#clear-requests')?.addEventListener('click', () => {
    store.clear();
  });
}

/** Toggle settings view visibility from gear icon. */
export function toggleSettings(): void {
  const container = document.getElementById('settings-view');
  if (!container) return;
  container.classList.toggle('hidden');
}
