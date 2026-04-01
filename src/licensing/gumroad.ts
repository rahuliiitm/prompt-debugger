/**
 * Gumroad license verification — delegates to background service worker.
 */

export async function verifyLicense(licenseKey: string): Promise<{ valid: boolean; error?: string }> {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'VERIFY_LICENSE', licenseKey });
    return response ?? { valid: false, error: 'No response' };
  } catch {
    return { valid: false, error: 'Extension communication error' };
  }
}

export async function checkLicenseStatus(): Promise<boolean> {
  try {
    const response = await chrome.runtime.sendMessage({ type: 'CHECK_LICENSE' });
    return response?.valid ?? false;
  } catch {
    return false;
  }
}
