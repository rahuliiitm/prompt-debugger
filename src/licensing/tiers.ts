/**
 * Feature gating based on license tier.
 */

let _isPro = false;

export function setPro(value: boolean): void {
  _isPro = value;
}

export function isPro(): boolean {
  return _isPro;
}

export function canExport(): boolean {
  return _isPro;
}

export function canPersistHistory(): boolean {
  return _isPro;
}

export function getMaxRequests(): number {
  return _isPro ? 2000 : 50;
}
