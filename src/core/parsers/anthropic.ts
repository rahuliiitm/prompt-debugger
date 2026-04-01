import type { ProviderParser } from './types';

export const anthropicParser: ProviderParser = {
  parseRequest(body: string) {
    const data = JSON.parse(body);
    const messages: Array<{ role: string; content: string }> = [];
    let systemPrompt: string | undefined;

    // Anthropic uses top-level `system` field
    if (data.system) {
      systemPrompt = typeof data.system === 'string'
        ? data.system
        : Array.isArray(data.system)
          ? data.system.map((b: { text?: string }) => b.text ?? '').join('\n')
          : JSON.stringify(data.system);
      messages.push({ role: 'system', content: systemPrompt ?? '' });
    }

    for (const msg of data.messages ?? []) {
      let content: string;
      if (typeof msg.content === 'string') {
        content = msg.content;
      } else if (Array.isArray(msg.content)) {
        content = msg.content
          .map((block: { type?: string; text?: string }) =>
            block.type === 'text' ? block.text ?? '' : `[${block.type}]`)
          .join('\n');
      } else {
        content = JSON.stringify(msg.content);
      }
      messages.push({ role: msg.role, content });
    }

    return {
      model: data.model ?? 'unknown',
      messages,
      temperature: data.temperature,
      maxTokens: data.max_tokens,
      systemPrompt,
    };
  },

  parseResponse(body: string) {
    const data = JSON.parse(body);
    const content = (data.content ?? [])
      .map((block: { type?: string; text?: string }) =>
        block.type === 'text' ? block.text ?? '' : `[${block.type}]`)
      .join('\n');

    return {
      content,
      inputTokens: data.usage?.input_tokens ?? 0,
      outputTokens: data.usage?.output_tokens ?? 0,
      model: data.model,
    };
  },
};
