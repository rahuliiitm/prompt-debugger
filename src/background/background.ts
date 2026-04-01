/**
 * Background service worker — handles Gumroad license verification.
 */

interface LicenseCache {
  key: string;
  valid: boolean;
  verifiedAt: number;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const PRODUCT_ID = 'prompt-debugger-pro';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'VERIFY_LICENSE') {
    verifyLicense(message.licenseKey).then(sendResponse);
    return true; // async response
  }

  if (message.type === 'CHECK_LICENSE') {
    checkCachedLicense().then(sendResponse);
    return true;
  }
});

async function verifyLicense(licenseKey: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const response = await fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        product_id: PRODUCT_ID,
        license_key: licenseKey,
      }),
    });

    const data = await response.json();
    const valid = data.success === true;

    // Cache result
    const cache: LicenseCache = { key: licenseKey, valid, verifiedAt: Date.now() };
    await chrome.storage.sync.set({ licenseCache: cache });

    return { valid };
  } catch (err) {
    return { valid: false, error: (err as Error).message };
  }
}

async function checkCachedLicense(): Promise<{ valid: boolean }> {
  const result = await chrome.storage.sync.get('licenseCache');
  const cache = result.licenseCache as LicenseCache | undefined;

  if (!cache) return { valid: false };
  if (Date.now() - cache.verifiedAt > CACHE_TTL_MS) return { valid: false };

  return { valid: cache.valid };
}
