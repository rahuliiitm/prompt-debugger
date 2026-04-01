# Prompt Debugger — Chrome DevTools Extension

Chrome extension that intercepts LLM API calls and surfaces PII leaks, injection risks, content violations, and cost estimates. Part of the LaunchPromptly sales funnel (Tool 2).

## Quick Start

```bash
npm install
npm run build          # TypeScript check + Vite build
npm test               # Vitest tests
npm run dev            # Watch mode (rebuilds on save)
```

Load in Chrome: chrome://extensions → Developer mode → Load unpacked → select `dist/`

## Architecture

- **Manifest V3** DevTools extension (no special host permissions needed)
- **Vanilla TypeScript** (no framework) with Vite multi-entry build
- **3 entry points**: devtools page, panel, background service worker
- **Security scanners** copied from LaunchPromptly Node SDK (pii.ts, injection.ts, content-filter.ts)
- **Pricing table** copied from LaunchPromptly Node SDK (cost.ts)

## Key Files

| File | Purpose |
|------|---------|
| `src/core/interceptor.ts` | Network listener, URL matching, orchestrates parsing + scanning |
| `src/core/parsers/*.ts` | Provider-specific request/response parsers (OpenAI, Anthropic, Gemini, Azure) |
| `src/core/scanners/*.ts` | PII, injection, content scanners (from LP SDK) |
| `src/core/cost-estimator.ts` | Model pricing table + cost calculation |
| `src/core/store.ts` | Pub/sub state management |
| `src/panel/components/*.ts` | UI components (vanilla DOM manipulation) |
| `src/licensing/gumroad.ts` | Gumroad license verification |
| `src/background/background.ts` | Service worker for license caching |

## Updating Scanners

When LP SDK patterns change, copy updated patterns from:
- `/Users/rjain/side-projects/node-sdk/src/internal/pii.ts` → `src/core/scanners/pii-scanner.ts`
- `/Users/rjain/side-projects/node-sdk/src/internal/injection.ts` → `src/core/scanners/injection-scanner.ts`
- `/Users/rjain/side-projects/node-sdk/src/internal/content-filter.ts` → `src/core/scanners/content-scanner.ts`
- `/Users/rjain/side-projects/node-sdk/src/internal/cost.ts` → `src/core/cost-estimator.ts`

## Testing

```bash
npm test               # Run all tests
npm run test:watch     # Watch mode
```

Tests cover: parsers (OpenAI, Anthropic, Gemini), scanners (PII, injection, content), cost estimator.
