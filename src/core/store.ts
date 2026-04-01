/**
 * Pub/sub state store for the extension.
 */

import type { LLMCall } from './parsers/types';
import { FREE_MAX_REQUESTS, PRO_MAX_REQUESTS } from '../shared/constants';
import { isPro } from '../licensing/tiers';

export interface SessionSummary {
  totalRequests: number;
  totalCost: number;
  avgLatency: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  piiCount: number;
  injectionCount: number;
  contentCount: number;
}

type StoreEvent = 'request-added' | 'cleared' | 'summary-updated' | 'request-selected';
type Listener = (data?: unknown) => void;

class Store {
  private requests: LLMCall[] = [];
  private listeners = new Map<StoreEvent, Set<Listener>>();
  private selectedId: string | null = null;

  subscribe(event: StoreEvent, fn: Listener): () => void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(fn);
    return () => this.listeners.get(event)?.delete(fn);
  }

  private emit(event: StoreEvent, data?: unknown): void {
    this.listeners.get(event)?.forEach(fn => fn(data));
  }

  addRequest(call: LLMCall): void {
    const maxRequests = isPro() ? PRO_MAX_REQUESTS : FREE_MAX_REQUESTS;
    this.requests.push(call);
    if (this.requests.length > maxRequests) {
      this.requests = this.requests.slice(-maxRequests);
    }
    this.emit('request-added', call);
    this.emit('summary-updated', this.getSummary());
  }

  getRequests(): LLMCall[] {
    return this.requests;
  }

  getRequest(id: string): LLMCall | undefined {
    return this.requests.find(r => r.id === id);
  }

  selectRequest(id: string | null): void {
    this.selectedId = id;
    this.emit('request-selected', id);
  }

  getSelectedId(): string | null {
    return this.selectedId;
  }

  getSummary(): SessionSummary {
    const total = this.requests.length;
    if (total === 0) {
      return { totalRequests: 0, totalCost: 0, avgLatency: 0, totalInputTokens: 0, totalOutputTokens: 0, piiCount: 0, injectionCount: 0, contentCount: 0 };
    }

    let totalCost = 0;
    let totalLatency = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let piiCount = 0;
    let injectionCount = 0;
    let contentCount = 0;

    for (const r of this.requests) {
      totalCost += r.estimatedCost;
      totalLatency += r.latencyMs;
      totalInputTokens += r.inputTokens;
      totalOutputTokens += r.outputTokens;
      piiCount += r.piiFindings.length;
      if (r.injectionAnalysis.riskScore >= 0.3) injectionCount++;
      contentCount += r.contentViolations.length;
    }

    return {
      totalRequests: total,
      totalCost,
      avgLatency: Math.round(totalLatency / total),
      totalInputTokens,
      totalOutputTokens,
      piiCount,
      injectionCount,
      contentCount,
    };
  }

  clear(): void {
    this.requests = [];
    this.selectedId = null;
    this.emit('cleared');
    this.emit('summary-updated', this.getSummary());
  }
}

export const store = new Store();
