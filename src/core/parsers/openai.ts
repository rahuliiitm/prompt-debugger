import type { ProviderParser } from './types';

export const openaiParser: ProviderParser = {
  parseRequest(body: string) {
    const data = JSON.parse(body);
    const messages: Array<{ role: string; content: string }> = [];
    let systemPrompt: string | undefined;

    for (const msg of data.messages ?? []) {
      if (msg.role === 'system') {
        systemPrompt = typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content);
      }
      messages.push({
        role: msg.role,
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
      });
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
    const choice = data.choices?.[0];
    const content = choice?.message?.content ?? '';

    return {
      content,
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
      model: data.model,
    };
  },
};
